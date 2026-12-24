import { grantWork, WORK_ANSWER_S } from '../workPulse'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { AnswerRecord, SessionPlan, Task } from '../../domain/types'
import type { ChatMessage } from '../../chat/adapter'
import { momentById } from '../../domain/curriculum'
import { eligibleChestGifts, giftById, type WorldGift } from '../../domain/world-gifts'
import { worldTheme } from '../worldThemes'
import { bossAnswer, bossTurnPlaces } from '../../engine/boss-turn'
import type { BossTurnInfo } from '../components/BossTurn'
import { pendingGuardianYear } from '../../engine/progress'
import { guardianForYear } from '../../domain/guardians'
import { composeSession, freshTaskForPart, taskFrame } from '../../engine/session'
import { useDocumentBackground } from '../useDocumentBackground'
import { chatReadyFor } from '../../chat'
import { describeVisual, momentMethod } from '../../chat/context'
import type { ScratchPadHandle } from '../components/ScratchPad'
import { isMuted, sfx } from '../../sound'
import { fireConfetti } from '../fx/confetti'
import { ChatPanel } from '../components/ChatPanel'
import { SoundToggle } from '../components/SoundToggle'
import { Icon, HeroImg } from '../components/Icon'
import { JourneyEnd, JourneyWalk } from '../components/JourneyStrip'
import { Pi } from '../components/Pi'
import { PiVisar } from '../components/PiVisar'
import { momentIntro } from '../../domain/intros'
import { TaskRunner, type TaskResult } from '../components/TaskRunner'
import { WorldGiftChest } from '../components/WorldGiftChest'
import { todayISO, useStore } from '../store'
import { needsReadAloud } from '../useReadAloud'
import { practicedOnEarlierDay } from '../../engine/rating'
import { BlunderCard } from '../components/BlunderCard'
import { resumable } from '../../engine/open-session'
import { campAccess, canMeetFriend } from '../../engine/pet-home'
import { detectStruggle, easierMomentFor, type RecentAnswer, type StruggleKind } from '../../engine/struggle'
import { hasLesson } from '../components/lessons/LessonPlayer'
import { speak, stopSpeaking, ttsAvailable } from '../../tts'

/* ============================================================
   Dagens pass: uppvärmning (repetition) → nytt → blandat.

   Repetitionens resultat räknas per moment: klarar barnet
   ≥ 75 % hålls repetitionsschemat, annars öppnas momentet igen.
   ============================================================ */

interface Slot {
  kind: SessionPlan['parts'][number]['kind']
  momentId: string
  /** index inom sin del, för repetitionsutvärdering */
  partKey: string
}

const PART_LABEL: Record<Slot['kind'], string> = {
  uppvarmning: 'Uppvärmning',
  nytt: 'Nytt',
  blandat: 'Blandat',
}

const CONTEXT: Record<Slot['kind'], AnswerRecord['context']> = {
  uppvarmning: 'repetition',
  nytt: 'ovning',
  blandat: 'ovning',
}

/* Chans att en skattkista dyker upp efter ett STARKT pass (UI-slump, inte
   generatorinnehåll → Math.random ok här). Exponerad som konstant för test. */
export const CHEST_CHANCE = 0.35

export function SessionScreen() {
  const store = useStore()
  const child = store.activeChild
  // Passet planeras EN gång vid start (medvetet: profilen uppdateras under passet).
  // Blev passet avbrutet tidigare i dag fortsätter det där det var.
  const resumed = useMemo(() => child && resumable(child, todayISO(), store.sessionMomentId, store.sessionFocused), [])  // eslint-disable-line react-hooks/exhaustive-deps
  const initialSlots = useMemo<Slot[]>(() => {
    if (!child) return []
    if (resumed) return resumed.slots
    const plan = composeSession(child, todayISO(), store.sessionMomentId, store.sessionFocused)
    const out: Slot[] = []
    for (const part of plan.parts) {
      for (let i = 0; i < part.taskCount; i++) {
        out.push({ kind: part.kind, momentId: part.momentId, partKey: `${part.kind}:${part.momentId}` })
      }
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Slots kan bytas under passet: väljer barnet "lättare uppgifter" ersätts
  // resten av momentets uppgifter med en förkunskap (spärren).
  const [slots, setSlots] = useState<Slot[]>(initialSlots)

  const [index, setIndex] = useState(resumed?.index ?? 0)
  // Passets uppgifter hittills: ingen kommer två gånger, och samma sorts
  // fråga helst inte två gånger i rad (freshTaskForPart).
  const drawn = useRef<Task[]>([])
  const draw = (momentId: string, kind: Slot['kind'], calm?: 'lugn' | 'sank', twin?: string): Task => {
    const t = freshTaskForPart(child!, momentId, kind, calm, drawn.current, twin)
    drawn.current = [...drawn.current, t]
    return t
  }
  const [task, setTask] = useState<Task | null>(() =>
    child && slots.length > 0 ? draw(slots[index].momentId, slots[index].kind) : null,
  )
  // Bossens tur (engine/boss-turn.ts): en eller två gånger per pass står
  // världens boss där och har räknat fel på just den här uppgiften.
  const bossPlaces = useRef(bossTurnPlaces(slots.length).filter((p) => p > index))
  const [bossTurn, setBossTurn] = useState<BossTurnInfo>()
  const [correctCount, setCorrectCount] = useState(resumed?.correct ?? 0)
  const [combo, setCombo] = useState(0)
  /** Fel som barnet själv rättade efter ledtråden. */
  const [selfFixed, setSelfFixed] = useState(resumed?.selfFixed ?? 0)
  const coinsBefore = useRef(child?.petProgress.coins ?? 0)
  /** Räknas upp vid varje rätt svar, även omförsök: sällskapet på vägen skuttar. */
  const [cheer, setCheer] = useState(0)
  // "Kalla handen": felsvit i följd (första försök; +1 om även omförsöket
  // missas). 2 i rad → ingen +1-krydda; 3 i rad eller dubbelmiss → nästa
  // uppgift ett steg NER, med en varm rad från Pi. Rätt svar nollställer.
  const coldStreak = useRef(0)
  const dropNext = useRef(false)
  const calmActive = useRef(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(0)
  /** StrictMode kör effekter två gånger: passet räknas en. */
  const counted = useRef(false)
  const countedDone = useRef(false)
  const showToast = (text: string): void => {
    window.clearTimeout(toastTimer.current)
    setToast(text)
    toastTimer.current = window.setTimeout(() => setToast(''), 4200)
  }
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])
  useEffect(() => {
    if (!counted.current && slots.length > 0) {
      counted.current = true
      store.countUse(resumed ? 'passFortsatt' : 'passBorjat')
    }
    if (resumed) showToast(`Välkommen tillbaka! Vi fortsätter där du var: ${resumed.index} av ${resumed.slots.length} är klara.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  /** Sorten som gick fel två gånger, och passets plats där den kommer igen. */
  const twin = useRef<{ at: number; momentId: string; frame: string } | undefined>(undefined)
  const twinNow = useRef(false)
  const [chatOpen, setChatOpen] = useState(false)
  // Pi-samtal per uppgift: nyckel = uppgiftens identitet. Så överlever samtalet
  // att panelen stängs/öppnas för SAMMA uppgift, men börjar om vid ny uppgift.
  const [chatThreads, setChatThreads] = useState<Record<string, ChatMessage[]>>({})
  const scratchHandle = useRef<ScratchPadHandle>()
  // "Pi visar först": lösta exempel innan ett helt nytt moment övas.
  const [introDone, setIntroDone] = useState(false)
  // "Visa igen": barnet kan när som helst be Pi förklara momentet en gång till.
  const [replayFor, setReplayFor] = useState<string>()
  const introMomentId = useMemo(() => {
    if (!child) return undefined
    const firstNew = slots.find((s) => s.kind === 'nytt')
    if (!firstNew) return undefined
    const skill = child.skills[firstNew.momentId]
    return (skill?.attempts ?? 0) === 0 ? firstNew.momentId : undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Spärren (engine/struggle.ts): svaren i följd per moment, ett väntande
  // stopp som visas när barnet går vidare, och kortet som visas nu.
  const recentByMoment = useRef(new Map<string, RecentAnswer[]>())
  const pendingStop = useRef<'gissar' | 'kampar'>()
  const [stop, setStop] = useState<{ kind: CardKind; answered: boolean } | null>(null)
  // "Hur går det?" (dec 2026): har ingen uppgift besvarats på ett par
  // minuter frågar Pi vänligt om barnet vill ha hjälp — en gång per uppgift.
  // Fångar både den som fastnat och den som sitter av tiden, utan klocka
  // och utan att någon tid dras eller något bokförs som fel.
  const [answeredNow, setAnsweredNow] = useState(false)
  const nudged = useRef(false)
  // Moment utan lättare förkunskap: nivån hålls nere resten av passet.
  const keepLow = useRef(new Set<string>())
  // Repetitionsresultat per moment: [rätt, totalt]
  const reviewTally = useRef(new Map<string, [number, number]>())
  const reviewsFinished = useRef(new Set<string>())
  // Nytt-delens facit: [rätt, totalt] — styr om koll-erbjudandet tjänas.
  const nyttTally = useRef<[number, number]>(resumed?.nytt ?? [0, 0])

  // Skattkista: en beständig, kosmetisk världsgåva efter ett starkt pass.
  // (Förr en bonusuppgift som räknades som träning — gåvan påverkar i
  // stället ingenting i motorn, princip 3.)
  const [chestPhase, setChestPhase] = useState<'none' | 'reveal' | 'closed'>('none')
  const [chestGiftId, setChestGiftId] = useState<string>()
  const chestRolled = useRef(false)
  const doneNow = index >= slots.length
  // Världen barnet tränade i: nytt-delens moment, annars passets första.
  // Där hittas vännen och därifrån kommer kistans gåva.
  const trainedWorldId = slots.length > 0
    ? momentById((slots.find((s) => s.kind === 'nytt') ?? slots[0]).momentId).worldId
    : undefined

  // Kvällslägret: ett AVSLUTAT pass ger dagens mynt (vana, inte rättprocent).
  // Motorn sparar dagen, så StrictMode och återbesök aldrig ger dubbelt.
  useEffect(() => {
    if (doneNow && trainedWorldId) {
      store.completePetPractice(index, slots.length, trainedWorldId)
      if (!countedDone.current) { countedDone.current = true; store.countUse('passKlart') }
      store.keepSessionPlace(undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneNow])

  useEffect(() => {
    if (!doneNow || chestRolled.current || !child || !trainedWorldId) return
    chestRolled.current = true
    const ratio = slots.length > 0 ? correctCount / slots.length : 0
    // Kista bara efter STARKT pass (≥6 uppgifter), och ALDRIG i det fokuserade
    // flödet som leder till Pi-kollen. UI-slump → Math.random ok här.
    const eligible = !store.sessionFocused && ratio >= 0.8 && slots.length >= 6
    const petWorlds = child.petProgress.pets.map((pet) => pet.foundInWorldId)
    const available = eligibleChestGifts(trainedWorldId, child.worldGifts, petWorlds)
    if (eligible && available.length > 0 && Math.random() < CHEST_CHANCE) {
      const gift = available[Math.floor(Math.random() * available.length)]
      // Spara FÖRE avslöjandet, så gåvan inte försvinner om appen stängs.
      store.claimWorldGift(gift.id)
      setChestGiftId(gift.id)
      setChestPhase('reveal')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneNow])

  // Ett förtjänat koll-erbjudande är BESTÄNDIGT: när nytt-delen slutar starkt
  // (≥80 % — fokuserad ELLER vanligt pass, samma regel) markeras momentet
  // "redo för Pis koll" (boss-ready) redan här — INNAN kollen ens erbjuds.
  // Avbryter barnet kollen väntar den kvar på nodens ring ("visa vad du
  // kan!") och i gula knappen, med obegränsade omförsök precis som väktaren.
  // Utan detta försvann inbjudan med passets arbetsminne och en hel
  // omträning krävdes (äldsta barnet avbröt, aug 2026). Kravet på ett HELT
  // nytt-block (≥8 uppgifter) skiljer ett förtjänat erbjudande från ett
  // avbrutet pass med 2/2 rätt.
  useEffect(() => {
    if (!doneNow || !child) return
    const trainedId = slots.find((s) => s.kind === 'nytt')?.momentId
    if (!trainedId) return
    const m = child.skills[trainedId]?.mastery
    const [right, total] = nyttTally.current
    if (total >= 8 && right / total >= 0.8 && m !== 'mastered' && m !== 'star') {
      store.markCheckReady(trainedId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneNow])

  // Pi:s stilla fråga: klockan börjar om för varje uppgift och står still
  // medan genomgång, chatt eller ett annat kort är framme.
  const nudgeSlot = slots[index]
  const introShowing = !!nudgeSlot && ((nudgeSlot.kind === 'nytt' && nudgeSlot.momentId === introMomentId && !introDone) || replayFor !== undefined)
  useEffect(() => { setAnsweredNow(false); nudged.current = false }, [task])
  useEffect(() => {
    if (!child || !nudgeSlot || !task || answeredNow || stop || introShowing || chatOpen || nudged.current) return
    const id = window.setTimeout(() => {
      nudged.current = true
      setStop({ kind: 'stilla', answered: false })
      if (needsReadAloud(child.schoolYear)) speak(stopSpeech('stilla', true))
    }, (task.columnar ? NUDGE_COLUMNAR_S : NUDGE_S) * 1000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task, answeredNow, stop, introShowing, chatOpen, nudgeSlot])

  if (!child) return null
  // FK (~6 år) läser inte flytande → korta, varma slutkort. Åk 1+ som förut.
  const isFK = child.schoolYear === 'F'

  if (slots.length === 0 || !task) {
    return (
      <EndCard
        title="Allt är klart här!"
        text="Det finns inget nytt att träna just nu — kika på kartan eller kom tillbaka i morgon."
        onDone={() => store.go('home')}
      />
    )
  }

  const slot = slots[index]
  const done = index >= slots.length

  const handleComplete = (result: TaskResult): void => {
    setAnsweredNow(true)
    const streak = result.correct ? combo + 1 : 0
    store.recordAnswer(task, result.correct, result.elapsedMs, CONTEXT[slot.kind], result.given, result.scratchPng, streak, result.misconception)
    if (bossTurn && result.correct) store.countUse('bossRatt')
    if (result.correct) {
      setCheer((n) => n + 1)
      setCorrectCount((n) => n + 1)
      if (twinNow.current) showToast('Den sorten sitter nu! Du gav inte upp. ⭐')
      coldStreak.current = 0
      const next = combo + 1
      setCombo(next)
      // Combofirande vid 3, 5, 8, 12 … — belönar uthållig noggrannhet.
      if (next === 3 || next === 5 || next === 8 || (next >= 12 && next % 4 === 0)) {
        sfx.combo(next)
        fireConfetti({ count: 30 + next * 6 })
      }
    } else {
      setCombo(0)
      coldStreak.current += 1
    }
    // Spärren: gissar eller kämpar barnet på det här momentet?
    const recent = [...(recentByMoment.current.get(slot.momentId) ?? []), { correct: result.correct, elapsedMs: result.elapsedMs }]
    const struggle = detectStruggle(recent)
    if (struggle) {
      pendingStop.current = struggle
      store.logStruggle(slot.momentId, struggle)
      recentByMoment.current.set(slot.momentId, [])
    } else {
      recentByMoment.current.set(slot.momentId, recent)
    }
    if (slot.kind === 'uppvarmning') {
      const tally = reviewTally.current.get(slot.momentId) ?? [0, 0]
      reviewTally.current.set(slot.momentId, [tally[0] + (result.correct ? 1 : 0), tally[1] + 1])
    }
    if (slot.kind === 'nytt') {
      nyttTally.current = [nyttTally.current[0] + (result.correct ? 1 : 0), nyttTally.current[1] + 1]
    }
    store.keepSessionPlace({
      day: todayISO(), momentId: store.sessionMomentId, focused: store.sessionFocused, slots, index: index + 1,
      correct: correctCount + (result.correct ? 1 : 0), selfFixed, nytt: nyttTally.current,
    })
  }

  // Ledtrappans omförsök: rätt → sviten bruten; fel på BÅDA försöken →
  // nästa uppgift läggs ett steg lägre (bottenledtrådens fortsättning).
  const handleRetryResult = (correct: boolean): void => {
    grantWork(WORK_ANSWER_S) // omförsök efter ledtråd är också arbete
    if (correct) { coldStreak.current = 0; setCheer((n) => n + 1); setSelfFixed((n) => n + 1) }
    else {
      dropNext.current = true
      // Facit visades. Två uppgifter senare får barnet samma sort igen med nya
      // tal, så att det får VISA att det förstod i stället för att gå vidare
      // med ett fel som sista minne (granskning dec 2026).
      if (task && !twin.current) twin.current = { at: index + 2, momentId: slot.momentId, frame: taskFrame(task) }
    }
  }

  const advance = (): void => {
    // Ett väntande stopp från spärren visas innan nästa uppgift.
    if (pendingStop.current) {
      openStop(pendingStop.current, true)
      pendingStop.current = undefined
      return
    }
    doAdvance(slots)
  }

  /** Visa spärrens kort. Förskoleklassbarn läser inte själva — kortet läses
      upp direkt, i själva trycket (iPad släpper bara fram ljud i en gest). */
  const openStop = (kind: CardKind, answered: boolean): void => {
    setStop({ kind, answered })
    if (needsReadAloud(child.schoolYear)) speak(stopSpeech(kind, true))
  }

  /** Spärrens "lättare uppgifter": momentet vilar i dag, och resten av dess
      uppgifter i passet byts mot en förkunskap (eller hålls på lägsta nivå
      när ingen förkunskap finns). */
  const easier = (from: number): Slot[] => {
    const m = slot.momentId
    store.restMoment(m)
    const alt = easierMomentFor(m, child.skills)
    if (!alt) { keepLow.current.add(m); return slots }
    const next = slots.map((s, i) => (i >= from && s.momentId === m ? { ...s, momentId: alt, partKey: `${s.kind}:${alt}` } : s))
    setSlots(next)
    return next
  }

  const closeStop = (choice: 'vidare' | 'film' | 'lattare'): void => {
    const current = stop
    setStop(null)
    if (!current) return
    if (current.answered) {
      const list = choice === 'lattare' ? easier(index + 1) : slots
      doAdvance(list)
      if (choice === 'film') setReplayFor(slot.momentId)
      return
    }
    // "För svårt?" eller "Hur går det?" mitt i en uppgift: den är inte besvarad än.
    if (current.kind === 'stilla' && choice === 'lattare') store.logStruggle(slot.momentId, 'for-svart')
    if (choice === 'film') setReplayFor(slot.momentId)
    if (choice === 'lattare') {
      const list = easier(index)
      setTask(draw(list[index].momentId, list[index].kind, 'sank'))
      setBossTurn(undefined)
    }
  }

  const doAdvance = (slots: Slot[]): void => {
    // Pi-panelen stängs vid uppgiftsbyte — samtalet gällde FÖRRA uppgiften
    // (trådarna är redan per uppgift) och panelen ska inte skymma den nya.
    setChatOpen(false)
    // Avsluta repetitionsutvärderingen när momentets uppvärmning är slut.
    const next = index + 1
    if (slot.kind === 'uppvarmning' && !reviewsFinished.current.has(slot.momentId)) {
      const isLastOfPart = next >= slots.length || slots[next].partKey !== slot.partKey
      if (isLastOfPart) {
        const [right, total] = reviewTally.current.get(slot.momentId) ?? [0, 0]
        store.finishReview(slot.momentId, total > 0 && right / total >= 0.75)
        reviewsFinished.current.add(slot.momentId)
      }
    }
    if (next >= slots.length) {
      setIndex(next)
      return
    }
    // Kalla handen: styr nästa uppgifts nivå efter den senaste felsviten.
    const calm = dropNext.current || coldStreak.current >= 3 ? 'sank' as const
      : coldStreak.current >= 2 ? 'lugn' as const : undefined
    dropNext.current = false
    if (calm === 'sank' && !calmActive.current) {
      // Visas en gång per aktivering — varm, aldrig skuldbeläggande.
      calmActive.current = true
      showToast('Vi tar det lite lugnare — du bestämmer takten! 💛')
    }
    if (calm !== 'sank') calmActive.current = false
    setIndex(next)
    const low = keepLow.current.has(slots[next].momentId) ? 'sank' as const : calm
    const t = twin.current
    const again = !!t && next >= t.at && slots[next].momentId === t.momentId
    if (again) twin.current = undefined
    const drawnTask = draw(slots[next].momentId, slots[next].kind, low, again ? t.frame : undefined)
    setTask(drawnTask)
    // Aldrig när barnet just har kämpat: då är det barnets tur, inte bossens.
    const said = bossPlaces.current[0] <= next && !again && low !== 'sank' ? bossAnswer(drawnTask) : undefined
    if (said) { bossPlaces.current = bossPlaces.current.slice(1); store.countUse('bossVisad') }
    setBossTurn(said ? { worldId: momentById(slots[next].momentId).worldId, said, turn: child.answers.length } : undefined)
    // Skylten bara när det verkligen blev samma sort.
    twinNow.current = again && taskFrame(drawnTask) === t.frame
    if (twinNow.current) showToast('Den här sorten var klurig nyss. Nu kan du mer, prova igen!')
  }

  const closeIntro = (how: 'genomgangSedd' | 'genomgangHoppad'): void => {
    // "Visa igen" räknas för sig: barnet bad själv om hjälpen.
    store.countUse(replayFor ? 'genomgangIgen' : how)
    setIntroDone(true)
    setReplayFor(undefined)
  }

  const closeChest = (): void => {
    setChestPhase('closed')
    fireConfetti({ count: 45, power: 0.85 })
  }

  if (done) {
    const ratio = correctCount / slots.length
    const strong = ratio >= 0.8
    // Under hälften rätt säger vi inte siffran: "0 av 8 rätt!" till en
    // sexåring är inget beröm (lärarens granskning dec 2026).
    const score = ratio >= 0.5 ? `${correctCount} av ${slots.length} rätt` : ''
    // Felfritt pass (minst 6 uppgifter) firas särskilt — noggrannhet, inte fart.
    const flawless = correctCount === slots.length && slots.length >= 6
    // Mjuk återkomstkrok: lågan växer i morgon (vana — aldrig fart/jämförelse).
    const streakHook = strong && child.streak.days >= 1
      ? ` Kom tillbaka i morgon så växer din låga till ${child.streak.days + 1}! 🔥`
      : ''
    const trainedId = slots.find((s) => s.kind === 'nytt')?.momentId
    const trained = trainedId ? child.skills[trainedId] : undefined
    const trainedMoment = trainedId ? momentById(trainedId) : undefined
    const alreadyDone = trained?.mastery === 'mastered' || trained?.mastery === 'star'

    // NODEN BLIR KLAR via Pis korta kunskapskoll — aldrig via en boss (bossen
    // bor bara i slutet av varje värld). Gick den fokuserade nod-träningen bra
    // leder vi DIREKT in i kollen, så noden kan bli klar på plats utan att leta
    // på kartan. (Val med föräldern: "kort Pi-koll direkt efter".)
    // Kollen vaknar först en senare dag än första träningen (förälderns
    // beslut okt 2026): första dagen blir det ett varmt "i morgon" i stället.
    const checkWaitsForTomorrow = !!trained && !alreadyDone && !practicedOnEarlierDay(trained, todayISO())
    if (store.sessionFocused && trainedId && trainedMoment && strong && !alreadyDone && !checkWaitsForTomorrow) {
      return (
        <EndCard
          title="Superjobbat!"
          text={isFK
            ? `${correctCount} av ${slots.length} rätt! ⭐ Visa Pi vad du kan!`
            : `${correctCount} av ${slots.length} rätt! Nu vill Pi se vad du kan — klarar du kollen blir ${trainedMoment.title} klart. ✓`}
          buttonText={isFK ? 'Visa Pi! ▶' : 'Visa vad du kan för Pi ▶'}
          onDone={() => store.startBattle(trainedId, 'check')}
          celebrate
        />
      )
    }

    // Världsgåvan avslöjas FÖRE den vanliga slutsammanfattningen och
    // nämns sedan överst i slutkortet.
    const chestGift: WorldGift | undefined = chestGiftId ? giftById(chestGiftId) : undefined
    if (chestPhase === 'reveal' && chestGift) {
      return (
        <WorldGiftChest
          gift={chestGift}
          title="Pi hittade en skattkista!"
          subtitle="Gåvan är redan sparad i ditt äventyr."
          onClose={closeChest}
        />
      )
    }
    const chestPrefix = chestPhase === 'closed' && chestGift ? `Världsgåvan ${chestGift.name} är din! 🎁 ` : ''

    let nextStep = ''
    // Efter ett nytt barns första pass kan en väktare stå på tur: lova då
    // inte "i morgon" eller "nästa pass" i ett moment bakom porten.
    const gateYear = pendingGuardianYear(child)
    if (gateYear && trainedMoment && !alreadyDone) {
      const { name } = guardianForYear(gateYear)
      // En vän bakom stenen räcker som löfte: den kommer före väktaren.
      nextStep = canMeetFriend(child, new Date()) ? '' : isFK ? `Nu väntar ${name}! ⚔` : `Nu väntar ${name} vid porten till nästa årskurs!`
    } else if (trainedMoment && trained) {
      if (alreadyDone) {
        nextStep = isFK
          ? 'Klart! ✓ Bra jobbat!'
          : `${trainedMoment.title} är klart! Vill du testa diamantnivån trycker du på noden på kartan.`
      } else if (strong && checkWaitsForTomorrow) {
        // Starkt första pass: kollen väntar till i morgon — det som sitter
        // efter en natts sömn är det som verkligen är inlärt.
        nextStep = isFK
          ? 'I morgon vill Pi se vad du kan! 🌙'
          : `I morgon vill Pi se vad du kan i ${trainedMoment.title}. Det man sovit på sitter bäst!`
      } else if (store.sessionFocused) {
        // Fokuserad träning men inte stark nog än → mer träning, sedan Pis koll.
        nextStep = isFK
          ? 'Träna lite till! 💪'
          : `Träna ${trainedMoment.title} lite till, så visar du snart Pi vad du kan!`
      } else {
        nextStep = isFK
          ? ''
          : `Nästa pass fortsätter med ${trainedMoment.title}.`
      }
    } else {
      nextStep = isFK
        ? (strong ? 'Grymt! 🌟' : 'Bra kämpat! 💪')
        : (strong ? 'Du är på väg att bemästra det här!' : 'Varje försök gör dig starkare — i morgon tar vi det igen!')
    }
    // Tog dagstiden slut UNDER passet (nåden lät det spelas klart)? Säg det
    // varmt här och gå till tids-slut-skärmen — inte till en låst karta.
    const timeOut = store.secondsLeftToday(child) <= 0
    const timeNote = timeOut ? (isFK ? ' Nu är tiden slut — sov gott! 🌙' : ' Dagens tid är slut — i morgon fortsätter äventyret! 🌙') : ''
    return (
      <EndCard
        title={flawless ? 'Felfritt! ⭐' : strong ? 'Superjobbat!' : ratio >= 0.6 ? 'Bra jobbat!' : 'Bra kämpat!'}
        // FK: kort och varmt utan den längre streak-meningen.
        text={isFK
          ? `${chestPrefix}${score ? `${score}! ` : ''}${nextStep}${timeNote}`
          : !score ? `${chestPrefix}Det där var svårt, och du gav inte upp. Pi tar fram lättare uppgifter nästa gång.${timeNote}`
          : `${chestPrefix}${score}${flawless ? ' — varenda en!' : '.'} ${nextStep}${streakHook}${timeNote}`}
        onDone={() => store.go(canMeetFriend(child, new Date()) ? 'pet-home' : timeOut ? 'time-up' : 'home')}
        // En väntande vän är passets bästa ögonblick: huvudknappen, inte en blek
        // sidoknapp. Säger knappen sten så går den till stenen, alltid.
        buttonText={canMeetFriend(child, new Date()) ? 'Det prasslar bakom en sten … ▶' : undefined}
        spokenAfter={canMeetFriend(child, new Date()) ? 'Hör du? Det prasslar bakom en sten. Tryck på den stora knappen!' : ''}
        // Lägerknappen bara när lägret faktiskt tar emot (öppet, snabbtitt
        // kvar eller en vän som väntar) — inte en dörr som stängs direkt.
        secondaryText={canMeetFriend(child, new Date()) ? undefined
          : child.petProgress.pets.length > 0 && campAccess(child, new Date()) !== 'closed-before' && campAccess(child, new Date()) !== 'closed-after' && campAccess(child, new Date()) !== 'closed-work' ? 'Till Kvällslägret' : undefined}
        onSecondary={() => store.go('pet-home')}
        celebrate={strong}
        extra={<>
          <JourneyEnd child={child} worldId={trainedWorldId!} selfFixed={selfFixed} coins={child.petProgress.coins - coinsBefore.current} />
          {/* En ny vän bakom stenen räcker som händelse den dagen. */}
          {!canMeetFriend(child, new Date()) && <BlunderCard momentId={trainedId ?? slots[0].momentId} day={todayISO()} youngest={isFK || child.schoolYear === '1'} />}
        </>}
      />
    )
  }

  const moment = momentById(slot.momentId)
  // Uppgiftens identitet (samma nyckel som TaskRunner) — Pi-samtalet knyts hit.
  const taskKey = `${index}-${task.ref.seed}`
  const showIntro = (slot.kind === 'nytt' && slot.momentId === introMomentId && !introDone) || replayFor !== undefined
  const chatAvailable = chatReadyFor(child)
  // Världstema bakom uppgiften: den målade världsbilden syns runt kanterna,
  // men en varm pergamentslöja är tät i mitten så uppgiftstexten är knivskarp.
  // Bakgrunden byter värld i takt med att man rör sig mellan moment i passet.
  const theme = worldTheme(moment.worldId)
  const worldBg = `${import.meta.env.BASE_URL}art/world/${moment.worldId}.webp`

  return (
    <div className="screen-fade" style={{
      // env(safe-area-inset-top): annars hamnar Avsluta-raden under iOS-klockan
      // i hemskärmsläge (viewport-fit=cover). Bakgrunden fyller ändå kant till kant.
      // height (inte minHeight): roten MÅSTE vara höjdbegränsad för att
      // uppgiftskolumnens egen scroll ska greppa — body är fastnaglad och
      // scrollar aldrig, så en rot som växer med innehållet klipper knappsatsen
      // utanför skärmen (förälderns foto: diagramuppgift på iPad, aug 2026).
      height: '100%', display: 'flex', flexDirection: 'column',
      padding: 'calc(10px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))',
      position: 'relative', overflow: 'hidden',
      background: `url(${worldBg}) center / cover no-repeat, ${theme.sky}`,
    }}>
      {/* Pergamentslöja: tät i mitten (läsbarhet), tunnare mot kanten där
          världsscenen ramar in uppgiften. */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
        background: 'radial-gradient(ellipse 82% 78% at 50% 46%, rgba(245,238,222,.8) 0%, rgba(245,238,222,.72) 42%, rgba(245,238,222,.34) 82%, rgba(244,236,218,.06) 100%)',
      }} />
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <button className="chip" onClick={() => store.go('home')}>✕ Avsluta</button>
        <SoundToggle />
        <span style={{ flex: 1 }} />
        {combo >= 3 && !showIntro && (
          <span key={combo} className="chip pop-big" style={{ borderColor: 'var(--sun)', color: 'var(--sun-ink)', background: '#FFF1D6', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Icon name="eld" size={14} /> {combo} i rad!
          </span>
        )}
        <span className="chip" style={{ color: '#EADFC6' }}>
          {showIntro ? 'Pi visar först' : `${PART_LABEL[slot.kind]} · ${moment.title}`}
        </span>
        {/* Introduktionen går att se igen — förr visades den en gång och sedan aldrig mer. */}
        {!showIntro && slot.kind === 'nytt' && momentIntro(slot.momentId) && (
          <button className="chip" onClick={() => setReplayFor(slot.momentId)}>💡 Visa igen</button>
        )}
        {/* Barnet ska enkelt kunna säga till — det är aldrig fel att trycka här. */}
        {!showIntro && !stop && (
          <button className="chip" onClick={() => { store.logStruggle(slot.momentId, 'for-svart'); openStop('for-svart', false) }}>😟 För svårt?</button>
        )}
      </div>
      {!showIntro && (
        <JourneyWalk child={child} progress={(index + (answeredNow ? 1 : 0)) / slots.length} cheer={cheer} />
      )}
      {showIntro ? (
        <PiVisar key={`${slot.momentId}-${replayFor ?? ''}`} momentId={replayFor ?? slot.momentId} onDone={() => closeIntro('genomgangSedd')} onSkip={() => closeIntro('genomgangHoppad')} />
      ) : (
      <TaskRunner
        key={`${index}-${task.ref.seed}`}
        task={task}
        mode="ovning"
        firstTask={index === 0}
        onComplete={handleComplete}
        onRetryResult={handleRetryResult}
        bossTurn={bossTurn}
        onNext={advance}
        onScratchHandle={(h) => { scratchHandle.current = h }}
        onScratchDraw={() => setChatOpen(false)}
        onOpenChat={chatAvailable ? () => { sfx.whoosh(); setChatOpen(true) } : undefined}
      />
      )}
      </div>

      {stop && (
        <StopCard
          kind={stop.kind}
          hasFilm={!!momentIntro(slot.momentId) || hasLesson(slot.momentId)}
          canEasier={!!easierMomentFor(slot.momentId, child.skills) || !keepLow.current.has(slot.momentId)}
          isFK={child.schoolYear === 'F'}
          onChoose={closeStop}
        />
      )}

      {/* Kalla handen-skylten: nästa uppgift lades ett steg ner. Varm och kort —
          barnet ska känna omsorg, aldrig "du misslyckades". */}
      {toast && (
        <div className="pop-big" style={{
          // Nere till höger, bredvid vandringen: överst täckte den frågan just
          // för barnet som kämpar, och längst ner i mitten täckte den "Nästa".
          position: 'absolute', right: 16, bottom: 86, zIndex: 30, pointerEvents: 'none',
          display: 'flex', alignItems: 'center', gap: 8, maxWidth: 340,
          background: 'linear-gradient(rgba(246,236,212,.97), rgba(230,213,176,.97))',
          border: '2px solid #7A6544', borderRadius: 14, padding: '8px 14px',
          fontWeight: 800, fontSize: 13.5, color: '#3E3016', lineHeight: 1.3,
          boxShadow: '0 4px 14px rgba(0,0,0,.35)',
        }}>
          <Pi mood="glad" size={34} />
          <span>{toast}</span>
        </div>
      )}

      {/* Mattekompisen Pi — bara i övningspass, aldrig i strider. */}
      {chatAvailable && !showIntro && !chatOpen && (
        <button
          onClick={() => { sfx.whoosh(); setChatOpen(true) }}
          aria-label="Prata med Mattekompisen Pi"
          className="float-soft"
          style={{
            position: 'absolute', right: 16, bottom: 14, zIndex: 15,
            width: 62, height: 62, borderRadius: '50%', background: 'var(--card)',
            border: '3px solid var(--primary)', boxShadow: '0 4px 12px rgba(40,30,80,.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        ><Pi mood="glad" size={40} /></button>
      )}
      {chatAvailable && chatOpen && (
        <ChatPanel
          context={{
            childName: child.name,
            childAge: new Date().getFullYear() - child.birthYear,
            momentTitle: moment.title,
            currentTaskPrompt: task.prompt,
            method: momentMethod(moment.id),
            visualDescription: describeVisual(task.visual),
          }}
          messages={chatThreads[taskKey] ?? []}
          onMessagesChange={(msgs) => setChatThreads((t) => ({ ...t, [taskKey]: msgs }))}
          getScratch={() => scratchHandle.current?.snapshot()}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  )
}

export function EndCard({ title, text, onDone, buttonText = 'Till kartan ▶', celebrate = false, grand = false, grandBanner, grandSub, secondaryText, onSecondary, exitText, onExit, spokenAfter = '', extra, guest }: {
  title: string; text: string; onDone(): void; buttonText?: string; celebrate?: boolean
  /** grand = spelets KLIMAX (världsboss): större fanfar, guldband, tredje
      konfettivåg — klimax ska kännas skilt från en bra vardagsdag. */
  grand?: boolean; grandBanner?: string; grandSub?: string
  /** Valfri andra väg (t.ex. "Träna lite till" efter förlorad koll) —
      barnet väljer själv, och Pi säger inget som knapparna motsäger. */
  secondaryText?: string; onSecondary?(): void
  /** Diskret utväg (chip) under knapparna — inget kort får sakna väg ut. */
  exitText?: string; onExit?(): void
  /** Läses upp efter texten: vad knappen gör, för den som inte läser. */
  spokenAfter?: string
  /** Visas mellan texten och knapparna (t.ex. missade frågor). */
  extra?: React.ReactNode
  /** Bild som står bredvid hjälten i stället för Pi (väktaren som bugar). */
  guest?: string
}) {
  const store = useStore()
  const hero = store.activeChild?.hero
  // iPad-remsan bakom home-indikatorn målas med dokumentets bakgrund — den
  // måste följa firandescenens varma mörkbruna kant (se useDocumentBackground).
  useDocumentBackground(celebrate ? '#1D1307' : undefined)
  // Yngsta barnet läser inte: slutkortet säger sig självt, efter fanfaren.
  const readAloud = needsReadAloud(store.activeChild?.schoolYear)
  // Texten läses ur en ref: vännen bakom stenen bokförs just EFTER att kortet
  // visats, och rösten ska säga det som står där när den börjar.
  const spokenRef = useRef('')
  spokenRef.current = `${title} ${text} ${spokenAfter}`.trim()
  useEffect(() => {
    if (!readAloud || !ttsAvailable() || isMuted()) return
    const t = window.setTimeout(() => speak(spokenRef.current), 900)
    return () => { window.clearTimeout(t); stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Firandet (fanfar + fyrverkeri) avfyras exakt en gång när kortet visas.
  // En andra, lättare våg strax efter så segern känns rejält episk.
  useEffect(() => {
    if (!celebrate) return
    if (grand) sfx.fanfarStor()
    else sfx.fanfar()
    fireConfetti({ power: grand ? 1.4 : 1.15 })
    const t = window.setTimeout(() => fireConfetti({ count: grand ? 130 : 90, power: 0.9 }), 650)
    const t2 = grand ? window.setTimeout(() => fireConfetti({ count: 110, power: 1.1 }), 1400) : undefined
    if (t2 !== undefined) {
      return () => { window.clearTimeout(t); window.clearTimeout(t2) }
    }
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 12, padding: 30, textAlign: 'center',
      position: 'relative', overflow: 'hidden',
      // Vid seger byts det lugna pergamentet mot en dramatisk mörk-gyllene
      // scen så strålar, gnistor och guldkonfetti lyser — text blir ljus.
      ...(celebrate ? {
        background: 'radial-gradient(ellipse 92% 82% at 50% 42%, #4A3418 0%, #2A1C0C 52%, #150E05 100%)',
        ...({ '--ink': '#FBF3DE', '--muted': '#E7D3AC' } as React.CSSProperties),
      } : {}),
    }}>
      {celebrate && (
        <>
          {/* Långsamt roterande gyllene strålkrans bakom hjälten. */}
          <div aria-hidden="true" style={{
            // Måste täcka HELA skärmen — centrerad på mitten och rejält större än
            // vyn, med opak maskkärna långt ut i hörnen (ingen synlig cirkelkant).
            position: 'absolute', left: '50%', top: '50%', width: '260vmax', height: '260vmax',
            transform: 'translate(-50%,-50%)', pointerEvents: 'none', zIndex: 0, opacity: 0.55,
            background: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,214,120,.17) 0deg 7deg, rgba(255,214,120,0) 7deg 15deg)',
            maskImage: 'radial-gradient(circle at 50% 50%, #000 0%, #000 52%, transparent 86%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 0%, #000 52%, transparent 86%)',
            animation: 'ray-spin 46s linear infinite',
          }} />
          {/* Varm glöd i mitten. */}
          <div aria-hidden="true" style={{
            position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
            background: 'radial-gradient(ellipse 55% 46% at 50% 40%, rgba(255,201,77,.3), rgba(255,201,77,0) 70%)',
          }} />
          {/* Svävande gnistor. */}
          {Array.from({ length: 12 }).map((_, i) => {
            const s = i * 43
            return <span key={i} className="glint" style={{
              left: `${8 + (s * 3) % 84}%`, top: `${12 + (s * 7) % 64}%`,
              width: 8 + (s % 7), height: 8 + (s % 7), zIndex: 1,
              ['--glow' as string]: i % 2 ? '#FFE7A8' : '#FFC94D',
              ['--dur' as string]: `${2 + (s % 4) * 0.6}s`, animationDelay: `${-(s % 5) * 0.4}s`,
            } as React.CSSProperties} />
          })}
        </>
      )}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        {/* Vid seger firar barnets egen hjälte (om vald), annars Pi. */}
        {celebrate && hero
          ? <div className="bounce-in" style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <HeroImg kind={hero} variant="figur" style={{ height: 200, width: 'auto', maxWidth: 170, filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.6)) drop-shadow(0 0 26px rgba(255,201,77,.45))' }} />
              {guest
                ? <img src={guest} alt="" style={{ height: 230, width: 'auto', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.6))' }} />
                : <Pi mood="hejar" size={70} />}
            </div>
          : <div className="bounce-in">{guest ? <img src={guest} alt="" style={{ display: 'block', height: 230 }} /> : <Pi mood="hejar" size={110} />}</div>}
        {/* Guldbandet: bara vid grand (världsboss) — "VÄRLD ERÖVRAD". */}
        {grand && grandBanner && (
          <div className="pop-big display" style={{
            fontSize: 16, fontWeight: 900, letterSpacing: 2, padding: '7px 18px', borderRadius: 10,
            background: 'linear-gradient(180deg, #FFE7A8, #F3C24A)', color: '#3A2E14',
            border: '2px solid #A97C2E', boxShadow: '0 3px 12px rgba(0,0,0,.5), 0 0 24px rgba(255,201,77,.5)',
          }}>{grandBanner}</div>
        )}
        <h2 className={`pop-big${celebrate ? ' display' : ''}`} style={{
          fontSize: grand ? 34 : celebrate ? 30 : 26, fontWeight: 900, margin: 0, animationDelay: '0.15s',
          ...(celebrate ? { color: '#FFE7A8', textShadow: '0 2px 4px rgba(45,26,4,.9), 0 0 16px rgba(255,201,77,.5)' } : {}),
        }}>{title}</h2>
        <p style={{ color: 'var(--muted)', fontWeight: 700, maxWidth: 440, margin: 0, ...(grand ? { fontSize: 16, fontStyle: 'italic' } : {}) }}>{text}</p>
        {grand && grandSub && <p style={{ color: 'var(--ink)', fontWeight: 800, maxWidth: 440, margin: 0 }}>{grandSub}</p>}
        {extra}
        <div style={{ display: 'flex', gap: 10, marginTop: 4, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={onDone}>{buttonText}</button>
          {secondaryText && onSecondary && (
            <button className="btn btn-quiet" onClick={onSecondary}>{secondaryText}</button>
          )}
        </div>
        {exitText && onExit && (
          <button className="chip" onClick={onExit} style={{ marginTop: 2 }}>{exitText}</button>
        )}
      </div>
    </div>
  )
}

/* Spärrens kort (engine/struggle.ts). Varmt och kort — aldrig "du gjorde
   fel". Vid gissning väntar knappen några sekunder: poängen är att barnet
   faktiskt stannar upp och läser. */
/** Spärrens kort plus Pi:s stilla fråga (bara UI — loggas inte som kamp). */
type CardKind = StruggleKind | 'stilla'
/** Så länge utan svar innan Pi frågar; uppställningar får längre tid. */
const NUDGE_S = 120
const NUDGE_COLUMNAR_S = 240

const STOP_TEXT: Record<CardKind, { title: string; text: string; fk: string }> = {
  stilla: {
    title: 'Hur går det? 🦉',
    text: 'Ta den tid du behöver — det är bra att tänka efter. Vill du ha lite hjälp?',
    fk: 'Hur går det? Vill du ha lite hjälp?',
  },
  gissar: {
    title: 'Stopp en liten stund! 🦉',
    text: 'Du svarar jättesnabbt. Läs uppgiften — eller tryck på högtalaren och lyssna — och tänk efter innan du svarar. Det är helt okej att det tar tid!',
    fk: 'Lyssna på uppgiften och tänk efter. Det får ta tid!',
  },
  kampar: {
    title: 'Det här verkar klurigt just nu',
    text: 'Det är helt okej — det betyder att du lär dig något nytt. Vad vill du göra?',
    fk: 'Det är okej. Vad vill du göra?',
  },
  'for-svart': {
    title: 'Bra att du säger till! 💛',
    text: 'Vi gör det lättare. Vad vill du göra?',
    fk: 'Vad vill du göra?',
  },
}

const STOP_WAIT_S = 4

const stopSpeech = (kind: CardKind, fk: boolean): string => {
  const t = STOP_TEXT[kind]
  return `${t.title.replace(/[🦉💛]/gu, '').trim()}. ${fk ? t.fk : t.text}`
}

function StopCard({ kind, hasFilm, canEasier, isFK, onChoose }: {
  kind: CardKind; hasFilm: boolean; canEasier: boolean; isFK: boolean
  onChoose(choice: 'vidare' | 'film' | 'lattare'): void
}) {
  const t = STOP_TEXT[kind]
  const text = isFK ? t.fk : t.text
  const [wait, setWait] = useState(kind === 'gissar' ? STOP_WAIT_S : 0)
  useEffect(() => {
    if (wait <= 0) return
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(id)
  }, [wait])
  return (
    <div role="dialog" aria-label={t.title} style={{
      position: 'absolute', inset: 0, zIndex: 40, display: 'grid', placeItems: 'center', padding: 16,
      background: 'rgba(30,24,20,.45)',
    }}>
      <div className="pop-big" style={{
        width: 'min(420px, 100%)', padding: '18px 20px', borderRadius: 18, textAlign: 'center',
        background: 'linear-gradient(180deg, #FBF4E2, #F0E6CD)', color: '#35302E',
        border: '2px solid #C9B489', boxShadow: '0 8px 24px rgba(0,0,0,.35)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Pi mood="glad" size={64} /></div>
        <h2 style={{ margin: '6px 0', fontSize: 22, fontWeight: 900 }}>{t.title}</h2>
        <p style={{ margin: '0 0 12px', fontWeight: 700, lineHeight: 1.45 }}>{text}</p>
        <button className="chip" style={{ marginBottom: 10 }} onClick={() => speak(stopSpeech(kind, isFK))}>🔊 Lyssna</button>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {kind === 'gissar' ? (
            <button className="btn btn-primary" disabled={wait > 0} onClick={() => onChoose('vidare')}>
              {wait > 0 ? `Jag tänker efter … ${wait}` : 'Jag tänker efter'}
            </button>
          ) : (
            <>
              {hasFilm && <button className="btn btn-primary" onClick={() => onChoose('film')}>🎬 Se förklaringen igen</button>}
              {canEasier && <button className="btn btn-primary" onClick={() => onChoose('lattare')}>🪜 Lättare uppgifter</button>}
              <button className="btn btn-quiet" onClick={() => onChoose('vidare')}>{kind === 'stilla' ? '🤔 Jag tänker vidare' : '💪 Jag försöker igen'}</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

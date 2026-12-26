import { givenHint, processHint, tagHint } from '../../engine/hints'
import { mix } from '../tints'
import { BossTurn, bossTurnSpeech, type BossTurnInfo } from './BossTurn'
import { sv } from '../../generators/helpers'
import { grantWork, WORK_ANSWER_S } from '../workPulse'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MisconceptionTag, Task } from '../../domain/types'
import { PLAIN_HINTS } from '../../domain/spoken-lines'
import { columnarLayout, type ColumnarCheck } from '../../engine/columnar'
import { matchMisconception } from '../../engine/progress'
import { misconceptionInfo } from '../../engine/misconceptions'
import { isMuted, sfx } from '../../sound'
import { prewarmSpeak, speak, stopSpeaking, ttsAvailable } from '../../tts'
import { Icon, isObjektIcon, ObjektIcon } from './Icon'
import { Pi } from './Pi'
import { Keypad } from './Keypad'
import { RaknePlatta } from './RaknePlatta'
import { ScratchPad, type ScratchPadHandle } from './ScratchPad'
import { TaskVisualView } from './TaskVisualView'
import { Uppstallning } from './Uppstallning'
import { useStore } from '../store'
import { needsReadAloud, readsTaskAloud } from '../useReadAloud'

/* ============================================================
   Uppgiftslöparen — visar en uppgift, tar emot svaret och
   (i övningsläge) ger omedelbar, förklarande återkoppling.

   Lägen:
   - ovning: rätt/fel visas direkt, fel ger pedagogisk förklaring
   - prov:   neutral bekräftelse, inga förklaringar (bosstrid m.m.)
   - diagnos: helt neutralt — inga rätt/fel alls
   ============================================================ */

export interface TaskResult {
  correct: boolean
  elapsedMs: number
  given: number | string
  scratchPng?: string
  /** Feltyp fastställd av uppställningens stegrättning (annars slås den
      upp från slutsvaret i motorn). */
  misconception?: MisconceptionTag
}

interface TaskRunnerProps {
  task: Task
  mode: 'ovning' | 'prov' | 'diagnos'
  withScratch?: boolean
  /** Anropas direkt när svaret ges (alla lägen). */
  onComplete(result: TaskResult): void
  /** Övningsläget: anropas när barnet trycker "Nästa" efter feedbacken. */
  onNext?(): void
  /** Ger föräldern till komponenten åtkomst till kladdytan (chatten: "visa min uträkning"). */
  onScratchHandle?(handle: ScratchPadHandle): void
  /** Visa en liten Pi-nudge ("tryck på ett svar") — sätts bara på första uppgiften. */
  firstTask?: boolean
  /** Om satt visas "Prata med Pi 💬" i ledtrådssteget (bara barn med chatt på).
      Chatten öppnas ALDRIG automatiskt — det här är ett frivilligt knapptryck. */
  onOpenChat?(): void
  /** Övningsläget: utfallet av OMFÖRSÖKET (ledtrappans andra försök). Bokförs
      aldrig i motorn — används av passet för kalla handen (fel på båda
      försöken → nästa uppgift ett steg lägre). */
  onRetryResult?(correct: boolean): void
  /** Barnet börjar rita på kladdytan — passet kan stänga sådant som skymmer
      den (Pi-panelen ligger annars kvar över kladdytan). */
  onScratchDraw?(): void
  /** Bossens tur: han har redan svarat fel på uppgiften, och barnet rättar. */
  bossTurn?: BossTurnInfo
}

const parseNumeric = (raw: string): number => Number(raw.replace('−', '-').replace(',', '.'))

/* Uppgiftsinnehållet (svarsknappar, feedback-kort, kladd-etiketter) ligger på
   LJUSA kort — texten måste därför ALLTID vara mörk, även i bosstrider där
   skärmens --ink är ljus (annars blir svaren osynliga, ljus-på-ljust). */
const ON_CARD_INK = '#35302E'
const ON_CARD_MUTED = '#6E6656'

/* Pis peppande tillrop (rätt) och trygga uppmuntran (fel). Appens EGNA
   deterministiska strängar — inte AI-chatten. Growth mindset: vi berömmer
   ansträngning och strategi ("bra kämpat"), aldrig "vad smart du är". */
const PI_CHEERS = ['Rätt!', 'Bra jobbat!', 'Snyggt räknat!', 'Precis rätt!', 'Ja — du fixade det!', 'Starkt jobbat!']
const PI_ENCOURAGE = ['Bra kämpat! Nu lär vi oss.', 'Nästan — vi tar det tillsammans!', 'Bra försök! Kolla här.', 'Oj, en klurig! Nu tittar vi.']
/* Pis små skämt — varm, fnissig ton, aldrig ironisk. Visas i stället för ett
   vanligt tillrop i ~15 % av de rätta svaren (bara i övningsläge) för lite
   mikrovariation och personlighet. Max ~60 tecken. */
const PI_JOKES = [
  'Visste du att jag älskar udda tal? Lite tokiga — som jag!',
  'Sju är mitt turtal. Åtta blev sur, fråga inte varför.',
  'Nollan är min kompis. Den ser rund och glad ut!',
  'Jag räknar får när jag inte kan sova. Igår kom jag till 428.',
  'Trianglar är bäst. De har alltid en spetsig idé!',
  'Jag gillar tior — de är så runda och nöjda.',
  'Minus är bara plus som går baklänges. Klurigt, va?',
  'En gång åt jag en hel tallinje. Den smakade mest siffror.',
  'Femman gör high-five med sig själv. Fem fingrar!',
  'Jag viskar gångertabellen till stjärnorna om kvällen.',
]
const pick = (pool: string[]): string => pool[Math.floor(Math.random() * pool.length)]

/** Fast rad längst ner: Kladda till vänster, Nästa/Försök igen i mitten. */
const ACTION_ROW_PX = 56
/** Kladdytans bredd bredvid uppgiften. På en 1024 bred iPad tog 42 % så
    mycket att bild och knappsats hamnade under varandra, och knappsatsen
    trycktes ner under kanten (upp till 260 px vid diagram). Ytan lämnar därför
    alltid 650 px åt uppgiften, så att den får plats bredvid sin bild; på
    bredare plattor är den 42 % som förut. */
const SIDE_PAD = 'min(42%, max(32%, 100% - 665px))'
/** Efter ett rätt svar går passet vidare själv — ett extra tryck per uppgift
    bröt rytmen. Ett skämt från Pi får stå kvar så det hinner läsas. */
const AUTO_NEXT_MS = 1600
const AUTO_NEXT_JOKE_MS = 3600
/** Liggande: hade barnet kladdytan öppen på förra uppgiften? (Lever tills appen laddas om.) */
let scratchWanted = false

export function TaskRunner({ task, mode, withScratch = true, onComplete, onNext, onScratchHandle, firstTask = false, onOpenChat, onRetryResult, onScratchDraw, bossTurn }: TaskRunnerProps) {
  // FK (~6 år) läser inte flytande → stor, tydlig uppläsningsknapp med etikett.
  const { activeChild } = useStore()
  const fk = activeChild?.schoolYear === 'F'
  const hears = needsReadAloud(activeChild?.schoolYear)
  const hearsTask = readsTaskAloud(activeChild?.schoolYear, task.prompt)
  const spoken = `${bossTurn ? `${bossTurnSpeech(bossTurn)} ` : ''}${task.spokenPrompt ?? task.prompt}`
  const [value, setValue] = useState('')
  // 'retry' = ledtrådssteget efter första felsvaret (bara övningsläget). Barnet
  // får hjälp att komma rätt och ETT nytt försök innan facit visas.
  const [phase, setPhase] = useState<'svara' | 'retry' | 'feedback'>('svara')
  const [answered, setAnswered] = useState(false)
  /** Flervalsfrågans ledtråd visas ovanför alternativen, i svarsläget. */
  const [attempt, setAttempt] = useState(1)
  const [hintLine, setHintLine] = useState('')
  const [wrongChoice, setWrongChoice] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<TaskResult>()
  const [coachLine, setCoachLine] = useState('')
  const startedAt = useRef(Date.now())
  const scratchRef = useRef<ScratchPadHandle>()
  // Ref-vakt: state (`answered`) hinner inte uppdateras mellan två tryck i
  // samma frame — ivrig dubbelknackning kunde registrera dubbla svar.
  const finishedRef = useRef(false)
  // Uppställningen: bara i övningspass — kunskapskoll (prov) och diagnos
  // svarar som vanligt (beslut med föräldern dec 2026: kollen ska mäta vad
  // barnet kan utan att appen rättar varje steg).
  const layout = useMemo(() => (mode === 'ovning' && task.columnar ? columnarLayout(task.columnar) : undefined), [mode, task])
  const [flagged, setFlagged] = useState<number | 'rest'>()
  // Senast utpekade steg: ett omförsök som kommit FÖRBI det får fortsätta.
  const lastStep = useRef(-1)
  // Uppställningens första inlämning är bokförd. En ref, inte state: efter
  // ett fel öppnas rutnätet direkt igen, och ett dubbeltryck på ✓ hinner
  // före nästa render — utan vakten bokfördes samma svar två gånger.
  const columnarRecorded = useRef(false)

  // Ny uppgift → nollställ (inkl. ledtrådsstegets tillstånd).
  useEffect(() => {
    setValue('')
    setPhase('svara')
    setAnswered(false)
    setAttempt(1)
    setHintLine('')
    setWrongChoice(null)
    finishedRef.current = false
    setLastResult(undefined)
    setCoachLine('')
    setFlagged(undefined)
    lastStep.current = -1
    columnarRecorded.current = false
    startedAt.current = Date.now()
    scratchRef.current?.clear()
    stopSpeaking()
    prewarmSpeak(task.spokenPrompt ?? task.prompt) // molnrösten: ljudet klart innan knapptrycket
    // Förskoleklassen läser inte: frågan läses upp av sig själv. Att behöva
    // trycka Lyssna på varje uppgift gav gissningar på bilden (dec 2026).
    if (!hearsTask || !ttsAvailable() || isMuted()) return
    const t = window.setTimeout(() => speak(spoken), 450)
    return () => window.clearTimeout(t)
  }, [task, hearsTask])
  useEffect(() => {
    if (hears && hintLine && ttsAvailable() && !isMuted()) speak(hintLine)
  }, [hears, hintLine])
  // Samma sak med facit: förr visades "Först är det 4. En till: det blir 5."
  // tyst för den som inte läser.
  const missedIt = phase === 'feedback' && lastResult?.correct === false
  useEffect(() => {
    if (hears && missedIt && mode === 'ovning' && ttsAvailable() && !isMuted()) speak(task.explanation)
  }, [hears, missedIt, mode, task])

  const needsNegative = task.answer.kind === 'numeric' && task.answer.value < 0
  const needsDecimal = task.answer.kind === 'numeric' && !Number.isInteger(task.answer.value)
  // Tvåvalsfrågor (t.ex. Ja/Nej) får INGET omförsök — andra knappen är per
  // definition rätt (ren gissning, noll lärande). Går direkt till facit.
  const twoChoice = task.answer.kind === 'choice' && task.answer.choices.length === 2
  const retryEligible = mode === 'ovning' && !twoChoice

  /** Ledtråd FÖRE facit: missuppfattningsspecifik om motorn känner igen felet,
      annars en processledtråd efter uppgiftstyp. Leder mot metoden — aldrig svaret. */
  const shownHint = useRef<string | undefined>(undefined)
  const buildHint = (given: number | string): string => {
    const facit = task.answer.kind === 'numeric' ? task.answer.value : task.answer.choices.find((c) => c.correct)?.text
    const exact = givenHint(task.ref.generatorId, task.prompt, given, task.visual, facit)
    if (exact) return exact
    const tag = matchMisconception(task, given)
    // Momentets egen metodledtråd går före de allmänna raderna nedan —
    // "räkna en gång till" träffar inte ett fel som inte är en räknemiss.
    const own = processHint(task.ref.generatorId, task.prompt)
    // Ett ifrån säger ATT det var nära, inte hur man kommer rätt: "Nästan!
    // Räkna en gång till" slog ut metodledtråden i 28 moment (dec 2026).
    if (tag === 'en-fel' && own) return `${PLAIN_HINTS.almost} ${own}`
    if (tag && tag !== 'okand') return tagHint(tag, task.ref.generatorId, task.prompt) ?? misconceptionInfo(tag).childHint
    if (own) return own
    // Inte "räkna en gång till" här: alla bilder går inte att räkna i
    // (en kropp att namnge, en klocka att läsa av).
    if (task.visual.kind !== 'ingen') {
      return task.answer.kind === 'numeric'
        ? PLAIN_HINTS.count
        : PLAIN_HINTS.look
    }
    if (task.answer.kind === 'choice') return PLAIN_HINTS.read
    return PLAIN_HINTS.again
  }

  const finish = (correct: boolean, given: number | string, step?: Extract<ColumnarCheck, { status: 'fel' }>): void => {
    if (answered || finishedRef.current) return
    finishedRef.current = true
    setAnswered(true)
    const result: TaskResult = {
      correct,
      elapsedMs: Date.now() - startedAt.current,
      given,
      scratchPng: scratchRef.current?.snapshot(),
      ...(step ? { misconception: step.tag } : {}),
    }
    setLastResult(result)
    if (mode === 'ovning') {
      if (correct) {
        setPhase('feedback')
        // Rätt på omförsöket firas varmt; annars vanligt tillrop (~15 % skämt).
        setCoachLine(attempt === 2 ? 'Där satt den! 💪' : (Math.random() < 0.15 ? pick(PI_JOKES) : pick(task.answer.kind === 'choice' ? PI_CHEERS.filter((c) => !c.includes('räknat')) : PI_CHEERS)))
        sfx.ratt()
      } else if (attempt === 1 && step) {
        // Uppställningen: svaret är bokfört (nedan) — nu pekas steget ut och
        // barnet rättar i SAMMA rutnät. Inget facit, inga tömda rutor.
        setAttempt(2)
        setAnswered(false)
        finishedRef.current = false
        setFlagged(step.column)
        setHintLine(step.hint)
        lastStep.current = step.stepIndex
        sfx.fel()
      } else if (attempt === 1 && retryEligible) {
        // Första felsvaret → ledtråd + ETT nytt försök (facit hålls tillbaka).
        shownHint.current = buildHint(given)
        setHintLine(shownHint.current)
        if (task.answer.kind === 'choice' && typeof given === 'string') {
          // Flerval: alternativen står KVAR under ledtråden (det felvalda
          // gråat). Förr försvann de — "jämför från vänster" utan tal att
          // jämföra (granskning dec 2026). Nästa tryck är det obokförda
          // omförsöket.
          setWrongChoice(given)
          setAttempt(2)
          setAnswered(false)
          finishedRef.current = false
        } else {
          setPhase('retry')
        }
        sfx.fel()
      } else {
        // Andra felsvaret (eller tvåvalsfråga) → facit, som förut.
        setPhase('feedback')
        setCoachLine(pick(PI_ENCOURAGE))
        sfx.fel()
      }
    } else if (mode === 'diagnos') {
      sfx.klick() // neutral bekräftelse — diagnosen avslöjar aldrig rätt/fel
    }
    // ENDAST första försöket bokförs i motorn (rating, missuppfattningar,
    // repetitionsutvärdering). Omförsöket är ett rent pedagogiskt UI-lager —
    // orubblig princip 5: framsteg styrs av appkod, opåverkat av omförsöket.
    if (attempt === 1) onComplete(result)
    else onRetryResult?.(correct)
  }

  /** "Försök igen!" — tillbaka till svarsläget för ett andra (obokfört) försök. */
  const goRetry = (): void => {
    setAttempt(2)
    setAnswered(false)
    finishedRef.current = false
    setValue('')
    setPhase('svara')
    stopSpeaking()
  }

  /** Uppställningens ✓. Första inlämningen är barnets slutsvar och bokförs.
      Därefter är det ledtrappans omförsök: så länge barnet kommer förbi det
      utpekade steget pekas nästa ut; fastnar det på samma steg visas facit. */
  const submitColumnar = (check: Exclude<ColumnarCheck, { status: 'ofullstandig' }>): void => {
    if (answered) return
    grantWork(WORK_ANSWER_S) // varje rättad uppställning är arbete, även omförsöken
    if (check.status === 'ratt') {
      columnarRecorded.current = true
      return finish(true, check.given)
    }
    if (!columnarRecorded.current) {
      columnarRecorded.current = true
      return finish(false, check.given, check)
    }
    // Samma inlämning en gång till (dubbeltryck) är inget nytt försök.
    if (attempt === 1) return
    if (check.stepIndex > lastStep.current) {
      lastStep.current = check.stepIndex
      setFlagged(check.column)
      setHintLine(check.hint)
      sfx.fel()
      return
    }
    finish(false, check.given)
  }

  const submitNumeric = (): void => {
    if (task.answer.kind !== 'numeric' || answered) return
    const given = parseNumeric(value)
    if (Number.isNaN(given)) return
    finish(Math.abs(given - task.answer.value) < 1e-9, given)
  }

  const misconceptionHint = (): string | undefined => {
    if (!lastResult || lastResult.correct) return undefined
    const tag = matchMisconception(task, lastResult.given)
    // 'en-fel' säger "räkna en gång till" — det hör hemma i ledtråden före
    // omförsöket, inte här när försöken är slut.
    const hint = tag && tag !== 'okand' && tag !== 'en-fel' ? tagHint(tag, task.ref.generatorId, task.prompt) ?? misconceptionInfo(tag).childHint : undefined
    // Barnet läste den nyss, före omförsöket. Samma mening igen hjälper inte.
    return hint === shownHint.current ? undefined : hint
  }

  /** Utan bild har svaren hela ytan: då är de stora, inte små i ett hörn. */
  const roomy = task.visual.kind === 'ingen'
  const inFeedback = phase === 'feedback' && lastResult !== undefined
  /** Felet händer i bilden: sakerna tänds en i taget, med siffror först i facit. */
  const guide = attempt === 1 && phase === 'svara' ? undefined
    : inFeedback ? (lastResult.correct ? undefined : 'rakna' as const) : 'peka' as const

  const onNextRef = useRef(onNext)
  onNextRef.current = onNext
  useEffect(() => {
    if (!inFeedback || !lastResult?.correct) return
    const id = window.setTimeout(() => onNextRef.current?.(), PI_JOKES.includes(coachLine) ? AUTO_NEXT_JOKE_MS : AUTO_NEXT_MS)
    return () => window.clearTimeout(id)
  }, [inFeedback, lastResult, coachLine])

  // Stående iPad: kladdytan tog halva skärmen även när ingen kladdade, och
  // uppgiften trycktes ihop (granskning dec 2026). Där är den nu en låda som
  // barnet fäller upp vid behov. Ritytan behåller sin storlek när lådan är
  // stängd (bara osynlig) — annars skulle kladdet suddas vid varje stängning.
  const [portrait, setPortrait] = useState(() => window.matchMedia?.('(orientation: portrait)').matches === true)
  useEffect(() => {
    const mq = window.matchMedia?.('(orientation: portrait)')
    if (!mq) return
    const on = (): void => setPortrait(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  // Liggande är kladdytan också stängd från början: den tog 40 % av skärmen
  // även när sexåringen räknade fem kottar (tre av tre granskare, dec 2026).
  // Valet följer med till nästa uppgift, så den som kladdar slipper öppna om.
  const [scratchOpen, setScratchOpen] = useState(() => !portrait && scratchWanted)
  const toggleScratch = (): void => setScratchOpen((o) => { scratchWanted = !o; return !o })
  // I strid delar uppgiften bredden med figurerna: där fälls den upp nerifrån.
  const drawer = withScratch && (portrait || mode === 'prov')
  const side = withScratch && !drawer

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      position: 'relative',
      // Raden får ALDRIG växa förbi ytan (auto-rader gör det) — annars kan
      // uppgiftskolumnens scroll aldrig greppa och knappsatsen hamnar utanför.
      gridAutoRows: 'minmax(0, 1fr)',
      gap: 14, flex: 1, minHeight: 0,
      // Kladda-knappen har en egen rad under uppgiften. Förr flöt den ovanpå
      // och täckte raderaknappen på små telefoner. Rullytan slutar ovanför
      // raden, så inget kan hamna under knappen hur man än rullar.
      ...(withScratch || mode === 'ovning' ? { paddingBottom: ACTION_ROW_PX } : {}),
      ...(side && scratchOpen ? { paddingRight: `calc(${SIDE_PAD} + 14px)` } : {}),
    }}>
      {/* Kolumnen äger sin egen scroll: höga uppgifter (stort diagram + knapp-
          sats på iPad) ska kunna rullas ner till svarsknappen — body scrollar
          aldrig (fastnaglad). margin:auto på innerdiven centrerar kort innehåll
          men låter högt innehåll börja från toppen; justifyContent:center hade
          klippt toppen oåtkomligt vid overflow. */}
      <div className="task-scroll" style={{ overflowY: 'auto', WebkitOverflowScrolling: 'touch', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Tätare på låga skärmar (under ~720 px): där avgör några pixlar om ✓ syns utan att rulla. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(6px, calc((100vh - 600px) / 10), 12px)', alignItems: 'center', margin: '0 auto auto', paddingTop: mode === 'prov' ? 0 : portrait ? '3vh' : 'clamp(0px, calc((100vh - 700px) / 5), 28px)', width: '100%' }}>
        {bossTurn && <BossTurn turn={bossTurn} outcome={inFeedback ? (lastResult.correct ? 'right' : 'shown') : undefined} />}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', maxWidth: 560 }}>
          {/* Frågan sitter ALLTID på en egen ljus pergamentplatta med mörk text.
              Läsbarheten får aldrig bero på bakgrunden bakom (arena, sol, natt) —
              se regeln i CLAUDE.md om text över målade bakgrunder. */}
          <p className={`task-q${task.prompt.length > 60 ? ' task-q--long' : ''}`} style={{
            fontWeight: 900, textAlign: 'center',
            margin: 0, lineHeight: 1.35, letterSpacing: 0.3,
            color: ON_CARD_INK,
            background: 'linear-gradient(180deg, rgba(251,244,226,.98), rgba(240,230,205,.98))',
            border: '2px solid #C9B489', borderRadius: 14,
            boxShadow: '0 2px 8px rgba(45,30,10,.32)',
          }}>{task.prompt}</p>
          {ttsAvailable() && (
            fk ? (
              // Stor tryckyta + synlig etikett för den som inte läser flytande.
              <button
                className="chip"
                onClick={() => speak(spoken)}
                aria-label="Läs upp uppgiften"
                style={{ flexShrink: 0, minHeight: 44, padding: '0 14px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 15 }}
              ><Icon name="ljud" size={24} /> Lyssna</button>
            ) : (
              <button
                className="chip"
                onClick={() => speak(spoken)}
                aria-label="Läs upp uppgiften"
                style={{ flexShrink: 0 }}
              ><Icon name="ljud" size={17} /></button>
            )
          )}
        </div>

        {/* Liggande står bilden till vänster och svaret till höger: staplat
            hamnade ✓ upp till 228 px under kanten vid diagram och grafer.
            Får de inte plats bredvid varandra radbryts de som förut. */}
        <div className={`task-body${layout ? ' task-body--stack' : ''}`}>
        {/* Rätt svar: bilden visar det som hände. "En till kommer" och så
            kommer den, i stället för att stå kvar med det gamla antalet. */}
        {inFeedback && lastResult.correct && task.visual.kind === 'grupper' && task.solution?.kind === 'grupper'
          ? <TaskVisualView visual={task.solution} was={task.visual.groupCount * task.visual.itemsPerGroup} />
          : <TaskVisualView visual={task.visual} guide={guide} />}
        <div className="task-answer">
        {layout ? (
          // key: nytt rutnät per uppgift, men SAMMA genom omförsöken.
          <Uppstallning
            key={`upp-${task.ref.seed}`}
            layout={layout}
            facit={phase === 'feedback'}
            disabled={answered}
            flagged={flagged}
            hint={attempt > 1 ? hintLine : undefined}
            bigListen={fk}
            onOpenChat={onOpenChat}
            onCheck={submitColumnar}
          />
        ) : task.plate ? (
          // Plattan står kvar genom ledtråd och omförsök: barnet rättar det
          // som ligger där i stället för att börja om.
          <RaknePlatta
            key={`platta-${task.ref.seed}`}
            icon={task.plate.icon}
            start={task.plate.start}
            disabled={answered || phase !== 'svara'}
            onSubmit={(n) => finish(task.answer.kind === 'numeric' && n === task.answer.value, n)}
          />
        ) : task.answer.kind === 'numeric' ? (
          <>
            <div style={{
              minWidth: 120, border: '3px dashed var(--primary)', borderRadius: 14, padding: '6px 18px',
              fontSize: 28, fontWeight: 900, textAlign: 'center', color: 'var(--primary)', background: 'var(--card)',
            }}>
              {value || '\u00A0'}
              {task.answer.unit && <span style={{ fontSize: 16, color: ON_CARD_MUTED, marginLeft: 6 }}>{task.answer.unit}</span>}
            </div>
            {phase === 'svara' && (
              <Keypad
                value={value}
                onChange={setValue}
                onSubmit={submitNumeric}
                allowNegative={needsNegative}
                allowDecimal={needsDecimal}
                disabled={answered}
              />
            )}
          </>
        ) : (
          // Alternativen står kvar även när Pi ger en ledtråd eller förklarar:
          // "jämför platserna från vänster" går inte att följa utan talen.
          (
            <div style={{
              display: 'grid',
              gridTemplateColumns: task.answer.choices.some((c) => c.text.length > (roomy ? 22 : 14)) ? '1fr'
                : roomy && task.answer.choices.length === 3 && task.answer.choices.every((c) => c.text.length <= 14) ? 'repeat(3, minmax(130px, 1fr))'
                : 'repeat(2, minmax(130px, 1fr))',
              gap: roomy ? 14 : 10, width: '100%', maxWidth: roomy ? 660 : 480,
            }}>
              {task.answer.choices.map((choice) => {
                // Vid omförsök: gråa den felknapp barnet redan valt.
                const spent = choice.text === wrongChoice
                const reveal = phase === 'feedback' && choice.correct
                return (
                  <button
                    key={choice.text}
                    data-testid="choice"
                    onClick={() => finish(choice.correct, choice.text)}
                    disabled={answered || spent || phase !== 'svara'}
                    style={{
                      background: reveal ? mix('mint', 22, 'card') : 'var(--card)',
                      border: `2.5px solid ${reveal ? 'var(--mint)' : 'var(--line)'}`, borderRadius: 14,
                      padding: phase !== 'svara' ? '8px 10px' : roomy ? '24px 12px' : '13px 10px', fontSize: roomy ? 23 : 18, fontWeight: 900, boxShadow: '0 3px 0 var(--line)',
                      fontFamily: 'inherit', color: ON_CARD_INK,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      opacity: spent ? 0.4 : phase === 'feedback' && !reveal ? 0.55 : 1,
                    }}
                  >{isObjektIcon(choice.text) ? <ObjektIcon name={choice.text} size={44} /> : choice.text}</button>
                )
              })}
            </div>
          )
        )}

        {/* Första uppgiften: en liten Pi visar VAR man svarar (försvinner sen). */}
        {mode === 'ovning' && firstTask && phase === 'svara' && !answered && (
          <div className="card" style={{ padding: '4px 14px', display: 'flex', alignItems: 'center', gap: 8, color: ON_CARD_INK, fontWeight: 700, fontSize: 13.5 }}>
            <Pi mood="glad" size={40} />
            <span>{layout ? 'Räkna en talsort i taget. Tryck på ✓ när alla rutor är ifyllda.' : task.plate ? 'Tryck i rutorna för att lägga. Tryck på Klar när du är nöjd!' : task.answer.kind === 'numeric' ? 'Skriv talet och tryck på ✓' : 'Tryck på svaret du tror är rätt!'}</span>
          </div>
        )}

        {/* Ledtrådssteget: Pi kliver in AUTOMATISKT med en metodledtråd (aldrig
            facit) och barnet får ett nytt försök. Uppläsning på tryck, aldrig
            autoplay. "Prata med Pi" bara för barn med chatten på (frivilligt). */}
        {/* Ledtråden står KVAR under omförsöket även vid siffersvar: den som har
            svårt att hålla flera saker i huvudet tappade annars strategin just
            när den skulle användas (specialpedagogens granskning dec 2026). */}
        {(phase === 'retry' || (attempt > 1 && phase === 'svara' && !!hintLine && !layout)) && (
          <div className="pop" style={{
            background: mix('sun', 18, 'card'),
            border: '2px solid var(--sun)', borderRadius: 16, padding: '12px 18px',
            maxWidth: 520, textAlign: 'center', color: ON_CARD_INK,
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, justifyContent: 'center', marginBottom: 8 }}>
              <Pi mood="funderar" size={44} />
              <span style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.35, textAlign: 'left' }}>{hintLine}</span>
              {ttsAvailable() && (
                <button className="chip" onClick={() => speak(hintLine)} aria-label="Läs upp ledtråden"
                  style={fk ? { flexShrink: 0, minHeight: 44, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800 } : { flexShrink: 0 }}>
                  <Icon name="ljud" size={fk ? 22 : 16} />{fk ? ' Lyssna' : ''}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {task.answer.kind === 'choice' && phase !== 'retry' && <span style={{ fontWeight: 800, fontSize: 14.5, alignSelf: 'center' }}>Välj en gång till!</span>}
              {onOpenChat && (
                <button className="btn btn-quiet" onClick={onOpenChat}>Prata med Pi 💬</button>
              )}
            </div>
          </div>
        )}

        {inFeedback && lastResult && (
          <div className={lastResult.correct ? 'pop' : 'shake'} style={{
            background: lastResult.correct ? mix('mint', 16, 'card') : mix('coral', 14, 'card'),
            border: `2px solid ${lastResult.correct ? 'var(--mint)' : 'var(--coral)'}`,
            borderRadius: 16, padding: '12px 18px', maxWidth: 520, textAlign: 'center', color: ON_CARD_INK,
          }}>
            {/* Pi hejar (rätt) eller funderar tillsammans (fel) med varierat tillrop. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 4 }}>
              <Pi mood={lastResult.correct ? 'hejar' : 'funderar'} size={44} />
              <span style={{ fontSize: 20, fontWeight: 900 }}>
                {coachLine || (lastResult.correct ? 'Rätt!' : 'Nu lär vi oss!')}
              </span>
            </div>
            {!lastResult.correct && (
              <>
                {misconceptionHint() && <p style={{ margin: '4px 0', fontWeight: 700, color: ON_CARD_INK }}>{misconceptionHint()}</p>}
                <p style={{ margin: '4px 0', fontSize: 15, color: ON_CARD_INK }}>{task.explanation}</p>
                {/* Förklaringen ska gå att LYSSNA på — yngsta barnet läser inte
                    själv, och fick annars aldrig veta hur man tänker. */}
                {ttsAvailable() && (
                  <button className="chip" onClick={() => speak(task.explanation)} aria-label="Läs upp förklaringen"
                    style={{ margin: '2px auto 4px', minHeight: fk ? 44 : undefined, padding: fk ? '0 14px' : undefined, display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 800 }}>
                    <Icon name="ljud" size={fk ? 22 : 16} /> Lyssna
                  </button>
                )}
                {/* Lösningsbilden (t.ex. tallinjehopp via tian) visar vägen — först nu,
                    efter svaret, så den aldrig ger bort svaret medan barnet räknar. */}
                {task.solution && !layout && <div><TaskVisualView key={`sol-${task.ref.seed}`} visual={task.solution} /></div>}
                {/* Uppställningen ovanför ÄR facit (hela uträkningen). En rad "Rätt
                    svar: 2" vore dessutom förvirrande när resten var rätt men kvoten fel. */}
                <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 800, color: ON_CARD_MUTED, display: layout ? 'none' : 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                  Rätt svar: {task.answer.kind === 'numeric'
                    ? `${sv(task.answer.value)}${task.answer.unit ? ` ${task.answer.unit}` : ''}`
                    : (() => {
                        const t = task.answer.choices.find((c) => c.correct)?.text ?? ''
                        return isObjektIcon(t) ? <ObjektIcon name={t} size={28} /> : t
                      })()}
                </p>
              </>
            )}
          </div>
        )}
        </div>
        </div>
      </div>
      </div>

      {/* Vägen vidare har en egen fast plats längst ner. Inne i kortet hamnade
          "Nästa" under skärmkanten efter två fel, utan att något visade att
          man kunde rulla (granskning dec 2026). */}
      {(phase === 'retry' || inFeedback) && (
        <div style={{
          position: 'absolute', bottom: drawer && scratchOpen ? 'calc(46% + 6px)' : 0, zIndex: 22,
          left: side && scratchOpen ? `calc((100% - ${SIDE_PAD}) / 2)` : '50%', transform: 'translateX(-50%)',
        }}>
          {phase === 'retry'
            ? <button className="btn btn-primary" onClick={goRetry}>Försök igen! ▶</button>
            : <button className="btn btn-primary" onClick={onNext}>Nästa ▶</button>}
        </div>
      )}

      {withScratch && (
        <div style={drawer
          ? {
              position: 'absolute', left: 0, right: 0, bottom: 0, height: '46%', zIndex: 20,
              visibility: scratchOpen ? 'visible' : 'hidden', pointerEvents: scratchOpen ? 'auto' : 'none',
              boxShadow: '0 -6px 18px rgba(0,0,0,.35)', borderRadius: 14,
            }
          // Samma storlek öppen som stängd: en ändrad yta ritar om kladden.
          : {
              position: 'absolute', right: 0, top: 0, bottom: ACTION_ROW_PX, width: SIDE_PAD,
              visibility: scratchOpen ? 'visible' : 'hidden', pointerEvents: scratchOpen ? 'auto' : 'none',
            }}>
          <ScratchPad onReady={(h) => { scratchRef.current = h; onScratchHandle?.(h) }} onDraw={onScratchDraw} />
        </div>
      )}
      {withScratch && (
        <button
          className="chip"
          onClick={toggleScratch}
          aria-expanded={scratchOpen}
          style={{ position: 'absolute', left: 6, bottom: drawer && scratchOpen ? 'calc(46% + 8px)' : 2, zIndex: 21, minHeight: 44, padding: '0 16px', fontWeight: 800 }}
        >{scratchOpen ? '✕ Stäng kladdytan' : '✏️ Kladda'}</button>
      )}
    </div>
  )
}

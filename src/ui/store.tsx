import { countUse } from '../engine/use-counts'
import type { UseEvent } from '../domain/types'
import { grantWork, WORK_ANSWER_S } from './workPulse'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  AnswerRecord, BlixtKind, ChatLogEntry, ChildProfile, Household, MisconceptionTag, OpenSession, Reward, RewardTarget, SchoolYear, SkillState, Task,
} from '../domain/types'
import { configureChatFromHousehold } from '../chat'
import { configureCloudTts } from '../tts'
import { MOMENTS } from '../domain/curriculum'
import {
  applyAnswer, applyBossResult, applyReviewResult, applyStarResult, grantedYears, newSkillState, recomputeAvailability,
} from '../engine/progress'
import { applyDiagnosisResult, diagnosisPassesForAge } from '../engine/diagnosis'
import { blixtMaxTier, blixtBlockedMoments } from '../engine/blixt'
import { activeDayCount, masteredCount, rewardProgress, updateStreak } from '../engine/rewards'
import { resetNamePool, setNamePool } from '../generators/helpers'
import { emptyPetProgress } from '../domain/pet-home'
import { emptyHousehold, loadHousehold, requestPersistentStorage, saveHousehold } from '../storage/db'
import { keepDeviceSecrets, mergeHouseholds, pullRemote, pushRemote, remoteLacks, reviveRemoved, syncRound, type SyncConfig } from '../storage/sync'
import { hashPin, verifyPin } from '../storage/pin'
import { clearResetState, hashRecoveryAnswer } from '../storage/pinReset'
import { takeSelfExtra } from '../engine/selftime'
import { adoptPet, completePetPractice, canMeetFriend, dismissFreshStart, markPetGrowthSeen, releasePet, restartPetGrowth, settleMilestoneBase, spendHomeTime, spendPeekTime } from '../engine/pet-home'
import { changeCamp, type CampAction } from '../engine/camp'
import { practicedOnEarlierDay } from '../engine/rating'
import { closeSession, keepPlace } from '../engine/open-session'
import { logStruggle, restMoment, type StruggleKind } from '../engine/struggle'
import { backToYear, retrainMoments } from '../engine/retrain'

/* ============================================================
   Appens tillstånd: hushållet + navigering + tidsbokföring.

   All domänlogik bor i motorn (rena funktioner) — här kopplas
   den till React och lagringen. Varje ändring autosparas.
   ============================================================ */

export type Screen =
  | 'profiles' | 'home' | 'session' | 'check' | 'boss' | 'star' | 'guardian'
  | 'blixt' | 'diagnosis' | 'parent' | 'time-up' | 'pet-home'

export const KID_COLORS = ['#FF7A6E', '#3FBF87', '#4A56C6', '#E8A13C', '#8C6BC8', '#2FA8C7'] as const

export const todayISO = (): string => new Date().toISOString().slice(0, 10)
export const nowISO = (): string => new Date().toISOString()

/** Max antal svar som sparas per barn (ringbuffert — rapporten behöver ~4 veckor). */
const ANSWER_HISTORY_LIMIT = 1500
/** Max antal sparade kladdbilder per barn (de är störst i lagringen). */
const SCRATCH_LIMIT = 20
/** Så många fel sparas med fråga och svar, till föräldrarapporten. */
const MISSED_LIMIT = 60

interface StoreValue {
  household: Household
  loaded: boolean
  screen: Screen
  activeChild: ChildProfile | undefined
  parentUnlocked: boolean
  /** Sparad data gick inte att läsa — räddningsskärmen visas. */
  loadError: boolean

  // Navigering
  go(screen: Screen): void
  selectChild(id: string): void
  leaveChild(): void
  /** Momentet vars kunskapskoll/stjärnnivå körs just nu. */
  battleMomentId: string | undefined
  /** Världen vars boss (trofé-klimax när HELA världen är klar) utmanas just nu. */
  battleWorldId: string | undefined
  /** Årskursen vars Årsväktare (Expeditionens hårda grind) utmanas just nu. */
  battleYear: SchoolYear | undefined
  startBattle(momentId: string, kind: 'check' | 'star'): void
  /** Starta världsbossen (trofé-striden när alla noder i världen är klara). */
  startWorldBoss(worldId: string): void
  /** Starta Årsväktaren (grindstriden när årskursens alla moment är klara). */
  startGuardian(year: SchoolYear): void
  /** Resultat av väktarstriden (vinst → årskursen erövrad, nästa öppnas). */
  finishGuardian(year: SchoolYear, won: boolean): void
  /** Momentet barnet valde på kartan för nästa pass (undefined = motorn väljer). */
  sessionMomentId: string | undefined
  /** Fokuserat pass? (nodtryck = bara det momentet; "Starta passet" = fullt pass). */
  sessionFocused: boolean
  startSession(momentId?: string, focused?: boolean): void
  /** Platsen i passet, så att ett avbrutet pass kan fortsätta samma dag. */
  keepSessionPlace(place: OpenSession | undefined): void
  /** Pågående blixttest. */
  blixtKind: BlixtKind | undefined
  startBlixt(kind: BlixtKind): void
  recordBlixtResult(kind: BlixtKind, correct: number, cleared: boolean, timeMs?: number): void
  setBlixtTarget(kind: BlixtKind, target: number): void

  // Barnhantering
  /** Returnerar det nya barnets id. */
  addChild(input: { name: string; color: string; birthYear: number; schoolYear: SchoolYear; dailyLimitMinutes: number }): string
  /** Ta bort en barnprofil för gott (föräldraläget, dubbelbekräftat).
      Id:t sparas i removedChildIds så att synken inte väcker liv i den. */
  removeChild(id: string): void
  updateChild(id: string, patch: Partial<Pick<ChildProfile, 'name' | 'color' | 'dailyLimitMinutes' | 'selfExtraLimitMinutes' | 'chatEnabled' | 'schoolYear' | 'hero'>>): void

  // Träning
  recordAnswer(task: Task, correct: boolean, elapsedMs: number, context: AnswerRecord['context'], givenAnswer?: number | string, scratchPng?: string, hotStreak?: number, knownMisconception?: MisconceptionTag): void
  /** Resultat av nodens kunskapskoll (vinst → momentet behärskat). */
  finishCheck(momentId: string, won: boolean): void
  /** Spara ett förtjänat koll-erbjudande: momentet markeras "redo för Pis
      koll" (boss-ready) så inbjudan överlever ett avbrutet försök. */
  markCheckReady(momentId: string): void
  /** Spärren: logga att Pi stannade upp barnet / barnet kämpade / "För svårt?". */
  logStruggle(momentId: string, kind: StruggleKind): void
  /** Räkna en händelse för analysunderlaget (engine/use-counts.ts). */
  countUse(event: UseEvent): void
  /** Barnet valde lättare uppgifter: momentet vilar resten av dagen. */
  restMoment(momentId: string): void
  /** Resultat av världsbossen (vinst → världen erövrad). */
  finishWorldBoss(worldId: string, won: boolean): void
  finishStar(momentId: string, won: boolean): void
  /** Markera att barnet sett Pis diamantnivå-förklaring (visas en gång). */
  markStarIntroSeen(): void
  markStreakCelebrated(days: number): void
  markRewardCelebrated(rewardId: string): void
  /** Markera att barnet sett Pis kart-/nodförklaring (visas en gång). */
  markMapIntroSeen(): void
  /** Markera att barnet "anlänt" till en värld (ankomstkortet visat). */
  markWorldSeen(worldId: string): void
  /** Pi har pekat ut en målad förändring på rikeskartan. */
  markMapChangeSeen(id: string): void
  /** Nollställ den transienta frysdags-skylten efter att Home visat den. */
  clearStreakToast(): void

  // Kvällslägret (kosmetiskt — rör aldrig skills, se engine/camp.ts)
  /** Avslutat pass: dagens mynt + ev. upptäckt i världen barnet tränade i. */
  completePetPractice(completed: number, planned: number, worldId: string): void
  /** Barnet har sett att vännen växt ("har växt!"-rutan visas inte igen). */
  markPetGrowthSeen(petId: string): void
  /** Barnet har läst rutan "växer upp med dig". */
  dismissPetFreshStart(petId: string): void
  adoptPet(name: string): void
  /** Bokför lägertid i klumpar (PetHomeScreen samlar sekunderna). */
  spendHomeTime(seconds: number): void
  /** Bokför dagens snabbtitt i lägret före passet. */
  spendPeekTime(seconds: number): void
  changeCamp(action: CampAction): void
  /** Lägg en världsgåva i barnets samling. Idempotent. */
  claimWorldGift(giftId: string): void

  // Testläget (bara i förhandsbyggen, __TESTLAGE__ — se ui/testlage/)
  testlageAddChildren(children: ChildProfile[]): void
  testlageRemoveChildren(isTest: (c: ChildProfile) => boolean): void
  testlagePatchActiveChild(fn: (c: ChildProfile) => ChildProfile): void
  finishReview(momentId: string, passed: boolean): void
  recordDiagnosisProbe(momentId: string, level: number, correct: boolean): void
  finishDiagnosisPass(converged: boolean): void
  /** Nollställ placering + framsteg och kör om startdiagnosen (föräldervalt). */
  redoDiagnosis(childId: string): void
  /** Föräldern tar bort en vän i Kvällslägret (föräldraläget). */
  releasePet(childId: string, petId: string): void
  /** Föräldraverktyg: öppna valda moment igen för omträning (engine/retrain). */
  retrainMoments(childId: string, momentIds: string[]): void
  /** Föräldraverktyg: backa barnet till en årskurs (engine/retrain). */
  backToYear(childId: string, year: SchoolYear): void

  // Tid
  secondsLeftToday(child: ChildProfile): number
  /** Är dagens tid slut? Då visas kvällsskärmen och true returneras —
      anropas före varje NY omgång (omförsök på slutskärmar). */
  outOfTime(): boolean
  addUsage(seconds: number): void
  /** Pausad tid (appen framme, ingen pekning) — bara för föräldrarapporten. */
  addIdle(seconds: number): void
  /** Tid då skärmen rördes men inget arbete gjordes (räknas inte som mattetid). */
  addStall(seconds: number): void
  /** Barnet tar själv en omgång extratid, utan PIN — upp till förälderns
      tak (engine/selftime.ts). */
  takeSelfExtra(): void
  /** Förälder beviljar extra minuter idag (PIN-kollad i UI:t, se TimeUp). */
  grantExtraTime(childId: string, minutes: number): void
  /** Kollar PIN utan att låsa upp föräldraläget (extratid från barnets skärm). */
  verifyParentPin(pin: string): Promise<boolean>
  /** Minuter kvar av spärren efter för många fel PIN-försök (0 = öppen). */
  pinLockedMinutes(): number

  // Föräldraläge
  tryUnlockParent(pin: string): Promise<boolean>
  setPin(pin: string): Promise<void>
  /** Vanligt kodbyte inifrån föräldraläget: kräver nuvarande kod. Lämnar
      INGET återställningsspår (pinResetAt) — det är förbehållet "Glömt koden?". */
  changePin(current: string, next: string): Promise<boolean>
  hasPin: boolean
  /** Spara/ta bort förälderns kontrollfråga för glömd PIN (svaret hashas). */
  setPinRecovery(question: string, answer: string): Promise<void>
  /** Glömd PIN, verifierad i UI:t (kontrollfråga eller svarskod): koden tas
      bort så en ny kan väljas, och återställningen lämnar ett synligt spår. */
  completePinReset(): void
  lockParent(): void
  addReward(childId: string, title: string, emoji: string, target: RewardTarget): void
  markRewardEarned(id: string): void
  redeemReward(id: string): void
  deleteReward(id: string): void
  replaceHousehold(next: Household): void
  noteBackup(): void

  // Chatten (fas 5)
  appendChatLog(entry: ChatLogEntry): void
  setChatConfig(config: { provider: 'gemini' | 'claude'; apiKey: string } | null): void

  // Familjesynk (förälderns egen Cloudflare Worker — se docs/SYNC.md)
  setSyncConfig(config: SyncConfig | null): void
  /** Direktläsning av analysunderlaget: ny läsnyckel (dess hash) eller av. */
  setAnalysisShare(keyHash: string | undefined): void
  /** Manuell synk: hämta + slå ihop + ladda upp. Returnerar statusrad. */
  syncNow(): Promise<string>
  /** Senaste synkhändelse (för statusraden i föräldraläget). */
  syncStatus: string | undefined
}

const Ctx = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore utanför StoreProvider')
  return v
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [household, setHousehold] = useState<Household>(emptyHousehold)
  const [loaded, setLoaded] = useState(false)
  const [screen, setScreen] = useState<Screen>('profiles')
  const [activeChildId, setActiveChildId] = useState<string>()
  const [parentUnlocked, setParentUnlocked] = useState(false)
  const [battleMomentId, setBattleMomentId] = useState<string>()
  const [battleWorldId, setBattleWorldId] = useState<string>()
  const [battleYear, setBattleYear] = useState<SchoolYear>()
  const [blixtKind, setBlixtKind] = useState<BlixtKind>()
  const [sessionMomentId, setSessionMomentId] = useState<string>()
  const [sessionFocused, setSessionFocused] = useState(false)
  const [syncStatus, setSyncStatus] = useState<string>()
  // Sparad data gick inte att läsa: appen stannar på räddningsskärmen och
  // SPARAR INGENTING (loaded förblir false) — annars skrevs ett tomt hushåll
  // över barnens framsteg.
  const [loadError, setLoadError] = useState(false)
  const syncPushTimer = useRef<number>()
  const syncBusy = useRef(false)
  const syncVerifyTimer = useRef<number>()

  useEffect(() => {
    void loadHousehold().then(async (data) => {
      let h = data ?? emptyHousehold()
      // Familjesynk: hämta molnet vid start och slå ihop (nyaste barn vinner).
      // Fel (offline, fel kod) får ALDRIG hindra appen — barnet spelar lokalt.
      const cfg = h.sync
      if (cfg) {
        try {
          const remote = await pullRemote(cfg)
          h = mergeHouseholds(h, remote)
          setSyncStatus(`Hämtade från molnet ${new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}`)
          // Skjut upp den sammanslagna bilden direkt — så är molnet aktuellt
          // även om inget ändras på den här enheten (t.ex. nyinstallation).
          pushRemote(cfg, h).catch(() => undefined)
        } catch (e) {
          setSyncStatus(e instanceof Error ? e.message : 'Kunde inte nå synktjänsten (offline?)')
        }
      }
      // Vänner från innan tillväxtreglerna startas om som ungar, och barn med
      // vänner får ett utgångsläge för nya milstolpar (båda en gång).
      const settle = (c: ChildProfile): ChildProfile => settleMilestoneBase(restartPetGrowth(c))
      if (h.children.some((c) => settle(c) !== c)) {
        h = { ...h, children: h.children.map((c) => {
          const settled = settle(c)
          return settled === c ? c : { ...settled, updatedAt: new Date().toISOString() }
        }) }
      }
      setHousehold(h)
      setLoaded(true)
      void requestPersistentStorage()
    }).catch(() => setLoadError(true))
  }, [])

  // Chattleverantören följer hushållets konfiguration (nyckeln bor lokalt).
  // Gemini-nyckeln driver även moln-TTS:en (mänsklig uppläsningsröst).
  useEffect(() => {
    configureChatFromHousehold(household)
    configureCloudTts(household.chat?.provider === 'gemini' ? household.chat.apiKey : null)
  }, [household.chat?.provider, household.chat?.apiKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Autospar: varje förändring efter inladdning skrivs ner. Med synk på
  // körs dessutom en synkrunda — samlat (debounce) så ett helt pass blir
  // en enda runda i stället för en per svar. Rundan HÄMTAR och slår ihop
  // före uppladdningen (storage/sync.ts:syncRound), så en platta aldrig
  // skriver över molnet med enbart sina egna profiler — inte heller precis
  // efter att synken slagits på, eller om appen startade offline.
  // Senaste hushållet, för synkrundor som startar efter en väntan.
  const latest = useRef(household)
  latest.current = household
  useEffect(() => {
    if (!loaded) return
    void saveHousehold(household)
    if (!household.sync) return
    const cfg = household.sync
    window.clearTimeout(syncPushTimer.current)
    const run = (attempt = 0): void => {
      // En runda i taget: två överlappande rundor kunde landa i fel ordning
      // och lämna en ÄLDRE version i molnet. Pågår en redan körs den här om
      // strax, med det tillstånd som gäller då.
      if (syncBusy.current) { syncPushTimer.current = window.setTimeout(() => run(attempt), 2000); return }
      syncBusy.current = true
      syncRound(cfg, latest.current)
        .then(({ remote }) => {
          // Slå in molnets nyare barn i det AKTUELLA tillståndet (det kan ha
          // ändrats under nätverksanropet). Inget nytt → samma objekt → ingen
          // ny sparning och ingen ny runda.
          setHousehold((cur) => mergeHouseholds(cur, remote))
          setSyncStatus(`Synkad ${new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}`)
          // Kontrollhämtning: synkade en annan platta i samma ögonblick kan
          // den ha skrivit över det vi nyss laddade upp (syskon som tränar
          // samtidigt). Saknar molnet något vi har → en runda till. Högst
          // två gånger, så två plattor aldrig kan jaga varandra i evighet.
          if (attempt < 2) {
            window.clearTimeout(syncVerifyTimer.current)
            syncVerifyTimer.current = window.setTimeout(() => {
              pullRemote(cfg)
                .then((seen) => { if (remoteLacks(latest.current, seen)) run(attempt + 1) })
                .catch(() => undefined)
            }, 4000 + Math.floor(Math.random() * 3000))
          }
        })
        .catch(() => setSyncStatus('Synken misslyckades — försöker igen vid nästa ändring.'))
        .finally(() => { syncBusy.current = false })
    }
    syncPushTimer.current = window.setTimeout(() => run(), 5000)
  }, [household, loaded])

  // Hämta molnet när appen kommer FRAM igen. En hemskärmsapp på iPad ligger
  // kvar i minnet i dagar — utan det här visade plattan söndagens läge på
  // tisdagen, och barnet tränade vidare på en gammal version (dec 2026).
  // Samtidigt: föräldraläget låser sig om appen varit undanlagd i två
  // minuter, så att det inte står öppet för nästa som tar plattan.
  const syncCfg = useRef<SyncConfig>()
  syncCfg.current = household.sync
  const pullNow = useRef((): void => {
    const cfg = syncCfg.current
    if (!cfg) return
    pullRemote(cfg)
      .then((remote) => {
        setHousehold((cur) => {
          const merged = mergeHouseholds(cur, remote)
          // Har plattan något molnet saknar (en tappad uppladdning, eller en
          // överskriven) räcker det inte att hämta: ett nytt objekt startar
          // en vanlig synkrunda via autosparningen.
          return merged === cur && remoteLacks(cur, remote) ? { ...cur } : merged
        })
      })
      .catch(() => undefined) // offline: barnet spelar lokalt, nästa runda försöker igen
  })

  // En uppnådd belöning låses som uppnådd (earnedAt). Framsteget räknas
  // live, så utan stämpeln kunde en belöning barnet redan firat backa till
  // "2 av 3" — efter förälderns "träna om" eller när gamla dagar beskärs —
  // och förälderns kvitteringsknapp försvann (granskningen dec 2026).
  useEffect(() => {
    if (!loaded) return
    const due = household.rewards.filter((r) => {
      if (r.earnedAt) return false
      const child = household.children.find((c) => c.id === r.childId)
      try { return child ? rewardProgress(r, child).earned : false } catch { return false }
    })
    if (due.length === 0) return
    const ids = new Set(due.map((r) => r.id))
    const at = nowISO()
    setHousehold((h) => ({ ...h, rewards: h.rewards.map((r) => (ids.has(r.id) && !r.earnedAt ? { ...r, earnedAt: at } : r)) }))
  }, [household.rewards, household.children, loaded])
  useEffect(() => {
    if (!loaded) return
    let hiddenAt = 0
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return }
      if (hiddenAt && Date.now() - hiddenAt > 120_000) setParentUnlocked(false)
      pullNow.current()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [loaded])

  const activeChild = household.children.find((c) => c.id === activeChildId)

  const patchChild = (id: string, fn: (c: ChildProfile) => ChildProfile): void => {
    setHousehold((h) => ({
      ...h,
      children: h.children.map((c) => {
        if (c.id !== id) return c
        const next = fn(c)
        // Oförändrat barn stämplas inte (annars blev varje no-op en synk).
        return next === c ? c : { ...next, updatedAt: nowISO() }
      }),
    }))
  }

  // PIN-kontroll UTAN väntetid. Gissningsspärren (storage/pinThrottle.ts,
  // fem fel → fem minuters vila) togs ur bruk på förälderns begäran dec 2026.
  // Återställningens egen spärr (pinReset.ts) står kvar.
  const checkPin = async (pin: string): Promise<boolean> => {
    if (!household.parentPinHash) return false
    return verifyPin(pin, household.parentPinHash)
  }

  // "Inget nytt startas efter noll" (App.tsx, GRACE_SCREENS): pass och
  // strider får spelas KLART när tiden tar slut, men "Försök igen" och
  // "Träna lite till" på slutskärmarna startade nya — en slinga utan slut.
  // Grinden sitter här så att ingen knapp kan gå förbi den.
  const outOfTime = (): boolean => {
    const c = household.children.find((x) => x.id === activeChildId)
    if (!c) return false
    const used = c.usageSeconds[todayISO()] ?? 0
    const extra = c.extraSeconds?.[todayISO()] ?? 0
    if (c.dailyLimitMinutes * 60 + extra - used > 0) return false
    setScreen('time-up')
    return true
  }

  // Vänner som barnet redan mött vid stenen i den här app-sessionen. Per VÄN:
  // räknades det per barn slutade knappen "Det prasslar bakom en sten" på
  // kartan när vän nummer två kom samma dag (granskning dec 2026).
  const firstFriendShown = useRef(new Set<string>())
  const stone = (c: ChildProfile): string => `${c.id}:${c.petProgress.encounter?.species}`

  const value: StoreValue = useMemo(() => ({
    household, loaded, loadError, screen, activeChild, parentUnlocked,
    hasPin: Boolean(household.parentPinHash),

    go: (next) => {
      // En ny vän möter barnet direkt efter passet: på väg tillbaka till
      // kartan (eller kvällsskärmen) går vi till stenen i stället. En knapp
      // på kartan märkte barnen inte. Gäller första vännen och milstolpe-
      // vännerna (etapp 2). En gång per app-session — väljer barnet
      // "Vi ses snart igen" studsar det inte tillbaka; knappen finns kvar.
      if (activeChild && (next === 'home' || next === 'time-up') && canMeetFriend(activeChild, new Date())
        && !firstFriendShown.current.has(stone(activeChild))) {
        next = 'pet-home'
      }
      if (next === 'pet-home' && activeChild?.petProgress.encounter) firstFriendShown.current.add(stone(activeChild))
      setScreen(next)
    },

    selectChild: (id) => {
      const child = household.children.find((c) => c.id === id)
      if (!child) return
      // Personalisera textuppgifterna med barnets eget namn (+ syskonens),
      // hämtat från de lokala profilerna. OBS: med AI-nyckel inlagd läses
      // uppgiftstexten upp av molnrösten — då följer namnen med texten dit
      // (står i "Om appen").
      const siblings = household.children.filter((c) => c.id !== id).map((c) => c.name)
      setNamePool(child.name, siblings)
      pullNow.current() // färskt läge från molnet innan barnet börjar (om synk är på)
      setActiveChildId(id)
      setScreen(child.diagnosis.done ? 'home' : 'diagnosis')
    },

    leaveChild: () => {
      resetNamePool()
      setActiveChildId(undefined)
      // Nollställ stridskontexten — gammal battleYear/momentId får aldrig
      // läcka till nästa barn via någon framtida väg in i stridsskärmarna.
      setBattleMomentId(undefined)
      setBattleWorldId(undefined)
      setBattleYear(undefined)
      setScreen('profiles')
    },

    battleMomentId,
    battleWorldId,
    battleYear,
    outOfTime,
    startBattle: (momentId, kind) => {
      if (outOfTime()) return
      setBattleMomentId(momentId)
      setScreen(kind)
    },
    startWorldBoss: (worldId) => {
      if (outOfTime()) return
      setBattleWorldId(worldId)
      setScreen('boss')
    },
    startGuardian: (year) => {
      if (outOfTime()) return
      setBattleYear(year)
      setScreen('guardian')
    },
    finishGuardian: (year, won) => {
      if (!activeChildId || !won) return
      // Vinst mot Årsväktaren → årskursen erövrad. Räkna om tillgänglighet så
      // att NÄSTA årskurs moment öppnas (årsgrinden släpper). Enda vägen vidare.
      patchChild(activeChildId, (c) => {
        if (c.conqueredYears?.includes(year)) return c
        const conqueredYears = [...(c.conqueredYears ?? []), year]
        return { ...c, conqueredYears, skills: recomputeAvailability(c.skills, grantedYears({ ...c, conqueredYears }), blixtBlockedMoments(c)) }
      })
    },

    sessionMomentId,
    sessionFocused,
    startSession: (momentId, focused = false) => {
      if (outOfTime()) return
      setSessionMomentId(momentId)
      setSessionFocused(focused)
      setScreen('session')
    },

    keepSessionPlace: (place) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => (place ? keepPlace(c, place) : closeSession(c)))
    },

    blixtKind,
    startBlixt: (kind) => {
      if (outOfTime()) return
      setBlixtKind(kind)
      setScreen('blixt')
    },
    recordBlixtResult: (kind, correct, cleared, timeMs) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => {
        const prev = c.blixt?.[kind]
        const maxTier = blixtMaxTier(kind)
        const prevTier = Math.min(maxTier, Math.max(0, prev?.tier ?? 0))
        // Klarad runda → trappan stiger ett steg (svårare nästa gång) OCH grinden
        // öppnas. Inte klarad → oförändrad trappa, ingen bestraffning.
        const tier = cleared ? Math.min(maxTier, prevTier + 1) : prevTier
        const best = Math.max(prev?.best ?? 0, correct)
        const bestTimeMs = cleared && timeMs !== undefined
          ? Math.min(prev?.bestTimeMs ?? timeMs, timeMs)
          : prev?.bestTimeMs
        const rec = { best, lastAt: nowISO(), tier, cleared: (prev?.cleared ?? false) || cleared, bestTimeMs }
        const next = { ...c, blixt: { ...c.blixt, [kind]: rec } }
        // Klarad flyt-grind → räkna om tillgänglighet så nästa moment öppnas.
        return { ...next, skills: recomputeAvailability(next.skills, grantedYears(next), blixtBlockedMoments(next)) }
      })
    },
    setBlixtTarget: (kind, target) => {
      setHousehold((h) => ({ ...h, blixtTargets: { ...h.blixtTargets, [kind]: target } }))
    },

    addChild: ({ name, color, birthYear, schoolYear, dailyLimitMinutes }) => {
      const skills: Record<string, SkillState> = {}
      for (const m of MOMENTS) skills[m.id] = newSkillState(m.id)
      const child: ChildProfile = {
        id: `barn-${Date.now().toString(36)}`,
        name, color, birthYear, schoolYear,
        createdAt: nowISO(),
        updatedAt: nowISO(),
        // Blixt-grinden gäller från dag ett (nytt barn = inga klarade blixtar).
        skills: recomputeAvailability(skills, grantedYears({ conqueredYears: [], schoolYear }), blixtBlockedMoments({ blixt: undefined })),
        answers: [],
        diagnosis: {
          passesDone: 0,
          passesTotal: diagnosisPassesForAge(birthYear, new Date().getFullYear()),
          done: false,
          probes: [],
        },
        dailyLimitMinutes,
        usageSeconds: {},
        chatEnabled: false,
        streak: { days: 0, lastActiveDate: '' },
        petProgress: emptyPetProgress(),
      }
      setHousehold((h) => ({ ...h, children: [...h.children, child] }))
      return child.id
    },

    removeChild: (id) => {
      setHousehold((h) => ({
        ...h,
        children: h.children.filter((c) => c.id !== id),
        rewards: h.rewards.filter((r) => r.childId !== id),
        chatLog: h.chatLog.filter((e) => e.childId !== id),
        removedChildIds: [...new Set([...(h.removedChildIds ?? []), id])],
      }))
      if (activeChildId === id) {
        resetNamePool()
        setActiveChildId(undefined)
      }
    },

    updateChild: (id, patch) => patchChild(id, (c) => {
      // settingsUpdatedAt: synken låter förälderns färskaste inställning vinna
      // även om en annan platta har nyare svar (storage/sync.ts:carryOver).
      const next = { ...c, ...patch, settingsUpdatedAt: nowISO() }
      // Byter föräldern årskurs flyttas fjärranårs-gränsen (grantedYears
      // beräknas LIVE ur schoolYear) — då MÅSTE availability räknas om direkt,
      // annars hamnar lagrade lås och levande grind i konflikt (barnet kunde
      // fastna helt utan nästa steg tills nästa svar/omladdning).
      if (patch.schoolYear !== undefined && patch.schoolYear !== c.schoolYear) {
        return { ...next, skills: recomputeAvailability(next.skills, grantedYears(next), blixtBlockedMoments(next)) }
      }
      return next
    }),

    recordAnswer: (task, correct, elapsedMs, context, givenAnswer, scratchPng, hotStreak, knownMisconception) => {
      if (!activeChildId) return
      grantWork(WORK_ANSWER_S) // ett besvarat svar = arbete pågår (workPulse.ts)
      patchChild(activeChildId, (c) => {
        const momentId = MOMENTS.find((m) => m.generatorId === task.ref.generatorId)?.id
        if (!momentId) return c
        const skill = c.skills[momentId] ?? newSkillState(momentId)
        const { skill: nextSkill, record } = applyAnswer(
          skill, task, correct, elapsedMs, context, nowISO(), givenAnswer, scratchPng, hotStreak, knownMisconception,
        )
        // Kladdbilder är stora — behåll bara de senaste.
        let answers = [...c.answers, record]
        const withScratch = answers.filter((a) => a.scratchPng)
        if (withScratch.length > SCRATCH_LIMIT) {
          const drop = new Set(withScratch.slice(0, withScratch.length - SCRATCH_LIMIT))
          answers = answers.map((a) => (drop.has(a) ? { ...a, scratchPng: undefined } : a))
        }
        // Frågan i klartext behövs bara för rapportens exempel.
        const missed = answers.filter((a) => a.missed)
        if (missed.length > MISSED_LIMIT) {
          const drop = new Set(missed.slice(0, missed.length - MISSED_LIMIT))
          answers = answers.map((a) => (drop.has(a) ? { ...a, missed: undefined } : a))
        }
        if (answers.length > ANSWER_HISTORY_LIMIT) answers = answers.slice(-ANSWER_HISTORY_LIMIT)

        // Streak: dagens första svar förlänger kedjan (eller räddas av en
        // frysdag / nollställs). Ren logik i updateStreak — se engine/rewards.
        const { streak: nextStreak, usedFreeze, earnedFreeze } = updateStreak(c.streak, todayISO())
        const streak = nextStreak
        // Transient skylt som Home visar en gång (förbrukad väger tyngst).
        const pendingStreakToast = usedFreeze ? 'used' as const
          : earnedFreeze ? 'earned' as const
          : c.pendingStreakToast

        // Orubblig princip: blixtpass, diagnos och VÄKTARSTRID påverkar ALDRIG
        // rating, framsteg eller upplåsning. De loggas (för föräldravyn) och
        // förlänger streaken, men skills lämnas orörda — annars kunde en
        // snabb blixtrunda knuffa ett moment till "boss-ready" utan träning,
        // diagnosprober smutsade ned rating på oövade moment, och upprepade
        // väktarförsök (obegränsade omförsök!) malde ned ratingen på redan
        // behärskade moment. Väktaren mäter ÅRET — segern bokförs i
        // conqueredYears (finishGuardian), inte i nodernas rating.
        const skills = context === 'blixt' || context === 'diagnos' || context === 'vaktare'
          ? c.skills
          : recomputeAvailability({ ...c.skills, [momentId]: nextSkill }, grantedYears(c), blixtBlockedMoments(c))
        return { ...c, skills, answers, streak, pendingStreakToast }
      })
    },

    clearStreakToast: () => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => (c.pendingStreakToast ? { ...c, pendingStreakToast: undefined } : c))
    },

    logStruggle: (momentId, kind) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => logStruggle(c, momentId, kind, nowISO()))
    },

    countUse: (event) => {
      if (activeChildId) patchChild(activeChildId, (c) => countUse(c, event, todayISO()))
    },

    restMoment: (momentId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => restMoment(c, momentId, todayISO()))
    },

    markCheckReady: (momentId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => {
        const s = c.skills[momentId]
        // Bara pågående träningstillstånd befordras — klara moment och
        // otränade rörs aldrig. Idempotent (boss-ready förblir boss-ready).
        if (!s || (s.mastery !== 'in-progress' && s.mastery !== 'needs-review')) return c
        // Kollen vaknar först en senare dag än första träningen (två dagar,
        // förälderns beslut okt 2026) — ett starkt första pass räcker inte.
        if (!practicedOnEarlierDay(s, todayISO())) return c
        return { ...c, skills: { ...c.skills, [momentId]: { ...s, mastery: 'boss-ready' } } }
      })
    },

    finishCheck: (momentId, won) => {
      if (!activeChildId) return
      // Vinst i nodens kunskapskoll → momentet behärskat (öppnar nästa nod).
      patchChild(activeChildId, (c) => ({
        ...c,
        skills: recomputeAvailability({
          ...c.skills,
          [momentId]: applyBossResult(c.skills[momentId] ?? newSkillState(momentId), won, todayISO()),
        }, grantedYears(c), blixtBlockedMoments(c)),
      }))
    },

    finishWorldBoss: (worldId, won) => {
      if (!activeChildId || !won) return
      // Vinst mot världsbossen → världen erövrad. Sedan Expeditionsmodellen är
      // detta en TROFÉ (firande + medalj på kartan) — grinden mellan årskurser
      // är Årsväktarens (finishGuardian). Ingen tillgänglighet ändras här.
      patchChild(activeChildId, (c) => {
        if (c.conqueredWorlds?.includes(worldId)) return c
        return { ...c, conqueredWorlds: [...(c.conqueredWorlds ?? []), worldId] }
      })
    },

    finishStar: (momentId, won) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => ({
        ...c,
        skills: { ...c.skills, [momentId]: applyStarResult(c.skills[momentId] ?? newSkillState(momentId), won) },
      }))
    },

    markStreakCelebrated: (days) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => ((c.streakCelebrated ?? 0) >= days ? c : { ...c, streakCelebrated: days }))
    },

    markRewardCelebrated: (rewardId) => {
      setHousehold((h) => ({
        ...h,
        rewards: h.rewards.map((r) => (r.id === rewardId && !r.celebratedAt ? { ...r, celebratedAt: nowISO() } : r)),
      }))
    },

    markStarIntroSeen: () => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => (c.seenStarIntro ? c : { ...c, seenStarIntro: true }))
    },

    markMapIntroSeen: () => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => (c.seenMapIntro ? c : { ...c, seenMapIntro: true }))
    },

    markWorldSeen: (worldId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) =>
        c.seenWorlds?.includes(worldId) ? c : { ...c, seenWorlds: [...(c.seenWorlds ?? []), worldId] })
    },

    markMapChangeSeen: (id) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) =>
        c.seenMapChanges?.includes(id) ? c : { ...c, seenMapChanges: [...(c.seenMapChanges ?? []), id] })
    },

    completePetPractice: (completed, planned, worldId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => completePetPractice(c, completed, planned, worldId, new Date()))
    },

    dismissPetFreshStart: (petId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => dismissFreshStart(c, petId))
    },

    markPetGrowthSeen: (petId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => markPetGrowthSeen(c, petId))
    },

    adoptPet: (name) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => adoptPet(c, name, new Date()))
    },

    spendHomeTime: (seconds) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => spendHomeTime(c, seconds, new Date()))
    },
    spendPeekTime: (seconds) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => spendPeekTime(c, seconds, new Date()))
    },

    changeCamp: (action) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => changeCamp(c, action, new Date()))
    },

    claimWorldGift: (giftId) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) =>
        c.worldGifts?.includes(giftId) ? c : { ...c, worldGifts: [...(c.worldGifts ?? []), giftId] })
    },

    // Vakten sitter här, inte bara i UI:t: i barnens bygge (__TESTLAGE__
    // false) gör testfunktionerna ingenting även om något skulle anropa dem.
    testlageAddChildren: (children) => {
      if (!__TESTLAGE__) return
      setHousehold((h) => ({ ...h, children: [...h.children, ...children] }))
    },
    testlageRemoveChildren: (isTest) => {
      if (!__TESTLAGE__) return
      setHousehold((h) => ({ ...h, children: h.children.filter((c) => !isTest(c)) }))
    },
    testlagePatchActiveChild: (fn) => {
      if (!__TESTLAGE__ || !activeChildId) return
      patchChild(activeChildId, fn)
    },

    releasePet: (id, petId) => patchChild(id, (c) => releasePet(c, petId)),
    // parentEdit: ingreppet följer med i synken (se carryOver i storage/sync).
    retrainMoments: (id, momentIds) => patchChild(id, (c) => {
      const next = retrainMoments(c, momentIds, todayISO())
      return next === c ? c : { ...next, parentEdit: { at: nowISO(), kind: 'retrain', momentIds } }
    }),
    backToYear: (id, year) => patchChild(id, (c) => {
      const next = backToYear(c, year, todayISO())
      return next === c ? c : { ...next, parentEdit: { at: nowISO(), kind: 'back', year } }
    }),

    redoDiagnosis: (id) => patchChild(id, (c) => {
      // Färska färdigheter så gammal placering rensas helt; profil/namn/
      // belöningar/historik behålls. Diagnosen körs som ett enda pass.
      const fresh: Record<string, SkillState> = {}
      for (const m of MOMENTS) fresh[m.id] = newSkillState(m.id)
      return {
        ...c,
        skills: recomputeAvailability(fresh, grantedYears({ ...c, conqueredYears: [] }), blixtBlockedMoments(c)),
        // Ny placering börjar om från noll — erövrade årskurser och världar
        // nollställs så grindarna gäller på nytt utifrån den nya diagnosen.
        conqueredWorlds: [],
        conqueredYears: [],
        diagnosis: { passesDone: 0, passesTotal: 1, done: false, probes: [] },
      }
    }),

    finishReview: (momentId, passed) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => ({
        ...c,
        skills: recomputeAvailability({
          ...c.skills,
          [momentId]: applyReviewResult(c.skills[momentId] ?? newSkillState(momentId), passed, todayISO()),
        }, grantedYears(c), blixtBlockedMoments(c)),
      }))
    },

    recordDiagnosisProbe: (momentId, level, correct) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => ({
        ...c,
        diagnosis: {
          ...c.diagnosis,
          probes: [...c.diagnosis.probes, { momentId, correct, level: level as 1 }],
        },
      }))
    },

    finishDiagnosisPass: (converged) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => {
        const passesDone = c.diagnosis.passesDone + 1
        const done = converged || passesDone >= c.diagnosis.passesTotal
        return {
          ...c,
          diagnosis: { ...c.diagnosis, passesDone, done },
          skills: done ? applyDiagnosisResult(c, todayISO()) : c.skills,
        }
      })
    },

    secondsLeftToday: (child) => {
      const used = child.usageSeconds[todayISO()] ?? 0
      const extra = child.extraSeconds?.[todayISO()] ?? 0
      return Math.max(0, child.dailyLimitMinutes * 60 + extra - used)
    },

    addUsage: (seconds) => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => ({
        ...c,
        usageSeconds: { ...c.usageSeconds, [todayISO()]: (c.usageSeconds[todayISO()] ?? 0) + seconds },
      }))
    },

    addIdle: (seconds) => {
      if (!activeChildId || seconds <= 0) return
      patchChild(activeChildId, (c) => ({
        ...c,
        idleSeconds: { ...c.idleSeconds, [todayISO()]: (c.idleSeconds?.[todayISO()] ?? 0) + seconds },
      }))
    },

    addStall: (seconds) => {
      if (!activeChildId || seconds <= 0) return
      patchChild(activeChildId, (c) => ({
        ...c,
        stallSeconds: { ...c.stallSeconds, [todayISO()]: (c.stallSeconds?.[todayISO()] ?? 0) + seconds },
      }))
    },

    takeSelfExtra: () => {
      if (!activeChildId) return
      patchChild(activeChildId, (c) => takeSelfExtra(c, todayISO()))
    },

    grantExtraTime: (childId, minutes) => {
      patchChild(childId, (c) => ({
        ...c,
        extraSeconds: { ...c.extraSeconds, [todayISO()]: (c.extraSeconds?.[todayISO()] ?? 0) + minutes * 60 },
      }))
    },

    verifyParentPin: (pin) => checkPin(pin),
    pinLockedMinutes: () => 0,

    tryUnlockParent: async (pin) => {
      const ok = await checkPin(pin)
      if (ok) {
        setParentUnlocked(true)
        // Färskt läge från molnet innan föräldern ändrar något: "träna om"
        // på en gammal bild av barnet försvann annars tyst vid nästa synk.
        pullNow.current()
      }
      return ok
    },

    setPin: async (pin) => {
      const hash = await hashPin(pin)
      setHousehold((h) => ({ ...h, parentPinHash: hash }))
      setParentUnlocked(true)
    },

    changePin: async (current, next) => {
      if (!household.parentPinHash || !/^\d{4,6}$/.test(next)) return false
      if (!(await verifyPin(current, household.parentPinHash))) return false
      const hash = await hashPin(next)
      setHousehold((h) => ({ ...h, parentPinHash: hash }))
      return true
    },

    setPinRecovery: async (question, answer) => {
      const q = question.trim()
      // Tom fråga eller tomt svar = ingen kontrollfråga (då återstår svarskoden).
      if (!q || !answer.trim()) {
        setHousehold((h) => ({ ...h, pinRecovery: undefined }))
        return
      }
      const answerHash = await hashRecoveryAnswer(answer)
      setHousehold((h) => ({ ...h, pinRecovery: { question: q, answerHash } }))
    },

    completePinReset: () => {
      clearResetState()
      setParentUnlocked(false)
      // Kontrollfrågan behålls (föräldern kan byta den i Säkerhet) — bara
      // själva koden nollas. pinResetAt är spåret som gör smygåterställning synlig.
      setHousehold((h) => ({ ...h, parentPinHash: undefined, pinResetAt: nowISO() }))
    },

    lockParent: () => setParentUnlocked(false),

    addReward: (childId, title, emoji, target) => {
      const child = household.children.find((c) => c.id === childId)
      if (!child) return
      const reward: Reward = {
        id: `rew-${Date.now().toString(36)}`,
        childId, title, emoji, target,
        createdAt: nowISO(),
        baseline: { momentsMastered: masteredCount(child), activeDays: activeDayCount(child) },
      }
      setHousehold((h) => ({ ...h, rewards: [...h.rewards, reward] }))
    },

    markRewardEarned: (id) => {
      setHousehold((h) => ({
        ...h,
        rewards: h.rewards.map((r) => (r.id === id && !r.earnedAt ? { ...r, earnedAt: nowISO() } : r)),
      }))
    },

    redeemReward: (id) => {
      setHousehold((h) => ({
        ...h,
        rewards: h.rewards.map((r) => (r.id === id ? { ...r, redeemedAt: nowISO() } : r)),
      }))
    },

    deleteReward: (id) => {
      // removedRewardIds: annars lägger synken tillbaka den från en annan platta.
      setHousehold((h) => ({
        ...h,
        rewards: h.rewards.filter((r) => r.id !== id),
        removedRewardIds: [...new Set([...(h.removedRewardIds ?? []), id])],
      }))
    },

    replaceHousehold: (next) => {
      // Enhetens PIN-kod och AI-nyckel står kvar; se keepDeviceSecrets.
      setHousehold((h) => keepDeviceSecrets(h, reviveRemoved(h, next, (old) => `${old}-ater-${Date.now().toString(36)}`)))
      setActiveChildId(undefined)
      setScreen('profiles')
    },

    noteBackup: () => setHousehold((h) => ({ ...h, lastBackupAt: nowISO() })),

    appendChatLog: (entry) => {
      setHousehold((h) => {
        // Ringbuffert: loggen är föräldrainsyn, inte arkiv — 400 rader räcker
        // och kladd-bilder i loggen får inte svälla lagringen.
        let log = [...h.chatLog, entry]
        if (log.length > 400) log = log.slice(-400)
        return { ...h, chatLog: log }
      })
    },

    setChatConfig: (config) => {
      setHousehold((h) => ({ ...h, chat: config ?? undefined }))
    },

    setSyncConfig: (config) => {
      setHousehold((h) => ({ ...h, sync: config ?? undefined }))
      if (!config) setSyncStatus(undefined)
    },

    setAnalysisShare: (keyHash) => {
      setHousehold((h) => ({ ...h, analysisShare: keyHash ? { at: nowISO(), keyHash } : { at: nowISO() } }))
    },

    syncNow: async () => {
      if (!household.sync) return 'Ingen synk inställd.'
      try {
        const { remote, merged } = await syncRound(household.sync, household)
        setHousehold((cur) => mergeHouseholds(cur, remote))
        const msg = `Synkat! ${merged.children.length} barn${merged.children.length === 1 ? '' : ''} i molnet.`
        setSyncStatus(msg)
        return msg
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Synken misslyckades.'
        setSyncStatus(msg)
        return msg
      }
    },
    syncStatus,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [household, loaded, loadError, screen, activeChild, parentUnlocked, activeChildId, battleMomentId, battleWorldId, battleYear, blixtKind, sessionMomentId, sessionFocused, syncStatus])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

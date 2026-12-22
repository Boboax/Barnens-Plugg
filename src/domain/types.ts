/* ============================================================
   Domänmodell för Barnens Plugg.

   Detta är projektets ryggrad — alla moduler (motor, generatorer,
   lagring, UI, chatt) talar genom de här typerna. Ändringar här
   påverkar sparade profiler: bumpa PROFILE_SCHEMA_VERSION och
   skriv en migrering i storage/db.ts:migrate() vid brytande ändring.
   ============================================================ */

import type { PetProgress } from './pet-home'

/** v2 (okt 2026): Kvällslägret — varje barn bär obligatoriskt petProgress. */
export const PROFILE_SCHEMA_VERSION = 2

// ---------- Läroplan ----------

/** Lgr22:s centrala innehållsområden. */
export type CurriculumArea =
  | 'taluppfattning' // Taluppfattning och tals användning
  | 'algebra' // Algebra (mönster, likheter, ekvationer)
  | 'geometri' // Geometri
  | 'sannolikhet' // Sannolikhet och statistik
  | 'samband' // Samband och förändring
  | 'problem' // Problemlösning (vävs även in i övriga)

/** Skolår. F = förskoleklass. */
export type SchoolYear = 'F' | '1' | '2' | '3' | '4' | '5' | '6'

/** Läsårsrytm för terminsmål: vilken termin + halva ett moment hör till. */
export interface TermSlot {
  year: SchoolYear
  term: 'HT' | 'VT'
  half: 1 | 2
}

/**
 * Ett moment = en avgränsad färdighet i läroplanskedjan,
 * t.ex. "subtraktion med växling 0–100". Motsvarar 1–3 veckors
 * dagliga pass och avslutas med en bosstrid.
 */
export interface Moment {
  id: string
  title: string
  /** Kort beskrivning i barnspråk, används av berättelsen och föräldrarapporten. */
  description: string
  area: CurriculumArea
  year: SchoolYear
  term: TermSlot
  /** Moment-id:n som måste vara behärskade först. */
  prerequisites: string[]
  /** Id för uppgiftsgeneratorn. Saknas = innehållet kommer i senare fas ("kommer snart"). */
  generatorId?: string
  /** Världen momentet ligger i (styr kartan och berättelsen). */
  worldId: string
}

/** En värld i Matteriket = ett sammanhängande stycke av kartan med egen berättelse. */
export interface World {
  id: string
  name: string
  emoji: string
  /** Kort stämningstext som visas på kartan. */
  tagline: string
  /** Bossen som vaktar världens utgång. */
  boss: Boss
  /** Berättelsekapitel; index i listan följer momentens ordning i världen. */
  chapters: string[]
}

export interface Boss {
  id: string
  name: string
  emoji: string
  /** Vad bossen ropar när striden börjar. */
  taunt: string
  /** Vad bossen säger när den besegras (växer alltid till något snällt). */
  defeatLine: string
  /** Bossens eget område: momenten den faktiskt ska fråga om. Växlartrollet
      frågade nästan aldrig om växling (dec 2026). Saknas: hela världen. */
  theme?: string[]
}

// ---------- Uppgifter ----------

/**
 * Kända missuppfattningar. Varje distraktor i en flervalsuppgift
 * taggas med varför just det felet uppstår — det är så motorn vet
 * VAD som ska repareras, inte bara ATT det blev fel.
 */
export type MisconceptionTag =
  | 'glomd-vaxling' // störst-minus-minst i varje kolumn / glömd växling
  | 'glomd-minnessiffra' // tappad minnessiffra i addition/multiplikation
  | 'positionsfel' // blandar ihop tiotal och ental
  | 'fel-raknesatt' // valde motsatt räknesätt (ofta i textuppgifter)
  | 'en-fel' // räknefel på ±1/±10 (ofta slarv eller fingerräkning)
  | 'storre-namnare-storre-brak' // tror att 1/8 > 1/4 för att 8 > 4
  | 'decimal-langd' // tror att 0,25 > 0,5 för att 25 > 5
  | 'likhetstecken-resultat' // tolkar = som "här kommer svaret" i öppna utsagor
  | 'nolla-multiplikation' // fel kring nollor: 30 × 4 = 12
  | 'rest-ignorerad' // division: struntar i resten
  | 'enhet-fel' // blandar enheter (cm/m, min/h)
  | 'ramsa-tiotal' // räkneramsan tappar tråden vid tiotalet: 29 → 20 eller 29 → 210
  | 'grupp-fel' // multiplikation: en grupp för mycket eller för lite (5 × 3 = 10)
  | 'additivt-tank' // lägger till i stället för att tänka gånger (proportionalitet)
  | 'adderar-namnare' // 3/8 + 4/8 = 7/16: lägger ihop även nämnarna
  | 'kommafel' // decimalkommat tappat eller felplacerat (1,6 + 1,3 = 29)
  | 'byter-x-y' // koordinater i fel ordning: (5, −1) blir (−1, 5)
  | 'storleksordning' // överslag i fel storleksordning (130 där det ska vara 1 300)
  | 'halvvags' // stannar efter första steget (summan utan att dela, glömt sista ledet)
  | 'area-omkrets' // blandar ihop area (ytan) och omkrets (vägen runt)
  | 'klocka-timme' // läser timmen visaren lämnat: "halv nio" när klockan är halv tio
  | 'jamfor-storlek' // jämför stora tal på första siffran i stället för antal siffror
  | 'okand' // fritextsvar som inte matchar känd feltyp

/** Visuellt stöd enligt CRA-principen (konkret → representation → abstrakt). */
export type TaskVisual =
  // op: räknesättet grupperna visar (default '+'). '−' ritar den andra gruppen
  // överstruken (tas bort) så bilden matchar en subtraktion, inte en addition.
  | { kind: 'tiobas'; groups: { tens: number; ones: number; hundreds?: number }[]; op?: '+' | '−' }
  | {
      kind: 'tallinje'; min: number; max: number; marks?: number[]; highlight?: number
      /** Hopp längs tallinjen: punkterna i den ordning man passerar dem,
          t.ex. [8, 10, 13] för 8 + 5 via tian. Ritas som animerade bågar. */
      hops?: number[]
    }
  // change: en till kommer in, eller en försvinner, medan barnet ser på.
  // later: händelsen visas först med ledtråden (högre nivåer räknar i huvudet).
  | { kind: 'grupper'; groupCount: number; itemsPerGroup: number; emoji: string; change?: 1 | -1; later?: boolean }
  | { kind: 'foljd'; items: string[] } // mönsterföljd (objekt-nycklar) + '?' på slutet
  | { kind: 'brak'; parts: number; filled: number; secondary?: { parts: number; filled: number } }
  | { kind: 'klocka'; hours: number; minutes: number }
  | { kind: 'form'; shape: 'cirkel' | 'triangel' | 'kvadrat' | 'rektangel' | 'femhorning' | 'sexhorning' }
  | { kind: 'rektangel'; w: number; h: number; unit: string }
  // Stapeldiagram (statistik). pictogram: true ritar varje kategori som en rad
  // upprepade objekt-ikoner (bildtabell, åk 1). showValues visar värdesiffran
  // ovanför stapeln (bara som stöd på de lägsta nivåerna). yStep = skalsteg.
  | { kind: 'stapel'; categories: { label: string; value: number; icon?: string }[]; yStep?: number; pictogram?: boolean; showValues?: boolean }
  // Linjediagram: punkter (kategorier på x, värde på y) förbundna med en linje.
  // step = skalsteg; generatorn sätter det så punkterna landar på gridlinjer.
  | { kind: 'linje'; points: { label: string; value: number }[]; unit?: string; step?: number }
  // Koordinatsystem: kvadratiskt rutnät min..max, namngivna punkter, och
  // valfria räta linjer (grafer). xLabel/yLabel = axelbenämningar (t.ex. kg/kr).
  | { kind: 'koordinat'; min: number; max: number;
      points: { x: number; y: number; label?: string }[];
      lines?: { points: { x: number; y: number }[]; label?: string }[];
      xLabel?: string; yLabel?: string }
  // En vinkel: två strålar från ett hörn + gradbåge (rät vinkel = kvadratmarkering).
  // rot = slumpad rotation (grader) så "rät" inte alltid pekar uppåt.
  | { kind: 'vinkel'; degrees: number; rot?: number }
  // 3D-kropp ritad med enkla skuggade SVG-former.
  | { kind: 'kropp'; body: 'klot' | 'kub' | 'cylinder' | 'kon' | 'pyramid' | 'ratblock' }
  // Figur med RITAD spegellinje (streckad genom centrum). Korrektheten avgörs
  // av generatorns facittabell — bilden visar bara linjen barnet ska bedöma.
  | { kind: 'spegel'; shape: 'cirkel' | 'kvadrat' | 'rektangel' | 'triangel' | 'hjarta';
      axis: 'lodrat' | 'vagrat' | 'diagonal' }
  // Stapelmodellen (Singapore "bar model"): textuppgiften som staplar.
  // Varje rad är en person/sak; delarna ritas i proportion till size och
  // bär sin text ('?' för det sökta). total = klammer under en hel rad
  // (row = -1: lodrät klammer till höger om ALLA rader, "tillsammans"),
  // diff = det streckade glappet där en kortare rad slutar (jämförelse).
  | { kind: 'stapelmodell'; rows: BarModelRow[];
      total?: { row: number; text: string; unknown?: boolean };
      diff?: { text: string; unknown?: boolean } }
  // Hundrarutan 1–100 (10 × 10): highlight = tal som lyser, hidden = tal
  // som visas som "?" (det barnet ska komma fram till). rows begränsar till
  // de rader som behövs (t.ex. [2, 3] = 21–40) så rutan inte blir plottrig.
  | { kind: 'hundraruta'; highlight: number[]; hidden?: number[]; rows?: [number, number] }
  // Platstabellen: talets siffror under sina talsorter, med en plats utpekad.
  | { kind: 'platser'; value: number; place: number }
  | { kind: 'ingen' }

export interface BarModelRow {
  label: string
  parts: { size: number; text: string; unknown?: boolean; tone?: 0 | 1 | 2; removed?: boolean }[]
}

/** Ett svarsalternativ i flervalsuppgift. */
export interface Choice {
  text: string
  correct: boolean
  misconception?: MisconceptionTag
}

/**
 * Uppställning (dec 2026): uppgiften räknas i ett rutnät med en ruta per
 * siffra, i stället för att svaret skrivs direkt. Sätts av generatorn på
 * rena sifferuppgifter från nivå 4 i de moment där uppställning är metoden.
 * Används BARA i övningspass — kunskapskoll, blixt och diagnos bortser från
 * fältet. Stegen räknas fram av `engine/columnar.ts` (aldrig AI).
 *
 * a och b är HELTAL: decimaltal anges skalade med 10^decimals (2,7 + 1,45
 * med decimals 2 → a 270, b 145). mul och div har ensiffrig b.
 */
export interface ColumnarSpec {
  op: 'add' | 'sub' | 'mul' | 'div'
  a: number
  b: number
  decimals?: 1 | 2
  /** div: uppgiften frågar efter resten (annars kvoten). */
  ask?: 'rest'
}

/**
 * En genererad uppgift. Skapas alltid av deterministisk kod
 * (aldrig AI) från ett frö, så samma frö ger samma uppgift.
 */
export interface Task {
  /** Generatorns id + frö, för reproducerbarhet och felsökning. */
  ref: { generatorId: string; level: DifficultyLevel; seed: number }
  /** Uppgiftstexten. Läses även upp av talsyntesen. */
  prompt: string
  /** Kortare variant för uppläsning om prompten har symboler som läses dåligt. */
  spokenPrompt?: string
  visual: TaskVisual
  answer:
    | { kind: 'numeric'; value: number; unit?: string }
    | { kind: 'choice'; choices: Choice[] }
  /** Förklaring som visas efter fel svar (pedagogisk, inte bara facit). */
  explanation: string
  /** Lösningsbild som visas MED förklaringen (efter fel svar och i Pis
      exempel) — aldrig medan barnet räknar, eftersom den visar vägen till
      svaret. T.ex. tallinjehopp via tian. */
  solution?: TaskVisual
  /** Vilka missuppfattningar ett numeriskt felsvar ska matchas mot: värde → tagg. */
  misconceptionMap?: Record<number, MisconceptionTag>
  /** Räknas i uppställning i övningspass (se ColumnarSpec). */
  columnar?: ColumnarSpec
  /** Svaret LÄGGS på räkneplattan i stället för att skrivas: antalet saker
      barnet lagt dit är det numeriska svaret (start ligger där redan). */
  plate?: { icon: string; start: number }
}

/** Svårighetsnivå 1–10. 1–7 ≈ årskursnivå, 8–10 = stjärnnivån (över årskursnivå). */
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

export const STAR_LEVEL_MIN: DifficultyLevel = 8

/** Kontrakt för en uppgiftsgenerator. Ren funktion: (nivå, frö) → uppgift. */
export interface TaskGenerator {
  id: string
  /** Vilka nivåer generatorn stöder (alltid 1–10 för färdiga moment). */
  generate(level: DifficultyLevel, seed: number): Task
}

// ---------- Elevens tillstånd ----------

export type MasteryState =
  | 'locked' // förkunskaper saknas
  | 'available' // kan påbörjas
  | 'in-progress' // tränas nu
  | 'boss-ready' // tillräcklig nivå för att utmana bossen
  | 'mastered' // boss besegrad
  | 'star' // stjärnnivån (8–10) klarad — 💎
  | 'needs-review' // repetitionsprov underkänt — öppnad igen

/** Per-moment-tillstånd i barnets profil. */
export interface SkillState {
  momentId: string
  mastery: MasteryState
  /** Adaptiv rating 100–1000, mappas mot svårighetsnivå 1–10. */
  rating: number
  /** Osäkerhet: hög i början, sjunker med antal svar. Styr K-faktorn. */
  attempts: number
  correct: number
  /** Senaste klassade missuppfattningar (ringbuffert, senaste först). */
  recentMisconceptions: MisconceptionTag[]
  /** Spaced repetition-schema (sätts när momentet behärskas). */
  review?: {
    nextReviewAt: string // ISO-datum
    intervalDays: number
    passes: number
  }
  bossAttempts: number
  starWon: boolean
  /** Första dagen (ÅÅÅÅ-MM-DD, UTC som svarens tidsstämplar) barnet
      tränade momentet. Kunskapskollen vaknar först en SENARE dag — se
      engine/rating.ts isBossReady. Optionellt: saknas = sätts vid nästa svar. */
  firstPracticedOn?: string
  /** Dagen (ÅÅÅÅ-MM-DD) barnet valde lättare uppgifter — momentet vilar då
      resten av dagen och passet tränar en förkunskap (engine/struggle.ts). */
  restDay?: string
}

/** Ett registrerat svar — grunden för all analys och rapporter. */
export interface AnswerRecord {
  at: string // ISO
  momentId: string
  taskRef: Task['ref']
  correct: boolean
  /** Svarstid i ms — används för flytmätning och slarvfelsklassning. */
  elapsedMs: number
  misconception?: MisconceptionTag
  /** Klassning: slarvfel = hög rating + snabbt fel; kunskapslucka annars. */
  errorKind?: 'slarv' | 'kunskap'
  // 'koll' = nodens kunskapskoll; 'boss' = världsbossen. (Äldre sparade svar
  // använder 'boss' för båda — rapporten räknar därför bägge som nodklarering.)
  // 'vaktare' = Årsväktarstriden (Expeditionens årsgrind) — skiljs från 'boss'
  // så föräldrarapportens boss-räkning inte blåses upp av väktarens frågor
  // (som kommer från redan behärskade moment).
  context: 'ovning' | 'boss' | 'koll' | 'diagnos' | 'repetition' | 'blixt' | 'stjarna' | 'vaktare'
  /** Frågan och barnets svar vid fel, för föräldrarapportens "Till exempel".
      Sparas bara för de senaste felen. Texten sparas i klartext eftersom ett
      gammalt frö kan ge en annan uppgift efter en uppdatering. Optionellt. */
  missed?: { asked: string; given: string }
  /** Kladdytan som liten PNG-dataURL, sparas för de senaste svaren. */
  scratchPng?: string
}

// ---------- Pass ----------

export type SessionPartKind = 'uppvarmning' | 'nytt' | 'blandat'

export interface SessionPlan {
  parts: {
    kind: SessionPartKind
    momentId: string
    taskCount: number
  }[]
}

// ---------- Diagnos ----------

export interface DiagnosisState {
  /** Diagnosen delas i pass (3 för yngre barn, 1–2 för äldre). */
  passesDone: number
  passesTotal: number
  done: boolean
  /** Arbetsminne för den adaptiva sökningen per område. */
  probes: { momentId: string; correct: boolean; level: DifficultyLevel }[]
}

// ---------- Belöningar ----------

export type RewardTarget =
  | { type: 'moments'; count: number } // N moment klarade (bossar besegrade)
  | { type: 'sessions'; count: number } // N genomförda pass
  | { type: 'term-goal'; year: SchoolYear; term: 'HT' | 'VT'; half: 1 | 2 } // terminsmål enligt läroplan

export interface Reward {
  id: string
  childId: string
  title: string
  emoji: string
  target: RewardTarget
  /** Räkningens startpunkt så gamla framsteg inte äts upp av nya belöningar. */
  createdAt: string
  /** Läget när belöningen skapades — progress räknas från noll härifrån. */
  baseline: { momentsMastered: number; activeDays: number }
  earnedAt?: string
  redeemedAt?: string
  /** När barnet fått sitt firande för uppnådd belöning (visas EN gång). */
  celebratedAt?: string
}

// ---------- Barnprofil ----------

/** Platsen i ett avbrutet övningspass. */
export interface OpenSession {
  /** Lokal dag (ÅÅÅÅ-MM-DD); gäller bara samma dag. */
  day: string
  /** Vad passet startades för: momentet på kartan, eller dagens vanliga pass. */
  momentId?: string
  focused: boolean
  slots: { kind: 'uppvarmning' | 'nytt' | 'blandat'; momentId: string; partKey: string }[]
  /** Nästa uppgift. */
  index: number
  correct: number
  selfFixed: number
  /** Nytt-delens facit hittills: [rätt, totalt]. */
  nytt: [number, number]
}

/** Vad som räknas om hur appen används (engine/use-counts.ts). Avbrutna pass
    = började minus klara. */
export type UseEvent =
  | 'passBorjat' | 'passFortsatt' | 'passKlart'
  | 'bossVisad' | 'bossRatt'
  | 'genomgangSedd' | 'genomgangHoppad' | 'genomgangIgen'
  | 'lagerBesok'
export type UseCounts = Record<string, Partial<Record<UseEvent, number>>>

export interface ChildProfile {
  id: string
  name: string
  /** Profilfärg (hex) som följer barnet genom appen. */
  color: string
  birthYear: number
  /** Startår i appen, används för terminsmappning (vilket skolår barnet går). */
  schoolYear: SchoolYear
  createdAt: string

  skills: Record<string, SkillState>
  answers: AnswerRecord[]
  diagnosis: DiagnosisState

  /** Daglig tidsgräns i minuter (sätts i föräldraläget). */
  dailyLimitMinutes: number
  /** Använd tid per dag: ISO-datum → sekunder. */
  usageSeconds: Record<string, number>
  /** Extratid som förälder beviljat (PIN-skyddat): ISO-datum → sekunder.
      Optionellt fält = bakåtkompatibelt med äldre profiler/exportfiler. */
  extraSeconds?: Record<string, number>
  /** Den del av dagens extratid som barnet tagit SJÄLV, utan PIN
      (engine/selftime.ts). Ingår i extraSeconds; bokförs för sig så att
      föräldern ser den i "Dag för dag". */
  selfExtraSeconds?: Record<string, number>
  /** Tak per dag för barnets egen extratid, i minuter (0 = avstängt).
      Saknas = standardtaket i engine/selftime.ts. */
  selfExtraLimitMinutes?: number
  /** Ett påbörjat övningspass som avbröts (engine/open-session.ts): barnet
      fortsätter där det var, samma dag. Optionellt. */
  openSession?: OpenSession
  /** Pausad tid per dag: appen låg framme på en träningsskärm men ingen
      pekning på 90 s (klockan stod still). Föräldrarapportens fokusmått —
      skiljer "satt av tiden" från "tränade". Optionellt = bakåtkompatibelt. */
  idleSeconds?: Record<string, number>
  /** Tid utan arbete per dag: skärmen rördes men ingen uppgift besvarades
      på över tre minuter (klockan stod still — ui/workPulse.ts). Optionellt. */
  stallSeconds?: Record<string, number>
  /** Tid i Kvällslägret per dag (räknas inte som mattetid). Optionellt. */
  campSeconds?: Record<string, number>
  /** Hur appen används, per dag. Bara för förälderns analysunderlag; styr
      aldrig nivå, tid eller belöning. Optionellt. */
  useCounts?: UseCounts

  /** AI-chatt på/av för detta barn (fas 5). */
  chatEnabled: boolean

  /** Träningskedjan. `freezes` = lagrade frysdagar ("skyddshjärtan", max 2) som
      räddar kedjan om EXAKT en dag missas; optionellt = bakåtkompatibelt. */
  /** Senaste ändring av profilen (sätts av patchChild) — familjesynkens
      krockregel: nyaste versionen av VARJE BARN vinner. Optionellt = bakåtkomp. */
  updatedAt?: string
  /** När föräldern senast ändrade barnets INSTÄLLNINGAR (tidsgräns, chatt,
      årskurs, hjälte). Synken låter den färskaste inställningen vinna även
      när den andra plattan har nyare svar — en sänkt tidsgräns eller en
      avstängd chatt får aldrig försvinna för att barnet räknat vidare. */
  settingsUpdatedAt?: string
  /** Förälderns senaste ingrepp i framstegen ("träna om", "backa årskurs").
      Följer med i synken och spelas upp på den vinnande versionen, så att
      ingreppet inte försvinner för att barnet räknade på en annan platta. */
  parentEdit?: { at: string; kind: 'retrain'; momentIds: string[] } | { at: string; kind: 'back'; year: SchoolYear }

  streak: { days: number; lastActiveDate: string; freezes?: number }
  /** Högsta streak-milstolpe (3/7/14/30 …) som redan firats — så firandet
      visas en gång per milstolpe, inte varje dag. Optionellt = bakåtkomp. */
  streakCelebrated?: number
  /** Transient: en frysdags-händelse som Home ska visa en gång ('used' =
      förbrukad och räddade kedjan, 'earned' = ny frysdag tjänad). Nollställs av
      Home efter att skylten visats. Optionellt = bakåtkompatibelt. */
  pendingStreakToast?: 'used' | 'earned'

  /** Spärrens händelser: Pi stannade upp en gissning, barnet kämpade eller
      tryckte "För svårt?" (engine/struggle.ts). För föräldrarapporten. */
  struggles?: { at: string; momentId: string; kind: 'gissar' | 'kampar' | 'for-svart' }[]

  /** Blixtpass-rekord (flyt): bästa antal rätt på en minut per testtyp. */
  blixt?: Partial<Record<BlixtKind, BlixtRecord>>

  /** Vald hjältefigur (målad karaktär). Optionellt = bakåtkompatibelt; sätts i
      föräldraläget och bor bara lokalt. Styr avatar + hjältebild. */
  hero?: HeroKind

  /** Har barnet sett Pis förklaring av diamantnivån? Optionellt =
      bakåtkompatibelt; visas en gång, sedan hoppas introt över. */
  seenStarIntro?: boolean

  /** Har barnet sett Pis förklaring av hur kartans noder fungerar? Optionellt
      = bakåtkompatibelt; visas en gång på hemskärmen. */
  seenMapIntro?: boolean

  /** Världar där barnet besegrat världsbossen (klimaxstriden när VARJE moment
      i världen är klart, oavsett årskurs). Sedan Expeditionsmodellen (juli
      2026) är detta en TROFÉ — den hårda grinden mellan årskurser är
      Årsväktaren (`conqueredYears`). Optionellt = bakåtkompatibelt. */
  conqueredWorlds?: string[]

  /** Årskurser vars Årsväktare är besegrad. HÅRD grind (Expeditionsmodellen):
      nästa årskurs moment låses upp först när föregående års väktare finns
      här — se recomputeAvailability. Grinden gäller även bakåt: diagnos-
      placerade barn möter väktarna för redan behärskade år innan de
      fortsätter framåt. Optionellt = bakåtkompatibelt. */
  conqueredYears?: SchoolYear[]

  /** Världar barnet "anlänt" till — ankomstkortet (Pi anländer) har visats.
      Optionellt = bakåtkompatibelt; migreringen fyller i det för alla världar
      där barnet redan har framsteg, så befintliga barn slipper gamla ankomster.
      Styr även dimman på rikeskartan (öppen-men-osedd värld avslöjas). */
  seenWorlds?: string[]

  /** Målade förändringar på rikeskartan som Pi redan pekat ut
      (domain/map-changes.ts). Styr bara intoningen första gången, aldrig
      vad som syns. Optionellt = bakåtkompatibelt. */
  seenMapChanges?: string[]

  /** Kvällslägret: mynt, husdjur och ägda föremål (domain/pet-home.ts).
      Obligatoriskt sedan schema v2 — migreringen ger gamla barn ett tomt
      läger. Allt är kosmetiskt och läses aldrig av motorn. */
  petProgress: PetProgress

  /** Beständiga, kosmetiska världsgåvor från skattkistor (domain/world-
      gifts.ts). Påverkar aldrig matte, rating eller upplåsning.
      Optionellt = bakåtkompatibelt. */
  worldGifts?: string[]
}

/** Målade hjältefigurer (public/art/hero/*). Nyckeln bor lokalt per barn. */
export type HeroKind = 'bagskytt' | 'riddare' | 'trollkarl' | 'skoldmo' | 'spejare' | 'magiker'

/** Blixtpassens testtyper — speglar skolans minuttest. */
export type BlixtKind = 'add-sub-0-10' | 'add-sub-0-20' | 'tabeller'

export interface BlixtRecord {
  best: number
  lastAt: string
  /** Svårighetstrappa: börjar på 0 (lätt) och stiger ett steg varje gång barnet
      når minutmålet — så blixtrundorna blir successivt svårare. Aldrig en grind. */
  tier?: number
  /** Klarad minst en gång (nått målet). Öppnar flyt-grinden till nästa moment;
      återställs aldrig — man kan jaga rekord vidare utan att låsas igen. */
  cleared?: boolean
  /** Snabbaste tiden (ms) barnet klarat rundan på — mäts även när klockan är
      dold (FK), så föräldern kan se flytet. Barnet ser den aldrig. */
  bestTimeMs?: number
}

// ---------- Chattlogg (fas 5, men loggformatet är del av grundmodellen) ----------

export interface ChatLogEntry {
  at: string
  childId: string
  role: 'child' | 'ai'
  text: string
  /** Sattes meddelandet stopp för av ämnesfiltret? */
  refusedOffTopic?: boolean
  scratchPng?: string
}

// ---------- Hela hushållet (det som lagras/exporteras) ----------

export interface Household {
  schemaVersion: number
  /** SHA-256-hash av föräldra-PIN (aldrig klartext). */
  parentPinHash?: string
  /** Förälderns egen kontrollfråga för glömd PIN (svaret hashat). Hör ihop
      med PIN-koden: enhetshemlighet som aldrig följer med i export/synk. */
  pinRecovery?: { question: string; answerHash: string }
  /** När PIN-koden senast återställdes via "Glömt koden?". Det synliga
      spåret i föräldraläget är skyddet mot att ett barn återställer i smyg. */
  pinResetAt?: string
  children: ChildProfile[]
  rewards: Reward[]
  /** Borttagna belöningar — så att synken inte väcker dem till liv igen
      från en annan platta (samma tanke som removedChildIds). */
  removedRewardIds?: string[]
  chatLog: ChatLogEntry[]
  /** Chattkonfiguration (fas 5): leverantör + nyckel läggs in i föräldraläget. */
  chat?: { provider: 'gemini' | 'claude'; apiKey: string }
  /** Familjesynk via förälderns egen Cloudflare Worker (se docs/SYNC.md).
      Enhetshemlighet: följer ALDRIG med i export eller synkdata. */
  sync?: { endpoint: string; secret: string }
  /** Direktläsning av analysunderlaget (engine/analysis-share.ts). Bara
      läsnyckelns hash, aldrig nyckeln. Saknad hash = avstängt. Synkas: den
      senaste ändringen (at) gäller på alla plattor. Optionellt. */
  analysisShare?: { at: string; keyHash?: string }
  /** Skolans minutmål per blixttest (sätts i föräldraläget, standard 20). */
  blixtTargets?: Partial<Record<BlixtKind, number>>
  /** Id:n på barnprofiler som föräldern tagit bort. Synkas med hushållet
      så att en borttagen profil inte kommer tillbaka från molnet eller en
      annan platta (sammanslagningen är annars en union av barnen).
      Optionellt = bakåtkompatibelt. */
  removedChildIds?: string[]
  lastBackupAt?: string
}

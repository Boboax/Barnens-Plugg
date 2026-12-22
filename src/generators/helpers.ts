import type { BarModelRow, Choice, ColumnarSpec, DifficultyLevel, MisconceptionTag, Task, TaskVisual } from '../domain/types'
import type { Rng } from './rng'

/* Gemensamma byggstenar för alla uppgiftsgeneratorer. */

export interface NumericSpec {
  generatorId: string
  level: DifficultyLevel
  seed: number
  prompt: string
  spokenPrompt?: string
  value: number
  unit?: string
  explanation: string
  visual?: TaskVisual
  /** Lösningsbild till förklaringen (se Task.solution). */
  solution?: TaskVisual
  /** felvärde → missuppfattning, för klassning av fria numeriska svar */
  misconceptions?: Record<number, MisconceptionTag>
  /** Räknas i uppställning i övningspass (se ColumnarSpec). */
  columnar?: ColumnarSpec
  /** Läggs på räkneplattan (se Task.plate). */
  plate?: Task['plate']
}

/** Från den här nivån räknas rena sifferuppgifter i uppställning (beslut med
    föräldern dec 2026): nivå 1–3 har bildstöd och små tal, från nivå 4 kommer
    växling och minnessiffror in. Textuppgifter och öppna utsagor undantas —
    där är själva valet av räknesätt en del av uppgiften, och en färdig
    uppställning hade gett bort det. */
export const COLUMNAR_FROM_LEVEL = 4

export function numericTask(spec: NumericSpec): Task {
  // Skydd: en missuppfattningsnyckel får aldrig sammanfalla med rätt svar
  // (kan hända när slumpade tal råkar kollidera, t.ex. 4 − 2 = 2).
  // Nycklarna avrundas: decimalräkning ger flyttalsbrus ("33.199999999999996"),
  // och då kände motorn aldrig igen barnets "33,2" — ledtråden uteblev och
  // föräldern såg "okänt fel" i stället för positionsfelet.
  const tidy = (x: number) => Math.round(x * 1000) / 1000
  let misconceptionMap = spec.misconceptions
  if (misconceptionMap) {
    const entries = Object.entries(misconceptionMap)
      .map(([wrong, tag]) => [tidy(Number(wrong)), tag] as const)
      .filter(([wrong]) => Number.isFinite(wrong) && wrong !== tidy(spec.value))
    // Vid krock efter avrundning vinner den FÖRSTA (som förut för exakta nycklar).
    const seen = new Set<number>()
    misconceptionMap = Object.fromEntries(entries.filter(([w]) => !seen.has(w) && seen.add(w)))
  }
  return {
    ref: { generatorId: spec.generatorId, level: spec.level, seed: spec.seed },
    prompt: spec.prompt,
    spokenPrompt: spec.spokenPrompt,
    visual: spec.visual ?? { kind: 'ingen' },
    answer: { kind: 'numeric', value: spec.value, unit: spec.unit },
    explanation: spec.explanation,
    misconceptionMap,
    ...(spec.solution ? { solution: spec.solution } : {}),
    ...(spec.columnar ? { columnar: spec.columnar } : {}),
    ...(spec.plate ? { plate: spec.plate } : {}),
  }
}

/**
 * Tallinjehopp för + och − inom 20 (CRA: bilden mellan konkret och
 * abstrakt). Över tiotalsgränsen går hoppet VIA TIAN — samma strategi som
 * tiokamraterna och förklaringen lär ut ("8 + 5: först 2 till 10, sedan 3").
 * Utanför 0–20 blir tallinjen för tät att läsa; då ingen lösningsbild.
 */
export function hopSolution(a: number, b: number, isAdd: boolean): TaskVisual | undefined {
  const value = isAdd ? a + b : a - b
  if (Math.max(a, value) > 20 || Math.min(a, value) < 0 || b === 0) return undefined
  const ten = isAdd ? Math.ceil((a + 1) / 10) * 10 : Math.floor((a - 1) / 10) * 10
  const crosses = isAdd ? a < ten && value > ten : a > ten && value < ten
  return {
    kind: 'tallinje', min: 0, max: Math.max(a, value) <= 10 ? 10 : 20,
    hops: crosses ? [a, ten, value] : [a, value],
  }
}

export interface ChoiceSpec {
  generatorId: string
  level: DifficultyLevel
  seed: number
  prompt: string
  spokenPrompt?: string
  correct: string
  /** text → missuppfattning (eller null för "bara fel") */
  distractors: [string, MisconceptionTag | null][]
  explanation: string
  visual?: TaskVisual
  rng: Rng
}

export function choiceTask(spec: ChoiceSpec): Task {
  // Släng distraktorer som råkar sammanfalla med rätt svar eller varandra.
  const seen = new Set<string>([spec.correct])
  const distractors = spec.distractors.filter(([text]) => {
    if (seen.has(text)) return false
    seen.add(text)
    return true
  })
  const choices: Choice[] = spec.rng.shuffle([
    { text: spec.correct, correct: true },
    ...distractors.map(([text, mis]) => ({
      text,
      correct: false,
      misconception: mis ?? undefined,
    })),
  ])
  return {
    ref: { generatorId: spec.generatorId, level: spec.level, seed: spec.seed },
    prompt: spec.prompt,
    spokenPrompt: spec.spokenPrompt,
    visual: spec.visual ?? { kind: 'ingen' },
    answer: { kind: 'choice', choices },
    explanation: spec.explanation,
  }
}

/** Unika distraktorvärden: filtrerar bort dubletter, rätt svar och ogiltiga (< 0 om så önskas). */
export function uniqueDistractors(
  correct: number,
  candidates: [number, MisconceptionTag | null][],
  opts: { allowNegative?: boolean; count?: number } = {},
): [string, MisconceptionTag | null][] {
  const seen = new Set<number>([correct])
  const out: [string, MisconceptionTag | null][] = []
  for (const [v, tag] of candidates) {
    if (seen.has(v)) continue
    if (!opts.allowNegative && v < 0) continue
    seen.add(v)
    out.push([String(v), tag])
    if (out.length >= (opts.count ?? 3)) break
  }
  return out
}

/** Formatterar decimaltal på svenska (komma). */
export const sv = (n: number): string =>
  n.toLocaleString('sv-SE', { maximumFractionDigits: 3 })

/** Generiska namn till textuppgifter — kort, könsblandat, lätt att läsa. */
const DEFAULT_NAMES = ['Elsa', 'Hugo', 'Lo', 'Ali', 'Maja', 'Nils', 'Siri', 'Omar', 'Vera', 'Otto', 'Alma', 'Juno']

/*
 * Namnpool för textuppgifter. UI-lagret kan väva in barnets EGET namn
 * (och syskonens) via setNamePool — hämtat från de lokala profilerna vid
 * körning. Namnen finns aldrig i koden eller i repot, bara på enheten.
 * Poolen är modulnivå så generatorernas signatur förblir (level, seed);
 * seedet avgör fortfarande vilket index som väljs, så uppgifterna är
 * reproducerbara för en given pool (default-poolen i tester).
 */
let weightedPool: string[] = [...DEFAULT_NAMES]
let uniquePool: string[] = [...DEFAULT_NAMES]

/** Väv in barnets namn (väger tyngst) och syskonens i textuppgifterna. */
export function setNamePool(childName: string, siblingNames: string[] = []): void {
  const firstName = (n: string): string => n.trim().split(/\s+/)[0] ?? ''
  const child = firstName(childName)
  if (!child) { resetNamePool(); return }
  const siblings = siblingNames.map(firstName).filter((n) => n && n !== child)
  // Barnets eget namn ~4x, syskon 1x, sedan generiska namn för variation.
  weightedPool = [child, child, child, child, ...siblings, ...DEFAULT_NAMES]
  uniquePool = [...new Set([child, ...siblings, ...DEFAULT_NAMES])]
}

/** Återgå till enbart generiska namn (t.ex. när inget barn är aktivt). */
export function resetNamePool(): void {
  weightedPool = [...DEFAULT_NAMES]
  uniquePool = [...DEFAULT_NAMES]
}

export const pickName = (rng: Rng): string => rng.pick(weightedPool)
export const pickTwoNames = (rng: Rng): [string, string] => {
  const shuffled = rng.shuffle(uniquePool)
  return [shuffled[0], shuffled[1]]
}

/** Saker att räkna i textuppgifter: [singular, plural, ikon-nyckel].
    Tredje fältet är en nyckel till public/art/objekt/*.webp (målad ikon som
    ritas i grupper-visualiseringen), inte längre en emoji. */
const THINGS: [string, string, string][] = [
  ['kula', 'kulor', 'kula'],
  ['kort', 'kort', 'kort'],
  ['äpple', 'äpplen', 'apple'],
  ['klistermärke', 'klistermärken', 'klistermarke'],
  ['snäcka', 'snäckor', 'snacka'],
  ['kotte', 'kottar', 'kotte'],
  // Bollen är ur bruk: bilden har genomskinliga hål där de svarta fälten
  // skulle sitta (friläggningen tog dem). Tillbaka när en ny är levererad.
  ['bulle', 'bullar', 'bulle'],
]
export const pickThing = (rng: Rng): [string, string, string] => rng.pick(THINGS)

/** Tiobas-visualisering av en term (för CRA-stödet på låga nivåer). */
const tiobasGroups = (numbers: number[]): { hundreds: number; tens: number; ones: number }[] =>
  numbers.map((n) => ({
    hundreds: Math.floor(n / 100),
    tens: Math.floor((n % 100) / 10),
    ones: n % 10,
  }))

export const tiobas = (...numbers: number[]): TaskVisual => ({
  kind: 'tiobas',
  groups: tiobasGroups(numbers),
})

/** Tiobas med räknesätt: '−' ritar andra gruppen överstruken (tas bort), så
    bilden matchar en subtraktion i stället för att se ut som en addition. */
export const tiobasOp = (op: '+' | '−', ...numbers: number[]): TaskVisual => ({
  kind: 'tiobas',
  op,
  groups: tiobasGroups(numbers),
})

/** Skala ett intervall efter nivå: nivå 1 → [lo], nivå 10 → [hi]. */
export const lerpInt = (level: DifficultyLevel, lo: number, hi: number): number =>
  Math.round(lo + ((hi - lo) * (level - 1)) / 9)

/** n lika stora delar i en stapelmodell (gånger, delat, "gånger så många").
    Vid många delar skrivs texten bara i den första — tio "4" i rad blir
    plotter, och barnet ser ändå att delarna är lika långa. */
export function equalParts(
  n: number, size: number, text: string,
  opts: { unknownFirst?: boolean; tone?: 0 | 1 | 2 } = {},
): BarModelRow['parts'] {
  return Array.from({ length: n }, (_, i) => ({
    size,
    text: i === 0 || n <= 6 ? (opts.unknownFirst && i === 0 ? '?' : text) : '',
    unknown: opts.unknownFirst && i === 0 ? true : undefined,
    tone: opts.tone,
  }))
}

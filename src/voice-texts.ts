import { MOMENTS } from './domain/curriculum'
import { guardianForYear } from './domain/guardians'
import { HERO_KINDS, HEROES } from './domain/heroes'
import { LESSONS, sceneSpoken } from './domain/lessons'
import { DIAGNOSIS, END, END_TITLES, GUIDE, HERO_CHOICE, MAP_BUTTON, MAP_INTRO, NEW_ADVENTURE, PLAIN_HINTS, STOP_TEXT, stopSpeech, type StopKind } from './domain/spoken-lines'
import { toSpoken } from './domain/spoken-text'
import type { DifficultyLevel } from './domain/types'
import { WORLDS } from './domain/worlds'
import { fixedHints } from './engine/hints'
import { MISCONCEPTIONS } from './engine/misconceptions'
import { generateTask, hasGenerator } from './generators'
import { DEFAULT_NAMES, resetNamePool } from './generators/helpers'

/* ============================================================
   Alla texter som är inlästa med Sofies röst.

   Körs vid inläsningen (scripts/las-in-filmer.mjs) och i testet, aldrig i
   appen: där räcker listan över vilka filer som finns (__VOICE_FILES__).

   Med är det som är likadant för alla barn: filmerna, ledtrådarna, Pis rutor
   för den som inte läser, och förskoleklassens frågor och förklaringar.
   Årskurs 1 och uppåt har nya tal i nästan varje fråga, så de läses av
   enhetens röst. Det gör också frågor med namn i: där står barnets eget namn,
   och det får aldrig lämna plattan.
   ============================================================ */

export const filmTexts = (): string[] => [...new Set(Object.values(LESSONS).flatMap((l) => l.scenes.map(sceneSpoken)))]

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)

export function hintTexts(): string[] {
  return [...fixedHints(), ...Object.values(PLAIN_HINTS), ...Object.values(MISCONCEPTIONS).map((m) => m.childHint)]
}

export function piTexts(): string[] {
  const early = MOMENTS.filter((m) => (m.year === 'F' || m.year === '1') && hasGenerator(m.generatorId))
  return [
    HERO_CHOICE, ...HERO_KINDS.map((k) => HEROES[k].label), ...Object.values(DIAGNOSIS), MAP_INTRO, MAP_BUTTON, NEW_ADVENTURE,
    GUIDE.guardian, GUIDE.blixt, GUIDE.check, GUIDE.start,
    ...WORLDS.flatMap((w) => [GUIDE.arrived(w.name), w.name, w.chapters[0]!]), ...early.map((m) => GUIDE.next(m.title)),
    ...Object.values(END_TITLES), ...(['F', '1'] as const).map((y) => END.guardian(guardianForYear(y)!.name)),
    END.show, END.done, END.tomorrow, END.more, END.great, END.time, END.friend,
    // Ett pass i förskoleklass är högst tio uppgifter; siffran sägs från hälften rätt.
    ...range(5, 10).flatMap((total) => range(Math.ceil(total / 2), total).map((c) => `${END.score(c, total)}!`)),
    ...(Object.keys(STOP_TEXT) as StopKind[]).map((k) => stopSpeech(k, true)),
  ]
}

const LEVELS = range(1, 10) as DifficultyLevel[]
/** Så många frön per nivå att nya texter i praktiken har slutat dyka upp. */
const SEEDS = 700

/** Förskoleklassens frågor och förklaringar, utan dem som har ett namn i sig. */
export function firstYearTexts(): string[] {
  resetNamePool()
  const named = new RegExp(`(^|[^\\p{L}])(${DEFAULT_NAMES.join('|')})s?(?![\\p{L}])`, 'u')
  const texts = new Set<string>()
  for (const m of MOMENTS) {
    if (m.year !== 'F' || !hasGenerator(m.generatorId)) continue
    for (const level of LEVELS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const t = generateTask(m.generatorId!, level, seed * 7919 + level)
        for (const text of [t.spokenPrompt ?? t.prompt, t.explanation]) if (!named.test(text)) texts.add(text)
      }
    }
  }
  return [...texts]
}

/** Allt utom filmerna, i den form det läses upp. */
export const spokenTexts = (): string[] =>
  [...new Set([...hintTexts(), ...piTexts(), ...firstYearTexts()].map(toSpoken))]

/** Allt som ska ha en ljudfil. */
export const voiceTexts = (): string[] => [...new Set([...filmTexts(), ...spokenTexts()])]

const ONES = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton']
const TENS = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio']
const word = (n: number): string => n === 100 ? 'hundra' : n < 20 ? ONES[n]! : `${TENS[Math.floor(n / 10)]}${n % 10 ? ONES[n % 10] : ''}`

/** Texten som den skickas till inläsningen. Filen heter fortfarande efter den
    skrivna texten; det här rättar bara uttalet. "Det 3. En till" lästes "det
    tredje", "1 kula" lästes "ett kula", och ord i versaler kan bokstaveras. */
export const forReading = (spoken: string): string =>
  spoken
    .replace(/\b1 (?=(kula|boll|bulle|snäcka|kotte)\b)/g, 'en ')
    .replace(/(?<![\d,])\d{1,3}(?![\d]|,\d)/g, (d) => (Number(d) <= 100 ? word(Number(d)) : d))
    .replace(/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/gu, (w) => w.toLowerCase())

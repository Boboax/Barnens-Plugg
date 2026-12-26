import { allBattleLines } from './domain/battle-lines'
import { BOSS_BLUNDERS } from './domain/boss-blunders'
import { CAMP_CATALOG, OUTFITS } from './domain/camp'
import { MOMENTS, momentById } from './domain/curriculum'
import { guardianForYear, yearLabel } from './domain/guardians'
import { HERO_KINDS, HEROES } from './domain/heroes'
import { LESSONS, sceneSpoken } from './domain/lessons'
import { BATTLE, BLIXT, blixtScore, bossWakes, CAMP, DIAGNOSIS, END, END_TITLES, GUIDE, GUIDE_FULL, HERO_CHOICE, MAP_BUTTON, MAP_INTRO, NEW_ADVENTURE, PET_NAME_IDEAS, PLAIN_HINTS, says, STOP_TEXT, stopSpeech, TIME_UP, type StopKind } from './domain/spoken-lines'
import { MAP_CHANGES } from './domain/map-changes'
import { PET_SPECIES, PET_STAGE_NAMES } from './domain/pet-home'
import { sagaTexts } from './domain/saga'
import { sentencesOf, toSpoken } from './domain/spoken-text'
import type { DifficultyLevel, SchoolYear, Task } from './domain/types'
import { WORLDS, worldById } from './domain/worlds'
import { BLIXT_DEFAULT_TARGET, BLIXT_TESTS, BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS } from './engine/blixt'
import { BOSS_TURN, bossAnswer, bossTurnIntros } from './engine/boss-turn'
import { fixedHints } from './engine/hints'
import { MISCONCEPTIONS } from './engine/misconceptions'
import { CHECK_CORRECT_TO_WIN, CHECK_TASK_COUNT, guardianSize } from './engine/session'
import { generateTask, hasGenerator } from './generators'
import { DEFAULT_NAMES, resetNamePool } from './generators/helpers'

/* ============================================================
   Alla texter som är inlästa med Sofies röst.

   Körs vid inläsningen (scripts/las-in-filmer.mjs) och i testet, aldrig i
   appen: där räcker listan över vilka filer som finns (__VOICE_FILES__).

   Med är det som är likadant för alla barn: filmerna, ledtrådarna, Pis rutor
   på vägen, förskoleklassens frågor och förklaringar, bossarnas och väktarnas
   repliker, berättelsen och Kvällslägret.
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

/** Förskoleklassens frågor och förklaringar, utan dem som har ett namn i sig,
    och bossens felaktiga svar på samma uppgifter. */
export function firstYearTexts(): string[] {
  resetNamePool()
  const named = new RegExp(`(^|[^\\p{L}])(${DEFAULT_NAMES.join('|')})s?(?![\\p{L}])`, 'u')
  const texts = new Set<string>()
  const bossSays = (task: Task, bossId: string): void => {
    const said = bossAnswer(task)
    if (said) for (const intro of bossTurnIntros(bossId)) for (const s of toSpoken(`${intro} ${said}.`).split(/(?<=[.!?])\s+/)) texts.add(s)
  }
  for (const m of MOMENTS) {
    if (m.year !== 'F' || !hasGenerator(m.generatorId)) continue
    const boss = worldById(m.worldId).boss.id
    for (const level of LEVELS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const t = generateTask(m.generatorId!, level, seed * 7919 + level)
        for (const text of [t.spokenPrompt ?? t.prompt, t.explanation]) if (!named.test(text)) texts.add(text)
        bossSays(t, boss)
      }
    }
  }
  return [...texts]
}

const YEARS: SchoolYear[] = ['F', '1', '2', '3', '4', '5', '6']

/** Bossarna och väktarna: striderna, bossens tur och räknefelen. */
export function bossTexts(): string[] {
  const guardians = YEARS.map((y) => guardianForYear(y)!)
  const early = MOMENTS.filter((m) => (m.year === 'F' || m.year === '1') && hasGenerator(m.generatorId))
  const lost = new Set<string>()
  for (const [total, needed] of [[CHECK_TASK_COUNT, CHECK_CORRECT_TO_WIN], ...YEARS.map((y) => [guardianSize(y).tasks, guardianSize(y).shields])] as [number, number][]) {
    for (const c of range(0, needed - 1)) lost.add(BATTLE.lost(c, total, needed))
  }
  return [
    ...WORLDS.flatMap(({ boss }) => [says(boss.name), boss.taunt, boss.defeatLine, ...allBattleLines({ boss: boss.id }), BATTLE.beaten(boss.name), BATTLE.stands(boss.name)]),
    ...guardians.flatMap((g) => [says(g.name), g.taunt, g.defeatLine, ...allBattleLines({ year: g.year }), BATTLE.bows(g.name), BATTLE.stands(g.name)]),
    ...lost, BATTLE.checkAgain, BATTLE.guardianAgain, BATTLE.bossAgain, BATTLE.almost,
    BATTLE.diamond, BATTLE.diamondNear, BATTLE.diamondAgain, ...early.flatMap((m) => sentencesOf(BATTLE.diamondWon(m.title))),
    BOSS_TURN.ask,
    ...Object.values(BOSS_BLUNDERS).flatMap((rows) => rows.flatMap(([said, ask, answer]) => [`${said} ${ask}`, answer])),
  ]
}

/** Berättelsen på vägen, kartans nyheter och Pis fylligare rader. */
export function storyTexts(): string[] {
  const moments = MOMENTS.filter((m) => hasGenerator(m.generatorId))
  return [
    ...sagaTexts(), ...WORLDS.flatMap((w) => [...w.chapters, bossWakes(w.name, w.boss.name)]), ...MAP_CHANGES.map((c) => c.piLine),
    GUIDE_FULL.start, ...YEARS.map((y) => GUIDE_FULL.guardian(yearLabel(y), guardianForYear(y)!.name)), ...BLIXT_TESTS.map((b) => GUIDE_FULL.blixt(b.title)),
    ...moments.flatMap((m) => {
      const world = worldById(m.worldId).name
      return [GUIDE_FULL.check(m.title), GUIDE_FULL.arrived(world, m.title), GUIDE_FULL.next(m.title, world, true), GUIDE_FULL.next(m.title, world, false)].flatMap(sentencesOf)
    }),
  ]
}

/** Kvällslägret. En väns namn är med bara när det är appens eget förslag:
    det barnet hittat på själv får aldrig skickas i väg. */
export function campTexts(): string[] {
  const names = [...PET_SPECIES.map((s) => s.defaultName), ...PET_NAME_IDEAS]
  const prices = [...new Set([...CAMP_CATALOG, ...OUTFITS].map((x) => x.price))].filter((p) => p > 0)
  return [
    CAMP.look, CAMP.nameIt, CAMP.pickName, CAMP.owned, CAMP.learned, CAMP.grows,
    ...WORLDS.flatMap((w) => [CAMP.rustle(w.name), ...PET_SPECIES.map((s) => CAMP.met(s.name, w.name))]),
    ...names, ...names.flatMap((n) => ([2, 3, 4] as const).map((stage) => CAMP.grown(n, PET_STAGE_NAMES[stage]))),
    ...MOMENTS.filter((m) => hasGenerator(m.generatorId)).map((m) => momentById(m.id).title),
    ...CAMP_CATALOG.map((i) => CAMP.goods(i.name, i.description)), ...OUTFITS.map((o) => `${o.name}.`),
    ...prices.map(CAMP.costs), ...range(0, 60).map((n) => CAMP.have(n * 10)),
  ]
}

/** Blixtpassets rutor och tidsslutet, för den som inte läser själv. Åk 1 har
    klocka: där är resultaten inlästa upp till 30 rätt och för appens eget mål.
    Har föräldern ändrat målet läser plattans röst hela rutan i stället. */
export function blixtTexts(): string[] {
  return [
    BLIXT.introTimed, BLIXT.introUntimed(BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS), BLIXT.opened, BLIXT.again, BLIXT.near(BLIXT_UNTIMED_PASS),
    ...range(Math.ceil(BLIXT_UNTIMED_COUNT / 2), BLIXT_UNTIMED_COUNT).map((c) => blixtScore(c, BLIXT_UNTIMED_COUNT)),
    ...range(0, 30).flatMap((c) => [BLIXT.minute(c), ...(c > 0 ? [BLIXT.record(c)] : [])]),
    ...range(1, BLIXT_DEFAULT_TARGET).flatMap((left) => sentencesOf(BLIXT.left(left, BLIXT_DEFAULT_TARGET))),
    TIME_UP.title, TIME_UP.text, TIME_UP.bye, TIME_UP.ask, TIME_UP.more,
  ]
}

/** Allt utom filmerna, i den form det läses upp. */
export const spokenTexts = (): string[] =>
  [...new Set([...hintTexts(), ...piTexts(), ...firstYearTexts(), ...bossTexts(), ...storyTexts(), ...campTexts(), ...blixtTexts()].map(toSpoken))]

/** Allt som ska ha en ljudfil. */
export const voiceTexts = (): string[] => [...new Set([...filmTexts(), ...spokenTexts()])]

const ONES = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton']
const TENS = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio']
const word = (n: number): string => {
  if (n >= 1000) return `${n === 1000 ? '' : n < 2000 ? 'et' : word(Math.floor(n / 1000))}tusen${n % 1000 ? ` ${word(n % 1000)}` : ''}`
  if (n === 100) return 'hundra'
  if (n > 100) return `${ONES[Math.floor(n / 100)]}hundra${n % 100 ? word(n % 100) : ''}`
  return n < 20 ? ONES[n]! : `${TENS[Math.floor(n / 10)]}${n % 10 ? ONES[n % 10] : ''}`
}
const PARTS: Record<string, [one: string, many: string]> = { 2: ['halv', 'halva'], 3: ['tredjedel', 'tredjedelar'], 4: ['fjärdedel', 'fjärdedelar'], 5: ['femtedel', 'femtedelar'], 8: ['åttondel', 'åttondelar'], 10: ['tiondel', 'tiondelar'] }

/** Ljud som rösten annars bokstaverar ("Ssss" lästes "ess ess"), som ljudskrift.
    Ormens och drakens väsningar, trollets morr, spökets bu. */
const SOUNDS: readonly [RegExp, ipa: string][] = [
  [/(?<!\p{L})f?s{3,}(?!\p{L})/giu, 'sːː'],
  [/(?<!\p{L})hmpf(?!\p{L})/giu, 'hmpf'],
  [/(?<!\p{L})hm(?!\p{L})/giu, 'hmː'],
  [/(?<!\p{L})grr+(?!\p{L})/giu, 'ɡrːː'],
  [/(?<!\p{L})buu+(?!\p{L})/giu, 'bʉːː'],
  [/(?<!\p{L})psst(?!\p{L})/giu, 'psːt'],
  [/(?<!\p{L})area(?!\p{L})/giu, 'ˈɑːrea'],
  // Ensamt ord: rösten gissade på engelska.
  [/^koordinatsystem$/i, 'kʊɔɖɪˈnɑːtsʏˌsteːm'],
]
/** Ljudskriften inom ⟦ ⟧ blir en taggad stavning hos Microsoft. */
export const phonemes = (xml: string): string => xml.replace(/⟦(.+?)⟧/g, "<phoneme alphabet='ipa' ph='$1'>s</phoneme>")

/** Texten som den skickas till inläsningen. Filen heter fortfarande efter den
    skrivna texten; det här rättar bara uttalet. "Det 3. En till" lästes "det
    tredje", "1 kula" lästes "ett kula", och ord i versaler kan bokstaveras. */
export const forReading = (spoken: string): string =>
  SOUNDS.reduce((text, [word, ipa]) => text.replace(word, `⟦${ipa}⟧`), spoken)
    // "Mitt nässsta drag" och "Ssså sssspännande": väsningen syns, men sägs inte.
    .replace(/(s)s{2,}/gi, '$1')
    .replaceAll(' & ', ' och ')
    .replace(/\b1 (?=(kula|boll|bulle|snäcka|kotte|timme|meter)\b)/g, 'en ')
    .replace(/\b(\d+)\/(\d+)\b/g, (all, a: string, b: string) => (PARTS[b] ? (a === '1' ? `en ${PARTS[b]![0]}` : `${word(Number(a))} ${PARTS[b]![1]}`) : all))
    .replace(/\b(\d+):(\d+)\b/g, (_, a: string, b: string) => `${word(Number(a))} till ${word(Number(b))}`)
    .replace(/\((\d+), (\d+)\)/g, (_, a: string, b: string) => `${word(Number(a))}, ${word(Number(b))}`)
    .replace(/\b(\d+),(\d+)\b/g, (_, a: string, b: string) => `${word(Number(a))} komma ${b.startsWith('0') ? [...b].map((c) => word(Number(c))).join(' ') : word(Number(b))}`)
    .replace(/\b(\d)x\b/g, (_, a: string) => `${word(Number(a))} x`)
    .replace(/\b(\d{1,3})[ \u00a0](\d{3})\b/g, '$1$2')
    .replace(/\d+/g, (d) => word(Number(d)))
    .replace(/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/gu, (w) => w.toLowerCase())

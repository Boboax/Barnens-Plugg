import type { SchoolYear } from '../domain/types'

/* ============================================================
   Hoppbäcken (prov i testläget, dec 2026).

   Djur hoppar på numrerade stenar, ett steg per taktslag: den som hoppar
   3 landar på 3, 6, 9 … och den som hoppar 4 på 4, 8, 12 … — de möts på
   de gemensamma multiplarna. Barnet väljer hopplängder för att väcka
   trollet och undvika leran, och ställer själv gåtor åt andra.

   Det finns nästan alltid flera rätta sätt. Koden räknar ut alla, så att
   appen kan säga "det finns fler" utan att säga vilka.
   ============================================================ */

export type Hopper = 'groda' | 'rav'

export interface Brook {
  stones: number
  /** Stenen där trollet sover. */
  troll: number
  mud: number[]
  hoppers: Hopper[]
  /** Valbara hopplängder. */
  hops: number[]
}

export interface Landing {
  /** Taktslaget: samma tal som stenen, alla går lika fort. */
  beat: number
  who: Hopper
  stone: number
  kind: 'sten' | 'lera' | 'troll'
}

const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** Första bäcken efter årskurs. Sedan bygger barnet om den själv. */
export function brookFor(year: SchoolYear): Brook {
  if (year === 'F' || year === '1') return { stones: 10, troll: 6, mud: [], hoppers: ['groda'], hops: range(1, 5) }
  if (year === '2' || year === '3') return { stones: 20, troll: 12, mud: [9], hoppers: ['groda', 'rav'], hops: range(1, 10) }
  return { stones: 30, troll: 24, mud: [9, 20], hoppers: ['groda', 'rav'], hops: range(2, 12) }
}

/** Alla landningar i ordning. Lera stoppar djuret, trollet också. */
export function runBrook(brook: Brook, hop: Partial<Record<Hopper, number>>): Landing[] {
  const out: Landing[] = []
  for (const who of brook.hoppers) {
    const step = hop[who]
    if (!step) continue
    for (let stone = step; stone <= brook.stones; stone += step) {
      const kind = brook.mud.includes(stone) ? 'lera' : stone === brook.troll ? 'troll' : 'sten'
      out.push({ beat: stone, who, stone, kind })
      if (kind !== 'sten') break
    }
  }
  return out.sort((a, b) => a.beat - b.beat)
}

/** Trollet vaknar när ALLA landar på det — ett djur ensamt räcker bara när
    det är ensamt i bäcken. */
export const wakesTroll = (brook: Brook, landings: Landing[]): boolean =>
  brook.hoppers.every((who) => landings.some((l) => l.who === who && l.kind === 'troll'))

/** Ett sätt som en nyckel: 3 och 4 är samma sätt som 4 och 3. */
export const wayKey = (hops: number[]): string => [...hops].sort((a, b) => a - b).join(' och ')

/** Alla sätt att väcka trollet. Två djur måste hoppa olika långt. */
export function allWays(brook: Brook): string[] {
  const good = brook.hops.filter((h) => runBrook({ ...brook, hoppers: ['groda'] }, { groda: h }).some((l) => l.kind === 'troll'))
  if (brook.hoppers.length === 1) return good.map((h) => wayKey([h]))
  return good.flatMap((a, i) => good.slice(i + 1).map((b) => wayKey([a, b])))
}

/** Vad som hände, sagt som en iakttagelse — aldrig som ett fel. */
export function tellRun(brook: Brook, landings: Landing[], hop: Partial<Record<Hopper, number>>): string {
  const NAME: Record<Hopper, string> = { groda: 'Grodan', rav: 'Räven' }
  const parts = brook.hoppers.map((who) => {
    const mine = landings.filter((l) => l.who === who)
    const last = mine.at(-1)
    if (!last) return ''
    if (last.kind === 'troll') return `${NAME[who]} landade på trollet!`
    if (last.kind === 'lera') return `${NAME[who]} landade i leran på ${last.stone}. Plask!`
    const before = mine.filter((l) => l.stone < brook.troll).at(-1)?.stone ?? 0
    const after = before + (hop[who] ?? 0)
    // Bara stenar som finns: ett hopp förbi bäckens slut landar på land.
    return after > brook.stones
      ? `${NAME[who]} kom till ${before} och hoppade sedan ända i land.`
      : `${NAME[who]} hoppade över trollet, från ${before} till ${after}.`
  })
  return parts.filter(Boolean).join(' ')
}

import { describe, expect, it } from 'vitest'
import { YEAR_ORDER } from '../domain/curriculum'
import { allWays, brookFor, runBrook, tellRun, wakesTroll, wayKey } from './hoppbacken'

describe('Hoppbäcken', () => {
  it('varje startbäck går att lösa på flera sätt, och inte på alla', () => {
    for (const year of YEAR_ORDER) {
      const b = brookFor(year)
      const ways = allWays(b)
      expect(ways.length, year).toBeGreaterThanOrEqual(3)
      expect(new Set(ways).size).toBe(ways.length)
      expect(ways.length).toBeLessThan(b.hoppers.length === 1 ? b.hops.length : (b.hops.length * (b.hops.length - 1)) / 2)
    }
  })
  it('allWays stämmer med att faktiskt hoppa', () => {
    for (const year of YEAR_ORDER) for (let troll = 2; troll <= brookFor(year).stones; troll++) {
      const b = { ...brookFor(year), troll, mud: brookFor(year).mud.filter((m) => m !== troll) }
      const ways = allWays(b)
      for (const g of b.hops) {
        if (b.hoppers.length === 1) { expect(wakesTroll(b, runBrook(b, { groda: g }))).toBe(ways.includes(wayKey([g]))); continue }
        for (const r of b.hops) if (r !== g) expect(wakesTroll(b, runBrook(b, { groda: g, rav: r }))).toBe(ways.includes(wayKey([g, r])))
      }
    }
  })
  it('leran stoppar, och djuren möts på samma taktslag', () => {
    const b = brookFor('2')
    expect(runBrook(b, { groda: 3 }).map((l) => l.stone)).toEqual([3, 6, 9])
    const l = runBrook({ ...b, mud: [] }, { groda: 3, rav: 4 })
    expect(l.filter((x) => x.kind === 'troll').map((x) => x.beat)).toEqual([12, 12])
  })
  it('berättar vad som hände utan att nämna stenar som inte finns', () => {
    const b = brookFor('F')
    expect(tellRun(b, runBrook(b, { groda: 4 }), { groda: 4 })).toBe('Grodan hoppade över trollet, från 4 till 8.')
    const c = { ...b, troll: 10 }
    expect(tellRun(c, runBrook(c, { groda: 4 }), { groda: 4 })).toBe('Grodan kom till 8 och hoppade sedan ända i land.')
  })
})

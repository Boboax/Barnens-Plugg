import { describe, expect, it } from 'vitest'
import { claimIsTrue, columnHint, trollRound, wrongColumns } from './trollfel'

describe('Trollet räknade fel', () => {
  it('första påståendet är fel, minst ett är sant, och omgången är reproducerbar', () => {
    for (const year of ['F', '1', '2', '3', '5'] as const) for (let seed = 1; seed <= 60; seed++) {
      const round = trollRound(year, seed)
      expect(round).toHaveLength(5)
      expect(claimIsTrue(round[0])).toBe(false)
      const sanna = round.filter(claimIsTrue).length
      expect(sanna).toBeGreaterThanOrEqual(1)
      expect(sanna).toBeLessThanOrEqual(2)
      expect(trollRound(year, seed)).toEqual(round)
    }
  })

  it('trollets uppställningar har högst två fel, rimliga siffror och en ledtråd per fel som inte säger svaret', () => {
    const slips = new Set<string>()
    for (let seed = 1; seed <= 200; seed++) for (const c of trollRound(seed % 2 ? '2' : '4', seed)) {
      if (c.kind !== 'uppstallning') throw new Error('fel sort')
      if (c.slip) slips.add(c.slip)
      const wrong = wrongColumns(c)
      expect(wrong.length).toBeLessThanOrEqual(2)
      for (const d of c.digits) { expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(9) }
      for (const i of wrong) {
        const hint = columnHint(c.layout, i)
        expect(hint.length).toBeLessThan(110)
        expect(hint).not.toMatch(/=/)
      }
    }
    expect([...slips].sort()).toEqual(['minnessiffra', 'raknefel', 'storst-minst'])
  })
})

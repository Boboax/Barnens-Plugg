import { describe, expect, it } from 'vitest'
import { battleLine } from './battle-lines'
import { YEAR_ORDER } from './curriculum'
import { WORLDS } from './worlds'

describe('stridsreplikerna', () => {
  const foes = [...WORLDS.map((w) => ({ boss: w.boss.id })), ...YEAR_ORDER.map((year) => ({ year }))]
  it('varje boss och väktare har en egen röst och upprepar sig inte direkt', () => {
    const alla = new Set<string>()
    for (const foe of foes) {
      const lines = Array.from({ length: 10 }, (_, i) => battleLine(foe, 'hit', i + 1, 10 - i, 11))
      for (let i = 1; i < lines.length; i++) expect(lines[i]).not.toBe(lines[i - 1])
      const miss = battleLine(foe, 'miss', 1, 8, 11)
      for (const l of [...new Set(lines), miss]) { expect(alla.has(l), l).toBe(false); alla.add(l) }
    }
  })
  it('ingen replik berömmer fart (princip 3)', () => {
    for (const foe of foes) for (let n = 1; n <= 11; n++) for (const e of ['hit', 'miss'] as const) {
      expect(battleLine(foe, e, n, 11 - n, 11)).not.toMatch(/snabb|fort\b|hinner/i)
    }
  })
})

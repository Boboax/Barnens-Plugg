import { describe, expect, it } from 'vitest'
import { MOMENTS, YEAR_ORDER } from './curriculum'
import { hasSaga, sagaLine } from './saga'
import { WORLDS } from './worlds'

describe('sagan per värld och läsår', () => {
  it('varje läsår som har moment i en värld har en egen rad, lagom lång att läsa upp', () => {
    for (const w of WORLDS) {
      const seen = new Set<string>()
      for (const y of YEAR_ORDER) {
        if (!MOMENTS.some((m) => m.worldId === w.id && m.year === y)) continue
        expect(hasSaga(w.id, y), `${w.id} ${y}`).toBe(true)
        const line = sagaLine(w, y)
        expect(line.length).toBeLessThan(170)
        expect(seen.has(line)).toBe(false)
        seen.add(line)
      }
    }
  })
  it('utan påbörjat läsår gäller världens första kapitel', () => {
    expect(sagaLine(WORLDS[0], undefined)).toBe(WORLDS[0].chapters[0])
  })
})

import { describe, expect, it } from 'vitest'
import { MOMENTS } from '../domain/curriculum'
import { processHint } from './hints'

describe('metodledtrådar per moment', () => {
  it('varje moment med generator har en egen ledtråd', () => {
    const missing = MOMENTS.filter((m) => m.generatorId && !processHint(m.generatorId)).map((m) => m.id)
    expect(missing).toEqual([])
  })
  it('ledtrådarna är korta nog att läsas upp och avslöjar inga svar (inga siffersvar)', () => {
    for (const m of MOMENTS) {
      if (!m.generatorId) continue
      const h = processHint(m.generatorId)!
      expect(h.length, m.id).toBeLessThanOrEqual(110)
      expect(h, m.id).not.toMatch(/=\s*\d/)
    }
  })
})

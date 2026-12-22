import { describe, expect, it } from 'vitest'
import { givenHint } from '../engine/hints'
import { blixtTask, BLIXT_TESTS } from '../engine/blixt'
import type { ChildProfile, DifficultyLevel } from '../domain/types'
import { generateTask } from '.'

/* Räkneplattan: svaret läggs i en tioruta. */
describe('räkneplattan', () => {
  it('svaret får alltid plats, och plattan blir aldrig full (då behöver man inte räkna)', () => {
    let plates = 0
    for (const id of ['gen.antal-0-10', 'gen.dela-upp-tal']) {
      for (let level = 1; level <= 7; level++) for (let seed = 1; seed <= 150; seed++) {
        const t = generateTask(id, level as DifficultyLevel, seed)
        if (!t.plate || t.answer.kind !== 'numeric') continue
        plates++
        expect(t.answer.value).toBeGreaterThanOrEqual(1)
        expect(t.plate.start + t.answer.value).toBeLessThanOrEqual(9)
        expect(t.visual.kind).toBe('ingen') // bilden hade visat svaret
      }
    }
    expect(plates).toBeGreaterThan(300)
  })

  it('räkna antal är inte längre en enda sorts fråga', () => {
    const kinds = new Set(Array.from({ length: 40 }, (_, seed) => {
      const t = generateTask('gen.antal-0-10', 2, seed + 1)
      return t.plate ? 'lägg' : t.prompt.startsWith('Hur många') ? 'ser' : 'granne'
    }))
    expect(kinds.size).toBe(3)
  })

  it('blixten får aldrig en platta — där skrivs svaret', () => {
    for (const cfg of BLIXT_TESTS) for (let i = 0; i < 30; i++) {
      expect(blixtTask(cfg.kind, { skills: {} } as ChildProfile).plate).toBeUndefined()
    }
  })
})

describe('ledtråd efter just det fel som gjordes', () => {
  const q = 'Hur många tiotal finns i talet 86?'
  it('skiljer på entalen och hela talet, och säger aldrig svaret', () => {
    const ones = givenHint('gen.positionssystem-100', q, 6)
    const whole = givenHint('gen.positionssystem-100', q, 86)
    expect(ones).toBeDefined()
    expect(whole).toBeDefined()
    expect(ones).not.toBe(whole)
    expect(`${ones}${whole}`).not.toContain('8')
    expect(givenHint('gen.positionssystem-100', q, 7)).toBeUndefined()
  })
})

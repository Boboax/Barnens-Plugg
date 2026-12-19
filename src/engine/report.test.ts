import { describe, expect, it } from 'vitest'
import type { AnswerRecord, ChildProfile } from '../domain/types'
import { emptyPetProgress } from '../domain/pet-home'
import { weeklyReport } from './report'

/* Översiktens "senaste 7 dagarna" ska räkna samma dagar som "Dag för dag":
   idag och sex kalenderdagar bakåt (granskningen dec 2026 — översikten
   visade 6 dagar där dagsvyn visade fem). */
const ans = (at: string): AnswerRecord => ({
  at, momentId: 'stora-tal', taskRef: { generatorId: 'gen.stora-tal', level: 4, seed: 1 }, correct: true, elapsedMs: 9000, context: 'ovning',
})
const kid = (answers: AnswerRecord[], usageSeconds: Record<string, number>): ChildProfile => ({
  id: 'a', name: 'Testbarn', birthYear: 2016, color: '#446633', schoolYear: '4', createdAt: '2026-12-01T10:00:00Z',
  skills: {}, answers, diagnosis: { done: true, passesDone: 2, passesTotal: 2, probes: [] },
  dailyLimitMinutes: 20, usageSeconds, chatEnabled: false,
  streak: { days: 0, lastActiveDate: '' }, petProgress: emptyPetProgress(),
})

describe('veckorapporten', () => {
  it('räknar dagar och minuter över samma sju kalenderdagar', () => {
    // Den 12:e kl. 23 ligger inom 7×24 timmar från den 19:e kl. 20 — men är den åttonde dagen bakåt.
    const r = weeklyReport(
      kid([ans('2026-12-12T23:00:00Z'), ans('2026-12-13T16:00:00Z'), ans('2026-12-19T16:00:00Z')],
        { '2026-12-12': 600, '2026-12-13': 600, '2026-12-19': 900 }),
      '2026-12-19T20:00:00Z',
    )
    expect(r.activeDays).toBe(2)
    expect(r.totalMinutes).toBe(25)
    expect(r.answers).toBe(2)
  })
})

import { describe, expect, it } from 'vitest'
import type { AnswerRecord, ChildProfile } from '../domain/types'
import { emptyPetProgress } from '../domain/pet-home'
import { lastPracticed, supportNeeds, tonight, weeklyReport } from './report'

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

/* Ett svar för ett moment som den här appversionen inte känner till (en
   annan platta har uppdaterats och synkat) får inte krascha föräldravyn. */
describe('okända moment från en nyare appversion', () => {
  const okant: AnswerRecord = { ...ans('2026-12-19T16:00:00Z'), momentId: 'moment-fran-framtiden' }
  const barn = kid([ans('2026-12-19T15:00:00Z'), okant], { '2026-12-19': 900 })

  it('veckorapporten hoppar över dem', () => {
    expect(() => weeklyReport(barn, '2026-12-19T20:00:00Z')).not.toThrow()
  })

  it('dag för dag visar dem med ett tydligt namn', async () => {
    const { dayStats } = await import('./daily')
    const d = dayStats(barn, '2026-12-19')
    expect(d.moments.map((m) => m.title).join()).toMatch(/uppdatera appen/)
  })

  it('analysunderlaget och "träna om" klarar dem', async () => {
    const { analysisSnapshot } = await import('./analysis')
    const { weakMoments } = await import('./retrain')
    const medSkill = { ...barn, skills: { 'moment-fran-framtiden': { momentId: 'moment-fran-framtiden', mastery: 'mastered', rating: 500 } as never } }
    expect(() => analysisSnapshot({ schemaVersion: 2, children: [medSkill], rewards: [], chatLog: [] }, new Date('2026-12-19T20:00:00Z'))).not.toThrow()
    expect(() => weakMoments(medSkill)).not.toThrow()
  })
})

describe('kunskapskollen', () => {
  it('ställer inte samma fråga två gånger och har högst två tvåvalsfrågor', async () => {
    const { composeCheckTasks } = await import('./session')
    for (const moment of ['addition-0-10', 'dela-upp-tal', 'former-3d', 'matning-langd', 'stora-tal']) {
      for (let i = 0; i < 30; i++) {
        const tasks = composeCheckTasks(moment, 550)
        const nycklar = tasks.map((t) => `${t.prompt}|${JSON.stringify(t.visual)}|${t.answer.kind === 'numeric' ? t.answer.value : t.answer.kind === 'choice' ? t.answer.choices.find((c) => c.correct)?.text : ''}`)
        // Moment med mycket få varianter kan inte alltid fylla åtta olika — men nästan.
        expect(new Set(nycklar).size, moment).toBeGreaterThanOrEqual(6)
        expect(tasks.filter((t) => t.answer.kind === 'choice' && t.answer.choices.length === 2).length, moment).toBeLessThanOrEqual(2)
      }
    }
  })
})

describe('Behöver stöd (föräldravyn)', () => {
  const many = (momentId: string, n: number, right: number, at: string, context: AnswerRecord['context'] = 'ovning'): AnswerRecord[] =>
    Array.from({ length: n }, (_, i) => ({
      at, momentId, taskRef: { generatorId: `gen.${momentId}`, level: 3, seed: i }, correct: i < right, elapsedMs: 8000, context,
    }))
  it('visar moment med låg träffsäkerhet de senaste två veckorna — svårast först, högst tre', () => {
    const c = kid([
      ...many('addition-0-20', 10, 3, '2026-12-17T16:00:00Z'),
      ...many('subtraktion-0-20', 8, 4, '2026-12-17T16:00:00Z'),
      ...many('talkamrater-10', 10, 9, '2026-12-17T16:00:00Z'), // går bra
      ...many('klockan-hel-halv', 3, 0, '2026-12-17T16:00:00Z'), // för få svar
      ...many('former-2d', 10, 1, '2026-11-01T16:00:00Z'), // för länge sedan
      ...many('addition-0-10', 10, 0, '2026-12-17T16:00:00Z', 'diagnos'), // diagnosen räknas inte
    ], {})
    const needs = supportNeeds(c, '2026-12-19T12:00:00Z')
    expect(needs.map((n) => n.momentId)).toEqual(['addition-0-20', 'subtraktion-0-20'])
    expect(needs[0]).toMatchObject({ answers: 10, correct: 3 })
  })
})

describe('I kväll (föräldravyn)', () => {
  const at = '2026-12-18T16:00:00Z'
  const miss = (given: string, misconception?: AnswerRecord['misconception']): AnswerRecord => ({
    at, momentId: 'vaxling-0-100', taskRef: { generatorId: 'gen.vaxling-0-100', level: 3, seed: 1 }, correct: false, elapsedMs: 9000,
    context: 'ovning', misconception, missed: { asked: '42 − 9 = ?', given },
  })
  const right: AnswerRecord = { ...miss('33'), correct: true, missed: undefined }
  it('visar mönstret, ett exempel på just det, och ett råd', () => {
    const c = kid([right, right, miss('47', 'glomd-vaxling'), miss('47', 'glomd-vaxling'), miss('12'), miss('5')], {})
    const t = tonight(c, '2026-12-19T18:00:00Z')!
    expect(t).toMatchObject({ momentId: 'vaxling-0-100', correct: 2, answers: 6, example: { asked: '42 − 9 = ?', given: '47' } })
    expect(t.advice).toMatch(/växla/)
  })
  it('hittar inte på ett mönster, och säger inget när inget hakar', () => {
    expect(tonight(kid([right, right, miss('1'), miss('2'), miss('3', 'en-fel'), miss('4')], {}), at)!.advice).toBeUndefined()
    expect(tonight(kid([right, right, right, miss('1')], {}), at)).toBeUndefined()
  })
  it('drar inga slutsatser av sex svar, och säger aldrig slarv', () => {
    const quick = Array.from({ length: 6 }, () => ({ ...miss('1', 'en-fel'), errorKind: 'slarv' as const }))
    expect(weeklyReport(kid(quick, {}), '2026-12-19T18:00:00Z').notes.join(' ')).not.toMatch(/svåra|slarv/i)
    expect(weeklyReport(kid([...quick, ...quick, ...quick, ...quick], {}), '2026-12-19T18:00:00Z').notes.join(' ')).not.toMatch(/slarv/i)
  })
  it('köksbordsfrågan handlar om det barnet övade senast, inte om diagnosen', () => {
    expect(lastPracticed(kid([right, { ...right, momentId: 'stora-tal', context: 'diagnos' }], {}))).toBe('vaxling-0-100')
  })
})

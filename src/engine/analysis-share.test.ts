import { describe, expect, it } from 'vitest'
import type { Household } from '../domain/types'
import { onRequestGet } from '../../functions/analys'
import { emptyPetProgress } from '../domain/pet-home'
import { mergeHouseholds, remoteLacks, stripDeviceSecrets } from '../storage/sync'
import { hashReadKey, newReadKey } from './analysis-share'

const child = {
  id: 'id-hemligt', name: 'Kalleanka', color: '#123456', birthYear: 2018, schoolYear: '2', createdAt: '2026-01-01T00:00:00Z',
  skills: {}, diagnosis: { done: true, passesDone: 1, passesTotal: 1, probes: [] }, dailyLimitMinutes: 20, usageSeconds: {}, chatEnabled: false,
  answers: [{
    at: new Date().toISOString(), momentId: 'add-sub-0-20', taskRef: { generatorId: 'gen.add-sub-0-20', level: 4, seed: 9 }, correct: false,
    elapsedMs: 5000, context: 'ovning', scratchPng: 'data:KLADD', missed: { asked: 'Kalleanka har 5 kulor', given: '3' },
  }],
  streak: { days: 1, lastActiveDate: '' }, petProgress: emptyPetProgress(),
}
const home = (extra: object = {}): Household => ({
  schemaVersion: 2, children: [child], rewards: [], chatLog: [{ at: '', childId: 'id-hemligt', role: 'user', text: 'privat chatt' }], ...extra,
} as unknown as Household)

const ask = (household: unknown, key?: string, bound = true): Promise<Response> => onRequestGet({
  request: new Request('https://x.test/analys', { headers: key ? { Authorization: `Bearer ${key}` } : {} }),
  env: bound ? { PLUGG_KV: { get: async (k) => (k === 'household' ? JSON.stringify(household) : null) } } : {},
})

describe('läsa analysunderlaget direkt', () => {
  it('rätt nyckel ger underlaget, utan namn, kladd, frågetext, chatt eller nyckelhash', async () => {
    const key = newReadKey()
    const keyHash = await hashReadKey(key)
    const res = await ask(home({ analysisShare: { at: '2026-12-22T10:00:00Z', keyHash } }), key)
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(JSON.parse(text).children[0]).toMatchObject({ label: 'Barn A', schoolYear: '2' })
    for (const secret of ['Kalleanka', 'KLADD', 'privat', 'id-hemligt', '#123456', keyHash]) expect(text).not.toContain(secret)
  })

  it('fel nyckel, ingen nyckel, avstängt, tomt moln och saknad bindning ger samma nej', async () => {
    const key = newReadKey()
    const on = home({ analysisShare: { at: '', keyHash: await hashReadKey(key) } })
    const answers = await Promise.all([
      ask(on, newReadKey()), ask(on), ask(on, 'familjekoden'), ask(home(), key), ask(home({ analysisShare: { at: '' } }), key), ask(null, key), ask(on, key, false),
    ])
    expect(answers.map((r) => r.status)).toEqual([404, 404, 404, 404, 404, 404, 404])
    expect(new Set(await Promise.all(answers.map((r) => r.text()))).size).toBe(1)
  })

  it('på och av följer med i synken: den senaste ändringen vinner', () => {
    const on = home({ analysisShare: { at: '2026-12-22T10:00:00Z', keyHash: 'abc' } })
    const off = home({ analysisShare: { at: '2026-12-23T10:00:00Z' } })
    expect(mergeHouseholds(home(), on).analysisShare?.keyHash).toBe('abc')
    expect(mergeHouseholds(on, off).analysisShare).toEqual({ at: '2026-12-23T10:00:00Z' })
    expect(mergeHouseholds(off, on)).toBe(off)
    // Slås det på utan att något barn räknat måste molnet ändå få veta det.
    expect(remoteLacks(on, home())).toBe(true)
    expect(stripDeviceSecrets(on).analysisShare).toEqual(on.analysisShare)
  })
})

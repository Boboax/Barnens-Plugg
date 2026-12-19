import { describe, expect, it } from 'vitest'
import type { ChildProfile, Household, Reward } from '../domain/types'
import { emptyPetProgress } from '../domain/pet-home'
import { rewardProgress } from '../engine/rewards'
import { composeSession } from '../engine/session'
import { currentMomentId } from '../engine/progress'
import { weeklyReport } from '../engine/report'
import { migrate } from './db'
import { mergeHouseholds, remoteLacks, reviveRemoved } from './sync'

/* Tillförlitlighetsgranskningen (dec 2026): fel i skarvarna mellan
   belöningar, migrering och synk — där enhetstesterna förr inte nådde. */

const kid = (id: string, extra: Partial<ChildProfile> = {}): ChildProfile => ({
  id, name: id, color: '#000', birthYear: 2017, schoolYear: '2',
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  skills: {}, answers: [],
  diagnosis: { passesDone: 1, passesTotal: 1, done: true, probes: [] },
  dailyLimitMinutes: 20, usageSeconds: {}, chatEnabled: false, petProgress: emptyPetProgress(),
  streak: { days: 0, lastActiveDate: '' },
  ...extra,
})
const home = (children: ChildProfile[], extra: Partial<Household> = {}): Household => ({
  schemaVersion: 1, children, rewards: [], chatLog: [], ...extra,
})
const day = (n: number): string => new Date(Date.UTC(2026, 0, 1) + n * 86_400_000).toISOString().slice(0, 10)

describe('belöningen "träningsdagar"', () => {
  const reward: Reward = {
    id: 'r', childId: 'a', title: 'Bio', emoji: 'bok', target: { type: 'sessions', count: 10 },
    createdAt: `${day(90)}T08:00:00Z`, baseline: { momentsMastered: 0, activeDays: 43 },
  }

  it('räknar dagarna efter att den skapades — även för ett barn som tränat länge', () => {
    const usage: Record<string, number> = {}
    for (let d = 0; d < 104; d++) if (d % 7 < 5) usage[day(d)] = 600
    const p = rewardProgress(reward, kid('a', { usageSeconds: usage }))
    // Dag 90–103: tio träningsdagar. Förr stod räkningen på 0 av 10.
    expect(p.done).toBe(10)
    expect(p.earned).toBe(true)
  })

  it('en uppnådd belöning backar inte', () => {
    const p = rewardProgress({ ...reward, earnedAt: `${day(104)}T08:00:00Z` }, kid('a'))
    expect(p.earned).toBe(true)
    expect(p.done).toBe(10)
  })

  it('migreringen behåller tidsbokföringen för terminen', () => {
    const today = new Date()
    const ago = (n: number): string => new Date(today.getTime() - n * 86_400_000).toISOString().slice(0, 10)
    const m = migrate(home([kid('a', { usageSeconds: { [ago(90)]: 600, [ago(500)]: 600 } })]))
    expect(Object.keys(m.children[0].usageSeconds)).toEqual([ago(90)])
  })
})

describe('inläst data som saknar fält', () => {
  it('ett barn utan diagnos, kedja och med trasiga svar går att öppna', () => {
    const trasig = { ...kid('a'), diagnosis: undefined, streak: undefined, answers: [null, { at: '2026-12-01T10:00:00Z' }, { at: '2026-12-01T10:01:00Z', taskRef: { generatorId: 'gen.stora-tal', level: 4, seed: 1 } }] } as unknown as ChildProfile
    const m = migrate(home([trasig]))
    expect(m.children[0].diagnosis.done).toBe(true)
    expect(m.children[0].streak.days).toBe(0)
    expect(m.children[0].answers).toHaveLength(1)
  })

  it('ett moment från en nyare appversion kraschar varken pass, karta eller rapport', () => {
    const skills = {
      'framtidens-moment': { momentId: 'framtidens-moment', mastery: 'needs-review', rating: 1200, attempts: 9, correct: 7, level: 4, nextReview: '2026-01-01' },
    } as unknown as ChildProfile['skills']
    const m = migrate(home([kid('a', { skills })]))
    const child = m.children[0]
    expect(child.skills['framtidens-moment']).toBeDefined() // framsteget ligger kvar
    expect(() => composeSession(child, '2026-12-19')).not.toThrow()
    expect(() => currentMomentId(child)).not.toThrow()
    expect(() => weeklyReport(child, '2026-12-19T20:00:00Z')).not.toThrow()
  })
})

describe('synkens skydd', () => {
  const svar = (at: string) => ({ at, momentId: 'stora-tal', taskRef: { generatorId: 'gen.stora-tal', level: 4 as const, seed: 1 }, correct: true, elapsedMs: 9000, context: 'ovning' as const })

  it('märker när molnet saknar plattans senaste pass', () => {
    const local = home([kid('a', { answers: [svar('2026-12-18T16:00:00Z')] })])
    expect(remoteLacks(local, home([kid('a')]))).toBe(true)
    expect(remoteLacks(local, null)).toBe(true)
    const samma = mergeHouseholds(home([kid('a')]), local)
    expect(remoteLacks(local, samma)).toBe(false)
    // Molnet har MER än plattan → inget att ladda upp.
    expect(remoteLacks(home([kid('a')]), local)).toBe(false)
  })

  it('en inläst kopia väcker ett borttaget barn under nytt id', () => {
    const nu = home([kid('b')], { removedChildIds: ['a'] })
    const kopia = home([kid('a'), kid('b')], {
      rewards: [{ id: 'r', childId: 'a', title: 'Bio', emoji: 'bok', target: { type: 'sessions', count: 3 }, createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 } }],
    })
    const inlast = reviveRemoved(nu, kopia, (old) => `${old}-ny`)
    expect(inlast.children.map((c) => c.id)).toEqual(['a-ny', 'b'])
    expect(inlast.rewards[0].childId).toBe('a-ny')
    // Molnets gravsten för "a" tar inte längre bort barnet.
    const efterSynk = mergeHouseholds(inlast, home([kid('b')], { removedChildIds: ['a'] }))
    expect(efterSynk.children.map((c) => c.id).sort()).toEqual(['a-ny', 'b'])
    // Inget borttaget barn i kopian → samma objekt.
    expect(reviveRemoved(home([kid('b')]), kopia, (o) => o)).toBe(kopia)
  })
})

describe('granskningen varv 4', () => {
  const svar = (at: string) => ({ at, momentId: 'stora-tal', taskRef: { generatorId: 'gen.stora-tal', level: 4 as const, seed: 1 }, correct: true, elapsedMs: 9000, context: 'ovning' as const })

  it('trasiga poster i belöningar och chattlogg filtreras bort', () => {
    const m = migrate({ ...home([kid('a')]), rewards: [null], chatLog: [null, { at: 1 }] } as unknown as Household)
    expect(m.rewards).toEqual([])
    expect(m.chatLog).toEqual([])
  })

  it('svar daterade i framtiden vinner inte över verkliga pass', () => {
    const framtid = new Date(Date.now() + 5 * 86_400_000).toISOString()
    const nyss = new Date(Date.now() - 60_000).toISOString()
    const fuskad = home([kid('a', { name: 'framflyttad', answers: [svar(framtid)] })])
    const riktig = home([kid('a', { name: 'riktig', answers: [svar(nyss)] })])
    expect(mergeHouseholds(fuskad, riktig).children[0].name).toBe('riktig')
    expect(mergeHouseholds(riktig, fuskad).children[0].name).toBe('riktig')
  })

  it('förälderns "träna om" spelas upp på barnets nyare version', () => {
    const skills = { 'stora-tal': { momentId: 'stora-tal', mastery: 'mastered', rating: 1300, attempts: 20, correct: 18, level: 5 } } as unknown as ChildProfile['skills']
    const barnet = kid('a', { skills, answers: [svar('2026-12-18T16:00:00Z')] })
    const foraldern = kid('a', { skills, parentEdit: { at: '2026-12-18T15:00:00Z', kind: 'retrain', momentIds: ['stora-tal'] } })
    const m = mergeHouseholds(home([barnet]), home([foraldern])).children[0]
    expect(m.answers).toHaveLength(1) // barnets pass finns kvar
    expect(m.parentEdit?.at).toBe('2026-12-18T15:00:00Z')
    expect(m.skills['stora-tal'].mastery).not.toBe('mastered')
    // Andra gången händer inget mer (samma objekt tillbaka).
    const igen = home([m])
    expect(mergeHouseholds(igen, home([foraldern]))).toBe(igen)
  })
})

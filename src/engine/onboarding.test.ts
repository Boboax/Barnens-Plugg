import { describe, expect, it } from 'vitest'
import { YEAR_ORDER } from '../domain/curriculum'
import { NEWS } from '../domain/news'
import type { ChildProfile } from '../domain/types'
import { inFirstWeeks, pendingSetup, suggestedBirthYear, unreadNews } from './onboarding'
import { trialTasks } from './trial'

const child = (createdAt: string, answers = 1): ChildProfile =>
  ({ createdAt, answers: Array.from({ length: answers }, () => ({})) }) as unknown as ChildProfile
const now = new Date('2026-12-21T12:00:00')

describe('suggestedBirthYear', () => {
  it('följer läsåret, inte kalenderåret', () => {
    expect(suggestedBirthYear('F', new Date(2026, 11, 21))).toBe(2020)
    expect(suggestedBirthYear('F', new Date(2027, 2, 1))).toBe(2020)
    expect(suggestedBirthYear('F', new Date(2027, 7, 15))).toBe(2021)
    expect(suggestedBirthYear('6', new Date(2026, 11, 21))).toBe(2014)
  })
})

describe('pendingSetup', () => {
  const old = child('2026-12-10T10:00:00')
  it('tiger första dagen och innan något barn börjat', () => {
    expect(pendingSetup({ children: [] }, now)).toEqual([])
    expect(pendingSetup({ children: [child('2026-12-21T08:00:00')] }, now)).toEqual([])
    expect(pendingSetup({ children: [child('2026-12-10T10:00:00', 0)] }, now)).toEqual([])
  })
  it('påminner om det som saknas, och om en gammal kopia', () => {
    expect(pendingSetup({ children: [old] }, now)).toEqual(['backup', 'recovery'])
    const pinRecovery = { question: 'x', answerHash: 'y' }
    expect(pendingSetup({ children: [old], pinRecovery, lastBackupAt: '2026-12-15T10:00:00' }, now)).toEqual([])
    expect(pendingSetup({ children: [old], pinRecovery, lastBackupAt: '2026-11-01T10:00:00' }, now)).toEqual(['backup'])
  })
})

describe('första veckorna och nyheter', () => {
  it('räknas från det första barnet, inte ett syskon som läggs till senare', () => {
    expect(inFirstWeeks([child('2026-12-15T10:00:00')], now)).toBe(true)
    expect(inFirstWeeks([child('2026-10-01T10:00:00'), child('2026-12-20T10:00:00')], now)).toBe(false)
    expect(inFirstWeeks([], now)).toBe(false)
  })
  const news = [{ date: '2026-12-20', title: 'b', lines: [] }, { date: '2026-11-01', title: 'a', lines: [] }]
  it('visar bara nyheter efter att familjen började, och bara tills de lästs', () => {
    expect(unreadNews(news, [], null)).toEqual([])
    expect(unreadNews(news, [child('2026-12-01T10:00:00')], null).map((n) => n.title)).toEqual(['b'])
    expect(unreadNews(news, [child('2026-10-01T10:00:00')], null)).toHaveLength(2)
    expect(unreadNews(news, [child('2026-10-01T10:00:00')], '2026-12-20')).toEqual([])
    // En andra publicering samma dag når den som läst den första, men inte den som började i dag.
    const twice = [{ date: '2026-12-20b', title: 'c', lines: [] }, ...news]
    expect(unreadNews(twice, [child('2026-10-01T10:00:00')], '2026-12-20').map((n) => n.title)).toEqual(['c'])
    expect(unreadNews(twice, [child('2026-12-20T10:00:00')], null)).toEqual([])
  })
  it('nyheterna är daterade, unika och nyast först', () => {
    const dates = NEWS.map((n) => n.date)
    expect([...new Set(dates)].sort().reverse()).toEqual(dates)
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}[b-z]?$/)
  })
})

describe('trialTasks', () => {
  it.each(YEAR_ORDER)('årskurs %s ger tre uppgifter, samma för samma frö', (y) => {
    const tasks = trialTasks(y, 7)
    expect(tasks).toHaveLength(3)
    expect(trialTasks(y, 7).map((t) => t.prompt)).toEqual(tasks.map((t) => t.prompt))
  })
})

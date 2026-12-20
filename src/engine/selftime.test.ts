import { describe, expect, it } from 'vitest'
import type { ChildProfile } from '../domain/types'
import { emptyPetProgress } from '../domain/pet-home'
import { homeSecondsLeft, practiceTimeDone } from './pet-home'
import { selfExtraLeftMinutes, takeSelfExtra } from './selftime'

const day = '2026-12-21'
const kid = (over: Partial<ChildProfile> = {}): ChildProfile => ({
  id: 'a', name: 'a', birthYear: 2018, color: '#446633', schoolYear: '2', createdAt: `${day}T08:00:00.000Z`,
  skills: {}, answers: [], diagnosis: { done: true, passesDone: 2, passesTotal: 2, probes: [] },
  dailyLimitMinutes: 20, usageSeconds: {}, chatEnabled: false, streak: { days: 0, lastActiveDate: '' },
  petProgress: emptyPetProgress(), ...over,
})

describe('barnets egen extratid', () => {
  it('tio minuter åt gången upp till taket — sedan samma objekt', () => {
    let c = kid()
    expect(selfExtraLeftMinutes(c, day)).toBe(20)
    c = takeSelfExtra(c, day)
    expect(c.extraSeconds?.[day]).toBe(600)
    expect(selfExtraLeftMinutes(c, day)).toBe(10)
    c = takeSelfExtra(c, day)
    expect(c.extraSeconds?.[day]).toBe(1200)
    expect(takeSelfExtra(c, day)).toBe(c)
    // Nästa dag börjar om.
    expect(selfExtraLeftMinutes(c, '2026-12-22')).toBe(20)
  })
  it('föräldern kan stänga av eller ändra taket', () => {
    const off = kid({ selfExtraLimitMinutes: 0 })
    expect(takeSelfExtra(off, day)).toBe(off)
    expect(selfExtraLeftMinutes(kid({ selfExtraLimitMinutes: 30 }), day)).toBe(30)
  })
  it('förälderns PIN-tid räknas inte mot barnets tak', () => {
    const c = kid({ extraSeconds: { [day]: 1200 } })
    expect(selfExtraLeftMinutes(c, day)).toBe(20)
    expect(takeSelfExtra(c, day).extraSeconds?.[day]).toBe(1800)
  })
  it('extratiden ger ingen extra lägertid och stänger inte lägret', () => {
    const done = kid({ usageSeconds: { [day]: 20 * 60 } })
    const at = new Date(`${day}T15:00:00.000Z`)
    const before = homeSecondsLeft(done, at)
    const more = takeSelfExtra(done, day)
    expect(practiceTimeDone(more, at)).toBe(true)
    expect(homeSecondsLeft(more, at)).toBe(before)
  })
})

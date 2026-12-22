import { describe, expect, it } from 'vitest'
import type { ChildProfile, OpenSession } from '../domain/types'
import { closeSession, keepPlace, resumable } from './open-session'

const slot = { kind: 'nytt' as const, momentId: 'vaxling-0-100', partKey: 'nytt:vaxling-0-100' }
const place = (over: Partial<OpenSession> = {}): OpenSession =>
  ({ day: '2026-12-22', focused: false, slots: [slot, slot, slot, slot], index: 2, correct: 1, selfFixed: 0, nytt: [1, 2], ...over })
const child = { id: 'a' } as ChildProfile

describe('avbrutet pass', () => {
  it('fortsätter samma dag och samma sorts start', () => {
    const c = keepPlace(child, place())
    expect(resumable(c, '2026-12-22')?.index).toBe(2)
    expect(resumable(c, '2026-12-23')).toBeUndefined()
    expect(resumable(c, '2026-12-22', 'vaxling-0-100', true)).toBeUndefined()
  })
  it('sista uppgiften görs om, så att passet avslutas på riktigt', () => {
    expect(resumable(keepPlace(child, place({ index: 4 })), '2026-12-22')?.index).toBe(3)
  })
  it('börjar om om momentet inte finns i den här versionen', () => {
    const okand = { ...slot, momentId: 'moment-fran-framtiden' }
    expect(resumable(keepPlace(child, place({ slots: [slot, slot, okand] })), '2026-12-22')).toBeUndefined()
  })
  it('stängs när passet är klart, och rör inte ett barn utan öppet pass', () => {
    expect(closeSession(keepPlace(child, place())).openSession).toBeUndefined()
    expect(closeSession(child)).toBe(child)
  })
})

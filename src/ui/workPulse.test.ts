import { afterEach, describe, expect, it } from 'vitest'
import { grantEntry, grantWork, resetWork, working, WORK_ANSWER_S, WORK_ENTRY_S } from './workPulse'

afterEach(() => resetWork())

describe('arbetspulsen: tiden tickar bara när barnet arbetar', () => {
  const t0 = 1_800_000_000_000
  it('utan arbete räknas ingen tid — pekningar räcker inte', () => {
    expect(working(t0)).toBe(false)
  })
  it('ett besvarat svar ger tre minuters arbetstid, sedan stannar klockan', () => {
    grantWork(WORK_ANSWER_S, t0)
    expect(working(t0 + 179_000)).toBe(true)
    expect(working(t0 + 181_000)).toBe(false)
  })
  it('en kortare puls förkortar aldrig en längre', () => {
    grantWork(WORK_ANSWER_S, t0)
    grantWork(10, t0)
    expect(working(t0 + 100_000)).toBe(true)
  })
  it('lästiden vid inträde ges högst en gång per fem minuter', () => {
    grantEntry(t0)
    expect(working(t0 + (WORK_ENTRY_S - 1) * 1000)).toBe(true)
    grantEntry(t0 + 70_000) // ut och in på passet igen
    expect(working(t0 + 75_000)).toBe(false)
    grantEntry(t0 + 6 * 60_000)
    expect(working(t0 + 6 * 60_000 + 1000)).toBe(true)
  })
})

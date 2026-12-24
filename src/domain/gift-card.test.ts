import { describe, expect, it } from 'vitest'
import { OCCASIONS, giftMessage, suggestedOccasion } from './gift-card'

describe('presentkortet', () => {
  it('föreslår jul från mitten av november till annandagen', () => {
    expect(suggestedOccasion(new Date(2026, 10, 14))).toBe('present')
    expect(suggestedOccasion(new Date(2026, 10, 15))).toBe('jul')
    expect(suggestedOccasion(new Date(2026, 11, 26))).toBe('jul')
    expect(suggestedOccasion(new Date(2026, 11, 27))).toBe('present')
  })
  it('meddelandet har stegen och säger att det krävs iPad, utan adress', () => {
    for (const [o] of OCCASIONS) {
      expect(giftMessage(o)).toMatch(/hemskärmen/)
      expect(giftMessage(o)).toMatch(/iPad/)
      expect(giftMessage(o)).not.toMatch(/http/)
    }
  })
  it('namnen kommer med bara när föräldern skrivit dem', () => {
    expect(giftMessage('jul', 'Kim', 'farmor')).toMatch(/God jul, Kim! .* från farmor:/)
    expect(giftMessage('jul')).toMatch(/God jul! Här är ett matteäventyr: /)
  })
})

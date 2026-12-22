import { describe, expect, it } from 'vitest'
import { canHelpOthers,
  CHALLENGE_TTL_MS, LOCK_MS, MAX_WRONG, currentResetState, hashRecoveryAnswer, isLocked, newResetChallenge,
  normalizeAnswer, registerWrong, resetResponseFor, type ResetState,
} from './pinReset'

/* Glömd föräldra-PIN: svarskoden måste räknas fram IDENTISKT av appen och
   av scripts/pin-reset.mjs, annars blir föräldern utelåst på riktigt. */

// Utdata från `node scripts/pin-reset.mjs 483920`.
const KNOWN_RESPONSE = '159530'

describe('glömd PIN: engångskod och svarskod', () => {
  it('känd vektor — samma som scripts/pin-reset.mjs ger för 483920', async () => {
    // Ändras formeln här MÅSTE skriptet ändras likadant (och tvärtom).
    expect(await resetResponseFor('483920')).toBe(KNOWN_RESPONSE)
  })

  it('svarskoden är alltid sex siffror och skiljer sig mellan engångskoder', async () => {
    const seen = new Set<string>()
    for (const c of ['000000', '000001', '123456', '999999', '483920']) {
      const r = await resetResponseFor(c)
      expect(r, c).toMatch(/^\d{6}$/)
      seen.add(r)
    }
    expect(seen.size).toBe(5)
  })

  it('engångskoden är sex siffror', () => {
    for (let i = 0; i < 50; i++) expect(newResetChallenge()).toMatch(/^\d{6}$/)
  })
})

describe('glömd PIN: kontrollfrågans svar', () => {
  it('jämförs förlåtande — skiftläge och mellanslag spelar ingen roll', async () => {
    expect(normalizeAnswer('  Blå   Bilen ')).toBe('blå bilen')
    expect(await hashRecoveryAnswer('  Blå   Bilen ')).toBe(await hashRecoveryAnswer('blå bilen'))
    expect(await hashRecoveryAnswer('blå bilen')).not.toBe(await hashRecoveryAnswer('röd bilen'))
  })
})

describe('glömd PIN: gissningar stryps', () => {
  const start: ResetState = { challenge: '111111', createdAt: 1_000, wrong: 0 }

  it('femte felet låser i tio minuter och byter engångskod', () => {
    let s = start
    for (let i = 1; i < MAX_WRONG; i++) {
      s = registerWrong(s, 2_000, () => '222222')
      expect(isLocked(s, 2_000), `fel ${i}`).toBe(false)
      expect(s.challenge).toBe('111111') // koden står kvar tills låset slår till
    }
    s = registerWrong(s, 2_000, () => '222222')
    expect(isLocked(s, 2_000)).toBe(true)
    expect(s.challenge).toBe('222222') // ett redan uträknat svar är nu värdelöst
    expect(isLocked(s, 2_000 + LOCK_MS - 1)).toBe(true)
    expect(isLocked(s, 2_000 + LOCK_MS)).toBe(false)
  })

  it('engångskoden lever ett dygn — föräldern hinner hämta svarskoden', () => {
    expect(currentResetState(start, 1_000 + CHALLENGE_TTL_MS - 1, () => '333333').challenge).toBe('111111')
    expect(currentResetState(start, 1_000 + CHALLENGE_TTL_MS, () => '333333').challenge).toBe('333333')
    expect(currentResetState(null, 5_000, () => '444444')).toEqual({ challenge: '444444', createdAt: 5_000, wrong: 0, lockedUntil: undefined })
  })

  it('ett pågående lås överlever att engångskoden förnyas', () => {
    const locked: ResetState = { challenge: '111111', createdAt: 0, wrong: 0, lockedUntil: CHALLENGE_TTL_MS + LOCK_MS }
    const renewed = currentResetState(locked, CHALLENGE_TTL_MS + 1, () => '555555')
    expect(renewed.challenge).toBe('555555')
    expect(isLocked(renewed, CHALLENGE_TTL_MS + 1)).toBe(true)
  })
})

describe('hjälpa en inbjuden familj med svarskoden', () => {
  const now = Date.parse('2026-12-22T12:00:00Z')
  it('går först när ett barn funnits på enheten i en vecka', () => {
    expect(canHelpOthers([], now)).toBe(false)
    expect(canHelpOthers(['2026-12-22T11:00:00Z'], now)).toBe(false)
    expect(canHelpOthers(['2026-12-22T11:00:00Z', '2026-12-15T12:00:00Z'], now)).toBe(true)
    expect(canHelpOthers(['trasigt datum'], now)).toBe(false)
  })
})

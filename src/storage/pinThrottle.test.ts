import { describe, expect, it } from 'vitest'
import { PIN_LOCK_MS, PIN_MAX_WRONG, pinLockedMs, pinRegisterWrong, type PinThrottle } from './pinThrottle'

describe('spärr mot PIN-gissningar', () => {
  it('fem fel i rad låser, och låset släpper av sig självt', () => {
    let s: PinThrottle = { wrong: 0 }
    for (let i = 0; i < PIN_MAX_WRONG - 1; i++) {
      s = pinRegisterWrong(s, 1000)
      expect(pinLockedMs(s, 1000)).toBe(0)
    }
    s = pinRegisterWrong(s, 1000)
    expect(pinLockedMs(s, 1000)).toBe(PIN_LOCK_MS)
    expect(pinLockedMs(s, 1000 + PIN_LOCK_MS)).toBe(0)
    // Efter vilan börjar räkningen om från noll.
    expect(s.wrong).toBe(0)
  })
})

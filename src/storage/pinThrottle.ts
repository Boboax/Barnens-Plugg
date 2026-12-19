/* ============================================================
   Spärr mot gissningar på föräldra-PIN-koden (dec 2026).

   Återställningen (pinReset.ts) hade redan en spärr, men den vanliga
   PIN-rutan och extratiden på "tiden är slut" tog emot hur många försök
   som helst — en tioåring kunde prova födelseår och 1234 i lugn och ro.

   UR BRUK (dec 2026): föräldern ville inte ha någon väntetid på PIN-rutan,
   så store.tsx anropar inte längre spärren. Modulen står kvar om beslutet
   ändras.

   Fem fel i rad → rutan vilar i fem minuter. Rätt kod nollställer.
   Läget bor i localStorage på enheten: det ska varken exporteras eller
   synkas, och det ska överleva att appen laddas om (annars räcker det att
   stänga och öppna appen för att få fem nya försök).
   ============================================================ */

export interface PinThrottle {
  wrong: number
  lockedUntil?: number
}

export const PIN_MAX_WRONG = 5
export const PIN_LOCK_MS = 5 * 60_000

export const pinLockedMs = (s: PinThrottle, now: number): number =>
  s.lockedUntil !== undefined && now < s.lockedUntil ? s.lockedUntil - now : 0

export function pinRegisterWrong(s: PinThrottle, now: number): PinThrottle {
  const wrong = s.wrong + 1
  return wrong < PIN_MAX_WRONG ? { wrong } : { wrong: 0, lockedUntil: now + PIN_LOCK_MS }
}

const KEY = 'barnens-plugg-pin-forsok'

export function loadPinThrottle(): PinThrottle {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PinThrottle | null
    if (raw && typeof raw.wrong === 'number') return raw
  } catch { /* ingen lagring — spärren gäller då bara tills appen laddas om */ }
  return { wrong: 0 }
}

export function savePinThrottle(s: PinThrottle): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* se ovan */ }
}

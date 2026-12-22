/* ============================================================
   Glömd föräldra-PIN — återställning utan väntetid.

   Två vägar (beslutat med föräldern, dec 2026):
   1. KONTROLLFRÅGA som föräldern själv valt (svaret lagras hashat).
   2. ENGÅNGSKOD + SVARSKOD: appen visar en slumpad engångskod; den som
      förvaltar appen räknar fram svarskoden (scripts/pin-reset.mjs) och
      skickar tillbaka den. Barnen har ingen väg till svarskoden.

   Ärlig avgränsning: svarskodens formel ligger i öppen källkod — utan
   server finns ingen plats att gömma en hemlighet på. Skyddet är alltså
   dimensionerat mot BARN (som inte läser GitHub), inte mot en vuxen som
   kan kod. Därför lämnar varje återställning ett synligt spår i
   föräldraläget (pinResetAt), och fel försök stryps (se nedan).
   ============================================================ */

const sha256Hex = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Svaret jämförs förlåtande: skiftläge och extra mellanslag ska inte låsa
    ute en förälder som minns svaret men inte exakt hur det skrevs. */
export const normalizeAnswer = (answer: string): string =>
  answer.trim().toLowerCase().replace(/\s+/g, ' ')

export const hashRecoveryAnswer = (answer: string): Promise<string> =>
  sha256Hex(`barnens-plugg:pin-svar:${normalizeAnswer(answer)}`)

/** Slumpad sexsiffrig engångskod (UI-slump — inte uppgiftsinnehåll). */
export function newResetChallenge(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return String(n).padStart(6, '0')
}

/** Svarskoden för en engångskod. SAMMA formel som scripts/pin-reset.mjs —
    testet vaktar en känd vektor så de två aldrig glider isär. */
export async function resetResponseFor(challenge: string): Promise<string> {
  const hex = await sha256Hex(`barnens-plugg:pin-reset:${challenge}`)
  return String(parseInt(hex.slice(0, 12), 16) % 1_000_000).padStart(6, '0')
}

/** Får den här enheten räkna fram svarskoder åt andra familjer (fliken Bjud
    in, bakom PIN)? Först när ett barn funnits här i en vecka: annars kunde ett
    barn öppna appen på nytt i webbläsaren, välja en egen PIN och räkna fram
    svarskoden till familjens platta. */
export const HELPER_MIN_AGE_MS = 7 * 24 * 60 * 60_000
export const canHelpOthers = (childCreatedAt: readonly string[], now: number): boolean =>
  childCreatedAt.some((at) => now - Date.parse(at) >= HELPER_MIN_AGE_MS)

/* ---------- Strypning av gissningar ----------
   Sex siffror = en på miljonen per gissning, och en kontrollfråga kan
   barnen råka kunna svaret på. Efter fem fel låses återställningen i tio
   minuter och engångskoden byts — så blir det meningslöst att stå och
   gissa, men en förälder som slinter på tangenterna straffas knappt. */

export const MAX_WRONG = 5
export const LOCK_MS = 10 * 60_000
/** Engångskoden lever ett dygn: föräldern ska hinna byta app, be om
    svarskoden och komma tillbaka (iOS kan ladda om appen däremellan). */
export const CHALLENGE_TTL_MS = 24 * 60 * 60_000

export interface ResetState {
  challenge: string
  createdAt: number
  wrong: number
  lockedUntil?: number
}

/** Giltigt läge just nu: behåll koden om den lever, annars en ny. */
export function currentResetState(state: ResetState | null, now: number, fresh: () => string = newResetChallenge): ResetState {
  if (state && now - state.createdAt < CHALLENGE_TTL_MS) return state
  return { challenge: fresh(), createdAt: now, wrong: 0, lockedUntil: state?.lockedUntil }
}

export const isLocked = (state: ResetState, now: number): boolean =>
  state.lockedUntil !== undefined && now < state.lockedUntil

/** Ett fel försök. Vid femte felet: lås + ny engångskod (gamla svar dör). */
export function registerWrong(state: ResetState, now: number, fresh: () => string = newResetChallenge): ResetState {
  const wrong = state.wrong + 1
  if (wrong < MAX_WRONG) return { ...state, wrong }
  return { challenge: fresh(), createdAt: now, wrong: 0, lockedUntil: now + LOCK_MS }
}

/* ---------- Beständighet (bara den här enheten) ----------
   localStorage, inte hushållet: läget ska varken exporteras eller synkas,
   och det måste överleva att iOS laddar om appen medan föräldern hämtar
   svarskoden. */

const KEY = 'barnens-plugg-pin-reset'

export function loadResetState(): ResetState | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as ResetState) : null
  } catch {
    return null
  }
}

export function saveResetState(state: ResetState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Ingen lagring → läget lever bara i minnet; återställningen fungerar ändå.
  }
}

export function clearResetState(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Inget att rensa.
  }
}

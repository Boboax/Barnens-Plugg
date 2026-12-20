/** Lägrets kalenderdag i enhetens LOKALA tid (ÅÅÅÅ-MM-DD) — årstider och
    högtider ska skifta vid svensk midnatt, inte vid UTC. I testläget går
    dagen att ställa om, så att advent, lucia och nyår kan provas. */
export const CAMP_DAY_KEY = 'testlage-lagerdag'

export function campDay(): string {
  if (__TESTLAGE__) {
    try {
      const chosen = sessionStorage.getItem(CAMP_DAY_KEY)
      if (chosen && /^\d{4}-\d{2}-\d{2}$/.test(chosen)) return chosen
    } catch { /* ingen lagring — dagens datum gäller */ }
  }
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Testläget: visa alla fjorton gåvor i vindskyddet, oavsett barnets val
    — för att granska skyddet fullt. Sparas aldrig på barnet. */
export const CAMP_ALL_GIFTS_KEY = 'testlage-alla-gavor'
export function testAllGifts(): boolean {
  if (!__TESTLAGE__) return false
  try { return sessionStorage.getItem(CAMP_ALL_GIFTS_KEY) === '1' } catch { return false }
}

/** AbortSignal.timeout finns först i iPadOS 16. Utan reserven kunde en äldre
    iPad varken hämta den inlästa rösten eller skicka en synpunkt. */
export function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms)
  const stop = new AbortController()
  setTimeout(() => stop.abort(), ms)
  return stop.signal
}

import type { ChildProfile, UseCounts, UseEvent } from '../domain/types'

/* ============================================================
   Räknare för HUR appen används (förälderns beslut, dec 2026).

   Svaren säger var matten hakar, men inte om barnet hoppar över filmerna,
   avbryter passen eller klarar bossens tur. Därför räknas några händelser
   per dag. De bor på enheten som allt annat (princip 6), följer bara med i
   analysunderlaget föräldern själv sparar, och styr INGENTING: varken nivå,
   belöning eller tid får någonsin läsa dem. Barnet ser dem aldrig.
   ============================================================ */

/** Räcker för två analysunderlag (14 dagar) i rad. */
export const USE_COUNT_DAYS = 35

export function countUse(child: ChildProfile, event: UseEvent, day: string): ChildProfile {
  const today = child.useCounts?.[day]
  return { ...child, useCounts: { ...child.useCounts, [day]: { ...today, [event]: (today?.[event] ?? 0) + 1 } } }
}

/** Gamla dagar gallras vid inläsning. */
export function pruneUseCounts(counts: UseCounts | undefined, now: string): UseCounts | undefined {
  if (!counts || typeof counts !== 'object') return undefined
  const first = new Date(Date.parse(now) - USE_COUNT_DAYS * 86_400_000).toISOString().slice(0, 10)
  return Object.fromEntries(Object.entries(counts).filter(([day, c]) => day >= first && c && typeof c === 'object'))
}

/** Synken: största talet per dag och händelse, som mattetiden. Samma objekt
    tillbaka när b inte tillför något, annars synkar plattorna i evighet. */
export function mergeUseCounts(a: UseCounts | undefined, b: UseCounts | undefined): UseCounts | undefined {
  if (!b) return a
  if (!a) return b
  let out = a
  for (const [day, counts] of Object.entries(b)) {
    for (const [event, n] of Object.entries(counts) as [UseEvent, number][]) {
      if ((out[day]?.[event] ?? 0) < n) out = { ...out, [day]: { ...out[day], [event]: n } }
    }
  }
  return out
}

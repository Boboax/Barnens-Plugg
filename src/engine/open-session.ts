import type { ChildProfile, OpenSession } from '../domain/types'
import { hasGenerator } from '../generators'
import { findMoment } from '../domain/curriculum'

/* ============================================================
   Ett avbrutet pass fortsätter där det var (dec 2026).

   Middagen ropas efter fem uppgifter, någon annan tar plattan, och förr
   började passet om från noll. Dagens mynt kräver ett AVSLUTAT pass, så
   barnet som blev avbrutet fick göra jobbet två gånger.

   Platsen gäller samma dag och samma sorts start. Bara platsen och antalet
   rätt sparas; själva uppgifterna dras nya, så inget går att "ta om".
   ============================================================ */

/** Platsen att fortsätta på, eller undefined om ett nytt pass ska börja. */
export function resumable(child: ChildProfile, day: string, momentId?: string, focused = false): OpenSession | undefined {
  const s = child.openSession
  if (!s || s.day !== day || s.momentId !== momentId || s.focused !== focused) return undefined
  if (s.index < 1 || s.index >= s.slots.length) return undefined
  // En annan platta kan ha en nyare version med moment som inte finns här.
  if (!s.slots.every((x) => hasGenerator(findMoment(x.momentId)?.generatorId))) return undefined
  return s
}

/** Spara platsen. Sista uppgiften görs om vid återkomst, så att passet alltid
    avslutas på riktigt (och slutkortet visas). */
export const keepPlace = (child: ChildProfile, s: OpenSession): ChildProfile =>
  ({ ...child, openSession: { ...s, index: Math.min(s.index, s.slots.length - 1) } })

export const closeSession = (child: ChildProfile): ChildProfile => {
  if (!child.openSession) return child
  const { openSession: _, ...rest } = child
  return rest
}

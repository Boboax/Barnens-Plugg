import type { ChildProfile } from '../domain/types'

/* ============================================================
   "Jag vill räkna lite till" — barnets egen extratid (dec 2026).

   Förr krävde varje extra minut föräldra-PIN. Ett barn som VILL räkna mer
   ska inte behöva leta upp en vuxen — men tidsgränsen finns för att hjärnan
   lär sig bättre med vila emellan, så det är inte obegränsat:

   • Barnet tar tio minuter åt gången, upp till ett tak per dag som
     föräldern sätter per barn (0 = avstängt; standard 20 minuter).
   • Extratiden ger INGA mynt och ingen extra lägertid: dagsmynten ges bara
     för dagens första pass, och lägret räknar mot den vanliga dagstiden
     (practiceTimeDone). Det går alltså inte att räkna sig till belöningar.
   • Den bokförs för sig (selfExtraSeconds) så att föräldern ser i
     "Dag för dag" hur ofta den används.
   • Allt styrs av appkod — chatten når det aldrig (princip 5).
   ============================================================ */

/** Så mycket barnet får åt gången. */
export const SELF_EXTRA_STEP_MINUTES = 10
/** Standardtak per dag när föräldern inte valt något. */
export const SELF_EXTRA_DEFAULT_MINUTES = 20
/** Valen i föräldraläget (minuter per dag). */
export const SELF_EXTRA_CHOICES = [0, 10, 20, 30] as const

export const selfExtraLimitMinutes = (child: ChildProfile): number =>
  child.selfExtraLimitMinutes ?? SELF_EXTRA_DEFAULT_MINUTES

/** Minuter av dagens egna extratid som barnet redan tagit. */
export const selfExtraUsedMinutes = (child: ChildProfile, day: string): number =>
  Math.round((child.selfExtraSeconds?.[day] ?? 0) / 60)

/** Minuter kvar att ta i dag (0 = taket nått eller avstängt). */
export const selfExtraLeftMinutes = (child: ChildProfile, day: string): number =>
  Math.max(0, selfExtraLimitMinutes(child) - selfExtraUsedMinutes(child, day))

/** Barnet tar en omgång extratid. Samma objekt om taket är nått. */
export function takeSelfExtra(child: ChildProfile, day: string): ChildProfile {
  const minutes = Math.min(SELF_EXTRA_STEP_MINUTES, selfExtraLeftMinutes(child, day))
  if (minutes <= 0) return child
  return {
    ...child,
    extraSeconds: { ...child.extraSeconds, [day]: (child.extraSeconds?.[day] ?? 0) + minutes * 60 },
    selfExtraSeconds: { ...child.selfExtraSeconds, [day]: (child.selfExtraSeconds?.[day] ?? 0) + minutes * 60 },
  }
}

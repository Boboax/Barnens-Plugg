import type { ChildProfile } from '../domain/types'
import { GUESS_MS } from './daily'

/* ============================================================
   Dagens uppgifter — lägrets arbetskrav (dec 2026).

   Kvällslägret öppnade förr när dagens MINUTER var förbrukade. Det lönade
   den som fick tiden att gå. Förälderns beslut: lägret kräver också att
   barnet faktiskt gjort ett rimligt antal uppgifter.

   Regeln är byggd för att inte bli en fart- eller poängbelöning (princip 3):
   - Rätt eller fel spelar ingen roll — ett ärligt försök räknas.
   - Bara snabba gissningar (fel svar på under GUESS_MS) räknas bort.
   - Målet är lågt: 0,4 uppgifter per minut av dagens tid. Ett barn som
     arbetar i lugn takt, även med långa uppställningar, når det med marginal.
   Rena funktioner; samma datumnyckel som usageSeconds.
   ============================================================ */

const TASKS_PER_MINUTE = 0.4
const MIN_GOAL = 5

/** Så många ärliga försök behövs i dag för att lägret ska öppna. */
export function dayWorkGoal(child: ChildProfile): number {
  return Math.max(MIN_GOAL, Math.round(child.dailyLimitMinutes * TASKS_PER_MINUTE))
}

/** Dagens ärliga försök: alla svar utom snabba gissningar. Blixtpassen är
    gjorda för att gå fort och räknas därför alltid; diagnosen likaså. */
export function dayWorkCount(child: ChildProfile, at: Date): number {
  const day = at.toISOString().slice(0, 10)
  let n = 0
  for (const a of child.answers) {
    if (a.at.slice(0, 10) !== day) continue
    const fast = a.context === 'blixt' || a.context === 'diagnos'
    if (fast || a.correct || a.elapsedMs >= GUESS_MS) n++
  }
  return n
}

export function dayWorkDone(child: ChildProfile, at: Date): boolean {
  return dayWorkCount(child, at) >= dayWorkGoal(child)
}

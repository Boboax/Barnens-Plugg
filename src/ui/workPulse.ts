/* ============================================================
   Arbetspulsen — "tiden tickar bara när barnet arbetar" (dec 2026).

   Förälderns iakttagelse: barnen kunde sitta av dagens tid. En pekning var
   90:e sekund (kladd, Lyssna, öppna en ledtråd) höll klockan igång utan att
   en enda uppgift besvarades — och lägret öppnar när tiden är gjord.

   Därför krävs nu ARBETE utöver pekning för att mattetiden ska räknas:
   ett besvarat svar (eller en rättad uppställning) ger tre minuters
   arbetstid, en filmscen en kortare stund. Tre minuter är medvetet
   generöst: att fundera länge på en uppgift ska aldrig straffas, och ingen
   klocka visas för barnet (princip 2 — ingen tidspress).

   Modulnivå-state i UI-lagret: pulsen är flyktig, sparas aldrig och har
   ingen plats i motorn. App.tsx läser den i sin tidsbokföring.
   ============================================================ */

/** Så länge räcker ett besvarat svar som "arbete pågår". */
export const WORK_ANSWER_S = 180
/** En filmscen eller ett exempel: kortare, så filmen inte kan stå och ticka. */
export const WORK_WATCH_S = 60
/** Vid inträdet på en träningsskärm: tid att läsa första uppgiften. */
export const WORK_ENTRY_S = 60

let until = 0

/** Arbete pågår i minst `seconds` till (förlänger aldrig bakåt). */
export function grantWork(seconds: number, now = Date.now()): void {
  until = Math.max(until, now + seconds * 1000)
}

export const working = (now = Date.now()): boolean => now < until

/** Lästid vid inträdet på en träningsskärm — högst en gång per fem minuter,
    så att gå ut och in på passet inte blir ett sätt att få klockan att gå. */
let lastEntry = 0
export function grantEntry(now = Date.now()): void {
  if (now - lastEntry < 5 * 60_000) return
  lastEntry = now
  grantWork(WORK_ENTRY_S, now)
}

/** För tester. */
export function resetWork(): void {
  until = 0
  lastEntry = 0
}

import type { ColumnarSpec, SchoolYear } from '../domain/types'
import { createRng, type Rng } from '../generators/rng'
import { columnarLayout, type ColumnarLayout } from './columnar'

/* ============================================================
   "Trollet räknade fel" (prov i testläget, dec 2026).

   Barnet är den som kan: trollet visar sin uträkning, och barnet avgör om
   den stämmer, hittar steget som blev fel och rättar det. Att förklara
   någon annans fel kräver att man förstår metoden, inte bara svaret.

   Trollets fel är de vanliga missuppfattningarna (glömd minnessiffra,
   minsta siffran från den största), räknade fram av kod precis som ett
   barn skulle göra dem. Var femte uträkning ungefär är RÄTT: annars går
   det att trycka "du lurar mig" utan att räkna.
   ============================================================ */

export type TrollSlip = 'minnessiffra' | 'storst-minst' | 'raknefel'

export type TrollClaim =
  /** Trollet har räknat saker på bordet och säger ett antal. */
  | { kind: 'antal'; count: number; claimed: number }
  /** Trollet säger svaret på en liten räkning: "7 + 5 = 11". */
  | { kind: 'rakning'; a: number; b: number; op: '+' | '−'; value: number; claimed: number }
  /** Trollet visar en hel uppställning; `digits` är trollets siffror. */
  | { kind: 'uppstallning'; layout: ColumnarLayout; digits: number[]; slip?: TrollSlip }

export const claimIsTrue = (c: TrollClaim): boolean =>
  c.kind === 'uppstallning' ? wrongColumns(c).length === 0 : c.claimed === (c.kind === 'antal' ? c.count : c.value)

/** Kolumnerna där trollets siffra inte stämmer, i den ordning man räknar. */
export const wrongColumns = (c: Extract<TrollClaim, { kind: 'uppstallning' }>): number[] =>
  c.layout.order.filter((i) => c.digits[i] !== c.layout.columns[i].result)

/** Räkna som trollet: rätt metod i varje kolumn, men med en miss inbyggd. */
export function trollDigits(layout: ColumnarLayout, slip: TrollSlip, at: number): number[] {
  const { columns, order, spec } = layout
  const digits = columns.map((c) => c.result)
  let carry = 0
  for (const i of order) {
    const top = columns[i].top ?? 0
    const bottom = columns[i].bottom ?? 0
    if (spec.op === 'add') {
      const sum = top + bottom + carry
      digits[i] = sum % 10
      carry = Math.floor(sum / 10)
      if (slip === 'minnessiffra' && i === at) carry = 0
    } else {
      const have = top - carry
      if (slip === 'storst-minst' && i === at) {
        digits[i] = Math.abs(have - bottom)
        carry = 0
      } else {
        carry = have < bottom ? 1 : 0
        digits[i] = have + 10 * carry - bottom
      }
    }
    if (slip === 'raknefel' && i === at) digits[i] = digits[i] === 9 ? 8 : digits[i] + 1
  }
  return digits
}

function columnarClaim(rng: Rng, big: boolean, honest: boolean): TrollClaim {
  for (;;) {
    const op = rng.pick(['add', 'sub'] as const)
    const x = big ? rng.int(125, 899) : rng.int(14, 69)
    const y = big ? rng.int(115, 899) : rng.int(13, 69)
    const spec: ColumnarSpec = { op, a: op === 'sub' ? Math.max(x, y) : x, b: op === 'sub' ? Math.min(x, y) : y }
    if ((op === 'add' && x + y >= (big ? 1000 : 100)) || (op === 'sub' && spec.a - spec.b < 12)) continue
    const layout = columnarLayout(spec)
    // Bara uträkningar där något går över en tia: det är där man gör fel.
    const crossing = layout.order.filter((i) => layout.columns[i].carryIn > 0).map((i) => i + 1)
    if (crossing.length === 0) continue
    if (honest) return { kind: 'uppstallning', layout, digits: layout.columns.map((c) => c.result) }
    const slip = rng.chance(0.75) ? (op === 'add' ? 'minnessiffra' as const : 'storst-minst' as const) : 'raknefel' as const
    const claim = { kind: 'uppstallning' as const, layout, slip, digits: trollDigits(layout, slip, rng.pick(crossing)) }
    const wrong = wrongColumns(claim).length
    // Ett negativt eller rörigt trollsvar är inte pedagogiskt: högst två fel.
    if (wrong >= 1 && wrong <= 2 && claim.digits.every((d) => d >= 0 && d <= 9)) return claim
  }
}

/** En omgång: fem påståenden, ett eller två av dem sanna, efter årskurs. */
export function trollRound(year: SchoolYear, seed: number, rounds = 5): TrollClaim[] {
  const rng = createRng(seed)
  // Första påståendet är alltid fel (så leken förstås), sedan minst ett sant.
  const honest = new Set([rng.int(1, rounds - 1)])
  if (rng.chance(0.4)) honest.add(rng.int(1, rounds - 1))
  return Array.from({ length: rounds }, (_, n): TrollClaim => {
    const near = (v: number): number => (v <= 1 || rng.chance(0.5) ? v + 1 : v - 1)
    if (year === 'F') {
      const count = rng.int(4 + Math.min(n, 2), 9)
      return { kind: 'antal', count, claimed: honest.has(n) ? count : near(count) }
    }
    if (year === '1') {
      const op = rng.pick(['+', '−'] as const)
      const [p, q] = [rng.int(4, 9), rng.int(3, 9)]
      const [a, b] = op === '+' ? [p, q] : [p + q, q]
      const value = op === '+' ? a + b : a - b
      return { kind: 'rakning', a, b, op, value, claimed: honest.has(n) ? value : near(value) }
    }
    return columnarClaim(rng, year !== '2', honest.has(n))
  })
}

/** Vad kolumnen handlar om, som ledtråd: hur man räknar den, aldrig svaret. */
export function columnHint(layout: ColumnarLayout, i: number): string {
  const c = layout.columns[i]
  const [top, bottom] = [c.top ?? 0, c.bottom ?? 0]
  if (layout.spec.op === 'add') {
    return c.carryIn > 0
      ? `Räkna ${c.place}: ${top} + ${bottom}, och så minnessiffran ${c.carryIn}.`
      : `Räkna ${c.place}: ${top} + ${bottom}. Vilken siffra ska stå under strecket?`
  }
  const have = top - c.carryIn
  const lent = c.carryIn > 0 ? `En är redan växlad bort, så det är ${have} kvar. ` : ''
  return have < bottom
    ? `${lent}${have} räcker inte till ${bottom}. Växla: ${have + 10} − ${bottom}.`
    : `${lent}Räkna ${have} − ${bottom}.`
}

/** Trollets erkännande när allt är rättat: felet sagt högt, med humor. */
export function trollConfession(c: TrollClaim): string {
  if (c.kind !== 'uppstallning') return 'Attans! Jag tappade räkningen. Igen.'
  if (c.slip === 'minnessiffra') return 'Minnessiffran! Den glömmer jag jämt. Den heter ju MINNES-siffran …'
  if (c.slip === 'storst-minst') return 'Jag tog den lilla från den stora. Man måste visst växla först!'
  return 'Attans! En siffra blev fel. Mina fingrar är av sten.'
}

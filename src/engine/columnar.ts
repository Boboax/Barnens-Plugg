import type { ColumnarSpec, MisconceptionTag } from '../domain/types'

/* ============================================================
   Uppställningen — stegberäkningen (dec 2026).

   Förälderns önskan: barnen ska göra ordentliga uträkningar, inte gissa.
   Här räknas varje steg i en uppställning fram av ren kod: vilken siffra
   som hör hemma i varje ruta, vilken minnessiffra/växling steget ger, och
   — när barnet svarat fel — VILKET steg som gick snett och varför.

   Ett "steg" är en kolumn (en talsort). Addition, subtraktion och
   multiplikation arbetar från höger (entalen först); kort division från
   vänster. Felet pekas ut vid FÖRSTA felaktiga steget i arbetsordningen,
   eftersom ett tidigt fel ofta förklarar de senare.

   Rena funktioner utan beroenden utanför domain — testas utan webbläsare.
   ============================================================ */

export interface ColumnarColumn {
  /** Övre talets siffra (täljaren vid division). null = tom plats. */
  top: number | null
  /** Undre talets siffra (add/sub: andra talet; mul: faktorn längst till höger). */
  bottom: number | null
  /** Siffran som ska stå i svarsraden. */
  result: number
  /** Inledande nolla: rutan får lämnas tom. */
  optional: boolean
  /** Facit för minnesrutan ovanför kolumnen ('' = inget att skriva):
      add/mul minnessiffran, sub det växlade värdet, div resten från förra steget. */
  note: string
  /** Det som kommer IN i steget från förra: add/mul minnessiffran, sub 1 om
      förra steget växlade härifrån, div resten. 0 = inget. */
  carryIn: number
  /** Talsorten i bestämd form plural, för ledtrådar: "tiotalen". */
  place: string
}

export interface ColumnarLayout {
  spec: ColumnarSpec
  /** Kolumnerna från vänster till höger, som de ritas. */
  columns: ColumnarColumn[]
  /** Kolumnindex i den ordning barnet räknar. */
  order: number[]
  /** Decimalkommat ritas EFTER den här kolumnen (saknas för heltal). */
  commaAfter?: number
  /** Kort division med rest: restens värde (rutan visas bara om frågan gäller resten). */
  rest?: number
}

const PLACES = ['entalen', 'tiotalen', 'hundratalen', 'tusentalen', 'tiotusentalen']
const FRACTIONS = ['tiondelarna', 'hundradelarna']

const digitsOf = (n: number): number[] => String(n).split('').map(Number)

/** Högerställ siffrorna i `cols` kolumner; null = tom plats. Med `minLen`
    fylls talet ut med nollor (decimaltal: 0,5 skrivs med sin entalsnolla). */
function rightAlign(n: number, cols: number, minLen = 1): (number | null)[] {
  const d = digitsOf(n)
  while (d.length < minLen) d.unshift(0)
  return [...Array<null>(cols - d.length).fill(null), ...d]
}

/** Bygg uppställningen: rätt siffra och minnesanteckning för varje kolumn. */
export function columnarLayout(spec: ColumnarSpec): ColumnarLayout {
  const { op, a, b } = spec
  const decimals = spec.decimals ?? 0
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) throw new Error('Uppställning kräver icke-negativa heltal')
  if (op === 'sub' && b > a) throw new Error('Uppställning: subtraktion kräver a ≥ b')
  if ((op === 'mul' || op === 'div') && (b < 1 || b > 9)) throw new Error('Uppställning: ensiffrig faktor/nämnare krävs')

  const value = op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.floor(a / b)
  // Decimaltal skrivs alltid med en entalssiffra: 0,25 — aldrig ,25.
  const minLen = decimals + 1
  const cols = op === 'div'
    ? digitsOf(a).length
    : Math.max(digitsOf(a).length, digitsOf(value).length, op === 'mul' ? 1 : digitsOf(b).length, minLen)
  const top = rightAlign(a, cols, op === 'div' ? 1 : minLen)
  const bottom = op === 'mul'
    ? [...Array<null>(cols - 1).fill(null), b]
    : op === 'div' ? Array<null>(cols).fill(null) : rightAlign(b, cols, minLen)
  const place = (i: number): string => {
    const power = cols - 1 - i - decimals
    return power >= 0 ? PLACES[power] ?? 'siffrorna längst till vänster' : FRACTIONS[-power - 1]
  }

  const result = Array<number>(cols).fill(0)
  const note = Array<string>(cols).fill('')
  const carryIn = Array<number>(cols).fill(0)

  if (op === 'add' || op === 'mul') {
    let carry = 0
    for (let i = cols - 1; i >= 0; i--) {
      carryIn[i] = carry
      if (carry > 0) note[i] = String(carry)
      const sum = op === 'add' ? (top[i] ?? 0) + (bottom[i] ?? 0) + carry : (top[i] ?? 0) * b + carry
      result[i] = sum % 10
      carry = Math.floor(sum / 10)
    }
  } else if (op === 'sub') {
    let borrow = 0
    for (let i = cols - 1; i >= 0; i--) {
      const t = top[i] ?? 0
      carryIn[i] = borrow
      let have = t - borrow
      const needs = have < (bottom[i] ?? 0)
      if (needs) have += 10
      // Minnesrutan visar vad som faktiskt finns i kolumnen efter växlingen.
      if (have !== t) note[i] = String(have)
      result[i] = have - (bottom[i] ?? 0)
      borrow = needs ? 1 : 0
    }
  } else {
    let rest = 0
    for (let i = 0; i < cols; i++) {
      carryIn[i] = rest
      if (rest > 0) note[i] = String(rest)
      const cur = rest * 10 + (top[i] ?? 0)
      result[i] = Math.floor(cur / b)
      rest = cur % b
    }
  }

  // Inledande nollor får lämnas tomma — men aldrig entalsnollan i ett
  // decimaltal och aldrig sista siffran (svaret 0 skrivs som 0).
  const firstRequired = Math.min(result.findIndex((d) => d !== 0) === -1 ? cols - 1 : result.findIndex((d) => d !== 0), cols - 1 - decimals)
  const columns: ColumnarColumn[] = result.map((r, i) => ({
    top: top[i], bottom: bottom[i], result: r, optional: i < firstRequired, note: note[i], carryIn: carryIn[i], place: place(i),
  }))
  const order = columns.map((_, i) => i)
  if (op !== 'div') order.reverse()
  return {
    spec, columns, order,
    ...(decimals > 0 ? { commaAfter: cols - 1 - decimals } : {}),
    ...(op === 'div' ? { rest: a % b } : {}),
  }
}

/** Svaret som uppställningen leder till — samma tal som uppgiftens facit. */
export function columnarAnswer(spec: ColumnarSpec): number {
  const { op, a, b } = spec
  if (op === 'div') return spec.ask === 'rest' ? a % b : Math.floor(a / b)
  const raw = op === 'add' ? a + b : op === 'sub' ? a - b : a * b
  return raw / 10 ** (spec.decimals ?? 0)
}

/** Det barnet fyllt i: en siffra per kolumn (null = tom) och ev. resten. */
export interface ColumnarEntry {
  digits: (number | null)[]
  rest?: number | null
}

export type ColumnarCheck =
  /** Rutor saknas: inget bokförs, barnet ombeds fylla i. */
  | { status: 'ofullstandig'; message: string }
  | { status: 'ratt'; given: number }
  | {
      status: 'fel'
      given: number
      /** Kolumnen med första felet i arbetsordningen; 'rest' = restrutan. */
      column: number | 'rest'
      /** Stegets plats i arbetsordningen (resten sist) — för att se om barnet kommit vidare. */
      stepIndex: number
      tag: MisconceptionTag
      /** Ledtråd som pekar ut steget — aldrig svaret. */
      hint: string
    }

/** Den EXTRA kolumnen längst till vänster: ingen siffra i något av talen,
    bara en minnessiffra som ska ner. Obs: 90 + 403 har tom plats i övre
    talet på hundratalen, men det är en vanlig kolumn (granskning dec 2026:
    villkoret var först bara `top === null` och gav fel ledtråd där). */
const isExtra = (spec: ColumnarSpec, col: ColumnarColumn): boolean =>
  col.top === null && (spec.op === 'mul' || col.bottom === null)

/** Rätta det ifyllda mot uppställningen och peka ut första felsteget. */
/** Rätt svar skrivet från vänster, som man läser talet: barnet räknade i
    huvudet men började i entalsrutan. Det är en inmatningsmiss, inte ett
    räknefel, och ska inte bokföras (granskning dec 2026). */
export function writtenBackwards(layout: ColumnarLayout, digits: (number | null)[]): boolean {
  const typed = digits.filter((d): d is number => d !== null).reverse().join('')
  const right = layout.columns.map((c) => c.result).join('').replace(/^0+/, '')
  const shown = digits.map((d) => d ?? 0).join('').replace(/^0+/, '')
  return right.length > 1 && typed === right && shown !== right
}

export function checkColumnar(layout: ColumnarLayout, entry: ColumnarEntry): ColumnarCheck {
  const { spec, columns, order } = layout
  const wantsRest = spec.ask === 'rest'
  const filled = entry.digits.map((d) => d !== null && d !== undefined)
  const first = filled.indexOf(true)
  if (first === -1) return { status: 'ofullstandig', message: 'Skriv en siffra i varje ruta i svarsraden.' }
  // Tomma rutor till höger om den första ifyllda är luckor; tomma till
  // vänster räknas som inledande nollor.
  const gap = filled.findIndex((f, i) => i > first && !f)
  if (gap !== -1) return { status: 'ofullstandig', message: `Det saknas en siffra för ${columns[gap].place}.` }
  // Varje talsort som finns i något av talen ska ha en siffra i svaret (utom
  // inledande nollor). Annars bokfördes ett halvfärdigt svar som fel om
  // barnet råkade trycka ✓ efter första siffran. Den EXTRA kolumnen längst
  // till vänster (ny talsort vid addition/gånger) krävs inte: att glömma
  // den är ett riktigt minnessiffer-fel som ska pekas ut, inte en lucka.
  const unfilled = columns.findIndex((c, i) => !filled[i] && !c.optional && !isExtra(spec, c))
  if (unfilled !== -1) return { status: 'ofullstandig', message: `Det saknas en siffra för ${columns[unfilled].place}.` }
  if (wantsRest && (entry.rest === null || entry.rest === undefined)) {
    return { status: 'ofullstandig', message: 'Skriv också resten.' }
  }

  const digit = (i: number): number => entry.digits[i] ?? 0
  const whole = Number(columns.map((_, i) => digit(i)).join(''))
  const given = wantsRest ? (entry.rest ?? 0) : whole / 10 ** (spec.decimals ?? 0)

  const stepIndex = order.findIndex((i) => digit(i) !== columns[i].result)
  if (stepIndex === -1) {
    if (wantsRest && entry.rest !== layout.rest) {
      return {
        status: 'fel', given, column: 'rest', stepIndex: order.length,
        tag: entry.rest === 0 ? 'rest-ignorerad' : 'okand',
        hint: 'Kvoten stämmer! Titta på resten: hur mycket blir över när entalen är delade?',
      }
    }
    return { status: 'ratt', given }
  }

  const i = order[stepIndex]
  const col = columns[i]
  const e = digit(i)
  const prev = stepIndex > 0 ? columns[order[stepIndex - 1]] : undefined
  const t = col.top ?? 0
  const bt = col.bottom ?? 0
  const fallback = Math.abs(e - col.result) === 1 ? 'en-fel' : 'okand'
  let tag: MisconceptionTag = fallback
  let hint = `Titta på ${col.place} en gång till. Resten av uppställningen behöver du inte ändra än.`

  if (spec.op === 'add' || spec.op === 'mul') {
    const carryIn = col.carryIn
    const extra = isExtra(spec, col)
    const without = spec.op === 'add' ? (t + bt) % 10 : (t * spec.b) % 10
    if (carryIn > 0 && e === without) {
      tag = 'glomd-minnessiffra'
      hint = extra
        ? `Titta längst till vänster. Minnessiffran från ${prev?.place ?? 'förra steget'} ska också ner i svaret.`
        : `Titta på ${col.place}. Glömde du minnessiffran från ${prev?.place ?? 'förra steget'}?`
    } else if (extra) {
      // Kolumnen har inga egna siffror ("0 + 0" vore obegripligt): här ska
      // bara minnessiffran skrivas ner.
      hint = `Titta längst till vänster. Där ska bara minnessiffran från ${prev?.place ?? 'förra steget'} stå.`
    } else if (spec.op === 'add') {
      // Bara de siffror som faktiskt står i kolumnen (90 + 403: "4", inte "0 + 4").
      const terms = [col.top, col.bottom].filter((d) => d !== null).join(' + ')
      hint = `Titta på ${col.place}: ${terms}${carryIn ? ' och minnessiffran' : ''}. Räkna det steget en gång till.`
    } else {
      hint = `Titta på ${col.place}: ${t} × ${spec.b}${carryIn ? ', plus minnessiffran' : ''}. Räkna det steget en gång till.`
    }
  } else if (spec.op === 'sub') {
    // Växlade förra steget härifrån? Då finns en mindre kvar i kolumnen.
    const lent = col.carryIn === 1
    const have = t - (lent ? 1 : 0)
    const needs = have < bt
    const ignoringLoan = ((t - bt) % 10 + 10) % 10
    if (needs && (e === Math.abs(t - bt) || e === Math.abs(have - bt))) {
      // Störst minus minst i kolumnen — den klassiska växlingsmissen.
      tag = 'glomd-vaxling'
      hint = have <= 0
        ? `Titta på ${col.place}. Här finns inget att ta av — du behöver växla från talsorten till vänster.`
        : `Titta på ${col.place}. ${have} räcker inte till ${bt} — du behöver växla från talsorten till vänster.`
    } else if (lent && e === ignoringLoan) {
      tag = 'glomd-vaxling'
      hint = `Titta på ${col.place}. Du växlade härifrån till ${prev?.place ?? 'förra steget'} — då finns det en mindre kvar.`
    } else {
      hint = `Titta på ${col.place} en gång till${lent ? ' — kom ihåg att du växlade härifrån' : ''}. Räkna det steget igen.`
    }
  } else {
    const restIn = col.carryIn
    if (restIn > 0 && e === Math.floor(t / spec.b)) {
      tag = 'rest-ignorerad'
      hint = `Titta på ${col.place}. Det blev en rest över från ${prev?.place ?? 'förra steget'} — den följer med hit.`
    } else {
      hint = `Titta på ${col.place}: hur många gånger går ${spec.b} i ${restIn ? `${restIn}${t}` : t}? Räkna det steget en gång till.`
    }
  }
  return { status: 'fel', given, column: i, stepIndex, tag, hint }
}

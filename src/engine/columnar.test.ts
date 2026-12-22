import { describe, expect, it } from 'vitest'
import type { ColumnarSpec } from '../domain/types'
import { checkColumnar, writtenBackwards, columnarAnswer, columnarLayout, type ColumnarEntry } from './columnar'

const results = (spec: ColumnarSpec): string => columnarLayout(spec).columns.map((c) => c.result).join('')
const notes = (spec: ColumnarSpec): string[] => columnarLayout(spec).columns.map((c) => c.note)
/** Fyll i svarsraden från en sträng: '.' = tom ruta. */
const entry = (digits: string, rest?: number): ColumnarEntry => ({
  digits: digits.split('').map((ch) => (ch === '.' ? null : Number(ch))),
  ...(rest === undefined ? {} : { rest }),
})
const check = (spec: ColumnarSpec, digits: string, rest?: number) => checkColumnar(columnarLayout(spec), entry(digits, rest))

describe('uppställning: stegberäkningen', () => {
  it('addition utan minnessiffra', () => {
    expect(results({ op: 'add', a: 245, b: 132 })).toBe('377')
    expect(notes({ op: 'add', a: 245, b: 132 })).toEqual(['', '', ''])
  })

  it('addition med minnessiffra i flera steg och ny talsort längst till vänster', () => {
    const spec: ColumnarSpec = { op: 'add', a: 478, b: 765 }
    expect(results(spec)).toBe('1243')
    // Minnessiffran står ovanför kolumnen den förs TILL.
    expect(notes(spec)).toEqual(['1', '1', '1', ''])
    expect(columnarLayout(spec).columns[0].optional).toBe(false)
    expect(columnarLayout(spec).order).toEqual([3, 2, 1, 0])
  })

  it('subtraktion utan växling', () => {
    expect(results({ op: 'sub', a: 586, b: 243 })).toBe('343')
    expect(notes({ op: 'sub', a: 586, b: 243 })).toEqual(['', '', ''])
  })

  it('subtraktion med växling över en nolla i mitten', () => {
    const spec: ColumnarSpec = { op: 'sub', a: 503, b: 478 }
    expect(results(spec)).toBe('025')
    // 5 hundratal blir 4, nollan blir 10 och sedan 9, entalen 13.
    expect(notes(spec)).toEqual(['4', '9', '13'])
    // Inledande nolla får lämnas tom.
    expect(columnarLayout(spec).columns.map((c) => c.optional)).toEqual([true, false, false])
  })

  it('subtraktion från jämnt tusental (nollor hela vägen)', () => {
    expect(results({ op: 'sub', a: 1000, b: 1 })).toBe('0999')
    expect(notes({ op: 'sub', a: 1000, b: 1 })).toEqual(['0', '9', '9', '10'])
  })

  it('multiplikation med och utan minnessiffra', () => {
    expect(results({ op: 'mul', a: 23, b: 3 })).toBe('69')
    expect(notes({ op: 'mul', a: 23, b: 3 })).toEqual(['', ''])
    expect(results({ op: 'mul', a: 468, b: 3 })).toBe('1404')
    expect(notes({ op: 'mul', a: 468, b: 3 })).toEqual(['1', '2', '2', ''])
  })

  it('multiplikation med nolla i mitten', () => {
    expect(results({ op: 'mul', a: 407, b: 6 })).toBe('2442')
    expect(notes({ op: 'mul', a: 407, b: 6 })).toEqual(['2', '', '4', ''])
  })

  it('kort division: jämnt, med rest mellan stegen och med nolla i kvoten', () => {
    expect(results({ op: 'div', a: 84, b: 4 })).toBe('21')
    expect(results({ op: 'div', a: 852, b: 4 })).toBe('213')
    expect(notes({ op: 'div', a: 852, b: 4 })).toEqual(['', '', '1'])
    expect(results({ op: 'div', a: 612, b: 6 })).toBe('102')
    // Första siffran räcker inte: kvoten börjar med en nolla som får lämnas tom.
    const small = columnarLayout({ op: 'div', a: 156, b: 4 })
    expect(small.columns.map((c) => c.result)).toEqual([0, 3, 9])
    expect(small.columns.map((c) => c.optional)).toEqual([true, false, false])
    expect(small.order).toEqual([0, 1, 2])
  })

  it('kort division med rest', () => {
    const layout = columnarLayout({ op: 'div', a: 87, b: 4, ask: 'rest' })
    expect(layout.columns.map((c) => c.result)).toEqual([2, 1])
    expect(layout.rest).toBe(3)
    expect(columnarAnswer({ op: 'div', a: 87, b: 4, ask: 'rest' })).toBe(3)
    expect(columnarAnswer({ op: 'div', a: 87, b: 4 })).toBe(21)
  })

  it('decimaltal: komma under komma, utfyllt med nollor', () => {
    const add = columnarLayout({ op: 'add', a: 270, b: 145, decimals: 2 })
    expect(add.columns.map((c) => c.result).join('')).toBe('415')
    expect(add.commaAfter).toBe(0)
    expect(add.columns.map((c) => c.place)).toEqual(['entalen', 'tiondelarna', 'hundradelarna'])
    expect(columnarAnswer({ op: 'add', a: 270, b: 145, decimals: 2 })).toBeCloseTo(4.15)
    // 1,2 − 0,7 = 0,5: entalsnollan ska skrivas, den är ingen "inledande nolla".
    const sub = columnarLayout({ op: 'sub', a: 12, b: 7, decimals: 1 })
    expect(sub.columns.map((c) => c.result)).toEqual([0, 5])
    expect(sub.columns.map((c) => c.optional)).toEqual([false, false])
    // 0,5 + 0,25: det korta talet får sin entalsnolla.
    expect(columnarLayout({ op: 'add', a: 50, b: 25, decimals: 2 }).columns.map((c) => c.top)).toEqual([0, 5, 0])
  })

  it('svaret stämmer med vanlig räkning över många tal', () => {
    for (let a = 0; a <= 1200; a += 7) {
      for (const b of [0, 1, 9, 58, 99, 405, 999]) {
        expect(Number(results({ op: 'add', a, b }))).toBe(a + b)
        if (b <= a) expect(Number(results({ op: 'sub', a, b }))).toBe(a - b)
      }
      for (let b = 2; b <= 9; b++) {
        expect(Number(results({ op: 'mul', a, b }))).toBe(a * b)
        const div = columnarLayout({ op: 'div', a, b })
        expect(Number(div.columns.map((c) => c.result).join(''))).toBe(Math.floor(a / b))
        expect(div.rest).toBe(a % b)
      }
    }
  })
})

describe('uppställning: rättning och utpekat steg', () => {
  it('rätt svar godtas, även med tom inledande ruta', () => {
    expect(check({ op: 'add', a: 478, b: 765 }, '1243')).toEqual({ status: 'ratt', given: 1243 })
    expect(check({ op: 'sub', a: 503, b: 478 }, '.25')).toEqual({ status: 'ratt', given: 25 })
    expect(check({ op: 'sub', a: 503, b: 478 }, '025')).toEqual({ status: 'ratt', given: 25 })
    expect(check({ op: 'add', a: 270, b: 145, decimals: 2 }, '415')).toMatchObject({ status: 'ratt' })
  })

  it('luckor bokförs inte — barnet ombeds fylla i', () => {
    expect(check({ op: 'add', a: 245, b: 132 }, '...')).toMatchObject({ status: 'ofullstandig' })
    expect(check({ op: 'add', a: 245, b: 132 }, '3.7')).toEqual({ status: 'ofullstandig', message: 'Det saknas en siffra för tiotalen.' })
    expect(check({ op: 'div', a: 87, b: 4, ask: 'rest' }, '21')).toEqual({ status: 'ofullstandig', message: 'Skriv också resten.' })
  })

  it('glömd minnessiffra pekas ut i rätt kolumn', () => {
    // 478 + 265 = 743. Utan minnessiffran i tiotalen: 7 + 6 = 13 → 3.
    const r = check({ op: 'add', a: 478, b: 265 }, '733')
    expect(r).toMatchObject({ status: 'fel', column: 1, stepIndex: 1, tag: 'glomd-minnessiffra', given: 733 })
    expect(r.status === 'fel' && r.hint).toBe('Titta på tiotalen. Glömde du minnessiffran från entalen?')
  })

  it('tappad minnessiffra längst till vänster', () => {
    const r = check({ op: 'add', a: 478, b: 765 }, '.243')
    expect(r).toMatchObject({ status: 'fel', column: 0, tag: 'glomd-minnessiffra', given: 243 })
  })

  it('första felet i ARBETSORDNINGEN pekas ut, inte det längst till vänster', () => {
    // Fel i både ental och hundratal: entalen räknas först.
    expect(check({ op: 'add', a: 245, b: 132 }, '978')).toMatchObject({ status: 'fel', column: 2, stepIndex: 0 })
    // Division går från vänster.
    expect(check({ op: 'div', a: 852, b: 4 }, '314')).toMatchObject({ status: 'fel', column: 0, stepIndex: 0 })
  })

  it('störst minus minst känns igen som glömd växling', () => {
    // 432 − 178: entalen 2 − 8 → barnet skriver 6.
    const r = check({ op: 'sub', a: 432, b: 178 }, '346')
    expect(r).toMatchObject({ status: 'fel', column: 2, tag: 'glomd-vaxling' })
    expect(r.status === 'fel' && r.hint).toContain('2 räcker inte till 8')
  })

  it('växlat men glömt att det finns en mindre kvar', () => {
    // 432 − 178 = 254. Entalen rätt (4), tiotalen räknade 13 − 7 = 6 i stället för 12 − 7.
    const r = check({ op: 'sub', a: 432, b: 178 }, '264')
    expect(r).toMatchObject({ status: 'fel', column: 1, tag: 'glomd-vaxling' })
    expect(r.status === 'fel' && r.hint).toContain('Du växlade härifrån till entalen')
  })

  it('nolla i mitten: ledtråden säger aldrig "−1 räcker inte"', () => {
    const r = check({ op: 'sub', a: 503, b: 478 }, '075')
    expect(r).toMatchObject({ status: 'fel', column: 1, tag: 'glomd-vaxling' })
    expect(r.status === 'fel' && r.hint).toContain('inget att ta av')
  })

  it('multiplikation: glömd minnessiffra', () => {
    // 46 × 3 = 138. Tiotalen utan minnessiffran: 12 → 2.
    expect(check({ op: 'mul', a: 46, b: 3 }, '128')).toMatchObject({ status: 'fel', column: 1, tag: 'glomd-minnessiffra' })
  })

  it('division: resten från förra siffran glömd', () => {
    // 852 / 4 = 213. Entalen: 12 / 4 = 3, utan resten 2 / 4 = 0.
    expect(check({ op: 'div', a: 852, b: 4 }, '210')).toMatchObject({ status: 'fel', column: 2, tag: 'rest-ignorerad' })
  })

  it('division med rest: rätt kvot men fel rest pekar på restrutan', () => {
    expect(check({ op: 'div', a: 87, b: 4, ask: 'rest' }, '21', 3)).toEqual({ status: 'ratt', given: 3 })
    expect(check({ op: 'div', a: 87, b: 4, ask: 'rest' }, '21', 0)).toMatchObject({ status: 'fel', column: 'rest', tag: 'rest-ignorerad', given: 0, stepIndex: 2 })
    // Fel kvot men rätt rest är inte rätt: uträkningen ska hålla.
    expect(check({ op: 'div', a: 87, b: 4, ask: 'rest' }, '22', 3)).toMatchObject({ status: 'fel', column: 1 })
  })

  it('ledtråden avslöjar aldrig siffran som ska stå i rutan', () => {
    const cases: [ColumnarSpec, string][] = [
      [{ op: 'add', a: 478, b: 265 }, '733'], [{ op: 'add', a: 245, b: 132 }, '378'],
      [{ op: 'sub', a: 432, b: 178 }, '346'], [{ op: 'sub', a: 586, b: 243 }, '353'],
      [{ op: 'mul', a: 46, b: 3 }, '128'], [{ op: 'mul', a: 23, b: 3 }, '68'],
    ]
    for (const [spec, digits] of cases) {
      const layout = columnarLayout(spec)
      const r = checkColumnar(layout, entry(digits))
      if (r.status !== 'fel' || r.column === 'rest') throw new Error('väntade ett utpekat steg')
      expect(r.hint).not.toMatch(new RegExp(`(= |blir |är )${layout.columns[r.column].result}\\b`))
    }
  })
})

/* Uttömmande genomgång (granskning dec 2026): varje uppställning som
   generatorerna kan lämna, och varje möjlig ENSTAKA felsiffra i den. */
describe('uppställning: uttömmande kontroll', () => {
  const specs: ColumnarSpec[] = []
  for (let a = 0; a <= 2000; a += 29) {
    for (const b of [0, 1, 7, 10, 19, 99, 100, 101, 250, 999, 1000]) {
      specs.push({ op: 'add', a, b })
      if (b <= a) specs.push({ op: 'sub', a, b })
      for (const decimals of [1, 2] as const) {
        specs.push({ op: 'add', a, b, decimals })
        if (b <= a) specs.push({ op: 'sub', a, b, decimals })
      }
    }
    if (a <= 1100) {
      for (let b = 2; b <= 9; b++) {
        specs.push({ op: 'mul', a, b }, { op: 'div', a, b }, { op: 'div', a, b, ask: 'rest' })
      }
    }
  }

  it('rätt ifyllt är alltid rätt — med och utan inledande nollor', () => {
    for (const spec of specs) {
      const layout = columnarLayout(spec)
      const full = { digits: layout.columns.map((c) => c.result), rest: layout.rest }
      const sparse = { digits: layout.columns.map((c) => (c.optional ? null : c.result)), rest: layout.rest }
      for (const e of [full, sparse]) {
        const r = checkColumnar(layout, e)
        expect(r.status, JSON.stringify(spec)).toBe('ratt')
        if (r.status === 'ratt') expect(r.given).toBeCloseTo(columnarAnswer(spec), 9)
      }
    }
  })

  it('en enda felsiffra pekar alltid ut just den kolumnen, med en ren ledtråd', () => {
    for (const spec of specs) {
      const layout = columnarLayout(spec)
      layout.columns.forEach((col, i) => {
        for (let wrong = 0; wrong <= 9; wrong++) {
          if (wrong === col.result) continue
          const digits = layout.columns.map((c) => c.result)
          digits[i] = wrong
          const r = checkColumnar(layout, { digits, rest: layout.rest })
          const at = `${JSON.stringify(spec)} kolumn ${i} siffra ${wrong}`
          if (r.status !== 'fel') throw new Error(`väntade fel: ${at}`)
          expect(r.column, at).toBe(i)
          expect(r.stepIndex, at).toBe(layout.order.indexOf(i))
          expect(r.hint, at).not.toMatch(/undefined|NaN|null|−\d|-\d/)
          // Ny talsort längst till vänster beskrivs med läget, inte namnet.
          // Ny talsort längst till vänster beskrivs med läget — men BARA där.
          const extra = col.top === null && (spec.op === 'mul' || col.bottom === null)
          expect(r.hint.includes(extra ? 'längst till vänster' : col.place), at).toBe(true)
        }
      })
    }
  })

  it('ledtråden nämner aldrig siffran som ska stå i den utpekade rutan som ett svar', () => {
    for (const spec of specs) {
      const layout = columnarLayout(spec)
      layout.columns.forEach((col, i) => {
        const digits = layout.columns.map((c) => c.result)
        digits[i] = (col.result + 1) % 10
        const r = checkColumnar(layout, { digits, rest: layout.rest })
        if (r.status !== 'fel') throw new Error('väntade fel')
        expect(r.hint, JSON.stringify(spec)).not.toMatch(/(=|blir|är|svaret) \d/)
      })
    }
  })

  it('övre talet kortare än det undre: vanlig kolumn, inte "längst till vänster"', () => {
    // 90 + 403 = 493. Hundratalen har bara en siffra i det undre talet.
    const r = check({ op: 'add', a: 90, b: 403 }, '593')
    expect(r).toMatchObject({ status: 'fel', column: 0 })
    expect(r.status === 'fel' && r.hint).toBe('Titta på hundratalen: 4. Räkna det steget en gång till.')
    // Tom hundratalsruta där är en lucka, inget felsvar.
    expect(check({ op: 'add', a: 90, b: 403 }, '.93')).toEqual({ status: 'ofullstandig', message: 'Det saknas en siffra för hundratalen.' })
    // 75 + 950 = 1025: glömd minnessiffra i hundratalen ska heta hundratalen.
    const m = check({ op: 'add', a: 75, b: 950 }, '1925')
    expect(m).toMatchObject({ status: 'fel', column: 1, tag: 'glomd-minnessiffra' })
    expect(m.status === 'fel' && m.hint).toBe('Titta på hundratalen. Glömde du minnessiffran från tiotalen?')
    // Den riktiga extrakolumnen (tusentalen) får fortfarande lämnas tom och pekas ut.
    expect(check({ op: 'add', a: 75, b: 950 }, '.025')).toMatchObject({ status: 'fel', column: 0, tag: 'glomd-minnessiffra' })
  })

  it('en tom ruta i en talsort som finns i talet bokförs inte', () => {
    for (const spec of specs) {
      const layout = columnarLayout(spec)
      layout.columns.forEach((col, i) => {
        if (col.optional || (col.top === null && (spec.op === 'mul' || col.bottom === null))) return
        const digits: (number | null)[] = layout.columns.map((c) => c.result)
        digits[i] = null
        expect(checkColumnar(layout, { digits, rest: layout.rest }).status, `${JSON.stringify(spec)} kolumn ${i}`).toBe('ofullstandig')
      })
    }
  })
})

describe('rätt svar skrivet från vänster', () => {
  it('känns igen som inmatning, inte räknefel', () => {
    const l = columnarLayout({ op: 'mul', a: 36, b: 6 })
    const right = l.columns.map((c) => c.result)
    expect(writtenBackwards(l, [...right].reverse())).toBe(true)
    expect(writtenBackwards(l, right)).toBe(false)
    expect(writtenBackwards(l, right.map(() => 1))).toBe(false)
  })
})

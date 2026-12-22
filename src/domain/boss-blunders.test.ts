import { describe, expect, it } from 'vitest'
import { MOMENTS } from './curriculum'
import { BOSS_BLUNDERS, blunderFor } from './boss-blunders'

/* Bossens påståenden är fel MED FLIT. Testet räknar efter att felet är ett
   fel och att facit stämmer, så att ingen skriver tvärtom av misstag. */

const num = (s: string): number => Number(s.replace(/\s/g, '').replace('−', '-').replace(',', '.'))
const N = '−?\\d+(?:[  ]\\d{3})*(?:,\\d+)?'
/** Alla "a op b (op c) = d" i texten, med uträknat facit. Bråk hoppas över. */
const sums = (text: string): { text: string; ok: boolean }[] => {
  const out: { text: string; ok: boolean }[] = []
  const re = new RegExp(`(?<![\\d/,x] ?[+−·/]? ?)(${N}(?: [+−·/] ${N})+) = (${N})(?![\\d/])(?! [+−·/])`, 'g')
  for (const m of text.matchAll(re)) {
    const parts = m[1].split(' ')
    // Gånger och delat före plus och minus.
    const terms: number[] = [num(parts[0])]
    for (let i = 1; i < parts.length; i += 2) {
      const b = num(parts[i + 1])
      if (parts[i] === '+') terms.push(b)
      else if (parts[i] === '−') terms.push(-b)
      else if (parts[i] === '·') terms.push(terms.pop()! * b)
      else terms.push(terms.pop()! / b)
    }
    out.push({ text: m[0], ok: Math.abs(terms.reduce((a, x) => a + x, 0) - num(m[2])) < 1e-9 })
  }
  return out
}

describe('bossen räknade fel', () => {
  it('finns för varje moment som går att träna, två olika', () => {
    for (const m of MOMENTS.filter((x) => x.generatorId)) {
      expect(BOSS_BLUNDERS[m.id], m.id).toBeDefined()
      expect(blunderFor(m.id, 0)!.said).not.toBe(blunderFor(m.id, 1)!.said)
    }
  })
  it('alla uträkningar i facit stämmer', () => {
    let n = 0
    for (const [id, rows] of Object.entries(BOSS_BLUNDERS)) for (const [, , answer] of rows) for (const s of sums(answer)) { n++; expect(s.ok, `${id}: ${s.text}`).toBe(true) }
    expect(n).toBeGreaterThan(50)
  })
  it('bossen räknar fel när den ska', () => {
    // Här är uträkningen rätt och felet något annat (den vände, glömde ett steg …).
    const right = /3 \+ 5 = 8|25 \+ 17 = 42|6 · 7 = 42/
    for (const [id, rows] of Object.entries(BOSS_BLUNDERS)) for (const [said] of rows) for (const s of sums(said)) {
      expect(s.ok, `${id}: ${s.text}`).toBe(right.test(s.text))
    }
  })
  it('bossen pratar om sig själv, aldrig om barnet, och kort', () => {
    for (const [id, rows] of Object.entries(BOSS_BLUNDERS)) for (const [said, ask, answer] of rows) {
      expect(said, id).not.toMatch(/\b(du|dig|din|ditt)\b/i)
      expect(said.length, said).toBeLessThanOrEqual(150)
      expect(ask, id).toMatch(/\?$/)
      expect(answer.length, answer).toBeLessThanOrEqual(150)
    }
  })
})

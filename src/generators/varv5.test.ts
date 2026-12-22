import { describe, expect, it } from 'vitest'
import { allGeneratorIds, generateTask } from './index'
import { givenHint, tagHint } from '../engine/hints'
import type { DifficultyLevel, Task } from '../domain/types'

/* Läromedelsredaktörens och speciallärarens fynd (dec 2026), så att de inte
   smyger sig tillbaka. */

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
const each = (id: string, fn: (t: Task, level: number) => void, seeds = 400): void => {
  for (const level of LEVELS) for (let s = 1; s <= seeds; s++) fn(generateTask(id, level as DifficultyLevel, s * 7919), level)
}

describe('språk och tal i uppgifterna', () => {
  it('skriver aldrig "1 kottar" eller "1 grader"', () => {
    for (const id of allGeneratorIds()) each(id, (t) => {
      expect(`${t.prompt} ${t.explanation}`, id).not.toMatch(/(^|[^\d,.])1 (kulor|äpplen|klistermärken|snäckor|kottar|bullar|grader|pennor|kakor|biljetter)\b/)
    }, 60)
  })
  it('räkna antal stannar på tio', () => each('gen.antal-0-10', (t) => {
    if (t.answer.kind === 'numeric') expect(t.answer.value, t.prompt).toBeLessThanOrEqual(10)
  }))
  it('störtalet är aldrig svaret', () => {
    for (const id of ['gen.add-sub-0-10', 'gen.vaxling-0-100', 'gen.add-sub-0-20']) each(id, (t) => {
      const m = /\. \S+ har (\d+) \S+\. Hur/.exec(t.prompt)
      if (m && t.answer.kind === 'numeric' && t.explanation.includes('behövdes inte')) expect(Number(m[1]), t.prompt).not.toBe(t.answer.value)
    })
  })
  it('klockan övar halv och kvart från de första nivåerna', () => {
    const share = (id: string, level: DifficultyLevel, ok: (m: number) => boolean): number => {
      let n = 0
      for (let s = 1; s <= 200; s++) { const v = generateTask(id, level, s).visual; if (v.kind === 'klocka' && ok(v.minutes)) n++ }
      return n / 200
    }
    expect(share('gen.klockan-hel-halv', 2, (m) => m === 30)).toBeGreaterThan(0.4)
    for (const l of [1, 2, 5] as const) expect(share('gen.klockan-kvart', l, (m) => m === 15 || m === 45)).toBeGreaterThan(0.4)
  })
  it('flervalsfrågor har minst tre alternativ i chans och paketpris', () => {
    for (const id of ['gen.sannolikhet-intro', 'gen.proportionalitet', 'gen.likhetstecken', 'gen.talfoljder-1', 'gen.brak-intro', 'gen.monster-enkla']) each(id, (t) => {
      if (t.answer.kind === 'choice') expect(t.answer.choices.length, t.prompt).toBeGreaterThanOrEqual(3)
    })
  })
})

describe('nya frågeformer har rätt facit', () => {
  it('räkningen som stämmer är den enda som stämmer', () => {
    let n = 0
    each('gen.likhetstecken', (t) => {
      if (t.answer.kind !== 'choice') return
      n++
      for (const c of t.answer.choices) {
        const [l, r] = c.text.split(' = ').map((side) => side.split(' + ').reduce((a, x) => a + Number(x), 0))
        expect(l === r, c.text).toBe(c.correct)
      }
    })
    expect(n).toBeGreaterThan(50)
  })
  it('billigaste paketet är ensamt billigast', () => {
    let n = 0
    each('gen.proportionalitet', (t) => {
      if (t.answer.kind !== 'choice') return
      n++
      const each = (s: string): number => { const m = /(\d+) för (\d+)/.exec(s)!; return Number(m[2]) / Number(m[1]) }
      const right = each(t.answer.choices.find((c) => c.correct)!.text)
      for (const c of t.answer.choices) if (!c.correct) expect(each(c.text)).toBeGreaterThan(right)
    })
    expect(n).toBeGreaterThan(50)
  })
  it('talet som är fel bryter följden, och luckan fyller den', () => {
    let fel = 0, lucka = 0
    each('gen.talfoljder-1', (t) => {
      if (t.prompt.includes('ett tal är fel') && t.answer.kind === 'choice') {
        fel++
        const nums = t.prompt.split(' — ')[0].split(', ').map(Number)
        const odd = Number(t.answer.choices.find((c) => c.correct)!.text)
        const step = nums[1] - nums[0]
        nums.forEach((x, i) => { if (x !== nums[0] + step * i) expect(x, t.prompt).toBe(odd) })
        expect(nums.filter((x, i) => x !== nums[0] + step * i)).toHaveLength(1)
      }
      if (t.prompt.includes('fattas') && t.answer.kind === 'numeric') {
        lucka++
        const v = t.answer.value
        const nums = t.prompt.split(' — ')[0].split(', ').map((x) => (x === '__' ? v : Number(x)))
        const step = nums[1] - nums[0]
        expect(nums.every((x, i) => x === nums[0] + step * i), t.prompt).toBe(true)
      }
    })
    expect(Math.min(fel, lucka)).toBeGreaterThan(50)
  })
  it('triangelns sidor går att rita, och medelvärdets saknade tal stämmer', () => {
    each('gen.omkrets', (t) => {
      const m = /sidorna (\d+) cm, (\d+) cm och (\d+) cm/.exec(t.prompt)
      if (!m) return
      const [a, b, c] = m.slice(1).map(Number).sort((x, y) => x - y)
      expect(a + b, t.prompt).toBeGreaterThan(c)
    })
    each('gen.medelvarde', (t) => {
      const m = /Medelvärdet av (\d+) tal är (\d+)\. \d+ av dem är ([\d, ]+)\./.exec(t.prompt)
      if (!m || t.answer.kind !== 'numeric') return
      expect(m[3].split(', ').reduce((a, x) => a + Number(x), 0) + t.answer.value).toBe(Number(m[1]) * Number(m[2]))
      expect(t.answer.value).toBeGreaterThan(0)
    })
  })
  it('stjärnnivån är något nytt, inte samma uppgifter igen', () => {
    for (const id of ['gen.talfoljder-1', 'gen.monster-regler', 'gen.sannolikhet-intro', 'gen.proportionalitet']) {
      const low = new Set<string>()
      for (let l = 1; l <= 7; l++) for (let s = 1; s <= 300; s++) low.add(generateTask(id, l as DifficultyLevel, s).prompt)
      let again = 0
      for (let s = 1; s <= 300; s++) if (low.has(generateTask(id, 10, s).prompt)) again++
      expect(again / 300, id).toBeLessThan(0.45)
    }
  })
})

describe('ledtråden träffar felet', () => {
  it('area i stället för omkrets skickas till kanten, inte till rutorna', () => {
    expect(tagHint('area-omkrets', 'gen.omkrets', '')).toMatch(/Gå runt kanten/)
    expect(tagHint('area-omkrets', 'gen.area', '')).toBeUndefined()
  })
  it('"fler eller färre?" bara där det är frågan', () => {
    expect(tagHint('fel-raknesatt', 'gen.add-sub-0-20', '')).toBeUndefined()
    expect(tagHint('fel-raknesatt', 'gen.mult-intro', '')).toMatch(/grupper/)
  })
  it('omkastade siffror och fel timme känns igen', () => {
    expect(givenHint('gen.add-sub-0-100', '25 + 2 = ?', 72, undefined, 27)).toMatch(/bytt plats/)
    expect(givenHint('gen.add-sub-0-100', '20 + 2 = ?', 23, undefined, 22)).toBeUndefined()
    const klocka = { kind: 'klocka', hours: 7, minutes: 45 } as const
    expect(givenHint('gen.klockan-kvart', 'Vad är klockan?', 'kvart i nio', klocka, 'kvart i åtta')).toMatch(/korta/)
    expect(givenHint('gen.klockan-kvart', 'Vad är klockan?', 'kvart över sju', klocka, 'kvart i åtta')).toBeUndefined()
  })
})

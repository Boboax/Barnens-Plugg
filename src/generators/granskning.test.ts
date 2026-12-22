import { describe, expect, it } from 'vitest'
import type { DifficultyLevel } from '../domain/types'
import { generateTask } from './index'

/* Granskningen av uppgifterna (okt 2026): bilder som ritade svaret,
   tvåval som gick att gissa, och förklaringar som bara upprepade facit.
   Testerna vaktar att de felen inte kommer tillbaka. */

const seeds = Array.from({ length: 200 }, (_, i) => i)
const levels: DifficultyLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('granskning av uppgifterna', () => {
  it('dela upp tal: bilden visar helheten, aldrig båda delarna', () => {
    for (const level of levels.filter((l) => l <= 7)) {
      for (const seed of seeds) {
        const v = generateTask('gen.dela-upp-tal', level, seed).visual
        if (v.kind === 'tiobas') expect(v.groups).toHaveLength(1)
      }
    }
  })

  it('dela upp tal: nivå 1 har fler än fyra olika uppgifter', () => {
    const prompts = new Set(seeds.map((s) => generateTask('gen.dela-upp-tal', 1, s).prompt))
    expect(prompts.size).toBeGreaterThan(6)
  })

  it('talraden 0–20: tallinjen är stöd bara på nivå 1–3', () => {
    for (const level of levels.filter((l) => l >= 4)) {
      for (const seed of seeds) expect(generateTask('gen.talrad-0-20', level, seed).visual.kind).not.toBe('tallinje')
    }
  })

  it('jämförelser är aldrig tvåval efter nivå 3', () => {
    for (const gen of ['gen.talrad-0-20', 'gen.stora-tal', 'gen.brak-jamfora', 'gen.decimal-intro']) {
      for (const level of levels.filter((l) => l >= 4)) {
        for (const seed of seeds) {
          const t = generateTask(gen, level, seed)
          if (t.answer.kind === 'choice' && /störst/.test(t.prompt)) expect(t.answer.choices.length, `${gen} ${level} ${seed}`).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })

  it('bråk: rätt svar är verkligen störst, och felet "större nämnare" taggas bara när det stämmer', () => {
    const val = (s: string): number => { const [n, d] = s.split('/').map(Number); return n / d }
    for (const level of levels) {
      for (const seed of seeds) {
        const t = generateTask('gen.brak-jamfora', level, seed)
        if (t.answer.kind !== 'choice' || !/Vilket bråk/.test(t.prompt)) continue
        const right = t.answer.choices.find((c) => c.correct)!
        const denom = (s: string): number => Number(s.split('/')[1])
        for (const c of t.answer.choices.filter((x) => !x.correct)) {
          expect(val(c.text)).toBeLessThan(val(right.text))
          if (c.misconception === 'storre-namnare-storre-brak') expect(denom(c.text)).toBeGreaterThan(denom(right.text))
        }
        expect(t.explanation).not.toMatch(/0,33/)
      }
    }
  })

  it('stora tal: förklaringen nämner växlingen när en nia blir tio', () => {
    let carried = 0
    for (const level of levels) {
      for (const seed of seeds) {
        const t = generateTask('gen.stora-tal', level, seed)
        const m = /^Vad är ([\d\s ]+) \+ ([\d\s ]+)\?$/.exec(t.prompt)
        if (!m) continue
        const a = Number(m[1].replace(/\D/g, ''))
        const step = Number(m[2].replace(/\D/g, ''))
        if (Math.floor(a / step) % 10 === 9) { carried++; expect(t.explanation).toMatch(/växla/) }
        else expect(t.explanation).toMatch(/Bara siffran/)
      }
    }
    expect(carried).toBeGreaterThan(0)
  })

  it('skriftlig multiplikation delas efter platsvärde', () => {
    for (const seed of seeds) {
      const t = generateTask('gen.skriftlig-mult', 9, seed)
      const m = /^(\d+) ×/.exec(t.prompt)
      if (!m) continue // stjärnnivåns textvariant
      const a = Number(m[1])
      const h = Math.floor(a / 100) * 100
      // Jämna hundratal delas inte upp ("400 = 400" förklarade ingenting).
      if (a % 100 === 0) expect(t.explanation).toMatch(/hundratal/)
      else expect(t.explanation).toContain(`${a} = ${h}`)
    }
  })

  /* Lärargranskningen (dec 2026): förklaringsmallar som inte förklarade,
     språkfel i singular och missuppfattningar som aldrig kändes igen. */
  const ALLA = ['gen.addition-0-10', 'gen.subtraktion-0-10', 'gen.addition-0-20', 'gen.tiotalsovergang-20', 'gen.vaxling-0-100', 'gen.add-sub-0-1000', 'gen.tabeller-alla', 'gen.skriftlig-mult', 'gen.mult-div-stora', 'gen.koordinatsystem', 'gen.brak-intro', 'gen.antal-0-10']
  it('förklaringarna saknar de tomma mallarna', () => {
    for (const id of ALLA) for (const level of levels) for (const seed of seeds) {
      const e = generateTask(id, level, seed).explanation
      expect(e, `${id} ${level} ${seed}`).not.toMatch(/sedan 0 till|Kommutativt|× 0 |−\d+ uppåt|\b1 är målade|det är 1 [a-zåäö]+(ar|or|er)\./)
      expect(e, `${id} ${level} ${seed}`).not.toMatch(/Dela upp: (\d+) = \1\./)
    }
  })

  it('addition räknar vidare från det största talet', () => {
    for (const level of levels) for (const seed of seeds) {
      const m = /Börja på det största talet, (\d+), och räkna (\d+) steg/.exec(generateTask('gen.addition-0-20', level, seed).explanation)
      if (m) expect(Number(m[1])).toBeGreaterThanOrEqual(Number(m[2]))
    }
  })

  it('decimalfel känns igen trots flyttalsbrus', () => {
    let kollade = 0
    for (const level of levels) for (const seed of seeds) {
      const t = generateTask('gen.decimal-rakna', level, seed)
      for (const key of Object.keys(t.misconceptionMap ?? {})) {
        expect(key.length, `${level}/${seed}: ${key}`).toBeLessThan(12)
        kollade++
      }
    }
    expect(kollade).toBeGreaterThan(100)
  })

  it('inga "1 tiondelar"', () => {
    for (const level of levels) for (const seed of seeds) expect(generateTask('gen.decimal-intro', level, seed).prompt).not.toMatch(/\b1 (tiondelar|hundradelar)/)
  })

  /* Specialpedagogens granskning (dec 2026): ledtråden ska beskriva felet
     barnet faktiskt gjorde — inte en närliggande feltyp. */
  it('felsvaren får den feltyp som beskriver felet', () => {
    const tagOf = (id: string, pick: (t: ReturnType<typeof generateTask>) => number | string | undefined) => {
      const tags = new Set<string>()
      for (const level of levels) for (const seed of seeds.slice(0, 40)) {
        const t = generateTask(id, level, seed)
        const wrong = pick(t)
        if (wrong === undefined) continue
        const tag = t.answer.kind === 'choice'
          ? t.answer.choices.find((c) => c.text === wrong)?.misconception
          : t.misconceptionMap?.[wrong as number]
        if (tag) tags.add(tag)
      }
      return [...tags]
    }
    // 5 × 3 = 10: en grupp för lite — inte "nästan, räkna en gång till".
    expect(tagOf('gen.tabeller-alla', (t) => {
      const m = /^(\d+) × (\d+) = \?$/.exec(t.prompt)
      return m && Number(m[1]) > 1 && Number(m[2]) > 2 ? Number(m[1]) * Number(m[2]) - Number(m[1]) : undefined
    })).toEqual(['grupp-fel'])
    // 3/8 + 4/8 = 7/16: nämnarna hopslagna.
    expect(tagOf('gen.brak-rakna', (t) => {
      const m = /^(\d+)\/(\d+) \+ (\d+)\/\d+/.exec(t.prompt)
      return m ? `${Number(m[1]) + Number(m[3])}/${Number(m[2]) * 2}` : undefined
    })).toEqual(['adderar-namnare'])
    // 1,6 + 1,3 = 29: kommat tappat.
    expect(tagOf('gen.decimal-rakna', (t) => (t.answer.kind === 'numeric' && !t.answer.unit ? Math.round(t.answer.value * 10000) / 1000 : undefined))).toEqual(['kommafel'])
    // Inga minnessiffror i talområdet 0–10.
    for (const level of levels) for (const seed of seeds) {
      expect(Object.values(generateTask('gen.addition-0-10', level, seed).misconceptionMap ?? {})).not.toContain('glomd-minnessiffra')
    }
  })

  it('temperaturskillnad från 0 grader förklaras utan nollsteg', () => {
    for (const level of levels) for (const seed of seeds) {
      expect(generateTask('gen.negativa-tal', level, seed).explanation).not.toMatch(/är det 0 steg/)
    }
  })

  /* Lärargranskningen varv 3 (dec 2026). */
  it('åk 2-momenten håller sig i åk 2:s talområde på årskursnivå', () => {
    for (const level of [1, 3, 4, 5, 6, 7] as const) for (const seed of seeds) {
      for (const id of ['gen.rimlighet', 'gen.dubbelt-halften']) {
        const t = generateTask(id, level, seed)
        const tal = (t.prompt.match(/\d+/g) ?? []).map(Number)
        expect(Math.max(...tal), `${id} n${level}: ${t.prompt}`).toBeLessThanOrEqual(100)
      }
    }
  })

  it('växling förklaras med samma ord som lektionen, och räkningen stämmer', () => {
    let hittade = 0
    for (const seed of seeds) {
      const t = generateTask('gen.vaxling-0-100', 5, seed)
      const m = /^Växla ett tiotal: (\d+) är (\d+) tiotal och (\d+) ental\. Ental: \d+ − \d+ = (\d+)\. Tiotal: \d+ − \d+ = (\d+)\. Svaret är (\d+)\.$/.exec(t.explanation)
      if (!m || t.answer.kind !== 'numeric') continue
      hittade++
      expect(Number(m[2]) * 10 + Number(m[3])).toBe(Number(m[1]))
      expect(Number(m[5]) * 10 + Number(m[4])).toBe(t.answer.value)
      expect(Number(m[6])).toBe(t.answer.value)
    }
    expect(hittade).toBeGreaterThan(5)
  })

  it('nivån gör skillnad: överslag och former blir svårare på stjärnnivån', () => {
    const storst = (level: DifficultyLevel): number => Math.max(...seeds.flatMap((s) => (generateTask('gen.overslagsrakning', level, s).prompt.match(/\d+/g) ?? []).map(Number)))
    expect(storst(2)).toBeLessThan(100)
    expect(storst(5)).toBeLessThan(1000)
    expect(storst(9)).toBeGreaterThan(1000)
    for (const s of seeds) expect(generateTask('gen.former-2d', 9, s).prompt).toMatch(/tillsammans/)
  })

  it('glömd minnessiffra känns igen vid tiotalsövergång', () => {
    let hittade = 0
    for (const seed of seeds) {
      const t = generateTask('gen.vaxling-0-100', 3, seed)
      const m = /(\d+) \+ (\d+)/.exec(t.prompt)
      if (!m || t.prompt.length > 20 || t.answer.kind !== 'numeric') continue
      const [a, b] = [Number(m[1]), Number(m[2])]
      if ((a % 10) + (b % 10) < 10) continue
      hittade++
      expect(t.misconceptionMap?.[a + b - 10]).toBe('glomd-minnessiffra')
    }
    expect(hittade).toBeGreaterThan(0)
  })

  it('längdmätningen har variation och enkla mönster har inte alltid samma svar', () => {
    const fragor = new Set<string>()
    for (const seed of seeds) fragor.add(generateTask('gen.matning-langd', 4, seed).prompt)
    expect(fragor.size).toBeGreaterThan(15)
    const svar = new Set<string>()
    for (const seed of seeds) {
      const t = generateTask('gen.monster-enkla', 2, seed)
      if (t.answer.kind !== 'choice') continue
      expect(t.answer.choices.length).toBeGreaterThanOrEqual(3)
      const v = t.visual as { items: string[] }
      svar.add(String(v.items.length))
    }
    expect(svar.size).toBeGreaterThan(1)
  })

  it('stjärnnivån skiljer sig från årskursnivån', () => {
    for (const id of ['gen.monster-enkla', 'gen.klockan-kvart', 'gen.klockan-hel-halv', 'gen.klockan-minuter', 'gen.matning-langd', 'gen.brak-rakna', 'gen.skriftlig-mult']) {
      let olika = 0
      for (const seed of seeds) {
        const [a, b] = [generateTask(id, 7, seed), generateTask(id, 9, seed)]
        if (a.prompt !== b.prompt || JSON.stringify(a.visual) !== JSON.stringify(b.visual)) olika++
      }
      expect(olika, id).toBeGreaterThan(0)
    }
  })

  /* Specialpedagogens granskning (dec 2026). */
  it('klockan erbjuder timmen visaren just lämnat, med egen ledtråd', () => {
    let halv = 0
    for (const seed of seeds) {
      const t = generateTask('gen.klockan-hel-halv', 5, seed)
      const v = t.visual as { hours: number; minutes: number }
      if (v.minutes !== 30 || t.answer.kind !== 'choice') continue
      halv++
      const names = ['tolv', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva']
      const fel = t.answer.choices.find((c) => c.text === `halv ${names[v.hours % 12]}`)
      expect(fel?.misconception, `${v.hours}:30`).toBe('klocka-timme')
    }
    expect(halv).toBeGreaterThan(0)
  })

  it('skriftlig multiplikation känner igen den glömda minnessiffran', () => {
    for (const seed of seeds) {
      const t = generateTask('gen.skriftlig-mult', 3, seed)
      const m = /^(\d)(\d) × (\d)/.exec(t.prompt)
      if (!m) continue
      const [tio, en, b] = [Number(m[1]), Number(m[2]), Number(m[3])]
      const utanMinne = tio * b * 10 + ((en * b) % 10)
      if (utanMinne !== (tio * 10 + en) * b) expect(t.misconceptionMap?.[utanMinne]).toBe('glomd-minnessiffra')
    }
  })

  it('subtraktion 0–20 räknar i talområdet 11–20 från mittnivån', () => {
    for (const level of [4, 5, 6, 7] as const) for (const seed of seeds) {
      const t = generateTask('gen.subtraktion-0-20', level, seed)
      const m = /(\d+) − (\d+)/.exec(t.prompt)
      if (m) expect(Number(m[1]), t.prompt).toBeGreaterThanOrEqual(11)
    }
  })

  it('förklaringar kallar inte hundratal för tiotal, och ekvationer får inga negativa högerled', () => {
    for (const level of [4, 5, 6, 7] as const) for (const seed of seeds) {
      const t = generateTask('gen.add-sub-0-1000', level, seed)
      const m = /^Tiotal för sig: (\d+)/.exec(t.explanation)
      if (m) expect(Number(m[1]), t.explanation).toBeLessThan(100)
      expect(generateTask('gen.enkla-ekvationer', level, seed).prompt).not.toMatch(/= -/)
    }
  })
})

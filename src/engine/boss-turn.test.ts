import { describe, expect, it } from 'vitest'
import { MOMENTS } from '../domain/curriculum'
import type { DifficultyLevel } from '../domain/types'
import { generateTask } from '../generators'
import { WORLDS } from '../domain/worlds'
import { bossAnswer, bossTurnLines, bossTurnPlaces } from './boss-turn'
import { givenHint } from './hints'
import { CHECK_TASK_COUNT, composeCheckTasks, taskFrame, taskKey } from './session'

describe('Bossens tur', () => {
  it('bossens svar är alltid fel, och finns bland alternativen i flervalsfrågor', () => {
    let shown = 0
    for (const m of MOMENTS) for (const level of [1, 3, 5, 7, 9] as DifficultyLevel[]) for (let seed = 1; seed <= 25; seed++) {
      if (!m.generatorId) continue
      const t = generateTask(m.generatorId, level, seed)
      const said = bossAnswer(t)
      if (said === undefined) continue
      shown++
      expect(said).not.toMatch(/NaN|undefined|Infinity/)
      if (t.answer.kind === 'choice') {
        expect(t.answer.choices.length).toBeGreaterThan(2)
        expect(t.answer.choices.find((c) => c.text === said)?.correct).toBe(false)
      } else {
        const unit = t.answer.unit ? ` ${t.answer.unit}` : ''
        expect(said).not.toBe(t.answer.value.toLocaleString('sv-SE') + unit)
      }
    }
    expect(shown).toBeGreaterThan(1500)
  })

  it('varje boss har egna repliker', () => {
    const first = WORLDS.map((w) => bossTurnLines(w.boss.id, 0).intro)
    expect(new Set(first).size).toBe(WORLDS.length)
    for (const w of WORLDS) for (let i = 0; i < 3; i++) expect(bossTurnLines(w.boss.id, i).intro).toMatch(/(svaret är|att svaret är)$/i)
  })

  it('kommer en gång i korta pass, två i långa och aldrig först', () => {
    expect(bossTurnPlaces(3)).toEqual([])
    expect(bossTurnPlaces(6)).toEqual([3])
    expect(bossTurnPlaces(12)).toEqual([5, 11])
    for (let n = 4; n < 25; n++) for (const p of bossTurnPlaces(n)) { expect(p).toBeGreaterThan(0); expect(p).toBeLessThan(n) }
  })
})

describe('Varv 7: kollens urval och ledtrådar från barnets svar', () => {
  it('kollen upprepar nästan aldrig en fråga, och sexåringen får inte samma sort hela vägen', () => {
    let repeats = 0
    let rounds = 0
    for (const m of MOMENTS) {
      if (!m.generatorId) continue
      for (let i = 0; i < 8; i++) {
        const tasks = composeCheckTasks(m.id)
        expect(tasks).toHaveLength(CHECK_TASK_COUNT)
        expect(tasks.filter((t) => t.answer.kind === 'choice' && t.answer.choices.length === 2).length).toBeLessThanOrEqual(2)
        rounds++
        if (new Set(tasks.map(taskKey)).size < tasks.length) repeats++
      }
    }
    expect(repeats / rounds).toBeLessThan(0.05)
    for (let i = 0; i < 30; i++) {
      const frames = composeCheckTasks('antal-0-10').map(taskFrame)
      expect(Math.max(...frames.map((f) => frames.filter((x) => x === f).length))).toBeLessThanOrEqual(5)
    }
  })

  it('säger var barnets siffra står, och vilken talsort som lades till', () => {
    expect(givenHint('gen.stora-tal', 'Vilken siffra står på tiotalsplatsen i 5\u00a0354?', 3)).toMatch(/^3 står på hundratalsplatsen.*Var står tiotalen\?$/)
    expect(givenHint('gen.stora-tal', 'Vad är 1\u00a0706 + 100?', 1716)).toBe('Du lade till ett tiotal. Var i talet står hundratalen?')
    expect(givenHint('gen.stora-tal', 'Vad är 1\u00a0706 + 100?', 1800)).toBeUndefined()
  })
})

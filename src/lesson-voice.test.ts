/// <reference types="node" />
import { existsSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOMENTS } from './domain/curriculum'
import { LESSON_VOICE, voicePath } from './domain/lesson-voice'
import { END, END_TITLES } from './domain/spoken-lines'
import { recordedParts, toSpoken } from './domain/spoken-text'
import type { DifficultyLevel } from './domain/types'
import { generateTask } from './generators'
import { resetNamePool, setNamePool } from './generators/helpers'
import { recordingOf } from './recorded-voice'
import { forReading, voiceTexts } from './voice-texts'

const texts = voiceTexts()

describe('den inlästa rösten', () => {
  it('varje text har ljud (saknas något: node scripts/las-in-filmer.mjs)', () => {
    expect(texts.filter((t) => !existsSync(`public/${voicePath(t)}`))).toEqual([])
  })

  it('varje text har sitt eget filnamn, och inget gammalt ljud ligger kvar', () => {
    const names = texts.map((t) => voicePath(t).split('/').at(-1))
    expect(new Set(names).size).toBe(texts.length)
    expect(readdirSync('public/rost')).toEqual([LESSON_VOICE])
    expect(readdirSync(`public/rost/${LESSON_VOICE}`).sort()).toEqual([...names].sort())
  })

  // Uppräkningar (tio, tjugo, trettio …) läses medvetet långsamt, därav 4,5.
  it('ljudets längd är rimlig för texten: inget är avklippt eller upprepat', () => {
    const odd = texts.flatMap((t) => {
      const seconds = statSync(`public/${voicePath(t)}`).size / 6000 // 48 kbit/s
      const rate = forReading(t).length / Math.max(0.3, seconds - 0.4)
      return rate > 24 || rate < 4.5 ? [`${rate.toFixed(1)} tecken/s: ${t}`] : []
    })
    expect(odd).toEqual([])
  })
})

describe('uppläsningen väljer inläst ljud', () => {
  const spoken = (id: string, level: DifficultyLevel, seed: number) => {
    const t = generateTask(MOMENTS.find((m) => m.id === id)!.generatorId!, level, seed)
    return { ask: t.spokenPrompt ?? t.prompt, why: t.explanation }
  }

  it('förskoleklassens uppgifter på årskursnivå är inlästa, även fråga och förklaring ihop', () => {
    const missing: string[] = []
    let n = 0
    for (const m of MOMENTS.filter((x) => x.year === 'F')) {
      for (let seed = 1; seed <= 300; seed++) {
        const { ask, why } = spoken(m.id, ((seed % 7) + 1) as DifficultyLevel, seed * 104_729)
        for (const text of [ask, why, `${ask}. ${why}`]) { n++; if (!recordingOf(text)) missing.push(text) }
      }
    }
    // Ett fåtal ovanliga tal får falla tillbaka på enhetens röst.
    expect(missing.length / n, missing.slice(0, 5).join(' | ')).toBeLessThan(0.01)
  })

  it('slutkortet läses i ett svep av inlästa bitar', () => {
    const card = `${END_TITLES.good} ${END.score(6, 8)}! ${END.more} ${END.time} ${END.friend}`
    expect(recordingOf(card)).toHaveLength(5)
  })

  it('saknas en enda bit läses hela texten av enhetens röst, aldrig hälften var', () => {
    expect(recordingOf(`${END_TITLES.good} Den här meningen är inte inläst.`)).toBeNull()
    expect(recordedParts('A. B. C.', (p) => p === 'A' || p === 'B. C.')).toEqual(['A', 'B. C.'])
    expect(recordedParts('', () => true)).toBeNull()
  })

  it('frågor med ett barns namn är aldrig inlästa', () => {
    setNamePool('Testbarnet')
    try {
      const named = Array.from({ length: 200 }, (_, i) => spoken('dela-upp-tal', 9, i + 1).ask).filter((t) => t.includes('Testbarnet'))
      expect(named.length).toBeGreaterThan(0)
      expect(named.filter((t) => recordingOf(t))).toEqual([])
    } finally { resetNamePool() }
    expect(texts.filter((t) => /\b(Elsa|Hugo|Maja|Nils|Siri|Omar|Vera|Otto|Alma|Juno)\b/.test(t))).toEqual([])
  })

  it('uttalet rättas bara i inläsningen', () => {
    expect(forReading('det är 1 kula. Är den på väg MOT 1 kort?')).toBe('det är en kula. Är den på väg mot ett kort?')
    expect(forReading('Först är det 3. En till: 47, 100.')).toBe('Först är det tre. En till: fyrtiosju, hundra.')
    expect(toSpoken('Vad är 3 + 4?. Bra! ⭐')).toBe('Vad är 3 plus 4? Bra!')
  })
})

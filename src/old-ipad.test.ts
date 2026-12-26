/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { sentencesOf } from './domain/spoken-text'

/* En inbjuden familj med en äldre iPad kom bara till första uppgiften (dec
   2026): uppläsningen använde ett bakåtblickande mönster, som Safari före
   iPadOS 16.4 inte klarar. Varken typkontrollen, bygget eller Chromium
   märker sådant, så det här testet letar efter det i koden. */

const NEWER: readonly [what: string, RegExp][] = [
  ['bakåtblickande mönster (iPadOS 16.4)', /\(\?<[=!]/],
  ['AbortSignal.timeout (16): använd timeoutSignal', /AbortSignal\.(timeout|any)\(/],
  ['toSorted/toReversed/toSpliced (16)', /\.(toSorted|toReversed|toSpliced)\(/],
  ['Object.groupBy (17.4)', /\b(Object|Map)\.groupBy\(/],
  ['Promise.withResolvers (17.4)', /withResolvers\(/],
  ['color-mix (16.2): använd mix/sheer i ui/tints', /color-mix\(/],
]
/** Körs bara vid inläsningen på datorn, aldrig i appen. */
const NOT_IN_APP = ['voice-texts.ts', 'timeout-signal.ts']

describe('äldre iPads', () => {
  it('appen använder inget som deras Safari saknar', () => {
    const files = (readdirSync('src', { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.') && !NOT_IN_APP.includes(f))
    expect(files.length).toBeGreaterThan(100)
    const found = files.flatMap((f) => {
      // Kommentarer får nämna mönstret, det är koden som räknas.
      const code = readFileSync(`src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      return NEWER.filter(([, re]) => re.test(code)).map(([what]) => `${f}: ${what}`)
    })
    expect(found).toEqual([])
  })

  it('meningarna delas som förut', () => {
    expect(sentencesOf('Trollet säger: "Hej!" Vad är 1,5 + 2? Kom … nu.')).toEqual(['Trollet säger:', '"Hej!"', 'Vad är 1,5 plus 2?', 'Kom …', 'nu.'])
  })
})

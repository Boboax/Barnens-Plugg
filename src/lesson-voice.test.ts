/// <reference types="node" />
import { existsSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LESSONS, sceneSpoken } from './domain/lessons'
import { LESSON_VOICE, voicePath } from './domain/lesson-voice'

const texts = [...new Set(Object.values(LESSONS).flatMap((l) => l.scenes.map(sceneSpoken)))]

describe('filmernas inlästa röst', () => {
  it('varje scen har ljud (saknas något: node scripts/las-in-filmer.mjs)', () => {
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
      const rate = t.length / Math.max(0.3, seconds - 0.4)
      return rate > 24 || rate < 4.5 ? [`${rate.toFixed(1)} tecken/s: ${t}`] : []
    })
    expect(odd).toEqual([])
  })
})

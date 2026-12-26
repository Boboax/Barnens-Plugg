/// <reference types="node" />
import { existsSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOMENTS } from './domain/curriculum'
import { BOSS_BLUNDERS } from './domain/boss-blunders'
import { LESSON_VOICE, voicePath } from './domain/lesson-voice'
import { BATTLE, BLIXT, blixtScore, CAMP, END, END_TITLES, lostLine, says, TIME_UP } from './domain/spoken-lines'
import { BLIXT_DEFAULT_TARGET, BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS } from './engine/blixt'
import { recordedParts, toSpoken } from './domain/spoken-text'
import type { DifficultyLevel } from './domain/types'
import { WORLDS } from './domain/worlds'
import { bossAnswer } from './engine/boss-turn'
import { generateTask } from './generators'
import { resetNamePool, setNamePool } from './generators/helpers'
import { bossTurnSpeech } from './ui/components/BossTurn'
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

  it('bossarnas repliker, räknefel och avsked är inlästa, med namnet före', () => {
    for (const { boss } of WORLDS) {
      expect(recordingOf(`${says(boss.name)} ${boss.taunt}`), boss.name).toHaveLength(2)
      // Slutkortet har citattecken kring repliken: samma fil ändå.
      expect(recordingOf(`${BATTLE.beaten(boss.name)} "${boss.defeatLine}"`), boss.name).toHaveLength(2)
    }
    for (const [said, ask, answer] of Object.values(BOSS_BLUNDERS).flat()) {
      expect(recordingOf(`${says('Växlartrollet')} ${said} ${ask}`), said).toHaveLength(2)
      expect(recordingOf(answer), answer).toHaveLength(1)
    }
    expect(recordingOf(`${BATTLE.almost} ${BATTLE.lost(4, 8, 6)} ${BATTLE.checkAgain}`)).not.toBeNull()
    // Under hälften rätt står ingen siffra, och kortet är ändå inläst.
    expect(lostLine(4, 8, 6)).toBe(`${BATTLE.lost(4, 8, 6)} `)
    expect(lostLine(3, 8, 6)).toBe('')
    expect(lostLine(0, 14, 11)).toBe('')
    expect(recordingOf(`${END_TITLES.brave} ${lostLine(0, 8, 6)}${BATTLE.checkAgain}`)).not.toBeNull()
  })

  it('blixtpassets rutor och tidsslutet är inlästa, och säger ingen siffra under hälften rätt', () => {
    expect(recordingOf(BLIXT.introTimed)).toHaveLength(1)
    expect(recordingOf(BLIXT.introUntimed(BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS))).toHaveLength(1)
    expect(blixtScore(7, 15)).toBe(END_TITLES.brave)
    expect(blixtScore(0, 0)).toBe(END_TITLES.brave)
    expect(blixtScore(8, 15)).toBe('8 av 15 rätt!')
    for (let c = 0; c <= BLIXT_UNTIMED_COUNT; c++) {
      const title = blixtScore(c, BLIXT_UNTIMED_COUNT)
      expect(recordingOf(`${title} ${BATTLE.almost} ${BLIXT.near(BLIXT_UNTIMED_PASS)}`), title).not.toBeNull()
      expect(recordingOf(`${title} ${BLIXT.opened}`), title).not.toBeNull()
    }
    for (let c = 0; c <= 30; c++) {
      expect(recordingOf(`${BLIXT.minute(c)} ${BLIXT.again}`)).toHaveLength(2)
      if (c > 0) expect(recordingOf(`${BLIXT.record(c)} ${BLIXT.opened}`)).toHaveLength(2)
      if (c < BLIXT_DEFAULT_TARGET) expect(recordingOf(`${BLIXT.minute(c)} ${BLIXT.left(BLIXT_DEFAULT_TARGET - c, BLIXT_DEFAULT_TARGET)}`)).toHaveLength(3)
    }
    expect(recordingOf(`${TIME_UP.title} ${TIME_UP.text} ${TIME_UP.bye}`)).toHaveLength(3)
    expect(recordingOf(`${TIME_UP.title} ${TIME_UP.text} ${TIME_UP.bye} ${TIME_UP.ask} ${TIME_UP.more}`)).toHaveLength(5)
  })

  it('bossens tur i förskoleklass är inläst tillsammans med frågan', () => {
    let n = 0
    const missing: string[] = []
    for (const m of MOMENTS.filter((x) => x.year === 'F')) {
      for (let seed = 1; seed <= 150; seed++) {
        const t = generateTask(m.generatorId!, ((seed % 7) + 1) as DifficultyLevel, seed * 15_485_863)
        const said = bossAnswer(t)
        if (!said) continue
        n++
        const text = `${bossTurnSpeech({ worldId: m.worldId, said, turn: seed })} ${t.spokenPrompt ?? t.prompt}`
        if (!recordingOf(text)) missing.push(text)
      }
    }
    expect(n).toBeGreaterThan(200)
    expect(missing.length / n, missing.slice(0, 5).join(' | ')).toBeLessThan(0.01)
  })

  it('boden är inläst, och en väns namn bara när det är appens eget förslag', () => {
    expect(recordingOf(`${CAMP.goods('Månkudde', 'En mjuk plats under en broderad måne.')} ${CAMP.costs(60)} ${CAMP.have(140)}`)).toHaveLength(3)
    expect(recordingOf(`${CAMP.grown('Mossa', 'Ung')} ${CAMP.learned} Addition 0–10.`)).not.toBeNull()
    expect(recordingOf(`${CAMP.grown('Testvännen', 'Ung')} ${CAMP.learned}`)).toBeNull()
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
    expect(forReading('0,12 är inte 3/5, och 1/2 & 1,5 är inte 2 005 i (2, 5).')).toBe('noll komma tolv är inte tre femtedelar, och en halv och ett komma fem är inte tvåtusen fem i två, fem.')
    expect(forReading('135! 612, 3x, skala 1:1000')).toBe('etthundratrettiofem! sexhundratolv, tre x, skala ett till tusen')
    expect(forReading('Ssss … mitt nässsta steg! Hm. Fsss!')).toBe('⟦sːː⟧ … mitt nästa steg! ⟦hmː⟧. ⟦sːː⟧!')
    expect(toSpoken('3 · 4 = ?')).toBe('3 gånger 4 är lika med vad')
    expect(toSpoken('Vad är 3 + 4?. Bra! ⭐')).toBe('Vad är 3 plus 4? Bra!')
  })
})

import { describe, expect, it } from 'vitest'
import type { DifficultyLevel } from '../domain/types'
import { columnarAnswer, columnarLayout } from '../engine/columnar'
import { COLUMNAR_FROM_LEVEL } from './helpers'
import { generateTask } from './index'

/* Uppställningen (dec 2026): de fyra momenten lämnar en ColumnarSpec på rena
   sifferuppgifter från nivå 4. Uppställningens svar MÅSTE vara uppgiftens
   facit — annars rättas barnet mot två olika sanningar. */
const MOMENTS = ['add-sub-0-1000', 'skriftlig-mult', 'kort-division', 'decimal-rakna']
const LEVELS: DifficultyLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1)

describe('uppställning i generatorerna', () => {
  for (const id of MOMENTS) {
    it(`${id}: uppställningens svar är uppgiftens facit, bara från nivå ${COLUMNAR_FROM_LEVEL}`, () => {
      let withColumnar = 0
      for (const level of LEVELS) {
        for (const seed of SEEDS) {
          const task = generateTask(`gen.${id}`, level, seed)
          if (!task.columnar) continue
          withColumnar++
          expect(level, `${id} f${seed}: uppställning under nivå ${COLUMNAR_FROM_LEVEL}`).toBeGreaterThanOrEqual(COLUMNAR_FROM_LEVEL)
          if (task.answer.kind !== 'numeric') throw new Error(`${id}: uppställning kräver numeriskt svar`)
          expect(columnarAnswer(task.columnar), `${id} n${level} f${seed}`).toBeCloseTo(task.answer.value, 9)
          // Bygget får aldrig kasta, och rutnätet ska rymmas på en iPad.
          expect(columnarLayout(task.columnar).columns.length).toBeLessThanOrEqual(6)
          // En färdig uppställning ger bort räknesättet: aldrig på textuppgifter.
          expect(task.prompt, `${id} n${level} f${seed}: textuppgift fick uppställning`).toMatch(/^[\d,]+ [+−×/] [\d,]+ (= \?|— vad blir resten\?)$/)
        }
      }
      expect(withColumnar).toBeGreaterThan(100)
    })
  }

  it('övriga moment lämnas i fred', () => {
    for (const id of ['vaxling-0-100', 'add-sub-0-100', 'mult-div-stora', 'brak-rakna']) {
      for (const level of LEVELS) expect(generateTask(`gen.${id}`, level, 4711).columnar).toBeUndefined()
    }
  })
})

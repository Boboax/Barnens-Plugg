import { afterEach, describe, expect, it } from 'vitest'
import { allGeneratorIds } from '../generators'
import { resetNamePool } from '../generators/helpers'
import { exampleTasks } from './examples'

afterEach(() => resetNamePool())

describe('Pis exempel', () => {
  it('varje moment får två exempel och en uppgift tillsammans', () => {
    const short: string[] = []
    for (const id of allGeneratorIds()) {
      for (let start = 1; start <= 5; start++) {
        let seed = start * 1000
        if (exampleTasks(id, 3, () => seed++).length < 3) short.push(`${id} (frö ${start * 1000})`)
      }
    }
    expect(short).toEqual([])
  })

  it('samma fråga till olika bilder räknas som olika uppgifter', () => {
    let seed = 1
    const tasks = exampleTasks('gen.former-2d', 3, () => seed++)
    expect(tasks).toHaveLength(3)
    expect(new Set(tasks.map((t) => JSON.stringify([t.prompt, t.visual, t.answer]))).size).toBe(3)
  })
})

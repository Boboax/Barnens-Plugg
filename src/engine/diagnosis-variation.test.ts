import { describe, expect, it } from 'vitest'
import type { Task } from '../domain/types'
import { DIAGNOSIS_LEVEL, diagnosisBackbone, freshest, taskShape } from './diagnosis'
import { momentById } from '../domain/curriculum'
import { generateTask } from '../generators'
import { taskKey } from './session'

describe('variationen i "Vi lär känna varandra"', () => {
  const run = (momentId: string, vary: boolean): string[] => {
    let seed = 1
    const make = (): Task => generateTask(momentById(momentId).generatorId!, DIAGNOSIS_LEVEL, seed++)
    const seen: string[] = []
    for (let i = 0; i < 6; i++) seen.push(taskKey(vary ? freshest(make, seen) : make()))
    return seen
  }

  it('upprepar aldrig samma uppgift när momentet har fler', () => {
    for (const id of diagnosisBackbone()) {
      const keys = run(id, true)
      expect(new Set(keys).size, id).toBeGreaterThanOrEqual(new Set(run(id, false)).size)
    }
  })

  it('ger fler olika frågeformer än slumpen gör', () => {
    const shapes = (vary: boolean): number => diagnosisBackbone()
      .reduce((sum, id) => sum + new Set(run(id, vary).map(taskShape)).size, 0)
    expect(shapes(true)).toBeGreaterThan(shapes(false))
  })
})

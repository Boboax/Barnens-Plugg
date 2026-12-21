import { MOMENTS } from '../domain/curriculum'
import type { SchoolYear, Task } from '../domain/types'
import { generateTask, hasGenerator } from '../generators'

/** "Prova en uppgift" före uppsättningen: tre uppgifter spridda över
    årskursens moment, på dess enklare halva. Inget sparas — det finns ännu
    inget barn att spara på. Samma generatorer som i övningspassen. */
export function trialTasks(year: SchoolYear, seed: number): Task[] {
  const moments = MOMENTS.filter((m) => m.year === year && hasGenerator(m.generatorId))
  const n = Math.min(3, moments.length)
  return Array.from({ length: n }, (_, i) => {
    const m = moments[Math.floor((i * moments.length) / n)]
    return generateTask(m.generatorId!, 3, seed + i)
  })
}

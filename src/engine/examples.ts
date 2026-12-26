import type { DifficultyLevel, Task } from '../domain/types'
import { generateTask } from '../generators'
import { freshSeed } from '../generators/rng'

/* Pis exempel inför ett nytt moment ("Pi visar först"): två som Pi löser
   och en som barnet gör tillsammans med Pi. Låg nivå (2–3) och olika
   uppgifter: det ska vara enkelt och tydligt, inte en prövning. */

/** Frågan räcker inte för att skilja uppgifter åt: "Vad är klockan?" och
    "Vad heter formen?" har samma fråga till olika bilder. När bara frågan
    jämfördes fick de momenten ett enda exempel och ingen uppgift tillsammans. */
const fingerprint = (task: Task): string => JSON.stringify([task.prompt, task.visual, task.answer])

export function exampleTasks(generatorId: string, count: number, seed: () => number = freshSeed): Task[] {
  const out: Task[] = []
  const seen = new Set<string>()
  for (let i = 0; i < 30 && out.length < count; i++) {
    const task = generateTask(generatorId, (2 + (out.length % 2)) as DifficultyLevel, seed())
    const print = fingerprint(task)
    if (seen.has(print)) continue
    seen.add(print)
    out.push(task)
  }
  return out
}

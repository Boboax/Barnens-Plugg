import { useState } from 'react'
import type { SchoolYear } from '../../domain/types'
import { trialTasks } from '../../engine/trial'
import { freshSeed } from '../../generators/rng'
import { TaskRunner } from './TaskRunner'

/* "Prova en uppgift" före PIN-koden (dec 2026): en inbjuden förälder ska
   kunna se vad appen är innan den sätts upp. Tre uppgifter med ledtrådar och
   förklaringar som i ett riktigt pass. Inget bokförs — inget barn finns. */

const YEARS: SchoolYear[] = ['F', '1', '2', '3', '4', '5', '6']

export function TrialRun({ onClose }: { onClose(): void }) {
  const [run, setRun] = useState<{ year: SchoolYear; seed: number }>()
  const [index, setIndex] = useState(0)
  const [tasks, setTasks] = useState<ReturnType<typeof trialTasks>>([])
  const start = (year: SchoolYear): void => {
    const seed = freshSeed()
    setTasks(trialTasks(year, seed)); setIndex(0); setRun({ year, seed })
  }

  if (run && index < tasks.length) {
    return (
      <div className="screen-fade" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 'calc(10px + env(safe-area-inset-top)) 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <button className="chip" onClick={onClose}>✕ Avsluta</button>
          <span className="chip" style={{ color: '#EADFC6' }}>Prov, uppgift {index + 1} av {tasks.length}</span>
        </div>
        <TaskRunner key={`${run.seed}-${index}`} task={tasks[index]} mode="ovning" onComplete={() => { /* sparas inte */ }} onNext={() => setIndex(index + 1)} />
      </div>
    )
  }

  return (
    <div className="screen-fade" style={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'safe center', gap: 14, padding: 24, textAlign: 'center' }}>
      <h2 style={{ fontSize: 25, fontWeight: 900, margin: 0 }}>{run ? 'Så här räknar barnen' : 'Vilken årskurs vill du prova?'}</h2>
      <p style={{ margin: 0, maxWidth: 460, fontWeight: 700, color: '#5B5346', lineHeight: 1.5 }}>
        {run
          ? 'I appen anpassas uppgifterna efter varje barn, med filmer, en karta att utforska och en rapport till dig. Inget från provet är sparat.'
          : 'Tre uppgifter, med samma ledtrådar och förklaringar som barnen får.'}
      </p>
      {run && <button className="btn btn-primary" onClick={onClose}>Klar</button>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 520 }}>
        {YEARS.map((y) => (
          <button key={y} className="btn btn-quiet" onClick={() => start(y)}>{y === 'F' ? 'Förskoleklass' : `Åk ${y}`}</button>
        ))}
      </div>
      {!run && <button className="chip" onClick={onClose}>Tillbaka</button>}
    </div>
  )
}

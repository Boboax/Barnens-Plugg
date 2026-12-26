import { grantWork, WORK_WATCH_S } from '../workPulse'
import { useEffect, useMemo, useState } from 'react'
import type { DifficultyLevel, Task } from '../../domain/types'
import { momentById } from '../../domain/curriculum'
import { momentIntro } from '../../domain/intros'
import { NEW_ADVENTURE } from '../../domain/spoken-lines'
import { generateTask } from '../../generators'
import { freshSeed } from '../../generators/rng'
import { prewarmSpeak, speak, stopSpeaking, ttsAvailable } from '../../tts'
import { useStore } from '../store'
import { useReadAloud } from '../useReadAloud'
import { Pi } from './Pi'
import { Icon } from './Icon'
import { TaskVisualView } from './TaskVisualView'
import { TaskRunner } from './TaskRunner'
import { LessonPlayer, hasLesson } from './lessons/LessonPlayer'

/* ============================================================
   "Pi visar först" — introduktionen till ett nytt moment.

   Tre steg, "jag gör – vi gör – du gör" (granskningen okt 2026):
   1. IDÉN: ett handskrivet begreppskort (domain/intros.ts) med en fast
      bild — VAD begreppet är, inte bara hur man räknar. För de yngsta
      läses det upp automatiskt; de läser inte flytande.
   2. JAG GÖR: två lösta exempel (worked examples) med förklaringen och,
      där det finns, lösningsbilden (tallinjehopp).
   3. VI GÖR: en uppgift barnet löser själv med Pis hjälp — ledtrådssteget
      finns kvar, och svaret bokförs ALDRIG (introduktionen är ingen
      prövning och ska inte påverka barnets nivå).
   För de svåraste begreppen (bråk, procent, vinklar, ekvationer …) är
   idésteget en animerad minilektion i stället för det fasta kortet —
   barnet ser idén hända, med berättarröst (domain/lessons.ts).
   Därefter "du gör" i passet. Äldre barn (åk 4+) kan hoppa över med
   "Jag kan redan" — en tioåring ska inte tvingas genom det självklara.
   ============================================================ */

const EXAMPLE_COUNT = 2
type Stage = 'idea' | 'examples' | 'together'

const formatAnswer = (task: Task): string =>
  task.answer.kind === 'numeric'
    ? `${String(task.answer.value).replace('.', ',').replace('-', '−')}${task.answer.unit ? ` ${task.answer.unit}` : ''}`
    : task.answer.choices.find((c) => c.correct)?.text ?? ''

export function PiVisar({ momentId, onDone, onSkip = onDone }: { momentId: string; onDone(): void; onSkip?(): void }) {
  const { activeChild } = useStore()
  const year = activeChild?.schoolYear ?? '3'
  const youngest = year === 'F' || year === '1'
  const canSkip = year === '4' || year === '5' || year === '6'
  const moment = momentById(momentId)
  const intro = momentIntro(momentId)
  const lesson = hasLesson(momentId)

  // Exempel + "vi gör"-uppgift: låg nivå (2–3) och olika uppgifter — det
  // ska vara enkelt och tydligt, inte en prövning.
  const tasks = useMemo<Task[]>(() => {
    if (!moment.generatorId) return []
    const out: Task[] = []
    const seen = new Set<string>()
    for (let i = 0; i < 20 && out.length < EXAMPLE_COUNT + 1; i++) {
      const task = generateTask(moment.generatorId, (2 + (out.length % 2)) as DifficultyLevel, freshSeed())
      if (!seen.has(task.prompt)) {
        seen.add(task.prompt)
        out.push(task)
      }
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentId])
  const examples = tasks.slice(0, EXAMPLE_COUNT)
  const together = tasks[EXAMPLE_COUNT]

  const [stage, setStage] = useState<Stage>(intro || lesson ? 'idea' : 'examples')
  const [step, setStep] = useState(0)
  // Varje nytt exempel/steg i genomgången räknas som arbete en stund
  // (workPulse.ts) — genomgången ska inte stoppa klockan, men kan inte stå
  // och ticka heller.
  useEffect(() => { grantWork(WORK_WATCH_S) }, [stage, step])

  // Kantfall: moment utan generator kan inte visas — hoppa över introt.
  useEffect(() => {
    if (examples.length === 0) onDone()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examples.length])

  // Idékortet läses upp av sig självt för de yngsta (förskoleklass, åk 1).
  const ideaSpoken = intro ? `Nytt äventyr: ${moment.title}. ${youngest && intro.say ? intro.say : intro.idea}` : ''
  useEffect(() => {
    // Filmen har egen berättarröst — läs inte upp kortet ovanpå den.
    if (stage !== 'idea' || !intro || lesson) return
    prewarmSpeak(ideaSpoken)
    if (!youngest || !ttsAvailable()) return
    const t = window.setTimeout(() => speak(ideaSpoken), 600)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])
  // Filmen startar på barnets tryck, så den som inte läser måste få höra det.
  useReadAloud(NEW_ADVENTURE, stage === 'idea' && lesson && youngest)
  const shown = stage === 'examples' ? examples[step] : undefined
  useReadAloud(shown ? `${shown.spokenPrompt ?? shown.prompt}. ${shown.explanation}` : '', shown !== undefined && youngest)
  useEffect(() => () => stopSpeaking(), [])

  // Molnrösten: förvärm exemplets uppläsning så knappen svarar direkt.
  useEffect(() => {
    const t = examples[step]
    if (stage === 'examples' && t) prewarmSpeak(`${t.spokenPrompt ?? t.prompt}. ${t.explanation}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, step])

  if (examples.length === 0) return null

  const bubble = stage === 'idea' && lesson
    ? <>Nytt äventyr: <strong>{moment.title}</strong>! Tryck på ▶ så visar jag en liten film.</>
    : stage === 'idea'
    ? <>Nytt äventyr: <strong>{moment.title}</strong>! Först berättar jag vad det handlar om.</>
    : stage === 'examples'
      ? <>{step === 0 ? 'Nu visar jag två exempel' : 'Ett exempel till'} — titta hur jag tänker.</>
      : <>Nu gör vi en <strong>tillsammans</strong>. Du svarar — jag hjälper dig om det behövs!</>

  const skip = canSkip && stage !== 'together' && (
    <button className="chip" onClick={() => { stopSpeaking(); onSkip() }}>Jag kan redan ▶</button>
  )

  if (stage === 'together' && together) {
    return (
      <div className="screen-fade" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <PiBubble>{bubble}</PiBubble>
        {/* Samma uppgiftsvy som i passet, men svaret bokförs inte (onComplete gör inget). */}
        <TaskRunner task={together} mode="ovning" withScratch={false} onComplete={() => undefined} onNext={onDone} />
      </div>
    )
  }

  const task = examples[step]
  return (
    // Egen scroll, samma mönster som TaskRunner: body scrollar aldrig, så ett
    // högt exempel (graf + svar + förklaring på iPad) klippte annars bort
    // knappen vidare — barnet kom inte vidare (förälderns foto, okt 2026).
    // margin:auto på innerdiven centrerar kort innehåll; justifyContent:center
    // hade gjort toppen oåtkomlig vid overflow.
    <div className="screen-fade" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{
      flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch',
      display: 'flex', flexDirection: 'column',
    }}>
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 'clamp(6px, 1.6vh, 14px)', padding: '4px 20px 8px', margin: 'auto', width: '100%',
    }}>
      <PiBubble>{bubble}</PiBubble>

      {stage === 'idea' && lesson ? (
        <div className="card" style={{ maxWidth: 600, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
          <span className="chip" style={{ color: '#EADFC6' }}>Idén</span>
          <LessonPlayer momentId={momentId} />
        </div>
      ) : stage === 'idea' && intro ? (
        <div className="card" style={{ maxWidth: 560, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '18px 20px' }}>
          <span className="chip" style={{ color: '#EADFC6' }}>Idén</span>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <p style={{ fontSize: 20, fontWeight: 800, textAlign: 'center', margin: 0, lineHeight: 1.45, color: 'var(--ink)' }}>
              {intro.idea}
            </p>
            {ttsAvailable() && (
              <button className="chip" onClick={() => speak(ideaSpoken)} aria-label="Läs upp"><Icon name="ljud" size={16} /></button>
            )}
          </div>
          {intro.visual && intro.visual.kind !== 'ingen' && <TaskVisualView visual={intro.visual} />}
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 560, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '18px 20px' }}>
          <span className="chip" style={{ color: '#EADFC6' }}>Exempel {step + 1} av {examples.length}</span>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <p style={{ fontSize: task.prompt.length > 60 ? 18 : 24, fontWeight: 900, textAlign: 'center', margin: 0, lineHeight: 1.4 }}>
              {task.prompt}
            </p>
            {ttsAvailable() && (
              <button className="chip" onClick={() => speak(`${task.spokenPrompt ?? task.prompt}. ${task.explanation}`)} aria-label="Läs upp"><Icon name="ljud" size={16} /></button>
            )}
          </div>
          <TaskVisualView visual={task.visual} guide={task.visual.kind === 'tiobas' ? 'rakna' : undefined} />
          <div className="pop" style={{
            fontSize: 26, fontWeight: 900, color: 'var(--mint)',
            border: '3px solid var(--mint)', borderRadius: 14, padding: '4px 22px', background: 'var(--card)',
          }}>{formatAnswer(task)}</div>
          {/* Pi visar vägen: tallinjehoppen växer fram ett i taget. */}
          {task.solution && <TaskVisualView key={`sol-${step}`} visual={task.solution} />}
          <p style={{
            margin: 0, fontSize: 15, fontWeight: 700, textAlign: 'center', maxWidth: 460,
            background: '#FFF8E6', border: '2px solid #F2E3B8', borderRadius: 12, padding: '10px 14px', color: 'var(--sun-ink)',
          }}>Pi tänker: {task.explanation}</p>
        </div>
      )}

    </div>
    </div>

      {/* Egen rad under rullytan: alltid synlig, och aldrig ovanpå filmens
          egna knappar (de täcktes på liggande iPad, granskning dec 2026). */}
      <div style={{
        display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center',
        flexShrink: 0, alignSelf: 'center', padding: '8px 14px', borderRadius: 16,
        background: 'rgba(251, 244, 226, .92)', boxShadow: '0 -2px 10px rgba(0,0,0,.12)',
      }}>
        {stage === 'idea' ? (
          <button className="btn btn-primary" onClick={() => { stopSpeaking(); setStage('examples') }}>Visa ett exempel ▶</button>
        ) : step + 1 < examples.length ? (
          <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Visa ett exempel till ▶</button>
        ) : together ? (
          <button className="btn btn-ok" onClick={() => setStage('together')}>Nu gör vi en tillsammans! ▶</button>
        ) : (
          <button className="btn btn-ok" onClick={onDone}>Nu provar jag själv!</button>
        )}
        {skip}
      </div>
    </div>
  )
}

function PiBubble({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'center' }}>
      <Pi mood="glad" size={64} />
      <div style={{
        background: 'var(--card)', border: '2px solid var(--line)', borderRadius: 16,
        borderBottomLeftRadius: 4, padding: '10px 16px', maxWidth: 420, fontWeight: 700, fontSize: 15,
        color: 'var(--ink)',
      }}>{children}</div>
    </div>
  )
}

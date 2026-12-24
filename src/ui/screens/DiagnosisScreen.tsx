import { useEffect, useMemo, useRef, useState } from 'react'
import { nextDiagnosisTask, diagnosisBackbone, searchState, DIAGNOSIS_MAX_MS } from '../../engine/diagnosis'
import { taskKey } from '../../engine/session'
import { speak, stopSpeaking, ttsAvailable } from '../../tts'
import { DarkRealmStrip, RealmDark, RealmLit } from '../components/DarkRealm'
import { HeroPicker } from '../components/HeroPicker'
import { Icon } from '../components/Icon'
import { Pi } from '../components/Pi'
import { TaskRunner, type TaskResult } from '../components/TaskRunner'
import { useStore } from '../store'
import { needsReadAloud, useReadAloud } from '../useReadAloud'

/* ============================================================
   Startdiagnosen — "Vi lär känna varandra".

   Inga rätt/fel visas. Adaptiv trappstegsmetod (staircase) i bakgrunden:
   börjar lätt, blir svårare tills barnets tak hittas. Ett sammanhängande
   pass med mjuk 10-minuters-gräns — ingen fast provmängd.
   ============================================================ */

export function DiagnosisScreen() {
  const store = useStore()
  const child = store.activeChild
  const [started, setStarted] = useState(false)
  const [heroSkipped, setHeroSkipped] = useState(false)
  const [passDone, setPassDone] = useState(false)
  const startRef = useRef(Date.now())

  // Uppgiften genereras EN gång per prob och ligger sedan stilla.
  // (Utan memo skulle varje omritning — t.ex. tidräknarens tick — dra ett
  // nytt frö och byta siffror mitt framför barnet.)
  const probeCount = child?.diagnosis.probes.length ?? 0
  const seenRef = useRef<string[]>([])
  const next = useMemo(
    () => (child && !child.diagnosis.done ? nextDiagnosisTask(child, seenRef.current) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [child?.id, probeCount, child?.diagnosis.done],
  )

  // Kantfall: sökningen konvergerade i ett tidigare (avbrutet) pass.
  const strandedConverged = Boolean(child && !child.diagnosis.done && next === null && !passDone)
  useEffect(() => {
    if (strandedConverged) {
      store.finishDiagnosisPass(true)
      setPassDone(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strandedConverged])

  if (!child) return null
  const { diagnosis } = child

  if (diagnosis.done && !passDone) {
    return (
      <Card>
        <Pi mood="hejar" size={100} />
        <h2 style={h2}>Nu känner jag dig, {child.name}!</h2>
        <p style={p}>Jag vet precis var vi ska börja. Kom så drar vi ut på äventyret i Matteriket!</p>
        <button className="btn btn-primary" onClick={() => store.go('home')}>Till kartan ▶</button>
      </Card>
    )
  }

  if (passDone) {
    return (
      <Card>
        <ReadAloud text="Du tände hela riket! Nu känner jag dig, och jag vet var vi ska börja. Tryck på knappen, så går vi till kartan." on={needsReadAloud(child.schoolYear)} />
        <RealmLit hero={child.hero} />
        <h2 style={h2}>Du tände hela riket, {child.name}!</h2>
        <p style={p}>Nu känner jag dig, och jag vet var vi ska börja.</p>
        <button className="btn btn-primary" onClick={() => store.go('home')}>Till kartan ▶</button>
      </Card>
    )
  }

  // Nytt barn utan figur: välj hjälte först (se HeroPicker). Har föräldern
  // redan valt en, eller är diagnosen påbörjad, frågar vi inte.
  if (!started && !child.hero && !heroSkipped && probeCount === 0) {
    return (
      <HeroPicker
        name={child.name} readAloud={needsReadAloud(child.schoolYear)}
        onPick={(hero) => store.updateChild(child.id, { hero })}
        onSkip={() => setHeroSkipped(true)}
      />
    )
  }

  if (!started) {
    return (
      <Card>
        <ReadAloud text={probeCount > 0 ? RESUME_SPOKEN : INTRO_SPOKEN} on={needsReadAloud(child.schoolYear)} />
        {probeCount > 0
          ? <div style={{ display: 'flex', width: 'min(560px, 88vw)' }}><DarkRealmStrip progress={Math.min(0.92, probeCount / 22)} hero={child.hero} /></div>
          : <RealmDark hero={child.hero} />}
        <h2 style={h2}>{probeCount > 0 ? `Välkommen tillbaka, ${child.name}!` : `Hej ${child.name}! Jag är Pi.`}</h2>
        <p style={p}>
          {/* Efter en paus: utan det här ser det ut som att allt är borta. */}
          {probeCount > 0 ? <>Ljusen du tände lyser än, och vi fortsätter där du var. Varje kluring tänder en bit till, vad du än svarar! </> : <>
          Alla ljus i riket har slocknat. Varje kluring du provar tänder en bit till,
          vad du än svarar! </>}Är något helt nytt trycker du på <strong>Det här är nytt för mig</strong>.
        </p>
        {/* Ett förskolebarn kan inte läsa texten själv. */}
        {ttsAvailable() && (
          <button className="chip" style={{ minHeight: 44 }} onClick={() => speak(probeCount > 0 ? RESUME_SPOKEN : INTRO_SPOKEN)}><Icon name="ljud" size={20} /> Lyssna</button>
        )}
        <button className="btn btn-primary" onClick={() => { stopSpeaking(); startRef.current = Date.now(); setStarted(true) }}>Nu kör vi! ▶</button>
      </Card>
    )
  }

  if (!next) return null // hanteras av useMemo ovan

  /** Utan resultat: barnet tryckte "Det här är nytt för mig". */
  const handleComplete = (result?: TaskResult): void => {
    const correct = result?.correct ?? false
    seenRef.current = [...seenRef.current, taskKey(next.task)]
    store.recordAnswer(next.task, correct, result?.elapsedMs ?? 0, 'diagnos', result?.given, result?.scratchPng)
    store.recordDiagnosisProbe(next.momentId, next.task.ref.level, correct)
    // Avgör lokalt om diagnosen är klar (profilen uppdateras asynkront):
    // taket hittat (tillräckligt många vändpunkter) ELLER den mjuka tidsgränsen.
    const probes = [...child.diagnosis.probes, { momentId: next.momentId, correct, level: next.task.ref.level }]
    const s = searchState({ ...child.diagnosis, probes }, diagnosisBackbone(), child.schoolYear)
    const timeUp = Date.now() - startRef.current >= DIAGNOSIS_MAX_MS
    if (s.converged || timeUp) {
      store.finishDiagnosisPass(s.converged)
      setPassDone(true)
    }
    // annars: nästa prob räknas fram automatiskt när probeCount ändras.
  }

  // Vänlig, neutral framdriftskänsla (avslöjar aldrig rätt/fel). Ökar med
  // antalet frågor men taket 92 % så den inte ser "klar" ut i förtid.
  const progress = Math.min(0.92, probeCount / 22)

  return (
    // height (inte minHeight): höjdbegränsad rot krävs för att TaskRunners
    // egen scroll ska greppa vid höga uppgifter — body scrollar aldrig.
    <div className="screen-fade" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 'calc(10px + env(safe-area-inset-top)) 16px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <button className="chip" onClick={store.leaveChild}>✕ Paus</button>
        <DarkRealmStrip progress={progress} hero={child.hero} say={LIT[probeCount]} />
        {/* Utan den här vägen måste ett barn gissa på det som är nytt, och en
            gissning som råkar bli rätt placerar det för högt. Räknas precis
            som ett fel svar, men visar aldrig att det är det. */}
        <button className="chip" style={{ minHeight: 44, flex: 'none' }} onClick={() => handleComplete()}>Det här är nytt för mig</button>
      </div>
      <TaskRunner
        key={`${probeCount}-${next.task.ref.seed}`}
        task={next.task}
        mode="diagnos"
        onComplete={handleComplete}
      />
    </div>
  )
}

/** Pi ropar till när en ny trakt tänds: efter ANTAL kluringar, aldrig efter
    rätt svar (se DarkRealm.tsx). Platserna följer kartan från vänster. */
const LIT: Readonly<Record<number, string>> = {
  2: 'Ser du? Det ljusnar!', 5: 'Titta, dalen lyser!', 10: 'Nu lyser skogen!', 15: 'Hamnen är tänd!', 20: 'Till och med öknen lyser!',
}

/** Utan barnets namn: med molnröst skulle det annars skickas iväg. */
const RESUME_SPOKEN = 'Välkommen tillbaka! Ljusen du tände lyser än, och vi fortsätter där du var. Varje kluring tänder en bit till, vad du än svarar!'
const INTRO_SPOKEN = 'Hej! Jag är Pi. Alla ljus i riket har slocknat. Varje kluring du provar tänder en bit till, vad du än svarar! '
  + 'Är något helt nytt för dig, tryck på knappen längst upp till höger. Det är precis som det ska.'

function ReadAloud({ text, on }: { text: string; on: boolean }) {
  useReadAloud(text, on)
  return null
}

const h2: React.CSSProperties = { fontSize: 26, fontWeight: 900, margin: 0, textAlign: 'center' }
const p: React.CSSProperties = { color: 'var(--muted)', fontWeight: 700, maxWidth: 440, margin: 0, textAlign: 'center' }

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 14, padding: 30,
      background: 'radial-gradient(circle at 50% 12%, #FFEFC9 0%, var(--bg) 60%)',
    }}>{children}</div>
  )
}

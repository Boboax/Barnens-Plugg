import { MissedList, type MissedTask } from '../components/MissedList'
import { useEffect, useRef, useState } from 'react'
import type { Task } from '../../domain/types'
import { momentById } from '../../domain/curriculum'
import {
  BLIXT_GATE, BLIXT_SECONDS, BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS,
  blixtConfig, blixtTarget, blixtTask, blixtTimed,
} from '../../engine/blixt'
import { sfx } from '../../sound'
import { fireConfetti } from '../fx/confetti'
import { JourneyStrip } from '../components/JourneyStrip'
import { Keypad } from '../components/Keypad'
import { Pi } from '../components/Pi'
import { Icon } from '../components/Icon'
import { useStore } from '../store'
import { BATTLE, BLIXT, blixtScore } from '../../domain/spoken-lines'
import { needsReadAloud, useReadAloud } from '../useReadAloud'

/* ============================================================
   Blixtpasset — flyt-träning, nu en KRAV-grind (måste klaras för
   att gå vidare), men aldrig straffande: obegränsade omförsök.

   Från åk 1: skolans minuttest (60 s, synlig klocka).
   FK: ingen synlig klocka — en liten mängd frågor, "gör så snabbt
   du kan". Tiden mäts i det tysta (för föräldern), barnet ser den ej.
   ============================================================ */

type Phase = 'intro' | 'running' | 'done'

export function BlixtScreen() {
  const store = useStore()
  const child = store.activeChild
  const kind = store.blixtKind
  const [phase, setPhase] = useState<Phase>('intro')
  const [task, setTask] = useState<Task | null>(null)
  const [value, setValue] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(BLIXT_SECONDS)
  const [correct, setCorrect] = useState(0)
  const [missed, setMissed] = useState<MissedTask[]>([])
  const [attempted, setAttempted] = useState(0)
  const [flash, setFlash] = useState<'ratt' | 'fel' | null>(null)
  const taskStartedAt = useRef(Date.now())
  const roundStartedAt = useRef(Date.now())
  const resultSaved = useRef(false)
  const clearedBefore = useRef(false)
  // Rekordet FÖRE rundan — profilen uppdateras när resultatet sparas.
  const bestBefore = useRef(0)

  // Tidssatt för åk 1+; FK kör utan klocka (fast antal frågor).
  const timed = child ? blixtTimed(child.schoolYear) : true

  // Nedräkning (bara i tidssatt läge).
  useEffect(() => {
    if (phase !== 'running' || !timed) return
    const interval = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) { window.clearInterval(interval); setPhase('done'); return 0 }
        if (s <= 6) sfx.tick()
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [phase, timed])

  // Spara resultatet exakt en gång när rundan är slut — och fira om klarat.
  useEffect(() => {
    if (phase === 'done' && kind && !resultSaved.current) {
      resultSaved.current = true
      const cleared = timed
        ? correct >= blixtTarget(kind, store.household.blixtTargets)
        : correct >= BLIXT_UNTIMED_PASS
      const elapsedMs = Date.now() - roundStartedAt.current
      const newRecord = correct > bestBefore.current
      store.recordBlixtResult(kind, correct, cleared, timed ? undefined : elapsedMs)
      // En spelad blixtrunda räknas som dagens träning för Kvällslägret,
      // klarad eller ej — barn bakom blixtgrinden kan annars följa gula
      // knappen en hel kväll utan att vännen någonsin dyker upp.
      store.completePetPractice(1, 1, momentById(BLIXT_GATE[kind]).worldId)
      // Personligt rekord firas ALLTID — även under målet (självförbättring,
      // aldrig jämförelse). Förr fick "NYTT REKORD!" ett ledset ljud när målet
      // missades — text och ljud krockade.
      if (cleared) { sfx.rekord(); fireConfetti({ count: 110 }) }
      else if (newRecord && correct > 0) { sfx.rekord(); fireConfetti({ count: 70, power: 0.85 }) }
      else { sfx.ratt() }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Rutornas text, också i den form den läses upp för den som inte läser.
  const target = kind ? blixtTarget(kind, store.household.blixtTargets) : 0
  const cleared = timed ? correct >= target : correct >= BLIXT_UNTIMED_PASS
  const newlyOpened = cleared && !clearedBefore.current
  const introText = timed ? BLIXT.introTimed : BLIXT.introUntimed(BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS)
  const doneTitle = timed
    // Jämför mot rekordet FÖRE rundan — profilen är redan uppdaterad här.
    ? correct > bestBefore.current ? BLIXT.record(correct) : BLIXT.minute(correct)
    : blixtScore(correct, attempted)
  const doneText = cleared
    ? newlyOpened ? BLIXT.opened : BLIXT.again
    : timed
      ? BLIXT.left(Math.max(0, target - correct), target)
      : `${correct * 2 >= BLIXT_UNTIMED_PASS ? `${BATTLE.almost} ` : ''}${BLIXT.near(BLIXT_UNTIMED_PASS)}`
  const spoken = phase === 'intro' ? introText : phase === 'done' ? `${doneTitle} ${doneText}` : ''
  // Slutrutan väntar in ljudet och konfettin.
  useReadAloud(spoken, needsReadAloud(child?.schoolYear) && kind !== undefined && spoken !== '', phase === 'done' ? 1200 : 600)

  if (!child || !kind) return null
  const cfg = blixtConfig(kind)
  const worldId = momentById(cfg.unlockMomentId).worldId
  const previousBest = child.blixt?.[kind]?.best ?? 0
  const alreadyCleared = child.blixt?.[kind]?.cleared ?? false

  const start = (): void => {
    // Omförsök räknas som en NY omgång: inget nytt startas när dagens tid är
    // slut. Första starten (från introt) släpps igenom — barnet är redan inne.
    if (phase !== 'intro' && store.outOfTime()) return
    clearedBefore.current = child.blixt?.[kind]?.cleared ?? false
    bestBefore.current = child.blixt?.[kind]?.best ?? 0
    resultSaved.current = false
    sfx.whoosh()
    setPhase('running')
    setCorrect(0)
    setAttempted(0)
    setMissed([])
    setSecondsLeft(BLIXT_SECONDS)
    setValue('')
    setTask(blixtTask(kind, child))
    taskStartedAt.current = Date.now()
    roundStartedAt.current = Date.now()
  }

  // Ref-vakt mot dubbeltryck: state hinner inte uppdateras mellan två snabba
  // tryck i samma frame — ivrig dubbelknackning gav annars dubbla svar.
  const submitting = useRef(false)
  const submit = (): void => {
    if (!task || task.answer.kind !== 'numeric' || value === '' || submitting.current) return
    submitting.current = true
    window.setTimeout(() => { submitting.current = false }, 150)
    const given = Number(value.replace('−', '-').replace(',', '.'))
    const isCorrect = Math.abs(given - task.answer.value) < 1e-9
    store.recordAnswer(task, isCorrect, Date.now() - taskStartedAt.current, 'blixt', given)
    const nextAttempted = attempted + 1
    setCorrect((n) => n + (isCorrect ? 1 : 0))
    if (!isCorrect) setMissed((l) => [...l, { ...task, given }])
    setAttempted(nextAttempted)
    setFlash(isCorrect ? 'ratt' : 'fel')
    if (isCorrect) sfx.blixtRatt()
    window.setTimeout(() => setFlash(null), 250)
    setValue('')
    // FK: rundan tar slut efter ett fast antal frågor (ingen klocka).
    if (!timed && nextAttempted >= BLIXT_UNTIMED_COUNT) { setPhase('done'); return }
    setTask(blixtTask(kind, child))
    taskStartedAt.current = Date.now()
  }

  if (phase === 'intro') {
    return (
      <Center worldId={worldId}>
        <Icon name="blixt" size={54} />
        <h2 style={h2}>Blixtpass: {cfg.title}</h2>
        <p style={pStyle}>
          {introText}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="pokal" size={14} /> Ditt rekord: {previousBest || '–'}</span>
          <span className="chip">{timed ? `Mål: ${target}` : `Klara: ${BLIXT_UNTIMED_PASS} av ${BLIXT_UNTIMED_COUNT}`}</span>
          {alreadyCleared && <span className="chip" style={{ color: 'var(--mint)' }}>✓ redan klarad</span>}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-quiet" onClick={() => store.go('home')}>← Tillbaka</button>
          <button className="btn btn-primary" onClick={start}>Kör!</button>
        </div>
      </Center>
    )
  }

  if (phase === 'done') {
    return (
      <Center worldId={worldId}>
        <Pi mood="hejar" size={100} />
        <h2 style={h2}>{doneTitle}</h2>
        <p style={pStyle}>{doneText}</p>
        <MissedList tasks={missed} />
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-quiet" onClick={() => store.go('home')}>Till kartan</button>
          {/* Texten säger "träna lite till": då ska knappen finnas här. */}
          {!cleared && <button className="btn btn-quiet" onClick={() => store.startSession(cfg.unlockMomentId, true)}>Träna lite till</button>}
          <button className="btn btn-primary" onClick={start}>{cleared ? 'En gång till!' : 'Försök igen!'}</button>
        </div>
      </Center>
    )
  }

  const progress = timed ? secondsLeft / BLIXT_SECONDS : attempted / BLIXT_UNTIMED_COUNT

  return (
    <div className="screen-fade" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'calc(12px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))', gap: 10,
      background: `radial-gradient(ellipse 82% 78% at 50% 56%, rgba(245,238,222,.92) 0%, rgba(245,238,222,.86) 45%, rgba(245,238,222,.4) 85%, rgba(244,236,218,.12) 100%), url(${import.meta.env.BASE_URL}art/world/${worldId}.webp) center / cover no-repeat` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', maxWidth: 620 }}>
        {/* Avbryt måste alltid finnas — FK-läget har ingen klocka som tar slut,
            så utan den kunde en 6-åring fastna i rundan. Inget straff: rundan
            räknas bara inte. */}
        <button className="chip" onClick={() => { sfx.klick(); store.go('home') }}>✕</button>
        <Icon name="blixt" size={20} />
        <div className="pbar" style={{ flex: 1, height: 14 }}>
          <i style={{ width: `${progress * 100}%`, background: timed && secondsLeft <= 10 ? 'var(--coral)' : 'var(--sun)', transition: timed ? 'width 1s linear' : 'width .2s' }} />
        </div>
        <span style={{ fontWeight: 900, fontSize: 20, fontVariantNumeric: 'tabular-nums', minWidth: 44, textAlign: 'right' }}>
          {timed ? `${secondsLeft}s` : `${attempted}/${BLIXT_UNTIMED_COUNT}`}
        </span>
      </div>
      {/* Sällskapet går mot målet: samma väg som i passen, inget nytt att vinna. */}
      <div style={{ width: '100%', maxWidth: 620 }}>
        <JourneyStrip child={child} worldId={worldId} progress={Math.min(1, timed ? correct / target : attempted / BLIXT_UNTIMED_COUNT)} cheer={correct} />
      </div>
      <div className="card" style={{ display: 'flex', gap: 14, fontWeight: 800, fontSize: 14, padding: '4px 14px' }}>
        <span>{correct} rätt</span>
        <span>{timed ? `mål ${target}` : `klara ${BLIXT_UNTIMED_PASS}`}</span>
        {previousBest > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="pokal" size={13} /> rekord {previousBest}</span>}
      </div>

      {/* width:100% — annars krymper kolumnen till svarsrutans bredd och
          Keypadens maxWidth (size="stor") nås aldrig (knapparna blir smala
          pelare). maxWidth håller den lagom bred och centrerad på iPad. */}
      <div style={{ flex: 1, width: '100%', maxWidth: 560, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        {/* Tal och svar på samma rad: staplade sköt de ner ✓ under kanten. */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '8px 20px' }}>
        <p style={{ fontSize: 48, fontWeight: 900, margin: 0, letterSpacing: 1, whiteSpace: 'nowrap' }}>{task?.prompt.replace(' = ?', ' =')}</p>
        <div style={{
          minWidth: 130, minHeight: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `3px dashed ${flash === 'ratt' ? 'var(--mint)' : flash === 'fel' ? 'var(--coral)' : 'var(--primary)'}`,
          borderRadius: 16, padding: '4px 20px', fontSize: 38, fontWeight: 900,
          color: 'var(--primary)', background: 'var(--card)', transition: 'border-color 0.15s',
        }}>{value || ' '}</div>
        </div>
        <Keypad value={value} onChange={setValue} onSubmit={submit} size="stor" />
      </div>
    </div>
  )
}

const h2: React.CSSProperties = { fontSize: 26, fontWeight: 900, margin: 0, textAlign: 'center' }
const pStyle: React.CSSProperties = { color: 'var(--muted)', fontWeight: 700, maxWidth: 440, margin: 0, textAlign: 'center' }

function Center({ children, worldId }: { children: React.ReactNode; worldId: string }) {
  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
      background: `linear-gradient(rgba(60,34,10,.12), rgba(60,34,10,.3)), url(${import.meta.env.BASE_URL}art/world/${worldId}.webp) center / cover no-repeat`,
    }}>
      {/* Texten på en egen platta: världsbilden är både ljus och mörk. */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '24px 30px', maxWidth: 600 }}>{children}</div>
    </div>
  )
}

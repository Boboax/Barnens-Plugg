import { suggestedBirthYear } from '../../engine/onboarding'
import { SELF_EXTRA_CHOICES, SELF_EXTRA_DEFAULT_MINUTES, selfExtraLimitMinutes } from '../../engine/selftime'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChildProfile, Household, SchoolYear } from '../../domain/types'
import { areaName, lastPracticed, missedCheck, supportNeeds, tonight, weeklyReport } from '../../engine/report'
import { CHECK_CORRECT_TO_WIN } from '../../engine/session'
import { DailyReport } from './DailyReport'
import { petSpecies } from '../../domain/pet-home'
import { LESSONS, sceneSpoken } from '../../domain/lessons'
import { rewardProgress } from '../../engine/rewards'
import { BLIXT_TESTS, blixtTarget, blixtTimed, BLIXT_UNTIMED_COUNT, BLIXT_UNTIMED_PASS } from '../../engine/blixt'
import { pingProvider } from '../../chat/providers'
import { CLOUD_VOICE, cloudAudioStored, cloudVoiceEnabled, setCloudVoiceEnabled, kickVoiceList, prepareCloudAudio, preferredVoiceURI, setPreferredVoice, speakSample, swedishVoices, ttsAvailable, PI_VOICES, piVoice, setPiVoice, voiceReport } from '../../tts'
import { CopyButton } from '../components/SetupHelp'
import { hashReadKey, newReadKey } from '../../engine/analysis-share'
import { daysSinceBackup, exportAnalysis, exportHousehold, importHousehold } from '../../storage/backup'
import {
  currentResetState, hashRecoveryAnswer, isLocked, loadResetState, registerWrong, resetResponseFor, saveResetState,
  type ResetState,
} from '../../storage/pinReset'
import { BELONING_ICONS, BelongIcon, isBelongIcon, HeroImg } from '../components/Icon'
import { HERO_KINDS, HEROES } from '../../domain/heroes'
import { KID_COLORS, nowISO, todayISO, useStore } from '../store'
import { weakMoments, type WeakReason } from '../../engine/retrain'
import { useAppUpdate } from '../useAppUpdate'
import { ParentGuide } from '../components/ParentGuide'
import { InvitePanel } from '../components/InvitePanel'
import { FeedbackCard, FirstWeeksNote, NewsArchive, ParentNotes } from '../components/ParentCards'
import { AiKeyHowTo, SyncHowTo } from '../components/SetupHelp'
import { momentById, YEAR_ORDER } from '../../domain/curriculum'
import { placement } from '../../engine/diagnosis'
import { blunderFor } from '../../domain/boss-blunders'
import { momentIntro } from '../../domain/intros'
import { worldById } from '../../domain/worlds'
import { blunderDay } from '../components/BlunderCard'
import { hasLesson } from '../components/lessons/LessonPlayer'
import { PiVisar } from '../components/PiVisar'
import { yearLabel } from '../../domain/guardians'

/* ============================================================
   Föräldraläget — sakligt och vuxet, inga spelelement.
   Flikar: Översikt · Barn & tid · Belöningar · Säkerhet
   ============================================================ */

type Tab = 'oversikt' | 'dagar' | 'barn' | 'beloningar' | 'sakerhet' | 'bjudin' | 'guide'

export function ParentScreen() {
  const store = useStore()
  return store.parentUnlocked ? <ParentInner /> : <PinGate />
}

/* ---------- PIN-grind ---------- */

function PinGate() {
  const store = useStore()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)
  const firstRun = !store.hasPin
  const hasRecovery = Boolean(store.household.pinRecovery)

  const submit = async (): Promise<void> => {
    if (pin.length < 4) return setError('Minst 4 siffror.')
    if (firstRun) {
      if (pin !== confirm) return setError('Koderna stämmer inte överens.')
      if (question.trim() && !answer.trim()) return setError('Skriv även svaret på kontrollfrågan.')
      // Kontrollfrågan sparas FÖRE koden: setPin låser upp och byter vy.
      // Tomma fält rör inte en redan sparad fråga (t.ex. efter återställning).
      if (question.trim() && answer.trim()) await store.setPinRecovery(question, answer)
      await store.setPin(pin)
    } else if (!(await store.tryUnlockParent(pin))) {
      setPin('')
      const wait = store.pinLockedMinutes()
      return setError(wait > 0 ? `För många försök. Vänta ${wait} min och prova igen — eller välj "Glömt koden?".` : 'Fel kod — prova igen.')
    }
  }

  if (forgot && !firstRun) return <ForgotPin onBack={() => setForgot(false)} />

  return (
    // height + egen scroll: body är fastnaglad, och med kontrollfrågans fält
    // får formuläret inte plats på en liten skärm med tangentbordet uppe.
    <div className="screen-fade" style={gateOuter}>
      <div style={gateInner}>
        <h2 style={{ fontSize: 24, fontWeight: 900, margin: 0 }}>🔒 Föräldraläge</h2>
        <p style={{ color: 'var(--muted)', fontWeight: 700, textAlign: 'center', maxWidth: 380, margin: 0 }}>
          {firstRun ? 'Välj en PIN-kod med 4–6 siffror. Den skyddar tidsgränser och rapporter från nyfikna barn. Hjälper du en annan familj? Låt dem välja koden själva.' : 'Ange din PIN-kod.'}
        </p>
        <input
          type="password" inputMode="numeric" autoFocus value={pin}
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !firstRun) void submit() }}
          style={inputStyle}
          placeholder="PIN-kod"
          aria-label="PIN-kod"
        />
        {firstRun && (
          <input
            type="password" inputMode="numeric" value={confirm}
            onChange={(e) => { setConfirm(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') void submit() }}
            style={inputStyle}
            placeholder="Upprepa"
            aria-label="Upprepa PIN-kod"
          />
        )}
        {firstRun && (
          <details style={{ maxWidth: 380, width: '100%', marginTop: 6 }}>
            <summary style={{ cursor: 'pointer', textAlign: 'center', fontWeight: 800, fontSize: 13.5, padding: '10px 0' }}>
              {hasRecovery ? 'Byt kontrollfråga (valfritt)' : 'Lägg till en kontrollfråga (valfritt, går att göra senare)'}
            </summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <p style={{ color: 'var(--muted)', fontWeight: 700, textAlign: 'center', maxWidth: 380, margin: 0, fontSize: 13.5 }}>
              {hasRecovery
                ? 'Din kontrollfråga finns kvar. Fyll i nedan bara om du vill byta den.'
                : 'Med den kan du själv återställa en glömd kod. Välj något barnen inte kan svaret på.'}
            </p>
            <input
              type="text" value={question} onChange={(e) => { setQuestion(e.target.value); setError('') }}
              style={textInputStyle} placeholder="Kontrollfråga" aria-label="Kontrollfråga" autoComplete="off"
            />
            <input
              type="text" value={answer} onChange={(e) => { setAnswer(e.target.value); setError('') }}
              style={textInputStyle} placeholder="Svar" aria-label="Svar på kontrollfrågan" autoComplete="off"
            />
          </div>
          </details>
        )}
        {error && <span style={{ color: 'var(--err)', fontWeight: 700, fontSize: 14 }}>{error}</span>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-quiet" onClick={() => store.go('profiles')}>Avbryt</button>
          <button className="btn btn-primary" onClick={() => void submit()}>{firstRun ? 'Spara kod →' : 'Lås upp'}</button>
        </div>
        {!firstRun && (
          <button className="chip" style={{ marginTop: 6 }} onClick={() => setForgot(true)}>Glömt koden?</button>
        )}
      </div>
    </div>
  )
}

/* Glömd PIN: kontrollfråga (om föräldern valt en) eller engångskod +
   svarskod. Ingen väntetid — skyddet är att barnen saknar svaret, att
   gissningar stryps och att återställningen syns i föräldraläget efteråt.
   Se storage/pinReset.ts för avvägningen. */
function ForgotPin({ onBack }: { onBack(): void }) {
  const store = useStore()
  const recovery = store.household.pinRecovery
  const [state, setState] = useState<ResetState>(() => {
    const s = currentResetState(loadResetState(), Date.now())
    saveResetState(s)
    return s
  })
  const [answer, setAnswer] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [, setTick] = useState(0)
  const now = Date.now()
  const locked = isLocked(state, now)

  // Under låsningen ritas vyn om var 15:e sekund så knapparna vaknar av
  // sig själva när tiden gått (ingen behöver ladda om).
  useEffect(() => {
    if (!locked) return
    const t = window.setInterval(() => setTick((n) => n + 1), 15_000)
    return () => window.clearInterval(t)
  }, [locked])

  const fail = (): void => {
    const next = registerWrong(state, Date.now())
    saveResetState(next)
    setState(next)
    setError(isLocked(next, Date.now()) ? '' : 'Det stämde inte — prova igen.')
  }
  const succeed = (): void => {
    store.completePinReset()
    onBack() // PIN-grinden visar nu "Välj en PIN-kod"
  }
  const tryAnswer = async (): Promise<void> => {
    if (locked || !recovery || !answer.trim()) return
    if ((await hashRecoveryAnswer(answer)) === recovery.answerHash) return succeed()
    setAnswer('')
    fail()
  }
  const tryCode = async (): Promise<void> => {
    if (locked || code.length !== 6) return
    if (code === (await resetResponseFor(state.challenge))) return succeed()
    setCode('')
    fail()
  }

  const minutesLeft = locked ? Math.max(1, Math.ceil(((state.lockedUntil ?? now) - now) / 60_000)) : 0
  const section: React.CSSProperties = {
    background: 'var(--card)', border: '2px solid var(--line)', borderRadius: 14, padding: '14px 16px',
    width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', color: '#35302E',
  }
  return (
    <div className="screen-fade" style={gateOuter}>
      <div style={gateInner}>
        <h2 style={{ fontSize: 24, fontWeight: 900, margin: 0 }}>🔑 Glömt koden?</h2>
        {locked && (
          <p style={{ color: 'var(--err)', fontWeight: 800, textAlign: 'center', maxWidth: 380, margin: 0 }}>
            För många försök. Prova igen om ungefär {minutesLeft} min.
          </p>
        )}
        {recovery && (
          <div style={section}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>Svara på din kontrollfråga</div>
            <div style={{ fontWeight: 700, fontSize: 15, textAlign: 'center' }}>{recovery.question}</div>
            <input
              type="text" value={answer} disabled={locked} autoComplete="off"
              onChange={(e) => { setAnswer(e.target.value); setError('') }}
              onKeyDown={(e) => { if (e.key === 'Enter') void tryAnswer() }}
              style={textInputStyle} placeholder="Ditt svar" aria-label="Svar på kontrollfrågan"
            />
            <button className="btn btn-primary" disabled={locked || !answer.trim()} onClick={() => void tryAnswer()}>Svara</button>
          </div>
        )}
        <div style={section}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{recovery ? 'Eller: återställ med svarskod' : 'Återställ med svarskod'}</div>
          <div style={{ fontSize: 13.5, fontWeight: 600, textAlign: 'center', lineHeight: 1.5 }}>
            Skicka engångskoden till den som delade appen med dig och be om svarskoden.
          </div>
          <div aria-label="Engångskod" style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4 }}>
            {state.challenge.slice(0, 3)} {state.challenge.slice(3)}
          </div>
          <input
            type="text" inputMode="numeric" value={code} disabled={locked} autoComplete="off"
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') void tryCode() }}
            style={inputStyle} placeholder="Svarskod" aria-label="Svarskod"
          />
          <button className="btn btn-primary" disabled={locked || code.length !== 6} onClick={() => void tryCode()}>Återställ</button>
        </div>
        {error && <span style={{ color: 'var(--err)', fontWeight: 700, fontSize: 14 }}>{error}</span>}
        <p style={{ color: 'var(--muted)', fontWeight: 700, textAlign: 'center', maxWidth: 380, margin: 0, fontSize: 13 }}>
          Efteråt väljer du en ny kod. Återställningen visas i föräldraläget, så att den inte kan göras i smyg.
        </p>
        <button className="btn btn-quiet" onClick={onBack}>Tillbaka</button>
      </div>
    </div>
  )
}

const gateOuter: React.CSSProperties = {
  height: '100%', overflowY: 'auto', WebkitOverflowScrolling: 'touch', display: 'flex', flexDirection: 'column',
  padding: 'calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom))',
}
// margin:auto centrerar kort innehåll men låter högt innehåll scrolla från toppen.
const gateInner: React.CSSProperties = {
  margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: '100%',
}
const textInputStyle: React.CSSProperties = {
  fontSize: 16, fontWeight: 700, width: '100%', maxWidth: 320, fontFamily: 'inherit',
  padding: '10px 12px', borderRadius: 12, border: '2px solid var(--line)', background: 'var(--card)', color: '#35302E',
}

const inputStyle: React.CSSProperties = {
  fontSize: 24, fontWeight: 900, textAlign: 'center', letterSpacing: 6, width: 200,
  padding: '10px 14px', borderRadius: 14, border: '2px solid var(--line)', background: 'var(--card)', color: 'var(--ink)',
}

/* ---------- Själva föräldraläget ---------- */

function ParentInner() {
  const store = useStore()
  const [tab, setTab] = useState<Tab>(store.household.children.length === 0 ? 'barn' : 'oversikt')

  const TABS: [Tab, string][] = [
    ['oversikt', 'Översikt'], ['dagar', 'Dag för dag'], ['barn', 'Barn & tid'], ['beloningar', 'Belöningar'], ['sakerhet', 'Säkerhet'], ['bjudin', 'Bjud in'],
  ]

  return (
    <div className="screen-fade" style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#F4F3EF' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 'calc(12px + env(safe-area-inset-top)) 18px 12px', background: '#2E3350', color: '#fff', flexWrap: 'wrap', flexShrink: 0 }}>
        <span style={{ fontWeight: 800, fontSize: 15 }}>🔒 Föräldraläge</span>
        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto', flexWrap: 'wrap' }}>
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{
              // 44 px höga: 28 px var för smått att träffa på en iPad.
              fontSize: 14, fontWeight: 700, padding: '0 15px', minHeight: 44, borderRadius: 99, fontFamily: 'inherit',
              background: tab === id ? '#fff' : 'transparent', color: tab === id ? '#2E3350' : '#B9BEDA',
            }}>{label}</button>
          ))}
          <button
            onClick={() => { store.lockParent(); store.go('profiles') }}
            style={{ fontSize: 14, fontWeight: 700, padding: '0 15px', minHeight: 44, borderRadius: 99, color: '#FFC94D', fontFamily: 'inherit' }}
          >Lås & stäng</button>
        </div>
      </div>
      {/* minHeight:0 krävs för att flex-barnet ska KRYMPA och bli scrollbart —
          annars växer det med innehållet och man kan inte nå längst ner
          (t.ex. AI-nyckeln), särskilt sedan dokumentet naglats fast. */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '14px 18px calc(24px + env(safe-area-inset-bottom))', color: '#2A2F3A' }}>
        <PinResetNotice />
        {tab === 'oversikt' && <OverviewTab onGo={setTab} />}
        {tab === 'dagar' && <DailyTab />}
        {tab === 'barn' && <ChildrenTab onGo={setTab} />}
        {tab === 'beloningar' && <RewardsTab />}
        {tab === 'sakerhet' && <SafetyTab onOpenGuide={() => setTab('guide')} />}
        {tab === 'bjudin' && <InvitePanel onGo={setTab} />}
        {tab === 'guide' && <ParentGuide onGo={setTab} onClose={() => setTab(store.household.children.length === 0 ? 'barn' : 'oversikt')} />}
      </div>
    </div>
  )
}

const pcard: React.CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const h4: React.CSSProperties = { margin: '0 0 10px', fontSize: 14.5, fontWeight: 800 }

/* ---------- Översikt ---------- */

function OverviewTab({ onGo }: { onGo(tab: Tab): void }) {
  const store = useStore()
  const { children } = store.household
  if (children.length === 0) return <p style={{ fontWeight: 700 }}>Lägg till ett barn under "Barn & tid" så kommer rapporterna hit.</p>
  return (
    <div style={{ maxWidth: 760 }}>
      <ParentNotes onGo={onGo} />
      {children.map((child) => <ChildReport key={child.id} child={child} />)}
      <FirstWeeksNote />
      <FeedbackCard />
    </div>
  )
}

function ChildReport({ child }: { child: ChildProfile }) {
  const store = useStore()
  const now = nowISO()
  const report = weeklyReport(child, now)
  const check = missedCheck(child, now)
  const scratches = child.answers.filter((a) => a.scratchPng).slice(-4).reverse()
  const [film, setFilm] = useState<string>()
  const { stuck, others, tableTalk } = useMemo(() => {
    const at = nowISO()
    const first = tonight(child, at)
    const last = lastPracticed(child)
    return {
      stuck: first,
      others: supportNeeds(child, at).filter((n) => n.momentId !== first?.momentId),
      tableTalk: last === undefined ? undefined : { title: momentById(last).title, boss: worldById(momentById(last).worldId).boss.name, ...blunderFor(last, blunderDay(todayISO())) },
    }
  }, [child])
  const start = Date.now() - Date.parse(child.createdAt) < 21 * 86_400_000 ? placement(child) : undefined
  const practiced = child.answers.some((a) => a.context !== 'diagnos')
  // Långt från årskursen: oftast tröttnade barnet, eller så hjälpte någon till.
  const gap = start ? YEARS.indexOf(momentById(start.momentId).year) - YEARS.indexOf(child.schoolYear) : 0
  const canFilm = (id: string): boolean => hasLesson(id) || momentIntro(id) !== undefined
  return (
    <div style={pcard}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ width: 34, height: 34, borderRadius: '50%', background: child.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>
          {child.name.charAt(0).toUpperCase()}
        </span>
        <strong style={{ fontSize: 16 }}>{child.name}</strong>
        <span style={{ color: '#5E6070', fontSize: 13, fontWeight: 700 }}>
          {practiced ? <>senaste 7 dagarna: {report.activeDays} {report.activeDays === 1 ? 'dag' : 'dagar'}, {report.totalMinutes} min, {report.answers} uppgifter</> : child.diagnosis.done ? '”Vi lär känna varandra” är klart. Inga övningspass än.' : 'ny spelare'}
        </span>
      </div>

      {!child.diagnosis.done ? (
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
          {child.diagnosis.probes.length === 0
            ? 'Har inte börjat än. Först kommer ”Vi lär känna varandra”, som tar ungefär tio minuter. Låt barnet svara själv.'
            : 'Mitt i ”Vi lär känna varandra”. Rapporten kommer hit när det är klart.'}
        </p>
      ) : (
        <>
          {/* De första veckorna: var barnet hamnade. Förr stod det ingenstans. */}
          {start && (
            <p style={{ ...line, margin: '0 0 10px', fontSize: 14.5 }}>
              <strong>Började vid: {momentById(start.momentId).title}</strong> ({yearLabel(momentById(start.momentId).year)}).
              {start.before > 0 && ` ${start.before} tidigare moment räknas som klara efter ”Vi lär känna varandra” och kommer tillbaka som repetition.`}
              {gap === -1 && ' Det är vanligt att börja lite under årskursen. Appen börjar tryggt och går fort framåt.'}
            </p>
          )}
          {Math.abs(gap) >= 2 && (
            <p style={{ ...line, margin: '0 0 10px', fontSize: 14.5 }}>
              <strong>Det är långt {gap < 0 ? 'under' : 'över'} årskursen.</strong> Stämmer det inte med det du ser, till exempel för att
              barnet {gap < 0 ? 'tröttnade eller tryckte på måfå' : 'fick hjälp'}? Gör då om ”Vi lär känna varandra” under Barn & tid nu i början, innan det finns framsteg att förlora.
            </p>
          )}
          {/* Det föräldern behöver i kväll kommer först: var det hakar, ett
              riktigt exempel och en sak att göra. Siffrorna ligger under. */}
          {stuck ? (
            <div style={{ background: '#FBF3E6', border: '1.5px solid #E8D4AE', borderRadius: 10, padding: '10px 14px', marginBottom: 10, fontSize: 14.5, lineHeight: 1.5 }}>
              <strong>Hakar just nu: {stuck.title}</strong> ({stuck.correct} av {stuck.answers} rätt på två veckor)
              {stuck.example && <p style={line}>Till exempel: <em>{stuck.example.asked}</em> Svaret blev {stuck.example.given}.</p>}
              <p style={line}>{stuck.advice ?? 'Felen har inget tydligt mönster än. Titta på filmen tillsammans och låt barnet förklara för dig.'}</p>
              {canFilm(stuck.momentId) && <button className="btn btn-quiet" style={{ marginTop: 8 }} onClick={() => setFilm(stuck.momentId)}>Se genomgången</button>}
              {others.length > 0 && <p style={{ ...line, color: '#5E6070', fontSize: 13 }}>Också svårt: {others.map((n) => `${n.title} (${n.correct} av ${n.answers} rätt)`).join(', ')}.</p>}
            </div>
          ) : report.answers > 0 && (
            <p style={{ ...line, margin: '0 0 10px', fontSize: 14.5 }}><strong>Inget moment hakar just nu.</strong></p>
          )}
          {check && (
            <p style={{ ...line, margin: '0 0 10px', fontSize: 14.5 }}><strong>Provade kollen i {check.title}:</strong> {check.correct} av {check.total} rätt, {CHECK_CORRECT_TO_WIN} behövs. Den går att göra om hur många gånger som helst.</p>
          )}
          {report.newlyDone.length > 0 && (
            <p style={{ ...line, margin: '0 0 10px', fontSize: 14.5 }}><strong>Klart den här veckan:</strong> {report.newlyDone.join(', ')}.</p>
          )}
          {tableTalk?.said && (
            <div style={{ background: '#EEF3F8', borderRadius: 10, padding: '10px 14px', marginBottom: 10, fontSize: 14.5, lineHeight: 1.5 }}>
              <strong>Fråga vid köksbordet</strong> ({tableTalk.title})
              <p style={line}>{tableTalk.boss} säger: ”{tableTalk.said}” {tableTalk.ask}</p>
              <details><summary style={{ cursor: 'pointer', fontWeight: 700, padding: '8px 0 0' }}>Svaret</summary><p style={line}>{tableTalk.answer}</p></details>
            </div>
          )}
          {report.notes.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>
              {/* Rådet i rutan ovanför ska inte stå en gång till. */}
              {report.notes.filter((note) => note !== stuck?.advice).map((note) => <li key={note}>{note}</li>)}
            </ul>
          )}
          {(report.answers > 0 || scratches.length > 0 || Object.keys(child.blixt ?? {}).length > 0) && <details style={{ marginTop: 6 }}>
            <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 800, padding: '10px 0', color: '#3D48B0' }}>Siffror{scratches.length > 0 ? ' och uträkningar' : ''}</summary>
            {report.answers > 0 && (
              <p style={{ ...line, margin: '0 0 8px', fontSize: 13.5 }}>
                {Math.round(report.accuracy * 100)} % rätt på första försöket{report.starsWon > 0 ? `, ${report.starsWon} ${report.starsWon === 1 ? 'stjärnnivå' : 'stjärnnivåer'}` : ''}.
                {' '}Appen siktar på 70 till 80 %, så att det varken är för lätt eller för svårt.
              </p>
            )}
            {report.perArea.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {report.perArea.map((a) => (
                  <span key={a.area} style={{ fontSize: 12.5, fontWeight: 700, background: '#F4F3EF', borderRadius: 99, padding: '3px 10px' }}>
                    {/* Antal bredvid procenten: "0 %" efter EN uppgift såg ut som ett
                        stort problem. Under fem svar visas bara antalet. */}
                    {areaName(a.area)}: {a.answers >= 5
                      ? `${Math.round(a.accuracy * 100)} % (${Math.round(a.accuracy * a.answers)} av ${a.answers})`
                      : `${Math.round(a.accuracy * a.answers)} av ${a.answers} rätt`}
                  </span>
                ))}
              </div>
            )}
            {child.blixt && Object.keys(child.blixt).length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {BLIXT_TESTS.filter((t) => child.blixt?.[t.kind]).map((t) => {
                  const record = child.blixt![t.kind]!
                  // FK kör utan klocka (fast antal frågor, klargräns 12/15) — då är
                  // "/min" och skolmålet 20 missvisande. Visa i stället klarstatus +
                  // den TYST uppmätta bästa tiden (barnet ser den aldrig).
                  const untimed = !blixtTimed(child.schoolYear)
                  const target = untimed ? BLIXT_UNTIMED_PASS : blixtTarget(t.kind, store.household.blixtTargets)
                  const hit = record.cleared || record.best >= target
                  const fmtTime = (ms: number): string => {
                    const s = Math.round(ms / 1000)
                    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
                  }
                  return (
                    <span key={t.kind} style={{
                      fontSize: 12.5, fontWeight: 700, borderRadius: 99, padding: '3px 10px',
                      background: hit ? '#E4F4EC' : '#F4F3EF',
                      color: hit ? '#1F7A50' : '#2A2F3A',
                    }}>
                      {t.emoji} {t.title}: {untimed
                        ? `bäst ${Math.min(record.best, BLIXT_UNTIMED_COUNT)}/${BLIXT_UNTIMED_COUNT}${record.bestTimeMs ? ` · snabbast ${fmtTime(record.bestTimeMs)}` : ''} ${hit ? '· klarad ✓' : `(klara ${BLIXT_UNTIMED_PASS})`}`
                        : `${record.best}/min ${hit ? '· skolmålet nått 🎯' : `(mål ${target})`}`}
                    </span>
                  )
                })}
              </div>
            )}
            {scratches.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                {scratches.map((a, i) => (
                  <img key={i} src={a.scratchPng} alt="Kladdyta" style={{ width: 150, borderRadius: 8, border: '1px solid #EDEAE2' }} />
                ))}
              </div>
            )}
          </details>}
        </>
      )}
      {/* Samma genomgång som barnet får, i helskärm. Inget bokförs. */}
      {film && (
        <div role="dialog" aria-modal="true" aria-label="Genomgång" style={{ position: 'fixed', inset: 0, zIndex: 50, background: '#F5EEDE', color: 'var(--ink)', display: 'flex', flexDirection: 'column', padding: 'calc(10px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))' }}>
          <div><button className="chip" onClick={() => setFilm(undefined)}>✕ Stäng</button></div>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}><PiVisar momentId={film} onDone={() => setFilm(undefined)} /></div>
        </div>
      )}
    </div>
  )
}
const line: React.CSSProperties = { margin: '4px 0 0', fontWeight: 500 }

/* ---------- Dag för dag ---------- */

function DailyTab() {
  const { children } = useStore().household
  if (children.length === 0) return <p style={{ fontWeight: 700 }}>Lägg till ett barn under "Barn & tid" så kommer dagboken hit.</p>
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: '#5B6070', lineHeight: 1.5 }}>
        Två veckor, dag för dag. Aktiv tid räknas bara när barnet rör skärmen; pauser (appen framme men
        orörd i mer än 90 sekunder) visas separat och dras inte av från dagens tid. Snabba gissningar är fel
        svar på under 2,5 sekunder. Signalerna är skäl att prata med barnet — inga domar.
      </p>
      {children.map((child) => (
        <div key={child.id} style={pcard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ width: 34, height: 34, borderRadius: '50%', background: child.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>
              {child.name.charAt(0).toUpperCase()}
            </span>
            <strong style={{ fontSize: 15 }}>{child.name}</strong>
          </div>
          <DailyReport child={child} now={nowISO()} />
        </div>
      ))}
    </div>
  )
}

/* ---------- Barn & tid ---------- */

const YEARS: SchoolYear[] = ['F', '1', '2', '3', '4', '5', '6']

function ChildrenTab({ onGo }: { onGo(tab: Tab): void }) {
  const store = useStore()
  const empty = store.household.children.length === 0
  const [showForm, setShowForm] = useState(empty)
  const [addedId, setAddedId] = useState<string>()
  const added = store.household.children.find((c) => c.id === addedId)

  // Nytt barn sparat: visa nästa steg, inte hela inställningssidan.
  if (added && !showForm) {
    return (
      <ChildAdded
        child={added}
        onAddMore={() => setShowForm(true)}
        onSettings={() => setAddedId(undefined)}
      />
    )
  }
  if (added && showForm) return <div style={{ maxWidth: 640 }}><NewChildForm onDone={(id) => { if (id) setAddedId(id); setShowForm(false) }} /></div>

  return (
    <div style={{ maxWidth: 640 }}>
      {empty && (
        <div style={pcard}>
          <h4 style={h4}>Lägg in ditt barn, sedan är ni igång</h4>
          <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
            Det enda som behövs nu är namn och årskurs. Har ni redan appen på en annan enhet? Hämta barnen därifrån med
            en säkerhetskopia eller familjesynk i stället för att lägga in dem på nytt.
          </p>
          <button className="btn btn-quiet" onClick={() => onGo('sakerhet')}>Hämta från en annan enhet →</button>
        </div>
      )}
      <DuplicateProfiles children={store.household.children} />
      {store.household.children.map((child) => <ChildSettings key={child.id} child={child} />)}

      {showForm ? <NewChildForm onDone={(id) => { setAddedId(id); setShowForm(false) }} /> : (
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Lägg till barn</button>
      )}

      {store.household.children.length > 0 && <BlixtTargets />}
      {store.household.children.length > 0 && <VoicePicker />}
      {store.household.children.length > 0 && <ChatConfig />}
    </div>
  )
}

/* Två profiler med samma namn uppstår när två plattor skapat barnet var för
   sig innan synken kopplades på — de har olika id, så synken behåller båda.
   Visa dem sida vid sida så föräldern ser vilken som bär framstegen, och
   ta bort den andra med "Ta bort profilen" (den kommer då aldrig tillbaka
   via synken). Appen väljer aldrig själv — fel val vore oåterkalleligt. */
function DuplicateProfiles({ children }: { children: ChildProfile[] }) {
  const groups = new Map<string, ChildProfile[]>()
  for (const c of children) {
    const key = c.name.trim().toLowerCase()
    groups.set(key, [...(groups.get(key) ?? []), c])
  }
  const dupes = [...groups.values()].filter((g) => g.length > 1)
  if (dupes.length === 0) return null
  const mastered = (c: ChildProfile): number =>
    Object.values(c.skills).filter((s) => s.mastery === 'mastered' || s.mastery === 'star' || s.mastery === 'needs-review').length
  const lastActive = (c: ChildProfile): string => c.answers[c.answers.length - 1]?.at ?? c.createdAt
  const fmt = (iso: string): string => new Date(iso).toLocaleDateString('sv-SE')
  return (
    <div style={{ ...pcard, border: '2px solid #E8A13C', background: '#FFF8EA' }}>
      <h4 style={{ ...h4, color: '#8A5A00' }}>⚠️ Samma barn finns två gånger</h4>
      <p style={{ margin: '0 0 10px', fontSize: 13, lineHeight: 1.5 }}>
        Det händer när två plattor skapat barnet var för sig innan synken kopplades på. Behåll den profil som
        har mest framsteg och ta bort den andra längre ner med <strong>"Ta bort profilen …"</strong> — då kommer
        den aldrig tillbaka via synken.
      </p>
      {dupes.map((g) => {
        const ranked = [...g].sort((a, b) => mastered(b) - mastered(a) || b.answers.length - a.answers.length || lastActive(b).localeCompare(lastActive(a)))
        // Bara en rekommendation när en profil faktiskt har mer — vid lika är valet fritt.
        const tie = ranked.length > 1 && mastered(ranked[0]) === mastered(ranked[1]) && ranked[0].answers.length === ranked[1].answers.length
        const best = tie ? null : ranked[0]
        return (
          <div key={g[0].id} style={{ display: 'grid', gap: 6, marginBottom: 8 }}>
            {g.map((c) => (
              <div key={c.id} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 13, background: '#fff', borderRadius: 10, padding: '8px 10px' }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: c.color, display: 'inline-block' }} />
                <strong>{c.name}</strong>
                <span style={{ color: '#5B6070' }}>
                  skapad {fmt(c.createdAt)} · senast aktiv {fmt(lastActive(c))} · {mastered(c)} behärskade moment ·
                  {' '}{c.answers.length} svar · {c.petProgress.pets.length} vänner
                </span>
                {best && c.id === best.id && <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 800, color: '#1F7A50' }}>✓ mest framsteg — behåll</span>}
              </div>
            ))}
            {tie && <span style={{ fontSize: 12.5, fontWeight: 700, color: '#5B6070' }}>Lika mycket framsteg — behåll vilken som helst.</span>}
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Uppläsningsrösten (per enhet) ---------- */

function VoicePicker() {
  // Nyckeln läses ur hushållet: tts-modulen får den först i en effekt EFTER
  // den här renderingen, så kryssrutan syntes annars inte förrän nästa besök.
  const hasGeminiKey = useStore().household.chat?.provider === 'gemini'
  const [voices, setVoices] = useState(swedishVoices())
  const [selected, setSelected] = useState(preferredVoiceURI() ?? '')
  const [cloudOn, setCloudOn] = useState(cloudVoiceEnabled())
  const cloud = hasGeminiKey && cloudOn
  const [pi, setPi] = useState(piVoice())
  // Vilken röst som faktiskt lät: annars gick det inte att veta om man hörde
  // AI-rösten eller iPadens reserv när Googles kvot var slut.
  const [report, setReport] = useState(voiceReport())
  useEffect(() => {
    const timer = window.setInterval(() => setReport(voiceReport()), 800)
    return () => window.clearInterval(timer)
  }, [])

  // Röstlistan kan ladda asynkront — och Safari lämnar den TOM tills
  // något faktiskt talat. Väck den och håll utkik så länge fliken visas.
  useEffect(() => {
    if (voices.length > 0 || !ttsAvailable()) return
    kickVoiceList()
    const timer = window.setInterval(() => {
      const found = swedishVoices()
      if (found.length > 0) {
        setVoices(found)
        window.clearInterval(timer)
      }
    }, 700)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // I en tryckgest (iOS-krav): väck listan och läs om den.
  const searchAgain = (): void => {
    kickVoiceList()
    window.setTimeout(() => setVoices(swedishVoices()), 600)
  }

  return (
    <div style={{ ...pcard, marginTop: 12 }}>
      <h4 style={h4}>🔊 Uppläsningsröst</h4>
      <p style={{ margin: '0 0 8px', fontSize: 13, color: '#8B8FA0', fontWeight: 600, lineHeight: 1.5 }}>
        <strong>Bäst kvalitet:</strong> lägg in en Gemini-nyckel (under AI-chatten nedan) — då läser Pi
        med en mjuk AI-röst automatiskt. Tryck sedan "Förbered filmerna" så sparas rösten på iPaden
        och filmerna fungerar även utan internet.
        <br /><strong>Bra offline-röst:</strong> hämta "Alva (förbättrad)" på iPaden gratis via
        Inställningar → Tillgänglighet → Talat innehåll → Röster → Svenska, och starta om appen.
        Röstvalet sparas per enhet.
      </p>
      {hasGeminiKey && (
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '0 0 10px', fontSize: 13.5, fontWeight: 700, lineHeight: 1.45, color: '#35302E' }}>
          <input
            type="checkbox"
            checked={cloudOn}
            onChange={(e) => { setCloudVoiceEnabled(e.target.checked); setCloudOn(e.target.checked) }}
            style={{ width: 22, height: 22, marginTop: 1, flexShrink: 0 }}
          />
          <span>
            Använd Googles röst (Pi:s molnröst).
            <span style={{ display: 'block', fontWeight: 600, color: '#5E6070' }}>
              När den är på skickas texten i uppgifterna till Google för uppläsning — i textuppgifter kan barnens
              förnamn stå med. Av: Pi läser med iPadens egen röst och ingen text lämnar enheten.
            </span>
          </span>
        </label>
      )}
      {/* Väljaren visas alltid när något finns att välja — molnrösten får
          aldrig gömmas bara för att de lokala rösterna inte laddat än. */}
      {(voices.length > 0 || cloud) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={selected}
            onChange={(e) => {
              const uri = e.target.value
              setSelected(uri)
              setPreferredVoice(uri || null)
              speakSample(uri || undefined)
            }}
            style={{ flex: 1, minWidth: 220, fontSize: 14, fontWeight: 700, padding: '8px 12px', borderRadius: 10, border: '2px solid #EDEAE2' }}
          >
            <option value="">Automatiskt (bästa tillgängliga{cloud ? ' = Pi:s molnröst' : ''})</option>
            {cloud && (
              <option value={CLOUD_VOICE}>🌟 Pi:s molnröst — bäst kvalitet (Gemini, kräver internet)</option>
            )}
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}{v.localService ? '' : ' (kräver internet)'}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost" onClick={() => speakSample(selected || undefined)}>
            ▶ Lyssna
          </button>
        </div>
      )}
      {cloud && (selected === '' || selected === CLOUD_VOICE) && (
        <label style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8, fontSize: 13.5, fontWeight: 700 }}>
          Så låter Pi
          <select
            value={pi}
            onChange={(e) => { setPiVoice(e.target.value); setPi(e.target.value); speakSample(CLOUD_VOICE) }}
            style={{ flex: 1, minWidth: 180, fontSize: 14, fontWeight: 700, padding: '8px 12px', borderRadius: 10, border: '2px solid #EDEAE2' }}
          >
            {PI_VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
        </label>
      )}
      {report && (
        <p role="status" style={{ margin: '8px 0 0', fontSize: 13, fontWeight: 700, color: '#5E6070' }}>
          Senast lästes med {report.kind === 'moln' ? `Googles AI-röst${report.model ? ` (${report.model})` : ''}.`
            : report.why === 'kvot' ? 'iPadens egen röst, för att Googles gratiskvot är slut för stunden.'
            : report.why === 'fel' ? 'iPadens egen röst, för att Googles röst inte svarade.'
            : 'iPadens egen röst.'}
        </p>
      )}
      <PrepareLessonVoices key={pi} usesCloud={cloud && (selected === '' || selected === CLOUD_VOICE)} />
      {ttsAvailable() && voices.length === 0 && (
        <p style={{ margin: '8px 0 0', fontSize: 13, fontWeight: 700, color: '#B4552E' }}>
          Inga lokala svenska röster hittade ännu.{' '}
          <button onClick={searchAgain} style={{ fontWeight: 800, color: '#4A56C6', textDecoration: 'underline' }}>
            Sök igen
          </button>
          {cloud ? ' — Pi:s molnröst ovan fungerar ändå!' : ''}
        </p>
      )}
    </div>
  )
}

/** "Förbered filmerna": hämtar molnrösten för alla filmscener en gång och
    sparar ljudet på iPaden — sedan spelas filmerna med AI-rösten direkt,
    även utan internet, utan nya anrop. */
function PrepareLessonVoices({ usesCloud }: { usesCloud: boolean }) {
  const texts = useMemo(() => Object.values(LESSONS).flatMap((l) => l.scenes.map(sceneSpoken)), [])
  const [stored, setStored] = useState<number | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [quota, setQuota] = useState(false)
  useEffect(() => {
    if (!usesCloud) return
    let alive = true
    void Promise.all(texts.map(cloudAudioStored)).then((r) => { if (alive) setStored(r.filter(Boolean).length) })
    return () => { alive = false }
  }, [usesCloud, texts])
  if (!usesCloud) {
    return (
      <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#8B8FA0', fontWeight: 600 }}>
        🎬 Filmerna läses med vald lokal röst. Med en Gemini-nyckel och "Automatiskt" eller "Pi:s molnröst" får de AI-rösten.
      </p>
    )
  }
  const allDone = stored !== null && stored >= texts.length
  return (
    <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      <button
        className="btn btn-ghost"
        disabled={progress !== null}
        onClick={() => {
          setProgress({ done: 0, total: texts.length })
          setQuota(false)
          void prepareCloudAudio(texts, (done, total) => setProgress({ done, total })).then((r) => {
            setStored(r.done)
            setQuota(r.quota)
            setProgress(null)
          })
        }}
      >🎬 {allDone ? 'Filmerna är förberedda ✓ (uppdatera)' : 'Förbered filmerna med AI-rösten'}</button>
      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#5B6070' }}>
        {progress
          ? `Hämtar … ${progress.done} av ${progress.total} (låt fliken vara öppen)`
          : stored !== null ? `${stored} av ${texts.length} scener sparade på iPaden` : ''}
      </span>
      {quota && (
        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#B4552E', width: '100%' }}>
          Googles gratiskvot för AI-röst tog slut för stunden. Det som hunnit sparas finns kvar — tryck igen
          senare (eller i morgon) så fortsätter det där det slutade. Under tiden läser iPadens röst.
        </span>
      )}
    </div>
  )
}

/* ---------- AI-chatten: leverantör + nyckel (bor bara på enheten) ---------- */

function ChatConfig() {
  const store = useStore()
  const current = store.household.chat
  const [provider, setProvider] = useState<'gemini' | 'claude'>(current?.provider ?? 'gemini')
  const [key, setKey] = useState('')
  const [saved, setSaved] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; detail: string } | null>(null)
  const [testing, setTesting] = useState(false)

  const runTest = async (): Promise<void> => {
    if (!current?.apiKey) return
    setTesting(true)
    setTestResult(null)
    setTestResult(await pingProvider(current.provider, current.apiKey))
    setTesting(false)
  }

  return (
    <div style={{ ...pcard, marginTop: 12 }}>
      <h4 style={h4}>🦉 AI-chatten "Mattekompisen Pi"</h4>
      <p style={{ margin: '0 0 8px', fontSize: 13, color: '#5E6070', fontWeight: 600, lineHeight: 1.5 }}>
        {!current?.apiKey && <strong style={{ display: 'block', color: '#2A2F3A', marginBottom: 6 }}>Avstängd. Inget skickas någonstans om du inte själv lägger in en nyckel här.</strong>}
        Pi svarar sokratiskt (ledtrådar, aldrig facit), pratar bara matte och loggar allt under Säkerhet.
        Nyckeln sparas <strong>enbart på den här enheten</strong> — den hamnar aldrig i någon kod, på någon
        server eller i backupfiler. Gemini har en gratis nivå (skaffa nyckel på aistudio.google.com);
        Claude-nyckel skapas på console.anthropic.com.
      </p>
      <AiKeyHowTo />
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button className="chip" onClick={() => setProvider('gemini')} style={provider === 'gemini' ? activeChip : {}}>Gemini (gratis nivå)</button>
        <button className="chip" onClick={() => setProvider('claude')} style={provider === 'claude' ? activeChip : {}}>Claude</button>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          type="password"
          value={key}
          onChange={(e) => { setKey(e.target.value); setSaved(false) }}
          placeholder={current?.apiKey ? 'Nyckel inlagd — klistra in ny för att byta' : 'Klistra in API-nyckeln här'}
          style={{ flex: 1, minWidth: 220, fontSize: 14, fontWeight: 600, padding: '9px 14px', borderRadius: 10, border: '2px solid #EDEAE2' }}
        />
        <button
          className="btn btn-primary"
          disabled={key.trim().length < 10}
          onClick={() => { store.setChatConfig({ provider, apiKey: key.trim() }); setKey(''); setSaved(true) }}
        >Spara ✔</button>
        {current?.apiKey && (
          <>
            <button className="btn btn-ghost" disabled={testing} onClick={() => void runTest()}>
              {testing ? 'Testar …' : 'Testa anslutningen'}
            </button>
            <button className="btn btn-quiet" onClick={() => { store.setChatConfig(null); setSaved(false); setTestResult(null) }}>
              Ta bort nyckeln
            </button>
          </>
        )}
      </div>
      {testResult && (
        <p style={{
          margin: '8px 0 0', fontSize: 13, fontWeight: 700, lineHeight: 1.5,
          color: testResult.ok ? '#1F7A50' : '#B4552E',
          overflowWrap: 'anywhere',
        }}>
          {testResult.ok ? '✓ Anslutningen fungerar! ' : '✗ Fel: '}{testResult.detail}
        </p>
      )}
      <p style={{ margin: '8px 0 0', fontSize: 12.5, fontWeight: 700, color: current?.apiKey ? '#1F7A50' : '#8B8FA0' }}>
        {saved ? 'Sparat! Slå nu på chatten per barn ovan.' : current?.apiKey ? `✓ ${current.provider === 'gemini' ? 'Gemini' : 'Claude'}-nyckel finns på enheten. Chatten slås på per barn ovan.` : 'Ingen nyckel inlagd — Pi sover tills vidare.'}
      </p>
      <p style={{ margin: '6px 0 0', fontSize: 12, color: '#8B8FA0', fontWeight: 600 }}>
        Max 30 meddelanden per barn och dag. Chatten är alltid avstängd under bosstrider och prov.
      </p>
    </div>
  )
}

function BlixtTargets() {
  const store = useStore()
  return (
    <div style={{ ...pcard, marginTop: 12 }}>
      <h4 style={h4}>⚡ Skolans minutmål (blixtpassen)</h4>
      <p style={{ margin: '0 0 8px', fontSize: 13, color: '#8B8FA0', fontWeight: 600 }}>
        Antal rätt på en minut som skolan kräver. Barnen ser målet som en ribba att nå — rekordjakten är mot sig själva.
      </p>
      {BLIXT_TESTS.map((test) => (
        <div key={test.kind} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 14, fontWeight: 700 }}>
          <span>{test.emoji} {test.title}</span>
          <select
            value={blixtTarget(test.kind, store.household.blixtTargets)}
            onChange={(e) => store.setBlixtTarget(test.kind, Number(e.target.value))}
            style={{ fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 8, border: '1.5px solid #EDEAE2' }}
          >
            {[10, 12, 15, 16, 18, 20, 22, 25, 28, 30, 35, 40].map((n) => <option key={n} value={n}>{n} rätt</option>)}
          </select>
        </div>
      ))}
    </div>
  )
}

function ChildSettings({ child }: { child: ChildProfile }) {
  const store = useStore()
  const [confirmRedo, setConfirmRedo] = useState(false)
  // Borttagning bekräftas i två steg — den går inte att ångra (bara via en
  // exportfil som läses in före nästa synk).
  const [removeStep, setRemoveStep] = useState<0 | 1 | 2>(0)
  return (
    <div style={pcard}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ width: 30, height: 30, borderRadius: '50%', background: child.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14 }}>
          {child.name.charAt(0).toUpperCase()}
        </span>
        <strong>{child.name}</strong>
        <span style={{ color: '#8B8FA0', fontSize: 13, fontWeight: 700 }}>f. {child.birthYear} · åk {child.schoolYear}</span>
        {/* Skiljer två profiler med samma namn åt (se DuplicateProfiles). */}
        <span style={{ marginLeft: 'auto', color: '#8B8FA0', fontSize: 12, fontWeight: 600 }}>
          skapad {new Date(child.createdAt).toLocaleDateString('sv-SE')} · {child.answers.length} svar
        </span>
      </div>

      {/* Startdiagnos / nivåplacering — högst upp så den är lätt att hitta.
          Gör om den om nivån känns fel (t.ex. för lätta uppgifter). */}
      <div style={{ background: '#F4F2EC', borderRadius: 12, padding: '10px 12px', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 800, marginBottom: 2 }}>
          <span>🧭 Startdiagnos (nivåplacering)</span>
        </div>
        <div style={{ fontSize: 12.5, color: '#6B6B78', fontWeight: 600, marginBottom: 8 }}>
          {child.diagnosis.done
            ? 'Klar. Känns nivån fel (för lätt/svår)? Gör om den så letar Pi upp rätt startnivå igen.'
            : 'Pågår — körs klart nästa gång barnet loggar in.'}
        </div>
        {!confirmRedo ? (
          <button
            onClick={() => setConfirmRedo(true)}
            style={{ fontSize: 13.5, fontWeight: 800, padding: '9px 16px', borderRadius: 10, background: '#2E3350', color: '#fff', fontFamily: 'inherit' }}
          >Gör om diagnosen …</button>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#B4552E', width: '100%' }}>
              Nollställer {child.name}s framsteg och gör om placeringen. Säker?
            </span>
            <button onClick={() => { store.redoDiagnosis(child.id); setConfirmRedo(false) }}
              style={{ fontSize: 13.5, fontWeight: 800, padding: '8px 16px', borderRadius: 10, background: '#E2574C', color: '#fff', fontFamily: 'inherit' }}>Ja, gör om diagnosen</button>
            <button onClick={() => setConfirmRedo(false)}
              style={{ fontSize: 13.5, fontWeight: 700, padding: '8px 14px', borderRadius: 10, background: '#EDEAE2', color: '#2A2F3A', fontFamily: 'inherit' }}>Avbryt</button>
          </div>
        )}
      </div>

      <CampFriends child={child} />
      <RetrainTool child={child} />

      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14, fontWeight: 700, padding: '6px 0' }}>
        <span>⏱ Tid per dag: <strong>{child.dailyLimitMinutes} min</strong></span>
        <input
          type="range" min={10} max={60} step={5} value={child.dailyLimitMinutes}
          onChange={(e) => store.updateChild(child.id, { dailyLimitMinutes: Number(e.target.value) })}
          style={{ flex: 1, maxWidth: 260, accentColor: '#4A56C6' }}
        />
      </label>
      {/* Barnets egen extratid utan PIN (dec 2026, engine/selftime.ts). */}
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 14, fontWeight: 700, padding: '6px 0' }}>
        <span>
          🙋 Får räkna lite till själv
          <span style={{ display: 'block', color: '#5E6070', fontSize: 12.5, fontWeight: 600 }}>När dagens tid är slut kan barnet välja 10 minuter till, utan PIN, upp till det här taket per dag. Ger inga mynt och ingen extra lägertid.</span>
        </span>
        <select
          value={selfExtraLimitMinutes(child)}
          onChange={(e) => store.updateChild(child.id, { selfExtraLimitMinutes: Number(e.target.value) })}
          style={{ minHeight: 44, padding: '0 10px', borderRadius: 10, fontSize: 14, fontWeight: 800, fontFamily: 'inherit' }}
        >
          {SELF_EXTRA_CHOICES.map((n) => <option key={n} value={n}>{n === 0 ? 'Av' : `${n} min per dag`}</option>)}
        </select>
      </label>
      {/* Extra tid i förväg (dec 2026): förr gick den bara att ge på barnets
          "tiden är slut"-skärm. Gäller bara i dag, som där. */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 14, fontWeight: 700, padding: '6px 0' }}>
        <span>
          ➕ Extra tid i dag: <strong>{Math.round((child.extraSeconds?.[new Date().toISOString().slice(0, 10)] ?? 0) / 60)} min</strong>
          <span style={{ display: 'block', color: '#5E6070', fontSize: 12.5, fontWeight: 600 }}>Gäller bara i dag — i morgon räknas den vanliga tiden.</span>
        </span>
        <span style={{ display: 'flex', gap: 8 }}>
          {[10, 20].map((n) => (
            <button key={n} onClick={() => store.grantExtraTime(child.id, n)}
              style={{ fontSize: 13.5, fontWeight: 800, padding: '0 14px', minHeight: 40, borderRadius: 10, fontFamily: 'inherit', background: '#EEF0FB', color: '#2E3350' }}>
              +{n} min
            </button>
          ))}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '6px 0' }}>
        <span>💬 Mattekompisen Pi (AI-chatt)</span>
        <button
          onClick={() => store.updateChild(child.id, { chatEnabled: !child.chatEnabled })}
          aria-label={child.chatEnabled ? 'Stäng av chatten' : 'Sätt på chatten'}
          style={{
            width: 40, height: 22, borderRadius: 99, position: 'relative', transition: 'background 0.2s',
            background: child.chatEnabled ? '#3FBF87' : '#C9C5B8',
          }}
        >
          <span style={{
            position: 'absolute', top: 2, left: child.chatEnabled ? 20 : 2, width: 18, height: 18,
            borderRadius: '50%', background: '#fff', transition: 'left 0.2s',
          }} />
        </button>
      </div>
      {child.chatEnabled && !store.household.chat?.apiKey && (
        <p style={{ margin: '0 0 6px', fontSize: 12.5, color: '#B4552E', fontWeight: 700 }}>
          Chatten är på för {child.name}, men ingen AI-nyckel är inlagd ännu — se "AI-chatten" nedan.
        </p>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '6px 0' }}>
        <span>🎓 Skolår (styr terminsmålen)</span>
        <select
          value={child.schoolYear}
          onChange={(e) => store.updateChild(child.id, { schoolYear: e.target.value as SchoolYear })}
          style={{ fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 8, border: '1.5px solid #EDEAE2' }}
        >
          {YEARS.map((y) => <option key={y} value={y}>{y === 'F' ? 'Förskoleklass' : `Åk ${y}`}</option>)}
        </select>
      </div>
      <div style={{ padding: '6px 0' }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Hjältefigur (avatar + hjältebild)</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <button className="chip" onClick={() => store.updateChild(child.id, { hero: undefined })} style={!child.hero ? activeChip : {}}>{!child.hero ? '✓ ' : ''}Ingen (monogram)</button>
          {HERO_KINDS.map((k) => (
            <button key={k} onClick={() => store.updateChild(child.id, { hero: k })}
              style={{ padding: 4, borderRadius: 10, lineHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                border: child.hero === k ? '2px solid #C9A24A' : '2px solid transparent', background: child.hero === k ? '#EDEAE2' : 'transparent' }}>
              <HeroImg kind={k} variant="portratt" size={52} style={{ borderRadius: 8 }} />
              <span style={{ fontSize: 11.5, lineHeight: 1.3, fontWeight: 800, color: '#6B6656' }}>{HEROES[k].label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Ta bort profilen — t.ex. en gammal kopia av ett syskon som numera
          spelar på egen platta. Synkas: profilen försvinner på alla plattor. */}
      <div style={{ borderTop: '1px solid #E4DDCF', marginTop: 12, paddingTop: 10 }}>
        {removeStep === 0 && (
          <button onClick={() => setRemoveStep(1)}
            style={{ fontSize: 13, fontWeight: 700, padding: '7px 12px', borderRadius: 10, background: '#EDEAE2', color: '#8B3A2E', fontFamily: 'inherit' }}>
            Ta bort profilen …
          </button>
        )}
        {removeStep === 1 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#B4552E', width: '100%' }}>
              {child.name}s profil, framsteg, belöningar och chattlogg tas bort från den här plattan
              {store.household.sync ? ' och, via familjesynken, från alla plattor' : ''}. Exportera en säkerhetskopia först om du vill kunna ångra.
            </span>
            <button onClick={() => setRemoveStep(2)}
              style={{ fontSize: 13.5, fontWeight: 800, padding: '8px 16px', borderRadius: 10, background: '#E2574C', color: '#fff', fontFamily: 'inherit' }}>Ja, ta bort {child.name}</button>
            <button onClick={() => setRemoveStep(0)}
              style={{ fontSize: 13.5, fontWeight: 700, padding: '8px 14px', borderRadius: 10, background: '#EDEAE2', color: '#2A2F3A', fontFamily: 'inherit' }}>Avbryt</button>
          </div>
        )}
        {removeStep === 2 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#B4552E', width: '100%' }}>
              Helt säker? Det här går inte att ångra i appen.
            </span>
            <button onClick={() => { store.removeChild(child.id); setRemoveStep(0) }}
              style={{ fontSize: 13.5, fontWeight: 800, padding: '8px 16px', borderRadius: 10, background: '#B4302A', color: '#fff', fontFamily: 'inherit' }}>Ta bort för gott</button>
            <button onClick={() => setRemoveStep(0)}
              style={{ fontSize: 13.5, fontWeight: 700, padding: '8px 14px', borderRadius: 10, background: '#EDEAE2', color: '#2A2F3A', fontFamily: 'inherit' }}>Avbryt</button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Kvällslägrets vänner — föräldern kan ta bort en vän (t.ex. en som kom
    för tidigt). Kräver en extra bekräftelse; barnet ser aldrig knappen. */
function CampFriends({ child }: { child: ChildProfile }) {
  const store = useStore()
  const [confirm, setConfirm] = useState<string | null>(null)
  const pets = child.petProgress.pets
  if (pets.length === 0) return null
  return (
    <div style={{ background: '#F7F6F2', borderRadius: 10, padding: '10px 12px', margin: '6px 0' }}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>🏕️ Vänner i Kvällslägret</div>
      <div style={{ display: 'grid', gap: 6 }}>
        {pets.map((pet) => (
          <div key={pet.id} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13.5 }}>
            <strong>{pet.name}</strong>
            <span style={{ color: '#8B8FA0', fontWeight: 600 }}>
              {petSpecies(pet.species).name} · hittad {new Date(pet.foundAt).toLocaleDateString('sv-SE')}
            </span>
            {confirm === pet.id ? (
              <span style={{ display: 'flex', gap: 6, marginLeft: 'auto', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#B4552E' }}>Ta bort {pet.name} för gott?</span>
                <button onClick={() => { store.releasePet(child.id, pet.id); setConfirm(null) }}
                  style={{ fontSize: 12.5, fontWeight: 800, padding: '5px 12px', borderRadius: 8, background: '#E2574C', color: '#fff', fontFamily: 'inherit' }}>Ja, ta bort</button>
                <button onClick={() => setConfirm(null)}
                  style={{ fontSize: 12.5, fontWeight: 700, padding: '5px 10px', borderRadius: 8, background: '#EDEAE2', color: '#2A2F3A', fontFamily: 'inherit' }}>Avbryt</button>
              </span>
            ) : (
              <button onClick={() => setConfirm(pet.id)}
                style={{ marginLeft: 'auto', fontSize: 12.5, fontWeight: 700, padding: '5px 10px', borderRadius: 8, background: '#EDEAE2', color: '#2A2F3A', fontFamily: 'inherit' }}>Ta bort …</button>
            )}
          </div>
        ))}
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 12, color: '#8B8FA0' }}>
        Nästa vän kommer vid nästa nya milstolpe: en besegrad årsväktare, en erövrad värld eller var tionde träningsdag.
      </p>
    </div>
  )
}

const WEAK_REASON: Record<WeakReason, string> = {
  'aldrig-ovat': 'knappt övat',
  osaker: 'osäker',
  'latt-niva': 'mest lätta nivåer',
}

/* Träna om och backa (engine/retrain.ts). Föräldern ser exakt vilka moment
   det gäller innan något ändras, och varje ändring kräver en bekräftelse.
   Väktare, troféer, vänner och mynt rörs aldrig vid "träna om". */
function RetrainTool({ child }: { child: ChildProfile }) {
  const store = useStore()
  const weak = useMemo(() => weakMoments(child), [child])
  // Bara de som visat sig osäkra är förvalda och räknas i rubriken. Det
  // diagnosen hoppade över är inte ett problem i sig: för en ny familj stod
  // det "18 moment att se över" första dagen (granskning dec 2026).
  const unsure = weak.filter((w) => w.reason === 'osaker').length
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(() => new Set(weak.filter((w) => w.reason === 'osaker').map((w) => w.momentId)))
  const [year, setYear] = useState<SchoolYear>(child.schoolYear)
  const [confirm, setConfirm] = useState<'retrain' | 'back' | null>(null)
  const [done, setDone] = useState('')
  const btn = { fontSize: 12.5, fontWeight: 800, padding: '6px 12px', borderRadius: 8, fontFamily: 'inherit' } as const
  const years = YEAR_ORDER.slice(0, YEAR_ORDER.indexOf(child.schoolYear) + 1)
  return (
    <div style={{ background: '#F7F6F2', borderRadius: 10, padding: '10px 12px', margin: '6px 0' }}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        style={{ all: 'unset', cursor: 'pointer', fontSize: 14, fontWeight: 800 }}>
        🔁 Träna om och backa {unsure > 0 ? `· ${unsure} moment att se över` : ''} {open ? '▴' : '▾'}
      </button>
      {open && (
        <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.45 }}>
          <p style={{ margin: '0 0 8px' }}>
            Moment som räknas som klara men där {child.name} inte visat att momentet sitter: knappt övade
            (klarade via diagnos eller boss), låg träffsäkerhet, eller övade mest på lätta nivåer.
            Valda moment öppnas igen och tränas om med filmerna, i läroplanens ordning. Väktare,
            troféer, vänner och mynt behålls.
          </p>
          {weak.length === 0 ? <p style={{ margin: 0, fontWeight: 700 }}>Inga moment att se över just nu.</p> : (
            <div style={{ display: 'grid', gap: 3, maxHeight: 240, overflowY: 'auto', marginBottom: 8 }}>
              {weak.map((w) => (
                <label key={w.momentId} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={picked.has(w.momentId)} onChange={() => {
                    const next = new Set(picked)
                    if (next.has(w.momentId)) next.delete(w.momentId)
                    else next.add(w.momentId)
                    setPicked(next)
                  }} />
                  <span><strong>{yearLabel(w.year)}</strong> · {w.title}</span>
                  <span style={{ marginLeft: 'auto', color: '#8B8FA0', fontSize: 12.5, fontWeight: 700 }}>
                    {WEAK_REASON[w.reason]} · {w.practiced} svar{w.accuracy !== null ? `, ${Math.round(w.accuracy * 100)} % rätt` : ''}
                  </span>
                </label>
              ))}
            </div>
          )}
          {weak.length > 0 && (confirm === 'retrain' ? (
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, color: '#B4552E' }}>Öppna {picked.size} moment igen för {child.name}?</span>
              <button style={{ ...btn, background: '#4A56C6', color: '#fff' }} onClick={() => {
                store.retrainMoments(child.id, [...picked]); setConfirm(null); setDone(`${picked.size} moment öppnade för omträning.`)
              }}>Ja, träna om</button>
              <button style={{ ...btn, background: '#EDEAE2', color: '#2A2F3A' }} onClick={() => setConfirm(null)}>Avbryt</button>
            </span>
          ) : (
            <button disabled={picked.size === 0} style={{ ...btn, background: '#4A56C6', color: '#fff' }} onClick={() => setConfirm('retrain')}>
              Träna om valda ({picked.size})
            </button>
          ))}
          <div style={{ borderTop: '1px solid #E4E0D6', marginTop: 10, paddingTop: 8 }}>
            <strong>Backa till en årskurs.</strong> Senare årskurser stängs igen och osäkra moment där låses;
            osäkra moment i den valda årskursen tränas om och årets väktare möts på nytt. Säkra moment behålls.
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
              <select value={year} onChange={(e) => setYear(e.target.value as SchoolYear)} style={{ fontFamily: 'inherit', fontSize: 13, padding: 4 }}>
                {years.map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
              </select>
              {confirm === 'back' ? (
                <>
                  <span style={{ fontWeight: 800, color: '#B4552E' }}>Backa {child.name} till {yearLabel(year)}?</span>
                  <button style={{ ...btn, background: '#E2574C', color: '#fff' }} onClick={() => {
                    store.backToYear(child.id, year); setConfirm(null); setDone(`${child.name} är tillbaka i ${yearLabel(year)}.`)
                  }}>Ja, backa</button>
                  <button style={{ ...btn, background: '#EDEAE2', color: '#2A2F3A' }} onClick={() => setConfirm(null)}>Avbryt</button>
                </>
              ) : (
                <button style={{ ...btn, background: '#EDEAE2', color: '#2A2F3A' }} onClick={() => setConfirm('back')}>Backa …</button>
              )}
            </div>
          </div>
          {done && <p style={{ margin: '8px 0 0', fontWeight: 800, color: '#3FA87A' }}>{done}</p>}
          <p style={{ margin: '6px 0 0', fontSize: 12, color: '#8B8FA0' }}>Tips: exportera en säkerhetskopia först (Säkerhet), så kan ändringen ångras.</p>
        </div>
      )}
    </div>
  )
}

/* Uppdateringen (useAppUpdate): ett tryck i stället för att stänga appen
   två gånger. Appen letar också själv var 30:e minut. */
function AppUpdateRow() {
  const u = useAppUpdate()
  const btn = { fontSize: 12.5, fontWeight: 800, padding: '6px 12px', borderRadius: 8, fontFamily: 'inherit' } as const
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 8, fontSize: 12.5, fontWeight: 700, color: '#8B8FA0' }}>
      {u.phase === 'ready' ? (
        <button style={{ ...btn, background: '#4A56C6', color: '#fff' }} onClick={() => void u.update()}>✨ Ny version finns — uppdatera</button>
      ) : (
        <button style={{ ...btn, background: '#EDEAE2', color: '#2A2F3A' }} disabled={u.phase === 'checking'} onClick={() => void u.check()}>
          {u.phase === 'checking' ? 'Letar …' : 'Sök efter uppdatering'}
        </button>
      )}
      {u.phase === 'latest' && <span>Du har senaste versionen.</span>}
      {u.phase === 'error' && <span>Kunde inte leta just nu (offline?).</span>}
    </div>
  )
}

/** Direkt efter att ett barn lagts in: lämna över plattan, eller ett syskon till. */
function ChildAdded({ child, onAddMore, onSettings }: { child: ChildProfile; onAddMore(): void; onSettings(): void }) {
  const store = useStore()
  // Flera nya barn: vart och ett får sin knapp. Förr fick bara det sist
  // inlagda en, och för syskonet fick man gissa sig till "Lås & stäng".
  const waiting = store.household.children.filter((c) => c.id !== child.id && !c.diagnosis.done && c.diagnosis.probes.length === 0)
  return (
    <div style={{ ...pcard, maxWidth: 640 }}>
      <h4 style={{ ...h4, fontSize: 18 }}>{child.name} är tillagd ✓</h4>
      <p style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.55 }}>
        Nu kan {child.name} börja: först väljer man en hjälte, sedan kommer ”Vi lär känna varandra”, som hittar rätt nivå på ungefär tio minuter.
      </p>
      <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.55 }}>
        <strong>Låt barnet svara själv, utan hjälp.</strong> Annars hamnar nivån för högt och uppgifterna blir för svåra
        efteråt. Det finns ingen klocka, och barnet får inte se vad som blev rätt eller fel.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => { store.lockParent(); store.selectChild(child.id) }}>Ge plattan till {child.name} →</button>
        {waiting.map((c) => (
          <button key={c.id} className="btn btn-primary" onClick={() => { store.lockParent(); store.selectChild(c.id) }}>Ge plattan till {c.name} →</button>
        ))}
        <button className="btn btn-quiet" onClick={onAddMore}>+ Lägg till ett barn till</button>
        <button className="btn btn-quiet" onClick={onSettings}>Tid och inställningar</button>
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.5, color: '#5E6070' }}>Föräldraläget låses när du lämnar över. Hinner ni inte nu går det lika bra en annan dag, och barnet kan pausa mitt i. Titta gärna in i Översikt om ett par dagar.</p>
    </div>
  )
}

function NewChildForm({ onDone }: { onDone(id?: string): void }) {
  const store = useStore()
  const thisYear = new Date().getFullYear()
  const [name, setName] = useState('')
  // Inget förval: ett missat "Åk 2" gav fel startnivå. Födelseåret följer
  // årskursen tills föräldern själv ändrar det.
  const [schoolYear, setSchoolYear] = useState<SchoolYear | ''>('')
  const [ownBirthYear, setOwnBirthYear] = useState<number>()
  const birthYear = ownBirthYear ?? (schoolYear ? suggestedBirthYear(schoolYear, new Date()) : undefined)
  const [color, setColor] = useState<string>(KID_COLORS[store.household.children.length % KID_COLORS.length])
  const [minutes, setMinutes] = useState(20)

  const save = (): void => {
    if (!name.trim() || !schoolYear || birthYear === undefined) return
    onDone(store.addChild({ name: name.trim(), color, birthYear, schoolYear, dailyLimitMinutes: minutes }))
  }

  return (
    <div style={pcard}>
      <h4 style={h4}>Nytt barn</h4>
      <div style={{ display: 'grid', gap: 10 }}>
        <input
          value={name} onChange={(e) => setName(e.target.value)} placeholder="Namn"
          style={{ fontSize: 16, fontWeight: 700, padding: '10px 14px', borderRadius: 10, border: '2px solid #EDEAE2' }}
        />
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <label style={formLabel}>
            Går i:
            <select value={schoolYear} onChange={(e) => setSchoolYear(e.target.value as SchoolYear)} style={formSelect}>
              <option value="" disabled>Välj årskurs</option>
              {YEARS.map((y) => <option key={y} value={y}>{y === 'F' ? 'Förskoleklass' : `Åk ${y}`}</option>)}
            </select>
          </label>
          <label style={formLabel}>
            Född:
            <select value={birthYear ?? ''} onChange={(e) => setOwnBirthYear(Number(e.target.value))} style={formSelect}>
              <option value="" disabled>År</option>
              {Array.from({ length: 11 }).map((_, i) => {
                const y = thisYear - 4 - i
                return <option key={y} value={y}>{y}</option>
              })}
            </select>
          </label>
        </div>
        <label style={{ fontSize: 14, fontWeight: 700, display: 'flex', gap: 10, alignItems: 'center' }}>
          Tid per dag: {minutes} min
          <input type="range" min={10} max={60} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} style={{ flex: 1, accentColor: '#4A56C6' }} />
        </label>
        <p style={{ margin: 0, fontSize: 13, color: '#5E6070', lineHeight: 1.5 }}>
          När tiden är slut kan barnet själv välja upp till {SELF_EXTRA_DEFAULT_MINUTES} minuter till. Det kan du ändra eller stänga av sedan.
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, fontWeight: 700 }}>
          Färg:
          {KID_COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)} aria-label={`Färg ${c}`} style={{
              width: 26, height: 26, borderRadius: '50%', background: c,
              border: '2px solid #fff', boxShadow: color === c ? `0 0 0 3px ${c}` : '0 0 0 1px #EDEAE2',
            }} />
          ))}
        </div>
        {name.trim() && !schoolYear && (
          <p role="status" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#8A4B12' }}>Välj årskurs också, så går det att spara. Den avgör var barnet börjar.</p>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-quiet" onClick={() => onDone()}>Avbryt</button>
          <button className="btn btn-primary" onClick={save} disabled={!name.trim() || !schoolYear}>Spara barnet ✔</button>
        </div>
      </div>
    </div>
  )
}

const formLabel: React.CSSProperties = { fontSize: 14, fontWeight: 700, display: 'flex', gap: 10, alignItems: 'center' }
const formSelect: React.CSSProperties = { fontSize: 16, fontWeight: 700, padding: '8px 10px', minHeight: 44, borderRadius: 8, border: '1.5px solid #EDEAE2' }

/* ---------- Belöningar ---------- */

function RewardsTab() {
  const [confirmDelete, setConfirmDelete] = useState('')
  const store = useStore()
  const { children, rewards } = store.household
  const [childId, setChildId] = useState(children[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState<string>(BELONING_ICONS[0])
  const [targetType, setTargetType] = useState<'moments' | 'sessions' | 'term-goal'>('moments')
  const [count, setCount] = useState(5)

  if (children.length === 0) return <p style={{ fontWeight: 700 }}>Lägg till ett barn först.</p>

  const create = (): void => {
    if (!title.trim() || !childId) return
    const child = children.find((c) => c.id === childId)!
    const target =
      targetType === 'term-goal'
        ? ({ type: 'term-goal', year: child.schoolYear, term: currentTerm(), half: currentHalf() } as const)
        : ({ type: targetType, count } as const)
    store.addReward(childId, title.trim(), emoji, target)
    setTitle('')
  }

  return (
    <div style={{ maxWidth: 640 }}>
      {rewards.filter((r) => !r.redeemedAt).map((reward) => {
        const child = children.find((c) => c.id === reward.childId)
        if (!child) return null
        const progress = rewardProgress(reward, child)
        return (
          <div key={reward.id} style={{ ...pcard, display: 'flex', alignItems: 'center', gap: 12 }}>
            {isBelongIcon(reward.emoji)
              ? <BelongIcon name={reward.emoji} size={34} />
              : <span style={{ fontSize: 26 }}>{reward.emoji}</span>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: 14 }}>{reward.title}</strong>
              <span style={{ color: '#8B8FA0', fontSize: 13, fontWeight: 700 }}> · {child.name}</span>
              <div style={{ fontSize: 12.5, color: '#8B8FA0', fontWeight: 700 }}>
                {progress.label}{!progress.earned ? ` — ${progress.requirement.toLowerCase()}` : ''}
              </div>
              <div style={{ height: 7, borderRadius: 99, background: '#EDEAE2', overflow: 'hidden', marginTop: 4 }}>
                <i style={{ display: 'block', height: '100%', width: `${progress.ratio * 100}%`, background: progress.earned ? '#3FBF87' : '#FFC94D', borderRadius: 99 }} />
              </div>
            </div>
            {progress.earned ? (
              <button className="btn btn-ok" style={{ fontSize: 13, padding: '8px 16px' }} onClick={() => store.redeemReward(reward.id)}>
                Kvittera kupong ✔
              </button>
            ) : (
              // Två tryck: första frågar, andra tar bort — en belöning barnet
              // väntar på ska inte kunna försvinna av ett felpek.
              <button
                onClick={() => (confirmDelete === reward.id ? (store.deleteReward(reward.id), setConfirmDelete('')) : setConfirmDelete(reward.id))}
                style={{ fontSize: 13, fontWeight: 800, minHeight: 36, padding: '4px 12px', borderRadius: 10, border: '1.5px solid #C9C2B2', background: confirmDelete === reward.id ? '#FBE3DC' : '#fff', color: confirmDelete === reward.id ? '#8E2F1B' : '#5A5345' }}
              >{confirmDelete === reward.id ? 'Tryck igen för att ta bort' : 'Ta bort'}</button>
            )}
          </div>
        )
      })}

      <div style={pcard}>
        <h4 style={h4}>Ny belöning</h4>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {children.map((c) => (
              <button key={c.id} className="chip" onClick={() => setChildId(c.id)} style={childId === c.id ? { ...activeChip, borderColor: c.color, boxShadow: `0 0 0 2px ${c.color}` } : {}}>
                {c.name}
              </button>
            ))}
          </div>
          <input
            value={title} onChange={(e) => setTitle(e.target.value)} placeholder='T.ex. "Biokväll med pappa"'
            style={{ fontSize: 15, fontWeight: 700, padding: '10px 14px', borderRadius: 10, border: '2px solid #EDEAE2' }}
          />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {BELONING_ICONS.map((e) => (
              <button key={e} onClick={() => setEmoji(e)} aria-label={e}
                style={{ padding: 4, borderRadius: 10, lineHeight: 0, background: emoji === e ? '#EDEAE2' : 'transparent', border: emoji === e ? '2px solid #C9A24A' : '2px solid transparent' }}>
                <BelongIcon name={e} size={38} />
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 14, fontWeight: 700 }}>
            <button className="chip" onClick={() => setTargetType('moments')} style={targetType === 'moments' ? activeChip : {}}>{targetType === 'moments' ? '✓ ' : ''}Klarade moment</button>
            <button className="chip" onClick={() => setTargetType('sessions')} style={targetType === 'sessions' ? activeChip : {}}>{targetType === 'sessions' ? '✓ ' : ''}Träningsdagar</button>
            <button className="chip" onClick={() => setTargetType('term-goal')} style={targetType === 'term-goal' ? activeChip : {}}>{targetType === 'term-goal' ? '✓ ' : ''}Terminsmål (läroplan)</button>
            {targetType !== 'term-goal' && (
              <label>
                Antal:{' '}
                <select value={count} onChange={(e) => setCount(Number(e.target.value))} style={{ fontSize: 14, fontWeight: 700, padding: '3px 8px', borderRadius: 8 }}>
                  {[3, 5, 8, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            )}
          </div>
          {targetType === 'term-goal' && (
            <p style={{ margin: 0, fontSize: 13, color: '#8B8FA0', fontWeight: 600 }}>
              Kopplas till innevarande terminshalva enligt läroplanen för barnets skolår — appen räknar själv ut vilka moment som ingår.
            </p>
          )}
          <button className="btn btn-primary" onClick={create} disabled={!title.trim()}>Skapa belöning ✔</button>
        </div>
      </div>
    </div>
  )
}

// Vald knapp: ljus platta med mörk text. Blå text på chipets mörkbruna
// botten gav kontrast 2,2:1 — det valda alternativet var det svårast lästa.
const activeChip: React.CSSProperties = { background: '#FBF4E2', borderColor: '#4A56C6', color: '#26307A', textShadow: 'none', boxShadow: '0 0 0 2px #4A56C6' }

const currentTerm = (): 'HT' | 'VT' => (new Date().getMonth() >= 6 ? 'HT' : 'VT')
const currentHalf = (): 1 | 2 => {
  const m = new Date().getMonth()
  if (m >= 6) return m <= 9 ? 1 : 2 // HT: aug–okt / nov–dec
  return m <= 2 ? 1 : 2 // VT: jan–mars / april–juni
}

/* ---------- Chattloggen: full föräldrainsyn, inkl. avböjda försök ---------- */

function ChatLogCard() {
  const store = useStore()
  const { chatLog, children } = store.household
  const [showAll, setShowAll] = useState(false)
  const entries = [...chatLog].reverse()
  const shown = showAll ? entries.slice(0, 200) : entries.slice(0, 12)
  const nameOf = (id: string): string => children.find((c) => c.id === id)?.name ?? '?'

  return (
    <div style={pcard}>
      <h4 style={h4}>💬 Chattlogg ({chatLog.length})</h4>
      {chatLog.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
          Alla samtal med Pi hamnar här — inklusive avböjda försök att byta ämne. Varje meddelande
          passerar ett ämnesfilter innan det besvaras, och chatten slås på per barn under "Barn & tid".
        </p>
      ) : (
        <>
          {shown.map((e, i) => (
            <div key={i} style={{
              padding: '6px 0', borderBottom: '1px dashed #EDEAE2', fontSize: 13, lineHeight: 1.5,
              color: e.refusedOffTopic ? '#B4552E' : '#5B6070',
            }}>
              <strong style={{ color: '#2A2F3A' }}>
                {e.role === 'child' ? nameOf(e.childId) : 'Pi'}
              </strong>
              <span style={{ color: '#B0B4C2', fontSize: 11.5 }}> · {e.at.slice(5, 16).replace('T', ' ')}</span>
              {e.refusedOffTopic && <strong> · avböjt av ämnesfiltret</strong>}
              <br />
              {e.text}
              {e.scratchPng && (
                <img src={e.scratchPng} alt="Kladdyta" style={{ display: 'block', width: 120, borderRadius: 6, marginTop: 4, border: '1px solid #EDEAE2' }} />
              )}
            </div>
          ))}
          {entries.length > 12 && (
            <button onClick={() => setShowAll(!showAll)} style={{ marginTop: 8, fontSize: 13, fontWeight: 800, color: '#4A56C6' }}>
              {showAll ? 'Visa färre ▲' : `Visa alla (${entries.length}) ▼`}
            </button>
          )}
        </>
      )}
    </div>
  )
}

/* ---------- Säkerhet ---------- */

function SafetyTab({ onOpenGuide }: { onOpenGuide(): void }) {
  const store = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<Household | null>(null)
  const applyImport = (h: Household): void => {
    const hadSync = Boolean(store.household.sync)
    store.replaceHousehold(h)
    setMessage(hadSync
      ? 'Kopian är inläst. Familjesynken är avstängd på den här enheten, så att kopian inte skrivs över. Obs: slår du på synken igen hämtas molnets version, och har ett barn nyare träning där ersätter den kopian för det barnet.'
      : 'Kopian är inläst! ✔')
  }
  const [message, setMessage] = useState('')
  const days = daysSinceBackup(store.household, nowISO())

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={pcard}>
        <h4 style={h4}>💾 Säkerhetskopia</h4>
        <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
          All data bor lokalt på den här enheten. Exportera regelbundet till en fil (sparas via Filer/AirDrop) —
          det är skyddet om plattan rensas eller byts, och sättet att flytta ett barn till en ny enhet.
        </p>
        <p style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 700, color: days === null || days > 14 ? '#B4552E' : '#8B8FA0' }}>
          {days === null ? 'Ingen säkerhetskopia gjord ännu.' : days === 0 ? 'Senaste kopian: i dag.' : `Senaste kopian: för ${days} ${days === 1 ? 'dag' : 'dagar'} sedan.`}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => { exportHousehold(store.household); store.noteBackup() }}>
            Exportera nu ↓
          </button>
          <button className="btn btn-quiet" onClick={() => fileRef.current?.click()}>Läs in kopia …</button>
          <input
            ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              void importHousehold(file)
                // Finns det redan barn här ersätts de — visa först vad kopian
                // innehåller och låt föräldern bekräfta. En tom enhet har
                // inget att förlora och läser in direkt.
                .then((h) => (store.household.children.length > 0 ? setPendingImport(h) : applyImport(h)))
                .catch((err: Error) => setMessage(err.message))
              e.target.value = ''
            }}
          />
        </div>
        {pendingImport && (
          <div data-testid="import-bekrafta" style={{ marginTop: 12, padding: 12, borderRadius: 12, background: '#FBF4E2', border: '2px solid #E2B33C', color: '#35302E' }}>
            <p style={{ margin: '0 0 6px', fontWeight: 800, fontSize: 14 }}>Läsa in kopian och ersätta det som finns här?</p>
            <p style={{ margin: '0 0 4px', fontSize: 13.5, lineHeight: 1.5 }}>
              <strong>Kopian{pendingImport.lastBackupAt ? ` (gjord ${pendingImport.lastBackupAt.slice(0, 10)})` : ''}:</strong>{' '}
              {pendingImport.children.length === 0 ? 'inga barn.' : pendingImport.children.map((c) => `${c.name} — ${c.answers.length} svar`).join(', ') + '.'}
            </p>
            <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.5 }}>
              <strong>På den här enheten nu:</strong>{' '}
              {store.household.children.map((c) => `${c.name} — ${c.answers.length} svar`).join(', ')}.
              Det ersätts och går inte att få tillbaka — gör gärna en egen export först.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-quiet" onClick={() => setPendingImport(null)}>Avbryt</button>
              <button className="btn btn-primary" onClick={() => { applyImport(pendingImport); setPendingImport(null) }}>Läs in och ersätt</button>
            </div>
          </div>
        )}
        {message && <p style={{ margin: '10px 0 0', fontWeight: 700, fontSize: 13.5 }}>{message}</p>}
      </div>

      <PinCard />

      <div style={pcard}>
        <h4 style={h4}>🔍 Analysunderlag</h4>
        <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
          En mindre fil för att låta någon granska barnens nivåer: de senaste två veckornas svar, nivån per moment och
          hur appen används, till exempel avbrutna pass och överhoppade genomgångar{store.household.sync ? ', för alla barn från alla plattor (via familjesynken)' : ''}. Barnen heter
          Barn A, B och C; inga namn, kladdbilder, chattloggar eller koder följer med. Filen lämnar enheten bara
          om du själv skickar den.
        </p>
        {/* Nyckeln står bara här på enheten, aldrig i filen. */}
        <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#8B8FA0' }}>
          {store.household.children.map((c, i) => `Barn ${'ABCDEFGH'[i] ?? i + 1} = ${c.name}`).join(' · ')}
        </p>
        <button className="btn btn-quiet" onClick={() => exportAnalysis(store.household, __APP_VERSION__)}>
          Spara analysunderlag ↓
        </button>
        {store.household.sync && <AnalysisShare />}
      </div>

      <SyncCard />

      <ChatLogCard />

      <AboutCard onOpenGuide={onOpenGuide} />
    </div>
  )
}

const formatWhen = (iso: string): string =>
  new Date(iso).toLocaleString('sv-SE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/* Det synliga spåret efter "Glömt koden?": visas överst i en vecka. En
   återställning som föräldern inte själv gjort ska inte kunna gå obemärkt
   förbi — det är halva skyddet (se storage/pinReset.ts). */
function PinResetNotice() {
  const at = useStore().household.pinResetAt
  if (!at || Date.now() - new Date(at).getTime() > 7 * 86_400_000) return null
  return (
    <div style={{
      maxWidth: 640, marginBottom: 12, padding: '10px 14px', borderRadius: 12, fontSize: 13.5, fontWeight: 700,
      background: '#FFF1D6', border: '2px solid #E8A13C', color: '#5A3D0B', lineHeight: 1.5,
    }}>
      PIN-koden återställdes {formatWhen(at)} via ”Glömt koden?”. Var det inte du? Byt kontrollfråga under Säkerhet.
    </div>
  )
}

/* Byte av PIN-kod, kontrollfrågan för glömd PIN + senaste återställning. */
function PinCard() {
  const store = useStore()
  const recovery = store.household.pinRecovery
  const resetAt = store.household.pinResetAt
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [saved, setSaved] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string }>()
  const digits = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>): void => {
    set(e.target.value.replace(/\D/g, '').slice(0, 6))
    setPinMsg(undefined)
  }
  const changePin = async (): Promise<void> => {
    if (next.length < 4) return setPinMsg({ ok: false, text: 'Den nya koden behöver minst 4 siffror.' })
    if (next !== repeat) return setPinMsg({ ok: false, text: 'De nya koderna stämmer inte överens.' })
    if (!(await store.changePin(current, next))) {
      setCurrent('')
      return setPinMsg({ ok: false, text: 'Nuvarande kod stämmer inte. Koden är inte bytt.' })
    }
    setCurrent(''); setNext(''); setRepeat('')
    setPinMsg({ ok: true, text: 'PIN-koden är bytt.' })
  }
  const field: React.CSSProperties = {
    width: '100%', padding: '9px 11px', borderRadius: 10, fontSize: 14, fontWeight: 700,
    border: '2px solid var(--line)', fontFamily: 'inherit', marginBottom: 8,
  }
  return (
    <div style={pcard}>
      <h4 style={h4}>🔑 PIN-kod och kontrollfråga</h4>
      <p style={{ margin: '0 0 8px', fontSize: 13.5, fontWeight: 800 }}>Byt PIN-kod</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', columnGap: 8 }}>
        <input
          style={{ ...field, minWidth: 0 }} type="password" inputMode="numeric" autoComplete="off"
          placeholder="Nuvarande kod" aria-label="Nuvarande PIN-kod" value={current} onChange={digits(setCurrent)}
        />
        <input
          style={{ ...field, minWidth: 0 }} type="password" inputMode="numeric" autoComplete="off"
          placeholder="Ny kod" aria-label="Ny PIN-kod" value={next} onChange={digits(setNext)}
        />
        <input
          style={{ ...field, minWidth: 0 }} type="password" inputMode="numeric" autoComplete="off"
          placeholder="Upprepa ny kod" aria-label="Upprepa ny PIN-kod" value={repeat} onChange={digits(setRepeat)}
          onKeyDown={(e) => { if (e.key === 'Enter') void changePin() }}
        />
      </div>
      <button className="btn btn-primary" disabled={!current || !next || !repeat} onClick={() => void changePin()}>Byt PIN-kod</button>
      {pinMsg && (
        <p role="status" style={{ margin: '10px 0 0', fontWeight: 700, fontSize: 13.5, color: pinMsg.ok ? '#2F8F5B' : 'var(--err)' }}>{pinMsg.text}</p>
      )}
      <p style={{ margin: '16px 0 8px', fontSize: 13.5, fontWeight: 800, borderTop: '1px solid #E6E4DC', paddingTop: 14 }}>Kontrollfråga</p>
      <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
        Glömmer du koden kan du återställa den direkt genom att svara på en egen kontrollfråga. Välj något barnen
        inte kan svaret på. Utan kontrollfråga återstår en svarskod från den som förvaltar appen.
      </p>
      <p style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 700 }}>
        {recovery ? <>Nuvarande fråga: <span style={{ fontWeight: 800 }}>{recovery.question}</span></> : 'Ingen kontrollfråga vald.'}
      </p>
      <input
        style={field} type="text" placeholder={recovery ? 'Ny kontrollfråga' : 'Kontrollfråga'} autoComplete="off"
        value={question} onChange={(e) => { setQuestion(e.target.value); setSaved('') }}
      />
      <input
        style={field} type="text" placeholder="Svar" autoComplete="off"
        value={answer} onChange={(e) => { setAnswer(e.target.value); setSaved('') }}
      />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="btn btn-primary" disabled={!question.trim() || !answer.trim()}
          onClick={() => {
            void store.setPinRecovery(question, answer).then(() => { setQuestion(''); setAnswer(''); setSaved('Kontrollfrågan är sparad.') })
          }}
        >Spara kontrollfråga</button>
        {recovery && (
          <button className="btn btn-quiet" onClick={() => { void store.setPinRecovery('', '').then(() => setSaved('Kontrollfrågan är borttagen.')) }}>
            Ta bort
          </button>
        )}
      </div>
      {saved && <p style={{ margin: '10px 0 0', fontWeight: 700, fontSize: 13.5 }}>{saved}</p>}
      {resetAt && (
        <p style={{ margin: '10px 0 0', fontSize: 12.5, fontWeight: 700, color: '#8B8FA0' }}>
          Senaste återställning via ”Glömt koden?”: {formatWhen(resetAt)}.
        </p>
      )}
    </div>
  )
}

/* Familjesynk via förälderns egen Cloudflare Worker (docs/SYNC.md).
   Medvetet val (aug 2026): frivillig, ägs av föräldern, hemligheten bor
   bara på enheten — se principresonemang i PEDAGOGIK.md. */
/** Direktläsning (engine/analysis-share.ts). Hopfälld och bara med synken på:
    den kräver en koppling i Cloudflare som bara appens förvaltare har. */
function AnalysisShare() {
  const store = useStore()
  const share = store.household.analysisShare
  const on = share?.keyHash !== undefined
  const [key, setKey] = useState('')
  const create = async (): Promise<void> => {
    const next = newReadKey()
    store.setAnalysisShare(await hashReadKey(next))
    setKey(next)
  }
  const text: React.CSSProperties = { margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }
  return (
    <details style={{ marginTop: 14, borderTop: '1.5px solid #EDEAE2', paddingTop: 10 }}>
      <summary style={{ cursor: 'pointer', fontSize: 13.5, fontWeight: 800 }}>
        Direktläsning med nyckel ({on ? 'på' : 'av'})
      </summary>
      <p style={{ ...text, marginTop: 10 }}>
        För den som förvaltar appen. Den som har läsnyckeln kan när som helst läsa samma avidentifierade underlag,
        utan att du skickar en fil. Nyckeln kan inte ändra något och öppnar inte barnens profiler, men ålder, årskurs
        och tider kan peka ut barnen för den som känner er.
      </p>
      {on && <p style={text}><strong>På sedan {formatWhen(share.at)}.</strong> Nyckeln gäller tills du stänger av eller skapar en ny.</p>}
      {key && on && (
        <div role="status" style={{ marginBottom: 12 }}>
          <p style={{ ...text, marginBottom: 6 }}><strong>Kopiera läsnyckeln nu.</strong> Den visas bara en gång.</p>
          <p style={{ ...text, wordBreak: 'break-all', userSelect: 'text', fontSize: 12.5, color: '#5E6070' }}>{key}</p>
          <CopyButton text={key} label="Kopiera läsnyckeln" primary />
        </div>
      )}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-quiet" onClick={() => void create()}>{on ? 'Skapa ny läsnyckel' : 'Slå på och skapa läsnyckel'}</button>
        {on && <button className="btn btn-quiet" onClick={() => { store.setAnalysisShare(undefined); setKey('') }}>Stäng av</button>}
      </div>
    </details>
  )
}

function SyncCard() {
  const store = useStore()
  const cfg = store.household.sync
  const [endpoint, setEndpoint] = useState(cfg?.endpoint ?? '')
  const [secret, setSecret] = useState(cfg?.secret ?? '')
  const [busy, setBusy] = useState(false)

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '9px 11px', borderRadius: 10, fontSize: 14, fontWeight: 700,
    border: '2px solid var(--line)', fontFamily: 'inherit', marginBottom: 8,
  }
  return (
    <div style={pcard}>
      <h4 style={h4}>☁️ Familjesynk (mellan enheter)</h4>
      <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
        Låter barnen fortsätta på en annan enhet. Kräver en egen liten synktjänst hos Cloudflare
        (en engångsuppsättning på cirka tio minuter — stegen står här nedanför). Utan synk fungerar appen precis som vanligt på varje enhet. Senaste träningen
        för varje barn vinner; PIN och AI-nyckel synkas aldrig. Familjekoden sparas bara på den här enheten.
      </p>
      <SyncHowTo />
      <input
        style={inputStyle} type="url" placeholder="Synktjänstens adress (https://…workers.dev)"
        value={endpoint} onChange={(e) => setEndpoint(e.target.value)} autoComplete="off"
      />
      <input
        style={inputStyle} type="password" placeholder="Familjekod"
        value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off"
      />
      {secret.trim().length > 0 && secret.trim().length < 12 && (
        <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#B4552E' }}>
          Familjekoden är kort. Den är det enda som skyddar barnens data i molnet — välj gärna minst 12 tecken
          (ändras i Cloudflare-panelen, SYNC_SECRET, och sedan här på varje platta).
        </p>
      )}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="btn btn-primary"
          // https krävs: över http skickas familjekoden i klartext.
          disabled={!/^https:\/\//i.test(endpoint.trim()) || !secret.trim()}
          onClick={() => store.setSyncConfig({ endpoint: endpoint.trim(), secret: secret.trim() })}
        >Spara</button>
        <button
          className="btn btn-quiet"
          disabled={!cfg || busy}
          onClick={() => { setBusy(true); void store.syncNow().finally(() => setBusy(false)) }}
        >{busy ? 'Synkar …' : 'Synka nu ⟳'}</button>
        {cfg && (
          <button className="btn btn-quiet" onClick={() => { store.setSyncConfig(null); setEndpoint(''); setSecret('') }}>
            Slå av synk
          </button>
        )}
      </div>
      <p style={{ margin: '10px 0 0', fontWeight: 700, fontSize: 13 }}>
        {cfg ? (store.syncStatus ?? 'Synk är på — hämtar vid start, laddar upp efter ändringar.') : 'Synk är av — all data bor bara på den här enheten.'}
      </p>
    </div>
  )
}

function AboutCard({ onOpenGuide }: { onOpenGuide(): void }) {
  return (
    <>
      <div style={pcard}>
        <h4 style={h4}>ℹ️ Om appen</h4>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
          Räknarnas rike följer Lgr22:s centrala innehåll för matematik F–åk 6. Uppgifterna genereras av appens egen kod
          (aldrig AI), svårigheten anpassas efter varje barn, och repetition schemaläggs med växande intervall.
          All data bor lokalt på enheten. <strong>AI-chatt, molnröst och synk är avstängda tills du själv slår på dem.</strong> Då gäller: när AI-chatten Pi är PÅ skickas barnets förnamn, ålder,
          uppgiftstexten, det barnet skriver och eventuella kladdbilder till den valda AI-leverantören — inget annat,
          och aldrig framsteg, tider eller belöningar. Finns en Gemini-nyckel inlagd används dessutom Googles röst
          för uppläsningen, för alla barn (kan stängas av under Uppläsningsröst): då skickas texten i varje uppgift som visas dit (rösten förbereds innan
          barnet trycker på Lyssna), och i textuppgifter kan barnens förnamn stå med. Och om familjesynk är PÅ speglas speldatat till din
          egen synktjänst hos Cloudflare (din lagring, din kod — se Säkerhet ovan).
          Skriver du en synpunkt i Översikt och trycker på Skicka till Bobo skickas texten, appens version och enhetstypen, inget annat.
        </p>
        <p style={{ margin: '10px 0 0', fontSize: 12.5, fontWeight: 700, color: '#8B8FA0' }}>
          Version {__APP_VERSION__} · byggd {__BUILD_TIME__} UTC
        </p>
        <AppUpdateRow />
        <button className="btn btn-quiet" style={{ marginTop: 10 }} onClick={onOpenGuide}>Öppna kom igång-guiden</button>
        <NewsArchive />
      </div>
    </>
  )
}

import { WORLD_GIFTS } from '../../domain/world-gifts'
import { dayWorkGoal } from '../../engine/daywork'
import { Suspense, lazy, useState } from 'react'
import type { ChildProfile } from '../../domain/types'
import { YEAR_ORDER, momentById } from '../../domain/curriculum'
import { WORLDS } from '../../domain/worlds'
import { yearLabel } from '../../domain/guardians'
import { BLIXT_TESTS } from '../../engine/blixt'
import { currentMomentId } from '../../engine/progress'
import { GROWTH_VERSION, STAGE_FROM, masteredCount, petDay, petStage } from '../../engine/pet-home'
import { PET_ORDER, emptyPetProgress } from '../../domain/pet-home'
import { useStore } from '../store'
import { CAMP_ALL_GIFTS_KEY, CAMP_DAY_KEY, campDay, testAllGifts } from '../campDay'
import { LESSONS } from '../../domain/lessons'
import { LessonPlayer } from '../components/lessons/LessonPlayer'

/* Testpanelen på kartan: hoppa direkt till strider och läger utan att
   spela fram dem. Renderas bara när __TESTLAGE__ är sant (förhandsbyggen);
   store-funktionerna har samma vakt. */

// Laddas bara i testbygget: med flaggan av försvinner både import och kod.
const TrollGame = __TESTLAGE__ ? lazy(() => import('./TrollGame')) : null
const HoppGame = __TESTLAGE__ ? lazy(() => import('./HoppGame')) : null

const PANEL: React.CSSProperties = {
  position: 'fixed', top: 'calc(70px + env(safe-area-inset-top))', left: 18, zIndex: 50,
  width: 'min(420px, calc(100vw - 36px))', maxHeight: 'calc(100% - 100px)', overflow: 'auto',
  padding: 16, display: 'grid', gap: 12, color: '#35302E',
}
const ROW: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 6 }
const H: React.CSSProperties = { margin: 0, fontSize: 13, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.06em', color: '#6E6656' }

export function TestPanel({ child }: { child: ChildProfile }) {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [lessonId, setLessonId] = useState<string | null>(null)
  const [troll, setTroll] = useState(false)
  const [hopp, setHopp] = useState(false)
  if (!__TESTLAGE__) return null
  const momentId = currentMomentId(child)
  const go = (start: () => void): void => { setOpen(false); start() }
  const patch = store.testlagePatchActiveChild
  const years = YEAR_ORDER.slice(0, YEAR_ORDER.indexOf(child.schoolYear) + 2)

  return (
    <>
      <button className="chip" onClick={() => setOpen(!open)} aria-expanded={open}>🧪 Test</button>
      {hopp && HoppGame && <Suspense fallback={null}><HoppGame child={child} onClose={() => setHopp(false)} /></Suspense>}
      {troll && TrollGame && <Suspense fallback={null}><TrollGame child={child} onClose={() => setTroll(false)} /></Suspense>}
      {lessonId && (
        <div role="dialog" aria-label="Minilektion" style={{
          position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(36,28,36,.6)',
          display: 'grid', placeItems: 'center', padding: 16, overflow: 'auto',
        }}>
          <div className="card" style={{ width: 'min(600px, 100%)', padding: 16, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{momentById(lessonId).title}</strong>
              <button className="chip" onClick={() => setLessonId(null)}>Stäng ✕</button>
            </div>
            <LessonPlayer key={lessonId} momentId={lessonId} />
          </div>
        </div>
      )}
      {open && (
        <div className="card" style={PANEL} role="dialog" aria-label="Testpanel">
          <p style={{ margin: 0, fontSize: 13 }}>Bara på testadressen. Resultat sparas på testbarnet som vanligt.</p>

          <h4 style={H}>Prov av nya idéer</h4>
          <div style={ROW}>
            <button className="btn btn-quiet" onClick={() => go(() => setTroll(true))}>Trollet räknade fel</button>
            <button className="btn btn-quiet" onClick={() => go(() => setHopp(true))}>Hoppbäcken</button>
          </div>

          <h4 style={H}>Kvällslägret</h4>
          <div style={ROW}>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, petProgress: { ...c.petProgress, coins: c.petProgress.coins + 200 } }))}>+200 mynt</button>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, worldGifts: WORLD_GIFTS.map((g) => g.id) }))}>Alla världsgåvor</button>
            {/* Lägret öppnar när hela dagens mattetid är gjord (okt 2026). */}
            <button className="btn btn-quiet" onClick={() => patch((c) => ({
              ...c,
              usageSeconds: { ...c.usageSeconds, [new Date().toISOString().slice(0, 10)]: c.dailyLimitMinutes * 60 },
              // Lägret kräver också dagens uppgifter (dec 2026): fyll på med
              // kopior av senaste svaret, daterade nu.
              answers: c.answers.length === 0 ? c.answers : [
                ...c.answers,
                ...Array.from({ length: dayWorkGoal(c) }, (_, i) => ({
                  ...c.answers[c.answers.length - 1], at: new Date(Date.now() - i * 1000).toISOString(), correct: true, elapsedMs: 9000, scratchPng: undefined,
                })),
              ],
              petProgress: { ...c.petProgress, lastPracticeDay: petDay(new Date()), visit: undefined },
            }))}>Dagens mattetid och uppgifter klara (ny lägertid)</button>
            {/* Snabbtitten och stängda lägret: som en ny morgon innan något pass. */}
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, usageSeconds: { ...c.usageSeconds, [new Date().toISOString().slice(0, 10)]: 0 }, petProgress: { ...c.petProgress, lastPracticeDay: petDay(new Date(Date.now() - 86_400_000)), visit: undefined, peek: undefined } }))}>Ny dag (inget pass än)</button>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({
              ...c,
              petProgress: { ...c.petProgress, pets: [], items: [], lastPracticeDay: petDay(new Date()), visit: undefined,
                encounter: { species: 'woodland-frog', worldId: momentId ? momentById(momentId).worldId : 'talens-dal' } },
            }))}>Börja om: grodan bakom stenen</button>
            {/* Som ett barn som aldrig tränat sedan lägret kom: ingen vän,
                inget dagens pass — knappen på kartan ska då vara borta. */}
            <button className="btn btn-quiet" onClick={() => patch((c) => ({
              ...c, petProgress: { ...emptyPetProgress(), coins: c.petProgress.coins },
            }))}>Börja om från noll (ingen vän)</button>
            {/* Etapp 2 utan att spela fram milstolparna. */}
            <button className="btn btn-quiet" onClick={() => patch((c) => {
              const species = PET_ORDER.find((s) => !c.petProgress.pets.some((p) => p.species === s))
              return species ? { ...c, petProgress: { ...c.petProgress, encounter: { species, worldId: momentId ? momentById(momentId).worldId : 'talens-dal' } } } : c
            })}>Väck nästa vän</button>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({
              ...c,
              petProgress: {
                ...c.petProgress,
                pets: c.petProgress.pets.map((p) => {
                  const next = Math.min(4, petStage(c, p) + 1)
                  return { ...p, growthV: GROWTH_VERSION, masteredAtFound: masteredCount(c) - STAGE_FROM[next - 1], seenStage: petStage(c, p), freshStart: undefined }
                }),
              },
            }))}>Vännerna växer ett steg</button>
            <button className="btn btn-quiet" onClick={() => go(() => store.go('pet-home'))}>Öppna lägret</button>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, conqueredWorlds: WORLDS.map((w) => w.id) }))}>
              Erövra alla världar (alla reliker)
            </button>
          </div>

          <h4 style={H}>Lägrets årstid (dag: {campDay()})</h4>
          <div style={ROW}>
            {[['', 'Dagens datum'], ['2026-12-01', '1 dec'], ['2026-12-06', '2:a advent'], ['2026-12-13', 'Lucia'], ['2026-12-20', '4:e advent'], ['2026-12-23', '23 dec'], ['2026-12-24', 'Julafton'], ['2026-12-27', '27 dec'], ['2026-12-31', 'Nyårsafton'], ['2027-01-15', '15 jan'], ['2027-03-01', '1 mars']].map(([day, label]) => (
              <button key={label} className="btn btn-quiet" onClick={() => {
                if (day) sessionStorage.setItem(CAMP_DAY_KEY, day); else sessionStorage.removeItem(CAMP_DAY_KEY)
                setOpen(false)
              }}>{label}</button>
            ))}
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, petProgress: { ...c.petProgress, snowman: undefined } }))}>Riv snögubben</button>
            <button className="btn btn-quiet" onClick={() => { if (testAllGifts()) sessionStorage.removeItem(CAMP_ALL_GIFTS_KEY); else sessionStorage.setItem(CAMP_ALL_GIFTS_KEY, '1'); setOpen(false) }}>
              Vindskyddet: {testAllGifts() ? 'visa barnets val' : 'visa alla 14 (bara på skärmen)'}
            </button>
            <button className="btn btn-quiet" onClick={() => patch((c) => ({ ...c, petProgress: { ...c.petProgress, giftsOut: undefined } }))}>Nollställ gåvovalet</button>
          </div>

          <h4 style={H}>Minilektioner (filmerna)</h4>
          <div style={ROW}>
            {Object.keys(LESSONS).map((id) => (
              <button key={id} className="btn btn-quiet" onClick={() => { setOpen(false); setLessonId(id) }}>{momentById(id).title}</button>
            ))}
          </div>

          <h4 style={H}>Nuvarande moment{momentId ? `: ${momentById(momentId).title}` : ''}</h4>
          <div style={ROW}>
            <button className="btn btn-quiet" disabled={!momentId} onClick={() => go(() => store.startBattle(momentId!, 'check'))}>Kunskapskoll</button>
            <button className="btn btn-quiet" disabled={!momentId} onClick={() => go(() => store.startBattle(momentId!, 'star'))}>Diamantnivå</button>
            <button className="btn btn-quiet" disabled={!momentId} onClick={() => go(() => store.startSession(momentId, true))}>Fokuserat pass</button>
          </div>

          <h4 style={H}>Årsväktare</h4>
          <div style={ROW}>
            {years.map((y) => (
              <button key={y} className="btn btn-quiet" onClick={() => go(() => store.startGuardian(y))}>{yearLabel(y)}</button>
            ))}
          </div>

          <h4 style={H}>Världsbossar</h4>
          <div style={ROW}>
            {WORLDS.map((w) => (
              <button key={w.id} className="btn btn-quiet" onClick={() => go(() => store.startWorldBoss(w.id))}>{w.boss.emoji} {w.boss.name}</button>
            ))}
          </div>

          <h4 style={H}>Blixtpass</h4>
          <div style={ROW}>
            {BLIXT_TESTS.map((b) => (
              <button key={b.kind} className="btn btn-quiet" onClick={() => go(() => store.startBlixt(b.kind))}>{b.title}</button>
            ))}
          </div>
          <button className="chip" style={{ justifySelf: 'start' }} onClick={() => setOpen(false)}>Stäng</button>
        </div>
      )}
    </>
  )
}

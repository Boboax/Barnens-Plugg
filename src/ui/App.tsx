import { grantEntry, working } from './workPulse'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { setMusicScene, pauseMusic, unlockAudio, installAudioLifecycle } from '../sound'
import { Pi } from './components/Pi'
import { Splash } from './components/Splash'
import { ScreenBoundary } from './components/ScreenBoundary'
import { CampArtGate } from './components/camp/CampArtGate'
import { BattleScreen } from './screens/BattleScreen'
import { BlixtScreen } from './screens/BlixtScreen'
import { DiagnosisScreen } from './screens/DiagnosisScreen'
import { Home } from './screens/Home'
import { ParentScreen } from './screens/ParentScreen'
import { ProfileSelect } from './screens/ProfileSelect'
import { SessionScreen } from './screens/SessionScreen'
import { TimeUp } from './screens/TimeUp'
import { useStore } from './store'

// Kvällslägret laddas för sig: det öppnas högst en gång om dagen och ska
// inte göra appens första start (kartan, passet) tyngre. PWA:n precachar
// ändå filen, så lägret fungerar offline.
const PetHomeScreen = lazy(() => import('./screens/PetHomeScreen').then((m) => ({ default: m.PetHomeScreen })))

/** Skärmar där aktiv träningstid tickar mot dagens gräns. */
const TIMED_SCREENS = new Set(['session', 'check', 'boss', 'star', 'guardian', 'blixt', 'diagnosis'])
/**
 * Rundor som får SPELAS KLART även om dagstiden tar slut mitt i — att slitas
 * ut mitt i bossens klimax (och tappa striden) är den mest frustrerande
 * stunden som finns. Sedan aug 2026 gäller samma nåd även ÖVNINGSPASSET
 * (förälderns beslut): gränsen betyder "inget nytt startas efter noll",
 * inte "släpp pennan mitt i en uppgift". Värsta överdraget är ett pass
 * (~15 min) eftersom nya pass spärras på 0 kvar; tiden fortsätter ticka
 * och bokföras, så föräldrarapporten visar verklig tid.
 */
const GRACE_SCREENS = new Set(['check', 'boss', 'star', 'guardian', 'blixt', 'session'])
const TICK_SECONDS = 5
/**
 * Aktivitetsbaserad tid: klockan räknar bara när barnet faktiskt gör något.
 * Ingen pekning på 90 s → räkningen pausar tyst (att tänka länge på en
 * uppgift är okej — 90 s utan EN tryckning betyder paus, inte funderande).
 * Efter 2,5 min somnar Pi med en "är du kvar?"-skärm. Att låta plattan
 * ligga förbrukar alltså noll tid — "låta timern rinna ut" fungerar inte.
 */
const IDLE_GRACE_MS = 90_000
const IDLE_SLEEP_MS = 150_000
const IDLE_FLUSH_SECONDS = 60

export function App() {
  const store = useStore()
  const { screen, activeChild, loaded } = store
  const [showSplash, setShowSplash] = useState(true)
  const [piSover, setPiSover] = useState(false)
  const lastActivity = useRef(Date.now())

  // Profilfärgen följer barnet genom hela appen.
  useEffect(() => {
    document.documentElement.style.setProperty('--kid', activeChild?.color ?? 'var(--primary)')
  }, [activeChild?.color])

  // iOS släpper ljudet först efter en användargest.
  useEffect(() => {
    const unlock = (): void => unlockAudio()
    // Varje pekning, inte bara den första: avbryts ljudet (samtal, talsyntes)
    // krävs en ny gest för att väcka det. pointerup är den gest Safari godtar.
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('pointerup', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('pointerup', unlock)
    }
  }, [])

  // Tysta musiken när appen göms/stängs (annars spelar mp3-låten kvar i
  // bakgrunden på iOS). Återupptas automatiskt när appen blir synlig igen.
  useEffect(() => { installAudioLifecycle() }, [])

  // All interaktion räknas som aktivitet (peka, rita, skriva).
  useEffect(() => {
    const poke = (): void => {
      lastActivity.current = Date.now()
    }
    window.addEventListener('pointerdown', poke)
    window.addEventListener('keydown', poke)
    return () => {
      window.removeEventListener('pointerdown', poke)
      window.removeEventListener('keydown', poke)
    }
  }, [])

  // Musiken följer skärmen — och pausar (glömmer inte) när Pi sover.
  // Startlåten spelar på spelarvalet och FÅR spela klart in på kartan; sen
  // loopar temalåten tills en bosstrid, då bosslåtarna tar över.
  useEffect(() => {
    if (piSover) { pauseMusic(); return }
    // Bara VÄRLDSBOSSEN (klimaxstriden) får den dramatiska boss-musiken.
    // Nodens vänliga kunskapskoll ('check') och diamanten ('star') kör temalåten.
    if (screen === 'boss' || screen === 'guardian') setMusicScene('boss')
    else if (screen === 'profiles') setMusicScene('start')
    else setMusicScene('spel') // home, session, check, star, diagnosis, blixt, time-up, parent
  }, [screen, piSover])

  // Tidsbokföring: tickar bara på träningsskärmar, bara vid aktivitet,
  // bara när appen är synlig. Låser vänligt när tiden är slut.
  useEffect(() => {
    if (!activeChild || !TIMED_SCREENS.has(screen)) return
    // Pausad tid (synlig app, ingen pekning) bokförs för föräldrarapportens
    // fokusmått — samlad i klumpar så att en orörd platta inte skriver
    // hushållet var femte sekund.
    let idle = 0
    const flushIdle = (): void => { if (idle > 0) { store.addIdle(idle); idle = 0 } }
    // Tid då skärmen rörs men inget arbete görs (workPulse.ts): räknas inte
    // som mattetid, bokförs för föräldern.
    let stall = 0
    const flushStall = (): void => { if (stall > 0) { store.addStall(stall); stall = 0 } }
    grantEntry()
    const interval = window.setInterval(() => {
      const idleFor = Date.now() - lastActivity.current
      if (document.visibilityState === 'visible') {
        if (idleFor < IDLE_GRACE_MS) {
          if (working()) store.addUsage(TICK_SECONDS)
          else if ((stall += TICK_SECONDS) >= IDLE_FLUSH_SECONDS) flushStall()
        }
        else if ((idle += TICK_SECONDS) >= IDLE_FLUSH_SECONDS) flushIdle()
      }
      setPiSover(idleFor >= IDLE_SLEEP_MS)
    }, TICK_SECONDS * 1000)
    return () => { window.clearInterval(interval); flushIdle(); flushStall() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeChild?.id])

  useEffect(() => {
    if (activeChild && TIMED_SCREENS.has(screen) && !GRACE_SCREENS.has(screen)
      && store.secondsLeftToday(activeChild) <= 0) {
      store.go('time-up')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChild, screen])

  // Barnet togs bort (på en annan platta, via synken) medan det satt i ett
  // pass: skärmen blev ett tomt pergament utan knappar. Tillbaka till start.
  useEffect(() => {
    if (loaded && !activeChild && screen !== 'profiles' && screen !== 'parent') store.go('profiles')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, activeChild, screen])

  if (store.loadError) return <RescueScreen />

  if (!loaded) {
    return (
      <div style={{ minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Pi mood="glad" size={90} />
      </div>
    )
  }

  if (showSplash) return <Splash onDone={() => setShowSplash(false)} />

  const content = (() => {
    switch (screen) {
      case 'profiles': return <ProfileSelect />
      case 'home': return <Home />
      case 'session': return <SessionScreen key={activeChild?.id} />
      case 'check': return <BattleScreen kind="check" />
      case 'boss': return <BattleScreen kind="boss" />
      case 'star': return <BattleScreen kind="star" />
      case 'guardian': return <BattleScreen kind="guardian" />
      case 'blixt': return <BlixtScreen key={store.blixtKind} />
      case 'diagnosis': return <DiagnosisScreen />
      case 'parent': return <ParentScreen />
      case 'time-up': return <TimeUp />
      case 'pet-home': return (
        // Porten hämtar lägrets bilder första gången — före lägrets klocka.
        <CampArtGate onBack={() => store.go('home')}>
          <Suspense fallback={null}><PetHomeScreen key={activeChild?.id} /></Suspense>
        </CampArtGate>
      )
    }
  })()

  return (
    <>
      {/* key={screen}: ett fel på en skärm följer inte med till nästa. */}
      <ScreenBoundary key={screen} onStart={() => store.go('profiles')}>{content}</ScreenBoundary>
      {piSover && TIMED_SCREENS.has(screen) && (
        <div
          onPointerDown={() => {
            lastActivity.current = Date.now()
            setPiSover(false)
          }}
          style={{
            position: 'fixed', inset: 0, zIndex: 500,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14,
            background: 'rgba(46, 51, 80, 0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
          }}
        >
          <div className="card bounce-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '26px 36px', textAlign: 'center' }}>
            <Pi mood="sover" size={100} />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Pi tog en tupplur …</h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontWeight: 700, maxWidth: 300 }}>
              Klockan är pausad — ingen tid har gått medan du var borta. Tryck så fortsätter vi!
            </p>
            <span className="btn btn-primary">Väck Pi ▶</span>
          </div>
        </div>
      )}
    </>
  )
}

/**
 * Räddningsskärmen: den sparade datan gick inte att läsa (skadad post eller
 * ett fel i en ny version). Inget skrivs över — föräldern kan spara ner
 * datan som fil och sedan uppdatera appen eller läsa in en säkerhetskopia.
 * Förr stod appen kvar på en evig laddning utan väg ut (granskningen dec 2026).
 */
function RescueScreen() {
  const save = (): void => {
    void import('../storage/db').then(({ loadRawForRescue }) => loadRawForRescue()).then((text) => {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `barnens-plugg-radda-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
    })
  }
  return (
    <div style={{ minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="card" style={{ maxWidth: 460, textAlign: 'center', color: '#35302E' }}>
        <Pi mood="funderar" size={80} />
        <h2 style={{ margin: '8px 0' }}>Appen kunde inte läsa sin sparade data</h2>
        <p style={{ fontWeight: 600, lineHeight: 1.5 }}>
          Inget har raderats. Be en vuxen spara ner datan som en fil, och ladda sedan om appen.
          Hjälper inte det går filen att använda för att återställa barnens framsteg.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={save}>Spara datan som fil</button>
          <button className="btn btn-quiet" onClick={() => window.location.reload()}>Ladda om</button>
        </div>
      </div>
    </div>
  )
}

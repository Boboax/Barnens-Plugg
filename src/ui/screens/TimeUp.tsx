import { useState } from 'react'
import { Pi } from '../components/Pi'
import { Icon } from '../components/Icon'
import { useStore } from '../store'
import { useDocumentBackground } from '../useDocumentBackground'
import { homeSecondsLeft } from '../../engine/pet-home'
import { SELF_EXTRA_STEP_MINUTES, selfExtraLeftMinutes } from '../../engine/selftime'
import { TIME_UP } from '../../domain/spoken-lines'
import { needsReadAloud, useReadAloud } from '../useReadAloud'

/* Tiden är slut — vänligt och bestämt. Sköts av appens kod, inte av AI.
   Barnet kan själv ta "lite till" upp till ett tak som föräldern satt
   (engine/selftime.ts — inga mynt, ingen extra lägertid). Mer än så kräver
   förälderns PIN. Chatten når ingetdera. */

export function TimeUp() {
  const store = useStore()
  const child = store.activeChild
  const [showParent, setShowParent] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [checking, setChecking] = useState(false)
  // iPad-remsan bakom home-indikatorn följer nattscenens kant.
  useDocumentBackground('#14132A')

  const selfLeft = child ? selfExtraLeftMinutes(child, new Date().toISOString().slice(0, 10)) : 0
  // Den som inte läser hör rutan, och vad de två knapparna gör. PIN-rutan
  // är förälderns: när den är öppen är plattan inte längre barnets.
  const spoken = `${TIME_UP.title} ${TIME_UP.text} ${TIME_UP.bye}${selfLeft > 0 ? ` ${TIME_UP.ask} ${TIME_UP.more}` : ''}`
  useReadAloud(spoken, needsReadAloud(child?.schoolYear) && !showParent)

  const grant = async (minutes: number): Promise<void> => {
    if (!child || checking) return
    setChecking(true)
    setError(false)
    const ok = await store.verifyParentPin(pin)
    setChecking(false)
    if (!ok) { setError(true); return }
    store.grantExtraTime(child.id, minutes)
    store.go('home')
  }

  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 12, padding: 30, textAlign: 'center',
      position: 'relative', overflow: 'hidden',
      // Kvällsstämning i stället för platt pergament: Pi somnar, dagen är slut.
      background: 'radial-gradient(ellipse 95% 78% at 50% 32%, #3B3A66 0%, #24233F 55%, #14132A 100%)',
      ...({ '--ink': '#F3ECDD', '--muted': '#C9C2DE' } as React.CSSProperties),
    }}>
      {/* Stilla stjärnhimmel — lugn och ro. */}
      {Array.from({ length: 14 }).map((_, i) => {
        const s = i * 53
        return <span key={i} className="glint" aria-hidden="true" style={{
          left: `${6 + (s * 3) % 88}%`, top: `${8 + (s * 5) % 68}%`,
          width: 5 + (s % 5), height: 5 + (s % 5),
          ['--glow' as string]: '#FFF4D6', ['--dur' as string]: `${2.4 + (s % 5) * 0.5}s`,
          animationDelay: `${-(s % 6) * 0.5}s`,
        } as React.CSSProperties} />
      })}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: '100%' }}>
      <Pi mood="sover" size={110} />
      <h2 style={{ fontSize: 26, fontWeight: 900, margin: 0, color: '#FFF4D6' }}>{child ? `${TIME_UP.title.slice(0, -1)}, ${child.name}!` : TIME_UP.title}</h2>
      <p style={{ color: 'var(--muted)', fontWeight: 700, maxWidth: 420, margin: 0 }}>
        {TIME_UP.text}
      </p>
      <button className="btn btn-primary" onClick={store.leaveChild}>Hejdå Pi!</button>
      {selfLeft > 0 && (
        <>
          <button className="btn btn-quiet" onClick={() => { store.takeSelfExtra(); store.go('home') }}>
            Jag vill räkna lite till ({Math.min(SELF_EXTRA_STEP_MINUTES, selfLeft)} min)
          </button>
          <p style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 13.5, maxWidth: 380, margin: 0 }}>
            {TIME_UP.more}
          </p>
        </>
      )}
      {/* Lägret har en egen kort klocka som inte drar av mattetiden — en
          kvällsstund med vännerna är ett mjukt avslut, inte mer skärmtid
          (15 min/dag, kan inte fyllas på). */}
      {child && homeSecondsLeft(child, new Date()) > 0 && (
        <button className="btn btn-quiet" onClick={() => store.go('pet-home')}>Säg godnatt i Kvällslägret</button>
      )}

      {/* Föräldrautväg: mer tid idag kräver PIN. Diskret så barnet inte tjatar. */}
      {!showParent ? (
        <button
          className="chip"
          style={{ marginTop: 18, opacity: 0.75 }}
          onClick={() => setShowParent(true)}
        ><Icon name="las" size={13} style={{ marginRight: 5 }} /> Förälder: ge extra tid idag</button>
      ) : (
        <div className="card" style={{ marginTop: 14, maxWidth: 340, width: '100%' }}>
          <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 8 }}>Extra tid idag (förälder)</div>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Föräldra-PIN"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError(false) }}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 18, fontWeight: 800,
              border: `2.5px solid ${error ? 'var(--coral)' : 'var(--line)'}`, textAlign: 'center',
              fontFamily: 'inherit', letterSpacing: 4,
            }}
          />
          {error && (
            <div style={{ color: 'var(--coral)', fontWeight: 800, fontSize: 12.5, marginTop: 6 }}>
              {store.pinLockedMinutes() > 0 ? `För många försök — vänta ${store.pinLockedMinutes()} min.` : 'Fel PIN — försök igen.'}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'center' }}>
            <button className="btn btn-primary" disabled={checking || pin.length === 0} onClick={() => void grant(10)}>
              +10 min
            </button>
            <button className="btn btn-primary" disabled={checking || pin.length === 0} onClick={() => void grant(20)}>
              +20 min
            </button>
          </div>
          <div style={{ color: '#35302E', fontWeight: 700, fontSize: 13, marginTop: 8 }}>
            Gäller bara idag — i morgon räknas den vanliga tiden igen.
          </div>
        </div>
      )}
      </div>
    </div>
  )
}

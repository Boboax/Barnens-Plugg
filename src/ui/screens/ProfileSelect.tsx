import { useState } from 'react'
import { isChristmas } from '../../domain/gift-card'
import { sfx } from '../../sound'
import { Avatar } from '../components/Avatar'
import { Icon, HeroImg } from '../components/Icon'
import { InstallFirst } from '../components/InstallFirst'
import { TrialRun } from '../components/TrialRun'
import { SoundToggle } from '../components/SoundToggle'
import { installTarget, runsStandalone } from '../platform'
import { useStore } from '../store'
import { isTestChild, testFamily } from '../testlage/testFamily'
import { useAppUpdate } from '../useAppUpdate'

/* Startskärmen: den målade valvbakgrunden (public/art/startbg.webp) med
   titel, Pi och spelarval på en mjuk mörkscrim så texten är läsbar mot
   målningen. Om bilden inte laddats faller bakgrunden till varm gradient. */

const startBg = `${import.meta.env.BASE_URL}art/startbg.webp`
const logo = `${import.meta.env.BASE_URL}art/logo.webp`

export function ProfileSelect() {
  const store = useStore()
  const appUpdate = useAppUpdate()
  const { children } = store.household
  // Tom enhet i en webbläsare: hemskärmen först, sedan PIN och barn.
  const [wantsInstall, setInstallFirst] = useState(() =>
    !store.hasPin && !runsStandalone() && installTarget(navigator.userAgent, navigator.maxTouchPoints) !== 'dator')
  const installFirst = wantsInstall && children.length === 0
  // Musiken styrs centralt i App (musikregissören) utifrån skärmen.

  const [trial, setTrial] = useState(false)
  if (trial) return <TrialRun onClose={() => setTrial(false)} />

  const nameShadow = '0 2px 5px rgba(0,0,0,.7)'

  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 10, padding: 24, position: 'relative', overflow: 'hidden',
      // Installationsrutan är hög på en telefon och måste gå att rulla.
      ...(installFirst ? { height: '100%', overflowY: 'auto', justifyContent: 'safe center' } : {}),
      background: `url(${startBg}) center / cover, linear-gradient(180deg, #FFEFC9 0%, var(--bg) 65%)`,
    }}>
      {/* Mjuk mörkscrim i mitten så titel och namn lyfter mot målningen. */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 70% at 50% 52%, rgba(20,15,25,.5), rgba(20,15,25,0) 75%)',
      }} />

      <img
        src={logo}
        alt="Räknarnas rike — Matteäventyret"
        className="float-soft"
        style={{
          position: 'relative', zIndex: 1, width: 'min(560px, 82%)', height: 'auto',
          filter: 'drop-shadow(0 6px 16px rgba(0,0,0,.55))', marginBottom: 4,
        }}
      />

      {installFirst ? (
        <InstallFirst onContinue={() => setInstallFirst(false)} onTry={() => setTrial(true)} />
      ) : children.length === 0 ? (
        <>
          <p style={{ color: '#F3E9D6', fontWeight: 700, maxWidth: 420, textAlign: 'center', position: 'relative', zIndex: 1, background: 'rgba(22, 17, 28, .74)', padding: '10px 18px', borderRadius: 16 }}>
            {isChristmas(new Date()) ? 'God jul! ' : 'Välkommen! '}En vuxen sätter upp appen först: välj en PIN-kod och lägg in barnen.
            <span style={{ display: 'block', marginTop: 6, fontSize: 14 }}>Matte för förskoleklass till åk 6. Ingen reklam, inga konton. Allt sparas på plattan.</span>
          </p>
          <button className="btn btn-primary" style={{ position: 'relative', zIndex: 1 }} onClick={() => store.go('parent')}>
            Kom igång (förälder) →
          </button>
          <button className="btn btn-quiet" style={{ position: 'relative', zIndex: 1 }} onClick={() => setTrial(true)}>Prova en uppgift</button>
        </>
      ) : (
        <>
          {/* Egen platta: bakgrunden går från ljus himmel till mörk skog (kontrastregeln). */}
          <p style={{ color: '#F3E9D6', fontWeight: 800, margin: '2px 0 10px', position: 'relative', zIndex: 1, background: 'rgba(22, 17, 28, .74)', padding: '6px 16px', borderRadius: 999 }}>Vem ska räkna idag?</p>
          <div style={{ display: 'flex', gap: 30, flexWrap: 'wrap', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
            {children.map((child, i) => (
              <button
                key={child.id}
                className="bounce-in"
                onClick={() => { sfx.whoosh(); store.selectChild(child.id) }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15, color: '#FBF3DE', textShadow: nameShadow, fontFamily: 'inherit', animationDelay: `${i * 0.12}s` }}
              >
                <span className="float-soft" style={{ animationDelay: `${i * 0.4}s`, filter: 'drop-shadow(0 6px 12px rgba(0,0,0,.55))', display: 'flex', alignItems: 'flex-end', height: child.hero ? 190 : 92 }}>
                  {child.hero
                    ? <HeroImg kind={child.hero} variant="figur" style={{ height: 190, width: 'auto', maxWidth: 150 }} />
                    : <Avatar child={child} size={92} />}
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'rgba(22, 17, 28, .74)', padding: '6px 16px', borderRadius: 14, textShadow: 'none' }}>
                  {child.name}
                  <span style={{ fontWeight: 700, color: '#EADFC6', fontSize: 13 }}>
                    {child.diagnosis.done ? `åk ${child.schoolYear === 'F' ? 'F' : child.schoolYear}` : 'ny spelare'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Testläget: bara på testadresserna (förhandsbyggen), aldrig hos barnen. */}
      {__TESTLAGE__ && (
        <div className="card" style={{ position: 'relative', zIndex: 1, marginTop: 18, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          <strong>🧪 Testläge</strong>
          <button className="btn btn-quiet" onClick={() => store.testlageAddChildren(testFamily(new Date()))}>Skapa testfamilj</button>
          {children.some(isTestChild) && (
            <button className="btn btn-quiet" onClick={() => store.testlageRemoveChildren(isTestChild)}>Ta bort testbarnen</button>
          )}
        </div>
      )}

      {/* Hörnknapparna hålls undan tills rutan är läst: de täckte den på
          telefon, och "Förälder" leder till PIN-koden som ska vänta. */}
      {!installFirst && <>
      <span style={{ position: 'fixed', left: 18, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 2 }}><SoundToggle openUp /></span>
      {/* Ny version nedladdad: ett tryck aktiverar den (useAppUpdate). Bara
          här och i föräldraläget — aldrig mitt i ett pass. */}
      {appUpdate.phase === 'ready' && (
        <button className="btn btn-primary" onClick={() => void appUpdate.update()} style={{
          position: 'fixed', bottom: 'calc(40px + env(safe-area-inset-bottom))', left: '50%', transform: 'translateX(-50%)', zIndex: 3,
          whiteSpace: 'nowrap',
        }}>✨ Ny version finns — uppdatera</button>
      )}
      {/* Version + synkstatus på en egen mörk platta (kontrast mot den målade
          bakgrunden). Föräldern ska på VARJE platta kunna se om den synkar —
          annars syns inte varför en borttagen profil ligger kvar på en iPad. */}
      {children.length > 0 && <span style={{
        position: 'fixed', bottom: 'calc(8px + env(safe-area-inset-bottom))', left: '50%', transform: 'translateX(-50%)', zIndex: 2,
        fontSize: 11, fontWeight: 700, color: '#F3E6CC', background: 'rgba(28,22,26,.72)', borderRadius: 999, padding: '3px 10px',
        whiteSpace: 'nowrap', maxWidth: 'calc(100vw - 220px)', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>v{__APP_VERSION__} · {store.household.sync ? `☁ ${store.syncStatus ?? 'synkar …'}` : 'synk av på den här plattan'}</span>}
      <button
        className="chip"
        onClick={() => store.go('parent')}
        style={{ position: 'fixed', right: 18, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 2, display: 'flex', alignItems: 'center', gap: 6 }}
      ><Icon name="las" size={14} /> Förälder</button>
      </>}
    </div>
  )
}

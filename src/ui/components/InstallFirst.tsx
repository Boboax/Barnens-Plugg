import { useState } from 'react'
import { isChristmas } from '../../domain/gift-card'
import { installTarget, isPhoneScreen, type InstallTarget } from '../platform'
import { CopyButton, appUrl } from './SetupHelp'
import { ShareButtons } from './ShareButtons'

/* Det första en inbjuden familj ser på en tom enhet (dec 2026).

   Hemskärmsappen på iPad/iPhone har egen lagring. Kom igång-guiden sa det
   först EFTER att PIN-koden skapats — då fick föräldern börja om. Därför
   visas stegen här, före PIN-koden. Den som vill kan alltid fortsätta i
   webbläsaren. */

const STEPS: Record<Exclude<InstallTarget, 'dator'>, string[]> = {
  'ios-safari': [
    'Tryck på Dela-knappen: fyrkanten med en pil uppåt, bredvid adressen högst upp.',
    'Välj ”Lägg till på hemskärmen” och sedan ”Lägg till”. Syns det inte? Rulla neråt i listan.',
    'Gå till hemskärmen och öppna Räknarnas rike där.',
  ],
  'ios-annan': [
    'Kopiera länken här nedanför och öppna den i Safari.',
    'Tryck på Dela-knappen i Safari (fyrkanten med en pil uppåt) och välj ”Lägg till på hemskärmen”.',
    'Öppna Räknarnas rike från hemskärmen.',
  ],
  android: [
    'Öppna webbläsarens meny (tre prickar).',
    'Välj ”Installera app” eller ”Lägg till på startskärmen”.',
    'Öppna Räknarnas rike från startskärmen.',
  ],
}

export function InstallFirst({ onContinue, onTry }: { onContinue(): void; onTry(): void }) {
  const [target] = useState(() => installTarget(navigator.userAgent, navigator.maxTouchPoints))
  if (target === 'dator') return null
  const phone = isPhoneScreen(window.screen.width, window.screen.height)
  return (
    <div className="card" style={{ position: 'relative', zIndex: 1, maxWidth: 500, padding: '16px 20px', color: '#35302E' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 900 }}>{isChristmas(new Date()) ? 'God jul! Välkommen till Räknarnas rike' : 'Välkommen till Räknarnas rike!'}</h2>
      <p style={{ margin: '0 0 10px', fontSize: 14.5, lineHeight: 1.5 }}>
        Ett matteäventyr för förskoleklass till åk 6, gjort av Bobo. Ingen reklam och inga konton. Allt sparas på er
        egen platta, och den som bjöd in er ser inget av det.
      </p>
      {phone && (
        <p style={{ margin: '0 0 10px', fontSize: 14.5, lineHeight: 1.5, background: '#FBF3E6', border: '1.5px solid #E8D4AE', borderRadius: 10, padding: '8px 12px' }}>
          <strong>Appen är gjord för iPad.</strong> På telefon fungerar inte allt, till exempel är bosstriderna
          svåra att spela. Skicka länken till en iPad i stället.
          <span style={{ display: 'block', marginTop: 8 }}>
            <ShareButtons text="Räknarnas rike, matteappen till iPad:" url={appUrl()} shareLabel="Skicka länken till en iPad" copyLabel="Kopiera länken" />
          </span>
        </p>
      )}
      <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.5 }}>
        <strong>{phone ? 'Vill du ändå prova här? Lägg appen på hemskärmen först.' : 'Börja med att lägga appen på hemskärmen.'}</strong>{' '}
        Då får den helskärm och fungerar utan internet.
        {target !== 'android' && ' Det som sparas här i webbläsaren följer inte med dit.'}
      </p>
      <ol style={{ margin: '10px 0 14px', paddingLeft: 22, fontSize: 14.5, lineHeight: 1.6, fontWeight: 700 }}>
        {STEPS[target].map((s) => <li key={s}>{phone ? s.replace('bredvid adressen högst upp', 'nära adressen, ibland bakom de tre prickarna') : s}</li>)}
      </ol>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {target === 'ios-annan' && <CopyButton text={appUrl()} label="Kopiera länken" primary />}
        <button className="btn btn-quiet" onClick={onContinue}>Fortsätt i webbläsaren ändå</button>
        <button className="btn btn-quiet" onClick={onTry}>Prova en uppgift först</button>
      </div>
    </div>
  )
}

import { useState } from 'react'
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
    'Tryck på Dela-knappen i Safari (fyrkanten med en pil uppåt).',
    'Välj ”Lägg till på hemskärmen” och sedan ”Lägg till”.',
    'Stäng Safari och öppna Räknarnas rike från hemskärmen.',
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
    <div className="card" style={{ position: 'relative', zIndex: 1, maxWidth: 460, padding: '16px 20px', color: '#35302E' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 900 }}>{phone ? 'Välkommen! Öppna länken på en iPad' : 'Välkommen! Lägg appen på hemskärmen först'}</h2>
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
        {phone ? 'Vill du ändå prova här? Lägg då appen på hemskärmen, så får den helskärm och fungerar utan internet.' : 'Då får den helskärm och fungerar utan internet.'}
        {' '} Gör det innan du skapar PIN-kod och lägger in barn
        {target === 'android' ? '.' : ' — det som sparas här i webbläsaren följer inte med till hemskärmen.'}
      </p>
      <ol style={{ margin: '10px 0 14px', paddingLeft: 22, fontSize: 14.5, lineHeight: 1.6, fontWeight: 700 }}>
        {STEPS[target].map((s) => <li key={s}>{s}</li>)}
      </ol>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {target === 'ios-annan' && <CopyButton text={appUrl()} label="Kopiera länken" primary />}
        <button className="btn btn-quiet" onClick={onContinue}>Fortsätt i webbläsaren ändå</button>
        <button className="btn btn-quiet" onClick={onTry}>Prova en uppgift först</button>
      </div>
    </div>
  )
}

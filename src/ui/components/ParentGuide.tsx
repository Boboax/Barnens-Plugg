import type { ReactNode } from 'react'
import { runsStandalone } from '../platform'
import { useStore } from '../store'

/* ============================================================
   Kom igång-guiden (dec 2026).

   Appen delas nu med andra familjer, och en ny förälder möttes av ett
   tomt föräldraläge utan att veta i vilken ordning saker ska göras.
   Den visades först direkt efter PIN-koden, men sex steg innan barnet fick
   börja var för mycket (dec 2026). Nu går föräldern raka vägen till att
   lägga in barn, Översikt påminner om resten, och guiden är uppslagsverket
   under Säkerhet → Om appen.

   Ordningen är medveten: hemskärmen FÖRST, eftersom iPad/iPhone ger
   hemskärmsappen en egen lagring — det som lagts in i Safari följer inte
   med dit. Stegen bockas av utifrån hushållets faktiska läge; guiden
   sparar inget eget tillstånd.
   ============================================================ */

export type GuideTarget = 'barn' | 'sakerhet'

const card: React.CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const body: React.CSSProperties = { margin: 0, fontSize: 13.5, lineHeight: 1.55 }

function Step({ n, title, done, children, action }: {
  n: number; title: string; done?: boolean; children: ReactNode; action?: ReactNode
}) {
  return (
    <div style={{ ...card, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <span aria-hidden="true" style={{
        flexShrink: 0, width: 30, height: 30, borderRadius: 99, display: 'grid', placeItems: 'center',
        fontWeight: 900, fontSize: 14, color: '#fff', background: done ? '#2F8F5B' : '#2E3350',
      }}>{done ? '✓' : n}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h4 style={{ margin: '4px 0 6px', fontSize: 14.5, fontWeight: 800 }}>
          {title}{done && <span style={{ color: '#2F8F5B', fontWeight: 700 }}> — klart</span>}
        </h4>
        <div style={body}>{children}</div>
        {action && <div style={{ marginTop: 10 }}>{action}</div>}
      </div>
    </div>
  )
}

export function ParentGuide({ onGo, onClose }: { onGo(tab: GuideTarget): void; onClose(): void }) {
  const { household } = useStore()
  const { children } = household
  const standalone = runsStandalone()

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={card}>
        <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 900 }}>Kom igång</h3>
        <p style={body}>
          Steg 1–3 räcker för att börja. Resten kan vänta tills barnet är igång; Översikt påminner dig. Allt sparas
          på den här enheten. Det finns inga konton, och inget om barnen skickas iväg av sig självt.
          Appen är gjord för iPad; på iPhone och andra telefoner fungerar inte allt.
        </p>
      </div>

      <Step n={1} title="Lägg appen på hemskärmen" done={standalone}>
        {standalone ? (
          <>Appen körs från hemskärmen. Den fungerar då i helskärm och utan internet (Kvällslägrets bilder hämtas första gången lägret öppnas).</>
        ) : (
          <>
            Gör det här först. iPad/iPhone: öppna sidan i Safari, tryck på Dela-knappen och välj
            ”Lägg till på hemskärmen”. Android: webbläsarens meny → ”Installera app”. Appen fungerar då i
            helskärm och utan internet (Kvällslägrets bilder hämtas första gången lägret öppnas).
            <br /><br />
            <strong>Viktigt på iPad/iPhone:</strong> hemskärmsappen har egen lagring. PIN-kod och barn som lagts
            in här i webbläsaren följer inte med, så öppna appen från hemskärmen och gör resten av stegen där.
          </>
        )}
      </Step>

      <Step
        n={2} title="Lägg till barn" done={children.length > 0}
        action={<button className="btn btn-primary" onClick={() => onGo('barn')}>Till Barn & tid →</button>}
      >
        Ange förnamn, födelseår och årskurs för varje barn. Årskursen avgör var barnet börjar och hur långa
        passen är. Namnet stannar på enheten.
      </Step>

      <Step n={3} title="Låt barnet göra ”Vi lär känna varandra”" done={children.some((c) => c.diagnosis.done)}>
        Första gången barnet öppnar sin profil väljer det en hjältefigur (du kan byta den senare under Barn & tid). Sedan får det ett antal uppgifter som placerar det på rätt nivå.
        Barnet får inte veta vad som blev rätt eller fel, och det finns ingen klocka. Låt barnet svara själv,
        utan hjälp — annars hamnar det för högt och möter för svåra uppgifter efteråt.
      </Step>

      <Step
        n={4} title="Sätt tidsgräns"
        action={<button className="btn btn-quiet" onClick={() => onGo('barn')}>Till Barn & tid →</button>}
      >
        Varje barn har en egen tid per dag (10–60 minuter, förvalt 20). Bara aktiv tid räknas. När tiden är
        slut stängs träningen för dagen; du kan ge extra minuter med PIN-koden. Tiden räknas bara medan barnet
        faktiskt besvarar uppgifter (eller ser en genomgång) — att bara röra skärmen räcker inte. Kvällslägret
        öppnar när tiden är gjord och barnet har gjort dagens uppgifter; rätt eller fel spelar ingen roll. Tiden följer plattans datum:
        lås gärna "Datum och tid" med iPadens Skärmtid, så kan dagen inte ställas om. När tiden är slut
        kan barnet själv välja tio minuter till, utan PIN, upp till ett tak du sätter per barn (förvalt 20 minuter per dag,
        går att stänga av). Det ger inga mynt och ingen extra lägertid.
      </Step>

      <Step
        n={5} title="Exportera en säkerhetskopia" done={Boolean(household.lastBackupAt)}
        action={<button className="btn btn-quiet" onClick={() => onGo('sakerhet')}>Till Säkerhet →</button>}
      >
        Eftersom allt bor på enheten försvinner barnens framsteg om plattan rensas eller byts. Exportera en
        fil när barnen kommit igång och sedan regelbundet. Samma fil används för att flytta ett barn till en
        ny enhet (”Läs in kopia”).
      </Step>

      <Step
        n={6} title="Välj kontrollfråga för PIN-koden" done={Boolean(household.pinRecovery)}
        action={<button className="btn btn-quiet" onClick={() => onGo('sakerhet')}>Till Säkerhet →</button>}
      >
        Med en kontrollfråga kan du återställa en glömd PIN-kod direkt. Välj något barnen inte kan svaret på.
        Där byter du också själva koden. Har en familj du bjudit in glömt sin kod hjälper du dem under Bjud in.
      </Step>

      <div style={card}>
        <h4 style={{ margin: '0 0 6px', fontSize: 14.5, fontWeight: 800 }}>Bra att veta</h4>
        <p style={body}>
          AI-chatten ”Mattekompisen Pi” är avstängd tills du lägger in en egen AI-nyckel under Barn & tid. Vi rekommenderar Claude.
          Allt annat — uppgifter, förklaringar, filmer, uppläsning och rapporter — fungerar utan nyckel och
          utan kostnad. Rösten i filmerna, ledtrådarna, berättelsen och förskoleklassens uppgifter, och hos bossarna, är datorgjord. Steg för steg för nyckeln står vid AI-chatten under Barn & tid.
          <br /><br />
          Flera enheter? Familjesynken under Säkerhet låter barnen fortsätta på en annan platta. Den kräver en egen
          liten tjänst hos Cloudflare; stegen står där. Vill du bjuda in en annan familj gör du ett
          presentkort med QR-kod under Bjud in; de får en helt egen familj på sin egen enhet.
        </p>
      </div>

      <button className="btn btn-primary" onClick={onClose}>Stäng guiden</button>
    </div>
  )
}

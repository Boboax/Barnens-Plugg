/* ============================================================
   Bjud in en annan familj + steg-för-steg för synk och AI-nyckel
   (dec 2026, på förälderns begäran).

   En gästfamilj får ALDRIG del av värdfamiljens data: inbjudan är bara
   appens adress. Den som öppnar den på sin egen enhet får en egen tom
   familj med egen PIN — princip 6 (all data lokalt, inga konton) står
   orörd. Synk och AI-nyckel sätter gästfamiljen upp själv, med sin EGEN
   Cloudflare-tjänst och sin EGEN nyckel; därför finns stegen här i appen
   och inte bara i repots docs/.
   ============================================================ */
import { useState, type CSSProperties, type ReactNode } from 'react'
import workerCode from '../../../cloud/sync-worker.js?raw'

const card: CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const h4: CSSProperties = { margin: '0 0 8px', fontSize: 15, fontWeight: 800 }
const body: CSSProperties = { margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }
const steps: CSSProperties = { margin: '8px 0 0', paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }
const summary: CSSProperties = { cursor: 'pointer', fontSize: 13.5, fontWeight: 800, color: '#2E3350', padding: '8px 0', minHeight: 28 }

/** Appens adress utan sökväg till en viss skärm — det gästen ska öppna. */
const appUrl = (): string => new URL(import.meta.env.BASE_URL, window.location.origin).toString()

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  return (
    <button
      className={primary ? 'btn btn-primary' : 'btn btn-quiet'}
      onClick={async () => {
        setState((await copyText(text)) ? 'ok' : 'fail')
        window.setTimeout(() => setState('idle'), 2500)
      }}
    >
      {state === 'ok' ? '✓ Kopierat' : state === 'fail' ? 'Gick inte — markera och kopiera själv' : label}
    </button>
  )
}

const INVITE_TEXT =
  'Hej! Vi använder matteappen Räknarnas rike hemma. Den är gratis och utan konton: öppna länken i Safari på er egen iPad, ' +
  'lägg den på hemskärmen (Dela → Lägg till på hemskärmen) och öppna den därifrån. Sedan skapar du en egen PIN-kod och lägger in era barn. ' +
  'Allt sparas bara på er enhet.'

export function InviteCard() {
  const url = appUrl()
  const canShare = typeof navigator.share === 'function'
  return (
    <div style={card}>
      <h4 style={h4}>✉️ Bjud in en annan familj</h4>
      <p style={body}>
        Skicka appens adress till en annan förälder. När de öppnar den på sin egen iPad får de en egen, tom familj:
        egen PIN-kod, egna barn, egna inställningar. Ingenting delas mellan familjerna — de ser inte era barn och ni
        ser inte deras. Appen visar dem en Kom igång-guide när de skapat sin PIN-kod.
      </p>
      <div style={{ ...body, fontWeight: 800, wordBreak: 'break-all', background: '#F6F3EA', borderRadius: 10, padding: '8px 12px', userSelect: 'all' }}>
        {url}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {canShare && (
          <button
            className="btn btn-primary"
            onClick={() => { void navigator.share({ title: 'Räknarnas rike', text: INVITE_TEXT, url }).catch(() => { /* avbrutet */ }) }}
          >Dela inbjudan</button>
        )}
        <CopyButton text={`${INVITE_TEXT}\n${url}`} label="Kopiera inbjudan" primary={!canShare} />
      </div>
      <p style={{ ...body, margin: '10px 0 0', color: '#5E6070' }}>
        Bra att säga till dem: lägg appen på hemskärmen FÖRST och skapa PIN-koden där — hemskärmsappen har egen
        lagring. Hjältefigur väljer de per barn under Barn & tid, bland appens målade figurer. Vill de ha synk
        mellan flera enheter eller AI-rösten sätter de upp det själva med egna konton; stegen står under
        Familjesynk här nedanför och vid AI-nyckeln under Barn & tid.
      </p>
    </div>
  )
}

function HowTo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details style={{ margin: '0 0 10px', borderTop: '1.5px solid #EDEAE2', borderBottom: '1.5px solid #EDEAE2' }}>
      <summary style={summary}>{title}</summary>
      <div style={{ paddingBottom: 10 }}>{children}</div>
    </details>
  )
}

/** Stegen ur docs/SYNC.md, i appen — så att även en inbjuden familj hittar dem. */
export function SyncHowTo() {
  return (
    <HowTo title="Så sätter du upp synken — steg för steg (ca 10 min)">
      <p style={{ ...body, margin: '6px 0 0' }}>
        Du behöver ett eget gratiskonto hos Cloudflare (dash.cloudflare.com). Gör stegen på en dator. Cloudflare
        byter ibland namn på menyerna — leta då efter närmaste motsvarighet.
      </p>
      <ol style={steps}>
        <li><strong>Skapa lagringen:</strong> Storage & Databases → KV → Create a namespace. Namn: <code>plugg-sync</code>.</li>
        <li><strong>Skapa tjänsten:</strong> Workers & Pages → Create → Create Worker. Namn: <code>plugg-sync</code> → Deploy.</li>
        <li>
          <strong>Lägg in koden:</strong> tryck Edit code, radera exempelkoden, klistra in koden nedan → Deploy.
          <div style={{ margin: '8px 0' }}><CopyButton text={workerCode} label="Kopiera synktjänstens kod" /></div>
        </li>
        <li><strong>Koppla lagringen:</strong> tjänstens sida → Settings → Bindings → Add → KV namespace. Variable name: <code>PLUGG_KV</code>, Namespace: <code>plugg-sync</code>.</li>
        <li><strong>Välj familjekod:</strong> Settings → Variables and Secrets → Add. Type: Secret, Name: <code>SYNC_SECRET</code>, Value: en lång egen kod (minst 16 tecken, t.ex. tre slumpord och siffror).</li>
        <li><strong>Kopiera tjänstens adress</strong> (ser ut som https://plugg-sync.DITTKONTO.workers.dev).</li>
        <li><strong>I appen, på varje enhet:</strong> skriv adressen och familjekoden i fälten här nedanför → Spara → Synka nu.</li>
      </ol>
      <p style={{ ...body, margin: '8px 0 0', color: '#5E6070' }}>
        Datat ligger i ditt eget Cloudflare-konto och kan raderas där när som helst. Gratisnivån räcker. Dela aldrig
        familjekoden med en annan familj — då blandas barnens profiler ihop.
      </p>
    </HowTo>
  )
}

export function AiKeyHowTo() {
  return (
    <HowTo title="Så skaffar du en Gemini-nyckel — steg för steg (ca 5 min)">
      <ol style={steps}>
        <li>Öppna aistudio.google.com och logga in med ett eget Google-konto (en vuxens).</li>
        <li>Välj ”Get API key” och skapa en ny nyckel. Godkänn villkoren om Google frågar.</li>
        <li>Kopiera nyckeln (en lång rad tecken).</li>
        <li>Klistra in den i fältet här nedanför, välj Gemini och tryck Spara. Tryck sedan ”Testa anslutningen”.</li>
        <li>Slå på chatten för de barn som ska ha den. Rösten väljer du under Uppläsningsröst.</li>
      </ol>
      <p style={{ ...body, margin: '8px 0 0', color: '#5E6070' }}>
        Nyckeln sparas bara på den här enheten och följer inte med i säkerhetskopian eller synken — lägg in den på
        varje enhet. Dela den inte med andra: det som skickas med nyckeln räknas på ditt konto. Google byter ibland
        namn på knapparna; leta då efter ”API key”.
      </p>
    </HowTo>
  )
}

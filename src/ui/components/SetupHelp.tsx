/* ============================================================
   Steg för steg för synk och AI-nyckel (dec 2026, på förälderns begäran).

   En inbjuden familj sätter upp synk och AI-nyckel själv, med sin EGEN
   Cloudflare-tjänst och sin EGEN nyckel; därför finns stegen här i appen
   och inte bara i repots docs/. Själva inbjudan bor i InvitePanel.tsx.
   ============================================================ */
import { useState, type CSSProperties, type ReactNode } from 'react'
import workerCode from '../../../cloud/sync-worker.js?raw'

const body: CSSProperties = { margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }
const steps: CSSProperties = { margin: '8px 0 0', paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }
const summary: CSSProperties = { cursor: 'pointer', fontSize: 13.5, fontWeight: 800, color: '#2E3350', padding: '8px 0', minHeight: 28 }

/** Appens adress utan sökväg till en viss skärm — det gästen ska öppna. */
export const appUrl = (): string => new URL(import.meta.env.BASE_URL, window.location.origin).toString()

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function CopyButton({ text, label, primary, disabled }: { text: string; label: string; primary?: boolean; disabled?: boolean }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  return (
    <button
      className={primary ? 'btn btn-primary' : 'btn btn-quiet'}
      disabled={disabled}
      onClick={async () => {
        setState((await copyText(text)) ? 'ok' : 'fail')
        window.setTimeout(() => setState('idle'), 2500)
      }}
    >
      {state === 'ok' ? '✓ Kopierat' : state === 'fail' ? 'Gick inte — markera och kopiera själv' : label}
    </button>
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

/** Vad Alva är och hur man provar henne (dec 2026, på förälderns begäran).
    Varningen är viktig: Safari visar sällan nedladdade röster för webbappar,
    och den vanliga rösten kan försvinna när den större laddas ner. Då blir
    appen tyst för ett barn som inte läser själv. */
export function AboutAlva() {
  return (
    <>
      <p style={{ ...body, margin: '0 0 6px', color: '#35302E' }}>
        <strong>Vad är Alva?</strong> Apples egen svenska röst. Hon är gratis och läser direkt på iPaden, utan
        internet och utan att någon text skickas iväg. Hon låter lite mer som en dator än en AI-röst. Finns hon i
        listan här nedanför: välj henne och tryck på Lyssna. Valet gäller bara den här enheten.
      </p>
      <HowTo title="Kan Alva låta bättre?">
        <p style={{ ...body, margin: 0 }}>
          Apple har en större version, ”Alva (förbättrad)”, som låter naturligare. Men på många iPads kommer appar som
          den här inte åt nedladdade röster, och då kan även den vanliga Alva försvinna ur listan. Prova därför när
          barnen inte ska räkna.
        </p>
        <ol style={steps}>
          <li>Öppna iPadens Inställningar → Tillgänglighet → Talat innehåll → Röster → Svenska → Alva och ladda ner den förbättrade. Menyn kan heta lite olika.</li>
          <li>Stäng appen helt och öppna den igen.</li>
          <li>Kom tillbaka hit, välj Alva i listan och tryck på Lyssna.</li>
          <li>Syns hon inte, eller blir det tyst? Ta bort den nedladdade rösten på samma ställe i Inställningar och starta om appen.</li>
        </ol>
      </HowTo>
    </>
  )
}

/** Stegen för den tjänst föräldern valt. Claude är förstaval sedan dec 2026:
    Googles villkor tillåter inte Gemini i appar för barn. */
export function AiKeyHowTo({ provider }: { provider: 'gemini' | 'claude' }) {
  const keep = (
    <p style={{ ...body, margin: '8px 0 0', color: '#5E6070' }}>
      Nyckeln sparas bara på den här enheten och följer inte med i säkerhetskopian eller synken — lägg in den på
      varje enhet. Dela den inte med andra: det som skickas med nyckeln räknas på ditt konto. Knapparna byter ibland
      namn; leta då efter ”API key”.
    </p>
  )
  if (provider === 'claude') {
    return (
      <HowTo title="Så skaffar du en Claude-nyckel — steg för steg (ca 5 min)">
        <ol style={steps}>
          <li>Öppna platform.claude.com och skapa ett konto (en vuxens). Det är ett eget konto, även om du redan använder Claude-appen.</li>
          <li>Köp krediter under Billing. Minsta köp är 5 dollar, och det räcker uppskattningsvis till omkring tusen frågor. Krediterna gäller i ett år. Slå bara på automatisk påfyllning om du vill det.</li>
          <li>Öppna platform.claude.com/settings/keys och skapa en ny nyckel. Välj hur länge den ska gälla.</li>
          <li>Kopiera nyckeln direkt (en lång rad tecken).</li>
          <li>Klistra in den i fältet här nedanför och tryck Spara. Tryck sedan ”Testa anslutningen”.</li>
          <li>Slå på chatten för de barn som ska ha den.</li>
        </ol>
        {keep}
      </HowTo>
    )
  }
  return (
    <>
      <p style={{ ...body, padding: '9px 12px', borderRadius: 10, background: '#FDF1E3', border: '1.5px solid #E3B98A', color: '#5A3A18', fontWeight: 700 }}>
        Googles villkor säger att Gemini inte får användas i appar som riktar sig till personer under 18 år. Därför
        rekommenderar vi Claude.
      </p>
      <HowTo title="Så skaffar du en Gemini-nyckel — steg för steg (ca 5 min)">
        <ol style={steps}>
          <li>Öppna aistudio.google.com och logga in med ett eget Google-konto (en vuxens).</li>
          <li>Välj ”Get API key” och skapa en ny nyckel. Läs villkoren innan du godkänner dem.</li>
          <li>Kopiera nyckeln (en lång rad tecken).</li>
          <li>Klistra in den i fältet här nedanför och tryck Spara. Tryck sedan ”Testa anslutningen”.</li>
          <li>Slå på chatten för de barn som ska ha den. Rösten väljer du under Uppläsningsröst.</li>
        </ol>
        {keep}
      </HowTo>
    </>
  )
}

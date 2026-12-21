/* ============================================================
   Fliken "Bjud in" (dec 2026, på förälderns begäran: det ska vara enkelt).

   "Ny användare" kan betyda tre olika saker som sätts upp på olika sätt:
   en annan familj, en egen platta till, eller ett barn till. Fliken låter
   föräldern välja vilket — annars delas lätt familjekoden till synken med
   en annan familj, och då blandas barnens profiler ihop.

   En inbjudan är BARA appens adress. Inget om familjen, barnen eller
   enheten följer med, varken i länken, texten eller QR-koden (princip 6).
   ============================================================ */
import { useMemo, type CSSProperties } from 'react'
import qrcode from 'qrcode-generator'
import { CopyButton, appUrl } from './SetupHelp'

const card: CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const h4: CSSProperties = { margin: '0 0 8px', fontSize: 15, fontWeight: 800 }
const body: CSSProperties = { margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }

const INVITE_TEXT =
  'Hej! Vi använder matteappen Räknarnas rike hemma. Den är för förskoleklass till åk 6, gratis och utan konton.\n' +
  '1. Öppna länken i Safari på er iPad.\n' +
  '2. Tryck på Dela och välj ”Lägg till på hemskärmen”.\n' +
  '3. Öppna appen från hemskärmen, välj en PIN-kod och lägg in era barn.\n' +
  'Allt sparas bara på er enhet, vi ser inget av det.'

/** QR-koden ritas som en enda SVG-bana; fyra rutors vit marginal krävs för
    att alla kameror ska hitta den. */
function QrCode({ text, size = 190 }: { text: string; size?: number }) {
  const { d, n } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(text)
    qr.make()
    const count = qr.getModuleCount()
    let path = ''
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) path += `M${c + 4},${r + 4}h1v1h-1z`
    return { d: path, n: count + 8 }
  }, [text])
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} role="img" aria-label="QR-kod med appens adress"
      shapeRendering="crispEdges" style={{ background: '#fff', borderRadius: 10, border: '1.5px solid #EDEAE2', flexShrink: 0 }}>
      <path d={d} fill="#000" />
    </svg>
  )
}

export function InvitePanel({ onGo }: { onGo(tab: 'barn' | 'sakerhet'): void }) {
  const url = appUrl()
  const canShare = typeof navigator.share === 'function'
  return (
    <div style={{ maxWidth: 640 }}>
      <div style={card}>
        <h4 style={h4}>✉️ En annan familj</h4>
        <p style={body}>
          De får en egen, tom app på sin egen enhet, med egen PIN-kod och egna barn. Ni ser aldrig varandras barn.
        </p>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
          <QrCode text={url} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <p style={body}><strong>Sitter ni bredvid varandra?</strong> Låt dem rikta sin kamera mot koden.</p>
            <p style={{ ...body, marginBottom: 8 }}><strong>På avstånd?</strong> Skicka inbjudan. Stegen de behöver står i texten.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {canShare && (
                <button
                  className="btn btn-primary"
                  onClick={() => { void navigator.share({ title: 'Räknarnas rike', text: INVITE_TEXT, url }).catch(() => { /* avbrutet */ }) }}
                >Skicka inbjudan</button>
              )}
              <CopyButton text={`${INVITE_TEXT}\n${url}`} label="Kopiera inbjudan" primary={!canShare} />
            </div>
          </div>
        </div>
        <p style={{ ...body, margin: '12px 0 0', color: '#5E6070', wordBreak: 'break-all', userSelect: 'text' }}>{url}</p>
      </div>

      <div style={card}>
        <h4 style={h4}>📱 En egen platta till, eller den andra föräldern</h4>
        <p style={body}>
          Öppna samma adress på den nya enheten och lägg appen på hemskärmen. Slå sedan på Familjesynk med samma
          familjekod på båda enheterna, så följer barnens framsteg med. PIN-koden väljs på varje enhet för sig.
          Utan synk kan du flytta barnen en gång med en säkerhetskopia. Ge aldrig familjekoden till en annan familj.
        </p>
        <button className="btn btn-quiet" onClick={() => onGo('sakerhet')}>Till synk och säkerhetskopia →</button>
      </div>

      <div style={card}>
        <h4 style={h4}>🧒 Ett barn till på den här enheten</h4>
        <p style={body}>Varje barn får en egen profil med egen nivå, egen tid och egen hjältefigur.</p>
        <button className="btn btn-quiet" onClick={() => onGo('barn')}>Till Barn & tid →</button>
      </div>
    </div>
  )
}

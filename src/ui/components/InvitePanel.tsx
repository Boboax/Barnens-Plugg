/* ============================================================
   Fliken "Bjud in" (dec 2026, på förälderns begäran: det ska vara enkelt).

   "Ny användare" kan betyda tre olika saker som sätts upp på olika sätt:
   en annan familj, en egen platta till, eller ett barn till. Fliken låter
   föräldern välja vilket — annars delas lätt familjekoden till synken med
   en annan familj, och då blandas barnens profiler ihop.

   En inbjudan är BARA appens adress. Inget om familjen, barnen eller
   enheten följer med, varken i länken, texten eller QR-koden (princip 6).
   ============================================================ */
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { qrPath } from '../giftCard'
import { GiftCardMaker } from './GiftCardMaker'
import { appUrl } from './SetupHelp'
import { ShareButtons } from './ShareButtons'
import { canHelpOthers, resetResponseFor } from '../../storage/pinReset'
import { useStore } from '../store'

const card: CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const h4: CSSProperties = { margin: '0 0 8px', fontSize: 15, fontWeight: 800 }
const body: CSSProperties = { margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }

/** Appen vet inte vilka som bjudits in, så uppföljningen skickar föräldern själv. */
const FOLLOWUP_TEXT =
  'Hej! Hur går det med Räknarnas rike? Tre saker som är bra att göra nu när ni kommit igång:\n' +
  '1. Spara en säkerhetskopia: Föräldraläge → Säkerhet → Exportera nu. Framstegen finns bara på er enhet.\n' +
  '2. Välj en kontrollfråga på samma sida, ifall ni glömmer PIN-koden.\n' +
  '3. Titta i Översikt, där står vad som går bra och var det hakar.\n' +
  'Krånglar något? Längst ner i Översikt skickar ni buggar och förslag till Bobo.'

function QrCode({ text, size = 150 }: { text: string; size?: number }) {
  const { d, n } = useMemo(() => qrPath(text), [text])
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} role="img" aria-label="QR-kod med appens adress"
      shapeRendering="crispEdges" style={{ background: '#fff', borderRadius: 10, border: '1.5px solid #EDEAE2', flexShrink: 0 }}>
      <path d={d} fill="#000" />
    </svg>
  )
}

/** Glömd PIN hos en inbjuden familj: engångskoden in, svarskoden ut. */
function PinHelp() {
  const { household } = useStore()
  const [code, setCode] = useState('')
  const [reply, setReply] = useState('')
  useEffect(() => {
    let alive = true
    setReply('')
    if (code.length === 6) void resetResponseFor(code).then((r) => { if (alive) setReply(r) })
    return () => { alive = false }
  }, [code])
  const open = canHelpOthers(household.children.map((c) => c.createdAt), Date.now())
  return (
    <div style={card}>
      <h4 style={h4}>🔑 De har glömt sin PIN-kod</h4>
      {!open ? (
        <p style={{ ...body, margin: 0 }}>
          Här kan du hjälpa dem att välja en ny kod. Det går när ett barn har funnits i din app i en vecka.
        </p>
      ) : (
        <>
          <p style={body}>
            Be dem trycka på <strong>Glömt koden?</strong> och skicka engångskoden, sex siffror, till dig. Skriv in den
            här och skicka tillbaka svarskoden. Hjälp bara en förälder du känner igen. Deras barn och framsteg påverkas inte.
          </p>
          <input
            type="text" inputMode="numeric" autoComplete="off" value={code} placeholder="Engångskod" aria-label="Engångskod"
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{ width: 190, padding: '10px 12px', fontSize: 20, fontWeight: 800, letterSpacing: 3, textAlign: 'center', border: '2px solid #D9D4C6', borderRadius: 12, background: '#fff', color: '#35302E', fontFamily: 'inherit' }}
          />
          {reply && (
            <div role="status" style={{ marginTop: 12 }}>
              <p style={{ ...body, marginBottom: 8 }}>
                Svarskod: <strong style={{ fontSize: 24, letterSpacing: 3, userSelect: 'text' }}>{reply.slice(0, 3)} {reply.slice(3)}</strong>
              </p>
              <ShareButtons
                text={`Hej! Svarskoden är ${reply}. Skriv in den i Räknarnas rike under ”Glömt koden?” och välj sedan en ny PIN-kod. Den gäller i ett dygn.`}
                shareLabel="Skicka svarskoden" copyLabel="Kopiera svarskoden"
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export function InvitePanel({ onGo }: { onGo(tab: 'barn' | 'sakerhet'): void }) {
  const url = appUrl()
  return (
    <div style={{ maxWidth: 760 }}>
      <div style={card}>
        <h4 style={{ ...h4, fontSize: 18 }}>🎁 Ge bort appen till en annan familj</h4>
        <p style={body}>
          De får en egen, tom app på sin iPad, med egen PIN-kod och egna barn. Ni ser aldrig varandras barn.
          <strong> Det krävs en iPad;</strong> på telefon fungerar inte allt.
        </p>
        <GiftCardMaker url={url} />
      </div>

      <div style={{ ...card, display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <QrCode text={url} />
        <div style={{ flex: 1, minWidth: 220 }}>
          <h4 style={h4}>Sitter ni bredvid varandra?</h4>
          <p style={body}>Låt dem rikta sin iPads kamera mot koden, så öppnas appen direkt.</p>
          <p style={{ ...body, margin: 0, color: '#5E6070', wordBreak: 'break-all', userSelect: 'text' }}>{url}</p>
        </div>
      </div>

      <div style={card}>
        <h4 style={h4}>👋 Efter ungefär en vecka</h4>
        <p style={body}>
          Hör av dig till dem du bjudit in. Appen berättar inte för dig hur det går för andra. Texten påminner om
          säkerhetskopian och frågar om något krånglar.
        </p>
        <ShareButtons text={FOLLOWUP_TEXT} shareLabel="Skicka uppföljning" copyLabel="Kopiera uppföljning" />
      </div>

      <PinHelp />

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

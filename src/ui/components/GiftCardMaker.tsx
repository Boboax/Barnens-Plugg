import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { OCCASIONS, giftMessage, suggestedOccasion, type Occasion } from '../../domain/gift-card'
import { CARD_H, CARD_W, drawGiftCard } from '../giftCard'
import { ShareButtons } from './ShareButtons'

/* Presentkortet i fliken Bjud in: föräldern skriver namnen, ser kortet och
   skickar eller skriver ut det. Namnen lever bara i den här vyn och i bilden;
   de sparas aldrig (se giftCard.ts). */

const field: CSSProperties = {
  flex: '1 1 140px', minWidth: 0, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: 16, fontWeight: 700,
  padding: '10px 12px', borderRadius: 10, border: '2px solid #D9D4C6', background: '#fff', color: '#2A2F3A',
}

export function GiftCardMaker({ url }: { url: string }) {
  const [occasion, setOccasion] = useState<Occasion>(() => suggestedOccasion(new Date()))
  const [to, setTo] = useState('')
  const [from, setFrom] = useState('')
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState('')
  const latest = useRef(0)

  // Bilden ritas i förväg: delningsmenyn på iPad öppnas bara direkt i trycket.
  useEffect(() => {
    const mine = ++latest.current
    setFile(undefined)
    const timer = window.setTimeout(() => {
      const canvas = document.createElement('canvas')
      void drawGiftCard(canvas, { occasion, to, from, url }).then(() => canvas.toBlob((blob) => {
        if (!blob || mine !== latest.current) return
        setFile(new File([blob], 'presentkort-raknarnas-rike.jpg', { type: 'image/jpeg' }))
        setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob) })
      }, 'image/jpeg', 0.92))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [occasion, to, from, url])

  const message = giftMessage(occasion, to, from)
  const canShareFile = file !== undefined && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const send = (): void => {
    if (!file) return
    if (canShareFile) {
      // Länken står i texten också: på en telefon går koden på bilden inte att rikta kameran mot.
      void navigator.share({ files: [file], text: `${message}\n${url}` }).catch(() => { /* avbrutet */ })
      return
    }
    const a = document.createElement('a')
    a.href = preview
    a.download = file.name
    a.click()
  }

  return (
    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 270px', minWidth: 0, display: 'grid', gap: 12 }}>
        <div role="radiogroup" aria-label="Tillfälle" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {OCCASIONS.map(([id, label]) => (
            <button key={id} role="radio" aria-checked={occasion === id} onClick={() => setOccasion(id)} style={{
              fontFamily: 'inherit', fontSize: 14, fontWeight: 800, minHeight: 44, padding: '0 14px', borderRadius: 99,
              border: '2px solid #2E3350', background: occasion === id ? '#2E3350' : '#fff', color: occasion === id ? '#fff' : '#2E3350',
            }}>{label}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input value={to} onChange={(e) => setTo(e.target.value.slice(0, 40))} placeholder="Till (barnen)" aria-label="Till" autoComplete="off" style={field} />
          <input value={from} onChange={(e) => setFrom(e.target.value.slice(0, 40))} placeholder="Från" aria-label="Från" autoComplete="off" style={field} />
        </div>
        <button className="btn btn-primary" disabled={!file} onClick={send}>{canShareFile || !file ? '🎁 Skriv ut eller skicka kortet' : '🎁 Spara kortet'}</button>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
          {canShareFile || !file
            ? <><strong>På papper:</strong> välj Skriv ut i menyn som öppnas. <strong>På avstånd:</strong> välj Meddelanden eller Mejl.</>
            : <>Kortet sparas som en bild. Öppna den och skriv ut, eller bifoga den i ett mejl.</>}{' '}
          Koden på kortet går till appen. Namnen hamnar bara på kortet och sparas inte.
        </p>
        <div>
          <p style={{ margin: '4px 0 8px', fontSize: 13.5, lineHeight: 1.55 }}><strong>Hellre bara ett meddelande?</strong> Där står länken och stegen.</p>
          <ShareButtons text={message} url={url} shareLabel="Skicka meddelande" copyLabel="Kopiera meddelandet" quiet />
        </div>
      </div>
      <div style={{ flex: '0 1 250px', aspectRatio: `${CARD_W} / ${CARD_H}`, borderRadius: 10, overflow: 'hidden', background: '#EDE3CB', boxShadow: '0 6px 18px rgba(40,40,60,.28)' }}>
        {preview && <img src={preview} alt="Så ser presentkortet ut" style={{ display: 'block', width: '100%', height: '100%' }} />}
      </div>
    </div>
  )
}

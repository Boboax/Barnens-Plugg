/* ============================================================
   Korten överst och nederst i Översikt (dec 2026): nyheter, det som
   återstår att ordna, vad som är normalt i början, och synpunkter.
   Villkoren bor i engine/onboarding.ts. Korten ger föräldern
   information — de ändrar aldrig barnens tid, framsteg eller belöningar.
   ============================================================ */
import { useState, type CSSProperties, type ReactNode } from 'react'
import { NEWS } from '../../domain/news'
import { inFirstWeeks, pendingSetup, unreadNews } from '../../engine/onboarding'
import { useParentNote } from '../parentNotes'
import { deviceName, runsStandalone } from '../platform'
import { useStore } from '../store'
import { ShareButtons } from './ShareButtons'

const card: CSSProperties = {
  background: '#fff', borderRadius: 14, padding: '14px 16px',
  boxShadow: '0 2px 8px rgba(40,40,60,.06)', marginBottom: 12,
}
const h4: CSSProperties = { margin: '0 0 8px', fontSize: 15, fontWeight: 800 }
const body: CSSProperties = { margin: 0, fontSize: 13.5, lineHeight: 1.55 }
const list: CSSProperties = { margin: '0 0 10px', paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }

function NoteCard({ title, tint, onDismiss, dismissLabel, children }: {
  title: string; tint: string; onDismiss(): void; dismissLabel: string; children: ReactNode
}) {
  return (
    <div style={{ ...card, borderLeft: `5px solid ${tint}` }}>
      <h4 style={h4}>{title}</h4>
      {children}
      <button className="btn btn-quiet" onClick={onDismiss}>{dismissLabel}</button>
    </div>
  )
}

export function ParentNotes({ onGo }: { onGo(tab: 'sakerhet'): void }) {
  const { household } = useStore()
  const { children } = household
  const now = new Date()
  const [lastRead, setLastRead] = useParentNote('nytt')
  const news = unreadNews(NEWS, children, lastRead)
  const setup = pendingSetup(household, now)
  return (
    <>
      {setup.length > 0 && (
        <div style={{ ...card, borderLeft: '5px solid #C9A24A' }}>
          <h4 style={h4}>Kvar att ordna</h4>
          <ul style={list}>
            {setup.includes('backup') && (
              <li><strong>Säkerhetskopia.</strong> {household.lastBackupAt ? 'Den senaste är över en månad gammal.' : 'Framstegen finns bara på den här enheten tills du har sparat en.'}</li>
            )}
            {setup.includes('recovery') && (
              <li><strong>Kontrollfråga.</strong> Med den kan du själv återställa en glömd PIN-kod.</li>
            )}
          </ul>
          <button className="btn btn-primary" onClick={() => onGo('sakerhet')}>Till Säkerhet →</button>
        </div>
      )}
      {news.length > 0 && (
        <NoteCard title="✨ Nytt i appen" tint="#4A56C6" dismissLabel="Jag har läst" onDismiss={() => setLastRead(news[0].date)}>
          {news.map((n) => <NewsEntry key={n.date} title={n.title} lines={n.lines} />)}
        </NoteCard>
      )}
    </>
  )
}

/** Under barnens rapporter: bra att veta, men inget att bläddra förbi varje
    kväll för att nå dem (granskning dec 2026). */
export function FirstWeeksNote() {
  const { children } = useStore().household
  const [weekHidden, hideWeek] = useParentNote('forsta-veckan')
  return (
    <>
      {!weekHidden && inFirstWeeks(children, new Date()) && (
        <NoteCard title="🌱 Så brukar det vara i början" tint="#2F8F5B" dismissLabel="Dölj" onDismiss={() => hideWeek('1')}>
          <ul style={list}>
            <li><strong>Det kan kännas lätt.</strong> Appen börjar tryggt och höjer svårigheten när barnet svarar rätt. Är det fortfarande för lätt efter några dagar kan du ändra under Barn & tid.</li>
            <li><strong>Fel svar är väntade.</strong> Barnet får en ledtråd och ett nytt försök. Inget går förlorat.</li>
            <li><strong>Kunskapskollen kommer tidigast dag två.</strong> Ett moment måste ha tränats en tidigare dag innan det kan bli klart.</li>
            <li><strong>Kvällslägret öppnar när dagens tid och uppgifter är gjorda,</strong> oavsett hur många rätt det blev.</li>
            <li><strong>Vänta med att dra slutsatser.</strong> Procenttalen här säger inte mycket förrän barnet har räknat några dagar.</li>
          </ul>
        </NoteCard>
      )}
    </>
  )
}

function NewsEntry({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <>
      <p style={{ ...body, fontWeight: 800 }}>{title}</p>
      <ul style={list}>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
    </>
  )
}

/** Alla nyheter, för den som vill läsa om (Säkerhet → Om appen). */
export function NewsArchive() {
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ cursor: 'pointer', fontSize: 13.5, fontWeight: 800, padding: '8px 0' }}>Tidigare nyheter</summary>
      {NEWS.map((n) => <NewsEntry key={n.date} title={`${n.title} (${n.date.slice(0, 10)})`} lines={n.lines} />)}
    </details>
  )
}

/** Föräldern skriver och skickar själv. Bara version och enhetstyp läggs
    till, och det visas i klartext — appen samlar aldrig in något. */
export function FeedbackCard() {
  const [text, setText] = useState('')
  const facts = `Version ${__APP_VERSION__}, ${deviceName(navigator.userAgent, navigator.maxTouchPoints)}, ${runsStandalone() ? 'från hemskärmen' : 'i webbläsaren'}`
  return (
    <div style={card}>
      <h4 style={h4}>💬 Skicka en synpunkt</h4>
      <p style={{ ...body, marginBottom: 8 }}>
        Krånglar något, eller saknar du något? Skriv här och skicka till den som bjöd in er. Undvik gärna barnens namn.
      </p>
      <textarea
        value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label="Din synpunkt"
        placeholder="Vad hände, och på vilken skärm?"
        style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: 16, padding: '10px 12px', borderRadius: 10, border: '2px solid #EDEAE2', color: '#2A2F3A', background: '#fff', resize: 'vertical' }}
      />
      <p style={{ ...body, fontSize: 12.5, color: '#5E6070', margin: '6px 0 10px' }}>Läggs till: {facts}. Inget om barnen följer med.</p>
      <ShareButtons text={`Synpunkt på Räknarnas rike:\n${text.trim()}\n\n(${facts})`} shareLabel="Skicka …" copyLabel="Kopiera texten" disabled={!text.trim()} />
    </div>
  )
}

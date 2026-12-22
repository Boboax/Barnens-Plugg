import { useRef, useState } from 'react'
import { checkColumnar, writtenBackwards, type ColumnarCheck, type ColumnarLayout } from '../../engine/columnar'
import { speak, ttsAvailable } from '../../tts'
import { Icon } from './Icon'
import { Keypad } from './Keypad'
import { Pi } from './Pi'

/* ============================================================
   Uppställningen (dec 2026) — barnet räknar i ett riktigt rutnät:
   en ruta per siffra och talsort, en rad med minnesrutor ovanför.

   Rutnätet är UI (HTML), inte målad grafik. Det sitter på en egen
   pergamentplatta med mörk text, så läsbarheten aldrig beror på
   bakgrunden bakom (CLAUDE.md → kontrastregeln). Rutorna är 52 px
   breda: gott om plats för ett barnfinger på iPad.

   Vad som rättas: BARA svarsraden. Minnesrutorna är barnets egna
   anteckningar (som på papper) och bedöms aldrig — ett barn som håller
   minnessiffran i huvudet ska inte få fel för det. All rättning och
   alla ledtrådar räknas fram i engine/columnar.ts.
   ============================================================ */

const INK = '#35302E'
const MUTED = '#6E6656'
const CELL = 52
const GAP = 6

type Cell = { row: 'svar'; col: number } | { row: 'minne'; col: number } | { row: 'rest' }

const OP_SIGN = { add: '+', sub: '−', mul: '×', div: '/' } as const
/** Kolumnrubriken: talsorten i obestämd form ("tiotalen" → "tiotal"). */
const heading = (place: string): string => place.replace(/(arna|en)$/, '')

interface UppstallningProps {
  layout: ColumnarLayout
  /** Visa den färdiga uträkningen (efter svaret) — inga rutor går att ändra. */
  facit?: boolean
  disabled?: boolean
  /** Utpekat steg efter ett fel: kolumnen markeras och ledtråden visas. */
  flagged?: number | 'rest'
  hint?: string
  /** Stor lyssna-knapp för den som inte läser flytande. */
  bigListen?: boolean
  onOpenChat?(): void
  /** Anropas med rättningen när alla rutor är ifyllda och barnet trycker ✓. */
  onCheck?(check: Exclude<ColumnarCheck, { status: 'ofullstandig' }>): void
}

export function Uppstallning({ layout, facit = false, disabled = false, flagged, hint, bigListen, onOpenChat, onCheck }: UppstallningProps) {
  const { columns, order, spec } = layout
  const wantsRest = spec.ask === 'rest'
  const [digits, setDigits] = useState<(number | null)[]>(() => columns.map(() => null))
  const [notes, setNotes] = useState<string[]>(() => columns.map(() => ''))
  const [rest, setRest] = useState<number | null>(null)
  const [active, setActive] = useState<Cell>({ row: 'svar', col: order[0] })
  const [missing, setMissing] = useState('')
  const locked = facit || disabled

  // Efter ett utpekat fel flyttas markören dit — barnet ska inte behöva leta.
  const [seenFlag, setSeenFlag] = useState<number | 'rest' | undefined>(undefined)
  if (flagged !== seenFlag) {
    setSeenFlag(flagged)
    if (flagged !== undefined) setActive(flagged === 'rest' ? { row: 'rest' } : { row: 'svar', col: flagged })
  }

  const activeValue = active.row === 'svar' ? (digits[active.col] === null ? '' : String(digits[active.col]))
    : active.row === 'minne' ? notes[active.col]
      : rest === null ? '' : String(rest)

  /** Knappsatsen arbetar med en sträng; här blir den en siffra i aktiv ruta. */
  const onKey = (next: string): void => {
    if (locked) return
    setMissing('')
    const erase = next.length < activeValue.length
    const key = next.slice(-1)
    if (active.row === 'minne') {
      // Minnesrutan rymmer två tecken ("13" vid växling).
      const col = active.col
      setNotes((n) => n.map((v, i) => (i !== col ? v : erase ? v.slice(0, -1) : v.length >= 2 ? key : v + key)))
      return
    }
    if (active.row === 'rest') return setRest(erase ? null : Number(key))
    const col = active.col
    setDigits((d) => d.map((v, i) => (i !== col ? v : erase ? null : Number(key))))
    if (erase) return
    // Vidare till nästa tomma ruta i räkneordningen (resten sist).
    const at = order.indexOf(col)
    const nextCol = order.slice(at + 1).find((i) => digits[i] === null)
    if (nextCol !== undefined) setActive({ row: 'svar', col: nextCol })
    else if (wantsRest && rest === null && at === order.length - 1) setActive({ row: 'rest' })
  }

  // Senast rättade felsvar. Samma rutor en gång till är inget nytt försök:
  // ett dubbeltryck på ✓ räknades annars som "fel på samma steg igen" och
  // gav facit innan barnet hunnit rätta (granskning dec 2026).
  const lastWrong = useRef('')
  const toldOrder = useRef(false)

  const submit = (): void => {
    if (locked) return
    const check = checkColumnar(layout, { digits, ...(wantsRest ? { rest } : {}) })
    if (check.status === 'ofullstandig') return setMissing(check.message)
    const signature = JSON.stringify([digits, rest])
    if (check.status === 'fel' && !toldOrder.current && writtenBackwards(layout, digits)) {
      toldOrder.current = true
      setDigits(digits.map(() => null))
      setActive({ row: 'svar', col: order[0] })
      return setMissing('Du skrev från vänster! Börja i rutan längst till höger, med entalen.')
    }
    if (check.status === 'fel') {
      if (signature === lastWrong.current) return setMissing('Ändra siffran i den markerade rutan först.')
      lastWrong.current = signature
    }
    onCheck?.(check)
  }

  const isActive = (cell: Cell): boolean =>
    !locked && cell.row === active.row && (cell.row === 'rest' || (active.row !== 'rest' && cell.col === active.col))

  const colWidth = (i: number): React.CSSProperties => ({ width: CELL, marginRight: layout.commaAfter === i ? 0 : GAP })
  // Kommat har en egen smal kolumn i VARJE rad, så talsorterna står rakt
  // under varandra. visible=false = bara luckan (rubrik- och minnesraden).
  const comma = (i: number, visible = true): React.ReactNode =>
    layout.commaAfter === i ? (
      <span aria-hidden="true" style={{ width: 14, marginRight: GAP, flexShrink: 0, textAlign: 'center', fontSize: 30, lineHeight: visible ? 1 : 0, fontWeight: 900, color: INK, alignSelf: 'flex-end' }}>{visible ? ',' : ''}</span>
    ) : null

  const row: React.CSSProperties = { display: 'flex', alignItems: 'center' }
  const given: React.CSSProperties = { height: 44, display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 900, color: INK }
  // Vänstermarginalen rymmer räknesättets tecken (tom vid division).
  const gutter: React.CSSProperties = { width: spec.op === 'div' ? 0 : 34, flexShrink: 0, fontSize: 30, fontWeight: 900, color: INK, textAlign: 'center' }

  const box = (cell: Cell, value: string, label: string, testId: string, small = false): React.ReactNode => {
    const on = isActive(cell)
    const bad = !facit && flagged !== undefined && cell.row !== 'minne'
      && (flagged === 'rest' ? cell.row === 'rest' : cell.row === 'svar' && cell.col === flagged)
    return (
      <button
        type="button" data-testid={testId} aria-label={label} aria-pressed={on} disabled={locked}
        onClick={() => { setActive(cell); setMissing('') }}
        style={{
          width: CELL, height: small ? 34 : CELL, borderRadius: small ? 9 : 12, fontFamily: 'inherit', padding: 0,
          fontSize: small ? 18 : 32, fontWeight: 900, color: small ? '#A2482F' : facit ? '#2E3A9A' : INK,
          background: on ? '#FFF6D6' : small ? 'rgba(255,255,255,.55)' : '#fff',
          border: `${small ? 2 : 3}px ${small && !value && !on ? 'dashed' : 'solid'} ${bad ? '#D8442F' : on ? '#4A56C6' : small ? '#C9B489' : '#8A7A58'}`,
          boxShadow: on ? '0 0 0 3px rgba(74,86,198,.25)' : 'none',
          opacity: 1,
        }}
      >{value || '\u00A0'}</button>
    )
  }

  const val = (i: number): string => (facit ? (columns[i].optional ? '' : String(columns[i].result)) : digits[i] === null ? '' : String(digits[i]))
  const noteVal = (i: number): string => (facit ? columns[i].note : notes[i])
  const flaggedCol = !facit && typeof flagged === 'number' ? flagged : undefined

  return (
    // Liggande: rutnätet med sin ledtråd till vänster, knappsatsen till höger.
    // Staplat hamnade ✓ under kanten på en 768 px hög skärm.
    <div className="upp">
      <div className="upp__grid">
      <div data-testid="uppstallning" style={{
        background: 'linear-gradient(180deg, #FBF4E2, #F0E6CD)', border: '2px solid #C9B489', borderRadius: 16,
        padding: '10px 16px 14px', boxShadow: '0 2px 8px rgba(45,30,10,.32)', color: INK, maxWidth: '100%', overflowX: 'auto',
      }}>
        {/* Talsorternas namn: uppställningen handlar om att hålla isär dem. */}
        <div style={row}>
          <span style={gutter} />
          {columns.map((c, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span style={{ ...colWidth(i), textAlign: 'center', fontSize: 10.5, fontWeight: 800, color: flaggedCol === i ? '#B4301C' : MUTED, paddingBottom: 3 }}>{heading(c.place)}</span>
              {comma(i, false)}
            </span>
          ))}
        </div>
        {/* Minnesrutor — barnets egna anteckningar, rättas aldrig. */}
        <div style={{ ...row, marginBottom: 4 }}>
          <span style={gutter} />
          {columns.map((c, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span style={colWidth(i)}>{box({ row: 'minne', col: i }, noteVal(i), `Minnesruta, ${c.place}`, `upp-minne-${i}`, true)}</span>
              {comma(i, false)}
            </span>
          ))}
        </div>
        <div style={row}>
          <span style={gutter} />
          {columns.map((c, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span style={{ ...colWidth(i), ...given }}>{c.top ?? ''}</span>
              {comma(i)}
            </span>
          ))}
          {spec.op === 'div' && <span style={{ ...given, marginLeft: 6, whiteSpace: 'nowrap' }}>/ {spec.b}</span>}
        </div>
        {spec.op !== 'div' && (
          <div style={row}>
            <span style={gutter}>{OP_SIGN[spec.op]}</span>
            {columns.map((c, i) => (
              <span key={i} style={{ display: 'contents' }}>
                <span style={{ ...colWidth(i), ...given }}>{c.bottom ?? ''}</span>
                {comma(i, c.bottom !== null)}
              </span>
            ))}
          </div>
        )}
        <div style={{ height: 4, background: INK, borderRadius: 2, margin: '6px 0 8px' }} />
        <div style={row}>
          <span style={gutter}>{spec.op === 'div' ? '' : '='}</span>
          {columns.map((c, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span style={colWidth(i)}>{box({ row: 'svar', col: i }, val(i), `Svar, ${c.place}`, `upp-svar-${i}`)}</span>
              {comma(i)}
            </span>
          ))}
          {wantsRest && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 10, fontSize: 15, fontWeight: 800, color: INK }}>
              rest {box({ row: 'rest' }, facit ? String(layout.rest ?? 0) : rest === null ? '' : String(rest), 'Rest', 'upp-rest')}
            </span>
          )}
        </div>
      </div>

      {!facit && hint && (
        <div className="pop" data-testid="upp-ledtrad" role="status" style={{
          background: '#FFF3CF', border: '2px solid #E0A72C', borderRadius: 16, padding: '10px 14px',
          maxWidth: 520, color: INK, display: 'flex', alignItems: 'flex-start', gap: 10,
        }}>
          <Pi mood="funderar" size={40} />
          <span style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.35, flex: 1 }}>{hint}</span>
          {ttsAvailable() && (
            <button className="chip" onClick={() => speak(hint)} aria-label="Läs upp ledtråden"
              style={bigListen ? { flexShrink: 0, minHeight: 44, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800 } : { flexShrink: 0 }}>
              <Icon name="ljud" size={bigListen ? 22 : 16} />{bigListen ? ' Lyssna' : ''}
            </button>
          )}
          {onOpenChat && <button className="chip" style={{ flexShrink: 0 }} onClick={onOpenChat}>Prata med Pi 💬</button>}
        </div>
      )}
      {!facit && missing && (
        <div role="status" style={{ background: '#FBF4E2', border: '2px solid #C9B489', borderRadius: 12, padding: '6px 14px', fontWeight: 800, fontSize: 14.5, color: INK }}>{missing}</div>
      )}
      </div>

      {!facit && <div className="upp__keys"><Keypad value={activeValue} onChange={onKey} onSubmit={submit} disabled={disabled} canSubmit={digits.some((d) => d !== null)} /></div>}
    </div>
  )
}

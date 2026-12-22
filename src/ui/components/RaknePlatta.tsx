import { useRef, useState } from 'react'
import { sfx } from '../../sound'
import { ObjektIcon } from './Icon'

/* Räkneplattan (dec 2026): barnet LÄGGER svaret i stället för att skriva det.

   Förskoleklassens pass var tio varianter av "hur många ser du?". Klassrummet
   gör tvärtom lika ofta: "lägg sju kottar". Då går vägen från siffra till
   mängd, och fingret räknar med. Tiorutan (två rader om fem) är klassrummets
   egen form — sju syns som fem och två.

   Svaret är antalet lagda saker och rättas av samma kod som en skriven siffra.
   Antalet skrivs medvetet INTE ut: då skulle plattan räkna åt barnet. */

const SLOTS = 10

export function RaknePlatta({ icon, start = 0, disabled, onSubmit }: {
  icon: string
  /** Saker som redan ligger där och inte går att flytta. */
  start?: number
  disabled?: boolean
  onSubmit(placed: number): void
}) {
  const [filled, setFilled] = useState<boolean[]>(() => Array.from({ length: SLOTS }, (_, i) => i < start))
  // Draget lägger eller plockar bort — det första rutan avgör vilket.
  const stroke = useRef<{ put: boolean; last: number }>()
  const placed = filled.filter(Boolean).length - start

  const set = (i: number, put: boolean): void => {
    if (disabled || i < start || filled[i] === put) return
    sfx.klick()
    setFilled((f) => f.map((v, k) => (k === i ? put : v)))
  }

  const slotAt = (e: React.PointerEvent): number | undefined => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-slot]')
    return el ? Number(el.dataset.slot) : undefined
  }

  return (
    <div className="plate-wrap">
      <div
        className="plate"
        role="group"
        aria-label="Räkneplattan"
        onPointerDown={(e) => {
          const i = slotAt(e)
          if (i === undefined || i < start) return
          stroke.current = { put: !filled[i], last: i }
          set(i, !filled[i])
        }}
        onPointerMove={(e) => {
          if (!stroke.current) return
          const i = slotAt(e)
          if (i === undefined || i === stroke.current.last) return
          stroke.current.last = i
          set(i, stroke.current.put)
        }}
        onPointerUp={() => { stroke.current = undefined }}
        onPointerCancel={() => { stroke.current = undefined }}
        onPointerLeave={() => { stroke.current = undefined }}
      >
        {filled.map((on, i) => (
          <button
            key={i}
            type="button"
            data-slot={i}
            className={`plate-slot${i < start ? ' plate-slot--fixed' : ''}`}
            disabled={disabled}
            aria-label={i < start ? 'Ligger redan där' : on ? 'Ta bort' : 'Lägg en här'}
            // Tangentbord (detail 0); pekningen sköts av plattan ovan.
            onClick={(e) => { if (e.detail === 0) set(i, !on) }}
          >
            {on && <span className={i < start ? '' : 'plate-drop'}><ObjektIcon name={icon} size={52} /></span>}
          </button>
        ))}
      </div>
      {!disabled && (
        <button className="btn btn-ok" disabled={placed === 0} onClick={() => onSubmit(placed)} style={{ opacity: placed === 0 ? 0.5 : 1 }}>
          ✓ Klar
        </button>
      )}
    </div>
  )
}

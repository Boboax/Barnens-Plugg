import { useEffect, useRef, useState } from 'react'

/* ============================================================
   Kladdytan — rita uträkningen med finger eller penna.

   Sparas som liten PNG ihop med svaret så föräldern kan se HUR
   barnet räknade, och så att Pi (fas 5) kan analysera uträkningen.
   ============================================================ */

const COLORS = ['#2E3350', '#FF7A6E', '#4A56C6'] as const

/** Suddgummit är fingerbrett (pennan är 3) — barnen suddar med fingret på
    iPad och en pennsmal sudd känns trasig ("det händer inget"). */
const PEN_WIDTH = 3
const ERASER_WIDTH = 22

type Tool = 'penna' | 'sudd'

export interface ScratchPadHandle {
  /** PNG-dataURL om något ritats, annars undefined. */
  snapshot(): string | undefined
  clear(): void
}

export function ScratchPad({ onReady, onDraw }: {
  onReady?: (handle: ScratchPadHandle) => void
  /** Första pennstrecket i ett drag — låter passet stänga sådant som skymmer
      (Pi-panelen ligger annars kvar ÖVER kladdytan). */
  onDraw?: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const hasInk = useRef(false)
  const [color, setColor] = useState<string>(COLORS[0])
  const colorRef = useRef(color)
  colorRef.current = color
  // Samma ref-mönster som färgen: pointer-lyssnarna binds EN gång i effekten
  // nedan, så ett verktygsbyte i state skulle annars aldrig nå ritfunktionen.
  const [tool, setTool] = useState<Tool>('penna')
  const toolRef = useRef(tool)
  toolRef.current = tool
  // Ref-mönster (som colorRef): pointerdown-lyssnaren binds en gång i effekten
  // nedan — utan ref skulle den kalla en inaktuell onDraw.
  const onDrawRef = useRef(onDraw)
  onDrawRef.current = onDraw

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement!
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const resize = (): void => {
      // Bevara innehållet vid resize genom att rita om den gamla bitmappen.
      const old = document.createElement('canvas')
      old.width = canvas.width
      old.height = canvas.height
      old.getContext('2d')?.drawImage(canvas, 0, 0)
      canvas.width = parent.clientWidth * scale
      canvas.height = parent.clientHeight * scale
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(old, 0, 0, canvas.width, canvas.height)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(parent)

    const pos = (e: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect()
      return [((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height]
    }
    const down = (e: PointerEvent): void => {
      drawing.current = true
      // Bara pennan skapar bläck: att sudda på en tom yta ska inte spara en
      // tom kladdbild med svaret (snapshot returnerar undefined utan bläck).
      if (toolRef.current === 'penna') hasInk.current = true
      onDrawRef.current?.()
      const ctx = canvas.getContext('2d')!
      const [x, y] = pos(e)
      ctx.beginPath()
      ctx.moveTo(x, y)
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent): void => {
      if (!drawing.current) return
      const ctx = canvas.getContext('2d')!
      // Suddet ritar med 'destination-out': canvasen är genomskinlig ovanpå
      // pergamentet, så att radera till transparent = pergamentet syns igen
      // (snapshot fyller pergamenttonen under bitmappen).
      const erasing = toolRef.current === 'sudd'
      ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
      ctx.strokeStyle = colorRef.current
      ctx.lineWidth = (erasing ? ERASER_WIDTH : PEN_WIDTH) * scale
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const [x, y] = pos(e)
      ctx.lineTo(x, y)
      ctx.stroke()
      e.preventDefault()
    }
    const up = (): void => {
      drawing.current = false
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    onReady?.({
      snapshot: () => {
        if (!hasInk.current) return undefined
        // Skala ner till max 480 px bredd — lagringsvänligt.
        const out = document.createElement('canvas')
        const ratio = Math.min(1, 480 / canvas.width)
        out.width = Math.round(canvas.width * ratio)
        out.height = Math.round(canvas.height * ratio)
        const octx = out.getContext('2d')!
        octx.fillStyle = '#F1E8D2' // pergamentton — matchar kladdytan barnet ritade på
        octx.fillRect(0, 0, out.width, out.height)
        octx.drawImage(canvas, 0, 0, out.width, out.height)
        return out.toDataURL('image/png')
      },
      clear: () => {
        const ctx = canvas.getContext('2d')!
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        hasInk.current = false
      },
    })

    return () => {
      observer.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="card" style={{
      display: 'flex', flexDirection: 'column', padding: 0,
      borderRadius: 16, overflow: 'hidden', height: '100%', minHeight: 200,
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        // Smal kladdyta (koll/boss): raden bryts i stället för att klippa "Sudda allt".
        flexWrap: 'wrap', gap: '4px 8px',
        padding: '6px 12px', borderBottom: '2px dashed var(--line)', fontSize: 13, fontWeight: 800, color: '#5A5345',
      }}>
        <span style={{ whiteSpace: 'nowrap' }}>Min uträkning</span>
        {/* Tryckytor för barnfingrar: 34 px knappar med 10 px lucka ger 44 px
            mellan mittpunkterna (förr 20 px prickar — granskningen dec 2026). */}
        <span style={{ display: 'flex', gap: 10, alignItems: 'center', whiteSpace: 'nowrap' }}>
          {COLORS.map((c) => (
            <button
              key={c}
              // Att välja färg betyder alltid "jag vill rita" — annars fastnar
              // barnet i suddläget och undrar varför pennan inte lämnar spår.
              onClick={() => { setColor(c); setTool('penna') }}
              aria-label={`Pennfärg ${c}`}
              style={{
                width: 34, height: 34, borderRadius: '50%', background: c, flexShrink: 0,
                border: '2px solid #fff',
                boxShadow: tool === 'penna' && color === c ? `0 0 0 2.5px ${c}` : '0 0 0 1.5px var(--line)',
              }}
            />
          ))}
          {/* Suddgummi: sudda DÄR man drar (skilt från "Sudda allt"). */}
          <button
            onClick={() => setTool(tool === 'sudd' ? 'penna' : 'sudd')}
            aria-label="Suddgummi"
            aria-pressed={tool === 'sudd'}
            style={{
              width: 34, height: 34, borderRadius: '50%', fontSize: 16, lineHeight: 1, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: '#FBF4E2', border: '2px solid #fff',
              boxShadow: tool === 'sudd' ? '0 0 0 2.5px #6E6656' : '0 0 0 1.5px var(--line)',
            }}
          >🧽</button>
          <button
            onClick={() => {
              const canvas = canvasRef.current
              if (!canvas) return
              canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
              hasInk.current = false
              // Tom yta = barnet börjar om → pennan tillbaka (annars står man
              // kvar i suddläget och undrar varför inget syns).
              setTool('penna')
            }}
            style={{ fontSize: 13, fontWeight: 800, color: '#5A5345', padding: '8px 10px', minHeight: 40 }}
          >Sudda allt</button>
        </span>
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none' }} />
      </div>
    </div>
  )
}

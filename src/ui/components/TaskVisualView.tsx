import { useState } from 'react'
import { sfx } from '../../sound'
import type { BarModelRow, TaskVisual } from '../../domain/types'
import { isObjektIcon, ObjektIcon } from './Icon'

/* ============================================================
   Visuellt stöd enligt CRA-principen: tiobasblock, tallinje,
   grupper, bråkfigurer, klocka och rektangel.
   ============================================================ */

/** peka: sakerna lyser upp en i taget (barnet räknar själv).
    rakna: samma sak med siffror — bara i facit. */
export type VisualGuide = 'peka' | 'rakna'

export function TaskVisualView({ visual, guide, was }: {
  visual: TaskVisual; guide?: VisualGuide
  /** Så många låg där förut: de som kommit till hoppar in. */
  was?: number
}) {
  if (visual.kind === 'ingen') return null
  const inner = (() => {
    switch (visual.kind) {
      case 'tiobas': return <Tiobas groups={visual.groups} op={visual.op} solved={guide === 'rakna'} />
      case 'tallinje': return <Tallinje min={visual.min} max={visual.max} marks={visual.marks} highlight={visual.highlight} hops={visual.hops} />
      case 'grupper': return <Grupper count={visual.groupCount} per={visual.itemsPerGroup} emoji={visual.emoji} guide={guide} was={was} change={visual.later && !guide ? undefined : visual.change} />
      case 'foljd': return <Foljd items={visual.items} />
      case 'brak': return <Brak parts={visual.parts} filled={visual.filled} secondary={visual.secondary} />
      case 'klocka': return <Klocka hours={visual.hours} minutes={visual.minutes} />
      case 'form': return <Form shape={visual.shape} />
      case 'rektangel': return <Rektangel w={visual.w} h={visual.h} unit={visual.unit} />
      case 'stapel': return <Stapel categories={visual.categories} yStep={visual.yStep} pictogram={visual.pictogram} showValues={visual.showValues} />
      case 'linje': return <Linje points={visual.points} unit={visual.unit} step={visual.step} />
      case 'koordinat': return <Koordinat min={visual.min} max={visual.max} points={visual.points} lines={visual.lines} xLabel={visual.xLabel} yLabel={visual.yLabel} />
      case 'vinkel': return <Vinkel degrees={visual.degrees} rot={visual.rot} />
      case 'kropp': return <Kropp body={visual.body} />
      case 'spegel': return <Spegel shape={visual.shape} axis={visual.axis} />
      case 'stapelmodell': return <Stapelmodell rows={visual.rows} total={visual.total} diff={visual.diff} />
      case 'platser': return <Platser value={visual.value} place={visual.place} />
      case 'hundraruta': return <Hundraruta highlight={visual.highlight} hidden={visual.hidden} rows={visual.rows} />
    }
  })()
  // Ljus "kortyta" runt bilden med ÅTERSTÄLLDA färgvariabler: annars ärver
  // visualen skärmens --ink/--card (som t.ex. i bosstriden är LJUSA) och då
  // blir mörka streck/siffror osynliga (t.ex. klockans siffror och timvisare).
  return (
    <div className="task-visual" style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(180deg, #FBF4E2, #F1E6CB)', border: '2px solid #C9B489',
      borderRadius: 16, padding: '10px 14px', color: '#2E3350',
      boxShadow: '0 2px 6px rgba(60,44,20,.18)',
      ...({ '--ink': '#2E3350', '--muted': '#6E6656', '--card': '#FBF4E2', '--line': '#C9B489', '--sun-ink': '#7A5A00' } as React.CSSProperties),
    }}>{inner}</div>
  )
}

/* Minus med klossar: BARA det första talet ligger framme, och barnet tar bort
   själv. En stav som trycks på knäcks till tio ental — växlingen blir en
   handling i stället för en regel. Förr låg det andra talet bredvid och var
   överstruket: den som räknade det som var kvar i "5 − 2" fick 5
   (granskning dec 2026). Säger aldrig hur många som är kvar. */
function TaBort({ from, take, solved }: { from: { tens: number; ones: number }; take: { tens: number; ones: number }; solved: boolean }) {
  // Facit och Pis exempel visar hela vägen: knäckt stav och borttagna klossar.
  const crack = solved && take.ones > from.ones ? 1 : 0
  const [broken, setBroken] = useState(crack)
  const [goneTens, setGoneTens] = useState<readonly number[]>(() => solved ? Array.from({ length: take.tens }, (_, i) => from.tens - crack - 1 - i) : [])
  const [gone, setGone] = useState<readonly number[]>(() => solved ? Array.from({ length: take.ones }, (_, i) => from.ones + crack * 10 - 1 - i) : [])
  const tens = from.tens - broken
  const ones = from.ones + broken * 10
  const size = ones > 20 ? 26 : 32
  const toggle = (list: readonly number[], i: number): readonly number[] => list.includes(i) ? list.filter((x) => x !== i) : [...list, i]
  const whole = Array.from({ length: tens }, (_, i) => i).filter((i) => !goneTens.includes(i))
  const n = take.tens * 10 + take.ones
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', justifyContent: 'center' }}>
        {tens > 0 && (
          <div style={{ display: 'flex', gap: 5 }}>
            {Array.from({ length: tens }).map((_, i) => {
              const off = goneTens.includes(i)
              return (
                <button key={i} disabled={solved} aria-label={off ? 'Borttagen stav' : 'En stav med tio'} aria-pressed={off}
                  onClick={() => { sfx.klick(); setGoneTens(toggle(goneTens, i)) }}
                  style={{
                    width: 26, height: 118, padding: 0, borderRadius: 6, border: off ? '2px dashed #B9A67E' : 0,
                    background: off ? 'transparent' : 'repeating-linear-gradient(180deg, transparent 0 10.3px, rgba(255,255,255,.55) 10.3px 11.8px), var(--primary)',
                  }} />
              )
            })}
          </div>
        )}
        {ones > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${ones > 20 ? 10 : 5}, ${size}px)`, gap: 4 }}>
            {Array.from({ length: ones }).map((_, i) => {
              const off = gone.includes(i)
              return (
                <button key={i} disabled={solved} aria-label={off ? 'Borttagen kloss' : 'En kloss'} aria-pressed={off}
                  onClick={() => { sfx.klick(); setGone(toggle(gone, i)) }}
                  style={{
                    width: size, height: size, padding: 0, borderRadius: 7,
                    border: off ? '2px dashed #B9A67E' : '2px solid #D9533F', background: off ? 'transparent' : 'var(--coral)',
                  }} />
              )
            })}
          </div>
        )}
      </div>
      {!solved && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          <span style={{ fontSize: 14.5, fontWeight: 800, color: '#6A5836' }}>Tryck för att ta bort {n}</span>
          {from.tens > 0 && (
            <button className="chip" style={{ minHeight: 40 }} disabled={whole.length === 0 || broken >= 3}
              onClick={() => { sfx.duns(); setGoneTens(goneTens.filter((g) => g !== tens - 1)); setBroken(broken + 1) }}>
              Knäck en stav
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Tiobas({ groups, op = '+', solved = false }: { groups: { tens: number; ones: number; hundreds?: number }[]; op?: '+' | '−'; solved?: boolean }) {
  if (op === '−' && groups.length === 2 && !groups.some((g) => g.hundreds)) {
    const [a, b] = groups
    // key: nytt tal, nya klossar.
    return <TaBort key={`${a.tens}-${a.ones}-${b.tens}-${b.ones}-${solved}`} from={a} take={b} solved={solved} />
  }
  return (
    <div style={{ display: 'flex', gap: 22, justifyContent: 'center', alignItems: 'flex-end', flexWrap: 'wrap' }}>
      {groups.map((g, gi) => {
        // Vid subtraktion ritas den andra gruppen (det som tas bort) överstruken
        // och nedtonad, så bilden matchar "a − b" och inte ser ut som addition.
        const removed = op === '−' && gi > 0
        return (
          <div key={gi} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            {gi > 0 && <span style={{ fontSize: 24, fontWeight: 900, color: 'var(--muted)', alignSelf: 'center' }}>{op}</span>}
            <div style={{ position: 'relative', display: 'flex', gap: 8, alignItems: 'flex-end', opacity: removed ? 0.5 : 1 }}>
              {Array.from({ length: g.hundreds ?? 0 }).map((_, i) => (
                <div key={`h${i}`} style={{
                  width: 34, height: 34, borderRadius: 5, background: 'var(--sun)',
                  backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 6px, rgba(255,255,255,.5) 6px 7px), repeating-linear-gradient(90deg, transparent 0 6px, rgba(255,255,255,.5) 6px 7px)',
                }} />
              ))}
              <div style={{ display: 'flex', gap: 4 }}>
                {Array.from({ length: g.tens }).map((_, i) => (
                  <div key={`t${i}`} style={{
                    width: 13, height: 78, borderRadius: 4, background: 'var(--primary)',
                    backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 6.8px, rgba(255,255,255,.5) 6.8px 7.8px)',
                  }} />
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 13px)', gap: 4 }}>
                {Array.from({ length: g.ones }).map((_, i) => (
                  <div key={`o${i}`} style={{ width: 13, height: 13, borderRadius: 4, background: 'var(--coral)' }} />
                ))}
              </div>
              {/* Överstrykning: tydligt "borttaget" vid subtraktion. */}
              {removed && (
                <span aria-hidden="true" style={{
                  position: 'absolute', left: -5, right: -5, top: '50%',
                  height: 4, borderRadius: 2, background: 'var(--coral)',
                  transform: 'translateY(-50%) rotate(-10deg)', boxShadow: '0 0 0 1.5px rgba(255,255,255,.7)',
                }} />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* Tallinjen. Med `hops` ritas vägen som bågar som växer fram en i taget
   (+3, sedan +2 …) — barnet ser hoppet via tian eller via nollan i stället
   för att bara läsa om det. Animationen är CSS (global.css: hop-*) och står
   still vid prefers-reduced-motion; bågarna syns då direkt. */
function Tallinje({ min, max, marks = [], highlight, hops }: {
  min: number; max: number; marks?: number[]; highlight?: number; hops?: number[]
}) {
  const width = 480
  const pad = 24
  const x = (n: number): number => pad + ((n - min) / (max - min)) * (width - pad * 2)
  const span = max - min
  const step = span <= 20 ? 1 : span <= 50 ? 5 : span <= 200 ? 10 : 100
  const ticks: number[] = []
  for (let n = Math.ceil(min / step) * step; n <= max; n += step) ticks.push(n)
  // Plats ovanför linjen för bågarna när det finns hopp.
  const top = hops && hops.length > 1 ? 52 : 0
  const ly = 32 + top
  return (
    <svg viewBox={`0 0 ${width} ${64 + top}`} style={{ width: 460, maxWidth: '100%' }} aria-hidden="true">
      <line x1={pad - 8} y1={ly} x2={width - pad + 8} y2={ly} stroke="var(--line)" strokeWidth={4} strokeLinecap="round" />
      {ticks.map((n) => (
        <g key={n}>
          <line x1={x(n)} y1={ly - 6} x2={x(n)} y2={ly + 6} stroke="var(--muted)" strokeWidth={n % (step * 5) === 0 || span <= 20 ? 2.5 : 1.5} />
          {(span <= 20 || n % (step * 2) === 0) && (
            <text x={x(n)} y={ly + 24} fontSize={12} fontWeight={700} fill="var(--muted)" textAnchor="middle">{n}</text>
          )}
        </g>
      ))}
      {hops && hops.length > 1 && hops.slice(1).map((to, i) => {
        const from = hops[i]
        const x1 = x(from)
        const x2 = x(to)
        const h = Math.min(46, 16 + Math.abs(x2 - x1) * 0.35)
        const diff = to - from
        const delay = `${0.25 + i * 0.85}s`
        return (
          <g key={`h${i}`}>
            <path
              className="hop-arc"
              d={`M ${x1} ${ly - 4} Q ${(x1 + x2) / 2} ${ly - 4 - h * 2} ${x2} ${ly - 4}`}
              pathLength={1}
              fill="none" stroke="var(--primary, #4A56C6)" strokeWidth={3.5} strokeLinecap="round"
              style={{ animationDelay: delay }}
            />
            <text
              className="hop-label"
              x={(x1 + x2) / 2} y={ly - 10 - h} textAnchor="middle" fontSize={15} fontWeight={900}
              fill="var(--primary, #4A56C6)" style={{ animationDelay: `${0.25 + i * 0.85 + 0.45}s` }}
            >{diff > 0 ? `+${diff}` : `−${-diff}`}</text>
            <circle className="hop-land" cx={x2} cy={ly} r={7} fill="var(--sun)" stroke="#fff" strokeWidth={2} style={{ animationDelay: `${0.25 + i * 0.85 + 0.6}s` }} />
          </g>
        )
      })}
      {hops && hops.length > 1 && <circle cx={x(hops[0])} cy={ly} r={8} fill="var(--coral)" stroke="#fff" strokeWidth={2.5} />}
      {marks.map((n) => (
        <circle key={`m${n}`} cx={x(n)} cy={ly} r={7} fill="var(--sun)" stroke="#fff" strokeWidth={2} />
      ))}
      {highlight !== undefined && (
        <circle cx={x(highlight)} cy={ly} r={8} fill="var(--coral)" stroke="#fff" strokeWidth={2.5} />
      )}
    </svg>
  )
}

/* Mönsterföljd: raden av figurer barnet ska fortsätta, med en frågeruta sist. */
function Foljd({ items }: { items: string[] }) {
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
      {items.map((key, i) => (
        isObjektIcon(key)
          ? <ObjektIcon key={i} name={key} size={40} />
          : key === '?' ? <Lucka key={i} /> : <span key={i} style={{ fontSize: 34 }}>{key}</span>
      ))}
      {!items.includes('?') && <Lucka />}
    </div>
  )
}

const Lucka = () => (
  <span style={{
    width: 44, height: 44, borderRadius: 12, border: '3px dashed var(--sun)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 26, fontWeight: 900, color: 'var(--sun-ink)',
  }}>?</span>
)

/** Platstabellen i facit: samma tabell som i genomgången, med platsen utpekad. */
function Platser({ value, place }: { value: number; place: number }) {
  const names = ['Ental', 'Tiotal', 'Hundratal', 'Tusental', 'Tiotusental', 'Hundratusental']
  const digits = [...String(value)]
  return (
    <table className="places">
      <thead><tr>{digits.map((_, i) => {
        const at = digits.length - 1 - i
        return <th key={i} className={at === place ? 'is-it' : ''}>{names[at] ?? ''}</th>
      })}</tr></thead>
      <tbody><tr>{digits.map((d, i) => <td key={i} className={digits.length - 1 - i === place ? 'is-it' : ''}>{d}</td>)}</tr></tbody>
    </table>
  )
}

function Grupper({ count, per, emoji, guide, was, change }: { count: number; per: number; emoji: string; guide?: VisualGuide; was?: number; change?: 1 | -1 }) {
  // Den som kommer rullar in, den som försvinner bleknar bort: förr stod
  // bilden still, och barnet skrev antalet det såg (granskning dec 2026).
  const items = Array.from({ length: per + (change === 1 ? 1 : 0) })
  const mover = change === 1 ? per : change === -1 ? per - 1 : -1
  // Få föremål = stora föremål: yngsta barnet pekar och räknar på skärmen,
  // och 24 px var för smått för ett sexårsfinger (granskning dec 2026).
  const total = count * per
  const size = total <= 10 ? 44 : total <= 20 ? 34 : 24
  return (
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
      {Array.from({ length: count }).map((_, g) => (
        <div key={g} style={{
          display: 'grid', gridTemplateColumns: `repeat(${Math.min(per, 5)}, auto)`, gap: 3,
          background: 'var(--card)', border: '2px dashed var(--line)', borderRadius: 12, padding: '8px 10px',
        }}>
          {items.map((_, i) => {
            const n = g * per + i
            return (
              <span
                key={guide ? `${guide}-${i}` : i}
                className={i === mover ? (change === 1 ? 'item-comes' : 'item-goes') : guide && total <= 20 ? 'count-item' : was !== undefined && n >= was ? 'pop-big' : undefined}
                style={{ position: 'relative', display: 'block', fontSize: size - 4, animationDelay: i === mover ? undefined : `${n * 0.45}s` }}
              >
                {isObjektIcon(emoji) ? <ObjektIcon name={emoji} size={size} /> : emoji}
                {guide === 'rakna' && total <= 20 && !(change === -1 && i === mover) && <b className="count-badge" style={{ animationDelay: `${n * 0.45}s` }}>{n + 1}</b>}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function BrakCirkel({ parts, filled }: { parts: number; filled: number }) {
  const r = 44
  const cx = 50, cy = 50
  const slices = Array.from({ length: parts }).map((_, i) => {
    const a0 = (i / parts) * Math.PI * 2 - Math.PI / 2
    const a1 = ((i + 1) / parts) * Math.PI * 2 - Math.PI / 2
    const large = 1 / parts > 0.5 ? 1 : 0
    return {
      d: `M ${cx} ${cy} L ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`,
      isFilled: i < filled,
    }
  })
  return (
    <svg viewBox="0 0 100 100" width={110} height={110} aria-hidden="true">
      {slices.map((s, i) => (
        <path key={i} d={s.d} fill={s.isFilled ? 'var(--primary)' : 'var(--card)'} stroke="var(--ink)" strokeWidth={1.6} />
      ))}
    </svg>
  )
}

function Brak({ parts, filled, secondary }: { parts: number; filled: number; secondary?: { parts: number; filled: number } }) {
  return (
    <div style={{ display: 'flex', gap: 28, justifyContent: 'center', alignItems: 'center' }}>
      <BrakCirkel parts={parts} filled={filled} />
      {secondary && (
        <>
          <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--muted)' }}>vs</span>
          <BrakCirkel parts={secondary.parts} filled={secondary.filled} />
        </>
      )}
    </div>
  )
}

/* Analog klocka. FASTA färger (inte var(--ink)/var(--card)) så siffror och
   visare alltid syns, oavsett skärmens färgtema (bosstriden gör --ink ljus).
   Kort tjock mörk visare = timme; lång smal röd visare = minut — tydligt
   åtskilda så barnet förstår vilken som är vilken. */
function Klocka({ hours, minutes }: { hours: number; minutes: number }) {
  const FACE = '#FCFBF6', RIM = '#2E3350', HOUR = '#2E3350', MIN = '#E2574C'
  const hourAngle = ((hours % 12) + minutes / 60) * 30 - 90
  const minAngle = minutes * 6 - 90
  const hx = 60 + 30 * Math.cos((hourAngle * Math.PI) / 180)
  const hy = 60 + 30 * Math.sin((hourAngle * Math.PI) / 180)
  const mx = 60 + 46 * Math.cos((minAngle * Math.PI) / 180)
  const my = 60 + 46 * Math.sin((minAngle * Math.PI) / 180)
  return (
    <svg viewBox="0 0 120 120" width={158} height={158} aria-hidden="true">
      <circle cx={60} cy={60} r={54} fill={FACE} stroke={RIM} strokeWidth={4} />
      {/* Minutmarkeringar runt kanten. */}
      {Array.from({ length: 60 }).map((_, i) => {
        const a = (i * 6 - 90) * (Math.PI / 180)
        const big = i % 5 === 0
        return <line key={`t${i}`}
          x1={60 + 50 * Math.cos(a)} y1={60 + 50 * Math.sin(a)}
          x2={60 + (big ? 44 : 47) * Math.cos(a)} y2={60 + (big ? 44 : 47) * Math.sin(a)}
          stroke={RIM} strokeWidth={big ? 1.8 : 0.8} opacity={big ? 1 : 0.5} />
      })}
      {/* Timsiffror 1–12. */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 - 90) * (Math.PI / 180)
        return (
          <text key={i} x={60 + 38 * Math.cos(a)} y={60 + 38 * Math.sin(a) + 4}
            fontSize={12} fontWeight={900} textAnchor="middle" fill={RIM}>
            {i + 1}
          </text>
        )
      })}
      <line x1={60} y1={60} x2={hx} y2={hy} stroke={HOUR} strokeWidth={6} strokeLinecap="round" />
      <line x1={60} y1={60} x2={mx} y2={my} stroke={MIN} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={60} cy={60} r={4.5} fill={HOUR} />
    </svg>
  )
}

/** Stora, tydliga geometriska former (inte emojis — de blir små och otydliga). */
function Form({ shape }: { shape: 'cirkel' | 'triangel' | 'kvadrat' | 'rektangel' | 'femhorning' | 'sexhorning' }) {
  const fill = 'color-mix(in srgb, var(--primary) 22%, #fff)'
  const stroke = 'var(--primary)'
  const polygon = (sides: number): string =>
    Array.from({ length: sides })
      .map((_, i) => {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 2
        return `${80 + 62 * Math.cos(a)},${80 + 62 * Math.sin(a)}`
      })
      .join(' ')
  return (
    <svg viewBox="0 0 160 160" width={170} height={170} aria-hidden="true">
      {shape === 'cirkel' && <circle cx={80} cy={80} r={60} fill={fill} stroke={stroke} strokeWidth={5} />}
      {shape === 'kvadrat' && <rect x={24} y={24} width={112} height={112} fill={fill} stroke={stroke} strokeWidth={5} />}
      {shape === 'rektangel' && <rect x={12} y={44} width={136} height={72} fill={fill} stroke={stroke} strokeWidth={5} />}
      {shape === 'triangel' && <polygon points="80,18 148,138 12,138" fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />}
      {shape === 'femhorning' && <polygon points={polygon(5)} fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />}
      {shape === 'sexhorning' && <polygon points={polygon(6)} fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />}
    </svg>
  )
}

/* Diagramfärger: distinkta men betydelsen bärs ALLTID av etiketten under
   (färgblindhet — aldrig "den röda stapeln" i uppgiftstexten). */
const CHART_COLORS = ['var(--primary)', 'var(--coral)', 'var(--mint)', 'var(--sun)', '#9B7BD4', '#4FB0C6']
/** Snällt skalmax: minsta multipel av step som rymmer maxvärdet (aldrig 0). */
const niceMax = (maxV: number, step: number): number => Math.max(step, Math.ceil(maxV / step) * step)

/* Stapeldiagram ELLER piktogram (bildtabell). Höjden är EXAKT proportionell mot
   värdet; värdesiffran ritas bara när showValues (stöd på lägsta nivåerna) —
   annars försvinner själva avläsningsövningen. */
function Stapel({ categories, yStep = 1, pictogram = false, showValues = false }: {
  categories: { label: string; value: number; icon?: string }[]; yStep?: number; pictogram?: boolean; showValues?: boolean
}) {
  if (pictogram) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: '2px 4px' }}>
        {categories.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 82, textAlign: 'right', fontWeight: 800, fontSize: 13, color: 'var(--ink)', flexShrink: 0 }}>{c.label}</span>
            {/* Fast 5-kolumnsgrid: fria radbrytningar bröt en 10-rad till 9+1 på
                smal skärm. Femgrupper är dessutom räknevänliga. */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, auto)', gap: 3, justifyContent: 'start' }}>
              {Array.from({ length: c.value }).map((_, k) => (
                c.icon && isObjektIcon(c.icon)
                  ? <ObjektIcon key={k} name={c.icon} size={22} />
                  : <span key={k} style={{ width: 18, height: 18, borderRadius: 5, background: CHART_COLORS[i % CHART_COLORS.length] }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }
  const chartH = 150, barW = 40, gap = 26, padL = 32, padB = 40, padT = 18
  const maxTick = niceMax(Math.max(...categories.map((c) => c.value), 1), yStep)
  const w = padL + categories.length * (barW + gap) + 12
  const h = padT + chartH + padB
  const yOf = (v: number): number => padT + chartH - (v / maxTick) * chartH
  const ticks: number[] = []
  for (let t = 0; t <= maxTick; t += yStep) ticks.push(t)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: Math.min(w * 1.9, 520), maxWidth: '100%' }} aria-hidden="true">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} y1={yOf(t)} x2={w - 8} y2={yOf(t)} stroke="var(--line)" strokeWidth={1} opacity={0.55} />
          <text x={padL - 6} y={yOf(t) + 4} fontSize={11} fontWeight={700} fill="var(--muted)" textAnchor="end">{t}</text>
        </g>
      ))}
      <line x1={padL} y1={padT} x2={padL} y2={padT + chartH} stroke="var(--ink)" strokeWidth={2} />
      <line x1={padL} y1={padT + chartH} x2={w - 8} y2={padT + chartH} stroke="var(--ink)" strokeWidth={2} />
      {categories.map((c, i) => {
        const x = padL + 16 + i * (barW + gap)
        const bh = (c.value / maxTick) * chartH
        return (
          <g key={i}>
            <rect x={x} y={padT + chartH - bh} width={barW} height={bh} rx={4}
              fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="var(--ink)" strokeWidth={1.2} />
            {showValues && (
              <text x={x + barW / 2} y={padT + chartH - bh - 5} fontSize={12.5} fontWeight={800} fill="var(--ink)" textAnchor="middle">{c.value}</text>
            )}
            <text x={x + barW / 2} y={padT + chartH + 16} fontSize={11.5} fontWeight={800} fill="var(--ink)" textAnchor="middle">{c.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* Linjediagram: kategorier jämnt fördelade på x, värde på y, punkter förbundna
   med en linje. Rutnät + siffror på y-axeln så barnet kan följa toppen ner. */
function Linje({ points, unit, step: stepProp }: { points: { label: string; value: number }[]; unit?: string; step?: number }) {
  const chartH = 140, colW = 72, padL = 34, padB = 38, padT = 18
  const maxV = Math.max(...points.map((p) => p.value), 1)
  // Generatorn kan skicka önskat skalsteg så punkterna garanterat sitter på
  // en gridlinje; annars faller vi tillbaka på en heuristik utifrån maxvärdet.
  const step = stepProp ?? (maxV <= 10 ? 2 : maxV <= 20 ? 5 : 10)
  const maxTick = niceMax(maxV, step)
  const w = padL + points.length * colW + 10
  const h = padT + chartH + padB
  const xOf = (i: number): number => padL + colW * (i + 0.5)
  const yOf = (v: number): number => padT + chartH - (v / maxTick) * chartH
  const ticks: number[] = []
  for (let t = 0; t <= maxTick; t += step) ticks.push(t)
  const poly = points.map((p, i) => `${xOf(i)},${yOf(p.value)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: Math.min(w * 1.9, 520), maxWidth: '100%' }} aria-hidden="true">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} y1={yOf(t)} x2={w - 8} y2={yOf(t)} stroke="var(--line)" strokeWidth={1} opacity={0.55} />
          <text x={padL - 6} y={yOf(t) + 4} fontSize={11} fontWeight={700} fill="var(--muted)" textAnchor="end">{t}</text>
        </g>
      ))}
      <line x1={padL} y1={padT} x2={padL} y2={padT + chartH} stroke="var(--ink)" strokeWidth={2} />
      <line x1={padL} y1={padT + chartH} x2={w - 8} y2={padT + chartH} stroke="var(--ink)" strokeWidth={2} />
      {unit && <text x={padL - 6} y={padT - 6} fontSize={10.5} fontWeight={700} fill="var(--muted)" textAnchor="end">{unit}</text>}
      <polyline points={poly} fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={xOf(i)} cy={yOf(p.value)} r={5} fill="var(--coral)" stroke="#fff" strokeWidth={2} />
          <text x={xOf(i)} y={padT + chartH + 16} fontSize={11.5} fontWeight={800} fill="var(--ink)" textAnchor="middle">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}

/* Klipp en (oändlig) linje till rutnätsrutan [min,max]² (Liang–Barsky). Så en
   graf kan ritas rakt genom hela rutnätet utan att spilla ut i etikettmarginalen. */
function clipToBox(x0: number, y0: number, x1: number, y1: number, min: number, max: number): [number, number, number, number] | null {
  const dx = x1 - x0, dy = y1 - y0
  const p = [-dx, dx, -dy, dy]
  const q = [x0 - min, max - x0, y0 - min, max - y0]
  let t0 = 0, t1 = 1
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return null }
    else {
      const r = q[i] / p[i]
      if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r }
      else { if (r < t0) return null; if (r < t1) t1 = r }
    }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy]
}

/* Koordinatsystem: kvadratiskt rutnät med markerat origo, axelpilar och siffror
   på varje heltalssteg. Punkter ritas som fyllda cirklar med bokstavsetikett
   INTILL (aldrig ovanpå). Linjer (grafer) klipps till rutnätet. */
function Koordinat({ min, max, points, lines, xLabel, yLabel }: {
  min: number; max: number
  points: { x: number; y: number; label?: string }[]
  lines?: { points: { x: number; y: number }[]; label?: string }[]
  xLabel?: string; yLabel?: string
}) {
  const range = max - min
  const cell = range <= 6 ? 34 : range <= 10 ? 28 : 22
  const pad = 26
  const size = pad * 2 + range * cell
  const sx = (x: number): number => pad + (x - min) * cell
  const sy = (y: number): number => pad + (max - y) * cell
  const step = range <= 10 ? 1 : 2
  const ints: number[] = []
  for (let i = Math.ceil(min / step) * step; i <= max; i += step) ints.push(i)
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={Math.min(size * 1.25, 420)} style={{ maxWidth: '100%' }} aria-hidden="true">
      {/* Rutnät. */}
      {ints.map((i) => <line key={`gx${i}`} x1={sx(i)} y1={sy(max)} x2={sx(i)} y2={sy(min)} stroke="var(--line)" strokeWidth={1} opacity={0.5} />)}
      {ints.map((i) => <line key={`gy${i}`} x1={sx(min)} y1={sy(i)} x2={sx(max)} y2={sy(i)} stroke="var(--line)" strokeWidth={1} opacity={0.5} />)}
      {/* Axlar + pilar. */}
      <line x1={sx(min)} y1={sy(0)} x2={sx(max)} y2={sy(0)} stroke="var(--ink)" strokeWidth={2} />
      <line x1={sx(0)} y1={sy(min)} x2={sx(0)} y2={sy(max)} stroke="var(--ink)" strokeWidth={2} />
      <polygon points={`${sx(max) + 9},${sy(0)} ${sx(max) + 1},${sy(0) - 4.5} ${sx(max) + 1},${sy(0) + 4.5}`} fill="var(--ink)" />
      <polygon points={`${sx(0)},${sy(max) - 9} ${sx(0) - 4.5},${sy(max) - 1} ${sx(0) + 4.5},${sy(max) - 1}`} fill="var(--ink)" />
      {/* Siffror på axlarna (0 vid origo). */}
      {/* Sista x-siffran hoppas över när en axelbenämning finns — annars ritas
          t.ex. "kg" rakt ovanpå "10" (uppmätt överlapp). Etiketten tar då dess plats. */}
      {ints.filter((i) => i !== 0 && !(xLabel && i === max)).map((i) => <text key={`nx${i}`} x={sx(i)} y={sy(0) + 14} fontSize={10.5} fontWeight={700} fill="var(--muted)" textAnchor="middle">{i}</text>)}
      {ints.filter((i) => i !== 0).map((i) => <text key={`ny${i}`} x={sx(0) - 6} y={sy(i) + 4} fontSize={10.5} fontWeight={700} fill="var(--muted)" textAnchor="end">{i}</text>)}
      <text x={sx(0) - 6} y={sy(0) + 14} fontSize={10.5} fontWeight={700} fill="var(--muted)" textAnchor="end">0</text>
      {xLabel && <text x={sx(max) + 4} y={sy(0) + 14} fontSize={11} fontWeight={800} fill="var(--ink)" textAnchor="end">{xLabel}</text>}
      {yLabel && <text x={sx(0) + 6} y={sy(max) + 1} fontSize={11} fontWeight={800} fill="var(--ink)" textAnchor="start">{yLabel}</text>}
      {/* Linjer (grafer): förläng riktningen och klipp till rutnätet. */}
      {(lines ?? []).map((ln, li) => {
        const a = ln.points[0], b = ln.points[ln.points.length - 1]
        const dx = b.x - a.x, dy = b.y - a.y
        const clip = clipToBox(a.x - dx * 60, a.y - dy * 60, a.x + dx * 60, a.y + dy * 60, min, max)
        if (!clip) return null
        const col = CHART_COLORS[li % CHART_COLORS.length]
        // Etiketten (A/B) placeras en bit in från den KLIPPTA slutpunkten så
        // två linjer aldrig hamnar ovanpå varandra (t.ex. vid skärningen där de
        // definierats till samma x) — plus en liten per-linje-förskjutning.
        const lx = clip[0] + 0.82 * (clip[2] - clip[0])
        const ly = clip[1] + 0.82 * (clip[3] - clip[1])
        return (
          <g key={li}>
            <line x1={sx(clip[0])} y1={sy(clip[1])} x2={sx(clip[2])} y2={sy(clip[3])} stroke={col} strokeWidth={3} strokeLinecap="round" />
            {ln.label && <text x={sx(lx) + 8} y={sy(ly) - 4 - li * 13} fontSize={12.5} fontWeight={900} fill={col}>{ln.label}</text>}
          </g>
        )
      })}
      {/* Punkter med etikett intill. */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={sx(p.x)} cy={sy(p.y)} r={5} fill="var(--coral)" stroke="#fff" strokeWidth={2} />
          {p.label && <text x={sx(p.x) + 7} y={sy(p.y) - 6} fontSize={13} fontWeight={900} fill="var(--ink)">{p.label}</text>}
        </g>
      ))}
    </svg>
  )
}

/* En vinkel: två strålar från ett hörn. Öppningen ritas som en gradbåge
   (polyline längs cirkelbågen — alltid korrekt öppning); en rät vinkel (90°)
   markeras med kvadratsymbol i hörnet (svensk konvention). rot vrider hela
   figuren så "rät" inte alltid pekar uppåt. */
function Vinkel({ degrees, rot = 0 }: { degrees: number; rot?: number }) {
  const cx = 80, cy = 80, L = 60
  const rad = (d: number): number => (d * Math.PI) / 180
  const pt = (deg: number, len: number): [number, number] => [cx + len * Math.cos(rad(deg)), cy - len * Math.sin(rad(deg))]
  const r1 = pt(rot, L), r2 = pt(rot + degrees, L)
  const right = degrees === 90
  const arcPts: string[] = []
  const seg = Math.max(2, Math.round(degrees / 6))
  for (let i = 0; i <= seg; i++) arcPts.push(pt(rot + degrees * (i / seg), 24).join(','))
  // Kvadratmarkering: hörnet mellan de två strålarna på litet avstånd.
  const a = pt(rot, 17), b = pt(rot + 90, 17)
  const corner: [number, number] = [a[0] + b[0] - cx, a[1] + b[1] - cy]
  return (
    <svg viewBox="0 0 160 160" width={186} style={{ maxWidth: '100%' }} aria-hidden="true">
      <line x1={cx} y1={cy} x2={r1[0]} y2={r1[1]} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={r2[0]} y2={r2[1]} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
      {right
        ? <polyline points={`${a[0]},${a[1]} ${corner[0]},${corner[1]} ${b[0]},${b[1]}`} fill="none" stroke="var(--primary)" strokeWidth={2.5} />
        : <polyline points={arcPts.join(' ')} fill="none" stroke="var(--primary)" strokeWidth={2.5} />}
      <circle cx={cx} cy={cy} r={3} fill="var(--ink)" />
    </svg>
  )
}

/* 3D-kroppar ritade med enkla skuggade SVG-former (tre ljushetsnivåer ger
   djup). Rätblocket ritas tydligt avlångt så det skiljer sig från kuben. */
function Kropp({ body }: { body: 'klot' | 'kub' | 'cylinder' | 'kon' | 'pyramid' | 'ratblock' }) {
  const P = 'var(--primary)'
  const light = 'color-mix(in srgb, var(--primary) 30%, #fff)'
  const mid = 'color-mix(in srgb, var(--primary) 55%, #fff)'
  const dark = 'color-mix(in srgb, var(--primary) 78%, #fff)'
  return (
    <svg viewBox="0 0 160 150" width={170} style={{ maxWidth: '100%' }} aria-hidden="true">
      {body === 'klot' && (
        <>
          <circle cx={80} cy={78} r={54} fill={mid} stroke={P} strokeWidth={3} />
          <ellipse cx={62} cy={58} rx={20} ry={12} fill="rgba(255,255,255,.55)" />
        </>
      )}
      {(body === 'kub' || body === 'ratblock') && (() => {
        const w = body === 'ratblock' ? 96 : 66
        const h = 66, d = 26
        const x0 = 80 - w / 2, y0 = 44
        return (
          <>
            {/* framsida */}
            <rect x={x0} y={y0} width={w} height={h} fill={mid} stroke={P} strokeWidth={3} />
            {/* topp */}
            <polygon points={`${x0},${y0} ${x0 + d},${y0 - d} ${x0 + w + d},${y0 - d} ${x0 + w},${y0}`} fill={light} stroke={P} strokeWidth={3} />
            {/* höger sida */}
            <polygon points={`${x0 + w},${y0} ${x0 + w + d},${y0 - d} ${x0 + w + d},${y0 + h - d} ${x0 + w},${y0 + h}`} fill={dark} stroke={P} strokeWidth={3} />
          </>
        )
      })()}
      {body === 'cylinder' && (
        <>
          <rect x={44} y={40} width={72} height={78} fill={mid} stroke={P} strokeWidth={3} />
          <ellipse cx={80} cy={118} rx={36} ry={13} fill={dark} stroke={P} strokeWidth={3} />
          <ellipse cx={80} cy={40} rx={36} ry={13} fill={light} stroke={P} strokeWidth={3} />
        </>
      )}
      {body === 'kon' && (
        <>
          <ellipse cx={80} cy={116} rx={44} ry={14} fill={dark} stroke={P} strokeWidth={3} />
          <path d={`M80,30 L124,116 A44,14 0 0 1 36,116 Z`} fill={mid} stroke={P} strokeWidth={3} />
        </>
      )}
      {body === 'pyramid' && (
        <>
          {/* Klassisk 3D-vy (som kuben): två synliga sidoytor som möts i kanten
              från spetsen till främre högra bashörnet. Förr stack "sidan" ut
              NEDANFÖR basen — såg ut som en pappersflygare, inte en pyramid. */}
          {/* framsida: spets → vänstra → främre högra bashörnet */}
          <polygon points="80,24 22,116 106,130" fill={mid} stroke={P} strokeWidth={3} strokeLinejoin="round" />
          {/* höger sida: spets → främre högra → bakre högra bashörnet */}
          <polygon points="80,24 106,130 142,100" fill={dark} stroke={P} strokeWidth={3} strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

/* Figur med streckad spegellinje genom centrum. Rektangeln ritas avlång (~2:1)
   så dess falska diagonal blir tydlig. Linjen bedöms av barnet — facit i koden. */
function Spegel({ shape, axis }: { shape: 'cirkel' | 'kvadrat' | 'rektangel' | 'triangel' | 'hjarta'; axis: 'lodrat' | 'vagrat' | 'diagonal' }) {
  const fill = 'color-mix(in srgb, var(--primary) 20%, #fff)'
  const stroke = 'var(--primary)'
  const C = 80
  const figure = (() => {
    switch (shape) {
      case 'cirkel': return <circle cx={C} cy={C} r={54} fill={fill} stroke={stroke} strokeWidth={4} />
      case 'kvadrat': return <rect x={26} y={26} width={108} height={108} fill={fill} stroke={stroke} strokeWidth={4} />
      case 'rektangel': return <rect x={14} y={46} width={132} height={68} fill={fill} stroke={stroke} strokeWidth={4} />
      case 'triangel': return <polygon points="80,20 140,132 20,132" fill={fill} stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
      case 'hjarta': return <path d="M80,132 C20,92 34,36 80,60 C126,36 140,92 80,132 Z" fill={fill} stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
    }
  })()
  // Diagonalen ska följa figurens FAKTISKA hörn-till-hörn (annars blev
  // rektangelns klassiska fälla ett för lätt Nej-fall: en 45°-linje som
  // uppenbart missar hörnen). Kvadratens/rektangelns hörn matchar rect ovan.
  const diagLine = shape === 'rektangel' ? { x1: 14, y1: 46, x2: 146, y2: 114 }
    : shape === 'kvadrat' ? { x1: 26, y1: 26, x2: 134, y2: 134 }
    : { x1: 24, y1: 24, x2: 136, y2: 136 } // cirkel/hjärta/triangel: 45° genom centrum
  const line = axis === 'lodrat' ? { x1: C, y1: 14, x2: C, y2: 146 }
    : axis === 'vagrat' ? { x1: 14, y1: C, x2: 146, y2: C }
    : diagLine
  return (
    <svg viewBox="0 0 160 160" width={176} style={{ maxWidth: '100%' }} aria-hidden="true">
      {figure}
      <line {...line} stroke="var(--coral)" strokeWidth={3} strokeDasharray="7 5" strokeLinecap="round" />
    </svg>
  )
}

function Rektangel({ w, h, unit }: { w: number; h: number; unit: string }) {
  // h = 0 betyder "okänd sida" (baklängesuppgift).
  const scale = Math.min(200 / Math.max(w, 1), 110 / Math.max(h, 4))
  const pw = Math.max(60, w * scale)
  const ph = Math.max(40, (h || 4) * scale)
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', padding: '4px 40px 26px 4px' }}>
        <div style={{
          width: pw, height: ph, background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
          border: '3px solid var(--primary)', borderRadius: 6,
          borderStyle: h === 0 ? 'dashed' : 'solid',
        }} />
        <span style={{ position: 'absolute', bottom: 0, left: pw / 2, transform: 'translateX(-50%)', fontWeight: 800, fontSize: 14 }}>
          {w} {unit}
        </span>
        <span style={{ position: 'absolute', right: 0, top: ph / 2, transform: 'translateY(-50%)', fontWeight: 800, fontSize: 14 }}>
          {h === 0 ? '?' : `${h} ${unit}`}
        </span>
      </div>
    </div>
  )
}

/* Stapelmodellen (Singapore "bar model"): personerna i textuppgiften blir
   rader med staplar i rätt proportioner, så barnet SER vad som är delar och
   vad som är helheten — och var frågetecknet sitter — innan det räknar.
   Det är bilden som bär strategin: delar + delar = helhet, helhet − del =
   del, och vid jämförelse är skillnaden glappet där den kortare raden tar slut. */
const BAR_TONES = [
  { fill: '#C9CDF2', stroke: '#4A56C6' },
  { fill: '#FFD3CD', stroke: '#D9584B' },
  { fill: '#FFE9AE', stroke: '#B88A12' },
]

const MIN_PART = 30

/** Delarnas bredder så att raden blir `target` px och ingen del smalare än MIN_PART. */
function fitRow(sizes: number[], target: number): number[] {
  const sum = sizes.reduce((a, b) => a + b, 0) || 1
  let w = sizes.map((s) => (s / sum) * target)
  const small = w.map((x) => x < MIN_PART)
  const deficit = w.reduce((d, x, i) => d + (small[i] ? MIN_PART - x : 0), 0)
  const bigSum = w.reduce((d, x, i) => d + (small[i] ? 0 : x), 0)
  if (deficit > 0 && bigSum > deficit) w = w.map((x, i) => (small[i] ? MIN_PART : x - (x / bigSum) * deficit))
  return w
}

function Stapelmodell({ rows, total, diff }: {
  rows: BarModelRow[]
  total?: { row: number; text: string; unknown?: boolean }
  diff?: { text: string; unknown?: boolean }
}) {
  const LABEL_W = 78
  const all = total?.row === -1
  const BAR_W = all ? 196 : 236
  const RIGHT = all ? 64 : 12
  const ROW_H = 34
  const sums = rows.map((r) => r.parts.reduce((s, p) => s + p.size, 0))
  const longest = Math.max(...sums, 1)
  const scale = BAR_W / longest
  const shortRow = diff ? sums.indexOf(Math.min(...sums)) : -1
  // Glappet i en jämförelse får aldrig bli ett streck: minst MIN_PART brett.
  const diffPx = diff && shortRow >= 0 ? Math.max(MIN_PART, (longest - sums[shortRow]) * scale) : 0
  // Radernas längd är proportionell (så jämförelser stämmer), men varje del
  // är minst MIN_PART bred — en del på 2 av 24 ska gå att se och läsa.
  const widths = rows.map((row, i) => fitRow(row.parts.map((p) => p.size), i === shortRow ? BAR_W - diffPx : sums[i] * scale))
  const rowPx = widths.map((w) => w.reduce((a, b) => a + b, 0))
  // Plats under en rad med klammer (helheten) och mellan raderna.
  const gapAfter = (i: number): number => (total?.row === i ? 50 : 14)
  const tops: number[] = []
  let y = 8
  rows.forEach((_, i) => { tops.push(y); y += ROW_H + gapAfter(i) })
  const height = y
  const unknownColor = '#D9584B'

  return (
    <svg viewBox={`0 0 ${LABEL_W + BAR_W + RIGHT} ${height}`} width={Math.min(360, LABEL_W + BAR_W + RIGHT)} style={{ maxWidth: '100%', fontFamily: 'inherit' }} role="img" aria-label="Stapelmodell">
      <defs>
        <pattern id="bm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#9A8F78" strokeWidth="2" />
        </pattern>
      </defs>
      {rows.map((row, i) => {
        let x = LABEL_W
        const top = tops[i]
        return (
          <g key={i}>
            <text x={LABEL_W - 8} y={top + ROW_H / 2 + 5} textAnchor="end" fontSize={14} fontWeight={800} fill="#2E3350">{row.label}</text>
            {row.parts.map((part, j) => {
              const w = widths[i][j]
              const tone = BAR_TONES[part.tone ?? 0]
              const px = x
              x += w
              const inside = w >= 26
              return (
                <g key={j}>
                  <rect
                    x={px} y={top} width={w} height={ROW_H} rx={3}
                    fill={part.unknown ? '#FFFFFF' : part.removed ? 'url(#bm-hatch)' : tone.fill}
                    stroke={part.unknown ? unknownColor : part.removed ? '#9A8F78' : tone.stroke}
                    strokeWidth={2.2}
                    strokeDasharray={part.unknown ? '5 4' : undefined}
                  />
                  {part.text && (
                    <text
                      x={px + w / 2} y={inside ? top + ROW_H / 2 + 6 : top - 5}
                      textAnchor="middle" fontSize={inside ? 16 : 13} fontWeight={900}
                      fill={part.unknown ? unknownColor : '#2E3350'}
                      style={part.removed && inside ? { paintOrder: 'stroke', stroke: '#FBF4E2', strokeWidth: 4 } : undefined}
                    >{part.text}</text>
                  )}
                </g>
              )
            })}
            {i === shortRow && diff && (
              <g>
                <rect x={x} y={top} width={diffPx} height={ROW_H} rx={3}
                  fill="#FFFFFF" stroke={diff.unknown ? unknownColor : '#6E6656'} strokeWidth={2.2} strokeDasharray="5 4" />
                <text x={x + diffPx / 2} y={top + ROW_H / 2 + 6} textAnchor="middle" fontSize={16} fontWeight={900}
                  fill={diff.unknown ? unknownColor : '#2E3350'}>{diff.text}</text>
              </g>
            )}
          </g>
        )
      })}
      {total && all && (() => {
        const x = LABEL_W + BAR_W + 8
        const y1 = tops[0]
        const y2 = tops[rows.length - 1] + ROW_H
        const mid = (y1 + y2) / 2
        return (
          <g>
            <path d={`M${x} ${y1} q8 0 8 8 V${mid - 8} q0 8 8 8 q-8 0 -8 8 V${y2 - 8} q0 8 -8 8`} fill="none" stroke="#2E3350" strokeWidth={2} />
            <text x={x + 38} y={mid + 6} textAnchor="middle" fontSize={16} fontWeight={900} fill={total.unknown ? unknownColor : '#2E3350'}>{total.text}</text>
          </g>
        )
      })()}
      {total && !all && rows[total.row] && (() => {
        const top = tops[total.row] + ROW_H + 6
        const x1 = LABEL_W
        const x2 = LABEL_W + rowPx[total.row]
        const mid = (x1 + x2) / 2
        return (
          <g>
            <path d={`M${x1} ${top} q0 8 8 8 H${mid - 8} q8 0 8 8 q0 -8 8 -8 H${x2 - 8} q8 0 8 -8`} fill="none" stroke="#2E3350" strokeWidth={2} />
            <text x={mid} y={top + 34} textAnchor="middle" fontSize={16} fontWeight={900} fill={total.unknown ? unknownColor : '#2E3350'}>{total.text}</text>
          </g>
        )
      })()}
    </svg>
  )
}

/* Hundrarutan: tiotalen som rader, så att övergången 29 → 30 syns som
   "ny rad". Det sökta talet står som "?" — barnet kan resonera fram det ur
   grannarna (stöd, inte facit). */
function Hundraruta({ highlight, hidden = [], rows = [0, 9] }: { highlight: number[]; hidden?: number[]; rows?: [number, number] }) {
  const C = 30
  const [r0, r1] = rows
  const n = r1 - r0 + 1
  return (
    <svg viewBox={`0 0 ${10 * C + 4} ${n * C + 4}`} width={Math.min(330, 10 * C + 4)} style={{ maxWidth: '100%', fontFamily: 'inherit' }} role="img" aria-label="Hundraruta">
      {Array.from({ length: n * 10 }, (_, i) => {
        const value = (r0 + Math.floor(i / 10)) * 10 + (i % 10) + 1
        const x = 2 + (i % 10) * C
        const y = 2 + Math.floor(i / 10) * C
        const isHidden = hidden.includes(value)
        const isHi = highlight.includes(value)
        const tens = value % 10 === 0
        return (
          <g key={value}>
            <rect x={x} y={y} width={C} height={C} fill={isHidden ? '#FFFFFF' : isHi ? '#FFC94D' : tens ? '#E4E7FA' : '#FBF4E2'}
              stroke={isHidden ? '#D9584B' : '#C9B489'} strokeWidth={isHidden ? 2.4 : 1} strokeDasharray={isHidden ? '4 3' : undefined} />
            <text x={x + C / 2} y={y + C / 2 + 5} textAnchor="middle" fontSize={isHi || isHidden ? 14 : 12} fontWeight={isHi || isHidden ? 900 : 700}
              fill={isHidden ? '#D9584B' : '#2E3350'}>{isHidden ? '?' : value}</text>
          </g>
        )
      })}
    </svg>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChildProfile } from '../../domain/types'
import { allWays, brookFor, runBrook, tellRun, wakesTroll, wayKey, type Hopper, type Landing } from '../../engine/hoppbacken'
import { sfx } from '../../sound'
import { speak, ttsAvailable } from '../../tts'
import { petStageImage } from '../components/camp/campArt'
import { Icon } from '../components/Icon'
import { Pi } from '../components/Pi'
import { usePrefersReducedMotion } from '../screens/BattleScreen'
import './hopp.css'

/* PROV i testläget: Hoppbäcken. En leksak, inte ett pass: ingen fråga, inget
   rätt eller fel, inga mynt, inget bokförs. Bilderna är de som redan finns;
   lera och stenar är vanliga plattor tills målade bilder är beställda. Blir
   det en del av appen: förälderns beslut om tiden är mattetid. */

const BEAT_MS = 210
const NAME: Record<Hopper, string> = { groda: 'Grodan', rav: 'Räven' }
const art = (path: string): string => `${import.meta.env.BASE_URL}art/${path}`
const PIC: Record<Hopper, string> = { groda: petStageImage('woodland-frog', 2), rav: petStageImage('dune-fox', 2) }
type Tool = 'troll' | 'lera'

export default function HoppGame({ child, onClose }: { child: ChildProfile; onClose(): void }) {
  const reduced = usePrefersReducedMotion()
  const [brook, setBrook] = useState(() => brookFor(child.schoolYear))
  const [hop, setHop] = useState<Record<Hopper, number>>({ groda: 2, rav: 5 })
  const [at, setAt] = useState<Record<Hopper, number>>({ groda: 0, rav: 0 })
  const [trail, setTrail] = useState<Landing[]>([])
  const [running, setRunning] = useState(false)
  const [awake, setAwake] = useState(false)
  const [found, setFound] = useState<string[]>([])
  const [tool, setTool] = useState<Tool>()
  const [say, setSay] = useState(brook.hoppers.length === 1
    ? 'Trollet sover på en sten. Hur långa hopp ska grodan ta för att landa på det?'
    : 'Trollet sover på en sten. Välj hopp så att båda landar på det!')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])
  const ways = useMemo(() => allWays(brook), [brook])
  const perRow = 10
  const rows = Math.ceil(brook.stones / perRow)
  /** Slingrande bäck: varannan rad åt andra hållet, så att 10 och 11 är grannar. */
  const place = (stone: number): { left: string; top: string; back: boolean } => {
    const row = Math.max(0, Math.floor((stone - 1) / perRow))
    const col = stone === 0 ? -0.75 : (stone - 1) % perRow
    const back = row % 2 === 1
    const x = back ? perRow - 1 - col : col
    return { left: `${((x + 1.05) / (perRow + 0.6)) * 100}%`, top: `${((row + 0.72) / rows) * 100}%`, back }
  }

  const start = (): void => {
    if (running) return
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setTool(undefined)
    setAwake(false)
    setTrail([])
    setAt({ groda: 0, rav: 0 })
    setRunning(true)
    setSay('Hopp …')
    const landings = runBrook(brook, hop)
    const later = (fn: () => void, ms: number): void => { timers.current.push(window.setTimeout(fn, ms)) }
    // Uppflyget börjar när djuret lämnar förra stenen; ljudet när det landar.
    for (const l of landings) {
      later(() => setAt((a) => ({ ...a, [l.who]: l.stone })), 200 + (l.beat - hop[l.who]) * BEAT_MS)
    }
    for (const beat of new Set(landings.map((l) => l.beat))) {
      const now = landings.filter((l) => l.beat === beat)
      later(() => {
        setTrail((t) => [...t, ...now])
        if (now.some((l) => l.kind === 'lera')) sfx.plask()
        else if (now.length > 1) sfx.ackord()
        else sfx.hopp(beat, now[0].who === 'rav')
      }, 200 + beat * BEAT_MS)
    }
    const end = 200 + (landings.at(-1)?.beat ?? 0) * BEAT_MS + 450
    later(() => {
      setRunning(false)
      if (!wakesTroll(brook, landings)) { setSay(tellRun(brook, landings, hop)); return }
      setAwake(true)
      sfx.tittut()
      const key = wayKey(brook.hoppers.map((h) => hop[h]))
      const next = brook.hoppers.length > 1 && hop.groda === hop.rav ? found : [...new Set([...found, key])]
      setFound(next)
      const left = ways.length - next.length
      setSay(brook.hoppers.length > 1 && hop.groda === hop.rav
        ? 'De landade på trollet! Kan de göra det med olika långa hopp?'
        : left === 0 ? 'Du har hittat alla sätt! Ställ trollet på en ny sten och låt någon annan försöka.'
          : `Trollet vaknade! Hopp på ${key} går. Finns det fler sätt?`)
    }, end)
  }

  const tap = (stone: number): void => {
    if (running || !tool) return
    sfx.klick()
    setBrook((b) => tool === 'troll'
      ? { ...b, troll: stone, mud: b.mud.filter((m) => m !== stone) }
      : stone === b.troll ? b : { ...b, mud: b.mud.includes(stone) ? b.mud.filter((m) => m !== stone) : [...b.mud, stone] })
    setFound([])
    setTrail([])
    setAwake(false)
    setAt({ groda: 0, rav: 0 })
  }
  // Ställer barnet en gåta som inte går att lösa ska det få veta det —
  // det är också en upptäckt.
  const impossible = ways.length === 0

  const step = (who: Hopper, by: number): void => {
    if (running) return
    const i = brook.hops.indexOf(hop[who]) + by
    if (i < 0 || i >= brook.hops.length) return
    sfx.klick()
    setHop({ ...hop, [who]: brook.hops[i] })
    setTrail([])
    setAwake(false)
    setAt({ groda: 0, rav: 0 })
  }

  return (
    <main className="hopp" style={{ backgroundImage: `linear-gradient(rgba(20,40,50,.1), rgba(20,30,40,.3)), url(${art('world/talens-dal.webp')})` }}>
      <div className="hopp__top">
        <button className="chip" onClick={onClose}>✕ Avsluta</button>
        <div className="hopp__say" role="status">
          <Pi mood={awake ? 'hejar' : 'glad'} size={40} />
          <span>{impossible && !running ? 'Det här trollet går inte att väcka. Vad kan du ändra?' : say}</span>
          {ttsAvailable() && <button className="chip" aria-label="Lyssna" onClick={() => speak(say)}><Icon name="ljud" size={18} /></button>}
        </div>
      </div>

      <div className="hopp__brook" style={{ '--rows': rows } as React.CSSProperties}>
        {Array.from({ length: brook.stones }, (_, i) => i + 1).map((n) => {
          const p = place(n)
          const marks = trail.filter((l) => l.stone === n)
          return (
            <button key={n} className={`hopp__stone${brook.mud.includes(n) ? ' hopp__stone--mud' : ''}${tool ? ' hopp__stone--open' : ''}`}
              style={{ left: p.left, top: p.top, backgroundImage: `url(${art('tex/stone.webp')})` }}
              aria-label={`Sten ${n}${n === brook.troll ? ', här sover trollet' : ''}${brook.mud.includes(n) ? ', lera' : ''}`}
              onClick={() => tap(n)}>
              <b>{n}</b>
              {brook.mud.includes(n) && <small>lera</small>}
              <span className="hopp__marks">{marks.map((m) => <i key={m.who} className={`hopp__mark--${m.who}`} />)}</span>
            </button>
          )
        })}
        <span className={`hopp__troll${awake ? ' hopp__troll--awake' : ''}`} style={place(brook.troll)}>
          <img src={art(`boss/vaxlartrollet${awake ? '' : '-besegrad'}.webp`)} alt="" />
          <em>{awake ? 'Hallå där!' : 'Zzz'}</em>
        </span>
        {brook.hoppers.map((who, i) => {
          const p = place(at[who])
          return (
            <span key={who} className="hopp__animal" style={{
              left: p.left, top: p.top, marginLeft: brook.hoppers.length > 1 ? (i === 0 ? -20 : 20) : 0,
              transitionDuration: reduced || !running ? '0s' : `${hop[who] * BEAT_MS * 0.94}ms`,
            }}>
              <img key={`${at[who]}`} src={PIC[who]} alt={NAME[who]}
                className={running && !reduced && at[who] > 0 ? 'hopp__animal--jump' : undefined}
                style={{ animationDuration: `${hop[who] * BEAT_MS * 0.94}ms`, scale: p.back ? '-1 1' : undefined }} />
            </span>
          )
        })}
      </div>

      <div className="hopp__panel">
        {brook.hoppers.map((who) => (
          <div key={who} className="hopp__card">
            <img src={PIC[who]} alt="" />
            <span>{NAME[who]} hoppar</span>
            <button className="hopp__step" aria-label={`Kortare hopp för ${NAME[who]}`} disabled={running} onClick={() => step(who, -1)}>−</button>
            <b className={`hopp__len hopp__len--${who}`}>{hop[who]}</b>
            <button className="hopp__step" aria-label={`Längre hopp för ${NAME[who]}`} disabled={running} onClick={() => step(who, 1)}>+</button>
          </div>
        ))}
        <button className="btn btn-primary hopp__go" disabled={running} onClick={start}>Hoppa!</button>
      </div>
      <div className="hopp__panel">
        <span className="hopp__ways">
          {found.length === 0 ? 'Här samlas sätten du hittar.' : <>Du har hittat: {found.map((f) => <b key={f}>{f}</b>)}{ways.length > found.length ? 'Det finns fler!' : 'Det är alla!'}</>}
        </span>
        <button className="chip" aria-pressed={tool === 'troll'} disabled={running} onClick={() => { setTool(tool === 'troll' ? undefined : 'troll'); setSay('Tryck på stenen där trollet ska sova.') }}>Flytta trollet</button>
        <button className="chip" aria-pressed={tool === 'lera'} disabled={running} onClick={() => { setTool(tool === 'lera' ? undefined : 'lera'); setSay('Tryck på en sten för att lägga lera, eller ta bort den.') }}>Lägg lera</button>
      </div>
    </main>
  )
}

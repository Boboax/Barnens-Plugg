import { createElement, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ChildProfile } from '../../../domain/types'
import { SNOWMAN_PARTS, SNOWMAN_START, snowmanLayers, type CampSeason, type SnowmanPart } from '../../../domain/seasons'
import type { CampAction } from '../../../engine/camp'
import { campImage } from './campArt'
import { sfx } from '../../../sound'
import './julflyg'

/* Årstiden i lägret (Tillägg 10): vinterns och julens saker.

   Allt här är dekor som följer DATUMET (domain/seasons.ts) — inget köps,
   inget tjänas. Dekoren tar inga tryck och står på ytor där inga
   möbleringsplatser, gåvor eller gömställen finns (provat mot CAMP_POINTS).
   Det enda man kan röra är snögubben: tre tryck bygger den, sedan väljer
   barnet halsduk, huvudbonad och näsa. Valen sparas på barnet. */

const art = (name: string): string => campImage(`season/${name}`)

/** Var sakerna står: procent av EN skärmbredd (x över 100 = gläntan),
    nederkant mitt på saken. Alla ligger utanför möbleringsplatserna. */
const SPOT = {
  tree: { x: 184, y: 52, width: 11 },
  gifts: { x: 177.5, y: 55 },
  advent: { x: 194.5, y: 53, width: 9 },
  newYear: { x: 186, y: 52, width: 9 },
  lucia: { x: 71, y: 47, width: 7 },
  sled: { x: 171, y: 100, width: 9.5 },
  // Flyttat ur hörnet (dec 2026): där står förgrundens ormbunkar nu.
  gingerbread: { x: 129, y: 99, width: 11 },
  snowman: { x: 107, y: 67, width: 12 },
} as const
const GIFT_WIDTH = [0, 5, 6.5, 8] as const

/** Markfläcken under en sak (Tillägg 12): saken står I snön, inte ovanpå.
    Fyra fläckar i remsan; `n` väljer vilken. Fläckens mitt ligger 68 % ner
    i sin ruta — där hamnar sakens fot. */
export const groundPatch = (spot: { x: number; y: number }, width: number, n: number, image: string): CSSProperties =>
  ({ left: `${spot.x}%`, top: `${spot.y}%`, width: `${width}%`, backgroundImage: `url(${image})`, backgroundPosition: `${n / 3 * 100}% 0` })

const at = (spot: { x: number; y: number; width?: number }, width = spot.width): CSSProperties =>
  ({ left: `${spot.x}%`, top: `${spot.y}%`, width: `${width}%` })

/** Lagren bakom scenens saker: bakgrund sätts av CampView; här snöfallet
    och tomten, som ligger över hela panoramat (båda skärmbredderna). */
export function CampSeasonSky({ season, still }: { season: CampSeason; still?: boolean }) {
  return (
    <>
      {season.winter && <div className="camp-snowfall" style={{ backgroundImage: `url(${art('fall-snow')})` }} aria-hidden="true" />}
      {/* Tomten flyger hela julperioden. Pausade rörelser = ingen flygning. */}
      {/* Hela banan sänkt en bit: lägret fyller numera skärmen, och tomten
          flög bakom knappraden (granskning dec 2026). Själva rörelsen är
          leveransens och oförändrad. */}
      {season.christmas && !still && <div className="camp-santa-sky">{createElement('jul-flyg', { src: art('holiday-santa-sleigh') })}</div>}
    </>
  )
}

/** Renen kikar fram bakom gåvornas vindskydd då och då, och drar sig undan. */
function Reindeer({ still }: { still?: boolean }) {
  return (
    <div className={`camp-reindeer${still ? ' camp-reindeer--still' : ''}`} aria-hidden="true">
      <img src={art('holiday-reindeer')} alt="" draggable={false} />
    </div>
  )
}

interface Props {
  child: ChildProfile
  season: CampSeason
  canInteract: boolean
  still?: boolean
  onChange(action: CampAction): void
  onMessage(text: string): void
  /** Valen visas under scenen (CampView ritar dem). */
  choosing: boolean
  onChoosing(open: boolean): void
}

const BUILD_LINE = ['', 'Första snöbollen! Tryck igen så blir det en till.', 'Nu har den knappar och armar. En snöboll till!', 'Snögubben är klar! Välj halsduk, mössa och näsa.']

export function CampSeasonItems({ child, season, canInteract, still, onChange, onMessage, choosing, onChoosing }: Props) {
  const snowman = child.petProgress.snowman ?? SNOWMAN_START
  // Bara den NYA snöbollen studsar — inte hela gubben, och inte vid omladdning.
  const [fresh, setFresh] = useState(0)
  const timer = useRef<number>()
  useEffect(() => () => window.clearTimeout(timer.current), [])
  if (!season.winter) return null

  const build = (): void => {
    if (snowman.step >= 3) { onChoosing(!choosing); return }
    const step = snowman.step + 1
    onChange({ type: 'snowman-build' })
    sfx.klick()
    setFresh(step)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFresh(0), 900)
    onMessage(BUILD_LINE[step])
    if (step === 3) onChoosing(true)
  }

  const snow = art('camp-ground-snow')
  return (
    <>
      {season.christmas && <Reindeer still={still} />}
      {season.christmas && <i className="camp-ground camp-ground--snow" style={groundPatch(SPOT.tree, 13, 0, snow)} aria-hidden="true" />}
      {season.gifts > 0 && <i className="camp-ground camp-ground--snow" style={groundPatch(SPOT.gifts, GIFT_WIDTH[season.gifts] * 1.45, 2, snow)} aria-hidden="true" />}
      {season.christmas && <i className="camp-ground camp-ground--snow" style={groundPatch(SPOT.gingerbread, 16, 1, snow)} aria-hidden="true" />}
      <i className="camp-ground camp-ground--snow" style={groundPatch(SPOT.sled, 14, 3, snow)} aria-hidden="true" />
      {season.advent > 0 && <i className="camp-ground camp-ground--snow" style={groundPatch(SPOT.advent, 11, 1, snow)} aria-hidden="true" />}
      {season.christmas && <img className="camp-season-item" style={at(SPOT.tree)} src={art('holiday-christmas-tree')} alt="" aria-hidden="true" />}
      {season.gifts > 0 && <img className="camp-season-item camp-season-item--front" style={at(SPOT.gifts, GIFT_WIDTH[season.gifts])} src={art(`holiday-gifts-${season.gifts}`)} alt="" aria-hidden="true" />}
      {season.advent > 0 && <img className="camp-season-item" style={at(SPOT.advent)} src={art(`holiday-advent-${season.advent}`)} alt="" aria-hidden="true" />}
      {season.christmas && <img className="camp-season-item" style={at(SPOT.gingerbread)} src={art('holiday-gingerbread')} alt="" aria-hidden="true" />}
      {season.lucia && <img className="camp-season-item" style={at(SPOT.lucia)} src={art('holiday-lucia')} alt="" aria-hidden="true" />}
      {season.newYear && <img className="camp-season-item" style={at(SPOT.newYear)} src={art('holiday-new-year')} alt="" aria-hidden="true" />}
      <img className="camp-season-item" style={at(SPOT.sled)} src={art('holiday-sled')} alt="" aria-hidden="true" />

      <button
        className={`camp-snowman${snowman.step === 0 ? ' camp-snowman--empty' : ''}`}
        style={at(SPOT.snowman)}
        disabled={!canInteract}
        aria-label={snowman.step === 0 ? 'Bygg en snögubbe' : snowman.step < 3 ? 'Snögubben. Lägg på en snöboll till' : 'Snögubben. Byt halsduk, huvudbonad eller näsa'}
        onClick={build}
      >
        {snowmanLayers(snowman).map((layer, i) => (
          <img key={layer} className={i + 1 === fresh ? 'camp-snowman__new' : undefined} src={art(layer)} alt="" draggable={false} />
        ))}
        {fresh > 0 && <i className="camp-snowman__puff" data-step={fresh} aria-hidden="true" />}
        {snowman.step === 0 && <span className="camp-snowman__call">⛄ Bygg en snögubbe</span>}
      </button>
    </>
  )
}

/** Ungefär var i bildytan (384 × 512) varje del sitter — för valens småbilder. */
const CROP: Record<SnowmanPart, { cx: number; cy: number; size: number }> = {
  scarf: { cx: 192, cy: 256, size: 150 },
  hat: { cx: 192, cy: 74, size: 170 },
  nose: { cx: 200, cy: 171, size: 70 },
}
const THUMB = 52

export function SnowmanChoices({ child, canInteract, onChange, onClose }: { child: ChildProfile; canInteract: boolean; onChange(action: CampAction): void; onClose(): void }) {
  const snowman = child.petProgress.snowman ?? SNOWMAN_START
  return (
    <div className="camp-placement-bar camp-snowman-bar" role="group" aria-label="Klä snögubben">
      <strong>Klä snögubben:</strong>
      {(Object.keys(SNOWMAN_PARTS) as SnowmanPart[]).map((part) => {
        const crop = CROP[part]
        const scale = THUMB / crop.size
        return (
          <span key={part} className="camp-snowman-bar__row" role="group" aria-label={SNOWMAN_PARTS[part].label}>
            {SNOWMAN_PARTS[part].options.map((option, i) => (
              <button
                key={option}
                className="camp-snowman-bar__pick"
                aria-pressed={snowman[part] === i}
                aria-label={SNOWMAN_PARTS[part].names[i]}
                disabled={!canInteract}
                onClick={() => { onChange({ type: 'snowman-pick', part, option: i as 0 | 1 }); sfx.klick() }}
              >
                <img
                  src={art(option)} alt="" draggable={false}
                  style={{ width: 384 * scale, left: THUMB / 2 - crop.cx * scale, top: THUMB / 2 - crop.cy * scale }}
                />
              </button>
            ))}
          </span>
        )
      })}
      <button className="chip" onClick={onClose}>Klar</button>
    </div>
  )
}

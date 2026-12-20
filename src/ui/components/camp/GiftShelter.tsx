import type { CSSProperties } from 'react'
import type { WorldGift } from '../../../domain/world-gifts'
import { campImage, giftImage } from './campArt'

/* Gåvornas vindskydd (Tillägg 11, dec 2026).

   Världsgåvorna stod löst på gräset i gläntan — i rutnät, sedan utspridda,
   sedan fyra åt gången — och såg hela tiden utplacerade ut. Nu har de en
   MÅLAD plats: lyktorna hänger på krokar, kudden ligger i en nisch,
   bollarna i korgen. Varje gåva har sin bestämda plats, och platserna
   fylls på allt eftersom barnet får gåvor.

   Koordinaterna är leveransens (leverans/TILLAGG-11.md på grenen
   grafik/leverans), i vindskyddets originalpixlar (1536 × 1152): övre
   vänstra hörnet och sidan på den kvadratiska gåvobilden. Ändra dem inte
   på känn — de är avlästa mot den numrerade platskartan. */

const W = 1536
const H = 1152
export const SHELTER_PLACES: Record<string, { x: number; y: number; side: number }> = {
  'dalen-lykta': { x: 336, y: 360, side: 181 },
  'samband-spoklykta': { x: 472, y: 359, side: 185 },
  'former-stjarntalt': { x: 617, y: 363, side: 149 },
  'monster-vindspel': { x: 761, y: 360, side: 177 },
  'skogen-baner': { x: 905, y: 352, side: 156 },
  'diagram-segel': { x: 1046, y: 362, side: 155 },
  'brak-honung': { x: 424, y: 605, side: 120 },
  'brak-snokudde': { x: 685, y: 584, side: 166 },
  'diagram-snacka': { x: 985, y: 600, side: 127 },
  'dalen-sifferboll': { x: 451, y: 765, side: 162 },
  'skogen-drakboll': { x: 596, y: 753, side: 174 },
  'former-sandboll': { x: 759, y: 772, side: 164 },
  'samband-spokboll': { x: 912, y: 767, side: 160 },
  'monster-fjaril': { x: 1221, y: 44, side: 136 },
}
/** Korgens kant: samma bild ritas en gång till ovanpå, klippt hit, så att
    kanten täcker bollarnas nederdel och de ligger I korgen. */
const RIM = [[442, 858], [537, 875], [657, 881], [802, 881], [950, 876], [1081, 849], [1081, 967], [442, 967]]
const RIM_CLIP = `polygon(${RIM.map(([x, y]) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`).join(', ')})`

interface Props {
  gifts: readonly WorldGift[]
  winter: boolean
  /** Gåvan som just rör sig, och hur (CampView: GIFT_ACT). */
  acting?: { id: string; kind: string }
  /** Finns den = gåvorna går att trycka på (närbilden). */
  onGift?(gift: WorldGift): void
}

export function GiftShelter({ gifts, winter, acting, onGift }: Props) {
  const art = campImage(winter ? 'gift-shelter-winter' : 'gift-shelter')
  return (
    <span className="gift-shelter">
      <img className="gift-shelter__art" src={art} alt="" draggable={false} />
      {gifts.map((gift) => {
        const place = SHELTER_PLACES[gift.id]
        if (!place) return null
        const style: CSSProperties = { left: `${place.x / W * 100}%`, top: `${place.y / H * 100}%`, width: `${place.side / W * 100}%` }
        const cls = `gift-shelter__gift${acting?.id === gift.id ? ` camp-world-gift--${acting.kind}` : ''}`
        return onGift
          ? <button key={gift.id} className={cls} style={style} aria-label={gift.name} onClick={() => onGift(gift)}><img src={giftImage(gift)} alt="" draggable={false} /></button>
          : <span key={gift.id} className={cls} style={style}><img src={giftImage(gift)} alt="" draggable={false} /></span>
      })}
      <img className="gift-shelter__art gift-shelter__rim" style={{ clipPath: RIM_CLIP }} src={art} alt="" aria-hidden="true" draggable={false} />
    </span>
  )
}

import { useState, type CSSProperties } from 'react'
import type { WorldGift } from '../../../domain/world-gifts'
import { campImage, giftImage } from './campArt'

/* Gåvornas vindskydd (Tillägg 11, dec 2026).

   Världsgåvorna stod löst på gräset i gläntan och såg utplacerade ut. Nu
   har de en MÅLAD plats: lyktorna hänger på krokar, kudden vilar på
   tyget i en nisch, bollarna ligger i korgen. Även en ensam gåva ska se
   ut att höra hemma där — därför ritas skyddet i lager, bakifrån och fram:

     1. en låg markskugga under skyddet
     2. det tomma skyddet
     3. lyktornas sken på träet (bara när lyktan är framme)
     4. kontaktskuggor på tyget + gåvorna, upphängda i sina krokar
     5. korgens framkant en gång till, så att bollarna ligger I korgen

   Koordinaterna är leveransens (leverans/TILLAGG-11.md på grenen
   grafik/leverans), i skyddets originalpixlar (1536 × 1152): gåvobildens
   övre vänstra hörn och sida, samt punkten där saken hänger eller vilar.
   De är avlästa mot den numrerade platskartan — ändra dem inte på känn. */

const W = 1536
const H = 1152

/** hang = hänger i en krok (gungar kring fästet), lantern = hängande lykta
    (lyser upp träet), shelf = vilar på tyget, ball = ligger i korgen,
    perch = fjärilen på kvisten. */
export type ShelterKind = 'hang' | 'lantern' | 'shelf' | 'ball' | 'perch'
interface Place { x: number; y: number; side: number; px: number; py: number; kind: ShelterKind; glow?: 'warm' | 'cool' }

export const SHELTER_PLACES: Record<string, Place> = {
  'dalen-lykta': { x: 336, y: 360, side: 181, px: 426, py: 376, kind: 'lantern', glow: 'warm' },
  'samband-spoklykta': { x: 472, y: 359, side: 185, px: 565, py: 376, kind: 'lantern', glow: 'cool' },
  'former-stjarntalt': { x: 617, y: 363, side: 149, px: 691, py: 376, kind: 'lantern' },
  'monster-vindspel': { x: 761, y: 360, side: 177, px: 850, py: 376, kind: 'hang' },
  'skogen-baner': { x: 905, y: 352, side: 156, px: 981, py: 376, kind: 'hang' },
  'diagram-segel': { x: 1046, y: 362, side: 155, px: 1113, py: 376, kind: 'hang' },
  'brak-honung': { x: 424, y: 605, side: 120, px: 485, py: 718, kind: 'shelf' },
  'brak-snokudde': { x: 685, y: 584, side: 166, px: 768, py: 718, kind: 'shelf' },
  'diagram-snacka': { x: 985, y: 600, side: 127, px: 1049, py: 718, kind: 'shelf' },
  'dalen-sifferboll': { x: 451, y: 765, side: 162, px: 533, py: 914, kind: 'ball' },
  'skogen-drakboll': { x: 596, y: 753, side: 174, px: 684, py: 925, kind: 'ball' },
  'former-sandboll': { x: 759, y: 772, side: 164, px: 840, py: 925, kind: 'ball' },
  'samband-spokboll': { x: 912, y: 767, side: 160, px: 993, py: 914, kind: 'ball' },
  'monster-fjaril': { x: 1221, y: 44, side: 136, px: 1288, py: 149, kind: 'perch' },
}
/** Korgens kant: samma bild ritas en gång till ovanpå, klippt hit. */
const RIM = [[442, 858], [537, 875], [657, 881], [802, 881], [950, 876], [1081, 849], [1081, 967], [442, 967]]
const RIM_CLIP = `polygon(${RIM.map(([x, y]) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`).join(', ')})`
const pct = (v: number, of: number): string => `${(v / of * 100).toFixed(3)}%`

interface Props {
  gifts: readonly WorldGift[]
  winter: boolean
  /** Gåvan som just reagerar på ett tryck. */
  actingId?: string
  /** En svag vindpust i de hängande sakerna (bara när skyddet syns och
      rörelser inte är pausade). */
  breeze?: boolean
  /** Finns den = gåvorna går att trycka på (närbilden). */
  onGift?(gift: WorldGift): void
  /** Skyddets bild gick inte att läsa — CampView visar den enkla gåvovyn. */
  onBroken?(): void
}

export function GiftShelter({ gifts, winter, actingId, breeze, onGift, onBroken }: Props) {
  const art = campImage(winter ? 'gift-shelter-winter' : 'gift-shelter')
  const [ready, setReady] = useState(false)
  const placed = gifts.flatMap((gift) => (SHELTER_PLACES[gift.id] ? [{ gift, place: SHELTER_PLACES[gift.id] }] : []))
  return (
    <span className={`gift-shelter${breeze ? ' gift-shelter--breeze' : ''}`}>
      <i className="gift-shelter__ground" aria-hidden="true" />
      <img className="gift-shelter__art" src={art} alt="" draggable={false} onLoad={() => setReady(true)} onError={onBroken} />
      {/* Lyktornas sken på träet bakom — bara när lyktan hänger framme. */}
      {ready && placed.filter(({ place }) => place.glow).map(({ gift, place }) => (
        <i
          key={`glow-${gift.id}`}
          className={`gift-shelter__glow gift-shelter__glow--${place.glow}${actingId === gift.id ? ' gift-shelter__glow--flare' : ''}`}
          style={{ left: pct(place.x + place.side / 2, W), top: pct(place.y + place.side * 0.55, H) }}
          aria-hidden="true"
        />
      ))}
      {ready && placed.map(({ gift, place }, i) => {
        const style = {
          left: pct(place.x, W), top: pct(place.y, H), width: pct(place.side, W),
          // Fästpunkten i gåvans egen ruta: där gungar den upphängda saken.
          '--ax': pct(place.px - place.x, place.side), '--ay': pct(place.py - place.y, place.side),
          '--i': i,
        } as CSSProperties
        const cls = `gift-shelter__gift gift-shelter__gift--${place.kind}${actingId === gift.id ? ' gift-shelter__gift--act' : ''}`
        const inner = (
          <>
            {/* Skuggan ligger kvar på tyget när saken lyfter. */}
            {place.kind === 'shelf' && <i className="gift-shelter__contact" style={{ top: pct(place.py - place.y, place.side) }} aria-hidden="true" />}
            <img src={giftImage(gift)} alt="" draggable={false} />
            {/* Fjärilens vingslag (Tillägg 12): fyra rutor som bara spelas
                under flygturen — i vila visas originalbilden. */}
            {place.kind === 'perch' && <i className="gift-shelter__wings" style={{ backgroundImage: `url(${campImage('gifts/gift-monster-fjaril-wings')})` }} aria-hidden="true" />}
          </>
        )
        return onGift
          ? <button key={gift.id} className={cls} style={style} aria-label={gift.name} onClick={() => onGift(gift)}>{inner}</button>
          : <span key={gift.id} className={cls} style={style}>{inner}</span>
      })}
      <img className="gift-shelter__art gift-shelter__rim" style={{ clipPath: RIM_CLIP }} src={art} alt="" aria-hidden="true" draggable={false} />
    </span>
  )
}

import type { ChildProfile } from './types'
import { ownedBossRelics } from './world-gifts'

/* ============================================================
   Riket förändras (dec 2026, Tillägg 13): när barnet kommit vidare
   målas något nytt på rikeskartan, i stället för ett litet runt märke.
   Prov i Urtalens dal; de andra världarna har märkena kvar tills deras
   bilder finns.

   Ingen egen belöning: vad som syns styrs helt av worldGifts och
   conqueredWorlds, som redan finns. seenMapChanges minns bara vad Pi
   redan har pekat ut.
   ============================================================ */

export interface MapChange {
  id: string
  worldId: string
  /** public/art/<art>.webp */
  art: string
  /** Rutan i kartmålningens pixlar (2048×1118). */
  box: { x: number; y: number; w: number; h: number }
  /** Världsgåvan eller bossreliken som ger förändringen. */
  giftId: string
  alt: string
  /** Pis rad första gången. Läses också upp. */
  piLine: string
}

export const MAP_SIZE = { w: 2048, h: 1118 }

export const MAP_CHANGES: readonly MapChange[] = [
  {
    // Mindre än beställningens ruta: i full storlek hängde blommorna ut
    // över älven. Här står de på strandkanten och siffran 3 går att läsa.
    id: 'dalen-blommor', worldId: 'talens-dal', art: 'riket-talens-dal-blommor',
    box: { x: 397, y: 459, w: 150, h: 112.5 }, giftId: 'dalen-blomfro',
    alt: 'Talsprångens blommor har slagit ut vid älven',
    piLine: 'Titta! Fröet du hittade har slagit ut i Urtalens dal.',
  },
  {
    // Över Tiofloden, där stigen mot skogen korsar den. Beställningens ruta
    // låg längs en och samma strand, så bron ledde ingenstans (förälderns
    // synpunkt dec 2026).
    id: 'dalen-bro', worldId: 'talens-dal', art: 'riket-talens-dal-bro',
    box: { x: 462, y: 535, w: 108, h: 101.25 }, giftId: 'dalen-sigill',
    alt: 'Tioflodens bro är öppen',
    piLine: 'Titta! Växlartrollet vaktar inte längre. Nu är Tioflodens bro öppen.',
  },
]

type MapChild = Pick<ChildProfile, 'worldGifts' | 'conqueredWorlds' | 'seenMapChanges'>

export function earnedMapChanges(child: MapChild): MapChange[] {
  const owned = new Set([...(child.worldGifts ?? []), ...ownedBossRelics(child).map((r) => r.id)])
  return MAP_CHANGES.filter((c) => owned.has(c.giftId))
}

/** Det som Pi ännu inte har pekat ut för barnet. */
export function newMapChanges(child: MapChild): MapChange[] {
  const seen = new Set(child.seenMapChanges ?? [])
  return earnedMapChanges(child).filter((c) => !seen.has(c.id))
}

/** Gåvor som visas som en målad förändring får inget runt märke. */
export const isPaintedOnMap = (giftId: string): boolean => MAP_CHANGES.some((c) => c.giftId === giftId)

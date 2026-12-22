import type { ChildProfile } from './types'
import { ownedBossRelics } from './world-gifts'

/* ============================================================
   Riket förändras (dec 2026, Tillägg 13): när barnet kommit vidare
   målas något nytt på rikeskartan, i stället för ett litet runt märke.
   Först Urtalens dal, sedan alla världar (Tillägg 15). Bossarna kommer
   tillbaka som vänner.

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
  {
    id: 'skogen-eldflugor', worldId: 'multiplikationsskogen', art: 'riket-skogen-eldflugor',
    box: { x: 764, y: 444, w: 140, h: 140 }, giftId: 'skogen-eldflugebo',
    alt: 'Fyra grupper med tre eldflugor lyser i skogen',
    piLine: 'Titta! Eldflugorna har kommit till skogen, tre och tre.',
  },
  {
    id: 'skogen-drake', worldId: 'multiplikationsskogen', art: 'riket-skogen-drake',
    box: { x: 852, y: 24, w: 176, h: 132 }, giftId: 'skogen-relik',
    alt: 'Tabelldraken flyger fritt över bergen',
    piLine: 'Titta! Tabelldraken vaktar inte sin skatt längre. Nu flyger den fritt.',
  },
  {
    // Lite bredare än beställningens ruta, så att båda fästena står på klippan.
    id: 'brak-bro', worldId: 'brakberget', art: 'riket-brak-bro',
    box: { x: 549, y: 351, w: 180, h: 77.8 }, giftId: 'brak-bron',
    alt: 'Delningsbron går över fallet',
    piLine: 'Titta! Delningsbron har åtta lika stora delar och når hela vägen över.',
  },
  {
    id: 'brak-bjorn', worldId: 'brakberget', art: 'riket-brak-bjorn',
    box: { x: 784, y: 262, w: 130, h: 117 }, giftId: 'brak-relik',
    alt: 'Bråkbjörnen bjuder på tårta',
    piLine: 'Titta! Bråkbjörnen har delat tårtan i fyra lika delar. En är till dig!',
  },
  {
    // Spegelvänd och flyttad: i beställningens ruta svävade plattorna över
    // trädtopparna. Här följer de stigens krök.
    id: 'monster-runplattor', worldId: 'monsterskogen', art: 'riket-monster-runplattor',
    box: { x: 1276, y: 728, w: 130, h: 65 }, giftId: 'monster-runplattor',
    alt: 'Sex runplattor följer stigen i gläntan',
    piLine: 'Titta! Runplattorna ligger längs stigen. Ser du mönstret?',
  },
  {
    id: 'monster-orm', worldId: 'monsterskogen', art: 'riket-monster-orm',
    box: { x: 1145, y: 549, w: 120, h: 108 }, giftId: 'monster-relik',
    alt: 'Mönsterormen vilar i gläntan',
    piLine: 'Titta! Mönsterormen har lagt sig till ro i gläntan. Den ler mot dig.',
  },
  {
    id: 'former-kristallstig', worldId: 'formernas-berg', art: 'riket-former-kristallstig',
    box: { x: 1720, y: 554, w: 124, h: 62 }, giftId: 'former-kristallstig',
    alt: 'Kristallstigen ligger i sanden',
    piLine: 'Titta! Triangel, kvadrat, sexhörning. Kristallerna har blivit en stig.',
  },
  {
    id: 'former-jatte', worldId: 'formernas-berg', art: 'riket-former-jatte',
    box: { x: 1862, y: 508, w: 130, h: 130 }, giftId: 'former-relik',
    alt: 'Stenjätten Kant sitter och vinkar',
    piLine: 'Titta! Stenjätten Kant har satt sig att vila. Den vinkar till dig.',
  },
  {
    id: 'diagram-fyr', worldId: 'diagramoarna', art: 'riket-diagram-fyr',
    box: { x: 1650, y: 180, w: 100, h: 150 }, giftId: 'diagram-fyr',
    alt: 'Stapelfyren lyser på sitt skär',
    piLine: 'Titta! Stapelfyren lyser över havet, fem våningar hög.',
  },
  {
    id: 'diagram-blackfisk', worldId: 'diagramoarna', art: 'riket-diagram-blackfisk',
    box: { x: 1258, y: 130, w: 120, h: 96 }, giftId: 'diagram-relik',
    alt: 'Bläckfisken Plottrig vinkar i viken',
    piLine: 'Titta! Plottrig har tagit sig ett dopp i viken. Vinka tillbaka!',
  },
  {
    id: 'samband-kristall', worldId: 'sambandsgrottan', art: 'riket-samband-kristall',
    box: { x: 1792, y: 826, w: 116, h: 116 }, giftId: 'samband-kristallfro',
    alt: 'Tre guldkristaller växer i grottan',
    piLine: 'Titta! Kristallfröet har växt. Varje kristall är dubbelt så hög som den förra.',
  },
  {
    // Flyttat från beställningens ruta, där det skymde den högsta kristallen.
    id: 'samband-spoke', worldId: 'sambandsgrottan', art: 'riket-samband-spoke',
    box: { x: 1894, y: 720, w: 110, h: 132 }, giftId: 'samband-relik',
    alt: 'Procentspöket svävar och vinkar',
    piLine: 'Titta! Procentspöket gömmer sig inte längre. Nu vågar det vinka.',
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

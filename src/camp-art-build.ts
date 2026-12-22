/// <reference types="node" />
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { WORLD_GIFTS } from './domain/world-gifts'

/* ============================================================
   Lägrets bilder laddas vid behov (dec 2026).

   PWA:n precachade allt i public/ — 19 MB vid installation, varav 13 MB
   var Kvällslägret, dit barnet kommer först efter dagens träning. Nu
   lämnas lägrets bilder utanför installationen och hämtas första gången
   lägret öppnas på en enhet (ui/components/camp/CampArtGate.tsx).
   Föräldern har godkänt följden: lägret behöver internet första gången.

   Den här filen är byggtidskod (node) och delas av vite.config.ts och
   bildbudgettestet, så att de aldrig får olika uppfattning om vilka
   bilder som hör till vilken hög.
   ============================================================ */

/** Lägerbilder som ändå följer med installationen: de visas UTANFÖR lägret
    (tältet på kartans lägerknapp, gåvan när världskistan öppnas), där ingen
    väntan får finnas. */
export const CAMP_ART_PRECACHED = [
  'items/pet-tent.webp',
  ...WORLD_GIFTS.filter((g) => g.kind === 'camp' || g.kind === 'pet').map((g) => `gifts/gift-${g.id}.webp`),
]

/** Mönster för workbox globIgnores: allt under art/camp utom undantagen. */
export const CAMP_ART_GLOB_IGNORES = [
  '**/art/camp/*.*',
  '**/art/camp/anim/**',
  '**/art/camp/icons/**',
  '**/art/camp/season/**',
  // Mantlarna visas bara i lägret. Av gåvorna är det bara fjärilens vingar
  // (rörelsen) som väntar; resten visas när världskistan öppnas.
  '**/art/camp/mantles/**',
  '**/art/camp/gifts/*-wings.*',
  '**/art/camp/items/!(pet-tent).*',
]

function walk(dir: string, prefix = ''): string[] {
  return readdirSync(dir).sort().flatMap((name) => {
    const rel = prefix ? `${prefix}/${name}` : name
    return statSync(join(dir, name)).isDirectory() ? walk(join(dir, name), rel) : [rel]
  })
}

export interface CampArtManifest {
  /** Cachens namn. Innehåller en kontrollsumma av bilderna: byts en bild
      får cachen nytt namn och lägret hämtas om — annars låg en gammal
      bild kvar för alltid (CacheFirst frågar aldrig servern igen). */
  cache: string
  /** Sökvägar under art/camp/ som hämtas vid första besöket. */
  files: string[]
  bytes: number
}

export function campArtManifest(publicDir: string): CampArtManifest {
  const dir = join(publicDir, 'art', 'camp')
  const files = walk(dir).filter((f) => !CAMP_ART_PRECACHED.includes(f))
  const hash = createHash('sha1')
  let bytes = 0
  for (const f of files) {
    const data = readFileSync(join(dir, f))
    bytes += data.length
    hash.update(f).update(data)
  }
  return { cache: `lager-bilder-${hash.digest('hex').slice(0, 10)}`, files, bytes }
}

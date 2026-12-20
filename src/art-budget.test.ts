/// <reference types="node" />
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CAMP_ART_GLOB_IGNORES, CAMP_ART_PRECACHED, campArtManifest } from './camp-art-build'
import { SNOWMAN_BODY, SNOWMAN_PARTS } from './domain/seasons'
import { WORLD_GIFTS } from './domain/world-gifts'
import { SHELTER_PLACES } from './ui/components/camp/GiftShelter'

/* Vaktregel för bildbudgeten.

   Bilderna ligger i två högar (dec 2026, se src/camp-art-build.ts):

   1. INSTALLATIONEN — allt i public/art utom Kvällslägret. Precachas, så
      varje iPad laddar ned det vid första start och vid varje ny version,
      ofta över mobilnät.
   2. LÄGRET — public/art/camp, hämtas första gången lägret öppnas.

   Båda räknas mot Safaris lagringskvot (som iOS kan rensa när den fylls).
   Preview-grenen med lägret och bossanimationerna växte en gång tyst från
   3 till 31 MB; taken gör att nästa tunga leverans syns här i stället för
   som en trasig installation på en platta.

   Historik: ett gemensamt tak på 12 MB, höjt till 20 (okt 2026) inför
   vännernas tillväxtbilder. När lägret lyftes ur installationen delades
   taket: installationen var då 6 MB och lägret 13. Höj inget av dem utan
   att först banta (webp, färre bildrutor).
   Dec 2026: lägrets tak höjt från 16 till 24 MB på förälderns begäran, inför
   nya leksaker, mantlar, drakens godis och kvällsväder (Tillägg 9). */

const INSTALL_LIMIT_MB = 10
const CAMP_LIMIT_MB = 24

function folderBytes(dir: string): number {
  return readdirSync(dir).reduce((sum, name) => {
    const path = join(dir, name)
    const stat = statSync(path)
    return sum + (stat.isDirectory() ? folderBytes(path) : stat.size)
  }, 0)
}

const MB = 1024 * 1024
const publicDir = fileURLToPath(new URL('../public', import.meta.url))

describe('bildbudget', () => {
  const camp = campArtManifest(publicDir)

  it(`installationens bilder (public/art utom lägret) ryms under ${INSTALL_LIMIT_MB} MB`, () => {
    const install = folderBytes(join(publicDir, 'art')) - camp.bytes
    expect(install / MB).toBeLessThan(INSTALL_LIMIT_MB)
  })

  it(`lägrets bilder (hämtas vid första besöket) ryms under ${CAMP_LIMIT_MB} MB`, () => {
    expect(camp.bytes / MB).toBeLessThan(CAMP_LIMIT_MB)
  })

  it('lägerbilder som visas på kartan följer med installationen och finns på disk', () => {
    for (const f of CAMP_ART_PRECACHED) {
      expect(camp.files).not.toContain(f)
      expect(statSync(join(publicDir, 'art', 'camp', f)).isFile()).toBe(true)
    }
    // Cachenamnet bär en kontrollsumma, så en utbytt bild ger ny hämtning.
    expect(camp.cache).toMatch(/^lager-bilder-[0-9a-f]{10}$/)
    expect(camp.files.length).toBeGreaterThan(100)
  })

  it('varje undermapp i lägret hålls utanför installationen', () => {
    // Mantlar och gåvor saknades i listan och följde med installationen
    // utan att budgeten såg det (dec 2026).
    const campDir = join(publicDir, 'art', 'camp')
    for (const name of readdirSync(campDir)) {
      if (!statSync(join(campDir, name)).isDirectory()) continue
      expect(CAMP_ART_GLOB_IGNORES.some((g) => g.includes(`/art/camp/${name}/`)), name).toBe(true)
    }
  })

  it('varje gåva som visas i lägret har en plats i vindskyddet, och skyddets bilder finns', () => {
    for (const gift of WORLD_GIFTS.filter((g) => g.kind === 'camp' || g.kind === 'pet')) expect(SHELTER_PLACES[gift.id], gift.id).toBeDefined()
    expect(Object.keys(SHELTER_PLACES)).toHaveLength(14)
    expect(camp.files).toContain('gift-shelter.webp')
    expect(camp.files).toContain('gift-shelter-winter.webp')
  })

  it('vinterns och julens bilder finns på disk', () => {
    const season = ['season-winter', 'season-christmas', 'fall-snow', 'holiday-santa-sleigh', 'holiday-sled', 'holiday-christmas-tree',
      'holiday-gifts-1', 'holiday-gifts-2', 'holiday-gifts-3', 'holiday-advent-1', 'holiday-advent-2', 'holiday-advent-3', 'holiday-advent-4',
      'holiday-lucia', 'holiday-gingerbread', 'holiday-reindeer', 'holiday-new-year',
      ...SNOWMAN_BODY, ...Object.values(SNOWMAN_PARTS).flatMap((p) => [...p.options])]
    for (const name of season) expect(camp.files, name).toContain(`season/${name}.webp`)
  })
})

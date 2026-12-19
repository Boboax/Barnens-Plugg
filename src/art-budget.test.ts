/// <reference types="node" />
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CAMP_ART_PRECACHED, campArtManifest } from './camp-art-build'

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
})

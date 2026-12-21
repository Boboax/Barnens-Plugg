import type { ChildProfile } from '../../../domain/types'
import { outfitById } from '../../../domain/camp'
import { knownHero } from '../../../domain/heroes'

/* Hjälten i lägret med vald mantel. Mantlarna är målade, en bild per hjälte
   och mantel (GRAFIKBESTALLNING, Tillägg 9 C) — tidigare ritades de som ett
   färgat kodlager bakom hjälten, vilket stack ut mot den målade stilen.
   Utan mantel (Resenärens dräkt) visas hjältens vanliga bild. */

export function CampHero({ child, outfitId }: { child: ChildProfile; outfitId?: string }) {
  const outfit = outfitById(outfitId ?? child.petProgress.outfit)
  const hero = knownHero(child.hero)
  const base = import.meta.env.BASE_URL
  const src = outfit.art ? `${base}art/camp/mantles/mantle-${hero}-${outfit.art}.webp` : `${base}art/hero/${hero}.webp`
  return (
    <div className="camp-hero" role="img" aria-label={`${child.name} i ${outfit.name.toLowerCase()}`}>
      <img src={src} alt="" />
    </div>
  )
}

import type { ChildProfile } from '../../../domain/types'
import { outfitById } from '../../../domain/camp'
import { knownHero } from '../../../domain/heroes'

/* Hjälten i lägret med vald mantel. Mantlarna är målade, en bild per hjälte
   och mantel (GRAFIKBESTALLNING, Tillägg 9 C) — tidigare ritades de som ett
   färgat kodlager bakom hjälten, vilket stack ut mot den målade stilen.
   Utan mantel (Resenärens dräkt) visas hjältens vanliga bild. */

/** Hjälten i manteln — används både i lägret och som val i garderoben. */
export function mantleImage(hero: ChildProfile['hero'], outfit: { art?: string }): string {
  const kind = knownHero(hero)
  const base = import.meta.env.BASE_URL
  return outfit.art ? `${base}art/camp/mantles/mantle-${kind}-${outfit.art}.webp` : `${base}art/hero/${kind}.webp`
}

export function CampHero({ child, outfitId }: { child: ChildProfile; outfitId?: string }) {
  const outfit = outfitById(outfitId ?? child.petProgress.outfit)
  return (
    <div className="camp-hero" role="img" aria-label={`${child.name} i ${outfit.name.toLowerCase()}`}>
      <img src={mantleImage(child.hero, outfit)} alt="" />
    </div>
  )
}

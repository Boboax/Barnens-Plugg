import type { HeroKind } from './types'

/* ============================================================
   Hjältefigurerna — EN lista, så att en ny hjälte läggs in här och inte
   på fem ställen i UI:t (samlat dec 2026, inför Tillägg 14: flickor som
   hjältar).

   En ny hjälte: lägg till nyckeln i HeroKind (domain/types.ts) och en rad
   här, FÖRST när alla bilder finns — porträtt, helfigur, fyra stridsposer
   och sex mantlar. art-consistency.test.ts faller om någon saknas; en
   halvfärdig hjälte skulle annars visas som en trasig bild mitt i striden.
   ============================================================ */

export interface Hero {
  /** Namn i väljaren: "Riddare". */
  label: string
  /** Bestämd form, för bildbeskrivningar: "Riddaren". */
  named: string
  /** Anfallsbilden, public/art/battle/proj-<projectile>.webp. */
  projectile: 'pil' | 'svardsvag' | 'trollkula'
}

export const HEROES: Readonly<Record<HeroKind, Hero>> = {
  // Ordningen är väljarens: flickor och pojkar om vartannat, ingen grupp sist.
  bagskytt: { label: 'Bågskytt', named: 'Bågskytten', projectile: 'pil' },
  skoldmo: { label: 'Sköldmö', named: 'Sköldmön', projectile: 'svardsvag' },
  trollkarl: { label: 'Trollkarl', named: 'Trollkarlen', projectile: 'trollkula' },
  spejare: { label: 'Spejare', named: 'Spejaren', projectile: 'pil' },
  riddare: { label: 'Riddare', named: 'Riddaren', projectile: 'svardsvag' },
  magiker: { label: 'Magiker', named: 'Magikern', projectile: 'trollkula' },
}

export const HERO_KINDS = Object.keys(HEROES) as HeroKind[]

export const HERO_POSES = ['idle', 'attack', 'block', 'victory'] as const

/** Familjesynken kan ge en platta som inte uppdaterats en hjälte den inte
    känner till. Då visas en känd hjälte i stället för en trasig bild eller
    en krasch i striden; barnets val ligger kvar orört i profilen. */
export function knownHero(hero: string | undefined): HeroKind {
  return hero !== undefined && Object.hasOwn(HEROES, hero) ? (hero as HeroKind) : 'bagskytt'
}

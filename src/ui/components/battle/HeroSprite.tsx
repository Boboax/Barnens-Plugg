import { useEffect, useState } from 'react'
import { HERO_POSES, HEROES, knownHero } from '../../../domain/heroes'
import type { HeroKind } from '../../../domain/types'

/* Hjälten i världsbosstriden, till vänster och vänd mot bossen.
   Poser: vila, anfall (rätt svar), försvar (bossen anfaller), seger. Varje
   hjälte i domain/heroes.ts har alla fyra målade (testet vaktar). */

export type HeroAction = 'idle' | 'attack' | 'block' | 'victory'

/** Försvaret tas när bossens anfall närmar sig, inte direkt vid felsvaret. */
const BLOCK_DELAY_MS = 620

export function HeroSprite({ hero: chosen, action, actionKey, reducedMotion }: {
  hero?: HeroKind
  action: HeroAction
  actionKey: number
  reducedMotion: boolean
}) {
  const hero = knownHero(chosen)
  const [pose, setPose] = useState<HeroAction>(action)
  const base = `${import.meta.env.BASE_URL}art/hero/`

  useEffect(() => {
    for (const p of HERO_POSES) new Image().src = `${base}poses/${hero}-${p}.webp`
  }, [base, hero])

  useEffect(() => {
    if (action !== 'block' || reducedMotion) { setPose(action); return }
    setPose('idle')
    const t = window.setTimeout(() => setPose('block'), BLOCK_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [action, actionKey, reducedMotion])

  const { named } = HEROES[hero]
  const label = pose === 'attack' ? `${named} anfaller`
    : pose === 'block' ? `${named} försvarar sig`
    : pose === 'victory' ? `${named} firar segern` : named
  return (
    <img
      key={`${pose}-${actionKey}`}
      className={`battle-hero battle-hero--${pose}`}
      src={`${base}poses/${hero}-${pose}.webp`}
      alt={label}
    />
  )
}

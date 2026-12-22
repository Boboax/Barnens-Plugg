import { useEffect, useState } from 'react'
import type { ChildProfile } from '../../domain/types'
import { knownHero } from '../../domain/heroes'
import { displayStage } from '../../engine/pet-home'
import { petStageImage } from './camp/campArt'
import { HeroImg } from './Icon'
import { Pi } from './Pi'

/* Vägen genom världen (dec 2026): passet kändes som ett arbetsblad — hjälten
   och vännen fanns överallt utom där barnet är mest. Nu går de genom världen
   som tränas, ett steg per avslutad uppgift.

   Steget kommer när uppgiften är KLAR, rätt eller fel: vägen visar arbetet,
   aldrig poängen (princip 3 och 4). Efter ett rätt svar, också på andra
   försöket, gör sällskapet ett glädjeskutt. */

/** Var marken ligger i världsbilden (andel uppifrån) — där går sällskapet. */
const GROUND: Record<string, number> = {
  'talens-dal': 0.5, 'multiplikationsskogen': 0.72, 'brakberget': 0.57, 'monsterskogen': 0.56,
  'formernas-berg': 0.4, 'diagramoarna': 0.95, 'sambandsgrottan': 0.88,
}

/** Hjälten och senaste vännen, på väg från vänster till höger. */
function Party({ child, progress, cheer }: { child: ChildProfile; progress: number; cheer: number }) {
  const [hop, setHop] = useState(false)
  // Stridens målade segerpose vid varje rätt svar: förr gled hjälten fram i
  // samma stela pose hela passet (granskning dec 2026).
  const cheerPose = child.hero && `${import.meta.env.BASE_URL}art/hero/poses/${knownHero(child.hero)}-victory.webp`
  useEffect(() => { if (cheerPose) new Image().src = cheerPose }, [cheerPose])
  useEffect(() => {
    if (cheer === 0) return
    setHop(true)
    const id = window.setTimeout(() => setHop(false), 1300)
    return () => window.clearTimeout(id)
  }, [cheer])
  const pet = child.petProgress.pets.at(-1)
  const at = `${8 + progress * 84}%`
  return (
    <span className={`journey__party${hop ? ' journey__party--hop' : ''}`} style={{ left: at }}>
      {pet && (
        <img className="journey__pet" alt="" src={petStageImage(pet.species, displayStage(child, pet))}
          onError={(e) => { e.currentTarget.style.display = 'none' }} />
      )}
      {hop && cheerPose ? <img className="journey__hero journey__hero--cheer" src={cheerPose} alt="" />
        : child.hero ? <HeroImg kind={child.hero} variant="figur" className="journey__hero" /> : <Pi mood="glad" size={56} />}
    </span>
  )
}

/** Samma vandring utan ram, längs marken i passets egen världsbild: förr
    syntes världen två gånger, som bakgrund och som en smal remsa (dec 2026).
    Ligger bakom uppgiften och tar aldrig tryck. */
export function JourneyWalk({ child, progress, cheer }: { child: ChildProfile; progress: number; cheer: number }) {
  return (
    <div className="journey-walk" role="img" aria-label={`${Math.round(progress * 100)} procent av vägen`}>
      <Party child={child} progress={progress} cheer={cheer} />
    </div>
  )
}

export function JourneyStrip({ child, worldId, progress, cheer }: {
  child: ChildProfile
  worldId: string
  /** 0–1: avslutade uppgifter av passets alla. */
  progress: number
  /** Ändras vid varje rätt svar → skutt. */
  cheer: number
}) {
  return (
    <div className="journey" role="img" aria-label={`${Math.round(progress * 100)} procent av vägen`}>
      <img
        className="journey__world" alt=""
        src={`${import.meta.env.BASE_URL}art/world/${worldId}.webp`}
        style={{ transform: `translateY(${(1 - (GROUND[worldId] ?? 0.6)) * 100}%)` }}
      />
      <Party child={child} progress={progress} cheer={cheer} />
    </div>
  )
}

/** Passets slut: sällskapet når fram, och det barnet själv åstadkom räknas
    upp. Mynten är dagens första pass (vana, aldrig antal rätt). */
export function JourneyEnd({ child, worldId, selfFixed, coins }: {
  child: ChildProfile; worldId: string; selfFixed: number; coins: number
}) {
  const [there, setThere] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setThere(true), 250)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <div className="journey-end">
      <JourneyStrip child={child} worldId={worldId} progress={there ? 1 : 0.55} cheer={there ? 1 : 0} />
      {(selfFixed > 0 || coins > 0) && (
        <div className="journey-end__facts">
          {selfFixed > 0 && <span className="pop">{selfFixed === 1 ? 'Ett fel rättade du själv!' : `${selfFixed} fel rättade du själv!`}</span>}
          {coins > 0 && <span className="pop" style={{ animationDelay: '.5s' }}>+{coins} mynt till lägret</span>}
        </div>
      )}
    </div>
  )
}

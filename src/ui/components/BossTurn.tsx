import { says } from '../../domain/spoken-lines'
import { worldById } from '../../domain/worlds'
import { BOSS_TURN, bossTurnLines } from '../../engine/boss-turn'

/* Bossens tur mitt i passet (engine/boss-turn.ts): han står ovanför frågan
   med sitt felaktiga svar tills barnet har rättat det. Bilden är bossens
   egen; besegrad-bilden (den snopna minen) kommer när barnet har rättat. */

export interface BossTurnInfo {
  worldId: string
  said: string
  /** Vilken i ordningen: väljer replik, så att skämtet varierar. */
  turn: number
}

export const bossTurnSpeech = ({ worldId, said, turn }: BossTurnInfo): string => {
  const { boss } = worldById(worldId)
  return `${says(boss.name)} ${bossTurnLines(boss.id, turn).intro} ${said}. ${BOSS_TURN.ask}`
}

export function BossTurn({ turn, outcome }: { turn: BossTurnInfo; outcome?: 'right' | 'shown' }) {
  const { boss } = worldById(turn.worldId)
  const lines = bossTurnLines(boss.id, turn.turn)
  return (
    <div className="boss-turn" role="note">
      <img className="boss-turn__boss" alt={boss.name}
        src={`${import.meta.env.BASE_URL}art/boss/${boss.id}${outcome === 'right' ? '-besegrad' : ''}.webp`} />
      <p className="boss-turn__talk">
        {outcome
          ? <b>”{outcome === 'right' ? lines.right : BOSS_TURN.shown}”</b>
          : <><b>”{lines.intro} {turn.said}.”</b> <span>{BOSS_TURN.ask}</span></>}
      </p>
    </div>
  )
}

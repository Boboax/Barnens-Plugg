import { useEffect, useState } from 'react'
import { blunderFor } from '../../domain/boss-blunders'
import { momentById } from '../../domain/curriculum'
import { says } from '../../domain/spoken-lines'
import { worldById } from '../../domain/worlds'
import { speak, stopSpeaking, ttsAvailable } from '../../tts'
import { Icon } from './Icon'

/* Passets sista skämt: världens boss har räknat fel på dagens moment
   (domain/boss-blunders.ts). Barnet klurar, tittar på svaret när det vill och
   har något att fråga om vid middagen. Inget bokförs och inget belönas. */

/** Dagens nummer: samma fråga hela dagen, även i förälderns Översikt. */
export const blunderDay = (iso: string): number => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000)

export function BlunderCard({ momentId, day, youngest }: { momentId: string; day: string; youngest: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => stopSpeaking, [])
  const blunder = blunderFor(momentId, blunderDay(day))
  if (!blunder) return null
  const { boss } = worldById(momentById(momentId).worldId)
  const read = (): void => speak(open ? blunder.answer : `${says(boss.name)} ${blunder.said} ${blunder.ask}`)
  return (
    <section className="blunder" aria-label={`${boss.name} har räknat fel`}>
      <img className="blunder__boss" src={`${import.meta.env.BASE_URL}art/boss/${boss.id}.webp`} alt="" />
      <div className="blunder__talk">
        <p className="blunder__said">”{blunder.said}”</p>
        <p className="blunder__ask">{open ? blunder.answer : blunder.ask}</p>
        <div className="blunder__row">
          {ttsAvailable() && (
            <button className="chip" onClick={read} aria-label="Lyssna"><Icon name="ljud" size={18} />{youngest ? ' Lyssna' : ''}</button>
          )}
          {open
            ? <span className="blunder__home">Fråga någon hemma om de kan se felet!</span>
            : <button className="chip" onClick={() => { setOpen(true); if (youngest) speak(blunder.answer) }}>Visa svaret</button>}
        </div>
      </div>
    </section>
  )
}

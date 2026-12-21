import { useEffect, useState } from 'react'
import { HERO_KINDS, HEROES } from '../../domain/heroes'
import type { HeroKind } from '../../domain/types'
import { sfx } from '../../sound'
import { speak, stopSpeaking, ttsAvailable } from '../../tts'
import { HeroImg, Icon } from './Icon'

/* Barnets allra första steg (dec 2026): välj hjälte. Valet låg tidigare bara
   i föräldraläget, så nya barn i nya familjer fick en bokstav i stället för
   en figur. Barnet väljer själv, före "Vi lär känna varandra" — då är det
   hjälten som går in i äventyret. Föräldern kan byta när som helst under
   Barn & tid. Inget låses upp och inget kostar: alla figurer är lika fria. */

export function HeroPicker({ name, onPick, onSkip }: { name: string; onPick(hero: HeroKind): void; onSkip(): void }) {
  const [chosen, setChosen] = useState<HeroKind>()
  // Uppläsningen får inte fortsätta in i nästa vy.
  useEffect(() => stopSpeaking, [])
  return (
    <div className="screen-fade" style={{
      height: '100%', overflowY: 'auto', WebkitOverflowScrolling: 'touch', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'safe center', gap: 12,
      padding: 'calc(18px + env(safe-area-inset-top)) 14px calc(18px + env(safe-area-inset-bottom))',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <h2 style={{ fontSize: 26, fontWeight: 900, margin: 0, textAlign: 'center' }}>Hej {name}! Vem vill du vara?</h2>
        {ttsAvailable() && (
          <button
            className="chip" aria-label="Lyssna" style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}
            // Namnet läses inte upp: med molnröst skulle det annars skickas iväg.
            onClick={() => speak(`Hej! Vem vill du vara? Välj en hjälte: ${HERO_KINDS.map((k) => HEROES[k].label).join(', ')}. Tryck sedan på knappen längst ner.`)}
          ><Icon name="ljud" size={20} /></button>
        )}
      </div>
      <div role="radiogroup" aria-label="Välj hjälte" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'clamp(6px, 2vw, 18px)', maxWidth: 760 }}>
        {HERO_KINDS.map((k) => {
          const on = chosen === k
          return (
            <button
              key={k} role="radio" aria-checked={on} className="card"
              onClick={() => { sfx.klick(); setChosen(k) }}
              style={{
                width: 'clamp(104px, 27vw, 200px)', padding: '12px 6px 10px', fontFamily: 'inherit', color: '#35302E',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                outline: on ? '4px solid #C9A24A' : 'none', outlineOffset: -2,
              }}
            >
              <HeroImg kind={k} variant="figur" style={{ height: 'clamp(150px, 34vh, 270px)', width: 'auto', maxWidth: '100%' }} />
              <span style={{ fontWeight: 900, fontSize: 16 }}>{on ? '✓ ' : ''}{HEROES[k].label}</span>
            </button>
          )
        })}
      </div>
      <button className="btn btn-primary" disabled={!chosen} onClick={() => { if (chosen) onPick(chosen) }}>Det här är jag! ▶</button>
      <button className="chip" onClick={onSkip}>Hoppa över</button>
    </div>
  )
}

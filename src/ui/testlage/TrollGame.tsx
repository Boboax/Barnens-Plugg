import { useMemo, useState } from 'react'
import type { ChildProfile } from '../../domain/types'
import { worldById } from '../../domain/worlds'
import { claimIsTrue, columnHint, trollConfession, trollRound, wrongColumns, type TrollClaim } from '../../engine/trollfel'
import { sfx } from '../../sound'
import { speak, ttsAvailable } from '../../tts'
import { BossSprite, type BossAction } from '../components/battle/BossSprite'
import { HeroSprite } from '../components/battle/HeroSprite'
import { Icon } from '../components/Icon'
import { Keypad } from '../components/Keypad'
import { Pi } from '../components/Pi'
import { TaskVisualView } from '../components/TaskVisualView'
import { EndCard } from '../screens/SessionScreen'
import { usePrefersReducedMotion } from '../screens/BattleScreen'
import './troll.css'

/* PROV i testläget: "Trollet räknade fel". Barnet är den som kan, trollet
   den som slarvar. Ingen klocka, inga poäng, inget bokförs. Blir det en del
   av appen ska svaren gå via store.recordAnswer och skärmen in i
   TIMED_SCREENS (se CLAUDE.md). */

type Step = 'avgor' | 'hitta' | 'ratta' | 'klart'

const OPENERS = [
  'Ha! Jag har räknat ut det helt själv. Titta och häpna!',
  'Den här gången är jag HELT säker. Nästan.',
  'Räkna på du, jag är redan klar!',
  'Min farfar var sten och han räknade bra. Jag med!',
  'Sista! Nu ska du få se på räkning!',
]

const claimText = (c: TrollClaim): string =>
  c.kind === 'antal' ? `Här ligger ${c.claimed} bullar!`
    : c.kind === 'rakning' ? `${c.a} ${c.op} ${c.b} = ${c.claimed}`
      : ''

export default function TrollGame({ child, onClose }: { child: ChildProfile; onClose(): void }) {
  const reduced = usePrefersReducedMotion()
  const boss = worldById('talens-dal').boss
  const [seed, setSeed] = useState(() => Date.now())
  const claims = useMemo(() => trollRound(child.schoolYear, seed), [child.schoolYear, seed])
  const [n, setN] = useState(0)
  const [step, setStep] = useState<Step>('avgor')
  const [say, setSay] = useState(OPENERS[0])
  const [fixed, setFixed] = useState<Record<number, number>>({})
  const [open, setOpen] = useState<number>()
  const [typed, setTyped] = useState('')
  /** Pis ledtråd: trollet kan inte räkna, så hjälpen kommer aldrig från det. */
  const [tip, setTip] = useState('')
  const [act, setAct] = useState<{ boss: BossAction; key: number }>({ boss: 'idle', key: 0 })

  const react = (b: BossAction, line: string): void => { setAct((a) => ({ boss: b, key: a.key + 1 })); setSay(line); setTip('') }
  const start = (next: number): void => {
    setStep('avgor'); setFixed({}); setOpen(undefined); setTyped('')
    react('idle', OPENERS[next % OPENERS.length])
  }

  if (n >= claims.length) {
    return (
      <div className="troll" style={{ background: '#F4E9CF', padding: 0 }}>
        <EndCard
          title="Trollet ger sig!"
          text={'"Du är ju bättre på fel än jag är på rätt! Kom tillbaka, så ska jag räkna ÄNNU säkrare."'}
          buttonText="En gång till ▶" onDone={() => { setSeed(Date.now()); setN(0); start(0) }}
          exitText="Till kartan" onExit={onClose} celebrate
        />
      </div>
    )
  }

  const claim = claims[n]
  const finish = (line: string): void => { sfx.ratt(); setOpen(undefined); setStep('klart'); react('hit', line) }

  const judge = (saysTrue: boolean): void => {
    const truth = claimIsTrue(claim)
    if (saysTrue && truth) {
      sfx.ratt(); setStep('klart')
      return react('idle', 'Där ser du! Även en stenklump kan räkna rätt. Ibland.')
    }
    if (!saysTrue && !truth) {
      sfx.klick(); setStep(claim.kind === 'uppstallning' ? 'hitta' : 'ratta')
      return react('attack', claim.kind === 'uppstallning' ? 'Va? Fel? Visa mig då! Vilken siffra?' : 'Va? Fel? Vad ska det vara då?')
    }
    sfx.klick()
    react('attack', truth ? 'Haha! Räkna efter en gång till. Jag kan ha rätt …' : 'Hihi, tack! Men … vill du inte räkna efter en gång till?')
  }

  const tapDigit = (i: number): void => {
    if (claim.kind !== 'uppstallning' || step === 'klart' || step === 'avgor' || fixed[i] !== undefined) return
    if (!wrongColumns(claim).includes(i)) {
      sfx.klick()
      return react('idle', 'Den siffran är rätt! Till och med jag kan den.')
    }
    sfx.klick(); setOpen(i); setStep('ratta')
    setSay('Oj … den? Vad ska det stå då?'); setTip('')
  }
  const typeDigit = (d: number): void => {
    if (claim.kind !== 'uppstallning' || open === undefined) return
    if (d !== claim.layout.columns[open].result) { sfx.klick(); return setTip(columnHint(claim.layout, open)) }
    const next = { ...fixed, [open]: d }
    setFixed(next)
    if (wrongColumns(claim).every((i) => next[i] !== undefined)) return finish(trollConfession(claim))
    sfx.ratt(); setOpen(undefined); setStep('hitta')
    react('hit', 'Aj! Men då blev ju en siffra till fel. Hittar du den?')
  }
  const submitNumber = (): void => {
    if (claim.kind === 'uppstallning') return
    const right = claim.kind === 'antal' ? claim.count : claim.value
    if (Number(typed) === right) return finish(trollConfession(claim))
    sfx.klick(); setTyped('')
    setTip(claim.kind === 'antal' ? 'Peka på en i taget och räkna högt!' : claim.op === '+' ? `Börja på ${Math.max(claim.a, claim.b)} och räkna ${Math.min(claim.a, claim.b)} steg till.` : `Hur långt är det från ${claim.b} upp till ${claim.a}?`)
  }

  const ask = step === 'avgor' ? 'Stämmer det?'
    : step === 'hitta' ? 'Tryck på siffran som är fel!'
      : step === 'ratta' ? (claim.kind === 'antal' ? 'Hur många är det?' : claim.kind === 'rakning' ? 'Vad blir det?' : 'Vilken siffra ska stå där?')
        : claimIsTrue(claim) ? 'Rätt såg du!' : 'Du hittade felet!'

  return (
    <div className="troll" role="dialog" aria-label="Trollet räknade fel" style={{
      background: `linear-gradient(rgba(15,12,22,.45), rgba(15,12,22,.3)), url(${import.meta.env.BASE_URL}art/arena/talens-dal.webp) center / cover`,
    }}>
      <div className="troll__top">
        <button className="chip" onClick={onClose}>✕ Avsluta</button>
        <span className="troll__stones" aria-label={`${n + 1} av ${claims.length}`}>{claims.map((_, i) => <i key={i} className={i < n || (i === n && step === 'klart') ? 'on' : ''} />)}</span>
        <span className="battle-note">Trollet räknade … fel?</span>
      </div>
      <div className="troll__scene">
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <HeroSprite hero={child.hero} action={step === 'klart' ? 'victory' : 'idle'} actionKey={act.key} reducedMotion={reduced} />
        </div>
        <div className="troll__mid">
          <div className="troll__ask">{ask}</div>
          {claim.kind === 'antal' && <TaskVisualView visual={{ kind: 'grupper', groupCount: 1, itemsPerGroup: claim.count, emoji: 'bulle' }} />}
          {claim.kind !== 'uppstallning' && (
            <div className="troll__board" style={{ fontSize: claim.kind === 'antal' ? 26 : 40 }}>
              {step === 'klart'
                ? (claim.kind === 'antal' ? `Här ligger ${claim.count} bullar!` : `${claim.a} ${claim.op} ${claim.b} = ${claim.value}`)
                : claimText(claim)}
            </div>
          )}
          {claim.kind === 'uppstallning' && (
            <div className="troll__board troll__sum">
              {/* Minnessiffrorna visas först när allt är rättat: de ÄR förklaringen. */}
              <div className="troll__row"><span className="troll__op" />{claim.layout.columns.map((c, i) => <span key={i} className="troll__cell troll__note">{step === 'klart' ? c.note : ''}</span>)}</div>
              <div className="troll__row"><span className="troll__op" />{claim.layout.columns.map((c, i) => <span key={i} className="troll__cell">{c.top ?? ''}</span>)}</div>
              <div className="troll__row"><span className="troll__op">{claim.layout.spec.op === 'add' ? '+' : '−'}</span>{claim.layout.columns.map((c, i) => <span key={i} className="troll__cell">{c.bottom ?? ''}</span>)}</div>
              <div className="troll__line" />
              <div className="troll__row"><span className="troll__op">=</span>{claim.digits.map((d, i) => (
                <button key={i} type="button" data-testid={`troll-${i}`} disabled={step === 'avgor' || step === 'klart'} onClick={() => tapDigit(i)}
                  aria-label={`Trollets siffra för ${claim.layout.columns[i].place}: ${d}`}
                  className={`troll__digit${fixed[i] !== undefined ? ' troll__digit--fixed' : open === i ? ' troll__digit--open' : step === 'hitta' ? ' troll__digit--find' : ''}`}>
                  {open === i ? '?' : fixed[i] ?? (claim.layout.columns[i].optional && d === 0 ? '' : d)}
                </button>
              ))}</div>
            </div>
          )}
          {tip && (
            <div className="troll__tip pop" role="status">
              <Pi mood="funderar" size={40} /><span>{tip}</span>
              {ttsAvailable() && <button className="chip" onClick={() => speak(tip)} aria-label="Lyssna på Pi" style={{ minHeight: 44 }}><Icon name="ljud" size={18} /></button>}
            </div>
          )}
          {step === 'avgor' && (
            <div className="troll__buttons">
              <button className="btn btn-primary" onClick={() => judge(true)}>Det stämmer!</button>
              <button className="btn btn-primary" onClick={() => judge(false)}>Du räknade fel!</button>
            </div>
          )}
          {step === 'ratta' && claim.kind === 'uppstallning' && (
            <div className="troll__keys">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => <button key={d} type="button" className="troll__key" onClick={() => typeDigit(d)}>{d}</button>)}</div>
          )}
          {step === 'ratta' && claim.kind !== 'uppstallning' && (
            <>
              <div className="troll__ask" style={{ minWidth: 90, minHeight: 28 }}>{typed || '\u00A0'}</div>
              <Keypad value={typed} onChange={(v) => setTyped(v.slice(0, 2))} onSubmit={submitNumber} />
            </>
          )}
          {step === 'klart' && <button className="btn btn-primary" onClick={() => { setN(n + 1); if (n + 1 < claims.length) start(n + 1) }}>Nästa ▶</button>}
        </div>
        <div className="troll__foe">
          <div className="troll__say pop" key={say} role="status">
            <span>”{say}”</span>
            {ttsAvailable() && <button className="chip" onClick={() => speak(`${say} ${step === 'avgor' ? claimText(claim).replace('−', 'minus').replace('=', 'är lika med') : ''}`)} aria-label="Lyssna" style={{ minHeight: 44 }}><Icon name="ljud" size={18} /> Lyssna</button>}
          </div>
          <BossSprite boss={boss} action={act.boss} actionKey={act.key} reducedMotion={reduced} />
        </div>
      </div>
    </div>
  )
}

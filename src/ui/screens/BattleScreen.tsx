import { useEffect, useMemo, useRef, useState } from 'react'
import { speak, ttsAvailable } from '../../tts'
import type { Boss, Moment, Task } from '../../domain/types'
import { MOMENTS, momentById } from '../../domain/curriculum'
import { beaten, worldById } from '../../domain/worlds'
import { guardianForYear, yearLabel, type YearGuardian } from '../../domain/guardians'
import {
  CHECK_CORRECT_TO_WIN, CHECK_TASK_COUNT,
  WORLDBOSS_SHIELDS_TO_WIN, WORLDBOSS_TASK_COUNT, guardianSize,
  STAR_CORRECT_TO_WIN, STAR_TASK_COUNT,
  composeCheckTasks, composeWorldBossTasks, composeGuardianTasks, composeStarTasks,
} from '../../engine/session'
import { sfx } from '../../sound'
import { fireConfetti } from '../fx/confetti'
import { Icon } from '../components/Icon'
import { Pi } from '../components/Pi'
import { TaskRunner, type TaskResult } from '../components/TaskRunner'
import { worldTheme } from '../worldThemes'
import { EndCard } from './SessionScreen'
import { useDocumentBackground } from '../useDocumentBackground'
import { useStore } from '../store'
import { bossGiftForWorld } from '../../domain/world-gifts'
import { canMeetFriend } from '../../engine/pet-home'
import { MissedList, type MissedTask } from '../components/MissedList'
import { displayStage } from '../../engine/pet-home'
import { petStageImage } from '../components/camp/campArt'
import { battleLine } from '../../domain/battle-lines'
import { BossSprite, type BossAction } from '../components/battle/BossSprite'
import { HeroSprite, type HeroAction } from '../components/battle/HeroSprite'
import { Projectile } from '../components/battle/Projectile'
import { RelicReveal } from '../components/battle/RelicReveal'
import '../../styles/battle.css'

/* ============================================================
   Fyra slags "prov" — alla utan klocka, fel straffas aldrig,
   kladdytan alltid tillåten (som papper i skolan), nya frön varje gång:

   - 'check': nodens vänliga kunskapskoll ("Visa vad du kan för Pi").
     Pi hejar, du samlar stjärnor. Vinst → noden klar, nästa öppnas.
   - 'boss': VÄRLDSBOSSEN — trofé-klimax när en HEL värld är klar
     (alla årskurser). Bossmonster, sköldar, dramatik. Grindar inget.
   - 'guardian': ÅRSVÄKTAREN — Expeditionens hårda grind mellan
     årskurserna. Frågor från hela årets läroplan; vinst öppnar nästa år.
   - 'star': diamantnivån (nivå 8–10) efter att en nod är klar.
   ============================================================ */

/* Årsväktaren: ritad väktarande (kåpa, lysande ögon, runsköld med årets
   tecken) i årets egen färgton — ingen målad bild behövs, samma stil som
   appens övriga SVG-konst. Besegrad: väktaren bugar och ögonen mjuknar. */
function GuardianFigure({ guardian, state }: { guardian: YearGuardian; state: 'idle' | 'traffad' | 'besegrad' }) {
  const h = guardian.hue
  const cloak = `hsl(${h} 42% 34%)`
  const cloakDark = `hsl(${h} 48% 22%)`
  const cloakLight = `hsl(${h} 46% 46%)`
  const beaten = state === 'besegrad'
  const anim = state === 'traffad' ? 'shake-hard' : beaten ? 'pop-big' : 'float-soft'
  return (
    <svg
      viewBox="0 0 200 240" className={`guardian-figure ${anim}`} aria-hidden="true"
      style={{
        display: 'block',
        transform: beaten ? 'rotate(6deg)' : undefined,
        filter: beaten
          ? 'drop-shadow(0 6px 10px rgba(0,0,0,.45)) saturate(.75)'
          : `drop-shadow(0 6px 10px rgba(0,0,0,.45)) drop-shadow(0 0 16px hsl(${h} 80% 60% / .4))`,
      }}
    >
      {/* Svävande kåpa: hätta + fladdrande fåll (ingen kropp — en väktarande). */}
      <path d="M100 8 C60 8 44 46 44 78 L40 196 C60 182 72 198 88 188 C98 182 102 182 112 188 C128 198 140 182 160 196 L156 78 C156 46 140 8 100 8 Z"
        fill={cloak} stroke={cloakDark} strokeWidth={5} strokeLinejoin="round" />
      {/* Hättans innerskugga + ansiktsmörker. */}
      <path d="M100 22 C72 22 60 50 60 76 L64 106 C76 96 124 96 136 106 L140 76 C140 50 128 22 100 22 Z" fill={cloakDark} />
      <ellipse cx="100" cy="66" rx="30" ry="26" fill="#141020" />
      {/* Ögon: lysande i strid, mjuka månar när väktaren är besegrad. */}
      {beaten ? (
        <>
          <path d="M84 64 q6 7 12 0" stroke="#FFE9A0" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M104 64 q6 7 12 0" stroke="#FFE9A0" strokeWidth={4} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="90" cy="64" rx="6.5" ry="8" fill="#FFE9A0" />
          <ellipse cx="110" cy="64" rx="6.5" ry="8" fill="#FFE9A0" />
        </>
      )}
      {/* Axelkant som ger kåpan volym. */}
      <path d="M56 96 C76 86 124 86 144 96" stroke={cloakLight} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} />
      {/* Runskölden med årets tecken — sänkt och blek när striden är vunnen. */}
      <g transform={beaten ? 'translate(30 176) rotate(-14)' : 'translate(58 108)'} opacity={beaten ? 0.55 : 1}>
        <path d="M42 0 C58 6 70 6 84 0 L84 34 C84 58 66 72 42 80 C18 72 0 58 0 34 L0 0 C14 6 26 6 42 0 Z"
          fill="#EADFC6" stroke="#6E5426" strokeWidth={5} strokeLinejoin="round" transform="scale(1)" />
        <text x="42" y="46" textAnchor="middle" fontSize="30" fontWeight="900" fill={cloakDark}
          fontFamily="inherit" style={{ letterSpacing: 1 }}>{guardian.rune}</text>
      </g>
    </svg>
  )
}

/* Väntan efter varje svar innan nästa uppgift. Världsbosstriden väntar
   längre så att anfallet hinner flyga över scenen och bossens målade
   rutor hinner läsas; kollen, väktaren och diamanten behåller sitt tempo. */
const ANSWER_PAUSE_MS = 900
const BOSS_ANSWER_PAUSE_MS = 1260
/** Bossens besegrad-följd och hjältens seger hinner synas före slutkortet. */
const BOSS_DEFEAT_MS = 1500

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (): void => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

/** Vad hjälten och bossen gör just nu i världsbosstriden. key ändras vid
    varje svar, så att samma anfall kan spelas flera gånger i rad. */
interface Duel { hero: HeroAction; boss: BossAction; key: number }
/** Diagram behöver bredd: hjälten kliver åt sidan så att bild och knappsats
    ryms bredvid varandra i liggande läge. */
const WIDE_VISUALS = new Set(['stapel', 'linje', 'koordinat', 'hundraruta', 'stapelmodell', 'tabell', 'vinkel'])
const needsWidth = (v: Task['visual']): boolean => WIDE_VISUALS.has(v.kind) || (v.kind === 'grupper' && v.groupCount > 1)

const DUEL_IDLE: Duel = { hero: 'idle', boss: 'idle', key: 0 }

/* Pis varierade hejarop under kunskapskollen — samma rad varje gång blev platt. */
const PI_CHECK_CHEERS = ['Bra jobbat!', 'En stjärna till!', 'Du är på gång!', 'Pi ser att du tänker!', 'Wow, snyggt!', 'Så nära målet nu!']

export function BattleScreen({ kind }: { kind: 'check' | 'boss' | 'star' | 'guardian' }) {
  const store = useStore()
  const child = store.activeChild
  const momentId = store.battleMomentId
  const worldBossId = store.battleWorldId
  const year = store.battleYear

  // round bumpas av "Försök igen" på förlustkortet → nya frön/frågor utan
  // att lämna skärmen (komponenten återmonteras inte av startBattle).
  const [round, setRound] = useState(0)
  const tasks = useMemo<Task[]>(() => {
    if (kind === 'guardian') return year ? composeGuardianTasks(year) : []
    if (kind === 'boss') return worldBossId ? composeWorldBossTasks(worldBossId) : []
    if (!momentId) return []
    // Kollen matchas mot barnets egen nivå på momentet (rättvis bekräftelse).
    return kind === 'check' ? composeCheckTasks(momentId, child?.skills[momentId]?.rating) : composeStarTasks(momentId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentId, worldBossId, year, kind, round])

  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  // Momenten barnet missade i striden: en förlust ska peka ut något att träna
  // på. Kartan erbjöd annars bara samma strid igen (granskning dec 2026).
  const [missed, setMissed] = useState<string[]>([])
  const [missedTasks, setMissedTasks] = useState<MissedTask[]>([])
  const [flash, setFlash] = useState<'hit' | 'miss' | null>(null)
  const [finished, setFinished] = useState(false)
  const [introDone, setIntroDone] = useState(false)
  const [duel, setDuel] = useState<Duel>(DUEL_IDLE)
  const duelKey = useRef(0)
  // Bossreliken visas en gång efter vunnen världsboss, före slutkortet.
  const [relicSeen, setRelicSeen] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  // Direkt omförsök (obegränsade försök är kollens princip — som väktaren).
  const retry = (): void => {
    if (store.outOfTime()) return // inget nytt startas när dagens tid är slut
    setIndex(0); setMissed([]); setMissedTasks([]); setCorrect(0); setFlash(null); setFinished(false); setDuel(DUEL_IDLE)
    setRound((r) => r + 1)
  }

  // iPad-remsan bakom home-indikatorn följer stridens scenkant: väktarens
  // valvsal är blåsvart, kollen scrimmas varmt, boss/diamant kallt. Segerns
  // EndCard tar sedan själv över med firandets färg (före de tidiga
  // return-vägarna — hooks måste alltid köras i samma ordning).
  useDocumentBackground(kind === 'guardian' ? '#0D0B14' : kind === 'check' ? '#241809' : '#100D16')

  // Årsväktaren hör inte till en värld — den vaktar hela årets läroplan.
  const worldId = kind === 'boss' ? worldBossId : kind === 'guardian' ? undefined : (momentId ? momentById(momentId).worldId : undefined)
  if (!child) return null
  // Aldrig en tom skärm utan utväg — om uppgifterna inte kunde byggas
  // (trasigt tillstånd) ska barnet alltid kunna gå tillbaka till kartan.
  if ((kind === 'guardian' ? !year : !worldId) || tasks.length === 0) {
    return (
      <div className="screen-fade" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30 }}>
        <Pi mood="funderar" size={90} />
        <p style={{ fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Hoppsan — här fanns inget att spela just nu.</p>
        <button className="btn btn-primary" onClick={() => store.go('home')}>Till kartan ▶</button>
      </div>
    )
  }
  const guardian = kind === 'guardian' && year ? guardianForYear(year) : undefined
  const world = worldId ? worldById(worldId) : undefined
  const boss = world?.boss
  // "Fienden" i striden: väktaren eller bossen — samma replikmekanik.
  // Bara i strid: diamantkristallen sa annars trollets "MIN bro!".
  const foe: Pick<Boss, 'name' | 'taunt' | 'defeatLine'> | undefined = guardian ?? (kind === 'boss' ? boss : undefined)
  const moment: Moment | undefined = (kind === 'check' || kind === 'star') && momentId ? momentById(momentId) : undefined

  // Diamantnivån förklaras en gång när den dyker upp.
  if (kind === 'star' && moment && !child.seenStarIntro && !introDone) {
    return <StarIntro moment={moment} onStart={() => { store.markStarIntroSeen(); setIntroDone(true) }} />
  }

  const friendly = kind === 'check'
  // Väktaren är byggd på samma stridsmekanik som världsbossen (sköldar, replik-
  // rotation, 80 %-krav) — bara motståndaren och belöningen skiljer.
  const epic = kind === 'boss' || kind === 'guardian'
  const guard = guardian ? guardianSize(guardian.year) : undefined
  const total = guard ? guard.tasks : epic ? WORLDBOSS_TASK_COUNT : kind === 'check' ? CHECK_TASK_COUNT : STAR_TASK_COUNT
  const needed = guard ? guard.shields : epic ? WORLDBOSS_SHIELDS_TO_WIN : kind === 'check' ? CHECK_CORRECT_TO_WIN : STAR_CORRECT_TO_WIN
  const won = correct >= needed
  // Replikerna: öppningen, en egen rad per händelse, och det snälla avskedet
  // när bossen faller (förr stod öppningsrepliken kvar i bubblan).
  const speech = won ? foe?.defeatLine
    : flash ? battleLine(guardian ? { year: guardian.year } : { boss: boss?.id }, flash, flash === 'hit' ? correct : index + 1 - correct, needed - correct, needed)
      : foe?.taunt

  // Avslutar striden som om den spelats klart: samma finish-anrop som en
  // riktig vinst/förlust, så segerskärm, erövring och upplåsning prövas på
  // riktigt. Inga svar bokförs. Bara i testläget (förhandsbyggen).
  const finishBattle = (victory: boolean): void => {
    if (kind === 'check') store.finishCheck(momentId!, victory)
    else if (kind === 'boss') store.finishWorldBoss(worldId!, victory)
    else if (kind === 'guardian') store.finishGuardian(year!, victory)
    else store.finishStar(momentId!, victory)
    // En strid spelad till slut — vinst som förlust — är dagens träning lika
    // väl som ett övningspass: följer barnet gula knappen till en koll eller
    // väktare ska vännen och dagsmynten inte utebli (princip 3: vanan, inte
    // resultatet). Väktaren hör inte till en värld; vännen hittas då i
    // världen för stridens första uppgift.
    const foundIn = worldId
      ?? MOMENTS.find((m) => m.generatorId === tasks[0]?.ref.generatorId)?.worldId
    if (foundIn) store.completePetPractice(1, 1, foundIn)
    setFinished(true)
  }
  const testEnd = (victory: boolean): void => {
    if (!__TESTLAGE__) return
    setCorrect(victory ? needed : 0)
    finishBattle(victory)
  }

  const handleComplete = (result: TaskResult): void => {
    store.recordAnswer(tasks[index], result.correct, result.elapsedMs, kind === 'star' ? 'stjarna' : kind === 'check' ? 'koll' : kind === 'guardian' ? 'vaktare' : 'boss', result.given, result.scratchPng)
    const nextCorrect = correct + (result.correct ? 1 : 0)
    setCorrect(nextCorrect)
    setFlash(result.correct ? 'hit' : 'miss')
    if (!result.correct) {
      const id = MOMENTS.find((m) => m.generatorId === tasks[index].ref.generatorId)?.id
      if (id) setMissed((l) => [...l, id])
      setMissedTasks((l) => [...l, { ...tasks[index], given: result.given }])
    }
    if (result.correct) friendly ? sfx.ratt() : sfx.skold()
    else friendly ? sfx.nastan() : sfx.bossFniss()
    // Väktaren möts som bossen: hjälten anfaller och tar emot (dec 2026).
    const bossFight = kind === 'boss' || kind === 'guardian'
    if (bossFight) {
      duelKey.current += 1
      setDuel(result.correct
        ? { hero: 'attack', boss: 'hit', key: duelKey.current }
        : { hero: 'block', boss: 'attack', key: duelKey.current })
    }
    window.setTimeout(() => {
      setFlash(null)
      const next = index + 1
      const victory = nextCorrect >= needed
      if (next < tasks.length && !victory) {
        if (bossFight) setDuel((d) => ({ ...d, hero: 'idle', boss: 'idle' }))
        setIndex(next)
      } else if (bossFight && victory) {
        // Låt bossen falla och hjälten fira innan slutkortet tar över.
        duelKey.current += 1
        setDuel({ hero: 'victory', boss: 'defeat', key: duelKey.current })
        sfx.duns()
        window.setTimeout(() => finishBattle(true), reducedMotion ? 300 : BOSS_DEFEAT_MS)
      } else finishBattle(victory)
    }, bossFight ? BOSS_ANSWER_PAUSE_MS : ANSWER_PAUSE_MS)
  }

  if (finished) {
    // Det moment som missades flest gånger blir förslaget.
    const weakest = [...new Set(missed)].sort((x, y) => missed.filter((m) => m === y).length - missed.filter((m) => m === x).length)[0]
    const afterLoss = weakest
      ? {
          buttonText: `Träna ${momentById(weakest).title} ▶`, onDone: () => store.startSession(weakest, true),
          secondaryText: 'Försök igen', onSecondary: retry, exitText: 'Till kartan', onExit: () => store.go('home'),
          extra: <MissedList tasks={missedTasks} />,
        }
      : { buttonText: 'Försök igen ▶', onDone: retry, exitText: 'Till kartan', onExit: () => store.go('home') }
    // En ny vän väntar: knappen säger sten och går till stenen, alltid.
    const goOnward = (): void => store.go(canMeetFriend(child, new Date()) ? 'pet-home' : 'home')
    const onward = canMeetFriend(child, new Date()) ? 'Det prasslar bakom en sten … ▶' : 'Till kartan ▶'
    if (kind === 'check') {
      return won
        ? <CheckWin moment={moment!} missed={missedTasks} onDiamond={() => store.startBattle(momentId!, 'star')} onHome={() => store.go('home')} />
        // Två vägar efter förlust — barnet väljer själv (och orden krockar
        // aldrig med knapparna): direkt omförsök eller ett fokuserat pass.
        : <EndCard title={correct * 2 >= needed ? 'Nästan!' : 'Bra kämpat!'} text={`${correct} av ${total} rätt — du behövde ${needed}. Försök igen direkt, eller träna lite till först — du väljer!`} onDone={retry} buttonText="Försök igen ▶" secondaryText="Träna lite till" onSecondary={() => store.startSession(momentId!, true)} exitText="Till kartan" onExit={() => store.go('home')} extra={<MissedList tasks={missedTasks} />} />
    }
    if (kind === 'guardian' && guardian && year) {
      // Årsväktaren är Expeditionens KLIMAX — vinsten öppnar nästa årskurs.
      return won
        ? <EndCard title={`${guardian.name} bugar!`} text={`"${guardian.defeatLine}"`} onDone={goOnward} buttonText={onward} celebrate grand grandBanner={`⚔ ${yearLabel(year).toUpperCase()} ÄR ERÖVRAD ⚔`} grandSub={year === '6' ? 'Hela Matteriket är ditt. Du är en mästare!' : 'Nästa årskurs har öppnat sig. Resan fortsätter!'} extra={<MissedList tasks={missedTasks} />} />
        : <EndCard title={`${guardian.name} står emot … än!`} text={`${correct} av ${total} rätt — du behövde ${needed}. Du får försöka hur många gånger du vill. Väktaren väntar tålmodigt!`} {...afterLoss} />
    }
    if (kind === 'boss' && boss && world) {
      // Bossreliken: en unik, kosmetisk trofé (lägret och kartan) — sparas
      // innan den visas, så den inte kan försvinna om appen stängs.
      const relic = bossGiftForWorld(world.id)
      if (won && relic && !relicSeen) {
        return (
          <RelicReveal
            relic={relic}
            bossName={boss.name}
            onShown={() => store.claimWorldGift(relic.id)}
            onClose={() => setRelicSeen(true)}
          />
        )
      }
      // Världsbossen är trofé-klimaxen när HELA världen är klar.
      return won
        ? <EndCard title={`${boss.name} är ${beaten(boss.name)}!`} text={`"${boss.defeatLine}"`} onDone={goOnward} buttonText={onward} celebrate grand grandBanner={`⚔ ${world.name.toUpperCase()} ÄR ERÖVRAD ⚔`} grandSub="Hela världen är din — vilken bedrift!" extra={<MissedList tasks={missedTasks} />} />
        : <EndCard title={`${boss.name} står emot … än!`} text={`${correct} av ${total} rätt — du behövde ${needed}. Du får försöka hur många gånger du vill!`} {...afterLoss} />
    }
    return won
      ? <EndCard title="Diamantnivån klarad!" text={`Du klarade de allra svåraste uppgifterna i ${moment!.title}. Diamanten är din!`} onDone={() => store.go('home')} celebrate />
      : <EndCard title="Nästan vid diamanten!" text={`${correct} av ${total} rätt — du behövde ${needed}. Diamanten väntar — prova igen när du vill!`} onDone={() => store.go('home')} buttonText="Tillbaka till kartan" extra={<MissedList tasks={missedTasks} />} />
  }

  const filled = Math.min(correct, needed)
  const theme = worldId ? worldTheme(worldId) : undefined
  // Väktaren har ingen egen värld men en plats som passar: Brovakten vid bron,
  // Stigvakten på skogsstigen. Årets färgton ligger som en slöja över bilden.
  const guardianBg = guardian
    ? `linear-gradient(hsl(${guardian.hue} 45% 18% / .3), hsl(${guardian.hue} 40% 10% / .45)), url(${import.meta.env.BASE_URL}art/arena/${guardian.arena}.webp) center / cover no-repeat, #0D0B14`
    : undefined
  const bgImg = worldId ? `${import.meta.env.BASE_URL}art/${friendly ? 'world' : 'arena'}/${worldId}.webp` : undefined

  // Uppgiften och sidopanelen (Pi, bossen, väktaren eller kristallen med
  // sköldar) delas av båda layouterna nedan.
  const taskColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 4 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{
            width: 11, height: 11, borderRadius: '50%',
            background: i < index ? 'var(--primary)' : i === index ? 'var(--sun)' : '#E4DECE',
            boxShadow: i === index ? '0 0 0 3px rgba(255,201,77,.4)' : undefined,
          }} />
        ))}
      </div>
      {/* Egen platta: texten låg direkt på den målade arenan (kontrastregeln). */}
      <div className="battle-note" style={{ marginBottom: 4 }}>
        Fråga {index + 1} av {total}
      </div>
      <TaskRunner key={`${index}-${tasks[index].ref.seed}`} task={tasks[index]} mode="prov" onComplete={handleComplete} />
    </div>
  )
  const sidePanel = (
    <>
      {/* Höger: Pi (kollen) eller bossen/kristallen. */}
      <div className="battle-side-panel">
        <div className="card" style={{ fontSize: 12.5, fontWeight: 800, textAlign: 'center', padding: '6px 12px', color: '#3A302A', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {friendly
            ? (flash === 'hit'
                ? <><Icon name="stjarna" size={15} style={{ marginRight: 5 }} />{PI_CHECK_CHEERS[correct % PI_CHECK_CHEERS.length]}</>
                : flash === 'miss' ? 'Nästan — fortsätt!' : 'Visa vad du lärt dig!')
            // Bossen/väktaren får personlighet: replikerna roteras efter
            // knäckta sköldar, så striden känns levande.
            : <span>"{foe ? speech : 'Kristallen är hård. Men inte hårdare än du.'}"</span>}
          {foe && speech && ttsAvailable() && (
            // På samma rad: en egen rad sköt svarsknapparna under kanten på stående iPad.
            <button className="chip" aria-label="Lyssna" style={{ flexShrink: 0, width: 36, height: 36, minHeight: 36, minWidth: 36, margin: '-3px -6px -3px 0', padding: 0, display: 'grid', placeItems: 'center' }} onClick={() => speak(`${foe.name} säger: ${speech}`)}><Icon name="ljud" size={16} /></button>
          )}
        </div>
        <div className={friendly ? undefined : 'boss-enter'} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {flash === 'hit' && !friendly && kind !== 'boss' && (
            <>
              <span key={`flash-${correct}`} className="hit-flash" />
              {Array.from({ length: 8 }).map((_, s) => (
                <span key={`shard-${correct}-${s}`} className="shard-spoke" style={{ transform: `rotate(${s * 45}deg)` }}>
                  <i style={{ animationDelay: `${s * 0.012}s` }} />
                </span>
              ))}
            </>
          )}
          {friendly
            ? <Pi mood={flash === 'hit' || won ? 'hejar' : flash === 'miss' ? 'funderar' : 'glad'} size={132} />
            : kind === 'guardian' && guardian
              ? <GuardianFigure guardian={guardian} state={won ? 'besegrad' : flash === 'hit' ? 'traffad' : 'idle'} />
            : kind === 'boss' && boss
              ? <BossSprite boss={boss} action={duel.boss} actionKey={duel.key} reducedMotion={reducedMotion} />
              : <span className={flash === 'hit' ? 'shake-hard' : flash === 'miss' ? 'pop-big' : 'float-soft'} style={{ display: 'inline-block', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.45))' }}><Icon name="kristall" size={92} /></span>}
        </div>
        {/* Framsteg: stjärnor för kollen, sköldar för boss/diamant. */}
        {/* Egen mörk platta: tomma stjärnor/sköldar är grå och försvann mot ljus himmel. */}
        <div className="battle-shields" style={{ display: 'flex', gap: 5, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 200, background: 'rgba(22, 17, 28, .62)', padding: '6px 10px', borderRadius: 14 }}>
          {Array.from({ length: needed }).map((_, i) => (
            <Icon key={i} name={friendly ? 'stjarna' : 'skold'} size={22}
              style={{ opacity: friendly ? (i < filled ? 1 : 0.5) : (i < needed - filled ? 1 : 0.45), filter: (friendly ? i < filled : i < needed - filled) ? undefined : 'grayscale(1)', transition: 'opacity .3s, filter .3s' }} />
          ))}
        </div>
        <div className="battle-note" style={{ maxWidth: 220, borderRadius: 12 }}>
          {friendly
            ? `Samla ${needed} stjärnor så är ${moment!.title} klart!`
            : `Varje rätt svar knäcker en sköld — knäck ${needed} så ${kind === 'boss' ? 'faller bossen' : kind === 'guardian' ? 'öppnar väktaren porten' : 'är diamanten din'}!`}
        </div>
      </div>
    </>
  )

  return (
    <div className="screen-fade" style={{
      // height (inte minHeight): höjdbegränsad rot krävs för att TaskRunners
      // egen scroll ska greppa vid höga uppgifter (t.ex. diagramkoll på iPad).
      height: '100%', display: 'flex', flexDirection: 'column',
      padding: 'calc(10px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))',
      background: guardianBg ?? `url(${bgImg}) center / cover no-repeat, ${theme?.sky ?? '#1B1F30'}`,
      position: 'relative', overflow: 'hidden',
      ...({ '--ink': '#F6EFDF', '--muted': '#E6DAC0', '--sun-ink': '#FFE39A' } as React.CSSProperties),
    }}>
      {/* Scrim: varm och mild för kollen, dramatiskt mörk för boss/väktare. */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
        background: friendly
          ? 'linear-gradient(180deg, rgba(52,34,10,.58) 0%, rgba(52,34,10,.4) 30%, rgba(52,34,10,.4) 66%, rgba(52,34,10,.62) 100%)'
          : 'linear-gradient(180deg, rgba(15,12,22,.58) 0%, rgba(15,12,22,.24) 20%, rgba(15,12,22,.24) 70%, rgba(15,12,22,.62) 100%)',
      }} />
      {kind === 'star' && (
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1,
          background: 'radial-gradient(ellipse 72% 62% at 50% 44%, rgba(120,205,240,.25) 0%, rgba(30,60,110,.12) 45%, rgba(20,30,60,0) 72%)',
        }}>
          {Array.from({ length: 14 }).map((_, i) => {
            const seed = i * 37
            return <span key={i} className="glint" style={{
              left: `${8 + (seed * 3) % 84}%`, top: `${10 + (seed * 7) % 78}%`,
              width: 7 + (seed % 8), height: 7 + (seed % 8),
              ['--glow' as string]: i % 3 === 0 ? '#C8ECFA' : '#8FD4F0',
              ['--dur' as string]: `${2 + (seed % 4) * 0.6}s`, animationDelay: `${-(seed % 5) * 0.4}s`,
            } as React.CSSProperties} />
          })}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6, flexWrap: 'wrap', position: 'relative', zIndex: 3 }}>
        <button className="chip" onClick={() => store.go('home')}>{friendly ? 'Avbryt' : 'Fly (försök igen senare)'}</button>
        {__TESTLAGE__ && (
          <span style={{ display: 'flex', gap: 6 }}>
            <button className="chip" onClick={() => testEnd(true)}>🧪 Vinn direkt</button>
            <button className="chip" onClick={() => testEnd(false)}>🧪 Förlora direkt</button>
          </span>
        )}
        {/* Explicit color krävs: `color` ärvs som BERÄKNAT värde från body
            (mörk ink) — att sätta --ink på behållaren räcker inte. Utan den
            blev rubriken mörk-på-mörk över väktarens valvsal. */}
        <span style={{ fontWeight: 900, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ink)', background: 'rgba(22, 17, 28, .78)', padding: '4px 14px', borderRadius: 999 }}>
          <Icon name={epic ? 'svards' : kind === 'star' ? 'kristall' : 'stjarna'} size={18} />
          {kind === 'guardian' && guardian && year ? `${guardian.name} — ${yearLabel(year)}`
            : kind === 'boss' ? boss!.name
            : kind === 'star' ? `Diamant: ${moment!.title}`
            : `Visa vad du kan: ${moment!.title}`}
        </span>
        <span className="chip" style={{ color: '#EADFC6' }}>{friendly ? 'Pi hejar på dig!' : 'Pi vilar under striden'}</span>
      </div>

      {epic ? (
        // Världsbossen och årsväktaren: hjälten till vänster, uppgiften i mitten, bossen till
        // höger. Anfallen flyger över hela scenen (pointer-events: none, så
        // de aldrig stör uppgiften de passerar).
        <div className={`battle-duel-layout${needsWidth(tasks[index].visual) ? ' battle-duel-layout--wide' : ''}`}>
          <div className="battle-duel-side">
            <HeroSprite hero={child.hero} action={duel.hero} actionKey={duel.key} reducedMotion={reducedMotion} />
          </div>
          {taskColumn}
          {sidePanel}
          {!reducedMotion && duel.hero === 'attack' && (
            <>
              <Projectile key={`hero-${duel.key}`} from="hero" hero={child.hero} bossId={boss?.id ?? ''} />
              <span key={`impact-boss-${duel.key}`} className="battle-impact battle-impact--at-boss" aria-hidden="true" />
            </>
          )}
          {!reducedMotion && boss && duel.boss === 'attack' && (
            <>
              <Projectile key={`boss-${duel.key}`} from="boss" hero={child.hero} bossId={boss.id} />
              <span key={`impact-hero-${duel.key}`} className="battle-impact battle-impact--at-hero" aria-hidden="true" />
            </>
          )}
        </div>
      ) : (
        <div className="battle-solo-layout">
          {taskColumn}
          {sidePanel}
        </div>
      )}
    </div>
  )
}

/* Nodens seger: momentet klart. Pi hejar och REKOMMENDERAR diamanten innan
   man går vidare (en frivillig extrautmaning), men "Gå vidare" finns alltid. */
function CheckWin({ moment, missed, onDiamond, onHome }: { moment: Moment; missed: MissedTask[]; onDiamond(): void; onHome(): void }) {
  useEffect(() => {
    sfx.fanfar()
    fireConfetti({ power: 1 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Vägen är öppen: hjälten och senaste vännen står i världen barnet just
  // tagit sig genom (förr en liten Pi på tom grön yta).
  const child = useStore().activeChild
  const pet = child?.petProgress.pets.at(-1)
  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 12, padding: 24, textAlign: 'center', position: 'relative', overflow: 'hidden',
      background: `radial-gradient(ellipse 70% 60% at 50% 40%, rgba(255,236,170,.35), rgba(255,236,170,0) 70%), linear-gradient(rgba(18,48,30,.12), rgba(12,36,22,.5)), url(${import.meta.env.BASE_URL}art/world/${moment.worldId}.webp) center / cover no-repeat`,
    }}>
      <div className="check-win__party bounce-in">
        {pet && <img src={petStageImage(pet.species, displayStage(child!, pet))} alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />}
        {child?.hero ? <HeroSprite hero={child.hero} action="victory" actionKey={0} reducedMotion={false} /> : <Pi mood="hejar" size={150} />}
      </div>
      <div className="card" style={{ maxWidth: 520, padding: '12px 22px' }}>
        <h2 className="display" style={{ fontSize: 30, fontWeight: 900, margin: 0, color: '#2E5A3E' }}>{moment.title} är klart!</h2>
        <p style={{ color: '#35302E', fontWeight: 700, margin: '4px 0 0', lineHeight: 1.45 }}>
          Du klarade Pis koll! Nu lyser det grönt på kartan, och vägen till nästa plats är öppen.
        </p>
      </div>
      {/* Klarat med ett par missar: felen ska inte följa med hem oförklarade. */}
      <MissedList tasks={missed} />
      {/* Diamant-rekommendation innan man går vidare. */}
      <div className="card" style={{ maxWidth: 440, display: 'flex', gap: 10, alignItems: 'center', textAlign: 'left', color: '#2A3A2E' }}>
        <span className="float-soft" style={{ display: 'inline-block', flexShrink: 0, filter: 'drop-shadow(0 0 10px rgba(143,212,240,.7))' }}>
          <Icon name="kristall" size={40} />
        </span>
        <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>
          <b>Vågar du diamantnivån?</b> De allra klurigaste uppgifterna — en extra utmaning innan du går vidare. Ingen klocka, fel gör inget.
        </span>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-primary" onClick={onDiamond} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="kristall" size={16} /> Testa diamanten!
        </button>
        <button className="btn btn-quiet" onClick={onHome}>Gå vidare</button>
      </div>
    </div>
  )
}

/* Pi förklarar diamantnivån första gången den dyker upp. */
function StarIntro({ moment, onStart }: { moment: Moment; onStart: () => void }) {
  return (
    <div className="screen-fade" style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 14, padding: 30, textAlign: 'center', position: 'relative', overflow: 'hidden',
      background: 'radial-gradient(ellipse 92% 82% at 50% 42%, #16324F 0%, #0E1F36 55%, #081019 100%)',
      ...({ '--ink': '#EAF6FF', '--muted': '#AFC9DE' } as React.CSSProperties),
    }}>
      {Array.from({ length: 12 }).map((_, i) => {
        const s = i * 37
        return <span key={i} className="glint" aria-hidden="true" style={{
          left: `${8 + (s * 3) % 84}%`, top: `${10 + (s * 7) % 74}%`,
          width: 7 + (s % 7), height: 7 + (s % 7), zIndex: 1,
          ['--glow' as string]: i % 3 === 0 ? '#C8ECFA' : '#8FD4F0',
          ['--dur' as string]: `${2 + (s % 4) * 0.6}s`, animationDelay: `${-(s % 5) * 0.4}s`,
        } as React.CSSProperties} />
      })}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, maxWidth: 470 }}>
        <div className="bounce-in" style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
          <span className="float-soft" style={{ display: 'inline-block', filter: 'drop-shadow(0 0 16px rgba(143,212,240,.7))' }}>
            <Icon name="kristall" size={82} />
          </span>
          <Pi mood="glad" size={68} />
        </div>
        <h2 className="pop-big display" style={{ fontSize: 28, fontWeight: 900, margin: 0, color: '#C8ECFA', textShadow: '0 2px 6px rgba(0,20,40,.85)' }}>
          Diamantnivån!
        </h2>
        <p style={{ color: 'var(--ink)', fontWeight: 700, margin: 0, lineHeight: 1.5 }}>
          Snyggt jobbat — du har klarat <b>{moment.title}</b>! Nu öppnas <b>diamantnivån</b>: de allra klurigaste
          uppgifterna, för dig som vill utmana dig själv lite extra. Ingen klocka, och fel gör ingenting.
          Klara {STAR_CORRECT_TO_WIN} av {STAR_TASK_COUNT} så är diamanten din!
        </p>
        <button className="btn btn-primary" onClick={onStart}>Jag är redo ▶</button>
      </div>
    </div>
  )
}

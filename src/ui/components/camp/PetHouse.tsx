import { useEffect, useRef, useState } from 'react'
import type { CampItemInstance, CampPet, PetCareActivity, PetStage } from '../../../domain/pet-home'
import { PET_STAGE_NAMES, petSpecies } from '../../../domain/pet-home'
import { CAMP_CATALOG, CAMP_POINTS, campPoint, catalogItem } from '../../../domain/camp'
import { worldById } from '../../../domain/worlds'
import { PetSounds, type PetSoundKind } from '../../pet-sounds'
import { PetSprite, type PetAction } from './PetSprite'
import { TIME_MACHINE_SAND, campIcon, campImage, itemImage } from './campArt'
import { DEN_ART_READY, DenScene } from './DenScene'
import { TreatBowl } from './TreatBowl'

/* Lyan som lekscen: EN skärm utan scroll, med vännen stor mitt i rummet och
   allt man kan göra som saker i rummet — inte knappar i en panel under.
   (Förr låg rummet överst och knapparna under, så på iPaden såg barnet
   antingen djuret eller knapparna; förälderns test okt 2026.)

   Man rör vid vännen direkt: tryck = en reaktion, stryk med fingret = klapp
   med hjärtan där fingret är. Godbiten dras ur skålen, bollen kastas och
   hämtas, tittut är ett riktigt gömleksspel, lyktan släcker för natten.
   Allt är gratis och inget kan gå förlorat — inga behov, inga mätare som
   sjunker (princip 3). Bara lägertiden (canInteract) grindar verktygen. */

/** Vännens sovplatser i tältet, i samma ordning som bäddplatserna bed-1..4. */
const CORNERS = [
  { x: 32, y: 52, name: 'Bakre vänstra hörnet' },
  { x: 69, y: 52, name: 'Bakre högra hörnet' },
  { x: 25, y: 78, name: 'Främre vänstra hörnet' },
  { x: 75, y: 78, name: 'Främre högra hörnet' },
]
/** Lyans målade mossbäddar ligger på andra ställen än tältets hörnor. */
const DEN_SPOTS = [{ x: 37, y: 47 }, { x: 71, y: 46 }, { x: 24, y: 70 }, { x: 75, y: 70 }]
/** Vilket hörn i lyan varje vän sitter i. En vän med sovplats vid elden
    (bed-1…4) har sitt eget hörn; en som sover i gläntan — eller ännu inte
    valt — får första lediga, så två vänner aldrig hamnar i samma hörn. */
function denCorners(pets: readonly CampPet[]): Map<string, number> {
  const own = (pet: CampPet): number => {
    const i = Number(pet.bedPoint?.replace('bed-', '')) - 1
    return i >= 0 && i < CORNERS.length ? i : -1
  }
  const out = new Map<string, number>()
  const used = new Set<number>()
  for (const pet of pets) { const i = own(pet); if (i >= 0 && !used.has(i)) { out.set(pet.id, i); used.add(i) } }
  for (const pet of pets) {
    if (out.has(pet.id)) continue
    const free = CORNERS.findIndex((_, i) => !used.has(i))
    out.set(pet.id, Math.max(free, 0)); used.add(Math.max(free, 0))
  }
  return out
}

/** Vännens plats mitt i rummet (fötterna), i procent av scenen. */
const HOME = { x: 50, y: 82 }
/** Vännen är 40 % av scenens höjd — hjärtan stiger från huvudet. */
const PET_HEIGHT = 40
/** Bollens viloplats i rummets nederkant. */
const BALL_HOME = { x: 36, y: 93 }
/** Den målade lekbollen (ChatGPT-leveransen okt 2026). */
const BALL_ART = { backgroundImage: `url(${campImage('den-toy-ball')})` }
/** Tittutens målade gömställen. peekTop = var vännens huvud börjar
    (procent av gömställets ruta) så att bara öronen och ögonen sticker
    upp ovanför just den bildens överkant — stocken är lägre än svampen.
    Det fjärde (från runda 4) är busken spegelvänd. */
const HIDE_PROPS = [
  { art: 'den-hide-mushroom', name: 'svampen', peekTop: -12, flip: false },
  { art: 'den-hide-bush', name: 'busken', peekTop: 0, flip: false },
  { art: 'den-hide-log', name: 'stocken', peekTop: 22, flip: false },
  { art: 'den-hide-bush', name: 'den andra busken', peekTop: 0, flip: true },
]
/** Platserna i rummet för tre respektive fyra gömställen. */
const HIDE_SLOTS: Record<3 | 4, { x: number; y: number }[]> = {
  3: [{ x: 17, y: 68 }, { x: 50, y: 62 }, { x: 83, y: 68 }],
  4: [{ x: 14, y: 70 }, { x: 38, y: 62 }, { x: 62, y: 62 }, { x: 86, y: 70 }],
}

/**
 * Tittut blir svårare för varje gång barnet hittar vännen (gömma-under-
 * koppar): vännen visar sig först, duckar, och sedan byter gömställena
 * plats — barnet följer rätt gömställe med blicken. Fler och snabbare
 * byten, och från runda 4 ett fjärde gömställe. Ledtråden (örat) kommer
 * först efter två fel, så det går alltid att lyckas till slut.
 */
function peekRound(round: number): { count: 3 | 4; swaps: number; swapMs: number } {
  return {
    count: round >= 4 ? 4 : 3,
    swaps: Math.min(7, round - 1),
    swapMs: Math.max(300, 780 - round * 70),
  }
}
type PeekPhase = 'show' | 'shuffle' | 'guess'

type Reaction = 'hop' | 'spin' | 'wiggle' | 'giggle' | 'purr' | 'chew' | 'stretch' | 'run' | 'love'
type Mode = 'free' | 'fetch' | 'peek'

/** Tittutens runda per vän och dag (se peekKey i komponenten). */
const PEEK_LEVELS = new Map<string, number>()

/** Vilken målad rörelse varje reaktion spelar (PetSprite: bildrutor per handling). */
const REACTION_ACTION: Record<Reaction, PetAction> = {
  hop: 'happy', spin: 'happy', wiggle: 'happy', giggle: 'happy', stretch: 'idle',
  purr: 'pet', chew: 'eat', run: 'play', love: 'happy',
}

const TAP_REACTIONS: { kind: Reaction; line: (n: string) => string }[] = [
  { kind: 'hop', line: (n) => `${n} gör en glad hoppsa!` },
  { kind: 'spin', line: (n) => `${n} snurrar runt av glädje!` },
  { kind: 'wiggle', line: (n) => `${n} vickar på hela kroppen.` },
  { kind: 'giggle', line: (n) => `Hihi! ${n} är kittlig.` },
]
const PURR_LINES = [
  (n: string) => `${n} blundar och njuter av din klapp.`,
  (n: string) => `${n} lutar sig mot din hand. Ni är bästa vänner.`,
  (n: string) => `${n} kurrar nöjt.`,
]
const FEED_LINES = [
  (n: string) => `Mums! ${n} smaskar glatt.`,
  (n: string) => `${n} slickar sig om munnen. Mer?`,
  (n: string) => `${n} sparar en smula till senare.`,
]
const LOVE_LINES = [
  (n: string, t: string) => `${n} ÄLSKAR ${t}! Mums mums!`,
  (n: string, t: string) => `Wow! ${n} snurrar av glädje över ${t}.`,
  (n: string, t: string) => `${t[0].toUpperCase()}${t.slice(1)} är ${n}s favorit!`,
]
// UI-slump (vilken reaktion, var bollen landar) — påverkar aldrig motorn.
const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

const MUTE_KEY = 'pet-sounds-muted'
const readMuted = (): boolean => {
  try { return localStorage.getItem(MUTE_KEY) === 'true' } catch { return false }
}

const daysBetween = (fromIso: string, to: Date): number =>
  Math.max(1, Math.floor((to.getTime() - new Date(fromIso).getTime()) / 86_400_000) + 1)
const whenText = (iso: string | undefined, now: Date): string | undefined => {
  if (!iso) return undefined
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000)
  return days <= 0 ? 'idag' : days === 1 ? 'igår' : `för ${days} dagar sedan`
}

interface Props {
  pets: CampPet[]
  items: CampItemInstance[]
  hasTent: boolean
  /** Namnet på en leksak barnet äger — nämns i minnesboken. */
  toyName?: string
  canInteract: boolean
  /** Vännens tillväxtstadium (räknas ur barnets lärande i engine/pet-home). */
  stageOf(pet: CampPet): PetStage
  /** Åldern vännen faktiskt vuxit till (tidsmaskinen når aldrig längre). */
  realStageOf(pet: CampPet): PetStage
  /** Tidsmaskinen köpt i handelsboden. */
  timeMachine: boolean
  onTimeTravel(petId: string, stage: PetStage): void
  onCare(petId: string, activity: PetCareActivity): void
  /** Ny längsta tittut med vännen (sparas bara när den slås). */
  onPeekBest(petId: string, round: number): void
  /** Behärskade moment kvar tills vännen växer — null när den är fullvuxen. */
  growthLeftOf(pet: CampPet): number | null
  onRename(petId: string, name: string): void
  onBed(petId: string, point: string): void
  onPacking(): void
}

export function PetHouse({ pets, items, hasTent, toyName, canInteract, stageOf, realStageOf, timeMachine, onTimeTravel, onCare, onPeekBest, growthLeftOf, onRename, onBed, onPacking }: Props) {
  const [selectedId, setSelectedId] = useState(pets[0]?.id)
  const [mode, setMode] = useState<Mode>('free')
  const [reaction, setReaction] = useState<{ kind: Reaction; key: number } | null>(null)
  const [bubble, setBubble] = useState('')
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([])
  const [mums, setMums] = useState(0)
  const [mumsText, setMumsText] = useState('Mums!')
  const [sparkle, setSparkle] = useState(0)
  const [petPos, setPetPos] = useState(HOME)
  const [lean, setLean] = useState(0)
  const [ball, setBall] = useState<{ x: number; y: number; phase: 'home' | 'drag' | 'fly' | 'carried' | 'return' }>(
    { ...BALL_HOME, phase: 'home' })
  const [peek, setPeek] = useState<{
    round: number; count: 3 | 4; slotOf: number[]; petProp: number; swapMs: number
    wrong: number[]; found: boolean; phase: PeekPhase
  } | null>(null)
  // Varje ny lek får en egen token, så att väntande byten från en avbruten
  // lek aldrig rör den nya.
  const peekToken = useRef(0)
  const [bookOpen, setBookOpen] = useState(false)
  const [timeOpen, setTimeOpen] = useState(false)
  const [warp, setWarp] = useState(0)
  // Tidsresan: sandglaset dyker upp och vänds innan vännen byter ålder.
  const [hourglass, setHourglass] = useState(0)
  const [muted, setMuted] = useState(readMuted)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')

  const sceneRef = useRef<HTMLDivElement>(null)
  const petRef = useRef<HTMLDivElement>(null)
  const sounds = useRef<PetSounds | null>(null)
  const timers = useRef<number[]>([])
  const heartId = useRef(0)
  const lastPetCare = useRef(0)
  const stroke = useRef<{ x: number; y: number; dist: number; lastHeart: number; counted: boolean; id: number } | null>(null)
  const throwing = useRef<{ id: number; samples: { x: number; y: number; t: number }[]; moved: number } | null>(null)

  const later = (fn: () => void, ms: number): void => { timers.current.push(window.setTimeout(fn, ms)) }

  // Tysta lätena när appen göms; städa timers och ljud när stationen stängs.
  useEffect(() => {
    const quiet = (): void => { if (document.hidden) sounds.current?.stop() }
    document.addEventListener('visibilitychange', quiet)
    return () => {
      document.removeEventListener('visibilitychange', quiet)
      timers.current.forEach((t) => window.clearTimeout(t))
      sounds.current?.dispose()
      sounds.current = null
    }
  }, [])

  const pet = pets.find((p) => p.id === selectedId) ?? pets[0]
  const resting = pet?.care?.resting ?? false
  // Rundan barnet nått i tittut med just den här vännen I DAG — leken
  // fortsätter där även om barnet går ut ur lyan och kommer tillbaka (förr
  // nollställdes den varje gång). Flyktigt minne; rekordet sparas på vännen.
  const peekKey = `${pet?.id ?? ''}|${new Date().toISOString().slice(0, 10)}`
  const peekLevel = PEEK_LEVELS.get(peekKey) ?? 1
  const setPeekLevel = (round: number): void => {
    PEEK_LEVELS.set(peekKey, round)
    if (pet && round > (pet.peekBest ?? 1)) onPeekBest(pet.id, round)
  }
  const free = mode === 'free'

  // Vännen lever även när barnet inte gör något: kliar sig, sträcker på sig.
  useEffect(() => {
    if (!pet || resting || !free) return
    const t = window.setInterval(() => {
      setReaction((cur) => cur ?? { kind: Math.random() < 0.5 ? 'stretch' : 'wiggle', key: Date.now() })
    }, 7000)
    return () => window.clearInterval(t)
  }, [pet, resting, free])

  // En reaktion är en kort animation; nästa kan börja när den är klar.
  useEffect(() => {
    if (!reaction) return
    const t = window.setTimeout(() => setReaction(null), reaction.kind === 'love' ? 2200 : reaction.kind === 'chew' ? 1400 : 1000)
    return () => window.clearTimeout(t)
  }, [reaction])

  if (!pet) return null

  // Köpt favoritgodis för den här vännens art, i godisskålen.
  const treats = CAMP_CATALOG.filter((item) => item.kind === 'treat'
    && item.unlock.kind === 'pet-species' && item.unlock.species === pet.species
    && items.some((owned) => owned.itemId === item.id))
    .map((item) => ({ id: item.id, img: itemImage(item), name: item.name }))

  const say = (text: string): void => setBubble(text)
  // Ny reaktion: töm klassen en bildruta först så att samma animation kan
  // starta om. (En ny React-nyckel på kroppen lämnade ibland kvar den gamla
  // noden — två vänner syntes samtidigt.)
  const react = (kind: Reaction): void => {
    setReaction(null)
    requestAnimationFrame(() => setReaction({ kind, key: Date.now() }))
  }
  const sound = (kind: PetSoundKind = 'happy'): void => {
    if (muted) return
    sounds.current ??= new PetSounds()
    sounds.current.play(pet.species, kind)
  }
  /** Spara omsorgen i barnets läger. Klapp sparas högst var 1,5 s — ett
      strykande finger ska inte bli tjugo sparningar (och synkrundor). */
  const care = (activity: PetCareActivity): void => {
    if (!canInteract) return
    if (activity === 'pet') {
      if (Date.now() - lastPetCare.current < 1500) return
      lastPetCare.current = Date.now()
    }
    onCare(pet.id, activity)
  }

  /** Klientkoordinater → procent av scenen. */
  const toScene = (clientX: number, clientY: number): { x: number; y: number } => {
    const r = sceneRef.current?.getBoundingClientRect()
    if (!r) return { x: 50, y: 50 }
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 }
  }
  const addHeart = (x: number, y: number): void => {
    const id = ++heartId.current
    setHearts((h) => [...h.slice(-14), { id, x, y }])
    later(() => setHearts((h) => h.filter((v) => v.id !== id)), 1300)
  }
  const heartBurst = (at = petPos, count = 5): void => {
    const spread = count > 5 ? 26 : 16
    for (let i = 0; i < count; i++) later(() => addHeart(at.x - spread / 2 + Math.random() * spread, at.y - PET_HEIGHT * 0.7), i * 110)
  }

  /* ---------- Röra vid vännen: tryck och stryk ---------- */

  const onPetDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!free) return
    e.currentTarget.setPointerCapture(e.pointerId)
    stroke.current = { x: e.clientX, y: e.clientY, dist: 0, lastHeart: 0, counted: false, id: e.pointerId }
  }
  const onPetMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const s = stroke.current
    if (!s || s.id !== e.pointerId || resting) return
    s.dist += Math.hypot(e.clientX - s.x, e.clientY - s.y)
    s.x = e.clientX
    s.y = e.clientY
    if (s.dist - s.lastHeart > 45) {
      s.lastHeart = s.dist
      const p = toScene(e.clientX, e.clientY)
      addHeart(p.x, p.y)
    }
    // Ett riktigt drag med fingret (inte ett darr) blir ett klapp.
    if (!s.counted && s.dist > 160) {
      s.counted = true
      react('purr')
      say(pick(PURR_LINES)(pet.name))
      sound('pet')
      care('pet')
    }
  }
  const onPetUp = (e: React.PointerEvent<HTMLDivElement>): void => {
    const s = stroke.current
    if (!s || s.id !== e.pointerId) return
    stroke.current = null
    if (s.dist > 10) return
    if (resting) { say(canInteract ? `Shh … ${pet.name} sover. Tryck på lyktan för att väcka.` : `Shh … ${pet.name} sover. Efter mattetiden kan du väcka ${pet.name} med lyktan.`); return }
    const r = pick(TAP_REACTIONS)
    react(r.kind)
    say(canInteract ? r.line(pet.name) : `${pet.name} vinkar. När dagens mattetid är klar kan ni leka mer!`)
    if (canInteract) { sound(); heartBurst(); care('pet') }
  }

  /* ---------- Godbiten ---------- */

  const feed = (treat: { name: string; special: boolean }): void => {
    care('feed')
    setMums(Date.now())
    if (treat.special) {
      // Favoritgodiset (köpt i boden): vännens STÖRSTA reaktion — ett
      // glädjeskutt med snurr och glöd, en hjärtregn, gnistor och det
      // största lätet. Samma omsorg som vanligt godis (inget mätbart,
      // ingen mätare) — bara roligare att ge.
      setMumsText('Favorit!')
      react('love')
      sound('love')
      heartBurst(petPos, 12)
      setSparkle(Date.now())
      say(pick(LOVE_LINES)(pet.name, treat.name.toLowerCase()))
    } else {
      setMumsText('Mums!')
      react('chew')
      sound('eat')
      say(pick(FEED_LINES)(pet.name))
    }
  }

  /* ---------- Bollen: dra och släpp, vännen hämtar ---------- */

  const ballReady = canInteract && free && !resting && ball.phase === 'home'
  const onBallDown = (e: React.PointerEvent<HTMLButtonElement>): void => {
    if (!ballReady) return
    e.currentTarget.setPointerCapture(e.pointerId)
    throwing.current = { id: e.pointerId, samples: [{ x: e.clientX, y: e.clientY, t: performance.now() }], moved: 0 }
  }
  const onBallMove = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const t = throwing.current
    if (!t || t.id !== e.pointerId) return
    const last = t.samples[t.samples.length - 1]
    t.moved += Math.hypot(e.clientX - last.x, e.clientY - last.y)
    t.samples = [...t.samples.slice(-4), { x: e.clientX, y: e.clientY, t: performance.now() }]
    if (t.moved > 8) setBall({ ...toScene(e.clientX, e.clientY), phase: 'drag' })
  }
  const onBallUp = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const t = throwing.current
    if (!t || t.id !== e.pointerId) return
    throwing.current = null
    let land: { x: number; y: number }
    if (t.moved <= 8) {
      // Ett tryck kastar bollen själv, åt ett slumpat håll.
      land = { x: 20 + Math.random() * 60, y: 70 + Math.random() * 14 }
    } else {
      // Kastets fart avgör hur långt bollen rullar — men den stannar på golvet.
      const a = t.samples[0]
      const b = t.samples[t.samples.length - 1]
      const dt = Math.max(16, b.t - a.t)
      const end = toScene(b.x + ((b.x - a.x) / dt) * 260, b.y + ((b.y - a.y) / dt) * 260)
      land = { x: Math.min(90, Math.max(10, end.x)), y: Math.min(88, Math.max(64, end.y)) }
    }
    fetchBall(land)
  }
  const fetchBall = (land: { x: number; y: number }): void => {
    setMode('fetch')
    setBall({ ...land, phase: 'fly' })
    say(`${pet.name} springer efter bollen!`)
    later(() => { react('run'); setPetPos({ x: land.x, y: Math.min(94, land.y + 4) }) }, 550)
    later(() => { setBall((b) => ({ ...b, phase: 'carried' })); setPetPos(HOME) }, 1450)
    later(() => {
      setBall({ ...BALL_HOME, phase: 'return' })
      react('hop')
      say(`${pet.name} kommer tillbaka med bollen. Igen!`)
      sound('play')
      heartBurst(HOME)
      care('play')
    }, 2350)
    later(() => { setBall({ ...BALL_HOME, phase: 'home' }); setMode('free') }, 2800)
  }

  /* ---------- Tittut: vännen gömmer sig, barnet letar ---------- */

  const runPeekRound = (round: number): void => {
    const token = ++peekToken.current
    const alive = (): boolean => peekToken.current === token
    const { count, swaps, swapMs } = peekRound(round)
    const petProp = Math.floor(Math.random() * count)
    setMode('peek')
    setPetPos(HOME)
    setPeek({ round, count, slotOf: Array.from({ length: count }, (_, i) => i), petProp, swapMs, wrong: [], found: false, phase: 'show' })
    say(round === 1
      ? `${pet.name} gömmer sig! Titta noga var.`
      : round === 4 ? 'Nu blir det fyra gömställen. Titta noga!'
      : `Svårare nu! Följ ${pet.name} med blicken.`)
    // Vännen visar sig en stund, duckar — och sedan byter gömställena plats.
    later(() => { if (alive()) setPeek((p) => p && { ...p, phase: swaps > 0 ? 'shuffle' : 'guess' }) }, 1500)
    for (let k = 0; k < swaps; k++) {
      later(() => {
        if (!alive()) return
        setPeek((p) => {
          if (!p) return p
          const a = Math.floor(Math.random() * p.count)
          const b = (a + 1 + Math.floor(Math.random() * (p.count - 1))) % p.count
          const slotOf = [...p.slotOf]
          ;[slotOf[a], slotOf[b]] = [slotOf[b], slotOf[a]]
          return { ...p, slotOf }
        })
      }, 1500 + 250 + k * (swapMs + 90))
    }
    if (swaps > 0) {
      later(() => {
        if (!alive()) return
        setPeek((p) => p && { ...p, phase: 'guess' })
        say(`Var är ${pet.name}?`)
      }, 1500 + 250 + swaps * (swapMs + 90) + 150)
    }
  }
  const startPeek = (): void => {
    if (!canInteract || !free || resting) return
    runPeekRound(peekLevel)
  }
  const guess = (i: number): void => {
    if (!peek || peek.found || peek.phase !== 'guess') return
    if (i !== peek.petProp) {
      const wrong = [...peek.wrong, i]
      setPeek({ ...peek, wrong })
      say(wrong.length >= 2
        ? `Titta — där kikar ${pet.name} fram!`
        : pick(['Inte här … kanske där?', 'Hmm, tomt! Leta vidare.', `Där var inte ${pet.name}. Titta noga!`]))
      return
    }
    setPeek({ ...peek, found: true })
    const s = HIDE_SLOTS[peek.count][peek.slotOf[i]]
    // Vännen hoppar fram FRAMFÖR gömstället (lägre i rummet = närmare barnet).
    const found = { x: s.x, y: Math.min(94, s.y + 14) }
    setPetPos(found)
    react('hop')
    // Hittad på första försöket → nästa runda blir svårare. Annars samma igen.
    const next = peek.wrong.length === 0 ? peek.round + 1 : peek.round
    say(peek.wrong.length === 0
      ? `Tittut! Du hittade ${pet.name} direkt! Nästa gång blir det svårare.`
      : `Tittut! Du hittade ${pet.name}!`)
    sound('play')
    heartBurst(found)
    care('play')
    setPeekLevel(next)
    const token = peekToken.current
    later(() => { if (peekToken.current === token) runPeekRound(next) }, 2200)
  }
  const stopPeek = (): void => { peekToken.current++; setPeek(null); setMode('free'); setPetPos(HOME); say('') }

  /* ---------- Lyktan: godnatt och god morgon ---------- */

  const toggleNight = (): void => {
    if (!canInteract || !free) return
    if (resting) {
      onCare(pet.id, 'wake')
      react('stretch')
      say(`${pet.name} vaknar, sträcker på sig och är glad att se dig.`)
      sound('wake')
    } else {
      onCare(pet.id, 'rest')
      sounds.current?.stop()
      say(`Godnatt, ${pet.name}. Sov gott.`)
    }
  }

  /* ---------- Tidsmaskinen ---------- */

  const travel = (stage: PetStage): void => {
    if (!canInteract) return
    const real = realStageOf(pet)
    setTimeOpen(false)
    if (stage === stageOf(pet) || hourglass) return
    const arrive = (): void => {
      onTimeTravel(pet.id, stage)
      setWarp(Date.now())
      sound('wake')
      say(stage === real
        ? `${pet.name} är tillbaka i nutid!`
        : `Nu är ${pet.name} ${PET_STAGE_NAMES[stage].toLowerCase()} igen!`)
    }
    // Utan rörelse (prefers-reduced-motion): bytet direkt, inget snurr.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { arrive(); return }
    // Sanden rinner ut och glaset vänds — då förstår barnet att det är
    // tiden som snurrar, inte vännen som byts ut. Vännen byter ålder när
    // glaset har vänt (tiderna följer .den-hourglass i camp.css).
    setHourglass(Date.now())
    say('Tidsmaskinen surrar … sanden rinner!')
    later(() => say('… och glaset vänder!'), 1000)
    later(arrive, 1650)
    later(() => setHourglass(0), 2400)
  }

  const toggleSound = (): void => {
    const next = !muted
    setMuted(next)
    if (next) sounds.current?.stop()
    try { localStorage.setItem(MUTE_KEY, String(next)) } catch { /* frivillig inställning */ }
  }
  const select = (p: CampPet): void => {
    if (!free) return
    setSelectedId(p.id)
    setEditing(false)
    react('hop')
    say(`${p.name} kommer fram till dig!`)
  }

  // Vännen vänder sig lite mot fingret när barnet rör sig i rummet.
  const onSceneMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!free || resting) return
    const p = toScene(e.clientX, e.clientY)
    setLean(Math.max(-1, Math.min(1, (p.x - petPos.x) / 30)))
  }

  const now = new Date()
  const growthLeft = growthLeftOf(pet)
  const days = daysBetween(pet.foundAt, now)
  const memories = [
    `Ni har varit vänner i ${days} ${days === 1 ? 'dag' : 'dagar'}.`,
    `Ni hittade varandra i ${worldById(pet.foundInWorldId).name}.`,
    pet.care?.lastPlayedAt && `Senaste leken: ${whenText(pet.care.lastPlayedAt, now)}.`,
    pet.care?.lastFedAt && `Senaste godbiten: ${whenText(pet.care.lastFedAt, now)}.`,
    toyName && `Älsklingsleksak: ${toyName.toLowerCase()}.`,
    (pet.peekBest ?? 1) > 1 && `Längsta tittut: runda ${pet.peekBest}.`,
    // Lärandet driver lägret: säg det rakt ut.
    growthLeft !== null && `${pet.name} växer när du har lärt dig ${growthLeft} ${growthLeft === 1 ? 'sak' : 'saker'} till på kartan.`,
  ].filter((m): m is string => Boolean(m))

  const hint = !canInteract
    ? 'Vännerna vilar. När dagens mattetid är klar kan ni leka igen.'
    : resting ? `${pet.name} sover. Tryck på lyktan för att väcka.`
    : 'Tryck på din vän eller stryk med fingret. Dra en godbit, kasta bollen, lek tittut!'
  const hiding = mode === 'peek' && peek !== null && !peek.found

  return (
    <section className="den-stage" aria-label={`Lyan med ${pet.name}`}>
      <div
        ref={sceneRef}
        className={`den-scene${resting ? ' den-scene--night' : ''}`}
        onPointerMove={onSceneMove}
      >
        {hasTent || DEN_ART_READY ? (
          <img
            className="den-backdrop"
            src={campImage(hasTent ? 'pet-tent-interior-v1' : 'pet-den-interior-v1')}
            alt={hasTent ? 'Ett ombonat husdjurstält med lyktor och fyra sovhörnor' : 'En mysig lya under trädrötterna'}
            draggable={false}
          />
        ) : <DenScene />}
        <div className="den-night" aria-hidden="true" />

        {/* Den valda vännens egen bädd står kvar på sin plats medan vännen
            leker framme i rummet — förr ritades bara de ANDRAS bäddar, så med
            en enda vän syntes köpet aldrig här (granskning dec 2026). */}
        {(() => {
          const index = denCorners(pets).get(pet.id) ?? 0
          const spot = hasTent ? CORNERS[index] : DEN_SPOTS[index]
          const owned = items.find((item) => item.point === (pet.bedPoint ?? 'bed-1'))
          const bed = owned && catalogItem(owned.itemId)
          if (bed?.kind !== 'bed') return null
          return (
            <div className={`den-friend${index > 1 ? ' den-friend--front' : ''}`} aria-hidden="true"
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, pointerEvents: 'none' }}>
              <img className="den-friend__bed" src={itemImage(bed)} alt="" draggable={false} />
            </div>
          )
        })()}

        {/* De andra vännerna sitter på sina bäddar i bakgrunden. */}
        {pets.filter((p) => p.id !== pet.id).slice(0, 3).map((p, i) => {
          const index = denCorners(pets).get(p.id) ?? i + 1
          const spot = hasTent ? CORNERS[index] : DEN_SPOTS[index]
          const owned = items.find((item) => item.point === (p.bedPoint ?? `bed-${i + 1}`))
          const bed = owned && catalogItem(owned.itemId)
          return (
            <button
              key={p.id}
              className={`den-friend${index > 1 ? ' den-friend--front' : ''}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              aria-label={`Lek med ${p.name}`}
              disabled={!free}
              onClick={() => select(p)}
            >
              {bed?.kind === 'bed' && <img className="den-friend__bed" src={itemImage(bed)} alt="" draggable={false} />}
              <PetSprite species={p.species} stage={stageOf(p)} resting={p.care?.resting} />
            </button>
          )
        })}

        {/* Tittutens gömställen syns bara under leken. */}
        {mode === 'peek' && peek && HIDE_PROPS.slice(0, peek.count).map((s, i) => {
          const here = i === peek.petProp
          const slot = HIDE_SLOTS[peek.count][peek.slotOf[i]]
          // Vännen syns bara medan den gömmer sig, och som ledtråd efter två fel.
          const peeking = here && !peek.found && (peek.phase === 'show' || peek.wrong.length >= 2)
          return (
            <button
              key={`${s.art}-${i}`}
              className={`den-hide${peek.wrong.includes(i) ? ' den-hide--empty' : ''}${peeking && peek.phase === 'guess' ? ' den-hide--hint' : ''}`}
              style={{ left: `${slot.x}%`, top: `${slot.y}%`, '--swap-ms': `${peek.swapMs}ms` } as React.CSSProperties}
              aria-label={`Titta bakom ${s.name}`}
              onClick={() => guess(i)}
              disabled={peek.found || peek.phase !== 'guess'}
            >
              {peeking && (
                <span className="den-hide__peeker" style={{ top: `${s.peekTop}%` }}><PetSprite species={pet.species} stage={stageOf(pet)} /></span>
              )}
              <img className={`den-hide__prop${s.flip ? ' den-hide__prop--flip' : ''}`} src={campImage(s.art)} alt="" draggable={false} />
            </button>
          )
        })}

        <div
          ref={petRef}
          className={`den-pet${hiding ? ' den-pet--hidden' : ''}${mode === 'fetch' ? ' den-pet--running' : ''}${peek?.found ? ' den-pet--found' : ''}`}
          style={{ left: `${petPos.x}%`, top: `${petPos.y}%`, '--lean': `${lean * 5}deg` } as React.CSSProperties}
          role="button"
          tabIndex={0}
          aria-label={`Klappa ${pet.name}`}
          onPointerDown={onPetDown}
          onPointerMove={onPetMove}
          onPointerUp={onPetUp}
          onPointerCancel={() => { stroke.current = null }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && free && !resting && canInteract) {
              e.preventDefault()
              react('hop'); say(pick(PURR_LINES)(pet.name)); sound('pet'); heartBurst(); care('pet')
            }
          }}
        >
          {warp > 0 && <span key={warp} className="den-warp" aria-hidden="true" />}
          {hourglass > 0 && (
            <span key={hourglass} className="den-hourglass" aria-hidden="true">
              <span className="den-hourglass__sand" style={{ backgroundImage: `url(${TIME_MACHINE_SAND})` }} />
            </span>
          )}
          <div className={`den-pet__body${reaction ? ` den-pet__body--${reaction.kind}` : ''}${warp > 0 ? ' den-pet__body--warped' : ''}${hourglass > 0 && warp < hourglass ? ' den-pet__body--away' : ''}`}>
            <PetSprite species={pet.species} stage={stageOf(pet)} action={reaction ? REACTION_ACTION[reaction.kind] : mode === 'fetch' ? 'play' : 'idle'} resting={resting} />
          </div>
          {mums > 0 && <span key={mums} className="den-mums" aria-hidden="true"><b>{mumsText}</b><i /><i /><i /></span>}
          {sparkle > 0 && (
            <span key={sparkle} className="den-sparkle" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--a': `${i * 36}deg` } as React.CSSProperties}>✦</i>)}
            </span>
          )}
          {resting && <span className="den-zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>}
          {ball.phase === 'carried' && <span className="den-ball den-ball--carried" style={BALL_ART} aria-hidden="true" />}
        </div>

        {hearts.map((h) => (
          <span key={h.id} className="den-heart" style={{ left: `${h.x}%`, top: `${h.y}%` }} aria-hidden="true">♥</span>
        ))}

        {/* Övre raden: vem man leker med, minnesboken och ljudet. */}
        <div className="den-hud">
          <div className="den-hud__friends">
            {pets.length > 1
              ? pets.map((p) => (
                <button key={p.id} className="den-pill" aria-pressed={p.id === pet.id} disabled={!free} onClick={() => select(p)}>{p.name}</button>
              ))
              : <span className="den-pill den-pill--name">{pet.name}</span>}
          </div>
          <div className="den-hud__tools">
            {timeMachine && (
              <button className="den-pill" disabled={!free || !canInteract} onClick={() => setTimeOpen(true)} aria-label="Tidsmaskinen">
                <img className="den-icon" src={itemImage(catalogItem('time-machine')!)} alt="" />
              </button>
            )}
            <button className="den-pill" onClick={() => setBookOpen(true)} aria-label={`Minnesboken om ${pet.name}`}><img className="den-icon" src={campIcon('icon-memory-book')} alt="" /></button>
            <button className="den-pill" aria-pressed={muted} onClick={toggleSound} aria-label={muted ? 'Slå på ljudet' : 'Stäng av ljudet'}>
              <img className="den-icon" src={campIcon(muted ? 'icon-sound-off' : 'icon-sound-on')} alt="" />
            </button>
          </div>
        </div>

        <p className="den-bubble" role="status">{bubble || hint}</p>

        {/* Sakerna i rummet: skål, boll, tittut och lykta. */}
        <div className="den-prop den-prop--bowl">
          <TreatBowl
            key={pet.id}
            species={pet.species}
            petName={pet.name}
            extras={treats}
            targetRef={petRef}
            disabled={!canInteract || resting || !free}
            onFeed={feed}
          />
        </div>
        <button
          className={`den-ball den-ball--${ball.phase}${ballReady ? ' den-ball--ready' : ''}`}
          style={{ ...BALL_ART, left: `${ball.x}%`, top: `${ball.y}%`, visibility: ball.phase === 'carried' ? 'hidden' : undefined }}
          aria-label={`Kasta bollen till ${pet.name}`}
          disabled={!ballReady}
          onPointerDown={onBallDown}
          onPointerMove={onBallMove}
          onPointerUp={onBallUp}
          onPointerCancel={() => { throwing.current = null; setBall({ ...BALL_HOME, phase: 'home' }) }}
          onClick={(e) => { if (e.detail === 0 && ballReady) fetchBall({ x: 30 + Math.random() * 40, y: 74 }) }}
        />
        <span className="den-prop-label den-prop-label--ball" aria-hidden="true">Kasta</span>
        <button
          className="den-prop den-prop--peek"
          aria-pressed={mode === 'peek'}
          disabled={!canInteract || resting || (mode !== 'free' && mode !== 'peek')}
          onClick={mode === 'peek' ? stopPeek : startPeek}
        >
          <img className="den-prop__icon" src={campIcon('icon-peekaboo')} alt="" draggable={false} />
          <small>{mode === 'peek' ? 'Sluta leka' : 'Tittut'}</small>
        </button>
        <button
          className="den-prop den-prop--lantern"
          aria-pressed={resting}
          disabled={!canInteract || !free}
          onClick={toggleNight}
        >
          <img className="den-prop__icon" src={campIcon(resting ? 'icon-lantern-moon' : 'icon-lantern-lit')} alt="" draggable={false} />
          <small>{resting ? 'Väck' : 'Godnatt'}</small>
        </button>

        {timeOpen && (
          <div className="den-time" role="dialog" aria-label="Tidsmaskinen" onClick={() => setTimeOpen(false)}>
            <div className="den-time__card" onClick={(e) => e.stopPropagation()}>
              <h3>⏳ Tidsmaskinen</h3>
              <p>Vilken ålder vill du se {pet.name} i? Du kan alltid åka tillbaka till nu.</p>
              <div className="den-time__ages">
                {([1, 2, 3, 4] as PetStage[]).map((st) => {
                  const real = realStageOf(pet)
                  const reached = st <= real
                  const current = st === stageOf(pet)
                  return (
                    <button key={st} type="button" disabled={!reached} aria-pressed={current} onClick={() => travel(st)}>
                      <span className="den-time__pic"><PetSprite species={pet.species} stage={st} /></span>
                      <b>{PET_STAGE_NAMES[st]}</b>
                      <small>{!reached ? '🔒 växer med dig' : st === real ? 'nu' : current ? 'visas nu' : ''}</small>
                    </button>
                  )
                })}
              </div>
              <button type="button" className="chip" onClick={() => setTimeOpen(false)}>Stäng</button>
            </div>
          </div>
        )}
        {bookOpen && (
          <div className="den-book" role="dialog" aria-label={`Minnesboken om ${pet.name}`}>
            <div className="den-book__card">
              <span className="camp-eyebrow">Minnesboken</span>
              <h3 className="display">{pet.name}</h3>
              <p>{petSpecies(pet.species).name} från {worldById(pet.foundInWorldId).name} · {PET_STAGE_NAMES[stageOf(pet)]}</p>
              <ul>{memories.map((m) => <li key={m}>{m}</li>)}</ul>
              {editing ? (
                <form onSubmit={(e) => {
                  e.preventDefault()
                  if (canInteract && name.trim()) { onRename(pet.id, name); setEditing(false) }
                }}>
                  <label>Nytt namn<input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></label>
                  <button className="chip" disabled={!canInteract || !name.trim()}>Spara namn</button>
                  <button className="chip" type="button" onClick={() => setEditing(false)}>Avbryt</button>
                </form>
              ) : (
                <button className="chip" disabled={!canInteract} onClick={() => { setName(pet.name); setEditing(true) }}>Byt namn</button>
              )}
              <label>
                Sovplats
                <select value={pet.bedPoint ?? 'bed-1'} disabled={!canInteract} onChange={(e) => onBed(pet.id, e.target.value)}>
                  {/* Samma namn som vid elden — förr hette platserna olika här och där. */}
                  {CAMP_POINTS.filter((point) => point.kind === 'bed').map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}
                </select>
              </label>
              <p className="den-book__note">Här sover {pet.name} i lägret{campPoint(pet.bedPoint) ? `: ${campPoint(pet.bedPoint)!.name.toLowerCase()}` : ''}. Bädden du ställer där syns också i lyan.</p>
              <div className="den-book__actions">
                <button className="chip" onClick={onPacking}>Välj bädd i packningen</button>
                <button className="btn btn-primary" onClick={() => { setBookOpen(false); setEditing(false) }}>Stäng</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

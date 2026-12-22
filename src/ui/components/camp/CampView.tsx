import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ChildProfile } from '../../../domain/types'
import type { CampPet } from '../../../domain/pet-home'
import { CAMP_POINTS, campPoint, campWeather, catalogItem, ownsCampItem, type CampCatalogItem } from '../../../domain/camp'
import { giftById, type WorldGift } from '../../../domain/world-gifts'
import { CampHero } from './CampHero'
import { PetSprite } from './PetSprite'
import { displayStage } from '../../../engine/pet-home'
import { campImage, giftImage, itemImage } from './campArt'
import { sfx } from '../../../sound'
import { campSeason } from '../../../domain/seasons'
import { GIFTS_OUT_MAX, shownGifts, type CampAction } from '../../../engine/camp'
import { campDay, testAllGifts } from '../../campDay'
import { GiftShelter } from './GiftShelter'
import { CampSeasonItems, CampSeasonSky, SnowmanChoices } from './CampSeasonLayer'

/* Lägervyn: den målade kvällsscenen med elden, vännerna, hjälten och de
   saker barnet ställt fram. Allt interaktivt ligger som knappar ovanpå
   bilden i procentkoordinater (CAMP_POINTS), så scenen skalar med iPadens
   bredd. Text på bilden sitter alltid på egna mörka plattor — lägerbilden
   går från eldsken till nattsvart (CLAUDE.md: garanterad kontrast). */

interface Props {
  child: ChildProfile
  canInteract: boolean
  /** Föremålet som just flyttas (instans-id), eller tom sträng. */
  placingId: string
  /** Vara som provas i handelsboden — visas som skiss på första lediga plats. */
  preview?: CampCatalogItem
  /** Rörelser pausade (barnets val eller systemets) — då vandrar ingen. */
  still?: boolean
  /** Vännen som nyss hälsade (hälsningsposen spelas en gång). */
  greetingPetId: string
  onGreet(pet: CampPet): void
  onOpenFriends(): void
  onOpenWardrobe(): void
  /** Skattkistan öppnas: barnets troféer (Trofésalen). */
  onOpenTrophies(): void
  onStartPlacing(instanceId: string): void
  onPlace(point?: string): void
  onMessage(text: string): void
  /** Lägrets ändringar (här: snögubben) — går via engine/camp. */
  onChange(action: CampAction): void
}

const FIREFLIES = Array.from({ length: 9 }, (_, i) => i)

/** Gömställen vid elden — lyans målade gömställen, på lediga gräsytor. */
const HIDE_SPOTS = [
  { art: 'den-hide-mushroom', name: 'svampen', x: 93, y: 97 },
  { art: 'den-hide-bush', name: 'busken', x: 7, y: 74 },
  { art: 'den-hide-log', name: 'stocken', x: 53, y: 99 },
  { art: 'den-hide-bush', name: 'busken i gläntan', x: 118, y: 66 },
] as const
/** Lediga gräsytor dit en vän kan gå på egen hand (elden och gläntan). */
const STROLL_SPOTS = [
  { x: 50, y: 68 }, { x: 112, y: 82 }, { x: 183, y: 99 }, { x: 160, y: 74 },
] as const
const GLADE_FROM = 1 // de sista ligger i gläntan
/** Banan för jage i gläntan — runt mattan, på öppet gräs. */
const CHASE_PATH = [
  { x: 112, y: 84 }, { x: 134, y: 68 }, { x: 176, y: 68 }, { x: 184, y: 98 }, { x: 120, y: 99 },
] as const
const CHASE_STEPS = 9

/** Gåvans ljud när man trycker på den (rörelsen bestäms av hur saken
    sitter i vindskyddet). Bara lek — inget sparas, inget belönas. */
const GIFT_SOUND: Record<string, 'klang' | 'klick' | 'whoosh'> = {
  'monster-vindspel': 'klang', 'diagram-snacka': 'whoosh',
  'dalen-sifferboll': 'klick', 'skogen-drakboll': 'klick', 'former-sandboll': 'klick', 'samband-spokboll': 'klick',
  'brak-honung': 'klick', 'brak-snokudde': 'klick',
}

/** Reservplatser på gräset: används bara om vindskyddets bild inte går
    att läsa (då ska gåvorna ändå gå att se och trycka på). */
const GIFT_SLOTS = [
  { x: 146, y: 50, width: 8.5 }, { x: 131, y: 56, width: 7.5 }, { x: 160, y: 56, width: 7.5 }, { x: 170, y: 66, width: 7 },
] as const

const WEATHER_LINE = {
  fireflies: 'I kväll är gläntan full av eldflugor.',
  'northern-lights': 'Titta upp! Norrskenet dansar över sjön i kväll.',
  'shooting-star': 'Håll utkik mot himlen. I kväll faller stjärnor.',
} as const

/** Redan hittade i dag (flyktigt — efter omstart får man leta igen). */
const FOUND = new Set<string>()

function dailyHide(child: ChildProfile): { key: string; petId: string; spot: (typeof HIDE_SPOTS)[number] } | undefined {
  const pets = child.petProgress.pets.slice(0, 4)
  if (pets.length === 0) return undefined
  const day = new Date().toISOString().slice(0, 10)
  let h = 0
  for (const ch of `${day}|${child.id}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return { key: `${day}|${child.id}`, petId: pets[h % pets.length].id, spot: HIDE_SPOTS[(h >>> 3) % HIDE_SPOTS.length] }
}

export function CampView(props: Props) {
  const { child, canInteract, placingId, preview, greetingPetId } = props
  const { pets, items } = child.petProgress
  const placing = items.find((i) => i.id === placingId)
  const placingItem = placing && catalogItem(placing.itemId)
  const previewPoint = preview && CAMP_POINTS.find((s) => s.kind === preview.kind && !items.some((i) => i.point === s.id))
  const tent = catalogItem('pet-tent')

  // Sakerna ska GÖRA något (granskning dec 2026: lekstocken och mattan var
  // bara bilder). Ett tryck på lekstocken får närmaste vakna vän att springa
  // dit och leka; ett tryck på mattan samlar vännerna där en stund. Flytta
  // sakerna gör man i packningen. Ren lek — inga mynt, ingen tid, inget sparas.
  // Dagens gömställe (dec 2026): lägret såg likadant ut varje dag. Nu har en
  // av vännerna gömt sig bakom svampen, busken eller stocken — olika vän och
  // ställe varje dag, bestämt av datum och barn (samma hela dagen, ingen
  // slump vid varje besök). Bara en lek: inget mynt, ingen tid, inget sparas.
  // Årstiden (Tillägg 10): vinter och jul följer datumet, lika för alla.
  // Eldflugor hör sommaren till — på vintern är den kvällen klar.
  const season = campSeason(campDay())
  const clock = campWeather(new Date().toISOString().slice(0, 10))
  const weather = season.winter && clock === 'fireflies' ? 'clear' : clock
  const [dressing, setDressing] = useState(false)
  // Lägret är dubbelt så brett som skärmen (elden + gläntan) och rullas i
  // sidled — med fingret eller med knapparna i kanten.
  const scrollRef = useRef<HTMLDivElement>(null)
  const [atGlade, setAtGlade] = useState(false)
  const pan = (toGlade: boolean): void => {
    const el = scrollRef.current
    if (!el) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: toGlade ? el.scrollWidth : 0, behavior: calm ? 'auto' : 'smooth' })
  }
  const [chestOpen, setChestOpen] = useState(false)
  const [shelterOpen, setShelterOpen] = useState(false)
  const [shelterNote, setShelterNote] = useState<string>()
  const [shelterBroken, setShelterBroken] = useState(false)
  const shelterRef = useRef<HTMLButtonElement>(null)
  const shelterCloseRef = useRef<HTMLButtonElement>(null)
  const closeShelter = (): void => { setShelterOpen(false); setShelterNote(undefined); shelterRef.current?.focus({ preventScroll: true }) }
  // Närbilden stängs med Escape, och fokus går till stängknappen och tillbaka.
  useEffect(() => {
    if (!shelterOpen) return
    shelterCloseRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') closeShelter() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelterOpen])
  const [giftAct, setGiftAct] = useState<string>()
  const giftTimer = useRef<number>()
  const playGift = (gift: WorldGift): void => {
    const sound = GIFT_SOUND[gift.id]
    if (sound) sfx[sound]()
    window.clearTimeout(giftTimer.current)
    setGiftAct(undefined)
    // Nästa bildruta, så att samma gåva kan spelas igen direkt.
    giftTimer.current = window.setTimeout(() => {
      setGiftAct(gift.id)
      giftTimer.current = window.setTimeout(() => setGiftAct(undefined), 1900)
    }, 30)
    setShelterNote(`${gift.name}. ${gift.description}`)
  }
  useEffect(() => () => window.clearTimeout(giftTimer.current), [])

  // Vännerna rör sig på egen hand (dec 2026): en av dem börjar kvällen i
  // gläntan, och då och då går någon en sväng och kommer hem igen. Utan det
  // stod gläntan tom på djur tills man tryckte på en leksak. Pausade
  // rörelser = alla sitter hemma.
  const [roam, setRoam] = useState<Record<string, number>>(() => {
    const awake = pets.slice(0, 4).filter((p) => !p.care?.resting)
    if (props.still || awake.length < 2) return {}
    const day = new Date().getDate()
    return { [awake[day % awake.length].id]: GLADE_FROM + (day % (STROLL_SPOTS.length - GLADE_FROM)) }
  })
  // Två vänner gör något TILLSAMMANS (dec 2026): jage runt gläntan eller
  // en hälsning. Inga nya bilder — de befintliga lek- och gladremsorna
  // regisseras. Händer då och då, aldrig på beställning och aldrig som
  // belöning.
  const [duo, setDuo] = useState<{ kind: 'chase' | 'greet'; a: string; b: string; step: number } | null>(null)
  const duoTimer = useRef<number>()
  const live = useRef({ pets, hidingId: '' as string | undefined, busy: false })
  useEffect(() => () => window.clearTimeout(duoTimer.current), [])
  const startDuo = (kind: 'chase' | 'greet', a: CampPet, b: CampPet): void => {
    window.clearTimeout(duoTimer.current)
    setRoam((now) => { const next = { ...now }; delete next[a.id]; delete next[b.id]; return next })
    setDuo({ kind, a: a.id, b: b.id, step: 0 })
    props.onMessage(kind === 'chase' ? `${a.name} och ${b.name} leker jage i gläntan!` : `${a.name} och ${b.name} hälsar på varandra.`)
    const last = kind === 'chase' ? CHASE_STEPS : 2
    const tick = (step: number): void => {
      if (step > last) { setDuo(null); return }
      setDuo((d) => (d ? { ...d, step } : d))
      duoTimer.current = window.setTimeout(() => tick(step + 1), kind === 'chase' ? 1150 : step === 1 ? 3600 : 1700)
    }
    duoTimer.current = window.setTimeout(() => tick(1), kind === 'chase' ? 1150 : 1700)
  }
  /** Var en vän står under en gemensam lek, eller undefined. */
  const duoSpot = (petId: string): { x: number; y: number } | undefined => {
    if (!duo || (petId !== duo.a && petId !== duo.b)) return undefined
    if (duo.kind === 'greet') return duo.step >= 2 ? undefined : { x: 150 + (petId === duo.a ? -6 : 6), y: 72 }
    if (duo.step >= CHASE_STEPS) return undefined
    // Den som jagar ligger ett steg efter.
    const i = Math.max(0, duo.step - (petId === duo.b ? 1 : 0))
    return CHASE_PATH[i % CHASE_PATH.length]
  }

  useEffect(() => {
    if (props.still) { setRoam({}); setDuo(null); window.clearTimeout(duoTimer.current); return }
    const timer = window.setInterval(() => {
      const r = Math.random()
      const free = live.current.pets.slice(0, 4).filter((p) => !p.care?.resting && p.id !== live.current.hidingId)
      if (r < 0.36 && free.length >= 2 && !live.current.busy) {
        const a = free[Math.floor(Math.random() * free.length)]
        const rest = free.filter((p) => p.id !== a.id)
        startDuo(r < 0.18 ? 'chase' : 'greet', a, rest[Math.floor(Math.random() * rest.length)])
        return
      }
      setRoam((now) => {
        const awake = pets.slice(0, 4).filter((p) => !p.care?.resting)
        if (awake.length === 0) return {}
        const pet = awake[Math.floor(Math.random() * awake.length)]
        const next = { ...now }
        if (pet.id in next) delete next[pet.id] // går hem
        else if (Object.keys(next).length < Math.max(1, awake.length - 1)) {
          const free = STROLL_SPOTS.map((_, i) => i).filter((i) => !Object.values(next).includes(i))
          next[pet.id] = free[Math.floor(Math.random() * free.length)]
        }
        return next
      })
    }, 22000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.still, pets.length])
  // Förhandsvisningen i boden: rulla dit saken skulle stå.
  useEffect(() => {
    if (previewPoint) pan(previewPoint.x > 100)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewPoint?.id])
  const [chestPick, setChestPick] = useState<string>()
  const hide = canInteract ? dailyHide(child) : undefined
  const [foundToday, setFoundToday] = useState(() => !!hide && FOUND.has(hide.key))
  const hideActive = hide && !pets.find((p) => p.id === hide.petId)?.care?.resting ? hide : undefined
  const hiding = hideActive && !foundToday ? hideActive : undefined
  // Gömstället STÅR KVAR när vännen är hittad (dec 2026): förr försvann
  // stocken när man tryckte på den, och det såg ut som ett fel.
  const hideSpot = hideActive
  useEffect(() => {
    if (hiding) props.onMessage('Någon har gömt sig i lägret i dag. Kan du hitta vem?')
    else if (season.winter && canInteract && !child.petProgress.snowman?.step) props.onMessage('Det har snöat i gläntan! Där går det att bygga en snögubbe.')
    else if (season.christmas) props.onMessage('Det är jul i lägret. Håll utkik mot himlen!')
    else if (weather !== 'clear') props.onMessage(WEATHER_LINE[weather])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [act, setAct] = useState<{ kind: 'toy' | 'rug'; pointId: string; petId?: string; toy?: string } | null>(null)
  const actTimer = useRef<number>()
  /** Vems tur det är vid varje leksak (se playWith). */
  const toyTurn = useRef<Record<string, number>>({})
  useEffect(() => () => window.clearTimeout(actTimer.current), [])
  const playWith = (kind: 'toy' | 'rug', pointId: string, itemName: string, itemId?: string): void => {
    const point = campPoint(pointId)
    // Den som gömt sig leker inte: "Mossa dansar till trumman!" utan Mossa.
    const awake = pets.slice(0, 4).filter((p) => !p.care?.resting && p.id !== live.current.hidingId)
    if (!point || awake.length === 0) { props.onMessage('Vännerna sover. Lek en annan gång!'); return }
    window.clearTimeout(actTimer.current)
    if (kind === 'toy') {
      // Vännerna TURAS OM (dec 2026): förr kom alltid den som bodde närmast,
      // så de andra gick aldrig att få till leksaken. Första trycket hämtar
      // den närmaste, nästa tryck nästa vän, och så vidare runt.
      const byDistance = [...awake].sort((a, b) => {
        const d = (p: CampPet): number => { const q = campPoint(p.bedPoint) ?? CAMP_POINTS[pets.indexOf(p)]; return Math.hypot(q.x - point.x, q.y - point.y) }
        return d(a) - d(b)
      })
      const turn = toyTurn.current[pointId] ?? 0
      toyTurn.current[pointId] = turn + 1
      const near = byDistance[turn % byDistance.length]
      setAct({ kind, pointId, petId: near.id, toy: itemId })
      // Varje leksak har sin egen lek: något att se och något att höra.
      if (itemId === 'toy-bubbles') { sfx.bubblor(); props.onMessage(`${near.name} jagar såpbubblor!`) }
      else if (itemId === 'toy-drum') { sfx.trumma(); props.onMessage(`${near.name} dansar till trumman!`) }
      else if (itemId === 'toy-pinwheel') { sfx.whoosh(); props.onMessage(`${near.name} blåser på vindsnurran!`) }
      else props.onMessage(`${near.name} leker vid ${itemName.toLowerCase()}!`)
    } else {
      setAct({ kind, pointId })
      props.onMessage(awake.length === 1 ? `${awake[0].name} myser på mattan.` : 'Alla samlas på mattan!')
    }
    actTimer.current = window.setTimeout(() => setAct(null), 5000)
  }
  /** Namnet på saken som redan står på platsen (en annan än den man flyttar). */
  const taken = (pointId: string): string | undefined => {
    const there = items.find((i) => i.point === pointId && i.id !== placingId)
    return there && catalogItem(there.itemId)?.name
  }
  const fx = act?.toy === 'toy-bubbles' ? 'bubbles' : act?.toy === 'toy-drum' ? 'drum' : undefined
  const fxPoint = fx ? campPoint(act!.pointId) : undefined
  const gifts = (child.worldGifts ?? [])
    .map(giftById)
    .filter((gift): gift is WorldGift => gift !== undefined && (gift.kind === 'camp' || gift.kind === 'pet'))
    .slice(-14)
  // I vindskyddet hänger de gåvor barnet ställt fram (engine/camp:
  // shownGifts — högst fyra, valda i kistan eller bokhörnan).
  const shown = shownGifts(child)
  const out = testAllGifts() ? gifts : shown.map(giftById).filter((gift): gift is WorldGift => gift !== undefined)
  const isOut = (id: string): boolean => shown.includes(id)

  const picked = gifts.find((g) => g.id === chestPick)
  live.current = { pets, hidingId: hiding?.petId, busy: !!duo || !!act }
  return (
    <>
      <div className="camp-scene" aria-label="Ditt läger med vänner och saker">
       <div className="camp-scroll" ref={scrollRef} onScroll={(e) => setAtGlade(e.currentTarget.scrollLeft > e.currentTarget.clientWidth / 2)}>
        <div className="camp-wide">
        <img className="camp-scene-background" src={campImage(season.background === 'summer' ? 'evening-camp-wide' : `season/season-${season.background}`)} alt={season.winter ? 'Ett snöigt läger vid en sjö i skymningen, med en glänta intill' : 'Ett läger vid en sjö i skymningen, med en glänta intill'} />
        {weather === 'northern-lights' && <div className="camp-weather camp-weather--lights" style={{ backgroundImage: `url(${campImage('weather-northern-lights')})` }} aria-hidden="true" />}
        {weather === 'fireflies' && <div className="camp-weather camp-weather--flies" style={{ backgroundImage: `url(${campImage('weather-fireflies')})` }} aria-hidden="true" />}
        {weather === 'shooting-star' && <img className="camp-weather camp-weather--star" src={campImage('weather-shooting-star')} alt="" aria-hidden="true" />}
        <CampSeasonSky season={season} still={props.still} />
        <div className="camp-stage">
        <div className="camp-glow" aria-hidden="true" />
        <div className="camp-fire" aria-hidden="true"><i className="camp-fire__flames" style={{ backgroundImage: `url(${campImage('anim/camp-fire-flames')})` }} /><b /><b /><b /></div>
        {!season.winter && (
          <div className="camp-fireflies" aria-hidden="true">
            {FIREFLIES.map((i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
          </div>
        )}
        <CampSeasonItems
          child={child} season={season} canInteract={canInteract} still={props.still}
          onChange={props.onChange} onMessage={props.onMessage}
          choosing={dressing} onChoosing={setDressing}
        />
        {/* Förgrunden (Tillägg 12) — tar aldrig tryck. */}
        <img
          className={`camp-foreground${atGlade ? ' camp-foreground--on' : ''}`}
          src={campImage(season.winter ? 'season/camp-glade-foreground-winter' : 'camp-glade-foreground')}
          alt="" aria-hidden="true" draggable={false}
        />

        {/* Gåvornas vindskydd. I gläntan är hela skyddet EN knapp: på en
            iPad sitter krokarna under tre millimeter från varandra, så
            gåvorna trycker man på i närbilden. */}
        {!shelterBroken ? (
          <button
            ref={shelterRef}
            className="camp-shelter"
            aria-label={out.length > 0 ? 'Gåvornas vindskydd. Titta närmare på gåvorna' : 'Gåvornas vindskydd. Här hänger gåvorna du ställer fram'}
            onClick={() => setShelterOpen(true)}
          >
            <GiftShelter gifts={out} winter={season.winter} breeze={atGlade && !props.still && !shelterOpen} onBroken={() => setShelterBroken(true)} />
          </button>
        ) : out.slice(0, GIFT_SLOTS.length).map((gift, i) => (
          <button
            key={gift.id}
            className={`camp-world-gift${giftAct === gift.id ? ' camp-world-gift--act' : ''}`}
            style={{ left: `${GIFT_SLOTS[i].x}%`, top: `${GIFT_SLOTS[i].y}%`, width: `${GIFT_SLOTS[i].width}%` }}
            aria-label={gift.name}
            onClick={() => playGift(gift)}
          >
            <img src={giftImage(gift)} alt="" />
          </button>
        ))}

        {tent && ownsCampItem(child, tent.id) && (
          <i className={`camp-ground camp-ground--tent${season.winter ? ' camp-ground--snow' : ''}`} style={{ backgroundImage: `url(${campImage(season.winter ? 'season/camp-ground-snow' : 'camp-ground-grass')})` }} aria-hidden="true" />
        )}
        {tent && ownsCampItem(child, tent.id) && (
          <button className="camp-tent" aria-label="Gå in i husdjurstältet" onClick={props.onOpenFriends}>
            <img src={itemImage(tent)} alt="" />
          </button>
        )}

        {items.map((instance) => {
          const point = campPoint(instance.point)
          const item = catalogItem(instance.itemId)
          if (!point || !item) return null
          const spinning = item.id === 'toy-pinwheel' && act?.toy === 'toy-pinwheel' && act.pointId === point.id
          return (
            <button
              key={instance.id}
              className={`camp-placed ${item.kind === 'light' ? 'camp-light' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y}%`, width: `${point.width}%` }}
              aria-label={item.id === 'treasure-chest' ? 'Skattkistan. Öppna och titta i den' : item.kind === 'toy' || item.kind === 'rug' ? `${item.name}. Tryck så leker vännerna` : `${item.name}, ${point.name}. Flytta eller packa undan`}
              disabled={!canInteract}
              onClick={() => (item.kind === 'toy' || item.kind === 'rug'
                ? playWith(item.kind, instance.point!, item.name, item.id)
                // Skattkistan är lägrets minnesskrin: den öppnas i närbild.
                : item.id === 'treasure-chest' ? setChestOpen(true)
                  : props.onStartPlacing(instance.id))}
            >
              {spinning
                ? <span className="camp-spin" style={{ backgroundImage: `url(${campImage('toy-pinwheel-spin')})` }} aria-hidden="true" />
                : <img src={itemImage(item)} alt="" />}
            </button>
          )
        })}

        {fx && fxPoint && (
          <img
            key={`${act!.pointId}-${fx}`}
            className={`camp-fx camp-fx--${fx}`}
            style={{ left: `${fxPoint.x}%`, top: `${fxPoint.y}%` }}
            src={campImage(fx === 'bubbles' ? 'toy-bubbles-fx' : 'toy-drum-fx')}
            alt=""
            aria-hidden="true"
          />
        )}

        {preview && previewPoint && (
          <img
            className="camp-placement-preview"
            style={{ left: `${previewPoint.x}%`, top: `${previewPoint.y}%`, width: `${previewPoint.width}%` }}
            src={itemImage(preview)}
            alt={`Så kan ${preview.name.toLowerCase()} se ut i lägret`}
          />
        )}

        {pets.slice(0, 4).map((pet, i) => {
          if (hiding?.petId === pet.id) return null // gömd — se gömstället nedan
          const home = campPoint(pet.bedPoint) ?? CAMP_POINTS[i]
          const target = act && campPoint(act.pointId)
          const joins = !!target && !pet.care?.resting && (act!.kind === 'rug' || act!.petId === pet.id)
          // På mattan sitter vännerna i rad; vid lekstocken står vännen intill.
          const stroll = pet.id in roam && !pet.care?.resting ? STROLL_SPOTS[roam[pet.id]] : undefined
          const together = !pet.care?.resting ? duoSpot(pet.id) : undefined
          const point = !joins || !target ? (together ?? stroll ?? home)
            : act!.kind === 'rug' ? { x: target.x + (i - (Math.min(pets.length, 4) - 1) / 2) * 8, y: target.y + 2 }
              : { x: target.x - 7, y: target.y + 4 }
          return (
            <button
              key={pet.id}
              className={`camp-pet${joins ? '' : together ? (duo!.kind === 'chase' ? ' camp-pet--chase' : ' camp-pet--walk') : duo && (pet.id === duo.a || pet.id === duo.b) ? ' camp-pet--walk' : stroll ? ' camp-pet--stroll' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y - 4}%` }}
              aria-label={`Hälsa på ${pet.name}`}
              onClick={() => props.onGreet(pet)}
            >
              <PetSprite species={pet.species} stage={displayStage(child, pet)} action={joins ? (act!.kind === 'toy' ? 'play' : 'happy') : together ? (duo!.kind === 'chase' ? 'play' : duo!.step >= 1 ? 'happy' : 'idle') : 'idle'} greeting={greetingPetId === pet.id} resting={pet.care?.resting} />
              <span className="camp-pet__name">{pet.name}</span>
            </button>
          )
        })}

        {hideSpot && (
          <button
            className={`camp-hide${hiding ? '' : ' camp-hide--found'}`}
            style={{ left: `${hideSpot.spot.x}%`, top: `${hideSpot.spot.y}%` }}
            aria-label={hiding ? `Titta bakom ${hideSpot.spot.name}` : `${hideSpot.spot.name}. Här gömde sig en vän i dag`}
            onClick={() => {
              const pet = pets.find((p) => p.id === hideSpot.petId)
              if (!hiding) {
                if (pet) props.onMessage(`Här gömde sig ${pet.name} i dag. I morgon gömmer sig någon på ett nytt ställe.`)
                return
              }
              FOUND.add(hiding.key)
              sfx.tittut()
              setFoundToday(true)
              if (pet) { props.onGreet(pet); props.onMessage(`Tittut! ${pet.name} hade gömt sig bakom ${hiding.spot.name}!`) }
            }}
          >
            <img src={campImage(hideSpot.spot.art)} alt="" draggable={false} />
          </button>
        )}

        <button className="camp-player" aria-label="Öppna garderoben" onClick={props.onOpenWardrobe}>
          <CampHero child={child} />
        </button>

        {placingItem && CAMP_POINTS.filter((s) => s.kind === placingItem.kind).map((point) => (
          <button
            key={point.id}
            className="camp-placement-target"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            disabled={!canInteract}
            aria-label={taken(point.id) ? `Byt mot ${taken(point.id)!.toLowerCase()} på ${point.name.toLowerCase()}` : `Ställ på ${point.name.toLowerCase()}`}
            onClick={() => props.onPlace(point.id)}
          >
            {taken(point.id) ? '⇄' : '＋'}<span>{taken(point.id) ? `Byt mot ${taken(point.id)!.toLowerCase()}` : point.name}</span>
          </button>
        ))}
        </div>
        </div>
       </div>

        <button className="camp-pan" data-side={atGlade ? 'left' : 'right'} onClick={() => pan(!atGlade)}>
          {atGlade ? '‹ Elden' : 'Gläntan ›'}
        </button>

        {/* Valen ligger I scenen, så att snögubben syns medan man väljer. */}
        {dressing && season.winter && !placingItem && (
          <SnowmanChoices child={child} canInteract={canInteract} onChange={props.onChange} onClose={() => setDressing(false)} />
        )}

        {shelterOpen && (
          <div className="camp-shelter-view" role="dialog" aria-modal="true" aria-label="Gåvornas vindskydd">
            <GiftShelter gifts={out} winter={season.winter} actingId={giftAct} onGift={playGift} />
            <div className="camp-chest__plate">
              <p>{shelterNote ?? (out.length > 0
                ? 'Här hänger gåvorna du har ställt fram. Tryck på en!'
                : 'Här finns en krok, en hylla eller en plats i korgen för varje gåva. Ställ fram dem från skattkistan eller bokhörnan.')}</p>
              <button ref={shelterCloseRef} className="chip" onClick={closeShelter}>Tillbaka till gläntan</button>
            </div>
          </div>
        )}

        {chestOpen && (
          <div className="camp-chest" role="dialog" aria-label="Skattkistan">
            <img className="camp-chest__bg" src={campImage('treasure-chest-open')} alt="" />
            <div className="camp-chest__shelf">
              {gifts.map((gift) => (
                <button key={gift.id} className={isOut(gift.id) ? 'camp-chest__out' : undefined} aria-label={`${gift.name}${isOut(gift.id) ? ', hänger i vindskyddet' : ''}`} aria-pressed={chestPick === gift.id} onClick={() => setChestPick(gift.id)}>
                  <img src={giftImage(gift)} alt="" />
                </button>
              ))}
            </div>
            <div className="camp-chest__plate">
              <p>{picked ? `${picked.name}. ${picked.description}` : gifts.length > 0
                ? `Här ligger gåvorna från världarna. Tryck på en och ställ fram den i vindskyddet i gläntan — högst ${GIFTS_OUT_MAX} åt gången.`
                : 'Kistan är tom än. Gåvorna du får i världarna hamnar här.'}</p>
              {picked && canInteract && (isOut(picked.id)
                ? <button className="chip" onClick={() => props.onChange({ type: 'gift-show', giftId: picked.id, show: false })}>Lägg tillbaka i kistan</button>
                : shown.length < GIFTS_OUT_MAX
                  ? <button className="chip" onClick={() => props.onChange({ type: 'gift-show', giftId: picked.id, show: true })}>Ställ fram i vindskyddet</button>
                  : <strong>Vindskyddet är fullt. Lägg tillbaka en gåva först.</strong>)}
              <button className="chip" onClick={props.onOpenTrophies}>Se troféerna</button>
              <button className="chip" onClick={() => { setChestOpen(false); setChestPick(undefined) }}>Stäng kistan</button>
            </div>
          </div>
        )}
      </div>

      {placingItem && (
        <div className="camp-placement-bar">
          <strong>Välj en plats för {placingItem.name.toLowerCase()}. Står något där byter de plats.</strong>
          <button className="chip" disabled={!canInteract || !placing?.point} onClick={() => props.onPlace(undefined)}>
            Packa undan
          </button>
          <button className="chip" onClick={() => props.onStartPlacing('')}>Avbryt</button>
        </div>
      )}
    </>
  )
}

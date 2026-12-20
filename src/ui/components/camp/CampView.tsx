import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ChildProfile } from '../../../domain/types'
import type { CampPet } from '../../../domain/pet-home'
import { CAMP_POINTS, campPoint, catalogItem, ownsCampItem, type CampCatalogItem } from '../../../domain/camp'
import { giftById, type WorldGift } from '../../../domain/world-gifts'
import { CampHero } from './CampHero'
import { PetSprite } from './PetSprite'
import { displayStage } from '../../../engine/pet-home'
import { campImage, itemImage } from './campArt'
import { sfx } from '../../../sound'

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
}

const FIREFLIES = Array.from({ length: 9 }, (_, i) => i)

/** Gömställen vid elden — lyans målade gömställen, på lediga gräsytor. */
const HIDE_SPOTS = [
  { art: 'den-hide-mushroom', name: 'svampen', x: 93, y: 97 },
  { art: 'den-hide-bush', name: 'busken', x: 7, y: 74 },
  { art: 'den-hide-log', name: 'stocken', x: 53, y: 99 },
] as const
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
  const hide = canInteract ? dailyHide(child) : undefined
  const [foundToday, setFoundToday] = useState(() => !!hide && FOUND.has(hide.key))
  const hiding = hide && !foundToday && !pets.find((p) => p.id === hide.petId)?.care?.resting ? hide : undefined
  useEffect(() => {
    if (hiding) props.onMessage('Någon har gömt sig i lägret i dag. Kan du hitta vem?')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [act, setAct] = useState<{ kind: 'toy' | 'rug'; pointId: string; petId?: string; toy?: string } | null>(null)
  const actTimer = useRef<number>()
  useEffect(() => () => window.clearTimeout(actTimer.current), [])
  const playWith = (kind: 'toy' | 'rug', pointId: string, itemName: string, itemId?: string): void => {
    const point = campPoint(pointId)
    const awake = pets.slice(0, 4).filter((p) => !p.care?.resting)
    if (!point || awake.length === 0) { props.onMessage('Vännerna sover. Lek en annan gång!'); return }
    window.clearTimeout(actTimer.current)
    if (kind === 'toy') {
      const near = [...awake].sort((a, b) => {
        const d = (p: CampPet): number => { const q = campPoint(p.bedPoint) ?? CAMP_POINTS[pets.indexOf(p)]; return Math.hypot(q.x - point.x, q.y - point.y) }
        return d(a) - d(b)
      })[0]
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
    .slice(-8)

  return (
    <>
      <div className="camp-scene" aria-label="Ditt läger med vänner och saker">
        <img className="camp-scene-background" src={campImage('evening-camp')} alt="Ett läger vid en sjö i skymningen" />
        <div className="camp-glow" aria-hidden="true" />
        <div className="camp-fire" aria-hidden="true"><i /><i /><i /><b /><b /><b /></div>
        <div className="camp-fireflies" aria-hidden="true">
          {FIREFLIES.map((i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
        </div>

        {gifts.length > 0 && (
          <div className="camp-world-gifts" aria-label="Dina världsgåvor i lägret">
            {gifts.map((gift) => (
              <button
                key={gift.id}
                className={`camp-world-gift camp-world-gift--${gift.kind}`}
                aria-label={gift.name}
                onClick={() => props.onMessage(gift.kind === 'pet' ? gift.description : gift.effect)}
              >
                <span aria-hidden="true">{gift.emoji}</span>
              </button>
            ))}
          </div>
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
              aria-label={item.id === 'treasure-chest' ? 'Skattkistan. Öppna och titta på dina troféer' : item.kind === 'toy' || item.kind === 'rug' ? `${item.name}. Tryck så leker vännerna` : `${item.name}, ${point.name}. Flytta eller packa undan`}
              disabled={!canInteract}
              onClick={() => (item.kind === 'toy' || item.kind === 'rug'
                ? playWith(item.kind, instance.point!, item.name, item.id)
                // Skattkistan är lägrets minnesskrin: den öppnar troféerna.
                : item.id === 'treasure-chest' ? props.onOpenTrophies()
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
          const point = !joins || !target ? home
            : act!.kind === 'rug' ? { x: target.x + (i - (Math.min(pets.length, 4) - 1) / 2) * 8, y: target.y + 2 }
              : { x: target.x - 7, y: target.y + 4 }
          return (
            <button
              key={pet.id}
              className="camp-pet"
              style={{ left: `${point.x}%`, top: `${point.y - 4}%` }}
              aria-label={`Hälsa på ${pet.name}`}
              onClick={() => props.onGreet(pet)}
            >
              <PetSprite species={pet.species} stage={displayStage(child, pet)} action={joins ? (act!.kind === 'toy' ? 'play' : 'happy') : 'idle'} greeting={greetingPetId === pet.id} resting={pet.care?.resting} />
              <span className="camp-pet__name">{pet.name}</span>
            </button>
          )
        })}

        {hiding && (
          <button
            className="camp-hide"
            style={{ left: `${hiding.spot.x}%`, top: `${hiding.spot.y}%` }}
            aria-label={`Titta bakom ${hiding.spot.name}`}
            onClick={() => {
              FOUND.add(hiding.key)
              setFoundToday(true)
              const pet = pets.find((p) => p.id === hiding.petId)
              if (pet) { props.onGreet(pet); props.onMessage(`Tittut! ${pet.name} hade gömt sig bakom ${hiding.spot.name}!`) }
            }}
          >
            <img src={campImage(hiding.spot.art)} alt="" draggable={false} />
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

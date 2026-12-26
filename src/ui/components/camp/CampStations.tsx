import { CAMP } from '../../../domain/spoken-lines'
import { speak, ttsAvailable } from '../../../tts'
import { useState } from 'react'
import type { ChildProfile } from '../../../domain/types'
import type { PetCareActivity } from '../../../domain/pet-home'
import { petSpecies } from '../../../domain/pet-home'
import { ownsCampItem, ownsOutfit, ownsTimeMachine, outfitById, visibleOutfits } from '../../../domain/camp'
import { WORLDS, worldById } from '../../../domain/worlds'
import { bossGiftForWorld, giftById, ownedBossRelics, type WorldGift } from '../../../domain/world-gifts'
import { RelicArt } from '../battle/RelicArt'
import '../../../styles/relics.css'
import { GIFTS_OUT_MAX, shownGifts, type CampAction } from '../../../engine/camp'
import { CampHero, mantleImage } from './CampHero'
import { PetHouse } from './PetHouse'
import { petStageImage, giftImage } from './campArt'
import { displayStage, momentsToNextStage, petStage } from '../../../engine/pet-home'

/* Lägrets stationer: vännerna (omsorg, i lyan eller tältet), garderoben
   (mantlar), Bokhörnan (minnen av var vännerna och gåvorna hittades) och
   Trofésalen (bossrelikerna — de besegrade bossarnas troféer). */

export type StationId = 'friends' | 'wardrobe' | 'books' | 'trophies'

export const STATIONS: readonly StationId[] = ['friends', 'wardrobe', 'books', 'trophies']

export const stationName = (id: StationId, child: ChildProfile): string => ({
  friends: ownsCampItem(child, 'pet-tent') ? 'Husdjurstältet' : 'Lyan',
  wardrobe: 'Garderoben',
  books: 'Bokhörnan',
  trophies: 'Trofésalen',
})[id]

/** Leksaken vännerna helst leker med: lekstocken, annars en leksak från
    en världsgåva. */
function favouriteToy(child: ChildProfile): string | undefined {
  if (ownsCampItem(child, 'play-log')) return 'Lekstocken'
  const toy = (child.worldGifts ?? []).map(giftById).find((g) => g?.kind === 'pet')
  return toy?.name
}

interface Props {
  station: StationId
  child: ChildProfile
  canInteract: boolean
  onChange(action: CampAction): void
  onMessage(text: string): void
  onPacking(): void
}

export function CampStations({ station, child, canInteract, onChange, onMessage, onPacking }: Props) {
  if (station === 'friends') {
    return (
      <PetHouse
        pets={child.petProgress.pets}
        items={child.petProgress.items}
        hasTent={ownsCampItem(child, 'pet-tent')}
        toyName={favouriteToy(child)}
        canInteract={canInteract}
        stageOf={(pet) => displayStage(child, pet)}
        realStageOf={(pet) => petStage(child, pet)}
        timeMachine={ownsTimeMachine(child)}
        onTimeTravel={(petId, stage) => onChange({ type: 'time', petId, stage })}
        onCare={(petId, activity: PetCareActivity) => onChange({ type: 'care', petId, activity })}
        onPeekBest={(petId, round) => onChange({ type: 'peek-best', petId, round })}
        growthLeftOf={(pet) => momentsToNextStage(child, pet)}
        onRename={(petId, name) => onChange({ type: 'rename', petId, name })}
        onBed={(petId, point) => onChange({ type: 'bed', petId, point })}
        onPacking={onPacking}
      />
    )
  }
  if (station === 'wardrobe') {
    return <Wardrobe child={child} canInteract={canInteract} onChange={onChange} onMessage={onMessage} />
  }
  if (station === 'trophies') return <TrophyHall child={child} />
  return <BookCorner child={child} canInteract={canInteract} onChange={onChange} />
}

/** En piedestal per värld. Erövrade reliker lyser; de andra står som
    mörka silhuetter, så barnet ser vad som väntar längre fram. */
function TrophyHall({ child }: { child: ChildProfile }) {
  const owned = new Set(ownedBossRelics(child).map((r) => r.id))
  return (
    <section className="camp-panel trophy-hall">
      <p>Varje världsboss du besegrar lämnar en legendarisk relik. Här står de, en för varje värld.</p>
      <div className="trophy-hall__row">
        {WORLDS.map((world) => {
          const relic = bossGiftForWorld(world.id)
          if (!relic) return null
          const won = owned.has(relic.id)
          return (
            <article key={world.id} className={`trophy-pedestal trophy-pedestal--${won ? 'won' : 'locked'}`}>
              <RelicArt relic={relic} size={96} dim={!won} />
              <div className="trophy-pedestal__plinth" aria-hidden="true" />
              <strong className="display">{won ? relic.name : '???'}</strong>
              <small>{won ? relic.description : `Besegra ${world.boss.name} i ${world.name}.`}</small>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/** Barnet provar fritt; inget köps förrän det trycker på knappen. */
function Wardrobe({ child, canInteract, onChange, onMessage }: {
  child: ChildProfile
  canInteract: boolean
  onChange(action: CampAction): void
  onMessage(text: string): void
}) {
  const [trying, setTrying] = useState<string>()
  const outfits = visibleOutfits(child)
  const active = outfitById(trying ?? child.petProgress.outfit)
  const owned = ownsOutfit(child, active)
  const coins = child.petProgress.coins
  const wearing = outfitById(child.petProgress.outfit).id === active.id

  return (
    <section className="camp-panel camp-wardrobe">
      <div className="camp-fitting">
        <CampHero child={child} outfitId={active.id} />
        <span>{trying && !owned ? 'Provar · inget köpt ännu' : child.name}</span>
      </div>
      <div>
        <p>Prova en mantel. Resenärens dräkt är dina egna kläder. Följeslagarmantlarna dyker upp när rätt vän har flyttat in. Manteln syns i lägret och påverkar inte matteäventyren.</p>
        <div className="camp-outfits">
          {outfits.map((o) => (
            <button key={o.id} className="camp-outfit-option" aria-pressed={active.id === o.id} onClick={() => setTrying(o.id)}>
              <img className="camp-outfit-option__img" src={mantleImage(child.hero, o)} alt="" />
              {o.name}
              <small>{ownsOutfit(child, o) ? 'I garderoben' : `${o.price} mynt`}</small>
            </button>
          ))}
        </div>
        <h3 className="display">{active.name}</h3>
        {ttsAvailable() && (
          <button className="chip" style={{ minHeight: 44 }} onClick={() => speak(ownsOutfit(child, active) ? `${active.name}. ${CAMP.owned}` : `${active.name}. ${CAMP.costs(active.price)} ${CAMP.have(coins)}`)}>🔊 Lyssna</button>
        )}
        <button
          className="btn btn-primary"
          disabled={!canInteract || wearing || (!owned && coins < active.price)}
          onClick={() => {
            onChange({ type: 'outfit', outfitId: active.id })
            setTrying(undefined)
            onMessage(`${active.name} är på!`)
          }}
        >
          {wearing ? 'Den har du på dig' : owned ? 'Ta på manteln'
            : coins < active.price ? `Kostar ${active.price} mynt` : `Köp och ta på · ${active.price} mynt`}
        </button>
        {!canInteract && <p style={{ fontWeight: 800 }}>Du kan byta och köpa mantel när dagens matte är klar. Nu kan du titta!</p>}
        {trying && <button className="chip" onClick={() => setTrying(undefined)}>Tillbaka till min mantel</button>}
      </div>
    </section>
  )
}

/** Minnen: varje vän med världen den hittades i, och alla världsgåvor. */
function BookCorner({ child, canInteract, onChange }: { child: ChildProfile; canInteract: boolean; onChange(action: CampAction): void }) {
  const out = shownGifts(child)
  const gifts = (child.worldGifts ?? [])
    .map(giftById)
    .filter((gift): gift is WorldGift => gift !== undefined)
  return (
    <section className="camp-panel camp-library">
      <p>Upptäckter från världarna du och dina vänner har besökt.</p>
      <div className="camp-book-grid">
        {child.petProgress.pets.map((pet) => (
          <article className="camp-book" key={pet.id}>
            <img src={petStageImage(pet.species, displayStage(child, pet))} alt="" />
            <h3 className="display">{worldById(pet.foundInWorldId).name}</h3>
            <p>Här hittade du {pet.name}.</p>
            <span>{petSpecies(pet.species).name}</span>
          </article>
        ))}
      </div>
      <h3 className="display">Världsgåvor</h3>
      {gifts.length > 0 && <p className="camp-note">Högst {GIFTS_OUT_MAX} gåvor får plats i vindskyddet i gläntan åt gången. Resten ligger tryggt här.</p>}
      {gifts.length > 0 ? (
        <div className="camp-gift-library">
          {gifts.map((gift) => (
            <article key={gift.id}>
              {giftImage(gift) ? <img src={giftImage(gift)} alt="" /> : <span aria-hidden="true">{gift.emoji}</span>}
              <strong>{gift.name}</strong>
              <small>{gift.effect}</small>
              {/* Lägrets och vännernas gåvor går att ställa fram i gläntan —
                  även för den som inte har skattkistan framme. */}
              {(gift.kind === 'camp' || gift.kind === 'pet') && (out.includes(gift.id)
                ? <button className="chip" disabled={!canInteract} onClick={() => onChange({ type: 'gift-show', giftId: gift.id, show: false })}>Hänger i vindskyddet · ställ undan</button>
                : <button className="chip" disabled={!canInteract || out.length >= GIFTS_OUT_MAX} onClick={() => onChange({ type: 'gift-show', giftId: gift.id, show: true })}>Ställ fram i vindskyddet</button>)}
            </article>
          ))}
        </div>
      ) : (
        <p className="camp-note">Öppna en skattkista efter ett starkt pass, så hamnar gåvan här.</p>
      )}
    </section>
  )
}

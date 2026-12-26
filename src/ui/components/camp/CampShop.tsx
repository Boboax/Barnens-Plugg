import { CAMP } from '../../../domain/spoken-lines'
import { speak, ttsAvailable } from '../../../tts'
import { petStage } from '../../../engine/pet-home'
import { useEffect, useRef } from 'react'
import type { ChildProfile } from '../../../domain/types'
import { CAMP_CATALOG, CAMP_POINTS, campItemLimit, campPoint, catalogItem, isCampUnlockMet, type CampCatalogItem } from '../../../domain/camp'
import { itemImage } from './campArt'

/* Handelsboden och packningen. Köpta saker hamnar i packningen och
   ställs fram i lägervyn ovanför — inget placeras åt barnet. Priset står
   alltid neutralt ("Kostar 60 mynt"), aldrig som en nedräkning ("spara 40
   till") som gör butiken till ett mål att jaga. */

export type ShopTab = 'shop' | 'packing'

/** Varans bild (godiset har egna målade bilder sedan okt 2026). */
function ItemIcon({ item }: { item: CampCatalogItem }) {
  return <img src={itemImage(item)} alt="" />
}

interface Props {
  child: ChildProfile
  canInteract: boolean
  tab: ShopTab
  onTab(tab: ShopTab): void
  /** Varan som provas (förhandsvisas i lägret), eller tom sträng. */
  selectedId: string
  onSelect(itemId: string): void
  onBuy(item: CampCatalogItem): void
  onStartPlacing(instanceId: string): void
  /** Rulla upp till lägret, där varan syns som skiss. */
  onShowPreview(): void
}

export function CampShop({ child, canInteract, tab, onTab, selectedId, onSelect, onBuy, onStartPlacing, onShowPreview }: Props) {
  const { coins, items } = child.petProgress
  /** Är varje plats för den sortens sak redan upptagen? */
  const placesFull = (item: CampCatalogItem): boolean =>
    CAMP_POINTS.filter((p) => p.kind === item.kind).every((p) => items.some((i) => i.point === p.id))
  const forSale = CAMP_CATALOG.filter((item) => isCampUnlockMet(item.unlock, child))
  const chosen = forSale.find((item) => item.id === selectedId)
  // Köprutan hamnade under skärmkanten på iPad — barnet tryckte på en vara
  // och såg ingenting hända. Rulla fram den när en vara väljs.
  const chosenRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (selectedId) chosenRef.current?.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [selectedId])
  // Tältet står alltid vid elden, och godiset ligger i lyans skål — inget
  // av dem kan packas undan eller ställas fram.
  const packable = items.filter((i) => {
    const kind = catalogItem(i.itemId)?.kind
    return kind !== 'tent' && kind !== 'treat' && kind !== 'gadget'
  })

  return (
    <section className="camp-panel camp-shop">
      <div className="camp-tabs">
        <button className="chip" aria-pressed={tab === 'packing'} onClick={() => onTab('packing')}>
          Packningen ({packable.length})
        </button>
        <button className="chip" aria-pressed={tab === 'shop'} onClick={() => onTab('shop')}>Handelsboden</button>
      </div>

      {tab === 'shop' ? (
        <>
          <p>Allt i boden går att köpa när du har råd. Bäddar finns till varje vän, lyktor och lekstockar två av, andra saker en. Godiset är dina vänners favoriter — det köps en gång och tar aldrig slut.</p>
          <div className="camp-shop-grid">
            {forSale.map((item) => {
              const owned = items.filter((i) => i.itemId === item.id).length
              const max = campItemLimit(item, child)
              const soldOut = owned >= max
              return (
                <button
                  key={item.id}
                  className="camp-product"
                  aria-pressed={selectedId === item.id}
                  disabled={soldOut}
                  onClick={() => onSelect(item.id)}
                >
                  <ItemIcon item={item} />
                  <span>{item.name}</span>
                  <small>{soldOut
                    ? (item.kind === 'treat' ? 'Finns i godisskålen' : 'Du har alla du behöver')
                    : item.kind === 'treat' ? `${item.price} mynt` : `${item.price} mynt · ${owned} av ${max}`}</small>
                </button>
              )
            })}
          </div>
          {chosen && (
            <div className="camp-buy-confirm">
              <ItemIcon item={chosen} />
              <div>
                <h3 className="display" ref={chosenRef}>{chosen.name}</h3>
                <p>{chosen.description}</p>
                {/* Yngsta barnet läser inte själv — boden ska gå att lyssna på. */}
                {ttsAvailable() && (
                  <button className="chip" style={{ minHeight: 44 }} onClick={() => speak(`${CAMP.goods(chosen.name, chosen.description)} ${CAMP.costs(chosen.price)} ${CAMP.have(coins)}`)}>🔊 Lyssna</button>
                )}
                <p>{chosen.kind === 'tent'
                  ? 'Tältet ställs upp vid elden, och vännerna kan bo där.'
                  : chosen.kind === 'treat'
                    ? 'Godiset hamnar i godisskålen i lyan och tar aldrig slut.'
                    : chosen.kind === 'gadget'
                      // Ärligt före köpet: en unge har inga yngre åldrar att resa till.
                      ? (child.petProgress.pets.some((p) => petStage(child, p) > 1)
                        ? 'Den ställs i lyan. Där kan du se dina vänner som små igen.'
                        : 'Den ställs i lyan. Den fungerar när en vän har vuxit — då kan du se den som liten igen.')
                      : placesFull(chosen)
                        // Ärligt före köpet: alla platser av den sorten är upptagna.
                        ? 'Alla platser för den sortens sak är upptagna. Den hamnar i packningen och kan byta plats med en annan.'
                        : 'Den hamnar i packningen. Ställ fram den när du vill.'}</p>
                {/* Skissen i lägret ligger ovanför boden — förr rullade den ur bild. */}
                {['bed', 'rug', 'light', 'toy', 'storage'].includes(chosen.kind) && !placesFull(chosen) && (
                  <button className="chip camp-to-shelves" style={{ minHeight: 44 }} onClick={onShowPreview}>Titta i lägret ↑</button>
                )}
                <button className="btn btn-primary" disabled={!canInteract || coins < chosen.price} onClick={() => onBuy(chosen)}>
                  {coins < chosen.price ? `Kostar ${chosen.price} mynt` : `Köp · ${chosen.price} mynt`}
                </button>
                {/* Säg VARFÖR knappen är avstängd — förr stod skälet bara i sidfoten. */}
                {!canInteract && <p style={{ fontWeight: 800 }}>Du kan handla när dagens matte är klar. Nu kan du titta!</p>}
                <button className="chip" onClick={() => onSelect('')}>Avbryt</button>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {packable.length === 0 && <p>Packningen är tom. I handelsboden kan du hitta något till lägret.</p>}
          <div className="camp-shop-grid">
            {packable.map((instance) => {
              const item = catalogItem(instance.itemId)
              if (!item) return null
              return (
                <button key={instance.id} className="camp-product" disabled={!canInteract} onClick={() => onStartPlacing(instance.id)}>
                  <img src={itemImage(item)} alt="" />
                  <span>{item.name}</span>
                  <small>{campPoint(instance.point)?.name ?? 'I packningen'}</small>
                  <small>Ställ fram / flytta</small>
                </button>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

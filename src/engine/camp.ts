import type { ChildProfile } from '../domain/types'
import type { CampPet, PetCareActivity, PetProgress, PetStage } from '../domain/pet-home'
import { CAMP_POINTS, OUTFITS, campItemLimit, campPoint, catalogItem, isCampUnlockMet, ownsOutfit } from '../domain/camp'
import { SNOWMAN_START, type SnowmanPart } from '../domain/seasons'
import { giftById } from '../domain/world-gifts'
import { homeSecondsLeft, setShownStage } from './pet-home'

/* ============================================================
   Alla ändringar i Kvällslägret går genom changeCamp.

   Regler (samma som referensgrenen, nu på barnet):
   - Ingen ändring utan dagens lägertid och minst en vän.
   - Köp är atomiska: mynt dras och föremålet läggs till i SAMMA
     uppdatering, och köpets id (purchaseId) gör det idempotent —
     ett dubbeltryck eller en omspelad åtgärd kostar aldrig dubbelt.
   - Nekad åtgärd returnerar samma barn-objekt (ingen stämpel, ingen synk).
   - Bara petProgress ändras. skills/answers rörs aldrig.
   ============================================================ */

/** Så många världsgåvor får stå framme i gläntan samtidigt (dec 2026).
    Alla fjorton på en gång blev en rad prylar utan sammanhang; nu bor de
    i skattkistan och barnet väljer några få att ställa fram. */
export const GIFTS_OUT_MAX = 4

/** Gåvor som går att ställa fram (lägrets och vännernas — inte kartans
    och inte bossrelikerna, som har Trofésalen). */
export function displayableGifts(child: ChildProfile): string[] {
  return (child.worldGifts ?? []).filter((id) => { const k = giftById(id)?.kind; return k === 'camp' || k === 'pet' })
}

/** Gåvorna som står framme: barnets val, annars de tre senaste. */
export function shownGifts(child: ChildProfile): string[] {
  const owned = displayableGifts(child)
  const chosen = child.petProgress.giftsOut
  return chosen ? chosen.filter((id) => owned.includes(id)).slice(0, GIFTS_OUT_MAX) : owned.slice(-3)
}

export type CampAction =
  | { type: 'buy'; itemId: string; purchaseId: string }
  /** point saknas = packa undan. */
  | { type: 'place'; instanceId: string; point?: string }
  | { type: 'rename'; petId: string; name: string }
  | { type: 'bed'; petId: string; point: string }
  | { type: 'care'; petId: string; activity: PetCareActivity }
  | { type: 'peek-best'; petId: string; round: number }
  | { type: 'outfit'; outfitId: string }
  /** Tidsmaskinen: visa vännen i en tidigare ålder (eller tillbaka till nu). */
  | { type: 'time'; petId: string; stage: PetStage }
  /** Ställ fram en världsgåva i gläntan, eller lägg tillbaka den i kistan. */
  | { type: 'gift-show'; giftId: string; show: boolean }
  /** Snögubben: lägg nästa snöboll (steg 0 → 3). */
  | { type: 'snowman-build' }
  /** Snögubben: välj halsduk, huvudbonad eller näsa (först när den är klar). */
  | { type: 'snowman-pick'; part: SnowmanPart; option: 0 | 1 }

export function changeCamp(child: ChildProfile, action: CampAction, at: Date): ChildProfile {
  const p = child.petProgress
  if (p.pets.length === 0 || homeSecondsLeft(child, at) <= 0) return child
  const next = applyAction(child, p, action, at)
  return next ? { ...child, petProgress: next } : child
}

/** Returnerar nytt petProgress, eller undefined när åtgärden nekas. */
function applyAction(
  child: ChildProfile,
  p: PetProgress,
  action: CampAction,
  at: Date,
): PetProgress | undefined {
  switch (action.type) {
    case 'buy': {
      const item = catalogItem(action.itemId)
      if (!item || !action.purchaseId) return undefined
      if (p.items.some((owned) => owned.id === action.purchaseId)) return undefined
      const ownedCount = p.items.filter((owned) => owned.itemId === item.id).length
      if (!isCampUnlockMet(item.unlock, child) || ownedCount >= campItemLimit(item, child)) return undefined
      if (p.coins < item.price) return undefined
      return {
        ...p,
        coins: p.coins - item.price,
        items: [...p.items, { id: action.purchaseId, itemId: item.id, boughtAt: at.toISOString() }],
      }
    }

    case 'place': {
      const owned = p.items.find((i) => i.id === action.instanceId)
      const item = owned && catalogItem(owned.itemId)
      if (!owned || !item) return undefined
      if (action.point !== undefined) {
        // Platsen måste passa föremålets sort.
        const point = campPoint(action.point)
        if (!point || point.kind !== item.kind) return undefined
      }
      if (owned.point === action.point) return undefined
      // Står något redan där byter sakerna: den gamla hamnar i packningen.
      // (Fler saker än platser går att äga — annars gick sista köpet aldrig
      // att ställa fram.)
      return {
        ...p,
        items: p.items.map((i) => (i.id === owned.id ? { ...i, point: action.point }
          : action.point !== undefined && i.point === action.point ? { ...i, point: undefined } : i)),
      }
    }

    case 'gift-show': {
      const out = shownGifts(child)
      if (!displayableGifts(child).includes(action.giftId)) return undefined
      if (action.show === out.includes(action.giftId)) return undefined
      if (action.show && out.length >= GIFTS_OUT_MAX) return undefined
      return { ...p, giftsOut: action.show ? [...out, action.giftId] : out.filter((id) => id !== action.giftId) }
    }

    // Snögubben är ren lek: inga mynt, inga köp, inget som låses upp.
    case 'snowman-build': {
      const s = p.snowman ?? SNOWMAN_START
      if (s.step >= 3) return undefined
      return { ...p, snowman: { ...s, step: (s.step + 1) as 1 | 2 | 3 } }
    }

    case 'snowman-pick': {
      const s = p.snowman ?? SNOWMAN_START
      if (s.step < 3 || s[action.part] === action.option || (action.option !== 0 && action.option !== 1)) return undefined
      return { ...p, snowman: { ...s, [action.part]: action.option } }
    }

    case 'time': {
      const changed = setShownStage(child, action.petId, action.stage)
      return changed === child ? undefined : changed.petProgress
    }

    case 'rename': {
      const pet = p.pets.find((v) => v.id === action.petId)
      const name = action.name.trim().slice(0, 24)
      if (!pet || !name || name === pet.name) return undefined
      return { ...p, pets: p.pets.map((v) => (v.id === pet.id ? { ...v, name } : v)) }
    }

    case 'bed': {
      const pet = p.pets.find((v) => v.id === action.petId)
      const isBed = CAMP_POINTS.some((s) => s.id === action.point && s.kind === 'bed')
      if (!pet || !isBed || pet.bedPoint === action.point) return undefined
      // Väljer två vänner samma hörn byter de plats — ingen blir utan.
      const occupant = p.pets.find((v) => v.id !== pet.id && v.bedPoint === action.point)
      return {
        ...p,
        pets: p.pets.map((v) => {
          if (v.id === pet.id) return { ...v, bedPoint: action.point }
          if (v.id === occupant?.id) return { ...v, bedPoint: pet.bedPoint }
          return v
        }),
      }
    }

    case 'care': {
      const pet = p.pets.find((v) => v.id === action.petId)
      if (!pet) return undefined
      // En sovande vän väcks inte av en godbit eller lek — först "Väck försiktigt".
      if (pet.care?.resting && action.activity !== 'rest' && action.activity !== 'wake') return undefined
      // Tidsstämplarna visas bara som "senaste godbiten: nyss" — en ny
      // inom minuten ändrar inget barnet ser, men varje skrivning sparar
      // hushållet och väcker en synkrunda. Ett barn som matar tio godbitar
      // i rad ska inte bli tio sparningar.
      const last = action.activity === 'feed' ? pet.care?.lastFedAt
        : action.activity === 'play' ? pet.care?.lastPlayedAt
          : action.activity === 'pet' ? pet.care?.lastPettedAt : undefined
      const since = last ? at.getTime() - Date.parse(last) : Infinity
      if (since >= 0 && since < CARE_WRITE_MS) return undefined
      return { ...p, pets: p.pets.map((v) => (v.id === pet.id ? withCare(v, action.activity, at) : v)) }
    }

    case 'peek-best': {
      const pet = p.pets.find((v) => v.id === action.petId)
      const round = Math.floor(action.round)
      // Bara ett NYTT rekord sparas (samma objekt annars — ingen onödig synk).
      if (!pet || !Number.isFinite(round) || round < 2 || round > 99 || round <= (pet.peekBest ?? 1)) return undefined
      return { ...p, pets: p.pets.map((v) => (v.id === pet.id ? { ...v, peekBest: round } : v)) }
    }

    case 'outfit': {
      const outfit = OUTFITS.find((o) => o.id === action.outfitId)
      if (!outfit) return undefined
      const owned = ownsOutfit(child, outfit)
      if (!owned && (!isCampUnlockMet(outfit.unlock, child) || p.coins < outfit.price)) return undefined
      if (owned && p.outfit === outfit.id) return undefined
      // Köpt mantel tas på gratis igen; ny mantel köps och tas på i ett steg.
      return {
        ...p,
        coins: owned ? p.coins : p.coins - outfit.price,
        outfit: outfit.id,
        outfits: owned || outfit.price === 0 ? p.outfits : [...(p.outfits ?? []), outfit.id],
      }
    }
  }
}

/** Samma omsorg sparas högst en gång i minuten. */
const CARE_WRITE_MS = 60_000

function withCare(pet: CampPet, activity: PetCareActivity, at: Date): CampPet {
  const care = { ...pet.care }
  if (activity === 'rest') care.resting = true
  else if (activity === 'wake') care.resting = false
  else if (activity === 'feed') care.lastFedAt = at.toISOString()
  else if (activity === 'play') care.lastPlayedAt = at.toISOString()
  else care.lastPettedAt = at.toISOString()
  return { ...pet, care }
}

import { describe, expect, it } from 'vitest'
import type { ChildProfile, Household } from '../domain/types'
import { CAMP_CATALOG, CAMP_POINTS, OUTFITS, campWeather, isCampUnlockMet, ownedTreats } from '../domain/camp'
import { HOME_VISIT_SECONDS, emptyPetProgress, type CampPet } from '../domain/pet-home'
import { GIFTS_OUT_MAX, shownGifts, changeCamp } from './camp'
import { migrate } from '../storage/db'

/* Kvällslägrets handelsbod och omsorg. Porterat från referensgrenens
   camp.test.ts: samma regler (atomiska köp, idempotent köp-id, inga
   ändringar utan lägertid, syskon åtskilda) — men föremålen bor nu på
   barnet, så hushållsnivåns petHome och de gamla möblerna är borta. */

const at = new Date(2026, 8, 9, 15)
const today = '2026-09-09'

const frog: CampPet = {
  id: 'first-pet', name: 'Mossa', species: 'woodland-frog', foundAt: 'old', foundInWorldId: 'talens-dal', bedPoint: 'bed-1',
}
const fox: CampPet = { id: 'fox', name: 'Saffran', species: 'dune-fox', foundAt: 'old', foundInWorldId: 'brakberget' }

const kid = (patch: Partial<ChildProfile['petProgress']> = {}, id = 'a'): ChildProfile => ({
  id, name: id.toUpperCase(), color: '#446633', birthYear: 2018, schoolYear: '2', createdAt: at.toISOString(),
  // Dagens mattetid OCH dagens uppgifter är gjorda — lägret är öppet.
  skills: {}, answers: Array.from({ length: 8 }, (_, i) => ({
    at: new Date(at.getTime() + i * 1000).toISOString(), momentId: 'm', taskRef: { generatorId: 'g', level: 1, seed: i },
    correct: true, elapsedMs: 9000, context: 'ovning' as const,
  })), diagnosis: { done: true, passesDone: 1, passesTotal: 1, probes: [] },
  dailyLimitMinutes: 20, usageSeconds: { [at.toISOString().slice(0, 10)]: 20 * 60 }, chatEnabled: false, streak: { days: 0, lastActiveDate: '' },
  seenWorlds: ['monsterskogen'],
  petProgress: { ...emptyPetProgress(), coins: 200, lastPracticeDay: today, pets: [frog], ...patch },
})

const buy = (itemId: string, purchaseId: string) => ({ type: 'buy', itemId, purchaseId }) as const

describe('Kvällslägret: köp', () => {
  it('köper atomiskt: mynten dras och föremålet hamnar i packningen i samma steg', () => {
    const c = kid()
    const next = changeCamp(c, buy('camp-lantern', 'p1'), at)
    expect(next.petProgress.coins).toBe(160)
    expect(next.petProgress.items).toEqual([{ id: 'p1', itemId: 'camp-lantern', boughtAt: at.toISOString() }])
  })

  it('samma köp-id debiteras aldrig två gånger, men en ny bädd per vän går', () => {
    const c = kid({ pets: [frog, fox] })
    const once = changeCamp(c, buy('fern-bed', 'one'), at)
    expect(changeCamp(once, buy('fern-bed', 'one'), at)).toBe(once)
    const twice = changeCamp(once, buy('fern-bed', 'two'), at)
    expect(twice.petProgress.items.map((i) => i.itemId)).toEqual(['fern-bed', 'fern-bed'])
    expect(twice.petProgress.coins).toBe(120)
    // Två vänner = två bäddar, inte fler.
    expect(changeCamp(twice, buy('fern-bed', 'three'), at)).toBe(twice)
  })

  it('låter saker köpas bara upp till sin gräns', () => {
    let c = kid()
    c = changeCamp(c, buy('sun-rug', 'rug-1'), at)
    expect(changeCamp(c, buy('sun-rug', 'rug-2'), at)).toBe(c)
    c = changeCamp(c, buy('camp-lantern', 'lamp-1'), at)
    c = changeCamp(c, buy('camp-lantern', 'lamp-2'), at)
    expect(changeCamp(c, buy('camp-lantern', 'lamp-3'), at)).toBe(c)
  })

  it('nekar för dyra, okända, låsta och id-lösa köp utan att ändra något', () => {
    const poor = kid({ coins: 10 })
    expect(changeCamp(poor, buy('camp-lantern', 'x'), at)).toBe(poor)
    const c = kid()
    expect(changeCamp(c, buy('okänd', 'x'), at)).toBe(c)
    expect(changeCamp(c, buy('camp-lantern', ''), at)).toBe(c)
  })

  it('kräver dagens lägertid och minst en vän', () => {
    const noTime = kid({ visit: { day: today, seconds: HOME_VISIT_SECONDS } })
    expect(changeCamp(noTime, buy('camp-lantern', 'x'), at)).toBe(noTime)
    // Mattetiden inte gjord än → inga köp, även om dagens pass är klart.
    const noPractice: ChildProfile = { ...kid(), usageSeconds: {} }
    expect(changeCamp(noPractice, buy('camp-lantern', 'x'), at)).toBe(noPractice)
    const noPets = kid({ pets: [] })
    expect(changeCamp(noPets, buy('camp-lantern', 'x'), at)).toBe(noPets)
  })

  it('inget i boden kostar mer än en veckas träning (140 mynt)', () => {
    for (const item of CAMP_CATALOG) expect(item.price).toBeLessThanOrEqual(140)
    for (const outfit of OUTFITS) expect(outfit.price).toBeLessThanOrEqual(140)
  })
})

describe('Kvällslägret: placering', () => {
  it('placerar på rätt sorts plats, nekar upptagna och packar undan utan att något försvinner', () => {
    let c = kid({ pets: [frog, fox] })
    c = changeCamp(c, buy('fern-bed', 'one'), at)
    c = changeCamp(c, buy('moon-bed', 'two'), at)
    c = changeCamp(c, { type: 'place', instanceId: 'one', point: 'bed-1' }, at)
    expect(changeCamp(c, { type: 'place', instanceId: 'two', point: 'light-1' }, at)).toBe(c)
    // Upptagen plats: sakerna byter, den gamla hamnar i packningen.
    const swapped = changeCamp(c, { type: 'place', instanceId: 'two', point: 'bed-1' }, at)
    expect(swapped.petProgress.items.find((i) => i.id === 'two')?.point).toBe('bed-1')
    expect(swapped.petProgress.items.find((i) => i.id === 'one')?.point).toBeUndefined()
    c = changeCamp(c, { type: 'place', instanceId: 'two', point: 'bed-2' }, at)
    c = changeCamp(c, { type: 'place', instanceId: 'one' }, at)
    expect(c.petProgress.items).toHaveLength(2)
    expect(c.petProgress.items.find((i) => i.id === 'one')?.point).toBeUndefined()
    expect(c.petProgress.items.find((i) => i.id === 'two')?.point).toBe('bed-2')
  })

  it('tältet står vid elden och har ingen flyttbar plats', () => {
    let c = kid()
    c = changeCamp(c, buy('pet-tent', 'tent'), at)
    expect(c.petProgress.coins).toBe(100)
    expect(changeCamp(c, { type: 'place', instanceId: 'tent', point: 'bed-1' }, at)).toBe(c)
  })

  it('håller syskons packningar och placeringar åtskilda', () => {
    const h: Household = { schemaVersion: 2, rewards: [], chatLog: [], children: [kid({}, 'a'), kid({}, 'b')] }
    const [a, b] = h.children
    const a2 = changeCamp(changeCamp(a, buy('camp-lantern', 'a-light'), at), { type: 'place', instanceId: 'a-light', point: 'light-1' }, at)
    const b2 = changeCamp(changeCamp(b, buy('camp-lantern', 'b-light'), at), { type: 'place', instanceId: 'b-light', point: 'light-1' }, at)
    expect(a2.petProgress.items).toMatchObject([{ id: 'a-light', point: 'light-1' }])
    expect(b2.petProgress.items).toMatchObject([{ id: 'b-light', point: 'light-1' }])
    // A kan inte flytta B:s lykta — den finns inte i A:s packning.
    expect(changeCamp(a2, { type: 'place', instanceId: 'b-light', point: 'light-2' }, at)).toBe(a2)
  })
})

describe('Kvällslägret: vännerna', () => {
  it('sparar omsorg utan att debitera mynt eller ändra skolarbetet', () => {
    const c = kid()
    let next = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'feed' }, at)
    next = changeCamp(next, { type: 'care', petId: 'first-pet', activity: 'pet' }, at)
    const reloaded = migrate({ schemaVersion: 2, rewards: [], chatLog: [], children: [JSON.parse(JSON.stringify(next))] })
    expect(reloaded.children[0].petProgress.pets[0]).toMatchObject({
      name: 'Mossa', care: { lastFedAt: at.toISOString(), lastPettedAt: at.toISOString() },
    })
    expect(next.petProgress.coins).toBe(200)
    expect(next.skills).toBe(c.skills)
    expect(next.answers).toBe(c.answers)
  })

  it('en vän som sover väcks inte av godbitar, och andras omsorg lämnas orörd', () => {
    let c = kid({ pets: [frog, { ...fox, care: { lastFedAt: 'old' } }] })
    c = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'rest' }, at)
    expect(c.petProgress.pets[0].care?.resting).toBe(true)
    expect(changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'feed' }, at)).toBe(c)
    expect(changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'pet' }, at)).toBe(c)
    c = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'wake' }, at)
    expect(c.petProgress.pets[0].care?.resting).toBe(false)
    expect(c.petProgress.pets[1].care).toEqual({ lastFedAt: 'old' })
  })

  it('nekar omsorg för okända vänner och när lägertiden är slut', () => {
    const c = kid()
    expect(changeCamp(c, { type: 'care', petId: 'saknas', activity: 'feed' }, at)).toBe(c)
    const late = kid({ visit: { day: today, seconds: HOME_VISIT_SECONDS } })
    for (const activity of ['feed', 'pet', 'rest', 'wake'] as const) {
      expect(changeCamp(late, { type: 'care', petId: 'first-pet', activity }, at)).toBe(late)
    }
  })

  it('byter namn (trimmat, max 24 tecken) och byter sovplats atomiskt', () => {
    let c = kid({ pets: [frog, { ...fox, bedPoint: 'bed-2' }] })
    c = changeCamp(c, { type: 'rename', petId: 'fox', name: '  Sandy  ' }, at)
    expect(c.petProgress.pets[1].name).toBe('Sandy')
    expect(changeCamp(c, { type: 'rename', petId: 'fox', name: '   ' }, at)).toBe(c)
    c = changeCamp(c, { type: 'bed', petId: 'fox', point: 'bed-1' }, at)
    expect(c.petProgress.pets.map((p) => p.bedPoint)).toEqual(['bed-2', 'bed-1'])
    expect(changeCamp(c, { type: 'bed', petId: 'fox', point: 'rug-1' }, at)).toBe(c)
  })
})

describe('Kvällslägret: garderoben', () => {
  it('debiterar en mantel en gång och tar på den gratis igen', () => {
    const c = kid()
    const once = changeCamp(c, { type: 'outfit', outfitId: 'starlight' }, at)
    expect(once.petProgress).toMatchObject({ coins: 120, outfit: 'starlight', outfits: ['starlight'] })
    const back = changeCamp(once, { type: 'outfit', outfitId: 'traveller' }, at)
    const again = changeCamp(back, { type: 'outfit', outfitId: 'starlight' }, at)
    expect(again.petProgress.coins).toBe(120)
    expect(again.skills).toBe(c.skills)
  })

  it('visar och säljer följeslagarmanteln först när rätt vän bor i lägret', () => {
    const c = kid({ coins: 300 })
    expect(changeCamp(c, { type: 'outfit', outfitId: 'dune-companion' }, at)).toBe(c)
    const withFox = kid({ coins: 300, pets: [frog, fox] })
    expect(changeCamp(withFox, { type: 'outfit', outfitId: 'dune-companion' }, at).petProgress)
      .toMatchObject({ coins: 180, outfit: 'dune-companion' })
  })

  it('nekar mantlar efter lägertiden och utan tillräckligt med mynt', () => {
    const poor = kid({ coins: 0 })
    expect(changeCamp(poor, { type: 'outfit', outfitId: 'starlight' }, at)).toBe(poor)
    const late = kid({ visit: { day: today, seconds: HOME_VISIT_SECONDS } })
    expect(changeCamp(late, { type: 'outfit', outfitId: 'starlight' }, at)).toBe(late)
  })
})

describe('Kvällslägret: hela boden öppen', () => {
  it('allt utom godiset kan köpas så snart lägret är upplåst, även för det yngsta barnet', () => {
    const fk = { ...kid({ coins: 1000 }), schoolYear: 'F' as const, seenWorlds: [], conqueredWorlds: [] }
    for (const item of CAMP_CATALOG.filter((i) => i.kind !== 'treat')) expect(isCampUnlockMet(item.unlock, fk)).toBe(true)
    const stars = changeCamp(fk, buy('star-lights', 'x'), at)
    expect(stars.petProgress.items.map((i) => i.itemId)).toEqual(['star-lights'])
  })

  it('bara följeslagarmantlarna väntar på rätt vän', () => {
    const fk = { ...kid(), seenWorlds: [], conqueredWorlds: [] }
    const locked = OUTFITS.filter((o) => !isCampUnlockMet(o.unlock, fk)).map((o) => o.id)
    expect(locked).toEqual(['dune-companion', 'reef-companion', 'crystal-companion'])
  })
})

describe('Kvällslägret: godis till vännerna', () => {
  it('varje vän har två godissorter, och de syns först när den vännen bor i lägret', () => {
    const treats = CAMP_CATALOG.filter((i) => i.kind === 'treat')
    for (const species of ['woodland-frog', 'dune-fox', 'reef-axolotl', 'crystal-dragon']) {
      expect(treats.filter((t) => t.unlock.kind === 'pet-species' && t.unlock.species === species)).toHaveLength(2)
    }
    const onlyFrog = kid()
    expect(treats.filter((t) => isCampUnlockMet(t.unlock, onlyFrog)).map((t) => t.id))
      .toEqual(['frog-fly-cake', 'frog-lily-nectar'])
    // Rävens godis går inte att köpa förrän räven flyttat in.
    expect(changeCamp(onlyFrog, buy('fox-honey-cake', 'h'), at)).toBe(onlyFrog)
    const withFox = kid({ pets: [frog, fox] })
    expect(changeCamp(withFox, buy('fox-honey-cake', 'h'), at).petProgress.coins).toBe(170)
  })

  it('godis köps en gång och finns sedan alltid i skålen — det tar aldrig slut', () => {
    let c = changeCamp(kid(), buy('frog-fly-cake', 'f1'), at)
    expect(ownedTreats(c, 'woodland-frog').map((t) => t.id)).toEqual(['frog-fly-cake'])
    // Ett andra köp av samma godis nekas (finns redan för alltid).
    expect(changeCamp(c, buy('frog-fly-cake', 'f2'), at)).toBe(c)
    // Att mata förbrukar inget.
    c = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'feed' }, at)
    expect(ownedTreats(c, 'woodland-frog')).toHaveLength(1)
    // Godis kan inte ställas fram i lägret.
    expect(changeCamp(c, { type: 'place', instanceId: 'f1', point: 'toy-1' }, at)).toBe(c)
  })
})

describe('Kvällslägret: lek', () => {
  it('lek sparas som minne, kostar inget och går inte medan vännen sover', () => {
    let c = kid()
    c = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'play' }, at)
    expect(c.petProgress.pets[0].care?.lastPlayedAt).toBe(at.toISOString())
    expect(c.petProgress.coins).toBe(200)
    c = changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'rest' }, at)
    expect(changeCamp(c, { type: 'care', petId: 'first-pet', activity: 'play' }, at)).toBe(c)
  })
})

describe('Tidsmaskinen i handelsboden', () => {
  it('köps en gång, ligger aldrig i lägret och ger åldersvalet', () => {
    const c = kid({ coins: 200 })
    const bought = changeCamp(c, buy('time-machine', 'tm-1'), at)
    expect(bought.petProgress.coins).toBe(80)
    expect(bought.petProgress.items).toHaveLength(1)
    expect(changeCamp(bought, buy('time-machine', 'tm-2'), at)).toBe(bought)
  })
})

describe('Omsorgen sparas sparsamt', () => {
  it('samma omsorg inom en minut ändrar inget — ingen ny sparning', () => {
    const fed = changeCamp(kid(), { type: 'care', petId: 'first-pet', activity: 'feed' }, at)
    expect(changeCamp(fed, { type: 'care', petId: 'first-pet', activity: 'feed' }, new Date(at.getTime() + 20_000))).toBe(fed)
    const later = changeCamp(fed, { type: 'care', petId: 'first-pet', activity: 'feed' }, new Date(at.getTime() + 61_000))
    expect(later).not.toBe(fed)
    // Annan omsorg räknas för sig.
    expect(changeCamp(fed, { type: 'care', petId: 'first-pet', activity: 'play' }, at)).not.toBe(fed)
  })
})

describe('Kvällslägret: längsta tittut och ljusplatser (dec 2026)', () => {
  it('sparar bara ett NYTT rekord — annars samma objekt (ingen onödig sparning)', () => {
    const c = kid()
    const first = changeCamp(c, { type: 'peek-best', petId: frog.id, round: 3 }, at)
    expect(first.petProgress.pets[0].peekBest).toBe(3)
    expect(changeCamp(first, { type: 'peek-best', petId: frog.id, round: 3 }, at)).toBe(first)
    expect(changeCamp(first, { type: 'peek-best', petId: frog.id, round: 2 }, at)).toBe(first)
    expect(changeCamp(first, { type: 'peek-best', petId: 'finns-inte', round: 9 }, at)).toBe(first)
    // Rekordet rör aldrig mynt eller skolarbete.
    expect(first.petProgress.coins).toBe(c.petProgress.coins)
    expect(first.skills).toBe(c.skills)
  })
  it('det finns en ljusplats för varje ljus som går att äga', () => {
    const lights = CAMP_CATALOG.filter((i) => i.kind === 'light').reduce((n, i) => n + (typeof i.maxOwned === 'number' ? i.maxOwned : 0), 0)
    expect(CAMP_POINTS.filter((p) => p.kind === 'light').length).toBeGreaterThanOrEqual(lights)
  })
})

describe('lägrets platser', () => {
  // Rutan en sak tar på marken: bredden i procent, höjden uppskattad till
  // 0,9 × bredden (scenen är 3:2, sakerna ungefär 5:3), förankrad som i
  // camp.css (85 % ovanför punkten). Ljusen hänger och räknas inte.
  const box = (p: (typeof CAMP_POINTS)[number]) => {
    const h = p.width * 0.9
    return { x0: p.x - p.width / 2, x1: p.x + p.width / 2, y0: p.y - h * 0.85, y1: p.y + h * 0.15 }
  }
  it('inga två saker på marken täcker varandra', () => {
    const ground = CAMP_POINTS.filter((p) => p.kind !== 'light')
    for (const a of ground) for (const b of ground) {
      if (a.id >= b.id) continue
      const A = box(a), B = box(b)
      const w = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0)
      const h = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0)
      expect(w > 1.5 && h > 1.5, `${a.id} och ${b.id} överlappar`).toBe(false)
    }
  })
  it('ingen sak står under hjälten', () => {
    // Hjälten: 55–66 % i sidled, fötterna vid 72 % (camp.css .camp-player).
    for (const p of CAMP_POINTS.filter((q) => q.kind !== 'light')) {
      const B = box(p)
      const w = Math.min(B.x1, 66) - Math.max(B.x0, 55)
      expect(w > 1.5 && B.y0 < 70, `${p.id} står under hjälten`).toBe(false)
    }
  })
})

describe('gläntan och kvällsvädret', () => {
  it('det finns en lekplats för varje leksak som går att äga', () => {
    const toys = CAMP_CATALOG.filter((i) => i.kind === 'toy').reduce((n, i) => n + (i.maxOwned === 'pets' ? 4 : i.maxOwned), 0)
    expect(CAMP_POINTS.filter((p) => p.kind === 'toy').length).toBeGreaterThanOrEqual(toys)
  })
  it('de fyra första platserna är vännernas sovplatser (CampView räknar med det)', () => {
    expect(CAMP_POINTS.slice(0, 4).map((p) => p.kind)).toEqual(['bed', 'bed', 'bed', 'bed'])
  })
  it('vädret är samma hela kvällen och alla sorter förekommer under en månad', () => {
    expect(campWeather('2026-12-20')).toBe(campWeather('2026-12-20'))
    const seen = new Set(Array.from({ length: 31 }, (_, d) => campWeather(`2027-01-${String(d + 1).padStart(2, '0')}`)))
    expect([...seen].sort()).toEqual(['clear', 'fireflies', 'northern-lights', 'shooting-star'])
  })
})

describe('snögubben (vintern)', () => {
  const build = { type: 'snowman-build' } as const

  it('byggs i tre steg och stannar där — utan att röra mynt eller saker', () => {
    let c = kid()
    for (const step of [1, 2, 3]) {
      c = changeCamp(c, build, at)
      expect(c.petProgress.snowman).toEqual({ step, scarf: 0, hat: 0, nose: 0 })
    }
    expect(changeCamp(c, build, at)).toBe(c)
    expect(c.petProgress.coins).toBe(200)
    expect(c.petProgress.items).toEqual([])
  })

  it('valen går först när gubben är klar, och samma val igen ändrar inget', () => {
    const half = kid({ snowman: { step: 2, scarf: 0, hat: 0, nose: 0 } })
    expect(changeCamp(half, { type: 'snowman-pick', part: 'hat', option: 1 }, at)).toBe(half)
    const done = kid({ snowman: { step: 3, scarf: 0, hat: 0, nose: 0 } })
    const picked = changeCamp(done, { type: 'snowman-pick', part: 'hat', option: 1 }, at)
    expect(picked.petProgress.snowman).toEqual({ step: 3, scarf: 0, hat: 1, nose: 0 })
    expect(changeCamp(picked, { type: 'snowman-pick', part: 'hat', option: 1 }, at)).toBe(picked)
  })

  it('en profil utan snögubbe (äldre sparfil) börjar från noll', () => {
    const c = kid()
    expect(c.petProgress.snowman).toBeUndefined()
    expect(changeCamp(c, build, at).petProgress.snowman?.step).toBe(1)
  })
})

describe('världsgåvorna i gläntan', () => {
  const withGifts = (ids: string[], patch: Partial<ChildProfile['petProgress']> = {}): ChildProfile => ({ ...kid(patch), worldGifts: ids })
  const all = ['dalen-blomfro', 'dalen-sifferboll', 'dalen-lykta', 'dalen-sigill', 'skogen-drakboll', 'skogen-baner', 'brak-honung', 'brak-snokudde']
  const show = (giftId: string, on = true) => ({ type: 'gift-show', giftId, show: on }) as const

  it('utan eget val står de tre senaste lägergåvorna framme — aldrig kartans eller bossens', () => {
    expect(shownGifts(withGifts(all))).toEqual(['skogen-baner', 'brak-honung', 'brak-snokudde'])
    expect(shownGifts(withGifts(['dalen-blomfro', 'dalen-sigill']))).toEqual([])
  })

  it('barnet ställer fram och lägger tillbaka, högst fyra åt gången', () => {
    let c = withGifts(all)
    c = changeCamp(c, show('dalen-lykta'), at)
    expect(shownGifts(c)).toHaveLength(GIFTS_OUT_MAX)
    expect(changeCamp(c, show('dalen-sifferboll'), at)).toBe(c) // fullt
    c = changeCamp(c, show('brak-honung', false), at)
    c = changeCamp(c, show('dalen-sifferboll'), at)
    expect(shownGifts(c)).toEqual(['skogen-baner', 'brak-snokudde', 'dalen-lykta', 'dalen-sifferboll'])
  })

  it('nekar gåvor barnet inte äger, kartgåvor och val som inget ändrar', () => {
    const c = withGifts(all)
    expect(changeCamp(c, show('samband-spokboll'), at)).toBe(c)
    expect(changeCamp(c, show('dalen-blomfro'), at)).toBe(c)
    expect(changeCamp(c, show('brak-honung'), at)).toBe(c)
    expect(changeCamp(c, show('dalen-lykta', false), at)).toBe(c)
  })
})

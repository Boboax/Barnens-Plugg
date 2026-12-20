import type { ChildProfile } from './types'

/* ============================================================
   Kvällslägrets handelsbod: EN katalog, en prislista.

   Priserna är satta en gång mot dagsmynten (20 per dag): inget kostar
   mer än 140, alltså högst en veckas träning. Dyrare varor gör butiken
   till målet i stället för träningen (Deci & Ryan — se PLAN-LAGER).

   Hela boden är öppen så snart lägret är upplåst (barnet har hittat sin
   första vän) — förälderns beslut okt 2026. Världsknutna upplåsningar gav
   det yngsta barnet en halvtom bod i åratal. Det enda som väntar på
   barnets resa är följeslagarmantlarna: de kräver rätt vän i lägret.
   ============================================================ */

/** 'tent' har ingen flyttbar plats — tältet står alltid vid elden.
    'treat' ställs inte heller fram: godiset hamnar i godisskålen i lyan.
    'gadget' (tidsmaskinen) bor också i lyan, som en knapp. */
export type CampKind = 'bed' | 'rug' | 'light' | 'toy' | 'storage' | 'tent' | 'treat' | 'gadget'

export type CampUnlock =
  | { kind: 'always' }
  | { kind: 'pet-species'; species: string }

export interface CampCatalogItem {
  id: string
  name: string
  price: number
  kind: CampKind
  /** Bildnyckel under public/art/camp/items/ (UI:t bygger sökvägen —
      domänlagret känner inte till byggmiljöns base-path). */
  art: string
  description: string
  unlock: CampUnlock
  /** 'pets' = en per husdjur (bäddar). */
  maxOwned: number | 'pets'
}

export const CAMP_CATALOG: readonly CampCatalogItem[] = [
  {
    id: 'fern-bed', name: 'Ormbunksbädd', price: 40, kind: 'bed', art: 'moss-bed',
    description: 'Flätad bädd med mjuk mossa och en varm filt.',
    unlock: { kind: 'always' }, maxOwned: 'pets',
  },
  {
    id: 'moon-bed', name: 'Månkudde', price: 60, kind: 'bed', art: 'moon-bed',
    description: 'En mjuk plats under en broderad måne.',
    unlock: { kind: 'always' }, maxOwned: 'pets',
  },
  {
    // Tältet ritas i lägret FÖRST när det är köpt — barnet ska inte köpa
    // något det redan ser (granskningen, punkt C).
    id: 'pet-tent', name: 'Husdjurstält', price: 100, kind: 'tent', art: 'pet-tent',
    description: 'Ett eget litet krypin med öppen dörr.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'sun-rug', name: 'Solmatta', price: 40, kind: 'rug', art: 'camp-rug',
    description: 'Samla vännerna på en mjuk vävd matta.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'camp-lantern', name: 'Lägerlykta', price: 40, kind: 'light', art: 'camp-lantern',
    description: 'Ett varmt litet ljus vid en sovplats.',
    unlock: { kind: 'always' }, maxOwned: 2,
  },
  {
    id: 'star-lights', name: 'Stjärnlyktor', price: 80, kind: 'light', art: 'star-lights',
    description: 'Fem stjärnor som lyser tillsammans.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'play-log', name: 'Lekstock', price: 60, kind: 'toy', art: 'play-log',
    description: 'En tunnel och en hängande leksak.',
    unlock: { kind: 'always' }, maxOwned: 2,
  },
  /* Leksaker med EGEN lek (dec 2026, Tillägg 9 A): ett tryck vid elden
     gör något man ser och hör — bubblor stiger, snurran snurrar, trumman
     låter. Ren lek: inga mynt, ingen tid, inget sparas. */
  {
    id: 'toy-bubbles', name: 'Såpbubblor', price: 60, kind: 'toy', art: 'toy-bubbles',
    description: 'Blås bubblor som vännerna jagar.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'toy-pinwheel', name: 'Vindsnurra', price: 40, kind: 'toy', art: 'toy-pinwheel',
    description: 'Snurrar i kvällsbrisen när någon blåser.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'toy-drum', name: 'Trumma', price: 80, kind: 'toy', art: 'toy-drum',
    description: 'Slå takten så dansar tonerna.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    // Äldsta barnets idé (okt 2026): få vännerna små igen när man vill. Bara
    // utseendet — tillväxten (behärskade moment) räknas vidare som vanligt,
    // och man kan alltid åka tillbaka till "nu". Aldrig framåt i tiden:
    // äldre än vännen faktiskt vuxit går inte (växandet hör till lärandet).
    id: 'time-machine', name: 'Tidsmaskin', price: 120, kind: 'gadget', art: 'time-machine',
    description: 'Snurra tiden bakåt — se din vän som liten igen, och tillbaka till nu.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  {
    id: 'treasure-chest', name: 'Skattkista', price: 80, kind: 'storage', art: 'treasure-chest',
    description: 'En plats för lägrets små skatter.',
    unlock: { kind: 'always' }, maxOwned: 1,
  },
  /* Godis: varje vän har två favoriter som syns i boden först när den
     vännen bor i lägret. Köps EN gång och finns sedan alltid i godisskålen
     — det tar aldrig slut. Förbrukningsvaror hade blivit ett behov att
     fylla på (en mätare i förklädnad), och lägret har medvetet inga behov
     (princip 3, PEDAGOGIK → Kvällslägret). Grundgodiset är gratis. */
  {
    id: 'frog-fly-cake', name: 'Knaprig flugkaka', price: 30, kind: 'treat', art: 'treat-frog-fly-cake',
    description: 'Grodans absoluta favorit. Krispig och lite kittlig.',
    unlock: { kind: 'pet-species', species: 'woodland-frog' }, maxOwned: 1,
  },
  {
    id: 'frog-lily-nectar', name: 'Näckrosnektar', price: 50, kind: 'treat', art: 'treat-frog-lily-nectar',
    description: 'Söt nektar från dammens finaste näckros.',
    unlock: { kind: 'pet-species', species: 'woodland-frog' }, maxOwned: 1,
  },
  {
    id: 'fox-honey-cake', name: 'Honungskaka', price: 30, kind: 'treat', art: 'treat-fox-honey-cake',
    description: 'Räven slickar honungen ur varenda skrymsle.',
    unlock: { kind: 'pet-species', species: 'dune-fox' }, maxOwned: 1,
  },
  {
    id: 'fox-cactus-fig', name: 'Kaktusfikon', price: 50, kind: 'treat', art: 'treat-fox-cactus-fig',
    description: 'Saftig frukt från ökenkaktusen — utan taggar.',
    unlock: { kind: 'pet-species', species: 'dune-fox' }, maxOwned: 1,
  },
  {
    id: 'axolotl-mussel', name: 'Musselgodis', price: 30, kind: 'treat', art: 'treat-axolotl-mussel',
    description: 'Små havsgodisar som axolotlen mumsar i ett nafs.',
    unlock: { kind: 'pet-species', species: 'reef-axolotl' }, maxOwned: 1,
  },
  {
    id: 'axolotl-bubble-jelly', name: 'Bubbelgelé', price: 50, kind: 'treat', art: 'treat-axolotl-bubble-jelly',
    description: 'Gelé som pirrar som bubblor i vattnet.',
    unlock: { kind: 'pet-species', species: 'reef-axolotl' }, maxOwned: 1,
  },
  {
    id: 'dragon-ember-berry', name: 'Glödbär', price: 30, kind: 'treat', art: 'treat-dragon-ember-berry',
    description: 'Varma bär som lyser som små lyktor.',
    unlock: { kind: 'pet-species', species: 'crystal-dragon' }, maxOwned: 1,
  },
  {
    id: 'dragon-crystal-candy', name: 'Kristallkaramell', price: 50, kind: 'treat', art: 'treat-dragon-crystal-candy',
    description: 'En glittrande karamell som knastrar som is.',
    unlock: { kind: 'pet-species', species: 'crystal-dragon' }, maxOwned: 1,
  },
]

/** Godiset en art kan få ur skålen (köpt), i katalogordning. */
export const ownedTreats = (child: ChildProfile, species: string): CampCatalogItem[] =>
  CAMP_CATALOG.filter((item) => item.kind === 'treat'
    && item.unlock.kind === 'pet-species' && item.unlock.species === species
    && ownsCampItem(child, item.id))

export interface CampPoint {
  id: string
  name: string
  kind: CampKind
  /** Position och bredd i procent av lägerbildens yta. */
  x: number
  y: number
  width: number
}

// Platserna är utlagda så att INGA två saker täcker varandra när allt är
// framställt, och så att hjälten (55–66 %, ner till 72 %) och elden går fria
// (dec 2026: mattan låg över en sovplats, lekstocken under hjältens fötter).
// `camp.test.ts` vaktar att rutorna inte överlappar.
export const CAMP_POINTS: readonly CampPoint[] = [
  { id: 'bed-1', name: 'Sovplats vid tältet', kind: 'bed', x: 22, y: 66, width: 17 },
  { id: 'bed-2', name: 'Sovplats vid stenarna', kind: 'bed', x: 77, y: 94, width: 15 },
  { id: 'bed-3', name: 'Sovplats vid stenen', kind: 'bed', x: 76, y: 73, width: 15 },
  { id: 'bed-4', name: 'Sovplats vid ormbunken', kind: 'bed', x: 13, y: 86, width: 15 },
  { id: 'rug-1', name: 'Samlingsplatsen', kind: 'rug', x: 42, y: 83, width: 24 },
  { id: 'light-1', name: 'Ljuset vid tältet', kind: 'light', x: 12, y: 58, width: 13 },
  { id: 'light-2', name: 'Ljuset vid skogsbrynet', kind: 'light', x: 86, y: 58, width: 19 },
  // Tre ljus går att äga (två lyktor + stjärnlyktorna) — då behövs tre
  // platser, annars gick det sista köpet aldrig att ställa fram (dec 2026).
  { id: 'light-3', name: 'Ljuset vid sjön', kind: 'light', x: 57, y: 42, width: 12 },
  { id: 'toy-1', name: 'Lekplats vid stigen', kind: 'toy', x: 64, y: 86, width: 11 },
  { id: 'toy-2', name: 'Lekplats vid tältet', kind: 'toy', x: 26, y: 93, width: 11 },
  // Fem leksaker går att äga men bara tre ryms — en leksak som ställs på en
  // upptagen plats byter med den som stod där (engine/camp.ts, 'place').
  { id: 'toy-3', name: 'Lekplats i gläntan', kind: 'toy', x: 34, y: 63, width: 10 },
  { id: 'storage-1', name: 'Skattplatsen', kind: 'storage', x: 91, y: 80, width: 14 },
  { id: 'storage-2', name: 'Bokplatsen', kind: 'storage', x: 36, y: 53, width: 10 },
  // Gläntan (dec 2026, Tillägg 9 G): lägerbilden är dubbelt så bred och
  // rullas i sidled. x över 100 ligger i den högra halvan — samma enhet
  // som förut (procent av EN skärmbredd), så gamla platser står kvar.
  // Nya platser läggs SIST: de fyra första är vännernas sovplatser.
  { id: 'toy-4', name: 'Lekplats vid bryggan', kind: 'toy', x: 126, y: 80, width: 11 },
  { id: 'toy-5', name: 'Lekplats vid lyktstolpen', kind: 'toy', x: 168, y: 84, width: 11 },
  { id: 'rug-2', name: 'Gläntans samlingsplats', kind: 'rug', x: 148, y: 94, width: 24 },
  { id: 'bed-5', name: 'Sovplats i gläntan', kind: 'bed', x: 186, y: 72, width: 15 },
]

/** Kvällsvädret (Tillägg 9 D): bestäms av datumet, samma hela kvällen och
    lika för alla — bara stämning, aldrig belöning. Varannan kväll ungefär
    är himlen som vanligt, så att vädret förblir något att upptäcka. */
export type CampWeather = 'clear' | 'fireflies' | 'northern-lights' | 'shooting-star'
const WEATHER_CYCLE: readonly CampWeather[] = ['clear', 'fireflies', 'clear', 'northern-lights', 'clear', 'shooting-star', 'fireflies']
export function campWeather(day: string): CampWeather {
  let h = 0
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return WEATHER_CYCLE[h % WEATHER_CYCLE.length]
}

export const catalogItem = (id: string): CampCatalogItem | undefined =>
  CAMP_CATALOG.find((item) => item.id === id)

export const campPoint = (id: string | undefined): CampPoint | undefined =>
  CAMP_POINTS.find((point) => point.id === id)

export function isCampUnlockMet(unlock: CampUnlock, child: ChildProfile): boolean {
  const pets = child.petProgress.pets
  switch (unlock.kind) {
    case 'always': return true
    case 'pet-species': return pets.some((pet) => pet.species === unlock.species)
  }
}

/** Hur många av varan barnet kan äga. Bäddar följer antalet vänner. */
export const campItemLimit = (item: CampCatalogItem, child: ChildProfile): number =>
  item.maxOwned === 'pets' ? child.petProgress.pets.length : item.maxOwned

export const ownsCampItem = (child: ChildProfile, itemId: string): boolean =>
  child.petProgress.items.some((owned) => owned.itemId === itemId)

/* Mantlarna är MÅLADE (dec 2026, Tillägg 9 C): en bild per hjälte och
   mantel, så tyg och veck ser ut som resten av lägret. De syns bara i lägret
   (striden får dem i etapp 3). Alla är öppna utom följeslagarmantlarna,
   som kräver rätt vän i lägret. */
export interface Outfit {
  id: string
  name: string
  color: string
  trim: string
  /** Bildnyckel för den målade manteln: art/camp/mantles/mantle-{hjälte}-{art}.
      Saknas = hjälten i sina egna resekläder. */
  art?: string
  price: number
  unlock: CampUnlock
}

export const OUTFITS: readonly Outfit[] = [
  { id: 'traveller', name: 'Resenärens dräkt', color: '#33694c', trim: '#c9ac68', price: 0, unlock: { kind: 'always' } },
  {
    id: 'starlight', name: 'Stjärnmantel', color: '#544078', trim: '#e4cba0', art: 'starlight', price: 80,
    unlock: { kind: 'always' },
  },
  {
    id: 'sunset', name: 'Solnedgångsmantel', color: '#a74f32', trim: '#f0bf63', art: 'sunset', price: 100,
    unlock: { kind: 'always' },
  },
  {
    id: 'moss-companion', name: 'Skogsgrodans mantel', color: '#477044', trim: '#b9d47a', art: 'moss', price: 120,
    unlock: { kind: 'pet-species', species: 'woodland-frog' },
  },
  {
    id: 'dune-companion', name: 'Sandrävens mantel', color: '#9a6338', trim: '#f0cd79', art: 'dune', price: 120,
    unlock: { kind: 'pet-species', species: 'dune-fox' },
  },
  {
    id: 'reef-companion', name: 'Korallaxolotlens mantel', color: '#39777c', trim: '#f09b9c', art: 'reef', price: 120,
    unlock: { kind: 'pet-species', species: 'reef-axolotl' },
  },
  {
    id: 'crystal-companion', name: 'Kristalldrakens mantel', color: '#5d4a7a', trim: '#6fd3cf', art: 'crystal', price: 120,
    unlock: { kind: 'pet-species', species: 'crystal-dragon' },
  },
]

export const outfitById = (id: string | undefined): Outfit =>
  OUTFITS.find((outfit) => outfit.id === id) ?? OUTFITS[0]

export const ownsOutfit = (child: ChildProfile, outfit: Outfit): boolean =>
  outfit.price === 0 || (child.petProgress.outfits?.includes(outfit.id) ?? false)

/** Köpta mantlar visas alltid; övriga först när de låsts upp. */
export const visibleOutfits = (child: ChildProfile): Outfit[] =>
  OUTFITS.filter((outfit) => ownsOutfit(child, outfit) || isCampUnlockMet(outfit.unlock, child))

/** Äger barnet tidsmaskinen? */
export const ownsTimeMachine = (child: ChildProfile): boolean =>
  child.petProgress.items.some((i) => i.itemId === 'time-machine')

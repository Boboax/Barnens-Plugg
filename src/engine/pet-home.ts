import type { ChildProfile } from '../domain/types'
import { dayWorkDone } from './daywork'
import {
  DAILY_PET_COINS, FIRST_PET_SPECIES, HABIT_DAYS, HOME_PEEK_SECONDS, HOME_VISIT_SECONDS, PET_ORDER,
  type CampPet, type PetProgress, type PetSpeciesId, type PetStage,
} from '../domain/pet-home'
import type { MasteryState } from '../domain/types'

/* ============================================================
   Kvällslägrets vana: dagsmynt, upptäckt och lägertid.

   Rena funktioner på ETT barn. Oförändrat barn returneras som samma
   objekt — då stämplar store.patchChild inte updatedAt, och en no-op
   (dubbeltryck, StrictMode-effekt) blir aldrig en synk eller ett köp.
   Inget här rör skills, answers eller usageSeconds.
   ============================================================ */

/** Lokal kalenderdag: ett kvällspass ska tillhöra samma dag som barnet ser
    (todayISO i store är UTC och byter dag mitt i en svensk kväll). */
export function petDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const withProgress = (child: ChildProfile, patch: Partial<PetProgress>): ChildProfile => ({
  ...child,
  petProgress: { ...child.petProgress, ...patch },
})

/**
 * Ett AVSLUTAT pass ger dagens mynt — det första per lokal kalenderdag,
 * och "pass" är all träning som spelats till slut: övningspass, blixtrunda,
 * koll, boss eller väktare (de senare anropar med completed = planned = 1).
 * oavsett antal rätt (vana, inte prestation). Avbrutna eller tomma pass
 * ger inget. Klockan bakåt ger inget (jämförelsen är `>=` på datumsträngen).
 *
 * Varje avslutat pass (inte bara dagens första) kan också väcka nästa
 * vän: grodan efter första passet, sedan en vän per milstolpe
 * (friendsEarned). Bara EN upptäckt väntar åt gången — en tioåring som
 * redan passerat alla milstolpar får vännerna en i taget, pass för pass,
 * i stället för fyra på en gång. Vännen kommer "från" världen barnet
 * just tränade i.
 */
export function completePetPractice(
  child: ChildProfile,
  completed: number,
  planned: number,
  worldId: string,
  at: Date,
): ChildProfile {
  if (!Number.isInteger(planned) || planned < 1 || completed !== planned) return child
  const p = child.petProgress
  const day = petDay(at)
  const firstToday = p.lastPracticeDay < day
  const species = p.encounter ? undefined : nextFriendSpecies(child)
  if (!firstToday && !species) return child
  const counted = firstToday ? withProgress(child, { practiceDays: (p.practiceDays ?? 0) + 1 }) : child
  // En ny träningsdag kan i sig vara milstolpen (var tionde dag).
  const next = p.encounter ? undefined : nextFriendSpecies(counted)
  return withProgress(counted, {
    ...(firstToday ? { coins: p.coins + DAILY_PET_COINS, lastPracticeDay: day } : {}),
    encounter: next ? { species: next, worldId } : p.encounter,
  })
}

/* ---------- Etapp 2: milstolpar och tillväxt ---------- */

/** Moment som räknas som behärskade. 'needs-review' var behärskat och
    räknas fortfarande — annars kunde en vän krympa när ett moment går
    till repetition, och en vän får aldrig krympa. */
const GROWN: ReadonlySet<MasteryState> = new Set<MasteryState>(['mastered', 'star', 'needs-review'])

export const masteredCount = (child: ChildProfile): number =>
  Object.values(child.skills).filter((s) => GROWN.has(s.mastery)).length

/** Barnets milstolpar just nu: besegrade årsväktare (skänkta fjärranår
    ligger inte i conqueredYears och räknas inte), världsbossar och klarade
    blixtpass. Barnets egna framsteg — aldrig poäng eller tid (princip 3). */
export function milestoneCounts(child: ChildProfile): { years: number; worlds: number; blixt: number; habit: number } {
  return {
    years: child.conqueredYears?.length ?? 0,
    worlds: child.conqueredWorlds?.length ?? 0,
    // Sparas kvar i utgångsläget för gamla profilers skull, men ger inga
    // nya vänner längre (se friendsEarned).
    blixt: Object.values(child.blixt ?? {}).filter((b) => b?.cleared === true).length,
    habit: Math.floor((child.petProgress.practiceDays ?? 0) / HABIT_DAYS),
  }
}

/**
 * Hur många vänner barnet har förtjänat: grodan (första passet) och sedan
 * en ny vän för varje NY milstolpe — nästa årsväktare, nästa världsboss,
 * nästa klarade blixt. Milstolpar som redan var nådda när räkningen
 * startade (milestoneBase) räknas inte: förr räknades de bakåt, och ett
 * barn med gamla framsteg fick då flera vänner samma dag (förälderns
 * iakttagelse okt 2026). En ny vän ska vara belöningen för något barnet
 * just har klarat.
 */
export function friendsEarned(child: ChildProfile): number {
  const base = child.petProgress.milestoneBase
  if (!base) return 1
  const now = milestoneCounts(child)
  // Blixtpassen räknas inte längre (fart är ingen milstolpe, princip 3) —
  // träningsvanan har tagit deras plats. Utgångsläge utan habit = 0:
  // träningsdagarna räknas från när regeln kom, så inget räknas bakåt.
  const fresh = Math.max(0, now.years - base.years) + Math.max(0, now.worlds - base.worlds) + Math.max(0, now.habit - (base.habit ?? 0))
  return Math.min(PET_ORDER.length, base.friends + fresh)
}

/** Startar räkningen av nya milstolpar för barn som redan har vänner men
    inget utgångsläge (de som hade vänner innan regeln kom). Vännerna barnet
    redan har får det behålla — en vän tas aldrig ifrån barnet. Samma objekt
    tillbaka när inget behöver göras. */
export function settleMilestoneBase(child: ChildProfile): ChildProfile {
  const p = child.petProgress
  if (p.milestoneBase || p.pets.length === 0) return child
  return withProgress(child, { milestoneBase: { friends: p.pets.length, ...milestoneCounts(child) } })
}

/** Nästa vän som väntar bakom stenen, eller undefined. */
export function nextFriendSpecies(child: ChildProfile): PetSpeciesId | undefined {
  const pets = child.petProgress.pets
  if (pets.length === 0) return FIRST_PET_SPECIES
  if (pets.length >= friendsEarned(child)) return undefined
  return PET_ORDER.find((s) => !pets.some((pet) => pet.species === s))
}

/** Tillväxt sedan vännen hittades, i behärskade moment: 0–4 unge,
    5–11 ung, 12–24 vuxen, 25+ följeslagare. Höjt från 3/7/13 på förälderns
    begäran (okt 2026): följeslagaren ska vara ett långt mål — ungefär ett
    halvårs träning — inte något en tioåring når efter några pass. */
export const STAGE_FROM = [0, 5, 12, 25] as const

/** Aktuell version av tillväxtreglerna (CampPet.growthV). */
export const GROWTH_VERSION = 2

/**
 * Vännens stadium. Räknas vid varje rendering, så det aldrig kan bli fel i
 * synken, och kan aldrig sjunka under det barnet redan sett (seenStage) —
 * en vän krymper aldrig, inte ens om gränserna höjs. En vän som ännu inte
 * startats om enligt dagens regler (restartPetGrowth) visas som unge.
 */
export function petStage(child: ChildProfile, pet: CampPet): PetStage {
  if (pet.growthV !== GROWTH_VERSION || pet.masteredAtFound === undefined) return 1
  const growth = masteredCount(child) - pet.masteredAtFound
  const fromGrowth = STAGE_FROM.filter((n) => growth >= n).length || 1
  return Math.max(fromGrowth, pet.seenStage ?? 1) as PetStage
}

/** Så många behärskade moment till behövs innan vännen växer nästa steg —
    null när vännen är fullvuxen eller inte följer tillväxtreglerna. Visas i
    minnesboken, så barnet ser att det är LÄRANDET som får vännen att växa. */
export function momentsToNextStage(child: ChildProfile, pet: CampPet): number | null {
  if (pet.growthV !== GROWTH_VERSION || pet.masteredAtFound === undefined) return null
  const growth = masteredCount(child) - pet.masteredAtFound
  const next = STAGE_FROM.find((n) => n > growth)
  return next === undefined ? null : next - growth
}

/**
 * Förälderns beslut (okt 2026): ALLA vänner växer upp tillsammans med
 * barnet — även de som fanns innan tillväxten byggdes. En sådan vän startas
 * om EN gång som unge, med tillväxten räknad från nu (moment som diagnosen
 * placerade barnet på räknas aldrig), och barnet får en vänlig ruta som
 * förklarar varför ("växer upp med dig") så att det inte känns som att
 * vännen krympt. Samma objekt om inget behöver ändras.
 */
export function restartPetGrowth(child: ChildProfile): ChildProfile {
  const p = child.petProgress
  if (!p.pets.some((pet) => pet.growthV !== GROWTH_VERSION)) return child
  const count = masteredCount(child)
  return withProgress(child, {
    pets: p.pets.map((pet) => {
      if (pet.growthV === GROWTH_VERSION) return pet
      // Hittad som unge under etapp 2:s första dag (startpunkt finns, aldrig
      // sedd som vuxen) — behåll startpunkten, ingen ruta behövs.
      const shownAsAdult = pet.masteredAtFound === undefined || (pet.seenStage ?? 1) >= 3
      return shownAsAdult
        ? { ...pet, masteredAtFound: count, seenStage: 1, growthV: GROWTH_VERSION, freshStart: true }
        : { ...pet, growthV: GROWTH_VERSION }
    }),
  })
}

/** Barnet har läst rutan om omstarten. */
export function dismissFreshStart(child: ChildProfile, petId: string): ChildProfile {
  const p = child.petProgress
  if (!p.pets.some((pet) => pet.id === petId && pet.freshStart)) return child
  return withProgress(child, { pets: p.pets.map((pet) => (pet.id === petId ? { ...pet, freshStart: undefined } : pet)) })
}

/**
 * Momenten barnet senast klarade (nyast först) — till "har växt!"-rutan, så
 * att vännens växande pekar på det barnet faktiskt lärde sig och inte på
 * mynt eller tid. Momenten saknar tidsstämpel för behärskning; den läses ur
 * svarshistoriken: senaste rätta svaret i en kunskapskoll (äldre data: boss)
 * för ett moment som i dag räknas som behärskat.
 */
export function recentlyLearned(child: ChildProfile, max = 2): string[] {
  const latest = new Map<string, string>()
  for (const a of child.answers) {
    if (!a.correct || (a.context !== 'koll' && a.context !== 'boss')) continue
    const skill = child.skills[a.momentId]
    if (!skill || !GROWN.has(skill.mastery)) continue
    if ((latest.get(a.momentId) ?? '') < a.at) latest.set(a.momentId, a.at)
  }
  return [...latest.entries()].sort((a, b) => (a[1] < b[1] ? 1 : -1)).slice(0, max).map(([id]) => id)
}

/** Har vännen vuxit sedan barnet senast såg den? (för "har växt!"-rutan) */
export const petGrewUnseen = (child: ChildProfile, pet: CampPet): boolean =>
  petStage(child, pet) > (pet.seenStage ?? 1)

/** Barnet har sett att vännen växt. Samma objekt om inget ändras. */
export function markPetGrowthSeen(child: ChildProfile, petId: string): ChildProfile {
  const p = child.petProgress
  const pet = p.pets.find((v) => v.id === petId)
  if (!pet || !petGrewUnseen(child, pet)) return child
  const stage = petStage(child, pet)
  return withProgress(child, { pets: p.pets.map((v) => (v.id === petId ? { ...v, seenStage: stage } : v)) })
}

/** Barnet namnger vännen bakom stenen. Kräver en väntande upptäckt; samma
    art kan aldrig adopteras två gånger. */
export function adoptPet(child: ChildProfile, name: string, at: Date): ChildProfile {
  const p = child.petProgress
  const clean = name.trim().slice(0, 24)
  const encounter = p.encounter
  if (!encounter || !clean || p.pets.some((pet) => pet.species === encounter.species)) return child
  const pet: CampPet = {
    id: `${encounter.species}-${at.getTime()}`,
    name: clean,
    species: encounter.species,
    foundAt: at.toISOString(),
    foundInWorldId: encounter.worldId,
    bedPoint: `bed-${p.pets.length + 1}`,
    // Tillväxten räknas härifrån: varje ny vän börjar som unge.
    masteredAtFound: masteredCount(child),
    seenStage: 1,
    growthV: GROWTH_VERSION,
  }
  // Första vännen startar räkningen: härifrån ger varje ny milstolpe en ny vän.
  const milestoneBase = p.milestoneBase ?? { friends: 1, ...milestoneCounts(child) }
  return withProgress(child, { pets: [...p.pets, pet], encounter: undefined, milestoneBase })
}

/** Har barnet använt hela dagens mattetid? Förälderns beslut (okt 2026):
    lägret öppnar först när HELA dagens övningstid är gjord — inte efter
    första passet. Ett blixtpass på två minuter öppnade annars en kvart i
    lägret, och resten av mattetiden blev ogjord. Extratid som föräldern
    ger räknas inte: lägret stängs inte igen för att barnet fick mer tid.
    Samma datumnyckel som usageSeconds (store.todayISO). */
export function practiceTimeDone(child: ChildProfile, at: Date): boolean {
  const used = child.usageSeconds[at.toISOString().slice(0, 10)] ?? 0
  return used >= child.dailyLimitMinutes * 60
}

/** Kvar av dagens lägertid. Ingen tid alls förrän dagens mattetid är gjord
    — lägret är kvällsstunden EFTER träningen, aldrig i stället för den. */
export function homeSecondsLeft(child: ChildProfile, at: Date): number {
  const p = child.petProgress
  const day = petDay(at)
  // Lägertid kräver gjord mattetid OCH dagens uppgifter (engine/daywork.ts)
  // — minuter som bara suttits av öppnar inget.
  if (!practiceTimeDone(child, at) || !dayWorkDone(child, at)) return 0
  const used = p.visit?.day === day ? p.visit.seconds : 0
  return Math.max(0, HOME_VISIT_SECONDS - used)
}

/** Kvar av dagens snabbtitt — bara innan mattetiden är gjord (sedan
    gäller den vanliga lägertiden). */
export function peekSecondsLeft(child: ChildProfile, at: Date): number {
  const day = petDay(at)
  const p = child.petProgress
  if (practiceTimeDone(child, at)) return 0
  const used = p.peek?.day === day ? p.peek.seconds : 0
  return Math.max(0, HOME_PEEK_SECONDS - used)
}

/** Bokför förbrukad snabbtitt. Samma objekt tillbaka om inget finns kvar. */
export function spendPeekTime(child: ChildProfile, seconds: number, at: Date): ChildProfile {
  if (!Number.isFinite(seconds) || seconds <= 0 || peekSecondsLeft(child, at) <= 0) return child
  const day = petDay(at)
  const used = child.petProgress.peek?.day === day ? child.petProgress.peek.seconds : 0
  return withProgress(child, { peek: { day, seconds: Math.min(HOME_PEEK_SECONDS, used + Math.round(seconds)) } })
}

/** Lägrets dörr just nu: öppet (lägertid när mattetiden är gjord),
    snabbtitt (innan dess, en minut), stängt (titten förbrukad) eller
    stängt för dagen (lägertiden slut). */
export type CampAccess = 'open' | 'peek' | 'closed-before' | 'closed-after' | 'closed-work'

export function campAccess(child: ChildProfile, at: Date): CampAccess {
  if (homeSecondsLeft(child, at) > 0) return 'open'
  // Tiden är gjord: antingen är lägertiden slut, eller så blev det för få
  // uppgifter i dag ('closed-work' — lägret öppnar i morgon igen).
  if (practiceTimeDone(child, at)) return dayWorkDone(child, at) ? 'closed-after' : 'closed-work'
  return peekSecondsLeft(child, at) > 0 ? 'peek' : 'closed-before'
}

/** Kan barnet möta vännen som väntar bakom stenen NU? Också under snabbtitten:
    mötet pausar lägrets klocka. Knappen "Det prasslar …" får bara visas när
    det är sant, annars bryts löftet till en sexåring (granskning dec 2026). */
export function canMeetFriend(child: ChildProfile, at: Date): boolean {
  const access = campAccess(child, at)
  return child.petProgress.encounter !== undefined && (access === 'open' || access === 'peek')
}

/** Bokför förbrukad lägertid. Kallas i klumpar (var 15:e s och vid utgång)
    från PetHomeScreen — inte varje sekund, som gav 180 lagringsskrivningar
    per besök och lät lägret alltid "vinna" synkkrocken. */
export function spendHomeTime(child: ChildProfile, seconds: number, at: Date): ChildProfile {
  if (!Number.isFinite(seconds) || seconds <= 0 || homeSecondsLeft(child, at) <= 0) return child
  const day = petDay(at)
  const p = child.petProgress
  const used = p.visit?.day === day ? p.visit.seconds : 0
  const next = Math.min(HOME_VISIT_SECONDS, used + Math.round(seconds))
  // Samma datumnyckel som usageSeconds, så föräldrarapporten kan ställa
  // lägertid bredvid mattetid dag för dag.
  const key = at.toISOString().slice(0, 10)
  const withVisit = withProgress(child, { visit: { day, seconds: next } })
  return { ...withVisit, campSeconds: { ...child.campSeconds, [key]: (child.campSeconds?.[key] ?? 0) + (next - used) } }
}

/** Föräldern tar bort en vän (föräldraläget, PIN-skyddat) — t.ex. en vän
    som kom för tidigt enligt gamla regler. Räkningen av nya milstolpar
    startar om från de vänner som är kvar, så samma vän inte genast väcks
    igen. Samma objekt tillbaka om vännen inte finns. */
export function releasePet(child: ChildProfile, petId: string): ChildProfile {
  const p = child.petProgress
  const pets = p.pets.filter((pet) => pet.id !== petId)
  if (pets.length === p.pets.length) return child
  return withProgress(child, {
    pets,
    milestoneBase: pets.length > 0 ? { friends: pets.length, ...milestoneCounts(child) } : undefined,
  })
}

/* ---------- Tidsmaskinen (köp i handelsboden) ---------- */

/** Åldern vännen visas i: tidsmaskinens val, men aldrig äldre än den
    faktiskt vuxit (om tillväxten skulle ändras följer visningen med). */
export function displayStage(child: ChildProfile, pet: CampPet): PetStage {
  const real = petStage(child, pet)
  return pet.shownStage && pet.shownStage < real ? pet.shownStage : real
}

/** Välj visad ålder med tidsmaskinen. Kräver att maskinen är köpt och att
    åldern redan är uppnådd; samma ålder som nu = tillbaka till nutid.
    Samma objekt tillbaka när inget ändras. */
export function setShownStage(child: ChildProfile, petId: string, stage: PetStage): ChildProfile {
  if (!child.petProgress.items.some((i) => i.itemId === 'time-machine')) return child
  const pet = child.petProgress.pets.find((p) => p.id === petId)
  if (!pet) return child
  const real = petStage(child, pet)
  if (stage > real) return child
  const next = stage === real ? undefined : stage
  if (next === pet.shownStage) return child
  return withProgress(child, {
    pets: child.petProgress.pets.map((p) => (p.id === petId ? { ...p, shownStage: next } : p)),
  })
}

import type { ChildProfile, DifficultyLevel, Moment, SchoolYear, SessionPlan, Task } from '../domain/types'
import { MOMENTS_ORDERED, YEAR_ORDER, momentById, momentsInWorld } from '../domain/curriculum'
import { worldById } from '../domain/worlds'
import { generateTask, hasGenerator } from '../generators'
import { freshSeed, createRng } from '../generators/rng'
import { variedLevel, practiceLevel } from './rating'
import { dueForReview, REVIEW_TASK_COUNT } from './spaced-repetition'
import { currentMomentId, isDistantYear } from './progress'
import { easierMomentFor, restingToday } from './struggle'

/* ============================================================
   Passkomponering — "Dagens pass".

   Forskningsgrundad struktur:
   1. Uppvärmning: repetition av förfallna moment (spaced repetition)
   2. Nytt: dagens moment på adaptiv nivå (huvuddelen)
   3. Blandat: uppgifter från redan behärskade moment (interleaving)

   Barnet ska aldrig behöva välja vad som ska tränas —
   den gula knappen är alltid nästa steg.
   ============================================================ */

/* Passets längd efter årskurs (förälderns beslut, okt 2026). Ett pass om
   upp till 18 uppgifter var för långt för en sexåring: orken tar slut innan
   passet gör det, och då lär sig barnet att matte är tjatigt. Kortare pass
   för de yngsta — fler korta pass ryms ändå inom dagens tid. Strukturen
   (repetition → nytt → blandat) är densamma; bara mängden krymper. */
interface SessionSize { reviewMoments: number; reviewTasks: number; newTasks: number; mixedTasks: number; focusedTasks: number }
const SIZE_BY_YEAR: Record<'F' | 'lag' | 'mellan', SessionSize> = {
  // ≈ 10 uppgifter
  F: { reviewMoments: 1, reviewTasks: 2, newTasks: 6, mixedTasks: 2, focusedTasks: 8 },
  // åk 1–2: ≈ 14 uppgifter
  lag: { reviewMoments: 1, reviewTasks: 3, newTasks: 8, mixedTasks: 3, focusedTasks: 10 },
  // åk 3+: upp till 20 (som tidigare)
  mellan: { reviewMoments: 2, reviewTasks: REVIEW_TASK_COUNT, newTasks: 8, mixedTasks: 4, focusedTasks: 12 },
}

export function sessionSize(year: SchoolYear): SessionSize {
  return year === 'F' ? SIZE_BY_YEAR.F : year === '1' || year === '2' ? SIZE_BY_YEAR.lag : SIZE_BY_YEAR.mellan
}

/** Kan momentet tränas som "nytt" just nu? (upplåst + byggd generator) */
export function isTrainable(profile: ChildProfile, momentId: string): boolean {
  const skill = profile.skills[momentId]
  if (!skill) return false
  const openStates = new Set(['available', 'in-progress', 'boss-ready', 'needs-review'])
  return openStates.has(skill.mastery) && hasGenerator(momentById(momentId).generatorId)
}

export function composeSession(profile: ChildProfile, today: string, preferredMomentId?: string, focused = false): SessionPlan {
  const parts: SessionPlan['parts'] = []
  const size = sessionSize(profile.schoolYear)

  // Fokuserad nodträning: barnet tryckte på EN specifik nod och vill träna
  // just det momentet — då hoppar vi över uppvärmning/blandat (som hör till
  // "Dagens pass") och kör bara det valda momentet.
  if (focused && preferredMomentId && isTrainable(profile, preferredMomentId)) {
    return { parts: [{ kind: 'nytt', momentId: preferredMomentId, taskCount: size.focusedTasks }] }
  }

  // Fjärranår hålls utanför uppvärmningen: en åk 5-elev ska inte värma upp
  // med förskoleklassens taluppdelning — repetitionstiden gör mer nytta nära
  // barnets front. Schemat ligger kvar och vaknar om barnet flyttas ner.
  const due = dueForReview(profile.skills, today)
    .filter((s) => hasGenerator(momentById(s.momentId).generatorId))
    .filter((s) => !isDistantYear(momentById(s.momentId).year, profile.schoolYear))
    .slice(0, size.reviewMoments)
  for (const skill of due) {
    parts.push({ kind: 'uppvarmning', momentId: skill.momentId, taskCount: size.reviewTasks })
  }

  // Barnet kan välja ett upplåst moment på kartan; annars väljer motorn.
  const front =
    preferredMomentId && isTrainable(profile, preferredMomentId)
      ? preferredMomentId
      : currentMomentId(profile)
  // Valde barnet "lättare uppgifter" i dag vilar momentet: passet tränar
  // en förkunskap i stället (spärren, engine/struggle.ts).
  const current = front && restingToday(profile.skills[front], today)
    ? easierMomentFor(front, profile.skills) ?? front
    : front
  if (current) {
    parts.push({ kind: 'nytt', momentId: current, taskCount: size.newTasks })
  }

  // Blandad avslutning: slumpa bland behärskade moment (interleaving) —
  // men inte från fjärranår (för lätt = ingen interleaving-effekt).
  const mastered = Object.values(profile.skills).filter(
    (s) =>
      (s.mastery === 'mastered' || s.mastery === 'star') &&
      s.momentId !== current &&
      hasGenerator(momentById(s.momentId).generatorId) &&
      !isDistantYear(momentById(s.momentId).year, profile.schoolYear),
  )
  if (mastered.length > 0) {
    const rng = createRng(freshSeed())
    const picked = rng.shuffle(mastered).slice(0, size.mixedTasks)
    for (const skill of picked) {
      parts.push({ kind: 'blandat', momentId: skill.momentId, taskCount: 1 })
    }
  }

  return { parts }
}

/**
 * "Kalla handen" — spegelbilden av het hand-accelerationen. När barnet nyss
 * kämpat styr passet ned svårigheten direkt, oavsett vad slarvfiltret tycker
 * (tre fel i rad går inte att misstolka som slarv):
 * - 'lugn' (2 fel i rad): +1-kryddan pausas — aldrig ett steg UPP just nu.
 * - 'sank' (3 fel i rad, eller fel på BÅDA ledtrappans försök): nästa uppgift
 *   läggs ett helt steg under barnets nivå — en trygg landning att lyckas på.
 * Bara övningspass. Rating/prov/blixt/väktare rörs inte (orubblig princip 5).
 */
export type CalmMode = 'lugn' | 'sank' | undefined

/** Generera nästa uppgift i ett passavsnitt, på barnets adaptiva nivå. */
export function taskForPart(profile: ChildProfile, momentId: string, kind: 'uppvarmning' | 'nytt' | 'blandat', calm?: CalmMode): Task {
  const moment = momentById(momentId)
  if (!moment.generatorId) throw new Error(`Momentet ${momentId} saknar generator`)
  const skill = profile.skills[momentId]
  const rating = skill?.rating ?? 300
  // Repetition och blandat körs ett snäpp under toppnivån — målet är att hålla kunskapen vid liv.
  const roll = Math.random()
  let level: DifficultyLevel
  if (kind === 'nytt') {
    level = calm === 'sank'
      ? Math.max(1, practiceLevel(rating) - 1) as DifficultyLevel
      : variedLevel(rating, roll, calm === 'lugn')
  } else {
    level = Math.max(1, variedLevel(rating, roll, calm !== undefined) - (calm === 'sank' ? 2 : 1)) as DifficultyLevel
  }
  return generateTask(moment.generatorId, level, freshSeed())
}

/** Frågans "sort": första och sista ordet och sättet att svara. Två
    räkneuppgifter med olika tal är samma sort. */
export const taskFrame = (t: Task): string => {
  const words = t.prompt.replace(/[\d\s,.]+/g, ' ').trim().split(' ')
  return [words[0], words.at(-1), words.length, t.answer.kind, t.plate ? 'platta' : ''].join('|')
}

/**
 * Som taskForPart, men aldrig samma uppgift två gånger i ett pass och helst
 * inte samma SORTS fråga två gånger i rad. Fem "Hur många tiotal finns i
 * talet …?" efter varandra var där åttaåringen la ifrån sig plattan
 * (granskning dec 2026). Moment med en enda sort får förstås fortsätta.
 */
export function freshTaskForPart(
  profile: ChildProfile, momentId: string, kind: 'uppvarmning' | 'nytt' | 'blandat', calm: CalmMode, earlier: Task[],
  /** Tvillinguppgiften: helst just den här sorten (se SessionScreen). */
  twin?: string,
): Task {
  const seen = new Set(earlier.map(sameQuestion))
  // Den sort som förekommit minst, och aldrig samma sort två gånger i rad så
  // länge momentet har fler sorter att välja på.
  const frames = earlier.map(taskFrame)
  const wear = (t: Task): number => {
    const f = taskFrame(t)
    if (twin) return f === twin ? 0 : 1
    return frames.filter((x) => x === f).length + (frames.at(-1) === f ? 100 : 0)
  }
  let best: Task | undefined
  for (let i = 0; i < (twin ? 30 : 10); i++) {
    const t = taskForPart(profile, momentId, kind, calm)
    if (seen.has(sameQuestion(t))) continue
    if (!best || wear(t) < wear(best)) best = t
    if (wear(best) === 0) break
  }
  return best ?? taskForPart(profile, momentId, kind, calm)
}

/* ============================================================
   Nodens kunskapskoll, världsbossen och stjärnnivån.
   ============================================================ */

/* Kunskapskollen ("Visa vad du kan för Pi") avgör om en NOD blir klar.
   Kort och vänlig — ingen boss, ingen klocka, fel straffas aldrig. */
export const CHECK_TASK_COUNT = 8
export const CHECK_CORRECT_TO_WIN = 6 // 75 % — solid, inte perfektion
/** Kollens lägsta mittnivå: årskursens mitt (nivå 1–7 = årskursnivå). */
export const CHECK_MIN_LEVEL = 5

/* Världsbossen är klimaxstriden i SLUTET av en värld (sällsynt, dramatisk).
   Blandar frågor från hela världens moment. */
export const WORLDBOSS_TASK_COUNT = 14
export const WORLDBOSS_SHIELDS_TO_WIN = 11 // ≈ 80 %-kravet

/** Förskoleklassens väktare är kortare (förälderns beslut, dec 2026): fjorton
    frågor var för långt för en sexåring. Åtta räcker till alla sex moment. */
export const guardianSize = (year: SchoolYear): { tasks: number; shields: number } =>
  year === 'F' ? { tasks: 8, shields: 6 } : { tasks: WORLDBOSS_TASK_COUNT, shields: WORLDBOSS_SHIELDS_TO_WIN }

export const STAR_TASK_COUNT = 8
export const STAR_CORRECT_TO_WIN = 6

/**
 * Nodens kunskapskoll: några frågor från momentet, kring barnets övningsnivå
 * men aldrig under årskursens mitt (nivå 4–6). Nya frön varje gång.
 */
export function composeCheckTasks(momentId: string, rating?: number): Task[] {
  const moment = momentById(momentId)
  if (!moment.generatorId) throw new Error(`Momentet ${momentId} saknar generator`)
  const rng = createRng(freshSeed())
  // Golvet är årskursens mitt (nivå 5, alltså 4–6). Förr låg kollen kring
  // barnets EGEN övningsnivå — ett moment kunde bli klart på nivå 2–3, och
  // "klart" sa då inte att barnet kunde momentet på årskursnivå (förälderns
  // beslut okt 2026, efter analysen av barnens pass).
  const base = Math.max(CHECK_MIN_LEVEL, rating !== undefined ? practiceLevel(rating) : CHECK_MIN_LEVEL) as DifficultyLevel
  const lo = Math.max(1, base - 1) as DifficultyLevel
  const hi = Math.min(10, base + 1) as DifficultyLevel
  const levels: DifficultyLevel[] = [lo, base, base, hi, base]
  // Ingen fråga två gånger, högst två tvåvalsfrågor (50 % gissning) och
  // helst högst två av samma sort: i moment med få varianter kom samma uppgift
  // förr tillbaka, kravet 6 av 8 gick att nå på Ja/Nej-gissningar, och en
  // sexårings koll var "Lägg N på plattan" sex gånger av sju (dec 2026).
  // Några försök per plats; finns inget bättre tas det minst dåliga.
  const tasks: Task[] = []
  const seen = new Set<string>()
  const cost = (t: Task): number => {
    const two = t.answer.kind === 'choice' && t.answer.choices.length === 2
    const twos = tasks.filter((x) => x.answer.kind === 'choice' && x.answer.choices.length === 2).length
    const alike = tasks.filter((x) => taskFrame(x) === taskFrame(t)).length
    return (two && twos >= 2 ? 1000 : 0) + (seen.has(sameQuestion(t)) ? 100 : 0) + Math.max(0, alike - 1)
  }
  for (let i = 0; i < CHECK_TASK_COUNT; i++) {
    let pick: Task | undefined
    let best = Infinity
    for (let attempt = 0; attempt < 20 && best > 0; attempt++) {
      const t = generateTask(moment.generatorId, rng.pick(levels), freshSeed())
      const c = cost(t)
      if (c < best) { pick = t; best = c }
    }
    seen.add(sameQuestion(pick!))
    tasks.push(pick!)
  }
  return tasks
}

/** Samma tal med och utan bild är samma uppgift för barnet. Frågor utan tal
    ("Vad är klockan?") skiljs däremot åt av bilden, och det gör också frågor
    om en graf eller ett diagram: där bär bilden talen. */
const sameQuestion = (t: Task): string =>
  /\d/.test(t.prompt) && ['ingen', 'tiobas', 'tallinje', 'grupper', 'hundraruta'].includes(t.visual.kind) ? t.prompt : taskKey(t)

/** Samma uppgift = samma fråga, bild och facit (fröet får skilja). */
export const taskKey = (t: Task): string => {
  const facit = t.answer.kind === 'numeric' ? t.answer.value : t.answer.kind === 'choice' ? t.answer.choices.find((c) => c.correct)?.text : ''
  return `${t.prompt}|${JSON.stringify(t.visual)}|${facit}`
}

/**
 * Världsbossens frågor: blandat från HELA världens generatorförsedda moment
 * (ett riktigt slutprov för världen), nivå 5–7. Nya frön varje försök.
 *
 * Tre uppvärmare från världens tidiga år, resten från dess två sista, i
 * stigande ordning: helt slumpvis dragning blandade "69 777 + 10 000" med
 * "Hur många bollar ser du?", och klimaxet kändes inte som ett (dec 2026).
 */
export function composeWorldBossTasks(worldId: string): Task[] {
  const moments = momentsInWorld(worldId).filter((m) => hasGenerator(m.generatorId))
  if (moments.length === 0) return []
  const rng = createRng(freshSeed())
  const yearOf = (m: Moment): number => YEAR_ORDER.indexOf(m.year)
  const lateYears = [...new Set(moments.map(yearOf))].sort((a, b) => a - b).slice(-2)
  const late = moments.filter((m) => lateYears.includes(yearOf(m)))
  // Uppvärmarna från de två åren närmast under: "Vilket tal är störst, 4, 9
  // eller 12?" i sagans klimax kändes inte som en uppvärmning för en tioåring.
  const early = moments.filter((m) => yearOf(m) < lateYears[0] && yearOf(m) >= lateYears[0] - 2)
  // Täckning först, som hos väktaren: varje sent moment en gång innan slumpen.
  // Bossens eget område får fem platser, annars stämmer inte sagan: trollet
  // som vaktar växlingsbron frågade om negativa tal och överslag.
  const theme = moments.filter((m) => worldById(worldId).boss.theme?.includes(m.id))
  const picked = theme.length > 0 ? rng.shuffle(Array.from({ length: 5 }, (_, i) => theme[i % theme.length])) : []
  picked.push(...rng.shuffle(early.filter((m) => !theme.includes(m))).slice(0, theme.length > 0 ? 2 : 3))
  picked.push(...rng.shuffle(late).slice(0, WORLDBOSS_TASK_COUNT - picked.length))
  while (picked.length < WORLDBOSS_TASK_COUNT) picked.push(rng.pick(late))
  // sort är stabil: inom samma årskurs behålls den slumpade ordningen.
  return rng.shuffle(picked)
    .sort((a, b) => yearOf(a) - yearOf(b))
    .map((m) => generateTask(m.generatorId!, rng.pick([5, 6, 6, 7, 7] as const), freshSeed()))
}

/**
 * Årsväktarens frågor: blandat från ÅRSKURSENS alla generatorförsedda moment
 * (över alla världar — årets slutprov i Expeditionen), nivå 5–7 precis som
 * världsbossen. TÄCKNING FÖRST: en fråga per moment innan slumpen fyller på —
 * ren uniform dragning kunde annars missa halva årets moment och göra den
 * hårda grinden dragningsberoende (orättvist prov). Nya frön varje försök,
 * ingen klocka, obegränsade omförsök.
 */
export function composeGuardianTasks(year: SchoolYear): Task[] {
  const moments = MOMENTS_ORDERED.filter((m) => m.year === year && hasGenerator(m.generatorId))
  if (moments.length === 0) return []
  const rng = createRng(freshSeed())
  const level = (): DifficultyLevel => rng.pick([5, 6, 6, 7, 7] as const)
  const tasks: Task[] = []
  const { tasks: count } = guardianSize(year)
  for (const m of rng.shuffle(moments).slice(0, count)) {
    tasks.push(generateTask(m.generatorId!, level(), freshSeed()))
  }
  while (tasks.length < count) {
    tasks.push(generateTask(rng.pick(moments).generatorId!, level(), freshSeed()))
  }
  return rng.shuffle(tasks)
}

/** Stjärnnivån: enbart de riktigt svåra uppgifterna (nivå 8–10). */
export function composeStarTasks(momentId: string): Task[] {
  const moment = momentById(momentId)
  if (!moment.generatorId) throw new Error(`Momentet ${momentId} saknar generator`)
  const rng = createRng(freshSeed())
  const tasks: Task[] = []
  for (let i = 0; i < STAR_TASK_COUNT; i++) {
    const level = rng.pick([8, 8, 9, 9, 10] as const)
    tasks.push(generateTask(moment.generatorId, level, freshSeed()))
  }
  return tasks
}

/** Repetitionsprov: kort, blandade nivåer kring behärskad nivå. */
export function composeReviewTasks(momentId: string): Task[] {
  const moment = momentById(momentId)
  if (!moment.generatorId) throw new Error(`Momentet ${momentId} saknar generator`)
  const rng = createRng(freshSeed())
  const tasks: Task[] = []
  for (let i = 0; i < REVIEW_TASK_COUNT; i++) {
    tasks.push(generateTask(moment.generatorId, rng.pick([4, 5, 6] as const), freshSeed()))
  }
  return tasks
}

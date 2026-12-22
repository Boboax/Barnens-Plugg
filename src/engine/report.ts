import type { AnswerRecord, ChildProfile, CurriculumArea, MisconceptionTag } from '../domain/types'
import { momentById, findMoment } from '../domain/curriculum'
import { worldById } from '../domain/worlds'
import { misconceptionInfo } from './misconceptions'
import { guardianForYear, yearLabel } from '../domain/guardians'
import { currentMomentId, firstLessonId, pendingGuardianYear, trophyBossWorldId } from './progress'
import { pendingBlixtKind, blixtConfig } from './blixt'
import { CHECK_TASK_COUNT } from './session'

/* ============================================================
   Föräldrarapporten — veckan i klarspråk.

   Målet är en lärares formulering, inte statistik: vad går bra,
   var hakar det, och vad kan man göra vid köksbordet.
   ============================================================ */

/** Så många svar krävs innan veckan sammanfattas i ord. */
const ENOUGH_ANSWERS = 20

export interface WeeklyReport {
  activeDays: number
  totalMinutes: number
  answers: number
  accuracy: number // 0–1
  /** Moment som blev klara i veckan, i klartext. */
  newlyDone: string[]
  starsWon: number
  /** Vanligaste missuppfattningarna med föräldranoter. */
  topMisconceptions: { tag: MisconceptionTag; count: number; note: string }[]
  perArea: { area: CurriculumArea; answers: number; accuracy: number }[]
  /** Läraraktiga meningar, redo att visas. */
  notes: string[]
  currentMomentTitle?: string
}

const AREA_NAMES: Record<CurriculumArea, string> = {
  taluppfattning: 'Taluppfattning',
  algebra: 'Algebra & mönster',
  geometri: 'Geometri',
  sannolikhet: 'Statistik & sannolikhet',
  samband: 'Samband',
  problem: 'Problemlösning',
}

export const areaName = (area: CurriculumArea): string => AREA_NAMES[area]

const daysAgo = (iso: string, now: string): number =>
  Math.floor((new Date(now).getTime() - new Date(iso).getTime()) / 86_400_000)

export function weeklyReport(profile: ChildProfile, now: string): WeeklyReport {
  // Veckan räknas i KALENDERDAGAR (idag + sex dagar bakåt), precis som
  // tidsbokföringen nedan och "Dag för dag". Rullande 7×24 timmar tog med en
  // åttonde dags svar — översikten sa "6 dagar" där dagsvyn visade fem.
  const today = now.slice(0, 10)
  const week: AnswerRecord[] = profile.answers.filter((a) => daysAgo(a.at.slice(0, 10), today) < 7)
  // Träffsäkerhet/områdesstatistik räknas BARA på riktig träning. Diagnosen
  // (medvetet på oövat, ~50 % avsiktligt) och blixtpassen (fel "räknas inte")
  // skulle annars dra ned siffrorna och motsäga appens egen inramning.
  const trained = week.filter((a) => a.context !== 'diagnos' && a.context !== 'blixt')
  const answers = trained.length
  const correct = trained.filter((a) => a.correct).length
  const errors = trained.filter((a) => !a.correct)
  const quick = errors.filter((a) => a.errorKind === 'slarv').length

  const activeDates = new Set(week.map((a) => a.at.slice(0, 10)))
  let totalSeconds = 0
  for (const [date, secs] of Object.entries(profile.usageSeconds)) {
    if (daysAgo(date, today) < 7 && daysAgo(date, today) >= 0) totalSeconds += secs
  }

  // Missuppfattningar den här veckan.
  const misCount = new Map<MisconceptionTag, number>()
  for (const a of trained) {
    if (a.misconception && a.misconception !== 'okand' && a.errorKind === 'kunskap') {
      misCount.set(a.misconception, (misCount.get(a.misconception) ?? 0) + 1)
    }
  }
  const topMisconceptions = [...misCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .filter(([, count]) => count >= 2)
    .map(([tag, count]) => ({ tag, count, note: misconceptionInfo(tag).parentNote }))

  // Per område.
  const areaMap = new Map<CurriculumArea, { answers: number; correct: number }>()
  for (const a of trained) {
    // Okänt moment (svar från en nyare appversion via synken) hoppas över.
    const area = findMoment(a.momentId)?.area
    if (!area) continue
    const cur = areaMap.get(area) ?? { answers: 0, correct: 0 }
    cur.answers++
    if (a.correct) cur.correct++
    areaMap.set(area, cur)
  }
  const perArea = [...areaMap.entries()]
    .map(([area, v]) => ({ area, answers: v.answers, accuracy: v.answers ? v.correct / v.answers : 0 }))
    .sort((a, b) => b.answers - a.answers)

  // Noder klarade i veckan: moment med kunskapskoll som nu är behärskade.
  // Bosstrider räknas INTE: en världsboss frågar om redan klara moment, så
  // en FÖRLORAD strid visades som "4 bossar" (granskning dec 2026).
  const bossMoments = new Set(week.filter((a) => a.context === 'koll').map((a) => a.momentId))
  const newlyDone = [...bossMoments].filter((id) => {
    const s = profile.skills[id]
    return (s?.mastery === 'mastered' || s?.mastery === 'star') && findMoment(id) !== undefined
  }).map((id) => momentById(id).title)

  // Klarspråksnoter.
  const notes: string[] = []
  const currentId = currentMomentId(profile)
  const current = currentId ? momentById(currentId) : undefined
  // Står barnet vid en grind ska föräldern SE det — annars ser det bara ut
  // som att träningen stannat.
  const pendingGuardian = pendingGuardianYear(profile)
  const trophyBoss = trophyBossWorldId(profile)
  const pendingBlixt = pendingBlixtKind(profile)
  // Diagnosens svar räknas inte som träning — men ett nytt barn som just
  // svarat på 28 frågor har inte varit borta.
  const justPlaced = answers === 0 && profile.diagnosis.done && week.some((a) => a.context === 'diagnos')
  if (justPlaced) {
    const first = firstLessonId(profile)
    const start = first ? momentById(first) : current
    notes.push(`Startdiagnosen är klar. ${start ? `Börjar med "${start.title}" (${areaName(start.area)}).${pendingGuardian ? ` Sedan väntar Årsväktaren för ${yearLabel(pendingGuardian)}, en genomgång av det diagnosen hoppade förbi.` : ''}` : pendingGuardian ? `Börjar med Årsväktaren för ${yearLabel(pendingGuardian)}, en genomgång av det diagnosen hoppade förbi.` : 'Första passet väntar.'}`)
  } else if (answers === 0) {
    notes.push('Inga pass den här veckan — kanske dags för en mjuk påminnelse?')
  } else {
    if (current) notes.push(`Tränar just nu på "${current.title}" (${areaName(current.area)}).`)
    else if (pendingGuardian) notes.push(`Alla moment i ${yearLabel(pendingGuardian)} är klara — nästa steg är att besegra Årsväktaren ${guardianForYear(pendingGuardian).name} (öppnar nästa årskurs).`)
    else if (pendingBlixt) notes.push(`Flyt-grind: behöver klara blixtpasset "${blixtConfig(pendingBlixt).title}" för att komma vidare (obegränsade försök).`)
    if (trophyBoss) notes.push(`Trofé väntar: alla moment i ${worldById(trophyBoss).name} är klara — världsbossen ${worldById(trophyBoss).boss.name} kan utmanas (frivillig klimaxstrid).`)
    const acc = correct / answers
    // Inga slutsatser på några få svar (granskning dec 2026: sex uppgifter
    // räckte för "tufft den här veckan").
    if (answers >= ENOUGH_ANSWERS) {
      if (acc >= 0.85) notes.push('Nästan allt blir rätt. Svårigheten höjs av sig själv.')
      else if (acc < 0.55) notes.push('Många uppgifter har varit svåra den här veckan. Appen har gjort dem lättare.')
      // Ordet slarv används aldrig: ett snabbt svar nära rätt kan lika gärna
      // vara en osäker fingerräkning, och ordet lägger skulden på barnet.
      if (errors.length >= 6 && quick / errors.length > 0.5) {
        notes.push('Många av felen låg nära rätt svar och kom snabbt. Be gärna barnet säga uppgiften högt innan svaret skrivs.')
      }
    }
    for (const m of topMisconceptions) notes.push(m.note)
    // Tid utan arbete (ui/workPulse.ts): skärmen rördes men inga uppgifter
    // besvarades. En enstaka dag är inget — flera dagar är värt ett samtal.
    const stallDays = Object.entries(profile.stallSeconds ?? {})
      .filter(([date, secs]) => daysAgo(date, today) < 7 && daysAgo(date, today) >= 0 && secs >= 180).length
    if (stallDays >= 2) notes.push(`${stallDays} dagar den här veckan gick en del av tiden utan att uppgifter besvarades (räknas inte som träningstid) — se Dag för dag.`)
  }

  return {
    activeDays: activeDates.size,
    totalMinutes: Math.round(totalSeconds / 60),
    answers,
    accuracy: answers ? correct / answers : 0,
    newlyDone,
    starsWon: Object.values(profile.skills).filter((s) => s.starWon).length,
    topMisconceptions,
    perArea,
    notes,
    currentMomentTitle: current?.title,
  }
}

/** Moment där barnet haft det svårt på sistone — föräldravyns "Behöver stöd".
    Minst sex egna svar de senaste 14 dagarna och under 60 % rätt. Diagnos och
    blixt räknas inte (diagnosen är på oövat, blixten är gjord för fart).
    Svårast först, högst tre: det ska vara en lista att göra något åt. */
export function supportNeeds(profile: ChildProfile, today: string): { momentId: string; title: string; answers: number; correct: number }[] {
  const tally = new Map<string, { answers: number; correct: number }>()
  for (const a of profile.answers) {
    if (a.context === 'diagnos' || a.context === 'blixt') continue
    const ago = daysAgo(a.at.slice(0, 10), today)
    if (ago < 0 || ago >= 14) continue
    const t = tally.get(a.momentId) ?? { answers: 0, correct: 0 }
    t.answers++
    if (a.correct) t.correct++
    tally.set(a.momentId, t)
  }
  return [...tally.entries()]
    .filter(([id, t]) => t.answers >= 6 && t.correct / t.answers < 0.6 && findMoment(id) !== undefined)
    .sort((a, b) => a[1].correct / a[1].answers - b[1].correct / b[1].answers)
    .slice(0, 3)
    .map(([momentId, t]) => ({ momentId, title: momentById(momentId).title, ...t }))
}

/** "I kväll": det enda föräldern behöver läsa. Var det hakar, ett riktigt
    exempel ur barnets svar, och en sak att göra tillsammans. */
export interface Tonight {
  momentId: string
  title: string
  correct: number
  answers: number
  example?: { asked: string; given: string }
  /** Vad mönstret beror på och vad man kan göra, om felen har ett mönster. */
  advice?: string
}

export function tonight(profile: ChildProfile, now: string): Tonight | undefined {
  const need = supportNeeds(profile, now)[0]
  if (!need) return undefined
  const today = now.slice(0, 10)
  const errors = profile.answers.filter((a) =>
    a.momentId === need.momentId && !a.correct && a.context !== 'diagnos' && a.context !== 'blixt' && daysAgo(a.at.slice(0, 10), today) < 14)
  const count = new Map<MisconceptionTag, number>()
  for (const a of errors) if (a.misconception && a.misconception !== 'okand') count.set(a.misconception, (count.get(a.misconception) ?? 0) + 1)
  const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0]
  const tag = top && top[1] >= 2 ? top[0] : undefined
  // Exemplet visar mönstret rådet handlar om, annars det senaste felet.
  const shown = errors.filter((a) => a.missed)
  const example = (shown.filter((a) => tag && a.misconception === tag).at(-1) ?? shown.at(-1))?.missed
  return { ...need, example, advice: tag && misconceptionInfo(tag).parentNote }
}

/** Momentet som köksbordsfrågan handlar om: det barnet övade senast. */
/** Veckans senaste koll som inte räckte hela vägen: vad barnet provade och
    hur många rätt. Förr stod "Inget hakar" efter 5 av 8 (granskning dec 2026). */
export function missedCheck(profile: ChildProfile, now: string): { title: string; correct: number; total: number } | undefined {
  const from = new Date(Date.parse(now) - 7 * 86_400_000).toISOString()
  const checks = profile.answers.filter((a) => a.context === 'koll' && a.at >= from)
  const last = checks.at(-1)
  if (!last) return undefined
  const moment = findMoment(last.momentId)
  const mastery = profile.skills[last.momentId]?.mastery
  if (!moment || mastery === 'mastered' || mastery === 'star') return undefined
  // Den senaste omgången: svaren i följd på samma moment, högst en kolls antal.
  const round = checks.slice(-CHECK_TASK_COUNT).filter((a) => a.momentId === last.momentId)
  if (round.length < CHECK_TASK_COUNT) return undefined
  return { title: moment.title, correct: round.filter((a) => a.correct).length, total: round.length }
}

export function lastPracticed(profile: ChildProfile): string | undefined {
  return profile.answers.filter((a) => a.context !== 'diagnos' && a.context !== 'blixt' && findMoment(a.momentId)).at(-1)?.momentId
}

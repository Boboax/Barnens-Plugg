import { describe, expect, it } from 'vitest'
import type { ChildProfile, SkillState, Task } from '../domain/types'
import { MOMENTS, momentById, momentsInWorld, YEAR_ORDER } from '../domain/curriculum'
import { emptyPetProgress } from '../domain/pet-home'
import { WORLDS } from '../domain/worlds'
import { hasGenerator } from '../generators'
import { expectedSuccess, practiceLevel, updateRating, variedLevel } from './rating'
import { REVIEW_INTERVALS_DAYS, scheduleFirstReview, scheduleNextReview } from './spaced-repetition'
import { applyAnswer, classifyError, hotStreakBonus, newSkillState, recomputeAvailability, repairDiagnosisBossReady, currentMomentId, firstLessonId, pendingGuardianYear, trophyBossWorldId, worldMomentsComplete, genMomentIdsInYear, yearMomentsComplete, grantedYears } from './progress'
import { practiceLevel as practiceLevelFor } from './rating'
import { applyDiagnosisResult, diagnosisBackbone, searchState, startIndexForYear } from './diagnosis'
import { composeCheckTasks, composeSession, composeWorldBossTasks, freshTaskForPart, composeGuardianTasks, composeStarTasks, taskForPart, CHECK_TASK_COUNT, WORLDBOSS_TASK_COUNT, guardianSize } from './session'
import { rewardProgress, updateStreak } from './rewards'
import { BLIXT_TESTS, blixtTask, blixtUnlocked, blixtLevel, blixtTier, blixtMaxTier, blixtTimed, BLIXT_GATE, blixtBlockedMoments, pendingBlixtKind } from './blixt'
import { backfillSplitAddSub, backfillSeenWorlds, backfillLateNewMoments, isDistantYear } from './progress'

const makeProfile = (overrides: Partial<ChildProfile> = {}): ChildProfile => {
  const skills: Record<string, SkillState> = {}
  for (const m of MOMENTS) skills[m.id] = newSkillState(m.id)
  return {
    id: 'test', name: 'Test', color: '#000', birthYear: 2017, schoolYear: '2',
    createdAt: '2026-01-01T00:00:00Z',
    skills: recomputeAvailability(skills),
    answers: [],
    diagnosis: { passesDone: 0, passesTotal: 2, done: false, probes: [] },
    dailyLimitMinutes: 20, usageSeconds: {}, chatEnabled: false, petProgress: emptyPetProgress(),
    streak: { days: 0, lastActiveDate: '' },
    ...overrides,
  }
}

describe('adaptiv rating', () => {
  it('rätt svar höjer, fel sänker', () => {
    expect(updateRating(500, 20, 5, true)).toBeGreaterThan(500)
    expect(updateRating(500, 20, 5, false)).toBeLessThan(500)
  })

  it('siktar på ~70 % lyckandegrad', () => {
    for (const rating of [200, 400, 600, 800]) {
      const level = practiceLevel(rating)
      expect(expectedSuccess(rating, level)).toBeGreaterThanOrEqual(0.7)
    }
  })
})

describe('spaced repetition', () => {
  it('intervallen växer', () => {
    let review = scheduleFirstReview('2026-01-01')
    expect(review.intervalDays).toBe(REVIEW_INTERVALS_DAYS[0])
    review = scheduleNextReview(review, '2026-01-04')
    expect(review.intervalDays).toBe(REVIEW_INTERVALS_DAYS[1])
  })
})

describe('förkunskapslåset', () => {
  it('grundmomenten är öppna, senare är låsta', () => {
    const profile = makeProfile()
    expect(profile.skills['antal-0-10'].mastery).toBe('available')
    expect(profile.skills['vaxling-0-100'].mastery).toBe('locked')
  })
})

describe('kalibrering för starka elever', () => {
  it('frontmomentet efter diagnos startar på nivå 5 (inte mjukstartsnivå)', () => {
    // Rating 550 sätts av applyDiagnosisResult — verifiera nivåmappningen.
    expect(practiceLevelFor(550)).toBe(5)
  })

  it('het hand ger accelererande bonus, inget vid korta sviter', () => {
    expect(hotStreakBonus(1)).toBe(0)
    expect(hotStreakBonus(2)).toBe(0)
    expect(hotStreakBonus(3)).toBe(6)
    expect(hotStreakBonus(5)).toBe(18)
    expect(hotStreakBonus(8)).toBe(24) // tak
  })

  it('rättsvit klättrar snabbare än utan streak', () => {
    const base = newSkillState('x')
    const task = { ref: { generatorId: 'gen.x', level: 5 as const, seed: 1 }, prompt: '', visual: { kind: 'ingen' as const }, answer: { kind: 'numeric' as const, value: 1 }, explanation: '' }
    let withStreak = { ...base }
    let without = { ...base }
    for (let i = 1; i <= 6; i++) {
      withStreak = applyAnswer(withStreak, task, true, 5000, 'ovning', '2026-01-01T10:00:00Z', undefined, undefined, i).skill
      without = applyAnswer(without, task, true, 5000, 'ovning', '2026-01-01T10:00:00Z').skill
    }
    expect(withStreak.rating).toBeGreaterThan(without.rating + 30)
  })
})

describe('vägen tillbaka efter missad repetition', () => {
  it('needs-review kan nå boss-ready igen (fastnar inte i evig omträning)', () => {
    let skill: SkillState = {
      ...newSkillState('vaxling-0-100'),
      mastery: 'needs-review',
      rating: 615,
      attempts: 25,
      correct: 18,
      firstPracticedOn: '2025-11-02',
    }
    const task = { ref: { generatorId: 'gen.vaxling-0-100', level: 6 as const, seed: 1 }, prompt: '', visual: { kind: 'ingen' as const }, answer: { kind: 'numeric' as const, value: 1 }, explanation: '' }
    // Några rätta svar ska lyfta ratingen över bossgränsen och öppna striden.
    for (let i = 0; i < 5 && skill.mastery !== 'boss-ready'; i++) {
      skill = applyAnswer(skill, task, true, 5000, 'ovning', '2026-01-01T10:00:00Z').skill
    }
    expect(skill.mastery).toBe('boss-ready')
  })
})

describe('kunskapskollen kräver två dagar', () => {
  const task = { ref: { generatorId: 'gen.vaxling-0-100', level: 8 as const, seed: 1 }, prompt: '', visual: { kind: 'ingen' as const }, answer: { kind: 'numeric' as const, value: 1 }, explanation: '' }
  const run = (skill: SkillState, n: number, at: string): SkillState => {
    for (let i = 0; i < n; i++) skill = applyAnswer(skill, task, true, 5000, 'ovning', at, undefined, undefined, i + 1).skill
    return skill
  }

  it('ett starkt pass första dagen räcker inte — nästa dag vaknar kollen', () => {
    const day1 = run({ ...newSkillState('vaxling-0-100'), mastery: 'in-progress' }, 30, '2026-03-02T15:00:00Z')
    expect(day1.firstPracticedOn).toBe('2026-03-02')
    expect(day1.rating).toBeGreaterThanOrEqual(620)
    expect(day1.mastery).toBe('in-progress')
    const day2 = run(day1, 1, '2026-03-03T15:00:00Z')
    expect(day2.mastery).toBe('boss-ready')
    expect(day2.firstPracticedOn).toBe('2026-03-02')
  })
})

describe('slarvfelsklassning', () => {
  it('snabbt ±1-fel på hög nivå är slarv, långsamt fel är kunskapslucka', () => {
    const strong: SkillState = { ...newSkillState('x'), rating: 800 }
    expect(classifyError(strong, 4, 3000, 'en-fel')).toBe('slarv')
    const weak: SkillState = { ...newSkillState('x'), rating: 300 }
    expect(classifyError(weak, 5, 40000, 'glomd-vaxling')).toBe('kunskap')
  })
})

describe('startdiagnosen', () => {
  it('startindex följer skolåret', () => {
    const backbone = diagnosisBackbone()
    expect(startIndexForYear('F', backbone)).toBe(0)
    expect(startIndexForYear('4', backbone)).toBeGreaterThan(startIndexForYear('2', backbone))
  })

  it('trappstegsmetoden hittar taket och sätter startläget (robust mot ett slarvfel)', () => {
    const profile = makeProfile()
    const backbone = diagnosisBackbone()
    // Barn som klarar de första 8 momenten men inte moment 8 och uppåt.
    const canDo = new Set(backbone.slice(0, 8))
    let guard = 0
    let injectedSlip = false
    for (;;) {
      const s = searchState(profile.diagnosis, backbone, profile.schoolYear)
      if (s.converged) break
      const momentId = backbone[s.nextIndex]
      let correct = canDo.has(momentId)
      // Ett enda slarvfel lågt ner ska INTE kollapsa skattningen.
      if (correct && !injectedSlip && profile.diagnosis.probes.length === 2) { correct = false; injectedSlip = true }
      profile.diagnosis.probes.push({ momentId, correct, level: 5 })
      if (++guard > 80) throw new Error('konvergerar inte')
    }

    const skills = applyDiagnosisResult(profile, '2026-01-01')
    // Fronten hamnar nära den verkliga gränsen (index 8) trots slarvfelet.
    const frontierIdx = backbone.findIndex((id) => skills[id].mastery === 'in-progress')
    expect(frontierIdx).toBeGreaterThanOrEqual(6)
    expect(frontierIdx).toBeLessThanOrEqual(10)
    // Moment klart under fronten → behärskade, med repetitionsschema.
    expect(skills[backbone[2]].mastery).toBe('mastered')
    expect(skills[backbone[0]].review).toBeDefined()
  })

  it('starkt barn (klarar allt) placeras överst — inte för lätt', () => {
    const profile = makeProfile()
    const backbone = diagnosisBackbone()
    let guard = 0
    for (;;) {
      const s = searchState(profile.diagnosis, backbone, profile.schoolYear)
      if (s.converged) break
      profile.diagnosis.probes.push({ momentId: backbone[s.nextIndex], correct: true, level: 5 })
      if (++guard > 80) throw new Error('tak: konvergerar inte')
    }
    const skills = applyDiagnosisResult(profile, '2026-01-01')
    expect(backbone.findIndex((id) => skills[id].mastery === 'in-progress')).toBe(backbone.length - 1)
  })

  it('barn som inte klarar ens det lättaste placeras längst ner (grinder inte 10 min)', () => {
    const profile = makeProfile()
    const backbone = diagnosisBackbone()
    let guard = 0
    for (;;) {
      const s = searchState(profile.diagnosis, backbone, profile.schoolYear)
      if (s.converged) break
      profile.diagnosis.probes.push({ momentId: backbone[s.nextIndex], correct: false, level: 5 })
      if (++guard > 80) throw new Error('golv: konvergerar inte')
    }
    expect(guard).toBeLessThan(20) // golvet upptäcks snabbt
    const skills = applyDiagnosisResult(profile, '2026-01-01')
    expect(backbone.findIndex((id) => skills[id].mastery === 'in-progress')).toBe(0)
  })

  it('reparerar gamla profiler: diagnos-bossar (boss-ready utan träning) → mastered', () => {
    const skills: Record<string, SkillState> = {
      diag: { ...newSkillState('diag'), mastery: 'boss-ready', rating: 700, attempts: 0 },
      real: { ...newSkillState('real'), mastery: 'boss-ready', rating: 640, attempts: 14 },
      prog: { ...newSkillState('prog'), mastery: 'in-progress', rating: 550, attempts: 3 },
    }
    const out = repairDiagnosisBossReady(skills, '2026-01-01')
    // Diagnos-skapad boss (0 försök) läks till behärskad med repetition.
    expect(out.diag.mastery).toBe('mastered')
    expect(out.diag.review).toBeDefined()
    // Legitimt framtränad boss (≥12 försök) och pågående moment lämnas orörda.
    expect(out.real.mastery).toBe('boss-ready')
    expect(out.prog.mastery).toBe('in-progress')
  })
})

describe('årsgrinden (Expeditionsmodellen): Årsväktaren öppnar nästa årskurs', () => {
  /** Behärska alla tränbara moment i de angivna årskurserna. */
  const masterYears = (profile: ChildProfile, years: string[]): void => {
    for (const m of MOMENTS) {
      if (years.includes(m.year) && hasGenerator(m.generatorId)) {
        profile.skills[m.id] = { ...profile.skills[m.id], mastery: 'mastered', rating: 700 }
      }
    }
  }
  /** Alla blixtar klarade — så flyt-grinden inte blandar sig i årstesterna. */
  const allBlixtCleared = { 'add-sub-0-10': { best: 20, lastAt: '', cleared: true }, 'add-sub-0-20': { best: 20, lastAt: '', cleared: true }, tabeller: { best: 20, lastAt: '', cleared: true } } as ChildProfile['blixt']

  it('år F klart men väktaren kvar → väktaren väntar, inget moment att träna, åk 1 låst', () => {
    const profile = makeProfile({ blixt: allBlixtCleared })
    masterYears(profile, ['F'])
    profile.skills = recomputeAvailability(profile.skills, []) // ingen väktare besegrad
    expect(yearMomentsComplete(profile.skills, 'F')).toBe(true)
    // Väktaren är nästa steg — vi hoppar INTE vidare in i åk 1.
    expect(pendingGuardianYear(profile)).toBe('F')
    expect(currentMomentId(profile)).toBeUndefined()
    // Ett åk 1-moment med alla förkunskaper i F hålls låst av årsgrinden.
    const gated = MOMENTS.find((m) => m.year === '1' && hasGenerator(m.generatorId) &&
      m.prerequisites.every((p) => momentById(p).year === 'F'))
    expect(gated, 'testet behöver ett F-grindat åk 1-moment').toBeDefined()
    expect(profile.skills[gated!.id].mastery).toBe('locked')
  })

  it('besegrad väktare → nästa årskurs öppnas och blir aktuell', () => {
    const profile = makeProfile({ blixt: allBlixtCleared, conqueredYears: ['F'] })
    masterYears(profile, ['F'])
    profile.skills = recomputeAvailability(profile.skills, ['F'])
    expect(pendingGuardianYear(profile)).toBeUndefined()
    const next = currentMomentId(profile)
    expect(next).toBeDefined()
    expect(momentById(next!).year).toBe('1')
  })

  it('Mellanbarnets scenario: dalen klar t.o.m. åk 2 + 0–1000 påbörjat → rekommendationen lämnar 0–1000 och öppnar åk 2 (multiplikation)', () => {
    // Läget som föranledde modellbytet: diagnos+träning hade behärskat F–åk 2 i
    // Urtalens dal och motorn matade vidare UPPÅT i dalen (0–1000 = åk 3) i
    // stället för åk 2-innehållet i nästa värld (gånger = åk 2 VT!).
    const profile = makeProfile({ blixt: allBlixtCleared, conqueredYears: ['F', '1'] })
    masterYears(profile, ['F', '1'])
    for (const id of ['positionssystem-100', 'add-sub-0-100', 'vaxling-0-100', 'rimlighet']) {
      profile.skills[id] = { ...profile.skills[id], mastery: 'mastered', rating: 700 }
    }
    // 0–1000 (åk 3) hann påbörjas under den gamla modellen.
    profile.skills['add-sub-0-1000'] = { ...profile.skills['add-sub-0-1000'], mastery: 'in-progress', rating: 500, attempts: 9 }
    profile.skills = recomputeAvailability(profile.skills, profile.conqueredYears)

    // Multiplikationen (åk 2 VT) är UPPLÅST trots att dalen inte är färdig.
    expect(profile.skills['mult-intro'].mastery).toBe('available')
    // Rekommendationen pekar på ett åk 2-moment — aldrig på 0–1000 (åk 3).
    const next = currentMomentId(profile)
    expect(next).toBeDefined()
    expect(next).not.toBe('add-sub-0-1000')
    expect(momentById(next!).year).toBe('2')
    // Det påbörjade åk 3-momentet förstörs inte — det väntar bara på sitt år.
    expect(profile.skills['add-sub-0-1000'].mastery).toBe('in-progress')
  })

  it('grinden gäller bakåt: diagnosplacerat barn möter väktarna för redan klarade år', () => {
    const profile = makeProfile({ blixt: allBlixtCleared }) // inga erövrade år
    masterYears(profile, ['F', '1'])
    profile.skills = recomputeAvailability(profile.skills, [])
    // F är först i kön — väktarna tas i ordning.
    expect(pendingGuardianYear(profile)).toBe('F')
    expect(currentMomentId(profile)).toBeUndefined()
  })

  it('nytt barns första pass går före väktare och blixt, men bara det första, och öppnar inget år', () => {
    const profile = makeProfile({ diagnosis: { passesDone: 1, passesTotal: 1, done: true, probes: [] } })
    masterYears(profile, ['F', '1'])
    const front = genMomentIdsInYear('2')[0]
    profile.skills[front] = { ...profile.skills[front], mastery: 'in-progress', rating: 550 }
    profile.skills = recomputeAvailability(profile.skills, [], blixtBlockedMoments(profile))
    expect(pendingGuardianYear(profile)).toBe('F')
    expect(firstLessonId(profile)).toBe(front)
    expect(composeSession(profile, '2026-01-02', front).parts.some((p) => p.kind === 'nytt' && p.momentId === front)).toBe(true)
    // Grinden står kvar: resten av årskursen är låst och rekommendationen orörd.
    expect(genMomentIdsInYear('2').slice(1).every((id) => profile.skills[id].mastery === 'locked')).toBe(true)
    expect(currentMomentId(profile)).toBeUndefined()
    // Ett avslutat pass, en erövrad väktare eller en klarad blixt: grinden gäller.
    expect(firstLessonId({ ...profile, petProgress: { ...emptyPetProgress(), lastPracticeDay: '2026-01-02' } })).toBeUndefined()
    expect(firstLessonId({ ...profile, conqueredYears: ['F'] })).toBeUndefined()
    expect(firstLessonId({ ...profile, blixt: allBlixtCleared })).toBeUndefined()
    expect(firstLessonId(makeProfile())).toBeUndefined() // diagnosen kvar
  })

  it('förskoleklassens väktare är kortare men täcker alla moment', () => {
    expect(guardianSize('F')).toEqual({ tasks: 8, shields: 6 })
    expect(guardianSize('F').tasks).toBeGreaterThanOrEqual(genMomentIdsInYear('F').length)
    expect(guardianSize('2')).toEqual({ tasks: 14, shields: 11 })
  })

  it('ingen återvändsgränd: i varje årsläge finns ett nästa steg (moment, väktare eller blixt)', () => {
    const years = ['F', '1', '2', '3', '4', '5', '6']
    for (let k = 0; k < years.length; k++) {
      // Åren före k är behärskade + erövrade; år k är delvis/inte påbörjat.
      const conquered = years.slice(0, k) as ChildProfile['conqueredYears']
      const profile = makeProfile({ conqueredYears: conquered })
      masterYears(profile, years.slice(0, k))
      profile.skills = recomputeAvailability(profile.skills, conquered, blixtBlockedMoments(profile))
      const step = currentMomentId(profile) ?? pendingGuardianYear(profile) ?? pendingBlixtKind(profile)
      expect(step, `år ${years[k]}: inget nästa steg`).toBeDefined()
    }
    // Allt behärskat + alla väktare tagna → färdigspelat (inget steg, ingen krasch).
    const done = makeProfile({ blixt: allBlixtCleared, conqueredYears: years as ChildProfile['conqueredYears'] })
    masterYears(done, years)
    done.skills = recomputeAvailability(done.skills, done.conqueredYears)
    expect(currentMomentId(done)).toBeUndefined()
    expect(pendingGuardianYear(done)).toBeUndefined()
  })

  it('fjärranår skänks: en åk 5-elev väktar bara de närmaste åren, inte F–åk 2', () => {
    // Mjukats upp på förälderns begäran (juli 2026): äldsta barnet (åk 5) ska inte
    // behöva bossa förskoleklassen. År ≥3 under barnets årskurs auto-erövras;
    // de närmaste två åren bakåt väktas fortfarande.
    const aldst = makeProfile({ schoolYear: '5', blixt: allBlixtCleared })
    masterYears(aldst, ['F', '1', '2', '3', '4'])
    aldst.skills = recomputeAvailability(aldst.skills, grantedYears(aldst))
    expect(grantedYears(aldst)).toEqual(expect.arrayContaining(['F', '1', '2']))
    // Första väktaren är Portvakten (åk 3) — inte Gryningsvakten (F).
    expect(pendingGuardianYear(aldst)).toBe('3')
    // Yngre barn skänks inget: åk 2 väktar hela vägen från F.
    expect(grantedYears({ conqueredYears: [], schoolYear: '2' })).toEqual([])
    expect(grantedYears({ conqueredYears: [], schoolYear: 'F' })).toEqual([])
  })

  it('luckor i skänkta fjärranår tränas ändå (bara striden skänks)', () => {
    const gap = genMomentIdsInYear('F')[0]
    const aldst = makeProfile({ schoolYear: '5', blixt: allBlixtCleared })
    masterYears(aldst, ['F', '1', '2', '3', '4'])
    // Ett F-moment visade sig ändå inte sitta (t.ex. missad repetition).
    aldst.skills[gap] = { ...newSkillState(gap), mastery: 'available' }
    aldst.skills = recomputeAvailability(aldst.skills, grantedYears(aldst))
    // Rekommendationen går TILLBAKA och fyller luckan — ingen väktare krävs för F.
    expect(currentMomentId(aldst)).toBe(gap)
    expect(pendingGuardianYear(aldst)).toBeUndefined() // F ofullständigt → ingen väktare än
  })

  it('fjärranår för åk 6: F–åk 3 skänks', () => {
    expect(grantedYears({ conqueredYears: [], schoolYear: '6' })).toEqual(['F', '1', '2', '3'])
  })

  it('missad repetition ÖVER fronten gömmer inte väktaren', () => {
    // Äldsta barnets läge: diagnosplacerad högt, allt t.o.m. åk 4 behärskat, väktaren
    // för åk 3 väntar. Ett åk 6-moment (mastered via placering) missar sin
    // repetition → needs-review i ett STÄNGT år får inte kapa rekommendationen.
    const p = makeProfile({ schoolYear: '5', blixt: allBlixtCleared })
    masterYears(p, ['F', '1', '2', '3', '4'])
    const above = MOMENTS.find((m) => m.year === '6' && hasGenerator(m.generatorId))!
    p.skills[above.id] = { ...p.skills[above.id], mastery: 'needs-review', rating: 500, attempts: 20 }
    p.skills = recomputeAvailability(p.skills, grantedYears(p))
    expect(currentMomentId(p)).toBeUndefined() // väktaren är nästa steg …
    expect(pendingGuardianYear(p)).toBe('3')   // … och den syns
    // Repetition i ett ÖPPET år går däremot fortfarande först.
    const open = MOMENTS.find((m) => m.year === 'F' && hasGenerator(m.generatorId))!
    p.skills[open.id] = { ...p.skills[open.id], mastery: 'needs-review' }
    expect(currentMomentId(p)).toBe(open.id)
  })

  it('nya fjärranår efter årskursbyte öppnar nästa steg vid omräkning', () => {
    // Motorproxy för updateChild-fixen: åk 2-barn med hela F klar (väktaren
    // ej tagen) byter till åk 3 → F blir fjärranår och åk 1 ska öppna direkt
    // NÄR availability räknas om (store gör det numera i updateChild).
    const p = makeProfile({ schoolYear: '2', blixt: allBlixtCleared })
    masterYears(p, ['F'])
    p.skills = recomputeAvailability(p.skills, grantedYears(p))
    expect(pendingGuardianYear(p)).toBe('F')
    const bumped = { ...p, schoolYear: '3' as const }
    bumped.skills = recomputeAvailability(bumped.skills, grantedYears(bumped), blixtBlockedMoments(bumped))
    expect(pendingGuardianYear(bumped)).toBeUndefined() // F skänkt
    expect(currentMomentId(bumped)).toBeDefined()       // åk 1 öppet — inget dödläge
    expect(momentById(currentMomentId(bumped)!).year).toBe('1')
  })

  it('väktarens frågor täcker årets moment (inte dragningsberoende) på nivå 5–7', () => {
    for (const year of ['F', '1', '2', '3', '4', '5', '6'] as const) {
      const tasks = composeGuardianTasks(year)
      expect(tasks.length, `år ${year}: antal`).toBe(guardianSize(year).tasks)
      for (const t of tasks) {
        expect(t.ref.level, `år ${year}: nivå`).toBeGreaterThanOrEqual(5)
        expect(t.ref.level, `år ${year}: nivå`).toBeLessThanOrEqual(7)
      }
      // Täckning först: distinkta generatorer = min(årets moment, 14).
      const distinct = new Set(tasks.map((t) => t.ref.generatorId)).size
      const momentCount = genMomentIdsInYear(year).length
      expect(distinct, `år ${year}: täckning`).toBe(Math.min(momentCount, guardianSize(year).tasks))
    }
  })

  it('världsbossen är en trofé: hel värld klar → bossen erbjuds, men inget grindas av den', () => {
    const w0 = WORLDS[0].id
    const profile = makeProfile({ blixt: allBlixtCleared, conqueredYears: ['F', '1', '2', '3', '4'] })
    for (const m of momentsInWorld(w0)) {
      if (hasGenerator(m.generatorId)) profile.skills[m.id] = { ...profile.skills[m.id], mastery: 'mastered', rating: 700 }
    }
    profile.skills = recomputeAvailability(profile.skills, profile.conqueredYears)
    expect(worldMomentsComplete(profile.skills, w0)).toBe(true)
    expect(trophyBossWorldId(profile)).toBe(w0)
    // Trots att trofé-bossen inte är tagen finns moment att träna (grindar inget).
    expect(currentMomentId(profile)).toBeDefined()
  })

  it('terminsordning inom året: åk-moment rekommenderas i läroplansföljd', () => {
    const profile = makeProfile({ blixt: allBlixtCleared, conqueredYears: ['F'] })
    masterYears(profile, ['F'])
    profile.skills = recomputeAvailability(profile.skills, ['F'], blixtBlockedMoments(profile))
    const first = currentMomentId(profile)
    const yearIds = genMomentIdsInYear('1')
    // Rekommendationen är det FÖRSTA öppna åk 1-momentet i terminsordning.
    const firstOpen = yearIds.find((id) => profile.skills[id]?.mastery === 'available')
    expect(first).toBe(firstOpen)
  })
})

describe('sent tillkomna moment i fjärranår (backfillLateNewMoments)', () => {
  // Äldsta barnets fall (aug 2026): geometri-etappen lade till moment i F–åk 2
  // EFTER hans diagnos → de såg ut som luckor och en åk 5-elev fick räkna
  // päron på åk 1-nivå. Skänkningen kräver färdig diagnos, fjärranår,
  // behärskat stoff i senare år och ett i övrigt starkt år.
  const diagnosisDone = { passesDone: 2, passesTotal: 2, done: true, probes: [] }
  const masterYears = (profile: ChildProfile, years: string[]): void => {
    for (const m of MOMENTS) {
      if (years.includes(m.year) && hasGenerator(m.generatorId)) {
        profile.skills[m.id] = { ...profile.skills[m.id], mastery: 'mastered', rating: 700, review: scheduleFirstReview('2026-01-01') }
      }
    }
  }

  it('Äldsta barnets fall: orört OCH starkt påbörjat sent moment i starkt fjärranår skänks', () => {
    const p = makeProfile({ schoolYear: '5', diagnosis: diagnosisDone })
    masterYears(p, ['F', '1', '2', '3', '4'])
    const [untouchedId, startedId] = genMomentIdsInYear('1')
    // "Sent tillkommet": ser ut som en helt orörd lucka …
    p.skills[untouchedId] = newSkillState(untouchedId)
    // … och ett som barnet redan tvingats in i och klarade allt (8/8 rätt).
    p.skills[startedId] = { ...newSkillState(startedId), mastery: 'in-progress', rating: 420, attempts: 8, correct: 8 }
    const out = backfillLateNewMoments(p.skills, p, '2026-08-03')
    expect(out[untouchedId].mastery).toBe('mastered')
    expect(out[untouchedId].rating).toBeGreaterThanOrEqual(700)
    expect(out[untouchedId].review).toBeDefined()
    expect(out[startedId].mastery).toBe('mastered')
    // Idempotent: en andra körning ändrar ingenting.
    expect(backfillLateNewMoments(out, p, '2026-08-04')).toBe(out)
  })

  it('kämpande påbörjat moment skänks INTE (låg träffbild = riktig lucka)', () => {
    const p = makeProfile({ schoolYear: '5', diagnosis: diagnosisDone })
    masterYears(p, ['F', '1', '2', '3', '4'])
    const id = genMomentIdsInYear('1')[0]
    p.skills[id] = { ...newSkillState(id), mastery: 'in-progress', rating: 350, attempts: 10, correct: 4 }
    const out = backfillLateNewMoments(p.skills, p, '2026-08-03')
    expect(out[id].mastery).toBe('in-progress')
  })

  it('lågt placerat barn skänks inget: orörda moment ovanför fronten är riktiga luckor', () => {
    // Diagnosens front hamnade tidigt i åk 1 → resten av åk 1 ligger i exakt
    // samma "orörda" form som ett sent tillkommet moment. Skillnaden: inget
    // är behärskat i SENARE år — då rörs ingenting.
    const p = makeProfile({ schoolYear: '5', diagnosis: diagnosisDone })
    masterYears(p, ['F'])
    const ids = genMomentIdsInYear('1')
    p.skills[ids[0]] = { ...p.skills[ids[0]], mastery: 'mastered', rating: 700, review: scheduleFirstReview('2026-01-01') }
    const out = backfillLateNewMoments(p.skills, p, '2026-08-03')
    for (const id of ids.slice(1)) {
      expect(out[id].mastery, id).not.toBe('mastered')
    }
  })

  it('närår skänks aldrig och utan färdig diagnos händer ingenting', () => {
    // Mellanbarnet (åk 2): åk 1-luckan är hans front och ska tränas.
    const near = makeProfile({ schoolYear: '2', diagnosis: diagnosisDone })
    masterYears(near, ['F', '1', '2'])
    const gap = genMomentIdsInYear('1')[0]
    near.skills[gap] = newSkillState(gap)
    expect(backfillLateNewMoments(near.skills, near, '2026-08-03')).toBe(near.skills)
    // Ingen diagnos → orörda profiler lämnas orörda oavsett årskurs.
    const undiagnosed = makeProfile({ schoolYear: '5' })
    masterYears(undiagnosed, ['F', '1', '2', '3', '4'])
    undiagnosed.skills[gap] = newSkillState(gap)
    expect(backfillLateNewMoments(undiagnosed.skills, undiagnosed, '2026-08-03')).toBe(undiagnosed.skills)
  })

  it('svagt fjärranår (under 80 % behärskat) skänks inte', () => {
    const p = makeProfile({ schoolYear: '5', diagnosis: diagnosisDone })
    masterYears(p, ['F', '1', '2', '3', '4'])
    const ids = genMomentIdsInYear('1')
    // Hälften av årets etablerade moment är INTE behärskade → ingen skänkning.
    const untouchedId = ids[0]
    p.skills[untouchedId] = newSkillState(untouchedId)
    for (const id of ids.slice(1, 1 + Math.ceil((ids.length - 1) / 2))) {
      p.skills[id] = { ...p.skills[id], mastery: 'needs-review', rating: 400, attempts: 15, correct: 8 }
    }
    const out = backfillLateNewMoments(p.skills, p, '2026-08-03')
    expect(out[untouchedId].mastery).not.toBe('mastered')
  })

  it('uppvärmning och blandat hämtar aldrig från fjärranår', () => {
    const p = makeProfile({ schoolYear: '5', diagnosis: diagnosisDone, conqueredYears: ['3', '4'] })
    masterYears(p, ['F', '1', '2', '3', '4'])
    // Förfallen repetition i BÅDE fjärranår (F) och närår (åk 4).
    const distantDue = genMomentIdsInYear('F')[0]
    const nearDue = genMomentIdsInYear('4')[0]
    // Tidigast förfallna sorteras först — så hamnar paret säkert i due-listan.
    const overdue = { nextReviewAt: '2025-12-01', intervalDays: 3, passes: 0 }
    p.skills[distantDue] = { ...p.skills[distantDue], review: overdue }
    p.skills[nearDue] = { ...p.skills[nearDue], review: overdue }
    const plan = composeSession(p, '2026-08-03')
    const warmups = plan.parts.filter((part) => part.kind === 'uppvarmning').map((part) => part.momentId)
    expect(warmups).toContain(nearDue)
    expect(warmups).not.toContain(distantDue)
    for (const part of plan.parts) {
      expect(isDistantYear(momentById(part.momentId).year, p.schoolYear), `${part.kind}: ${part.momentId}`).toBe(false)
    }
  })
})

describe('kalla handen (adaptivitet nedåt)', () => {
  it('lugn-läget pausar +1-kryddan men behåller resten av variationen', () => {
    // roll > 0.85 ger normalt base+1 — med noUp stannar den på base.
    expect(variedLevel(550, 0.9)).toBe(practiceLevel(550) + 1)
    expect(variedLevel(550, 0.9, true)).toBe(practiceLevel(550))
    expect(variedLevel(550, 0.1, true)).toBe(practiceLevel(550) - 1) // −1 lever kvar
  })

  it("'sank' tvingar nästa nya uppgift ett steg under barnets nivå", () => {
    const profile = makeProfile()
    profile.skills['antal-0-10'] = { ...profile.skills['antal-0-10'], mastery: 'in-progress', rating: 550 }
    const base = practiceLevel(550)
    for (let i = 0; i < 12; i++) {
      const t = taskForPart(profile, 'antal-0-10', 'nytt', 'sank')
      expect(t.ref.level).toBe(Math.max(1, base - 1))
    }
    // Lugn-läget: aldrig över barnets nivå, oavsett slumpen.
    for (let i = 0; i < 20; i++) {
      const t = taskForPart(profile, 'antal-0-10', 'nytt', 'lugn')
      expect(t.ref.level).toBeLessThanOrEqual(base)
    }
  })
})

describe('världsgruppering i årets resa (färre hopp)', () => {
  it('inom samma terminshalva ligger varje världs moment i EN sammanhängande grupp', () => {
    for (const year of ['F', '1', '2', '3', '4', '5', '6'] as const) {
      const ids = genMomentIdsInYear(year)
      const moments = ids.map((id) => momentById(id))
      // Terminsordningen består …
      for (let i = 1; i < moments.length; i++) {
        const key = (m: typeof moments[0]): number =>
          ['F', '1', '2', '3', '4', '5', '6'].indexOf(m.year) * 4 + (m.term.term === 'HT' ? 0 : 2) + (m.term.half - 1)
        expect(key(moments[i]), `år ${year}: terminsordning`).toBeGreaterThanOrEqual(key(moments[i - 1]))
      }
      // … och ingen värld återkommer i en ANDRA grupp inom samma halva.
      const slots = new Map<string, Set<string>>()
      for (let i = 0; i < moments.length; i++) {
        const slot = `${moments[i].term.term}${moments[i].term.half}`
        const prev = i > 0 ? moments[i - 1] : undefined
        const seen = slots.get(slot) ?? new Set<string>()
        const sameRun = prev && `${prev.term.term}${prev.term.half}` === slot && prev.worldId === moments[i].worldId
        if (!sameRun) {
          expect(seen.has(moments[i].worldId), `år ${year} ${slot}: ${moments[i].worldId} splittrad`).toBe(false)
          seen.add(moments[i].worldId)
        }
        slots.set(slot, seen)
      }
    }
  })
})

describe('prov: kunskapskoll, världsboss, diamant', () => {
  it('bossen frågar om sitt eget område minst fem gånger', () => {
    for (const w of WORLDS.filter((x) => x.boss.theme)) {
      const gens = w.boss.theme!.map((id) => {
        const m = momentById(id)
        expect(m.worldId, id).toBe(w.id) // ett stavfel gav annars en tyst tom lista
        return m.generatorId
      })
      for (let i = 0; i < 20; i++) {
        const tasks = composeWorldBossTasks(w.id)
        expect(tasks).toHaveLength(14)
        expect(tasks.filter((t) => gens.includes(t.ref.generatorId)).length, w.id).toBeGreaterThanOrEqual(5)
      }
    }
  })
  it('nodens kunskapskoll bygger rätt antal frågor med nya frön varje gång', () => {
    const a = composeCheckTasks('vaxling-0-100')
    const b = composeCheckTasks('vaxling-0-100')
    expect(a.length).toBe(CHECK_TASK_COUNT)
    expect(a.map((t) => t.ref.seed).join()).not.toBe(b.map((t) => t.ref.seed).join())
  })

  it('världsbossen blandar frågor från hela världen', () => {
    const tasks = composeWorldBossTasks('talens-dal')
    expect(tasks.length).toBe(WORLDBOSS_TASK_COUNT)
    // Frågor från flera olika moment i världen (inte bara ett).
    expect(new Set(tasks.map((t) => t.ref.generatorId)).size).toBeGreaterThan(1)
  })

  it('passet varierar: aldrig samma uppgift två gånger, sällan samma sorts fråga tre gånger i rad', () => {
    const profile = makeProfile()
    let worn = 0
    for (let round = 0; round < 30; round++) {
      const drawn: Task[] = []
      for (let i = 0; i < 8; i++) drawn.push(freshTaskForPart(profile, 'positionssystem-100', 'nytt', undefined, drawn))
      expect(new Set(drawn.map((t) => t.prompt)).size).toBe(8)
      const sort = drawn.map((t) => t.prompt.replace(/\d+/g, '#'))
      for (let i = 2; i < 8; i++) if (sort[i] === sort[i - 1] && sort[i] === sort[i - 2]) worn++
    }
    expect(worn).toBeLessThanOrEqual(2)
  })

  it('världsbossen trappar upp: högst två uppvärmare utöver bossens eget område, sedan världens två sista årskurser', () => {
    for (let i = 0; i < 20; i++) {
      const moments = composeWorldBossTasks('talens-dal').map((t) => MOMENTS.find((m) => m.generatorId === t.ref.generatorId)!)
      const years = moments.map((m) => YEAR_ORDER.indexOf(m.year))
      const theme = WORLDS.find((w) => w.id === 'talens-dal')!.boss.theme!
      expect([...years].sort((a, b) => a - b)).toEqual(years)
      const top = [...new Set(MOMENTS.filter((m) => m.worldId === 'talens-dal').map((m) => YEAR_ORDER.indexOf(m.year)))].sort((a, b) => a - b).slice(-2)
      expect(moments.filter((m, k) => !top.includes(years[k]) && !theme.includes(m.id)).length).toBeLessThanOrEqual(2)
    }
  })

  it('diamantnivån håller sig till nivå 8–10', () => {
    for (const task of composeStarTasks('vaxling-0-100')) {
      expect(task.ref.level).toBeGreaterThanOrEqual(8)
    }
  })
})

describe('blixtpass', () => {
  it('låses upp när motsvarande moment börjat tränas', () => {
    const profile = makeProfile()
    expect(blixtUnlocked('add-sub-0-10', profile)).toBe(false)
    profile.skills['add-sub-0-10'] = { ...profile.skills['add-sub-0-10'], mastery: 'in-progress' }
    expect(blixtUnlocked('add-sub-0-10', profile)).toBe(true)
  })

  it('ger alltid korta, rena sifferuppgifter (aldrig text eller flerval)', () => {
    const profile = makeProfile()
    for (const test of BLIXT_TESTS) {
      profile.skills[test.unlockMomentId] = { ...profile.skills[test.unlockMomentId], mastery: 'in-progress', rating: 600 }
      for (let i = 0; i < 40; i++) {
        const task = blixtTask(test.kind, profile)
        expect(task.answer.kind, `${test.kind}: ${task.prompt}`).toBe('numeric')
        expect(task.prompt.length, `${test.kind}: ${task.prompt}`).toBeLessThanOrEqual(24)
      }
    }
  })

  it('svårigheten stiger med trappan (lätt först, tak vid maxtier)', () => {
    const easy = makeProfile({ blixt: { 'add-sub-0-10': { best: 20, lastAt: '', tier: 0 } } })
    const hard = makeProfile({ blixt: { 'add-sub-0-10': { best: 30, lastAt: '', tier: 99 } } })
    expect(blixtLevel('add-sub-0-10', easy)).toBeLessThan(blixtLevel('add-sub-0-10', hard))
    // Trappan klämmer till maxtier — ingen ändlös upptrappning.
    expect(blixtTier('add-sub-0-10', hard)).toBe(blixtMaxTier('add-sub-0-10'))
  })
})

describe('flyt-grind (blixt som krav för att gå vidare)', () => {
  const reachAddSub010 = (): ChildProfile => {
    const p = makeProfile()
    for (const id of ['antal-0-10', 'talrad-0-20', 'dela-upp-tal', 'talkamrater-10', 'addition-0-10', 'subtraktion-0-10', 'add-sub-0-10']) {
      p.skills[id] = { ...p.skills[id], mastery: 'mastered' }
    }
    return p
  }

  it('FK utan klocka, åk1+ med klocka', () => {
    expect(blixtTimed('F')).toBe(false)
    expect(blixtTimed('1')).toBe(true)
    expect(blixtTimed('4')).toBe(true)
  })

  it('oklarad blixt låser momentet efter den — klarad öppnar det', () => {
    const gated = BLIXT_GATE['add-sub-0-10'] // 'addition-0-20' (åk 1)
    const before = reachAddSub010()
    const blockedNo = blixtBlockedMoments(before)
    expect(blockedNo.has(gated)).toBe(true)
    // År F erövrat så årsgrinden inte skuggar flyt-grinden i testet.
    // Trots att förkunskaperna är klara hålls momentet låst av grinden.
    const locked = recomputeAvailability(before.skills, ['F'], blockedNo)
    expect(locked[gated].mastery).toBe('locked')
    expect(pendingBlixtKind(before)).toBe('add-sub-0-10')

    // Klara blixten → grinden släpper.
    const after: ChildProfile = { ...before, blixt: { 'add-sub-0-10': { best: 20, lastAt: '', cleared: true } } }
    const blockedYes = blixtBlockedMoments(after)
    expect(blockedYes.has(gated)).toBe(false)
    const open = recomputeAvailability(after.skills, ['F'], blockedYes)
    expect(open[gated].mastery).toBe('available')
    expect(pendingBlixtKind(after)).not.toBe('add-sub-0-10')
  })
})

describe('delad add/sub-migrering', () => {
  it('klarad blandad nod markerar de rena noderna klara (skickar inte barnet bakåt)', () => {
    const skills: Record<string, SkillState> = {
      'add-sub-0-10': { ...newSkillState('add-sub-0-10'), mastery: 'mastered' },
    }
    const out = backfillSplitAddSub(skills, '2026-01-01')
    expect(out['addition-0-10'].mastery).toBe('mastered')
    expect(out['subtraktion-0-10'].mastery).toBe('mastered')
    expect(out['addition-0-10'].review).toBeDefined()
  })

  it('rör inte rena noder om den blandade inte är klar', () => {
    const skills: Record<string, SkillState> = {
      'add-sub-0-10': { ...newSkillState('add-sub-0-10'), mastery: 'in-progress' },
    }
    const out = backfillSplitAddSub(skills, '2026-01-01')
    expect(out['addition-0-10']).toBeUndefined()
  })
})

describe('seenWorlds-migrering (fog of war)', () => {
  const w0 = WORLDS[0].id
  const w1 = WORLDS[1].id
  const firstMomentOf = (wid: string): string => momentsInWorld(wid)[0].id

  it('fyller seenWorlds för världar med framsteg och erövrade världar', () => {
    const skills: Record<string, SkillState> = {
      [firstMomentOf(w0)]: { ...newSkillState(firstMomentOf(w0)), mastery: 'in-progress' },
    }
    const seen = backfillSeenWorlds(skills, [w1], undefined)
    expect(seen).toContain(w0) // har framsteg
    expect(seen).toContain(w1) // erövrad
  })

  it('idempotent: rör inte ett redan satt seenWorlds', () => {
    expect(backfillSeenWorlds({}, [], ['redan-satt'])).toEqual(['redan-satt'])
  })

  it('nytt barn utan framsteg får tomt seenWorlds (ankomstkort till värld 1 väntar)', () => {
    const skills: Record<string, SkillState> = {
      [firstMomentOf(w0)]: { ...newSkillState(firstMomentOf(w0)), mastery: 'available' },
    }
    expect(backfillSeenWorlds(skills, [], undefined)).toEqual([])
  })
})

describe('streak-frysdag (skyddshjärta)', () => {
  const S = (days: number, lastActiveDate: string, freezes?: number) => ({ days, lastActiveDate, freezes })

  it('igår (gap 1) → dagen läggs på som vanligt', () => {
    const r = updateStreak(S(4, '2026-07-19'), '2026-07-20')
    expect(r.streak.days).toBe(5)
    expect(r.usedFreeze).toBe(false)
  })

  it('exakt EN missad dag med frysdag → förbrukar frysdagen, kedjan räddad', () => {
    const r = updateStreak(S(5, '2026-07-18', 1), '2026-07-20')
    expect(r.streak.days).toBe(6)
    expect(r.usedFreeze).toBe(true)
    expect(r.streak.freezes).toBe(0)
  })

  it('en missad dag UTAN frysdag → nollställs till 1', () => {
    const r = updateStreak(S(5, '2026-07-18', 0), '2026-07-20')
    expect(r.streak.days).toBe(1)
    expect(r.usedFreeze).toBe(false)
  })

  it('mer än en missad dag (gap 3) → nollställs även med frysdag', () => {
    const r = updateStreak(S(9, '2026-07-17', 2), '2026-07-20')
    expect(r.streak.days).toBe(1)
    expect(r.usedFreeze).toBe(false)
    expect(r.streak.freezes).toBe(2) // frysdagen förbrukas inte i onödan
  })

  it('samma dag igen → oförändrat', () => {
    const r = updateStreak(S(3, '2026-07-20', 1), '2026-07-20')
    expect(r.streak.days).toBe(3)
    expect(r.usedFreeze).toBe(false)
    expect(r.earnedFreeze).toBe(false)
  })

  it('når multipel av 7 → tjänar en frysdag (max 2)', () => {
    const r = updateStreak(S(6, '2026-07-19', 0), '2026-07-20')
    expect(r.streak.days).toBe(7)
    expect(r.earnedFreeze).toBe(true)
    expect(r.streak.freezes).toBe(1)
    // Redan 2 lagrade → tjänar inte fler vid nästa multipel.
    const capped = updateStreak(S(13, '2026-07-19', 2), '2026-07-20')
    expect(capped.streak.days).toBe(14)
    expect(capped.earnedFreeze).toBe(false)
    expect(capped.streak.freezes).toBe(2)
  })
})

describe('belöningar', () => {
  it('momentmål räknar från baslinjen', () => {
    const profile = makeProfile()
    profile.skills['antal-0-10'] = { ...profile.skills['antal-0-10'], mastery: 'mastered' }
    const progress = rewardProgress({
      id: 'r', childId: 'test', title: 'Bio', emoji: '🎬',
      target: { type: 'moments', count: 2 }, createdAt: '2026-01-01T00:00:00Z',
      baseline: { momentsMastered: 0, activeDays: 0 },
    }, profile)
    expect(progress.done).toBe(1)
    expect(progress.earned).toBe(false)
    expect(progress.requirement).toContain('1 moment till')
  })

  it('terminsmål listar de återstående momenten vid namn', () => {
    const profile = makeProfile()
    const progress = rewardProgress({
      id: 'r2', childId: 'test', title: 'Glass', emoji: '🍦',
      target: { type: 'term-goal', year: '2', term: 'HT', half: 1 }, createdAt: '2026-01-01T00:00:00Z',
      baseline: { momentsMastered: 0, activeDays: 0 },
    }, profile)
    expect(progress.total).toBeGreaterThan(0)
    expect(progress.nextSteps.length).toBe(progress.total - progress.done)
    expect(progress.requirement).toContain('moment till')
  })
})

describe('passets längd följer årskursen', () => {
  it('förskoleklass ≈ 10, åk 1–2 ≈ 14, åk 3+ upp till 20', async () => {
    const { sessionSize } = await import('./session')
    const total = (y: Parameters<typeof sessionSize>[0]): number => {
      const s = sessionSize(y)
      return s.reviewMoments * s.reviewTasks + s.newTasks + s.mixedTasks
    }
    expect(total('F')).toBeLessThanOrEqual(10)
    expect(total('2')).toBeLessThanOrEqual(14)
    expect(total('4')).toBeLessThanOrEqual(20)
    expect(total('F')).toBeLessThan(total('2'))
    expect(total('2')).toBeLessThan(total('4'))
  })
})

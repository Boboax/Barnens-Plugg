import type { DifficultyLevel, TaskGenerator, TaskVisual } from '../domain/types'
import { createRng } from './rng'
import {
  COLUMNAR_FROM_LEVEL, choiceTask, hopSolution, lerpInt, numericTask, pickName, pickThing, pickTwoNames, tiobas, tiobasOp, uniqueDistractors,
} from './helpers'

/* ============================================================
   Talens dal — taluppfattning, addition/subtraktion, kontroll.
   Nivå 1–7 ≈ årskursnivå, 8–10 = stjärnnivån (över årskursnivå).
   ============================================================ */

const g = (
  id: string,
  fn: (level: DifficultyLevel, seed: number, rng: ReturnType<typeof createRng>) => ReturnType<typeof numericTask>,
): TaskGenerator => ({
  id: `gen.${id}`,
  generate: (level, seed) => fn(level, seed, createRng(seed)),
})

// ---------- Räkna antal 0–10 (F) ----------

const antal010 = g('antal-0-10', (level, seed, rng) => {
  const id = 'gen.antal-0-10'
  const [singular, plural, emoji] = pickThing(rng)
  if (level >= 8) {
    // Stjärnnivå: två grupper tillsammans — försmak av addition.
    const a = rng.int(3, 6)
    const b = rng.int(2, Math.min(5, 10 - a)) // momentet heter 0–10
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Först ${a} ${plural}, sedan ${b} till. Hur många ${plural} är det tillsammans?`,
      value: a + b,
      // Ingen bild: en grupp med a+b objekt lät barnet räkna prickar i stället
      // för att addera — bilden avslöjade facit. Stjärnnivå = utan stöd (CRA).
      visual: { kind: 'ingen' },
      explanation: `Räkna alla: ${a} och ${b} blir ${a + b}.`,
      misconceptions: { [a + b - 1]: 'en-fel', [a + b + 1]: 'en-fel' },
    })
  }
  const n = level <= 3 ? rng.int(1, 5) : rng.int(3, 10)
  // Tre sorters fråga om samma mål: från mängd till siffra (hur många?), från
  // siffra till mängd (lägg så många) och en till eller en färre. Förr var
  // hela passet "Hur många … ser du?" (granskning dec 2026).
  const kind = rng.pick(['ser', 'lagg', 'lagg', 'grann'] as const)
  if (kind === 'lagg') {
    // Aldrig 1 eller 10: en ensam sak och en full platta räknar man inte.
    const lay = level <= 3 ? rng.int(2, 6) : rng.int(4, 9)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Lägg ${lay} ${plural} på plattan!`,
      value: lay,
      plate: { icon: emoji, start: 0 },
      explanation: `Räkna högt medan du lägger, en i taget, och stanna vid ${lay}.`,
      solution: { kind: 'grupper', groupCount: 1, itemsPerGroup: lay, emoji },
      misconceptions: { [lay - 1]: 'en-fel', [lay + 1]: 'en-fel' },
    })
  }
  if (kind === 'grann') {
    const more = rng.chance(0.6)
    const have = level <= 3 ? rng.int(2, 5) : rng.int(4, 9)
    const value = more ? have + 1 : have - 1
    return numericTask({
      generatorId: id, level, seed,
      prompt: more ? `En till kommer. Hur många ${plural} blir det?` : `En försvinner. Hur många ${plural} blir kvar?`,
      value,
      visual: { kind: 'grupper', groupCount: 1, itemsPerGroup: have, emoji, change: more ? 1 : -1, ...(level > 3 ? { later: true } : {}) },
      // Den som kom till ska SYNAS i facit, inte bara nämnas.
      solution: { kind: 'grupper', groupCount: 1, itemsPerGroup: value, emoji },
      explanation: more ? `Först är det ${have}. En till: det blir ${value}.` : `Först är det ${have}. En mindre: det blir ${value}.`,
      misconceptions: { [have]: 'fel-raknesatt', [more ? have - 1 : have + 1]: 'fel-raknesatt' },
    })
  }
  return numericTask({
    generatorId: id, level, seed,
    prompt: `Hur många ${plural} ser du?`,
    value: n,
    visual: { kind: 'grupper', groupCount: 1, itemsPerGroup: n, emoji },
    explanation: `Peka och räkna en i taget: det är ${n} ${n === 1 ? singular : plural}.`,
    misconceptions: { [n - 1]: 'en-fel', [n + 1]: 'en-fel' },
  })
})

// ---------- Talraden 0–20 (F) ----------

const talrad020 = g('talrad-0-20', (level, seed, rng) => {
  const id = 'gen.talrad-0-20'
  const max = lerpInt(level, 10, 20)
  const kind = rng.pick(level >= 6 ? (['mellan', 'jamfor', 'steg'] as const) : (['efter', 'fore', 'jamfor'] as const))
  // Tallinjen är stödet på nivå 1–3 (CRA). Senare står siffrorna ovanför
  // talet som frågas efter — då läser barnet av svaret i stället för att
  // tänka talraden.
  const line = (extra: { marks?: number[]; highlight?: number }): TaskVisual | undefined =>
    level <= 3 ? { kind: 'tallinje', min: 0, max, ...extra } : undefined
  if (kind === 'jamfor') {
    // Tre tal, inte två: med två val blir varannan gissning rätt och felet
    // kan inte tas om (TaskRunner ger inget andra försök på tvåval).
    const nums = new Set<number>()
    while (nums.size < 3) nums.add(rng.int(0, max))
    const [hi, ...rest] = [...nums].sort((x, y) => y - x)
    return choiceTask({
      generatorId: id, level, seed, rng,
      prompt: `Vilket tal är störst?`,
      correct: String(hi),
      distractors: rest.map((n) => [String(n), null] as [string, null]),
      visual: line({ marks: [...nums] }),
      explanation: `${hi} ligger längst fram på talraden — det är störst.`,
    })
  }
  if (kind === 'mellan') {
    const a = rng.int(1, max - 2)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal ligger mellan ${a} och ${a + 2}?`,
      value: a + 1,
      visual: line({ marks: [a, a + 2] }),
      explanation: `Mellan ${a} och ${a + 2} bor ${a + 1}.`,
    })
  }
  if (kind === 'steg') {
    const a = rng.int(2, max - 3)
    const step = rng.pick([2, 3] as const)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal är ${step} mer än ${a}?`,
      value: a + step,
      visual: line({ highlight: a }),
      explanation: `Hoppa ${step} steg framåt från ${a}: du landar på ${a + step}.`,
      misconceptions: { [a + step - 1]: 'en-fel', [a + step + 1]: 'en-fel', [a - step]: 'fel-raknesatt' },
    })
  }
  const after = kind === 'efter'
  const a = after ? rng.int(0, max - 1) : rng.int(1, max)
  const value = after ? a + 1 : a - 1
  return numericTask({
    generatorId: id, level, seed,
    prompt: after ? `Vilket tal kommer efter ${a}?` : `Vilket tal kommer före ${a}?`,
    value,
    visual: line({ highlight: a }),
    explanation: after
      ? `Ett steg framåt från ${a} är ${value}.`
      : `Ett steg bakåt från ${a} är ${value}.`,
    misconceptions: { [after ? a - 1 : a + 1]: 'fel-raknesatt' },
  })
})

// ---------- Dela upp tal (F) ----------

const delaUppTal = g('dela-upp-tal', (level, seed, rng) => {
  const id = 'gen.dela-upp-tal'
  // Ett spann av helheter, inte en enda: med bara 5 på nivå 1 fanns fyra
  // uppgifter, och barnet lärde sig dem utantill.
  const total = rng.int(lerpInt(level, 4, 6), lerpInt(level, 6, 10))
  const part = rng.int(1, total - 1)
  if (level >= 8) {
    const [nameA, nameB] = pickTwoNames(rng)
    const [, plural, emoji] = pickThing(rng)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `${nameA} och ${nameB} delar på ${total} ${plural}. ${nameA} tar ${part}. Hur många får ${nameB}?`,
      value: total - part,
      visual: { kind: 'grupper', groupCount: 1, itemsPerGroup: total, emoji },
      explanation: `${total} kan delas i ${part} och ${total - part}.`,
      misconceptions: { [total - part + 1]: 'en-fel', [total - part - 1]: 'en-fel' },
    })
  }
  // Samma uppdelning med händerna: en del ligger där, barnet lägger resten.
  // Högst 9 — tio fyller plattan, och då behöver man inte räkna.
  if (total <= 9 && rng.chance(0.4)) {
    const [, plural, emoji] = pickThing(rng)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Det ska ligga ${total} ${plural} på plattan. Lägg dit resten!`,
      value: total - part,
      plate: { icon: emoji, start: part },
      explanation: `${part} låg där redan. Räkna vidare till ${total}: det är ${total - part} till.`,
      solution: { kind: 'grupper', groupCount: 1, itemsPerGroup: total, emoji },
      // La lika många som talet i frågan, i stället för resten.
      misconceptions: { [total]: 'likhetstecken-resultat', [total - part + 1]: 'en-fel', [total - part - 1]: 'en-fel' },
    })
  }
  // Uppdelning skriven som öppen likhet — "7 är 6 och …?" förstod ingen.
  // Bilden visar HELHETEN (nivå 1–3): barnet räknar bort den kända delen.
  // Att rita båda delarna var att rita svaret.
  return numericTask({
    generatorId: id, level, seed,
    prompt: `${part} + __ = ${total}`,
    spokenPrompt: `${part} plus vilket tal blir ${total}?`,
    value: total - part,
    visual: level <= 3 ? { kind: 'tiobas', groups: [{ tens: 0, ones: total }] } : undefined,
    explanation: `Räkna vidare från ${part} till ${total}: det är ${total - part} steg. ${part} och ${total - part} blir tillsammans ${total}.`,
    // Att svara med talet efter likhetstecknet (2 + __ = 4 → "4") är att läsa
    // "=" som "här kommer svaret"; ?? så en-fel inte skrivs över när de krockar.
    misconceptions: { [total]: 'likhetstecken-resultat', [total + part]: 'fel-raknesatt', [total - part + 1]: 'en-fel', [total - part - 1]: 'en-fel' },
  })
})

// ---------- Tiokamraterna (åk 1) ----------

const talkamrater10 = g('talkamrater-10', (level, seed, rng) => {
  const id = 'gen.talkamrater-10'
  if (level >= 8) {
    // Stjärnnivå: hundrakamrater — samma idé, större tal.
    const a = rng.int(1, 9) * 10
    return numericTask({
      generatorId: id, level, seed,
      prompt: `${a} + __ = 100`,
      spokenPrompt: `${a} plus vad blir 100?`,
      value: 100 - a,
      explanation: `Tänk tiokamrater: ${a / 10} + ${(100 - a) / 10} = 10, så ${a} + ${100 - a} = 100.`,
      misconceptions: { [100 - a + 10]: 'positionsfel', [100 - a - 10]: 'positionsfel' },
    })
  }
  const a = rng.int(0, 10)
  const flip = rng.chance(0.5)
  return numericTask({
    generatorId: id, level, seed,
    prompt: flip ? `__ + ${a} = 10` : `${a} + __ = 10`,
    spokenPrompt: `Vad plus ${a} blir 10?`,
    value: 10 - a,
    visual: level <= 4 ? { kind: 'tiobas', groups: [{ tens: 0, ones: a }] } : { kind: 'ingen' },
    explanation: `${a} och ${10 - a} är tiokamrater: tillsammans blir de 10.`,
    misconceptions: { [10 - a + 1]: 'en-fel', [10 - a - 1]: 'en-fel', [10 + a]: 'fel-raknesatt' },
  })
})

// ---------- Räkna till 100 (förskoleklass, VT) ----------

/* Talraden till hundra. Barn som inte når 100 fastnar nästan alltid på
   SAMMA ställen: där entalen tar slut och ett nytt tiotal börjar (29 → 30,
   69 → 70, 99 → 100) — ramsan "tjugoåtta, tjugonio, tjugotio". Därför
   handlar mer än hälften av uppgifterna om just övergångarna, och felet
   att gå tillbaka till tiotalets början (29 → 20) eller säga "tjugotio"
   (210) taggas så att motorn och föräldrarapporten ser VAD som hakar.
   Hundrarutan är stödet (CRA): varje rad är ett tiotal, så övergången blir
   synlig som "ny rad". */

/** Raderna i hundrarutan (0 = 1–10 … 9 = 91–100) som täcker talen. */
const chartRows = (...nums: number[]): [number, number] => {
  const rows = nums.map((n) => Math.floor((Math.max(1, Math.min(100, n)) - 1) / 10))
  return [Math.min(...rows), Math.max(...rows)]
}

const talrad0100 = g('talrad-0-100', (level, seed, rng) => {
  const id = 'gen.talrad-0-100'
  const max = level <= 3 ? 50 : 100
  const atTransition = rng.chance(0.6)
  const chart = level <= 4
  const kind = rng.pick(
    level <= 3 ? (['efter', 'efter', 'saknas'] as const)
      : level <= 5 ? (['efter', 'fore', 'saknas'] as const)
        : level <= 7 ? (['efter', 'fore', 'saknas', 'tiotal'] as const)
          : (['bakat', 'under', 'fore', 'efter'] as const),
  )

  if (kind === 'tiotal') {
    const start = rng.int(1, 6)
    const seq = [start, start + 1, start + 2].map((k) => k * 10)
    const value = (start + 3) * 10
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Räkna tiotal: ${seq.join(', ')}, __`,
      spokenPrompt: `Räkna tiotal: ${seq.join(', ')}. Vad kommer sedan?`,
      value,
      explanation: `Tiotalen: tio, tjugo, trettio, fyrtio, femtio, sextio, sjuttio, åttio, nittio, hundra. Efter ${value - 10} kommer ${value}.`,
      misconceptions: { [value - 9]: 'ramsa-tiotal', [value + 10]: 'en-fel', [value - 10 + 1]: 'ramsa-tiotal' },
    })
  }

  if (kind === 'under') {
    // Hundrarutan: talet under är tio mer — en hel rad längre fram.
    const n = rng.int(11, 89)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `I hundrarutan: vilket tal står rakt under ${n}?`,
      value: n + 10,
      visual: { kind: 'hundraruta', highlight: [n], hidden: [n + 10], rows: chartRows(n, n + 10) },
      explanation: `Varje rad i hundrarutan är tio tal. Rakt under ${n} står ${n + 10} — tio mer.`,
      misconceptions: { [n + 1]: 'positionsfel', [n + 11]: 'en-fel', [n + 9]: 'en-fel' },
    })
  }

  if (kind === 'bakat') {
    // Baklänges förbi ett tiotal: 52, 51, __ (50) eller 41, 40, __ (39).
    const ten = rng.int(2, 9) * 10
    const crossBelow = rng.chance(0.5)
    const seq = crossBelow ? [ten + 1, ten] : [ten + 2, ten + 1]
    const value = crossBelow ? ten - 1 : ten
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Räkna baklänges: ${seq.join(', ')}, __`,
      spokenPrompt: `Räkna baklänges: ${seq.join(', ')}. Vad kommer sedan?`,
      value,
      explanation: crossBelow
        ? `Baklänges förbi tiotalet: ${ten + 1}, ${ten}, ${ten - 1} — före ${ten} kommer ${ten - 1}.`
        : `Baklänges: ${ten + 2}, ${ten + 1}, ${ten}.`,
      misconceptions: crossBelow ? { [ten + 9]: 'ramsa-tiotal', [ten - 10]: 'ramsa-tiotal' } : { [ten - 1]: 'en-fel' },
    })
  }

  if (kind === 'fore') {
    // Före ett jämnt tiotal: före 40 kommer 39 (inte 49 eller 30).
    const n = atTransition ? rng.int(2, max / 10) * 10 : rng.int(2, max)
    const value = n - 1
    const mis: Record<number, 'ramsa-tiotal' | 'en-fel'> = { [n + 1]: 'en-fel' }
    if (n % 10 === 0) { mis[n + 9] = 'ramsa-tiotal'; mis[n - 10] = 'ramsa-tiotal' }
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal kommer före ${n}?`,
      value,
      visual: chart ? { kind: 'hundraruta', highlight: [n], hidden: [value], rows: chartRows(value, n) } : { kind: 'ingen' },
      explanation: n % 10 === 0
        ? `${n} är början på ett nytt tiotal. Talet före är sista talet i tiotalet innan: ${value}.`
        : `Ett steg bakåt från ${n} är ${value}.`,
      misconceptions: mis,
    })
  }

  // efter / saknas: oftast vid övergången (…9 → nästa tiotal).
  const raw = atTransition ? rng.int(1, max / 10 - (max === 100 ? 0 : 1)) * 10 - 1 : rng.int(1, max - 1)
  // "Saknas" visar talet efter luckan också — det får inte bli 101.
  const n = kind === 'saknas' ? Math.min(raw, raw % 10 === 9 ? max - 11 : max - 2) : raw
  const value = n + 1
  const mis: Record<number, 'ramsa-tiotal' | 'en-fel' | 'positionsfel'> = { [n + 2]: 'en-fel' }
  if (n % 10 === 9) {
    mis[n - 9] = 'ramsa-tiotal' // 29 → 20: tillbaka till tiotalets början
    mis[(n - 9) * 10 + 10] = 'ramsa-tiotal' // 29 → 210: "tjugotio"
    mis[n + 11] = 'positionsfel' // 29 → 40: hoppade ett tiotal för långt
  }
  const transitionNote = n % 10 === 9
    ? ` Efter nio ental är tiotalet fullt — då börjar nästa tiotal: ${value}.`
    : ''
  if (kind === 'saknas') {
    const seq = [n - 1, n, '__', n + 2].filter((x) => x === '__' || (x as number) >= 1)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal saknas? ${seq.join(', ')}`,
      spokenPrompt: `Vilket tal saknas? ${seq.map((x) => (x === '__' ? 'vad' : x)).join(', ')}`,
      value,
      visual: chart ? { kind: 'hundraruta', highlight: [n, n + 2].filter((x) => x <= 100), hidden: [value], rows: chartRows(n, n + 2) } : { kind: 'ingen' },
      explanation: `Talet mellan ${n} och ${n + 2} är ${value}.${transitionNote}`,
      misconceptions: mis,
    })
  }
  if (level <= 3) {
    const wrongs: [string, 'ramsa-tiotal' | 'en-fel' | null][] = n % 10 === 9
      ? [[String(n - 9), 'ramsa-tiotal'], [String(n + 11), null]]
      : [[String(n + 2), 'en-fel'], [String(Math.max(0, n - 1)), null]]
    return choiceTask({
      generatorId: id, level, seed, rng,
      prompt: `Vilket tal kommer efter ${n}?`,
      correct: String(value),
      distractors: wrongs,
      visual: { kind: 'hundraruta', highlight: [n], hidden: [value], rows: chartRows(n, value) },
      explanation: `Efter ${n} kommer ${value}.${transitionNote}`,
    })
  }
  return numericTask({
    generatorId: id, level, seed,
    prompt: `Vilket tal kommer efter ${n}?`,
    value,
    visual: chart ? { kind: 'hundraruta', highlight: [n], hidden: [value], rows: chartRows(n, value) } : { kind: 'ingen' },
    explanation: `Efter ${n} kommer ${value}.${transitionNote}`,
    misconceptions: mis,
  })
})

// ---------- Parametriserad addition/subtraktion ----------

interface AddSubCfg {
  /** max för termer per nivåband: [nivå1–3, nivå4–5, nivå6–7, nivå8–10] */
  ranges: [number, number, number, number]
  /** Kräv/förbjud tiotalsövergång (undefined = blandat). */
  carry?: boolean
  /** Andel addition när op saknas (standard hälften). */
  addShare?: number
  /** Visa tiobas-stöd upp till denna nivå. */
  visualUpTo: number
  /** Andel textuppgifter från nivå 6. */
  storyFrom?: number
  /** Rena sifferuppgifter räknas i uppställning från COLUMNAR_FROM_LEVEL. */
  columnar?: boolean
  /** Räknesätt: 'add' = bara addition, 'sub' = bara subtraktion, annars blandat.
      Låter oss dela stigen i ren addition → ren subtraktion → blandat. */
  op?: 'add' | 'sub'
}

const rangeFor = (level: DifficultyLevel, r: AddSubCfg['ranges']): number =>
  level <= 3 ? r[0] : level <= 5 ? r[1] : level <= 7 ? r[2] : r[3]

/** Förklaringen visar VÄGEN, inte bara facit: tiotal för sig och ental för
    sig, eller via tian när entalen inte räcker. "Växla: 52 − 17 = 35"
    upprepade svaret utan att visa hur. */
function addSubSteps(a: number, b: number, isAdd: boolean): string {
  const value = isAdd ? a + b : a - b
  const bTens = b - (b % 10)
  const bOnes = b % 10
  if (isAdd) {
    const aTens = a - (a % 10)
    const aOnes = a % 10
    if (aOnes + bOnes === 10) {
      // Entalen är tiokamrater — "sedan 0 till" förklarade ingenting.
      if (aTens === 0 && bTens === 0) return `${a} och ${b} är tiokamrater: tillsammans blir de precis 10.`
      return `Entalen ${aOnes} och ${bOnes} är tiokamrater och blir 10. ${a >= 100 || b >= 100 ? 'Hundratalen och tiotalen' : 'Tiotalen'}: ${aTens} + ${bTens} = ${aTens + bTens}. Tillsammans ${aTens + bTens} + 10 = ${value}.`
    }
    if (aOnes + bOnes > 10) {
      // Samma väg som tallinjen under förklaringen ritar: från första talet
      // upp till tian och sedan resten (text och bild måste säga samma sak).
      const up = 10 - aOnes
      return `Gå via tian: ${a} + ${up} = ${a + up}, sedan ${b - up} till = ${value}.`
    }
    if (a >= 10 && bTens > 0) {
      return `${a >= 100 || b >= 100 ? 'Hundratal och tiotal' : 'Tiotal'} för sig: ${aTens} + ${bTens} = ${aTens + bTens}. Ental för sig: ${aOnes} + ${bOnes} = ${aOnes + bOnes}. Tillsammans ${value}.`
    }
    // Lektionen lär ut "börja med det största talet" — förklaringen gör likadant.
    const big = Math.max(a, b)
    const small = Math.min(a, b)
    return `Börja på det största talet, ${big}, och räkna ${small} steg till: ${value}.`
  }
  if (a % 10 < bOnes) {
    // Över tjugo växlar vi, med samma ord som minilektionen och ledtråden
    // ("42 är 3 tiotal och 12 ental"). Förr lärde filmen ut växling och
    // förklaringen något annat (granskning dec 2026).
    if (a > 20 && a < 100) {
      const t = Math.floor(a / 10) - 1
      const t2 = t - bTens / 10
      const e = (a % 10) + 10
      return `Växla ett tiotal: ${a} är ${t} tiotal och ${e} ental. Ental: ${e} − ${bOnes} = ${e - bOnes}. Tiotal: ${t} − ${bTens / 10} = ${t2}. Svaret är ${value}.`
    }
    // Annars tiotalen först, sedan entalen ner till tian och vidare.
    const x = a - bTens
    const first = bTens > 0 ? `Ta först bort tiotalen: ${a} − ${bTens} = ${x}. ` : ''
    const down = x % 10
    if (down === 0) {
      // Jämnt tiotal: tiokamraterna ÄR strategin ("10 − 4 = 6" rakt av
      // upprepade bara uppgiften).
      // Hela vägen: ett tiotal växlas, och resten av tiotalen står kvar.
      return `${first}Tänk tiokamrater: ${bOnes} + ${10 - bOnes} = 10, så 10 − ${bOnes} = ${10 - bOnes}. ${x > 10 ? `Ta ${bOnes} från ett av tiotalen: kvar blir ${x - 10} och ${10 - bOnes}, alltså ${x} − ${bOnes} = ${value}.` : `Därför är ${x} − ${bOnes} = ${value}.`}`
    }
    return `Gå via tian. ${first}Ta ${down} så är du på ${x - down}. Ta ${bOnes - down} till: ${x - down} − ${bOnes - down} = ${value}.`
  }
  if (a >= 10 && bTens > 0) {
    return `${a >= 100 ? 'Hundratal och tiotal' : 'Tiotal'} för sig: ${a - (a % 10)} − ${bTens} = ${a - (a % 10) - bTens}. Ental för sig: ${a % 10} − ${bOnes} = ${(a % 10) - bOnes}. Tillsammans ${value}.`
  }
  // Tar man bort nästan allt är det kortare att räkna upp: 6 − 5 är ett steg,
  // inte fem steg bakåt.
  if (value === 0) return `Tar du bort alla ${a} blir det 0 kvar.`
  if (b * 2 > a) return `Talen ligger nära varandra. Räkna uppåt från ${b} till ${a}: det är ${value} steg.`
  return `Räkna bakåt från ${a}: ${b} steg blir ${value}.`
}

function makeAddSub(momentId: string, cfg: AddSubCfg): TaskGenerator {
  const id = `gen.${momentId}`
  return {
    id,
    generate: (level, seed) => {
      const rng = createRng(seed)
      const max = rangeFor(level, cfg.ranges)
      // Ren addition/subtraktion om cfg.op satts, annars blandat (50/50).
      const isAdd = cfg.op === 'add' ? true : cfg.op === 'sub' ? false : rng.chance(cfg.addShare ?? 0.5)

      // Dra termer tills övergångskravet uppfylls.
      // Från momentets mittnivå ska talen ligga I momentets talområde: förr
      // drogs termerna från 1–2 och uppåt, och med kravet "ingen övergång"
      // blev tre av fyra uppgifter i "Subtraktion 0–20" ensiffriga (9 − 9,
      // 5 − 3) — kunskapskollen mätte 0–10. Likadant i 0–1000 ("4 − 3").
      const teen = max >= 12 && max <= 20 && level >= 4
      const lowA = teen ? 11 : max >= 100 ? Math.round(max / 5) : 2
      const lowB = max >= 100 ? Math.round(max / 20) : 1
      let a = 0, b = 0
      for (let i = 0; i < 60; i++) {
        if (isAdd && max <= 20) {
          // Den lilla termen dras FÖRST. När den stora drogs först och nästan
          // fyllde talområdet blev 44–48 % av uppgifterna "+ 1" (12 + 1,
          // 14 + 1, 11 + 1 …) och nivån hade bara 15 olika uppgifter.
          // Tiotalsövergång kräver två ensiffriga tal: 11 + 2 passerar ingen tia.
          const over = cfg.carry === true
          const low = over ? 2 : teen ? 10 : 2
          b = !over && rng.chance(max <= 10 ? 0.15 : 0.08) ? 1 : rng.int(2, Math.max(2, Math.min(9, max - low)))
          a = rng.int(low, Math.max(low, Math.min(over ? 9 : max, max - b)))
          // Ibland det lilla talet först: 3 + 14 är lika mycket som 14 + 3.
          if (rng.chance(0.35)) [a, b] = [b, a]
        } else if (isAdd) {
          a = rng.int(Math.min(teen ? 10 : lowA, max), teen || max >= 100 ? max - lowB : max)
          b = rng.int(Math.min(lowB, Math.max(1, max - a)), Math.max(1, max - a))
        } else {
          a = rng.int(Math.min(lowA, max), max)
          b = rng.int(Math.min(lowB, a), a)
        }
        // "10 − 5" är tiokamrater, inte växling.
        if (cfg.carry === true && !isAdd && max > 20 && a <= 10) continue
        if (cfg.carry === undefined) break
        const crosses = isAdd ? (a % 10) + (b % 10) >= 10 : a % 10 < b % 10
        if (crosses === cfg.carry) break
      }
      const value = isAdd ? a + b : a - b

      // Missuppfattningar: glömd växling/minnessiffra + ±1/±10.
      const noCarry = isAdd
        ? (Math.floor(a / 10) + Math.floor(b / 10)) * 10 + (((a % 10) + (b % 10)) % 10)
        : undefined
      const digitwiseMaxMin = !isAdd
        ? Math.floor(a / 10 - Math.floor(b / 10)) >= 0
          ? Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) * 10 + Math.abs((a % 10) - (b % 10))
          : undefined
        : undefined
      const mis: Record<number, 'glomd-minnessiffra' | 'glomd-vaxling' | 'en-fel' | 'positionsfel' | 'fel-raknesatt'> = {}
      // Minnessiffra finns först när talen har tiotal (inte i 0–10: "6 + 4 = 0").
      if (noCarry !== undefined && noCarry !== value && max > 20) mis[noCarry] = 'glomd-minnessiffra'
      if (digitwiseMaxMin !== undefined && digitwiseMaxMin !== value) mis[digitwiseMaxMin] = 'glomd-vaxling'
      if (value - 1 >= 0) mis[value - 1] = 'en-fel'
      mis[value + 1] = 'en-fel'
      // ??= : den glömda minnessiffran ÄR facit − 10 vid tiotalsövergång, och
      // den mer träffande etiketten får inte skrivas över av den allmänna.
      if (value - 10 >= 0 && max > 20) mis[value - 10] ??= 'positionsfel'
      if (max > 20) mis[value + 10] ??= 'positionsfel'
      const opposite = isAdd ? a - b : a + b
      if (opposite >= 0 && opposite !== value) mis[opposite] ??= 'fel-raknesatt'

      // Textuppgift på högre nivåer — med överflödig information på stjärnnivån.
      // Tre sorters berättelser (Singapore-matten): förändring (får/ger bort),
      // jämförelse (fler/färre än) och saknad del. Alla får en STAPELMODELL:
      // som stöd före svaret upp till nivå 7, och som lösningsbild efteråt.
      // (Ger bort allt = noll kvar blir en stapel utan bredd — då en vanlig uppgift.)
      const story = level >= (cfg.storyFrom ?? 6) && rng.chance(level >= 8 ? 0.7 : 0.4) && (isAdd || value >= 1)
      if (story) {
        // Den överflödiga informationen måste handla om en ANNAN person —
        // pickName två gånger kunde dra samma namn ("Vera har 7 bullar …
        // Vera har 19 bullar") och göra uppgiften självmotsägande.
        const [name, other] = pickTwoNames(rng)
        const [singular, plural] = pickThing(rng)
        const many = (n: number): string => `${n} ${n === 1 ? singular : plural}`
        const support = level <= 7
        const kind = rng.pick(isAdd ? (['andring', 'jamfor', 'saknas'] as const) : (['andring', 'jamfor'] as const))
        // I jämförelsen är den andra personen själva frågan — då får den
        // överflödiga informationen inte handla om en person alls.
        const personExtra = kind !== 'jamfor' && rng.chance(0.5)
        // Störtalet får aldrig råka vara svaret, och hör till momentets talområde.
        const noise = [3, 5, 8, 12, 17, 4, 6].filter((n) => n <= max && n !== a && n !== b && n !== value)
        const extra = level >= 9
          ? personExtra ? ` ${other} har ${rng.pick(noise)} ${plural}.` : ` Det är ${rng.int(2, 9)} grader varmt ute.`
          : ''
        const extraNote = extra ? ' Den andra informationen behövdes inte!' : ''

        // Stjärnnivåns två steg: förr var "Det är 7 grader varmt ute" nästan den
        // enda svårigheten, och den lär sig barn snabbt att hoppa över.
        if (level >= 8 && kind === 'andring' && value >= 2 && rng.chance(0.55)) {
          const c = rng.int(1, Math.min(9, value - 1))
          return numericTask({
            generatorId: id, level, seed, value: value - c,
            prompt: isAdd
              ? `${name} har ${many(a)} och får ${b} till. Sedan ger ${name} bort ${c} till ${other}. Hur många ${plural} har ${name} nu?`
              : `${name} har ${many(a)}. Först försvinner ${b}, sedan ${c} till. Hur många ${plural} är kvar?`,
            explanation: isAdd
              ? `Två steg: ${a} + ${b} = ${value}. Sedan ${value} − ${c} = ${value - c}.`
              : `Två steg: ${a} − ${b} = ${value}. Sedan ${value} − ${c} = ${value - c}.`,
            misconceptions: { [value]: 'halvvags', ...(value - c + 1 === value ? {} : { [value - c + 1]: 'en-fel' as const }) },
          })
        }

        if (kind === 'saknas') {
          // a + ? = a + b: den sökta delen. Felet att lägga ihop allt fångas.
          const whole = a + b
          const model = (shown: boolean): TaskVisual => ({
            kind: 'stapelmodell',
            rows: [{ label: name, parts: [{ size: a, text: `${a}` }, { size: b, text: shown ? `${b}` : '?', unknown: !shown, tone: 1 }] }],
            total: { row: 0, text: `${whole}` },
          })
          return numericTask({
            generatorId: id, level, seed, value: b,
            prompt: `${name} hade ${many(a)}. Sedan fick ${name} några till och har nu ${whole}.${extra} Hur många fick ${name}?`,
            visual: support ? model(false) : { kind: 'ingen' },
            solution: model(true),
            explanation: `Helheten är ${whole} och en del är ${a}. Den andra delen: ${whole} − ${a} = ${b}.${extraNote}`,
            misconceptions: { [whole + a]: 'fel-raknesatt', [b + 1]: 'en-fel', ...(b - 1 >= 0 ? { [b - 1]: 'en-fel' } : {}) },
          })
        }

        if (kind === 'jamfor') {
          // Jämförelse: den andra personen har b fler/färre. Skillnaden är
          // glappet i stapelmodellen.
          const model = (shown: boolean): TaskVisual => isAdd
            ? {
                kind: 'stapelmodell',
                rows: [
                  { label: name, parts: [{ size: a, text: `${a}` }] },
                  { label: other, parts: [{ size: a, text: `${a}` }, { size: b, text: `${b}`, tone: 1 }] },
                ],
                total: { row: 1, text: shown ? `${value}` : '?', unknown: !shown },
              }
            : {
                kind: 'stapelmodell',
                rows: [
                  { label: name, parts: [{ size: a, text: `${a}` }] },
                  { label: other, parts: [{ size: value, text: shown ? `${value}` : '?', unknown: !shown, tone: 1 }] },
                ],
                diff: { text: `${b}` },
              }
          return numericTask({
            generatorId: id, level, seed, value,
            prompt: isAdd
              ? `${name} har ${many(a)}. ${other} har ${b} fler än ${name}.${extra} Hur många ${plural} har ${other}?`
              : `${name} har ${many(a)}. ${other} har ${b} färre än ${name}.${extra} Hur många ${plural} har ${other}?`,
            visual: support ? model(false) : { kind: 'ingen' },
            solution: model(true),
            explanation: isAdd
              ? `${other} har lika många som ${name} och ${b} till: ${a} + ${b} = ${value}.${extraNote}`
              : `${other} har ${b} färre — staplen är ${b} kortare: ${a} − ${b} = ${value}.${extraNote}`,
            misconceptions: mis,
          })
        }

        const model = (shown: boolean): TaskVisual => isAdd
          ? {
              kind: 'stapelmodell',
              rows: [{ label: name, parts: [{ size: a, text: `${a}` }, { size: b, text: `${b}`, tone: 1 }] }],
              total: { row: 0, text: shown ? `${value}` : '?', unknown: !shown },
            }
          : {
              kind: 'stapelmodell',
              rows: [{ label: name, parts: [{ size: value, text: shown ? `${value}` : '?', unknown: !shown }, { size: b, text: `${b}`, removed: true }] }],
              total: { row: 0, text: `${a}` },
            }
        const prompt = isAdd
          ? `${name} har ${many(a)} och får ${b} till.${extra} Hur många ${plural} har ${name} nu?`
          : `${name} har ${many(a)} och ger bort ${b}.${extra} Hur många ${plural} har ${name} kvar?`
        return numericTask({
          generatorId: id, level, seed, prompt, value,
          visual: support ? model(false) : { kind: 'ingen' },
          solution: model(true),
          explanation: isAdd
            ? `Två delar blir en helhet: ${a} + ${b} = ${value}.${extraNote}`
            : `Helheten är ${a}, ${b} försvinner: ${a} − ${b} = ${value}.${extraNote}`,
          misconceptions: mis,
        })
      }

      // Öppen utsaga på stjärnnivån (svaret är den gömda termen).
      if (level >= 8 && rng.chance(0.4)) {
        return numericTask({
          generatorId: id, level, seed,
          prompt: isAdd ? `${a} + __ = ${a + b}` : `__ − ${b} = ${a - b}`,
          spokenPrompt: isAdd ? `${a} plus vad blir ${a + b}?` : `Vad minus ${b} blir ${a - b}?`,
          value: isAdd ? b : a,
          explanation: isAdd
            ? `Räkna baklänges: ${a + b} − ${a} = ${b}.`
            : `Räkna baklänges: ${a - b} + ${b} = ${a}.`,
          misconceptions: { [isAdd ? a + b : a - b]: 'likhetstecken-resultat' },
        })
      }

      return numericTask({
        generatorId: id, level, seed,
        prompt: isAdd ? `${a} + ${b} = ?` : `${a} − ${b} = ?`,
        spokenPrompt: isAdd ? `Vad är ${a} plus ${b}?` : `Vad är ${a} minus ${b}?`,
        value,
        visual: level <= cfg.visualUpTo ? tiobasOp(isAdd ? '+' : '−', a, b) : { kind: 'ingen' },
        // Räknar förklaringen uppåt får bilden inte hoppa bakåt.
        solution: !isAdd && a < 10 && b * 2 > a ? undefined : hopSolution(a, b, isAdd),
        explanation: addSubSteps(a, b, isAdd),
        misconceptions: mis,
        // Bara när ett tal är tresiffrigt: 45 − 9 räknas i huvudet (via tian),
        // och en uppställning där vore att lära ut fel verktyg.
        ...(cfg.columnar && level >= COLUMNAR_FROM_LEVEL && Math.max(a, b) >= 100 && (isAdd || a >= b)
          ? { columnar: { op: isAdd ? 'add' as const : 'sub' as const, a, b } } : {}),
      })
    },
  }
}

// Memoreringsordningen (yngsta barnet, FK/åk1): ren addition → ren subtraktion →
// blandat, först 0–10, sedan 0–20. Storyuppgifter hålls borta (storyFrom högt)
// så de rena flyt-noderna handlar om faktakunskap, inte läsförståelse.
const addition010 = makeAddSub('addition-0-10', { ranges: [6, 8, 10, 10], visualUpTo: 5, op: 'add', storyFrom: 99 })
const subtraktion010 = makeAddSub('subtraktion-0-10', { ranges: [6, 8, 10, 10], visualUpTo: 5, op: 'sub', storyFrom: 99 })
const addSub010 = makeAddSub('add-sub-0-10', { ranges: [6, 8, 10, 10], visualUpTo: 5 })
const addition020 = makeAddSub('addition-0-20', { ranges: [12, 15, 20, 20], carry: false, visualUpTo: 4, op: 'add', storyFrom: 99 })
const subtraktion020 = makeAddSub('subtraktion-0-20', { ranges: [12, 15, 20, 20], carry: false, visualUpTo: 4, op: 'sub', storyFrom: 99 })
const addSub020 = makeAddSub('add-sub-0-20', { ranges: [12, 15, 20, 20], carry: false, visualUpTo: 4 })
const tiotalsovergang = makeAddSub('tiotalsovergang-20', { ranges: [14, 16, 18, 20], carry: true, visualUpTo: 5 })
const addSub0100 = makeAddSub('add-sub-0-100', { ranges: [40, 60, 100, 100], carry: false, visualUpTo: 4 })
const vaxling0100 = makeAddSub('vaxling-0-100', { ranges: [50, 70, 100, 100], carry: true, addShare: 0.3, visualUpTo: 4 })
const addSub01000 = makeAddSub('add-sub-0-1000', { ranges: [300, 500, 1000, 1000], visualUpTo: 2, storyFrom: 5, columnar: true })

// ---------- Tiotal och ental (åk 2) ----------

const positionssystem100 = g('positionssystem-100', (level, seed, rng) => {
  const id = 'gen.positionssystem-100'
  if (level >= 8) {
    const tens = rng.int(10, 19)
    const ones = rng.int(0, 9)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal är ${tens} tiotal och ${ones} ental?`,
      value: tens * 10 + ones,
      explanation: `${tens} tiotal är ${tens * 10}. Med ${ones} ental blir det ${tens * 10 + ones}.`,
      misconceptions: { [tens + ones]: 'positionsfel', [tens * 100 + ones]: 'positionsfel' },
    })
  }
  const n = rng.int(21, 99)
  const tens = Math.floor(n / 10)
  const ones = n % 10
  if (rng.chance(0.5)) {
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vilket tal är ${tens} tiotal och ${ones} ental?`,
      value: n,
      visual: level <= 5 ? tiobas(n) : { kind: 'ingen' },
      explanation: `${tens} tiotal är ${tens * 10}, plus ${ones} ental blir ${n}.`,
      // Bara den ena delen (5 tiotal → "5", eller entalen ensamma) är också ett platsvärdesfel.
      misconceptions: { [tens]: 'positionsfel', [ones]: 'positionsfel', [ones * 10 + tens]: 'positionsfel', [tens + ones]: 'positionsfel' },
    })
  }
  // Samma tal, byggt på ett annat sätt: 34 är också 2 tiotal och 14 ental. Det
  // är växlingens hemlighet, och går inte att lösa med "skriv ihop siffrorna".
  if (level >= 5 && tens >= 2 && rng.chance(0.3)) {
    return numericTask({
      generatorId: id, level, seed,
      prompt: `${n} byggs med ${tens - 1} tiotal. Hur många ental behövs?`,
      value: ones + 10,
      solution: tiobas(n),
      explanation: `${n} är ${tens} tiotal och ${ones} ental. Växla ett tiotal till tio ental: ${tens - 1} tiotal och ${ones + 10} ental.`,
      misconceptions: { [ones]: 'positionsfel', [10]: 'halvvags' },
    })
  }
  // Samma idé från andra hållet: siffrans VÄRDE, inte bara dess plats.
  if (level >= 3 && tens !== ones && rng.chance(0.45)) {
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Hur mycket är siffran ${tens} värd i talet ${n}?`,
      value: tens * 10,
      explanation: `${tens} står på tiotalsplatsen: ${tens} tiotal är ${tens * 10}.`,
      misconceptions: { [tens]: 'positionsfel', [ones]: 'positionsfel', [n]: 'positionsfel' },
    })
  }
  return numericTask({
    generatorId: id, level, seed,
    prompt: `Hur många tiotal finns i talet ${n}?`,
    value: tens,
    // Stavarna bara i början: med tre stavar bredvid "tiotal i 39?" räknar
    // barnet stavar och möter aldrig siffran.
    visual: level <= 2 ? tiobas(n) : { kind: 'ingen' },
    explanation: `${n} är ${tens} tiotal och ${ones} ental.`,
    misconceptions: { [ones]: 'positionsfel', [n]: 'positionsfel' },
  })
})

// ---------- Stora tal (åk 4) ----------

/** "+1000" ändrar bara tusentalssiffran — UTOM när den är 9: då blir det
    en växling till nästa plats (26 969 + 100 = 27 069). Förklaringen
    påstod tidigare alltid att bara en siffra ändras. */
function tenPowerStep(a: number, step: 100 | 1000 | 10_000): string {
  const place = step === 100 ? 'hundratals' : step === 1000 ? 'tusentals' : 'tiotusentals'
  const next = step === 100 ? 'tusentals' : step === 1000 ? 'tiotusentals' : 'hundratusentals'
  const digit = Math.floor(a / step) % 10
  const sum = (a + step).toLocaleString('sv-SE')
  return digit < 9
    ? `Bara siffran på ${place}platsen ändras: ${digit} blir ${digit + 1}. Svaret är ${sum}.`
    : `Siffran på ${place}platsen är 9 och blir 10 — växla: den blir 0 och ${next}siffran ökar med 1. Svaret är ${sum}.`
}

const storaTal = g('stora-tal', (level, seed, rng) => {
  const id = 'gen.stora-tal'
  const magnitude = level <= 3 ? 10_000 : level <= 6 ? 100_000 : 1_000_000
  const kind = rng.pick(['jamfor', 'plus-tiopotens', 'siffran'] as const)
  if (kind === 'jamfor') {
    const a = rng.int(1000, magnitude - 1)
    // Lura positionsfelet: samma siffror, olika ordning.
    const digits = String(a).split('')
    const shuffled = Number(rng.shuffle(digits).join('')) || a + 1
    const b = shuffled === a ? a + 1 : shuffled
    // Ett tredje tal med en siffra färre men stora siffror ("ser stort ut"),
    // så att det inte blir ett tvåval där varannan gissning träffar.
    const c = Math.max(100, Math.floor(Math.max(a, b) / 10) + rng.int(0, 9))
    const hi = Math.max(a, b)
    return choiceTask({
      generatorId: id, level, seed, rng,
      prompt: `Vilket tal är störst?`,
      correct: hi.toLocaleString('sv-SE'),
      distractors: [
        [Math.min(a, b).toLocaleString('sv-SE'), 'jamfor-storlek'],
        [c.toLocaleString('sv-SE'), 'jamfor-storlek'],
      ],
      explanation: `${hi.toLocaleString('sv-SE')} är störst. ${String(a).length === String(b).length ? 'Två av talen har lika många siffror: jämför dem från vänster. Första platsen där de skiljer sig avgör.' : 'Det har flest siffror.'}`,
    })
  }
  if (kind === 'plus-tiopotens') {
    const step = rng.pick([100, 1000, 10_000] as const)
    const a = rng.int(1000, magnitude - step)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Vad är ${a.toLocaleString('sv-SE')} + ${step.toLocaleString('sv-SE')}?`,
      spokenPrompt: `Vad är ${a} plus ${step}?`,
      value: a + step,
      explanation: tenPowerStep(a, step),
      misconceptions: { [a + step / 10]: 'positionsfel', [a + step * 10]: 'positionsfel' },
    })
  }
  const a = rng.int(magnitude / 10, magnitude - 1)
  const places = ['ental', 'tiotal', 'hundratal', 'tusental', 'tiotusental', 'hundratusental'] as const
  const pi = rng.int(0, Math.min(String(a).length - 1, 5))
  const digit = Math.floor(a / 10 ** pi) % 10
  return numericTask({
    generatorId: id, level, seed,
    prompt: `Vilken siffra står på ${places[pi]}splatsen i ${a.toLocaleString('sv-SE')}?`,
    value: digit,
    solution: { kind: 'platser', value: a, place: pi },
    // Grannplatsens siffra: barnet räknade platserna från fel håll eller en för långt.
    misconceptions: Object.fromEntries([...String(a)].map(Number).filter((d) => d !== digit).map((d) => [d, 'positionsfel' as const])),
    explanation: `Räkna platserna från höger: ental, tiotal, hundratal … ${places[pi]}splatsen har siffran ${digit}.`,
  })
})

// ---------- Negativa tal (åk 5) ----------

const negativaTal = g('negativa-tal', (level, seed, rng) => {
  const id = 'gen.negativa-tal'
  const span = lerpInt(level, 5, 20)
  if (level >= 6 && rng.chance(0.5)) {
    const from = rng.int(-span, 0)
    const to = rng.int(1, span)
    return numericTask({
      generatorId: id, level, seed,
      prompt: `Hur många grader skiljer det mellan ${from} °C och ${to} °C?`,
      value: to - from,
      visual: { kind: 'tallinje', min: -span, max: span, marks: [from, to] },
      // Hoppet går via nollan — precis som förklaringen räknar.
      solution: { kind: 'tallinje', min: -span, max: span, hops: from === 0 ? [from, to] : [from, 0, to] },
      explanation: from === 0
        ? `Från 0 upp till ${to} är det ${to} steg — alltså ${to} ${to === 1 ? 'grad' : 'grader'}.`
        : `Från ${from} till 0 är det ${-from} steg, sedan ${to} till: ${-from} + ${to} = ${to - from}.`,
      misconceptions: { [Math.abs(to + from)]: 'fel-raknesatt' },
    })
  }
  const a = rng.int(0, span)
  const b = rng.int(a + 1, a + span)
  return numericTask({
    generatorId: id, level, seed,
    prompt: `Vad är ${a} − ${b}?`,
    spokenPrompt: `Vad är ${a} minus ${b}?`,
    value: a - b,
    // Linjen måste nå ända till svaret: 0 − 12 på en linje till −10 gick inte
    // att räkna fram (granskning dec 2026).
    visual: { kind: 'tallinje', min: Math.min(-span, a - b), max: span, highlight: a },
    // Först ner till nollan, sedan vidare under den: där blir talen negativa.
    solution: { kind: 'tallinje', min: Math.min(-span, a - b), max: span, hops: a === 0 ? [a, a - b] : [a, 0, a - b] },
    explanation: `Gå ${b} steg åt vänster från ${a} — du hamnar under nollan, på ${a - b}.`,
    misconceptions: { [b - a]: 'fel-raknesatt' },
  })
})

// ---------- Är det rimligt? (åk 2) ----------

const rimlighet = g('rimlighet', (level, seed, rng) => {
  const id = 'gen.rimlighet'
  // Årskursnivån håller sig i åk 2:s talområde (summan högst 100) — förr
  // växte talen till 900 redan på mellannivå och kunskapskollen bestod av
  // tresiffriga tal som kommer först i åk 3. Stjärnnivån går vidare.
  const max = level <= 7 ? lerpInt(level, 40, 130) : lerpInt(level, 100, 900)
  // Jämna tiotal har inget att avrunda ("290 ≈ 290").
  const odd = (n: number): number => (n % 10 === 0 ? n + rng.pick([1, 2, 3, 4]) : n)
  const a = odd(rng.int(Math.round(max / 4), Math.round(max / 2)))
  const b = odd(rng.int(Math.round(max / 4), Math.round(max / 2)))
  const round = (n: number): number => Math.round(n / 10) * 10
  // Rätt svar = SAMMA metod som förklaringen lär ut (avrunda varje term, addera
  // sen). round(a+b) kunde skilja sig (15+15: metoden ger 40, round(30)=30) —
  // då motsade uppgiften sin egen förklaring och barnets korrekta överslag
  // fanns inte bland alternativen.
  const correct = round(a) + round(b)
  const distractors = uniqueDistractors(correct, [
    [round((a + b) / 2), null],
    [round((a + b) * 2), null],
    [correct + 100, 'storleksordning'],
    [Math.max(10, Math.round(correct / 10)), 'storleksordning'],
  ])
  return choiceTask({
    generatorId: id, level, seed, rng,
    prompt: `Ungefär hur mycket är ${a} + ${b}?`,
    spokenPrompt: `Ungefär hur mycket är ${a} plus ${b}?`,
    correct: String(correct),
    distractors,
    explanation: `Avrunda först: ${a} ≈ ${round(a)} och ${b} ≈ ${round(b)}. Då blir det ungefär ${correct}. Så vet du om ditt riktiga svar är rimligt!`,
  })
})

// ---------- Kontrollera svaret (åk 3) ----------

const kontrollMotsatt = g('kontroll-motsatt', (level, seed, rng) => {
  const id = 'gen.kontroll-motsatt'
  const max = lerpInt(level, 50, 500)
  const a = rng.int(20, max)
  const b = rng.int(5, a - 5)
  const shown = a - b
  if (level >= 6 && rng.chance(0.5)) {
    // Stämmer påståendet? Fel med klassisk växlingsmiss ibland.
    const wrong = rng.chance(0.5)
    // Håll det påstådda svaret ≥ 0 — "har räknat a − b = −5" förvirrar i åk 3.
    const offsets = ([10, -10, 1, -1] as const).filter((o) => shown + o >= 0)
    const claimed = wrong ? shown + rng.pick(offsets) : shown
    return choiceTask({
      generatorId: id, level, seed, rng,
      prompt: `${pickName(rng)} har räknat ${a} − ${b} = ${claimed}. Kontrollera med addition: stämmer det?`,
      spokenPrompt: `Någon har räknat att ${a} minus ${b} är ${claimed}. Kontrollera med addition: stämmer det?`,
      correct: wrong ? 'Nej' : 'Ja',
      distractors: [[wrong ? 'Ja' : 'Nej', null]],
      explanation: `Kontrollen: ${claimed} + ${b} = ${claimed + b}. ${claimed + b === a ? `Det blir ${a} — svaret stämmer.` : `Det blir ${claimed + b}, inte ${a} — svaret var fel. Rätt svar är ${shown}.`}`,
    })
  }
  return choiceTask({
    generatorId: id, level, seed, rng,
    prompt: `Du har räknat ${a} − ${b} = ${shown}. Vilken kontroll visar om det stämmer?`,
    spokenPrompt: `Du har räknat att ${a} minus ${b} är ${shown}. Vilken kontroll visar om det stämmer?`,
    correct: `${shown} + ${b}`,
    distractors: [
      [`${shown} − ${b}`, 'fel-raknesatt'],
      [`${a} + ${b}`, 'fel-raknesatt'],
      [`${a} + ${shown}`, 'fel-raknesatt'],
    ],
    explanation: `Motsatt räknesätt: om ${a} − ${b} = ${shown} ska ${shown} + ${b} bli ${a} igen.`,
  })
})

// ---------- Överslagsräkning (åk 4) ----------

const overslagsrakning = g('overslagsrakning', (level, seed, rng) => {
  const id = 'gen.overslagsrakning'
  // Nivån ändrar talen: först tiotal, sedan hundratal, på stjärnnivån
  // tusental. Förr var uppgifterna desamma på alla nivåer.
  const unit = level <= 3 ? 10 : level <= 7 ? 100 : 1000
  const off = level <= 3 ? [-2, -1, 1, 2] : level <= 7 ? [-8, -5, -3, 2, 4, 7] : [-40, -25, -10, 15, 30, 45]
  const nearHundred = (): number => rng.int(level <= 3 ? 2 : 1, 9) * unit + rng.pick(off)
  const a = nearHundred()
  let b = nearHundred()
  const isAdd = rng.chance(0.6)
  const roundedA = Math.round(a / unit) * unit
  let roundedB = Math.round(b / unit) * unit
  // Subtraktion med samma hundratal gav överslaget 0 och bara en distraktor —
  // tvinga fram olika hundratal (b hålls kvar nära ett hundratal).
  if (!isAdd && roundedA === roundedB) {
    b = roundedB >= 5 * unit ? b - unit : b + unit
    roundedB = Math.round(b / unit) * unit
  }
  const correct = isAdd ? roundedA + roundedB : Math.abs(roundedA - roundedB)
  const distractors = uniqueDistractors(correct, [
    [correct + unit, 'en-fel'],
    [correct - unit, 'en-fel'],
    [correct * 10, 'positionsfel'],
    [Math.round(correct / 10), 'positionsfel'],
  ])
  return choiceTask({
    generatorId: id, level, seed, rng,
    prompt: `Överslag: ungefär vad är ${Math.max(a, b)} ${isAdd ? '+' : '−'} ${Math.min(a, b)}?`,
    spokenPrompt: `Överslag: ungefär vad är ${Math.max(a, b)} ${isAdd ? 'plus' : 'minus'} ${Math.min(a, b)}?`,
    correct: String(correct),
    distractors,
    explanation: `Avrunda till närmaste ${unit === 10 ? 'tiotal' : unit === 100 ? 'hundratal' : 'tusental'}: ${Math.max(roundedA, roundedB)} ${isAdd ? '+' : '−'} ${Math.min(roundedA, roundedB)} = ${correct}.`,
  })
})

export const TALENS_DAL_GENERATORS: TaskGenerator[] = [
  talrad0100,
  antal010, talrad020, delaUppTal, talkamrater10,
  addition010, subtraktion010, addSub010,
  addition020, subtraktion020, addSub020,
  tiotalsovergang, positionssystem100,
  addSub0100, vaxling0100, addSub01000, storaTal, negativaTal,
  rimlighet, kontrollMotsatt, overslagsrakning,
]

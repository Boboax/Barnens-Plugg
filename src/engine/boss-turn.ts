import type { Task } from '../domain/types'

/* ============================================================
   "Bossens tur" (dec 2026): mitt i passet kliver världens boss fram på
   stigen och har räknat fel på barnets egen nästa uppgift. Barnet är den
   som kan, och rättar.

   Tre granskare kom oberoende av varandra fram till samma sak: skämten om
   bossens räknefel var passets roligaste stund, men kom först när allt var
   klart och barnet bara kunde titta på. Uppgiften är en helt vanlig uppgift
   från generatorn, med samma facit, ledtrådar och bokföring — bara någon
   annans svar står där först. Felet är en av uppgiftens egna vanliga
   missuppfattningar, aldrig ett slumptal, och barnet får veta att det är
   fel: att gissa "stämmer/stämmer inte" vore femtio procent tur.
   ============================================================ */

/** Fel som säger något om matten går före "räknade en fel". */
const weight = (tag: string): number => (tag === 'en-fel' ? 1 : 0)

/** Bossens felaktiga svar på uppgiften, eller undefined om den inte passar. */
export function bossAnswer(task: Task): string | undefined {
  // Plattan läggs med händerna och uppställningen är sin egen lilla scen.
  if (task.plate || task.columnar) return undefined
  // Diagram och grafer är höga: med bossen ovanför hamnade svaret under
  // skärmkanten på stående iPad (mätt dec 2026).
  if (['stapel', 'linje', 'koordinat'].includes(task.visual.kind)) return undefined
  if (task.answer.kind === 'choice') {
    // Med två svar säger bossens fel vilket som är rätt.
    if (task.answer.choices.length < 3) return undefined
    return task.answer.choices.filter((c) => !c.correct && c.misconception)
      .sort((a, b) => weight(a.misconception!) - weight(b.misconception!))[0]?.text
  }
  const { value, unit } = task.answer
  const wrong = Object.entries(task.misconceptionMap ?? {})
    .map(([v, tag]) => ({ v: Number(v), tag }))
    .filter(({ v }) => Number.isFinite(v) && v !== value && (v >= 0 || value < 0)
      && (!Number.isInteger(value) || Number.isInteger(v)))
    // "Det blir 0" är ett tomt skämt: hellre ett svar man kan ha räknat till.
    .sort((a, b) => Number(a.v === 0) - Number(b.v === 0) || weight(a.tag) - weight(b.tag))[0]
  if (!wrong) return undefined
  return `${wrong.v.toLocaleString('sv-SE')}${unit ? ` ${unit}` : ''}`
}

/** Platserna i passet där bossen dyker upp: mitt på vägen, och en sista gång
    vid målet i de längre passen. Passar uppgiften inte tar han nästa. */
export const bossTurnPlaces = (length: number): number[] =>
  length < 4 ? [] : length < 9 ? [Math.floor(length / 2)] : [Math.floor(length / 2) - 1, length - 1]

/** Bossens repliker: hur han skryter, och vad han säger när barnet rättat.
    Han är vresig men aldrig elak, och felet är alltid hans. */
const LINES: Readonly<Record<string, { intro: string[]; right: string[] }>> = {
  vaxlartrollet: {
    intro: ['Jag har redan räknat! Svaret är', 'Lätt som en stock! Svaret är', 'Jag räknade på tårna. Svaret är'],
    right: ['Jaså, SÅ räknar man! Berätta inte det här för bron.', 'Hmpf. Du har fler fingrar än jag trodde.', 'Då måste jag bygga om halva bron …'],
  },
  tabelldraken: {
    intro: ['Det kan jag i sömnen! Svaret är', 'En drake har alltid rätt. Svaret är', 'Pff! Svaret är'],
    right: ['Jag sov faktiskt när jag sa det.', 'Nu gick elden ut. Det gör den när jag har fel.', 'Säg inget till de andra drakarna.'],
  },
  brakbjorren: {
    intro: ['Jag räknade i kakbitar. Svaret är', 'Med munnen full: svaret är', 'Magen säger att svaret är'],
    right: ['Oj. Jag åt visst upp en del av uträkningen.', 'Då har jag delat min kaka fel i hela mitt liv!', 'Du får en smula. En stor smula.'],
  },
  monsterormen: {
    intro: ['Sssjälvklart! Svaret är', 'Jag sssåg det direkt. Svaret är', 'Ssslut på gåtan! Svaret är'],
    right: ['Sssuck. Jag tittade åt fel håll.', 'Nu fick jag knut på mig sssjälv.', 'Du ssser bra, du.'],
  },
  stenjatten: {
    intro: ['Jag … har … tänkt. Svaret är', 'Jag mätte med foten. Svaret är', 'Efter tusen års funderande: svaret är'],
    right: ['Jaha. Då tänker jag … i tusen år till.', 'Det var nog foten som mätte fel.', 'Du är snabbare än en sten. Mycket snabbare.'],
  },
  plottrig: {
    intro: ['Jag skrev med alla åtta armar! Svaret är', 'Jag har ritat det i bläck. Svaret är', 'Plask! Svaret är'],
    right: ['Hoppsan, en arm skrev något eget.', 'Bläcket rann. Jag skyller på bläcket.', 'Får jag suddgummit? Eller åtta?'],
  },
  procentspoket: {
    intro: ['Buuu! Svaret är', 'Jag är hundra procent säker. Svaret är', 'Ekot viskade att svaret är'],
    right: ['Då var jag nog inte hundra procent säker.', 'Jag blev så förvånad att jag syns!', 'Ekot lurade mig. Ekot lurade mig.'],
  },
}

export const bossTurnIntros = (bossId: string): readonly string[] => LINES[bossId]?.intro ?? []

export const bossTurnLines = (bossId: string, turn: number): { intro: string; right: string } => {
  const l = LINES[bossId] ?? LINES.vaxlartrollet
  return { intro: l.intro[turn % l.intro.length], right: l.right[turn % l.right.length] }
}

export const BOSS_TURN = {
  ask: 'Det stämmer inte. Vad ska det vara?',
  shown: 'Den var klurig för oss båda.',
}

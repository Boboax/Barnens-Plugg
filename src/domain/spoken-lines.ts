import { HERO_KINDS, HEROES } from './heroes'
import { beaten } from './worlds'

/* ============================================================
   Det Pi säger till den som inte läser (förskoleklass, åk 1).

   Raderna är inlästa (domain/lesson-voice.ts). Ändras en rad saknas dess
   ljud tills scripts/las-in-filmer.mjs har körts: testet säger till.
   Skriv aldrig barnets namn i en rad.
   ============================================================ */

export const HERO_CHOICE = `Hej! Vem vill du vara? Välj en hjälte: ${HERO_KINDS.map((k) => HEROES[k].label).join(', ')}. Tryck sedan på knappen längst ner.`

export const DIAGNOSIS = {
  intro: 'Hej! Jag är Pi. Alla ljus i riket har slocknat. Varje kluring du provar tänder en bit till, vad du än svarar! '
    + 'Är något helt nytt för dig, tryck på knappen längst upp till höger. Det är precis som det ska.',
  resume: 'Välkommen tillbaka! Ljusen du tände lyser än, och vi fortsätter där du var. Varje kluring tänder en bit till, vad du än svarar!',
  done: 'Du tände hela riket! Nu känner jag dig, och jag vet var vi ska börja. Tryck på knappen, så går vi till kartan.',
} as const

export const MAP_INTRO = 'Så funkar äventyret! Tryck på den stora knappen, så börjar nästa äventyr. Klara Pis koll så öppnas nästa plats på vägen!'
export const MAP_BUTTON = 'Ser du den stora knappen på kartan? Den startar äventyret!'
export const NEW_ADVENTURE = 'Nytt äventyr! Tryck på den stora pilen, så visar jag en liten film.'

/** Kartans korta rader för förskoleklassen. */
export const GUIDE = {
  guardian: 'Möt väktaren! ⚔ Tryck här!',
  blixt: 'Dags för blixten! ⚡ Tryck här!',
  check: 'Visa Pi vad du kan! ⭐ Tryck här!',
  start: 'Tryck här så börjar vi! ▶',
  arrived: (world: string): string => `Framme i ${world}! 🧭 Tryck här!`,
  next: (moment: string): string => `Nästa: ${moment}! 🚩 Tryck här!`,
} as const

/** Slutkortet efter ett pass. Barnet hör rubriken, resultatet och vad som kommer. */
export const END_TITLES = { flawless: 'Felfritt! ⭐', strong: 'Superjobbat!', good: 'Bra jobbat!', brave: 'Bra kämpat!' } as const
export const END = {
  score: (correct: number, total: number): string => `${correct} av ${total} rätt`,
  show: 'Visa Pi vad du kan!',
  done: 'Klart! ✓ Bra jobbat!',
  tomorrow: 'I morgon vill Pi se vad du kan! 🌙',
  more: 'Träna lite till! 💪',
  great: 'Grymt! 🌟',
  brave: 'Bra kämpat! 💪',
  guardian: (name: string): string => `Nu väntar ${name}! ⚔`,
  time: 'Nu är tiden slut — sov gott! 🌙',
  friend: 'Hör du? Det prasslar bakom en sten. Tryck på den stora knappen!',
} as const

export type StopKind = 'stilla' | 'gissar' | 'kampar' | 'for-svart'
export const STOP_TEXT: Record<StopKind, { title: string; text: string; fk: string }> = {
  stilla: {
    title: 'Hur går det? 🦉',
    text: 'Ta den tid du behöver — det är bra att tänka efter. Vill du ha lite hjälp?',
    fk: 'Hur går det? Vill du ha lite hjälp?',
  },
  gissar: {
    title: 'Stopp en liten stund! 🦉',
    text: 'Du svarar jättesnabbt. Läs uppgiften — eller tryck på högtalaren och lyssna — och tänk efter innan du svarar. Det är helt okej att det tar tid!',
    fk: 'Lyssna på uppgiften och tänk efter. Det får ta tid!',
  },
  kampar: {
    title: 'Det här verkar klurigt just nu',
    text: 'Det är helt okej — det betyder att du lär dig något nytt. Vad vill du göra?',
    fk: 'Det är okej. Vad vill du göra?',
  },
  'for-svart': {
    title: 'Bra att du säger till! 💛',
    text: 'Vi gör det lättare. Vad vill du göra?',
    fk: 'Vad vill du göra?',
  },
}
/** Rubriken + texten, men samma fråga aldrig två gånger. */
export const stopSpeech = (kind: StopKind, fk: boolean): string => {
  const { title, text, fk: short } = STOP_TEXT[kind]
  const head = title.replace(/[🦉💛]/gu, '').trim()
  const body = fk ? short : text
  return body.startsWith(head) ? body : `${head}. ${body}`
}

/** Övningspassets ledtrådar när ingen särskild finns för felet. */
export const PLAIN_HINTS = {
  count: 'Ta hjälp av bilden och räkna en gång till, lugnt och fint.',
  look: 'Titta noga på bilden en gång till — den hjälper dig.',
  read: 'Läs alla svaren en gång till innan du väljer.',
  again: 'Räkna en gång till, lugnt och fint. Du klarar det!',
  almost: 'Nästan!',
} as const

/** Samma ruta från årskurs 1: fylligare text. */
export const GUIDE_FULL = {
  guardian: (year: string, name: string): string => `Alla moment i ${year} är klara! ${name} vaktar porten till nästa årskurs. Tryck så tar jag dig till väktarstriden!`,
  blixt: (title: string): string => `Dags för blixtpasset ${title}! Visa ditt flyt så öppnas vägen vidare. Tryck så kör vi!`,
  check: (moment: string): string => `Du är redo! Visa vad du kan i ${moment} — klarar du kollen blir momentet klart. Tryck så kör vi!`,
  arrived: (world: string, moment: string): string => `Vi är framme i ${world}! 🧭 Här väntar: ${moment}. Tryck på knappen så börjar vi!`,
  next: (moment: string, world: string, started: boolean): string => `${started ? 'Vi fortsätter med' : 'Nästa'}: ${moment} i ${world}. Tryck på knappen så tar jag dig dit!`,
  start: 'Tryck på knappen så börjar vi träna tillsammans!',
} as const

/** Vem som talar. Läses som en egen bit före repliken (recordedParts). */
export const says = (name: string): string => `${name} säger:`

/** Slutkorten efter en strid eller en koll. */
export const BATTLE = {
  lost: (correct: number, total: number, needed: number): string => `${correct} av ${total} rätt — du behövde ${needed}.`,
  bows: (name: string): string => `${name} bugar!`,
  beaten: (name: string): string => `${name} är ${beaten(name)}!`,
  stands: (name: string): string => `${name} står emot … än!`,
  checkAgain: 'Försök igen direkt, eller träna lite till först — du väljer!',
  guardianAgain: 'Du får försöka hur många gånger du vill. Väktaren väntar tålmodigt!',
  bossAgain: 'Du får försöka hur många gånger du vill!',
  almost: 'Nästan!',
  diamond: 'Diamantnivån klarad!',
  diamondWon: (moment: string): string => `Du klarade de allra svåraste uppgifterna i ${moment}. Diamanten är din!`,
  diamondNear: 'Nästan vid diamanten!',
  diamondAgain: 'Diamanten väntar — prova igen när du vill!',
} as const

/** Blixtpassets rutor. Talen kommer från engine/blixt: den här filen känner
    inte motorn. Rutorna läses upp för den som inte läser själv. */
export const BLIXT = {
  introTimed: 'En minut — så många rätt du hinner! Fel kostar ingenting, de räknas bara inte.',
  introUntimed: (count: number, pass: number): string => `Gör så snabbt du kan! ${count} frågor — klara ${pass} rätt så öppnas vägen vidare. Ingen klocka, fel gör inget.`,
  minute: (correct: number): string => `${correct} rätt på en minut!`,
  record: (correct: number): string => `${correct} rätt på en minut — NYTT REKORD!`,
  opened: 'Grymt — du klarade flyt-provet! Vägen vidare är öppen. ✓',
  again: 'Klarat igen — snyggt flyt! Vill du slå ditt rekord?',
  left: (left: number, target: number): string => `${left} kvar till målet (${target}). Träna lite till och försök igen — du är på väg!`,
  near: (pass: number): string => `Klara ${pass} rätt så öppnas vägen. Försök igen när du vill — det gör inget att det tar tid.`,
} as const

/** Rubriken efter en blixt utan klocka (förskoleklass). Under hälften rätt
    sägs ingen siffra, som på passets slutkort. */
export const blixtScore = (correct: number, attempted: number): string =>
  attempted > 0 && correct * 2 >= attempted ? `${END.score(correct, attempted)}!` : END_TITLES.brave

/** Tidsslutskärmen. Barnets namn står bara på skärmen, aldrig i det upplästa. */
export const TIME_UP = {
  title: 'Bra jobbat idag!',
  text: 'Dagens mattetid är slut — hjärnan lär sig som bäst när den får vila emellan. Vi ses i morgon, då väntar äventyret igen!',
  more: 'Bara om du har lust. Det ger inga extra mynt.',
  /** Det upplästa säger också vad knapparna gör: den som inte läser ser bara två knappar. */
  bye: 'Tryck på den översta knappen och säg hejdå.',
  ask: 'Vill du räkna lite till? Då trycker du på knappen under.',
} as const

/** Resultatraden efter en förlorad strid eller koll, med blanksteg efter.
    Under hälften rätt sägs ingen siffra ("0 av 14 rätt" till en sexåring),
    precis som på passets slutkort: då står bara uppmuntran och vägen vidare. */
export const lostLine = (correct: number, total: number, needed: number): string =>
  correct * 2 >= total ? `${BATTLE.lost(correct, total, needed)} ` : ''

/** Kartans rad när en hel värld är klar men bossen kvar. */
export const bossWakes = (world: string, boss: string): string => `Alla moment i ${world} är klara — ${boss} vaknar! Dags att möta bossen.`

/** Kvällslägret. */
export const PET_NAME_IDEAS = ['Knopp', 'Gnista', 'Tuss', 'Stjärna', 'Pigg', 'Lyckan', 'Mulle', 'Smulan'] as const
export const CAMP = {
  rustle: (world: string): string => `På vägen tillbaka från ${world} hör du något bakom en sten …`,
  look: 'Titta bakom stenen!',
  met: (species: string, world: string): string => `En ${species.toLowerCase()} från ${world}!`,
  nameIt: 'Vill du ge din nya vän ett namn?',
  pickName: 'Tryck på ett namn, och sedan på den stora knappen.',
  goods: (name: string, description: string): string => `${name}. ${description}`,
  costs: (price: number): string => `Den kostar ${price} mynt.`,
  have: (coins: number): string => `Du har ${coins} mynt.`,
  owned: 'Den finns i din garderob.',
  grown: (pet: string, stage: string): string => `${pet} har växt! Nu är ${pet} ${stage.toLowerCase()}.`,
  learned: 'Det hände för att du lärde dig nya saker!',
  grows: 'Varje sak du lär dig får din vän att växa.',
} as const

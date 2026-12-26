/* ============================================================
   Metodledtrådar per moment (dec 2026).

   När ett fel svar inte matchar någon känd missuppfattning fick barnet förr
   samma allmänna rad för nästan allt ("ta hjälp av bilden och räkna en gång
   till") — även när felet inte var en räknemiss, t.ex. 9 tiotal i stället
   för 8. Här finns EN ledtråd per moment som pekar på momentets egen metod.

   Reglerna är ledtrappans (princip 4): leder mot hur man tänker, säger
   aldrig svaret, kort nog att läsas upp, aldrig skuld. Missuppfattnings-
   taggen går alltid före (engine/misconceptions.ts) — den vet VARFÖR det
   blev fel; den här vet bara VAD momentet handlar om.
   ============================================================ */

import type { MisconceptionTag, TaskVisual } from '../domain/types'

const PLACE_NAMES = ['ental', 'tiotal', 'hundratal', 'tusental', 'tiotusental', 'hundratusental']

const HINTS: Record<string, string> = {
  // Urtalens dal
  'antal-0-10': 'Peka på en sak i taget och räkna högt. Det sista talet du säger är svaret.',
  'talrad-0-20': 'Titta på talraden. Vilket tal kommer precis före, och vilket precis efter?',
  'dela-upp-tal': 'Hur många är det i den ena delen? Räkna vidare därifrån tills du når hela talet.',
  'talrad-0-100': 'Räkna högt i ordning. Efter 9 börjar ett nytt tiotal.',
  'talkamrater-10': 'Tänk på dina tio fingrar. Hur många fattas upp till tio?',
  'addition-0-10': 'Börja på det största talet och räkna uppåt, ett steg i taget.',
  'subtraktion-0-10': 'Börja på det första talet och ta bort en i taget. Hur många är kvar?',
  'add-sub-0-10': 'Titta på tecknet först: plus betyder fler, minus betyder färre.',
  'addition-0-20': 'Fyll först upp till tio. Hur mycket är kvar att lägga till?',
  'subtraktion-0-20': 'Gå först ner till tio. Hur mycket är kvar att ta bort?',
  'add-sub-0-20': 'Titta på tecknet först. Gå sedan via tio: först till tian, sedan resten.',
  'tiotalsovergang-20': 'Dela upp det andra talet: först så mycket att du når tio, sedan resten.',
  'positionssystem-100': 'Titta på en siffra i taget. Den vänstra visar tiotalen, den högra entalen.',
  'add-sub-0-100': 'Räkna tiotalen för sig och entalen för sig. Sätt sedan ihop dem.',
  'vaxling-0-100': 'Räcker entalen? Om inte: växla ett tiotal till tio ental först.',
  'add-sub-0-1000': 'Ta en talsort i taget: hundratal, tiotal och ental var för sig.',
  'stora-tal': 'Läs talet från vänster, tre siffror i taget. Vilken plats står siffran på?',
  'negativa-tal': 'Tänk på en termometer. Åt vilket håll går du, och förbi nollan?',
  // Multiplikationsskogen
  'mult-intro': 'Hur många grupper är det, och hur många i varje? Räkna en grupp i taget.',
  'div-intro': 'Dela ut en i taget till varje, tills allt är slut. Hur många fick var och en?',
  'tabeller-alla': 'Kan du en gångeruppgift i närheten? Lägg till eller ta bort en grupp därifrån.',
  'mult-div-samband': 'Gånger och delat hör ihop. Vilket tal gånger det ena ger det andra?',
  'skriftlig-mult': 'Dela upp det stora talet i tiotal och ental. Gångra varje del för sig.',
  'kort-division': 'Börja med den största talsorten. Hur många gånger går talet i den?',
  'mult-div-stora': 'Gör talen enklare först: räkna utan nollorna och sätt tillbaka dem efteråt.',
  // Bråkberget
  'brak-intro': 'Hur många lika stora delar är helheten delad i? Hur många av dem är färgade?',
  'brak-jamfora': 'Titta på bilderna: vilken del är störst? Fler delar betyder att varje del blir mindre.',
  'decimal-intro': 'Första siffran efter kommat är tiondelar, nästa är hundradelar.',
  'decimal-rakna': 'Ställ kommatecknen under varandra i tanken. Räkna sedan talsort för talsort.',
  'brak-rakna': 'Har bråken samma nämnare? Då räknar du bara med täljarna.',
  'procent-intro': 'Procent betyder hundradelar. Hur mycket är hälften, och hur mycket är en tiondel?',
  'brak-decimal-procent': 'Gå via hundradelar: hur många hundradelar är talet?',
  // Mönsterskogen
  'monster-enkla': 'Säg mönstret högt från början. Var börjar det om?',
  'talfoljder-1': 'Hur långt är hoppet mellan två tal bredvid varandra? Gör samma hopp igen.',
  'likhetstecken': 'Likhetstecknet är en vågskål: det ska vara lika mycket på båda sidor.',
  'oppna-utsagor-100': 'Vad måste stå i rutan för att båda sidor ska bli lika mycket? Pröva ett tal.',
  'monster-regler': 'Vad händer från ett tal till nästa? Gäller samma regel hela vägen?',
  'enkla-ekvationer': 'Vad gjordes med x? Gör det motsatta för att hitta x.',
  'ekvationer-tva-steg': 'Ta ett steg i taget: börja med det som står längst från x.',
  // Formernas berg
  'former-2d': 'Räkna hörnen och sidorna. Är sidorna raka eller runda?',
  'former-3d': 'Titta på sidoytorna. Är de platta eller buktiga, och vilken form har de?',
  'klockan-hel-halv': 'Titta på den korta visaren först: den visar timmen. Den långa visar hel eller halv.',
  'klockan-kvart': 'Pekar den långa visaren på 3 eller 9? Då är det kvart över eller kvart i.',
  'matning-langd': 'En meter är hundra centimeter. Vilken enhet frågar uppgiften efter?',
  'klockan-minuter': 'Varje siffra på klockan är fem minuter. Räkna femhopp från tolvan.',
  'symmetri': 'Tänk att du viker bilden längs linjen. Hamnar halvorna precis på varandra?',
  'omkrets': 'Omkretsen är vägen runt om. Lägg ihop alla sidor — glömde du någon?',
  'area': 'Arean är ytan inuti. Hur många rutor ryms på en rad, och hur många rader?',
  'vinklar': 'Jämför med en rät vinkel, som hörnet på ett papper. Är vinkeln mindre eller större?',
  'skala': 'Vad betyder skalan? Hur mycket är en centimeter på bilden i verkligheten?',
  // Datadalen m.fl.
  'sortera-tabeller': 'Räkna en sort i taget. Titta på hur högt varje stapel når.',
  'stapeldiagram': 'Följ stapelns topp åt sidan till talen. Vad står det där?',
  'diagram-lasa': 'Hitta rätt plats längst ner först. Gå sedan rakt upp till linjen och läs av.',
  'medelvarde': 'Lägg ihop alla tal först. Dela sedan med hur många tal det är.',
  'sannolikhet-intro': 'Hur många möjligheter finns det sammanlagt? Hur många av dem är de du letar efter?',
  'dubbelt-halften': 'Dubbelt är talet två gånger. Hälften är när du delar lika i två.',
  'proportionalitet': 'Vad kostar eller väger EN först? Gångra sedan med antalet.',
  'koordinatsystem': 'Gå först åt sidan, sedan uppåt. Första talet är sidled, andra är höjdled.',
  'grafer': 'Hitta talet längst ner, gå rakt upp till linjen och läs av åt sidan.',
  'rimlighet': 'Runda talen till närmaste tiotal och räkna ungefär. Vilket svar ligger nära?',
  'kontroll-motsatt': 'Räkna baklänges med det motsatta räknesättet. Kommer du tillbaka till starten?',
  'overslagsrakning': 'Runda varje tal till något enkelt först. Räkna sedan med de runda talen.',
  'problemlosning-flerstegs': 'Vad frågar uppgiften efter? Räkna ut en sak i taget — vad behöver du veta först?',
}

/** Moment med flera frågetyper: ledtråden måste handla om den fråga som
    ställdes. "Läs tre siffror i taget" hjälper inte den som räknade fel på
    2 673 + 1 000 (granskning dec 2026). */
const BY_QUESTION: Record<string, readonly [RegExp, string][]> = {
  'dubbelt-halften': [
    [/älften/, 'Dela tiotalen i två lika högar, och sedan entalen. Hur mycket blir det i varje hög?'],
    [/ubbel|ubbla/, 'Ta talet en gång till: tiotalen för sig och entalen för sig. Lägg ihop dem.'],
  ],
  'antal-0-10': [
    [/^Lägg/, 'Räkna det som ligger på plattan. Behöver du lägga dit fler, eller ta bort någon?'],
    [/^En till/, 'Räkna dem först. Säg sedan nästa tal, ett steg till.'],
    [/^En försvinner/, 'Räkna dem först. Håll för en med fingret. Hur många ser du nu?'],
  ],
  'dela-upp-tal': [
    [/^Det ska ligga/, 'Räkna allt som ligger på plattan nu. Är det lika många som det ska vara?'],
  ],
  'positionssystem-100': [
    [/^Vilket tal är/, 'Ett tiotal är tio. Hur mycket är tiotalen värda tillsammans? Lägg till entalen sist.'],
    [/byggs med/, 'Ett tiotal har växlats till ental. Hur många ental blir det, med dem som redan fanns?'],
    [/värd/, 'Var står siffran? Till vänster räknas den i tior, till höger i ettor.'],
  ],
  'talrad-0-20': [
    [/störst/, 'Räkna uppåt i tanken. Vilket av talen säger du sist?'],
  ],
  'vaxling-0-100': [
    [/\+|till|fler/, 'Blev entalen tio eller fler? Då blir tio av dem ett nytt tiotal.'],
  ],
  'talfoljder-1': [
    [/fel/, 'Hur stort är hoppet mellan de första talen? Var blir hoppet ett annat?'],
    [/fattas/, 'Hur stort är hoppet mellan två tal bredvid varandra? Gör samma hopp in i luckan.'],
  ],
  'monster-enkla': [
    [/försvunnit/, 'Säg mönstret högt från början. Vad brukar komma där frågetecknet är?'],
  ],
  'brak-intro': [
    [/INTE/, 'Räkna alla delar först. Hur många av dem är omålade?'],
  ],
  'omkrets': [
    [/har omkretsen/, 'Omkretsen är alla sidor tillsammans. Hur många sidor ska dela på den?'],
    [/staket/, 'Gå hela vägen runt hagen först. Vad ska bort där grinden är?'],
  ],
  'area': [
    [/har arean/, 'Bredden gånger höjden blir arean. Vilket tal gånger bredden ger den?'],
    [/två delar/, 'Räkna ut en del i taget. Vad gör du sedan med de två svaren?'],
  ],
  'medelvarde': [
    [/^Medelvärdet/, 'Hur mycket blir alla talen tillsammans? Ta bort dem du redan känner.'],
  ],
  'stora-tal': [
    [/störst/, 'Räkna siffrorna först: flest siffror är störst. Är de lika många, jämför från vänster.'],
    [/\+/, 'Vilken plats ändras när du lägger till? Räkna platserna från höger: ental, tiotal, hundratal, tusental.'],
    [/Vilken siffra/, 'Räkna platserna från höger: ental, tiotal, hundratal, tusental, tiotusental.'],
  ],
}

/** Raderna som svarar på just det svar barnet gav (givenHint, tagHint). */
const GIVEN = {
  klockaHel: 'Halv är när den långa visaren pekar rakt ner på sexan. Var pekar den nu?',
  klockaTimme: 'Den långa pekar på tolvan, så det är en hel timme. Vilken siffra pekar den korta på?',
  klockaHalv: 'Den långa visaren pekar rakt ner på sexan. Vad säger man när det har gått en halv timme?',
  timmeMot: 'Den långa visaren har du läst rätt! Titta på den korta: vilken timme är den på väg MOT?',
  timmeNyss: 'Den långa visaren har du läst rätt! Titta på den korta: vilken timme har den nyss passerat?',
  omkastat: 'Du är nära! Säg ditt svar högt. Kan siffrorna ha bytt plats?',
  helaTalet: 'Du skrev hela talet. Frågan är bara: hur många hela tior ryms i det?',
  entalen: 'Det där är entalen, de lösa. Vilken siffra säger hur många tior det är?',
  siffran: 'Det är siffran. Men den står på tiotalens plats: hur mycket är så många tior?',
  stavarna: 'Räkna de långa stavarna. Varje stav är ett tiotal.',
  bytPlats: 'Rätt siffror, men de har bytt plats. Var ska tiotalen stå?',
  ihopSiffror: 'Du la ihop siffrorna. Varje tiotal är värt tio, hur mycket är de värda tillsammans?',
  barHalva: 'En bra början! Nu ska både tiotalen och entalen vara med i talet.',
  ytan: 'Du räknade ytan inuti. Gå runt kanten med fingret: vilka sidor passerar du?',
} as const

/**
 * Ledtråd som svarar på just DET fel barnet gjorde. "Positionsfel" är en
 * tagg för flera olika fel: på "hur många tiotal finns i 86" betyder 6 att
 * barnet läste entalen och 86 att det läste hela talet, och samma mening
 * hjälper inte båda (granskning dec 2026). Går före den allmänna taggen.
 */
export function givenHint(generatorId: string, prompt: string, given: number | string, visual?: TaskVisual, correct?: number | string): string | undefined {
  if (visual?.kind === 'klocka' && prompt === 'Vad är klockan?' && typeof given === 'string') {
    const half = given.startsWith('halv ')
    if (visual.minutes === 0) {
      return half
        ? GIVEN.klockaHel
        : GIVEN.klockaTimme
    }
    if (visual.minutes === 30 && !half) return GIVEN.klockaHalv
  }
  // Rätt sorts tid men fel timme: "kvart i nio" i stället för "kvart i åtta".
  // Den långa visaren är redan rätt läst — hjälpen ska gälla den korta.
  if (visual?.kind === 'klocka' && typeof given === 'string' && typeof correct === 'string') {
    const cut = (s: string): string => s.split(' ').slice(0, -1).join(' ')
    if (given !== correct && cut(given) === cut(correct)) {
      return visual.minutes >= 25
        ? GIVEN.timmeMot
        : GIVEN.timmeNyss
    }
  }
  // "Vilken siffra står på tiotalsplatsen i 5 354?": säg var barnets siffra står.
  const place = /^Vilken siffra står på (\S+)splatsen i (.+)\?$/.exec(prompt)
  if (place && typeof given === 'number') {
    const digits = [...place[2].replace(/\D/g, '')].reverse().map(Number)
    const at = digits.indexOf(given)
    if (at >= 0 && at === digits.lastIndexOf(given)) return `${given} står på ${PLACE_NAMES[at]}splatsen. Börja längst till höger och säg platserna: ental, tiotal … Var står ${place[1]}en?`
  }
  // "1 706 + 100" → 1 716: barnet lade till på fel plats. Säg vilken det blev.
  const step = /^Vad är ([\d\s]+) \+ (100|1\s?000|10\s?000)\?$/.exec(prompt)
  if (step && typeof given === 'number') {
    const added = given - Number(step[1].replace(/\D/g, ''))
    const wanted = Number(step[2].replace(/\D/g, ''))
    const at = added > 0 && added !== wanted ? Math.log10(added) : -1
    if (Number.isInteger(at) && PLACE_NAMES[at]) return `Du lade till ett ${PLACE_NAMES[at]}. Var i talet står ${PLACE_NAMES[Math.log10(wanted)]}en?`
  }
  // Omkastade siffror (72 för 27) är inget räknefel. Förr fick barnet
  // "räkna tiotalen för sig" fast det hade räknat rätt.
  if (typeof given === 'number' && typeof correct === 'number' && generatorId !== 'gen.positionssystem-100'
    && correct >= 12 && correct <= 98 && given >= 12 && given !== correct
    && Math.floor(given / 10) === correct % 10 && given % 10 === Math.floor(correct / 10)) {
    return GIVEN.omkastat
  }
  if (generatorId !== 'gen.positionssystem-100' || typeof given !== 'number') return undefined
  const how = /^Hur många tiotal finns i talet (\d+)/.exec(prompt)
  if (how) {
    const n = Number(how[1])
    if (given === n) return GIVEN.helaTalet
    if (given === n % 10) return GIVEN.entalen
  }
  const worth = /^Hur mycket är siffran (\d) värd/.exec(prompt)
  if (worth && given === Number(worth[1])) return GIVEN.siffran
  // Ligger stavarna framme är det enklaste att räkna dem.
  if (how && visual?.kind === 'tiobas') return GIVEN.stavarna
  const build = /^Vilket tal är (\d+) tiotal och (\d+) ental/.exec(prompt)
  if (build) {
    const [tens, ones] = [Number(build[1]), Number(build[2])]
    if (given === ones * 10 + tens && tens !== ones) return GIVEN.bytPlats
    if (given === tens + ones) return GIVEN.ihopSiffror
    if (given === tens || given === ones) return GIVEN.barHalva
  }
  return undefined
}

/** Momentets egen metodledtråd, eller undefined om momentet saknar en. */
export function processHint(generatorId: string, prompt = ''): string | undefined {
  const byQuestion = BY_QUESTION[generatorId.replace(/^gen\./, '')]?.find(([re]) => re.test(prompt))
  if (byQuestion) return byQuestion[1]
  return HINTS[generatorId.replace(/^gen\./, '')]
}

/** Moment där "blir det fler eller färre?" verkligen är frågan. */
const PLUS_MINUS = /^gen\.(antal|talrad|dela-upp|talkamrater|addition|subtraktion|add-sub|tiotalsovergang|vaxling|oppna-utsagor|kontroll)/

/**
 * Missuppfattningens rad, anpassad till momentet. "Fel räknesätt" sattes i ett
 * fyrtiotal moment, och samma mening mötte 7 × 2 = 9, median och chans. Där är
 * momentets egen metod en bättre tråd att dra i. Och den som räknat ut arean
 * när omkretsen söktes ska inte skickas tillbaka in i rutorna.
 */
export function tagHint(tag: MisconceptionTag, generatorId: string, prompt: string): string | undefined {
  if (tag === 'area-omkrets' && generatorId === 'gen.omkrets') {
    return GIVEN.ytan
  }
  if (tag === 'fel-raknesatt' && !PLUS_MINUS.test(generatorId)) return processHint(generatorId, prompt)
  return undefined
}

/** Alla fasta ledtrådar: de läses in (src/voice-texts.ts). Raderna med barnets
    egna siffror i är inte med. */
export const fixedHints = (): string[] => [
  ...Object.values(HINTS), ...Object.values(BY_QUESTION).flatMap((q) => q.map(([, line]) => line)), ...Object.values(GIVEN),
]

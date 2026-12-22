import type { MisconceptionTag } from '../domain/types'

/* ============================================================
   Missuppfattningstaxonomin i klarspråk.

   childHint visas för barnet direkt efter felet (kort, varm ton).
   parentNote används i veckorapporten (förklarar mönstret för
   en vuxen vid köksbordet).
   ============================================================ */

export interface MisconceptionInfo {
  childHint: string
  parentNote: string
}

export const MISCONCEPTIONS: Record<MisconceptionTag, MisconceptionInfo> = {
  'glomd-vaxling': {
    childHint: 'Kolla entalen — räcker de? Ibland måste man växla ett tiotal.',
    parentNote: 'Räknar "störst minus minst" i varje kolumn i stället för att växla. Träna med tiobasmaterial: växla ett tiotal till tio ental.',
  },
  'glomd-minnessiffra': {
    childHint: 'Blev det tio eller mer? Glöm inte minnessiffran!',
    parentNote: 'Tappar minnessiffran vid tiotalsövergång. Be barnet säga minnessiffran högt när den skrivs.',
  },
  'positionsfel': {
    childHint: 'Titta noga på siffrornas platser — vad är varje siffra värd där den står?',
    parentNote: 'Blandar ihop siffrornas platsvärden. Träna att bygga tal med tiotal och ental ("47 är 4 tior och 7 enkronor").',
  },
  'ramsa-tiotal': {
    childHint: 'När entalen når nio är tiotalet fullt — då börjar nästa tiotal: 29, 30, 31 …',
    parentNote: 'Tappar räkneramsan vid tiotalsövergången (t.ex. 29 → 20 eller "tjugotio"). Räkna högt tillsammans förbi tiotalen — 28, 29, 30, 31 — och peka i en hundraruta.',
  },
  'fel-raknesatt': {
    childHint: 'Läs uppgiften en gång till — ska det bli fler eller färre?',
    parentNote: 'Väljer fel räknesätt, oftast i textuppgifter. Träna att rita uppgiften eller berätta den med egna ord innan räknandet.',
  },
  'en-fel': {
    childHint: 'Nästan! Räkna en gång till, lugnt och fint.',
    parentNote: 'Svaret ligger ±1 eller ±10 från rätt — ofta en räkning som startar på fel ställe. Räkna högt tillsammans och peka på ett steg i taget.',
  },
  'storre-namnare-storre-brak': {
    childHint: 'Tänk på kakbitarna: ju fler bitar kakan delas i, desto mindre blir varje bit!',
    parentNote: 'Tror att större nämnare betyder större bråk (1/8 > 1/4). Rita och jämför bitar av samma helhet.',
  },
  'decimal-langd': {
    childHint: 'Fler siffror betyder inte större tal — jämför tiondelarna först!',
    parentNote: 'Tolkar decimaltal som "långa tal är stora" (0,25 > 0,5). Placera talen på en tallinje tillsammans.',
  },
  'likhetstecken-resultat': {
    childHint: 'Likhetstecknet är en våg — båda sidor ska väga lika mycket!',
    parentNote: 'Tolkar "=" som "här kommer svaret" i stället för att sidorna är lika värda. Grundläggande för algebra — värt att träna klart.',
  },
  'nolla-multiplikation': {
    childHint: 'Se upp med nollorna — hur många nollor ska svaret ha?',
    parentNote: 'Tappar eller lägger till nollor vid multiplikation med tiotal (30 × 4). Dela upp: 3 × 4 = 12, sedan × 10.',
  },
  'rest-ignorerad': {
    childHint: 'Gick delningen jämnt upp? Kolla om något blev över!',
    parentNote: 'Ignorerar resten vid division. Träna med konkret delning där något faktiskt blir över.',
  },
  'enhet-fel': {
    childHint: 'Kolla enheterna — hur många av den lilla enheten går det på en av den stora?',
    parentNote: 'Växlar enheter fel (m/cm/mm). Koppla till kroppen: en meter är ett stort kliv, en centimeter en fingerbredd.',
  },
  'halvvags': {
    childHint: 'Du är på god väg! Läs frågan en gång till — finns det ett steg kvar att göra?',
    parentNote: 'Stannar efter första steget (t.ex. lägger ihop talen men glömmer att dela i medelvärdet). Be barnet säga med egna ord vad frågan gäller innan svaret skrivs.',
  },
  'klocka-timme': {
    childHint: 'Titta på den korta visaren — vilken timme är den på väg MOT? Halv och "i" räknar mot nästa timme.',
    parentNote: 'Läser timmen visaren just lämnat ("halv nio" när klockan är halv tio). Säg tiden högt i vardagen: "halv tio — halvvägs till tio".',
  },
  'jamfor-storlek': {
    childHint: 'Räkna siffrorna först — talet med flest siffror är störst. Lika många? Jämför från vänster.',
    parentNote: 'Jämför stora tal på första siffran (tror att 839 är större än 4 378). Skriv talen under varandra, högerställda, så syns antalet siffror.',
  },
  'area-omkrets': {
    childHint: 'Arean är hela ytan inuti — inte vägen runt kanten. Hur många rutor får plats?',
    parentNote: 'Blandar ihop area och omkrets. Lägg rutor på en yta och räkna dem, och gå sedan runt kanten med fingret — två olika saker.',
  },
  'grupp-fel': {
    childHint: 'Räkna grupperna en gång till — blev det en grupp för mycket eller en för lite?',
    parentNote: 'Hamnar en grupp fel i multiplikation (5 × 3 blir 10 eller 20). Lägg upp grupperna med saker och räkna dem högt: "en trea, två treor, …".',
  },
  'additivt-tank': {
    childHint: 'Här räcker det inte att lägga till — tänk gånger: hur många GÅNGER fler blev det?',
    parentNote: 'Lägger till i stället för att multiplicera när något växer i samma takt (3 bullar 39 kr, 9 bullar?). Rita en tabell och fråga "hur många gånger fler?".',
  },
  'adderar-namnare': {
    childHint: 'Nämnaren säger hur stora bitarna är — den ändras inte. Räkna bara med hur MÅNGA bitar det är.',
    parentNote: 'Lägger ihop både täljare och nämnare (3/8 + 4/8 blir 7/16). Visa med en pizza i åttondelar: tre bitar och fyra bitar är sju bitar — fortfarande åttondelar.',
  },
  'kommafel': {
    childHint: 'Titta på kommat! Ställ talen komma under komma — ental under ental, tiondelar under tiondelar.',
    parentNote: 'Tappar eller flyttar decimalkommat vid räkning (1,6 + 1,3 blir 29 eller 0,29). Träna uppställning med komma under komma, gärna med pengar.',
  },
  'byter-x-y': {
    childHint: 'Ordningen spelar roll: först åt sidan (x), sedan upp eller ner (y).',
    parentNote: 'Byter plats på x och y i koordinater. Minnesregel: "gå in i huset innan du tar hissen" — först åt sidan, sedan uppåt.',
  },
  'storleksordning': {
    childHint: 'Titta på hur stort svaret borde bli — handlar det om tiotal, hundratal eller tusental?',
    parentNote: 'Överslaget hamnar i fel storleksordning (130 i stället för 1 300). Träna att avrunda talen först och säga högt ungefär hur stort svaret blir.',
  },
  'okand': {
    childHint: 'Inte riktigt — titta på förklaringen så visar jag!',
    parentNote: 'Fel som inte matchar något känt mönster.',
  },
}

export const misconceptionInfo = (tag: MisconceptionTag): MisconceptionInfo => MISCONCEPTIONS[tag]

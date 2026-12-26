import type { SchoolYear, World } from './types'

/* ============================================================
   Sagan per värld och läsår (dec 2026).

   Kapitelraden på kartan frös efter två klarade moment: Urtalens dal har
   21 moment från förskoleklass till årskurs 5, så samma mening om bron
   stod kvar i åratal (granskning dec 2026). Nu flyttar berättelsen sig
   varje läsår, och bossen är en figur barnet lär känna långt före striden.

   Regler: två–tre korta meningar som går att läsa upp, årets matte finns
   med i handlingen, bossen är vresig men aldrig elak, och bossen är aldrig
   besegrad här (det säger world.chapters sista rad).
   ============================================================ */

const SAGA: Record<string, Partial<Record<SchoolYear, string>>> = {
  'talens-dal': {
    F: 'Det dunkar borta vid Tiofloden. Någon stor har flyttat in under bron och räknar högt: ett, två, fem, tre …',
    '1': 'Det är Växlartrollet! Det har satt upp en skylt: "MIN bro." Men trollet kan inte räkna till tio utan att tappa bort sig.',
    '2': 'Trollet har buntat ihop brons plankor, tio i varje bunt. När en bunt måste lösas upp vet det inte hur man gör. Det tittar nyfiket på dig.',
    '3': 'Nu ligger tusen plankor på stranden. Trollet räknar dem varje natt och får olika svar varje gång. "Psst! Kan du kontrollera?"',
    '4': 'Trollet vill köpa hela berget. "Ungefär hur mycket kostar det?" frågar det. Så stora tal har ingen troll-hjärna rymt förut.',
    '5': 'Tiofloden har sjunkit under noll-strecket. "Omöjligt!" säger trollet. Du vet bättre. Och trollet har börjat öva på dig …',
  },
  multiplikationsskogen: {
    '2': 'I skogen växer kottarna i lika stora högar. Djupt inne lyser två gula ögon. Någon vaktar högarna, och fnyser när du räknar rätt.',
    '3': 'Det var Tabelldraken! Den mumlar tabeller i sömnen: "Sju gånger åtta är … är …" Sedan vaknar den, sur som en citron.',
    '4': 'Drakens skatt har blivit för stor för huvudräkning. Den ritar uppställningar i sanden med klon, och suddar dem när du kommer.',
    '5': 'Draken har delat sin skatt i högar, men det blir alltid några mynt över. "Vem har tagit resten?!" Kan du lösa gåtan?',
  },
  brakberget: {
    '3': 'Uppe på klippan luktar det nybakat. Bråkbjörnen har en jättekaka och påstår att en fjärdedel är större än en halv.',
    '4': 'Björnen har skurit kakan i tio bitar och kallar dem decimaler. "Noll komma tre är MYCKET mer än en halv!" Hm.',
    '5': 'Nu säljer björnen kaka på rea: "Femtio procent! Bara hälften dyrare!" Någon borde titta på den skylten.',
    '6': 'Björnen skriver samma kakbit på tre sätt och tror att den har tre bitar. Snart är det dags att reda ut saken.',
  },
  monsterskogen: {
    F: 'Stigen går i mönster: röd, blå, röd, blå … men här fattas en sten! Någon lång och randig har ringlat förbi.',
    '1': 'Mönsterormen lägger tal längs stigen och gömmer det sista. "Ssss … vad kommer sedan?" viskar det i gräset.',
    '2': 'En gammal vågskål står mitt i gläntan. Ormen lägger sig på ena sidan och undrar varför den tippar.',
    '3': 'Ormen har svalt ett tal ur varje räkning. Det syns en bula på magen. Vilket tal är det?',
    '4': 'Ormens skinn följer en hemlig regel. Den byter skinn varje gång någon kommer på den. Marken är full av gamla skinn.',
    '5': 'Ormen har bytt ut talen mot bokstäver. "Nu kan ingen räkna ut mig!" Stackars orm.',
    '6': 'Nu gömmer ormen talet under två lager: först gånger, sedan plus. Man måste ta av dem i rätt ordning.',
  },
  'formernas-berg': {
    F: 'I öknen står pyramiderna på rad. En sten blinkar när du säger rätt namn på dess form. Eller såg du fel?',
    '1': 'Stenen med ögonen heter Kant. Han är en jätte och kommer alltid för sent, för han kan inte klockan.',
    '2': 'Kant mäter öknen med sin fot. "Den är nio lång!" Nio vad då? Och redan kvart över. Kant suckar.',
    '3': 'Kant har hittat en spegel och tror att han har fått en tvillingbror. De två är precis lika. Nästan.',
    '4': 'Kant går runt sin pyramid varje kväll och räknar stegen. Han vill veta hur långt det är runt om.',
    '5': 'Kant ska lägga golv i pyramiden och har beställt alldeles för många plattor. "Jag mätte ju runt om!"',
    '6': 'Kant har ritat hela öknen på en liten lapp. Allt är rätt, bara mindre. Vid porten väntar han med sina vinklar.',
  },
  diagramoarna: {
    '1': 'Vågorna spolar upp snäckor av alla slag. Papegojorna sorterar, men en blöt arm sticker upp och blandar ihop dem igen.',
    '2': 'Armen tillhör Plottrig, en bläckfisk som älskar staplar. Hen bygger dem så höga att de rasar.',
    '4': 'Plottrig ritar ett nytt diagram varje dag, om allt: vågor, måsar, sin egen hunger. Allt i bläck, allt lite kladdigt.',
    '5': 'Plottrig har åtta armar som är olika långa och undrar: hur långa är de i genomsnitt?',
    '6': 'Plottrig har lärt sig singla slant, med åtta mynt på en gång. "Vad är chansen?" ropar hen från vraket.',
  },
  sambandsgrottan: {
    '2': 'I grottan ekar allt dubbelt. Du ropar en gång och hör det två gånger. Den ena rösten fnissar.',
    '4': 'Kristallerna växer i takt: dubbelt så djupt, dubbelt så många. Något genomskinligt räknar dem åt andra hållet.',
    '5': 'Procentspöket leker kurragömma i ett rutnät. Det lämnar en lapp: "Tre åt sidan, fyra uppåt. Hitta mig!"',
    '6': 'Spöket ritar sin färd genom grottan som en linje. Ju brantare linje, desto fortare flög det. Nu väntar det längst in.',
  },
}

/** Sagans rad för världen det läsår barnet är på där (närmaste tidigare om
    året saknar egen rad). */
export function sagaLine(world: World, year: SchoolYear | undefined): string {
  const order: SchoolYear[] = ['F', '1', '2', '3', '4', '5', '6']
  const lines = SAGA[world.id] ?? {}
  for (let i = year ? order.indexOf(year) : -1; i >= 0; i--) {
    const line = lines[order[i]]
    if (line) return line
  }
  return world.chapters[0]
}

export const hasSaga = (worldId: string, year: SchoolYear): boolean => !!SAGA[worldId]?.[year]

export const sagaTexts = (): string[] => Object.values(SAGA).flatMap((w) => Object.values(w))

/* "Nytt i appen" för föräldrar. Familjer som bjudits in har ingen annan väg
   att få veta vad som ändrats. Lägg till en post när en FÖRÄLDER märker eller
   behöver känna till en ändring — inte för rättningar under huven. Nyast
   först. Skriv sakligt och kort, och aldrig barnens namn (repot är publikt). */

export interface NewsItem {
  /** Datum, ÅÅÅÅ-MM-DD. Unikt: det är också nyckeln för "har läst". Två
      publiceringar samma dag: den senare får b (sedan c) efter datumet, så att den som
      redan läst den första ändå får se den. */
  date: string
  title: string
  lines: readonly string[]
}

export const NEWS: readonly NewsItem[] = [
  {
    date: '2026-12-26d',
    title: 'Blixtpasset läses upp för de yngsta',
    lines: [
      'Blixtpassets rutor och rutan när dagens tid är slut läses nu upp för barn i förskoleklass och årskurs 1.',
      'Har barnet under hälften rätt i ett blixtpass, en kunskapskoll eller en strid står ingen siffra på slutkortet, bara uppmuntran och vägen vidare.',
      'Kladdytan bredvid uppgiften tar mindre plats på mindre plattor, så att knappsatsen alltid syns.',
    ],
  },
  {
    date: '2026-12-26c',
    title: 'Samma röst hos bossarna och i berättelsen',
    lines: [
      'Bossarna, väktarna, berättelsen och Pis rader på kartan läses nu av samma datorgjorda röst som filmerna och ledtrådarna.',
      'Kvar hos rösten du valt är uppgifterna från årskurs 1, som har nya tal varje gång, och allt med ett namn som ditt barn har skrivit.',
      'Ska ni vara utan internet: Föräldraläge → Barn & tid → Uppläsningsröst → Spara.',
    ],
  },
  {
    date: '2026-12-26b',
    title: 'Samma röst i ledtrådar och förskoleklassens uppgifter',
    lines: [
      'Ledtrådarna, Pis rutor för de yngsta och det mesta i förskoleklassens uppgifter läses nu av samma datorgjorda röst som filmerna (Sofie från Microsoft).',
      'Uppgifter från årskurs 1 har nya tal varje gång och läses som förut av rösten du valt. Det gäller också uppgifter med ditt barns namn: namnet lämnar inte plattan för inläsningen.',
      'Ska ni vara utan internet: Föräldraläge → Barn & tid → Uppläsningsröst → Spara.',
    ],
  },
  {
    date: '2026-12-26',
    title: 'Claude rekommenderas för AI-chatten',
    lines: [
      'Vill du ha chatten Pi är Claude nu förstavalet, med steg för steg under Barn & tid. Allt annat i appen fungerar som förut utan nyckel.',
      'Gemini går fortfarande att välja, men Googles villkor tillåter inte att det används i appar för barn. En nyckel du redan lagt in ligger kvar.',
      'I barnets chattruta står nu att Pi är en AI som kan ha fel.',
    ],
  },
  {
    date: '2026-12-25b',
    title: 'Filmerna har fått en egen röst',
    lines: [
      'Alla genomgångar är inlästa med en tydligare, datorgjord röst (Sofie från Microsoft). Det behövs ingen AI-nyckel, och inget skickas iväg.',
      'Ska ni vara utan internet: Föräldraläge → Barn & tid → Uppläsningsröst → Spara alla filmer. Uppgifterna läses som förut av den röst du valt.',
      'Sången tonas ut när något läses upp och kommer tillbaka efteråt. Förut kunde både sången och rösten tystna på iPad.',
    ],
  },
  {
    date: '2026-12-25',
    title: 'Skicka buggar och förslag direkt',
    lines: [
      'Längst ner i Översikt skriver du till Bobo och trycker på Skicka. Bara texten, appens version och enhetstypen följer med, inget om barnen.',
      'Under Uppläsningsröst står nu vad rösten Alva är. Rådet att ladda ner en större röst är rättat: det fungerar inte på alla iPads.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Ge bort appen i julklapp',
    lines: [
      'Under Bjud in gör du ett presentkort med namn och kod att skriva ut eller skicka. Det finns för jul, födelsedag och bara för att.',
      'Namnen hamnar bara på kortet. De sparas inte, och de finns inte i länken.',
      'Åk 1 får nu frågor med ord, ledtrådar och slutkort upplästa av sig själva, precis som förskoleklassen.',
      'Googles AI-röst sprakar inte längre efter texten och läser mjukare. Under Uppläsningsröst väljer du hur Pi låter.',
      'Översikt säger till om ett nytt barn hamnat långt från sin årskurs, och hur ni gör om starten.',
    ],
  },
  {
    date: '2026-12-22d',
    title: 'Årsväktarna är målade, och hela riket förändras',
    lines: [
      'De sju årsväktarna är nu målade figurer som bugar när barnet klarat striden.',
      'Alla världar på kartan förändras när barnet hittat världsgåvan och besegrat världsbossen. Pi pekar ut det första gången.',
      'Tiostavar, ental och hundraplattor är målade träklossar, både i uppgifterna och i genomgångarna.',
    ],
  },
  {
    date: '2026-12-22c',
    title: 'Analysunderlaget visar mer',
    lines: [
      'Appen räknar nu avbrutna pass, genomgångar, bossens tur och besök i lägret. Räknarna stannar på enheten och syns inte för barnet.',
      'De följer bara med om du själv sparar och skickar analysunderlaget under Säkerhet. Där finns inga namn.',
    ],
  },
  {
    date: '2026-12-22b',
    title: 'Bossen räknar fel, och Översikt visar vad som hakar',
    lines: [
      'Mitt i passet har världens boss ibland räknat fel, och barnet rättar. Avslutas appen mitt i ett pass fortsätter det samma dag.',
      'Översikt visar vad som hakar just nu, med exempel, råd och en fråga att ta upp vid köksbordet.',
      'De yngre lägger svaret på en räkneplatta och tar bort klossar själva.',
      'Förskoleklassens årsväktare har 8 frågor i stället för 14. Nya barn får öva och möta sin första vän före väktarna.',
      'Har en familj du bjudit in glömt sin PIN-kod kan du hjälpa dem under Bjud in.',
    ],
  },
  {
    date: '2026-12-22',
    title: 'Tre nya hjältar, och riket förändras',
    lines: [
      'Sköldmö, Spejare och Magiker finns att välja som hjälte. Du byter hjälte under Barn & tid.',
      'I Urtalens dal målas blommor och en bro på kartan när barnet hittat världsgåvan och besegrat världsbossen. Pi pekar ut dem första gången.',
    ],
  },
  {
    date: '2026-12-21',
    title: 'Enklare att komma igång och bjuda in',
    lines: [
      'Fliken Bjud in har en QR-kod och en färdig inbjudan till en annan familj.',
      'Nya barn väljer själva sin hjälte första gången. Du kan byta under Barn & tid.',
      'Du kan skicka en synpunkt direkt från Översikt.',
    ],
  },
  {
    date: '2026-12-20',
    title: 'Vinter i kvällslägret',
    lines: [
      'Lägret har fått en glänta att rulla till, vinterskrud och ett vindskydd för världarnas gåvor.',
    ],
  },
]

/* "Nytt i appen" för föräldrar. Familjer som bjudits in har ingen annan väg
   att få veta vad som ändrats. Lägg till en post när en FÖRÄLDER märker eller
   behöver känna till en ändring — inte för rättningar under huven. Nyast
   först. Skriv sakligt och kort, och aldrig barnens namn (repot är publikt). */

export interface NewsItem {
  /** Datum, ÅÅÅÅ-MM-DD. Unikt: det är också nyckeln för "har läst". */
  date: string
  title: string
  lines: readonly string[]
}

export const NEWS: readonly NewsItem[] = [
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

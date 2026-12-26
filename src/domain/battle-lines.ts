import type { SchoolYear } from './types'

/* ============================================================
   Vad bossar och väktare säger under striden (dec 2026).

   Förr hade varje boss två repliker som växlade: draken sa samma sak sju
   gånger, och alla sa "Hihi! Inte den här gången!" vid fel svar
   (granskning dec 2026). Nu har var och en sin egen röst.

   Regler: replikerna får inte handla om en viss uppgift (draken ropade om
   sju gånger åtta efter 111 / 3), aldrig berömma fart, aldrig håna barnet.
   Vid fel svar är bossen lättad eller nyfiken, inte skadeglad.
   ============================================================ */

export interface BattleLines {
  /** Efter en knäckt sköld, i tur och ordning. */
  hit: readonly string[]
  /** Efter ett fel svar. */
  miss: readonly string[]
  half: string
  /** En sköld kvar. */
  last: string
}

const BOSS: Record<string, BattleLines> = {
  vaxlartrollet: {
    hit: ['Grrr … du växlar ju som en riktig bankir!', 'Nej! Mina tior … mina fina tior!', 'Aj! Det var min bästa sköld. Farmor gjorde den.', 'Hur gör du? Säg inte. Eller jo, säg.', 'Min bro gungar. Du också? Nej, bara jag.', 'Jag räknar på det där i natt.'],
    miss: ['Puh! Den skölden höll.', 'Ha! Där hann jag andas lite.', 'Hm, jag hade också sagt så. Oroande.'],
    half: 'Hälften borta?! Jag måste sätta mig på en sten.', last: 'En enda sköld kvar … den är av trä.',
  },
  tabelldraken: {
    hit: ['Fsss! Det där kom jag på först. Nästan.', 'Mina gånger-skatter … en hög i taget försvinner de!', 'Vem har lärt dig det?! Var det ekorrarna?', 'Du får det att se enkelt ut. Det är det inte!', 'Jag tappade en fjäll. Titta inte.', 'Rätt. Jag säger det bara en gång. Rätt.'],
    miss: ['Aha! Den skatten är kvar hos mig.', 'Hehe, den lurade mig också i tvåhundra år.', 'Fsss … jag håller hårt i den här skölden.'],
    half: 'Halva högen borta! Jag räknar om. Ja. Halva.', last: 'Bara en sköld kvar, och den är min favorit!',
  },
  brakbjorren: {
    hit: ['Hallå! Det där var MIN bit!', 'Rättvist, orättvist … nu blev jag förvirrad!', 'Mums … nej, vänta, var tog kakan vägen?', 'Du delar bättre än min lillasyster. Säg inget till henne.', 'Min mage kurrar en halv gång till.', 'Okej, den biten var din.'],
    miss: ['Ha! En smula till mig!', 'Den biten behåller jag, tack.', 'Kaka är svårt. Det vet alla björnar.'],
    half: 'Halva kakan är borta! Eller är halva kvar?', last: 'En enda bit kvar. Kan vi dela den?',
  },
  monsterormen: {
    hit: ['Ssss … du ser mönstren INNAN jag visar dem?!', 'Mitt nässsta drag … du såg det!', 'Jag ringlar åt höger. Nej, vänster. Du vet redan.', 'Ssss, nu slog jag knut på mig själv.', 'Det där var min hemliga regel!', 'Du tittade på rutorna på min rygg, va?'],
    miss: ['Ssså ssspännande! Mönstret höll.', 'Ssss, där fick jag vila svansen.', 'Titta en gång till … jag upprepar mig ju.'],
    half: 'Halva ormen är avslöjad. Den bakre halvan.', last: 'Ett ssssista mönster kvar!',
  },
  stenjatten: {
    hit: ['Hörn och kanter … du kan dem ju!', 'Oj. Där lossnade en bit av min armbåge.', 'Tusen år i öknen, och så kommer du.', 'Jag bugar nästan. Det tar en timme för mig.', 'Mitt vänstra knä säger att du har rätt.', 'Det knakar! Är det du eller jag?'],
    miss: ['Berget står kvar. Bra berg.', 'Mmm. Sten har tålamod. Det får du också ha.', 'Den skölden är av granit.'],
    half: 'Halva jätten är grus. Men ståtligt grus.', last: 'En sten kvar i muren. Var försiktig med den.',
  },
  plottrig: {
    hit: ['Mina diagram! Du läser dem trots bläcket!', 'Åtta armar, och ändå tappade jag skölden.', 'Blubb! Jag ritar om alltihop!', 'Vem har torkat bort mitt fina kladd?', 'Arm tre tycker att du är duktig. Tyst, arm tre!', 'Du såg vad som stod där. Det gjorde inte jag.'],
    miss: ['Hihi, bläcket hjälpte!', 'Blubb! Arm fem gör vågen.', 'Den där var kladdig, det erkänner jag.'],
    half: 'Fyra armar har gett upp. Fyra kvar!', last: 'En enda sköld, åtta armar som bråkar om den!',
  },
  procentspoket: {
    hit: ['Femtio procent rädd, hundra procent imponerad …', 'Buuu?! Nej, du blir ju inte ens skrämd!', 'Nu syns min fot. Pinsamt.', 'Du ser rakt igenom mig. Det gör alla, men ändå.', 'Mitt lakan blir mindre och mindre!', 'Hu! Du skrämde MIG!'],
    miss: ['Hihi, jag gömde mig bakom kommat.', 'Buu! Den delen av mig är kvar.', 'Osynlig igen. Så skönt.'],
    half: 'Precis femtio procent spöke kvar!', last: 'Nu är jag nästan bara ett lakan …',
  },
}

const GUARDIAN: Record<SchoolYear, BattleLines> = {
  F: {
    hit: ['Oj! Du räknar så att solen vaknar!', 'En sköld till borta … du kan ju det här!', 'Titta, det blir ljusare!', 'Du pekade och räknade. Så gör en mästare.'],
    miss: ['Solen väntar. Ta det lugnt.', 'Den skölden höll. Prova nästa!'],
    half: 'Halva himlen är ljus nu!', last: 'En sköld kvar, sedan är det morgon!',
  },
  '1': {
    hit: ['Mina snåriga tal … du löste dem!', 'Sköldarna håller inte för sådan räknekonst!', 'Stigen blir bredare för varje svar.', 'Där föll en gren ur vägen.'],
    miss: ['Där var en rot på stigen. Kliv över den.', 'Den skölden står kvar. Du är på rätt väg.'],
    half: 'Du är halvvägs på stigen!', last: 'Jag ser slutet på stigen. En sköld kvar!',
  },
  '2': {
    hit: ['Brädorna skakar, du räknar för bra!', 'Ännu en sköld i floden … otroligt!', 'Plask! Där for den.', 'Ett steg till ut på bron. Modigt.'],
    miss: ['Bron gungar. Håll i repet och försök igen.', 'Den plankan höll. Andas och gå vidare.'],
    half: 'Du står mitt på bron nu. Titta inte ner!', last: 'En sköld kvar, och du når andra sidan!',
  },
  '3': {
    hit: ['Nyckeln vrider sig … du kan ju allt det här!', 'Mina gåtor biter inte på dig!', 'Klick! Ett lås till gick upp.', 'Gångjärnen gnisslar av förvåning.'],
    miss: ['Det låset kärvar. Prova nästa nyckel.', 'Porten är tålmodig. Det är jag också.'],
    half: 'Porten står på glänt!', last: 'Ett lås kvar. Hör du hur det klickar?',
  },
  '4': {
    hit: ['Härifrån ser jag att du tänker efter.', 'Tornet darrar av dina svar!', 'En trappa till. Du är högt uppe nu.', 'Jag skriver upp det här i min bok.'],
    miss: ['Trappan är brant. Vila ett steg.', 'Från tornet ser jag: du var nära.'],
    half: 'Halva tornet! Utsikten är fin härifrån.', last: 'Sista trappsteget. Ser du toppen?',
  },
  '5': {
    hit: ['En stjärna tänds för varje rätt!', 'Du räknar i stjärnklass!', 'Så där rör sig planeterna. Precis så.', 'Himlen antecknar.'],
    miss: ['Ett moln drog förbi. Det gör de.', 'Även stjärnor blinkar ibland.'],
    half: 'Halva stjärnbilden lyser!', last: 'En stjärna fattas i bilden. Bara en!',
  },
  '6': {
    hit: ['Kronjuvelerna skimrar … du är nära nu!', 'Ingen har svarat så säkert inför kronan!', 'Hela riket håller andan.', 'Trollet, draken, björnen … alla tittar på dig.'],
    miss: ['En krona är tung. Räta på ryggen och fortsätt.', 'Den skölden är av guld. Den är seg.'],
    half: 'Halva kronan är din!', last: 'Den sista skölden i hela Matteriket!',
  },
}

/** Alla repliker för en boss eller väktare (src/voice-texts.ts). */
export const allBattleLines = (foe: { boss?: string; year?: SchoolYear }): string[] => {
  const l = foe.year ? GUARDIAN[foe.year] : BOSS[foe.boss ?? '']
  return l ? [...l.hit, ...l.miss, l.half, l.last] : []
}

/** Repliken efter ett svar. `left` = sköldar kvar, `n` = hur många gånger
    samma sak hänt, så att raderna kommer i tur och ordning. */
export function battleLine(foe: { boss?: string; year?: SchoolYear }, event: 'hit' | 'miss', n: number, left: number, needed: number): string {
  const lines = foe.year ? GUARDIAN[foe.year] : foe.boss ? BOSS[foe.boss] : undefined
  if (!lines) return event === 'hit' ? 'En sköld knäcktes!' : 'Den skölden höll.'
  if (event === 'hit') {
    if (left === 1) return lines.last
    if (left === Math.floor(needed / 2)) return lines.half
  }
  const pool = lines[event]
  return pool[(Math.max(1, n) - 1) % pool.length]
}

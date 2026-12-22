# Pedagogisk grund

Varje designval i Barnens Plugg vilar på etablerad inlärningsforskning.
Här är kopplingen mellan forskning och implementation.

| Princip | Forskningsgrund | I appen |
|---|---|---|
| **Mastery learning** | Bloom (1984); barn går vidare när färdigheten sitter, inte efter x uppgifter | Moment låses upp av förkunskaper; bossen kräver ~80 % (10/12); repetitionsprov kan öppna momentet igen |
| **Proximala utvecklingszonen** | Vygotskij; optimal inlärning strax över nuvarande nivå | Elo-rating per färdighet väljer nivå med ~70–80 % förväntad lyckandegrad (`rating.ts`) |
| **Retrieval practice** | Roediger & Karpicke (2006); att plocka fram ur minnet stärker mer än att läsa om | Allt är aktiv övning; repetitionsproven är riktiga prov, inte genomläsning |
| **Spaced repetition** | Ebbinghaus; Cepeda m.fl. (2006); växande intervall slår massed practice | Intervall 3→7→14→30→60→120 dagar per behärskat moment (`spaced-repetition.ts`) |
| **Interleaving** | Rohrer & Taylor (2007); blandade uppgiftstyper ger bättre långtidsinlärning | "Blandat"-delen i varje pass drar från alla behärskade moment; bossen blandar in förkunskaper |
| **CRA-progression** | Concrete–Representational–Abstract (specialpedagogisk standard) | Tiobasblock, tallinjer, grupper och bråkfigurer på låga nivåer; trappas ner mot ren symbolräkning |
| **Omedelbar korrektiv feedback** | Hattie & Timperley (2007) | Fel svar ⇒ missuppfattningsspecifik ledtråd + pedagogisk förklaring, direkt |
| **Missuppfattningsdiagnostik** | Diagnostisk taxonomi à la DfE/NCETM; distraktorer som avslöjar tänkandet | Varje distraktor taggas (glömd växling, likhetstecken-som-resultat …); motorn ser *varför* det blev fel (`misconceptions.ts`) |
| **Growth mindset-feedback** | Dweck; Mueller & Dweck (1998): beröm processen, inte personen | "Bra kämpat — varje försök gör dig starkare", aldrig "vad smart du är" |
| **Ingen tidspress på bossar/koll** | Boaler (2014): tidspress är starkt kopplad till matteångest | Bossen och nodens kunskapskoll har inga klockor; sköldarna är bossens, fel svar bestraffas inte |
| **Belöna träning, inte fart** | Deci m.fl.; yttre belöningar för hastighet urholkar noggrannhet | Belöningar kopplas till moment/pass/terminsmål — aldrig poäng eller tid |
| **Mynt för vanan, aldrig för prestation** | Deci, Koestner & Ryan (1999): förväntade, prestationskopplade belöningar tränger undan inre motivation; belöning för att *delta* gör det i liten grad | Kvällslägrets mynt: 20 för dagens första avslutade pass, oavsett antal rätt. Inget i boden kostar mer än en veckas träning (140). Allt är kosmetiskt (`engine/pet-home.ts`, `domain/camp.ts`) |
| **Rimlighet & självkontroll** | Ingår i Lgr22:s centrala innehåll | Egna moment: "Är det rimligt?", "Kontrollera svaret", "Överslagsräkning"; slarvfelsdetektorn särskiljer slarv från kunskapslucka |
| **Korta pass** | Uppmärksamhetsspann; distributed practice | Dagens pass ≈ 15 min: uppvärmning → nytt → blandat; tidsgräns per dag |
| **Inga syskonjämförelser** | Social jämförelse demotiverar den som halkar efter | Varje barn ser bara sina egna mål och streaks; jämförelsen finns bara i föräldravyn |
| **Adaptiv startdiagnos** | Computerized adaptive testing (CAT), förenklad | Binärsökning längs läroplansryggraden; inga rätt/fel visas; delas i korta pass för yngre barn |
| **Lösta exempel först** | Worked examples / cognitive load theory (Sweller); nybörjare lär bäst av exempel före övning; "jag gör – vi gör – du gör" | "Pi visar först" i tre steg (okt 2026): ett handskrivet begreppskort med bild som säger VAD idén är (`domain/intros.ts`, uppläst automatiskt för F–åk 1), två lösta exempel med lösningsbild (tallinjehopp), och en uppgift barnet löser med Pis ledtrådar som aldrig bokförs. Åk 4+ kan hoppa över; "Visa igen" finns i passet (`PiVisar.tsx`). För 15 abstrakta begrepp (bråk, decimaltal, procent, vinklar, ekvationer, negativa tal, koordinater, area, omkrets, gånger, delat) är idésteget en animerad minilektion — "film" i scener med berättarröst och undertext (`domain/lessons.ts`, `ui/components/lessons/`). Multimediaprincipen (Mayer): bild + tal slår bild + text; segmentering (scen för scen, pausbar) minskar kognitiv belastning. SVG + TTS i stället för videofiler: noll bildbudget, offline, barnets egen röst |
| **Flyt som krav — men aldrig skadligt** | Automaticitet avlastar arbetsminnet (Sweller, cognitive load theory); **mastery learning** (Bloom): gå vidare först när steget sitter, med obegränsade omförsök; retrieval practice (Roediger & Karpicke). Tidspressens ångestrisk (Boaler 2014; Ashcraft & Kirk 2001; Beilock) doseras efter ålder i stället för att slopas | Blixtpassen är **KRAV-grindar**: momentet efter öppnas först när blixten klarats (`BLIXT_GATE`), men med *obegränsade omförsök* och aldrig "underkänt" ("nästan — försök igen"). **FK: ingen synlig klocka** ("gör så snabbt du kan", tiden mäts tyst för föräldern); **åk1+: skolans minutklocka.** Svårigheten trappar från lätt och stiger när målet nås (`blixt.ts`). Beslut med föräldern juli 2026. |

## Svårighetsskalan (nivå 1–10 per moment)

- **1–3:** introduktion med visuellt stöd (CRA: konkret)
- **4–7:** årskursnivå, visuella stöd trappas ner, textuppgifter dyker upp
- **8–10 (stjärnnivån 💎):** över årskursnivå — flerstegsproblem, öppna utsagor,
  överflödig information, baklängesuppgifter. Låses upp efter besegrad boss.
  Det är stjärnnivån + repetitionsproven som gör att det *sitter ordentligt*.

## Ledtrådstrappan (fel svar → hjälp före facit)

Beslutat med föräldern (juli 2026). När ett barn svarar fel i **övningsläget**
visas INTE rätt svar direkt. I stället kliver Pi in automatiskt med en
**metodledtråd** — en pekning mot *hur* man tänker, aldrig svaret — och barnet
får ett nytt försök. Först om det blir fel igen visas den fulla förklaringen
och rätt svar ("bottenledtråden").

**Varför:** återkoppling på processnivå ("titta på det här, räkna så här") lär
ut mer än återkoppling på resultatnivå ("svaret var 12"). Beprövade
tutorsystem använder ledtrådstrappor med en garanterad bottenledtråd — utan
den fastnar barn och börjar chansa; med obegränsade försök uppstår
frustrationsloopar (särskilt i FK). Därför: exakt ETT extra försök, sedan facit.

**Orubbliga avgränsningar:**
- Bara övningsläget. Prov (boss/kunskapskoll), diagnos och blixt rörs inte.
- **Endast första försöket bokförs i motorn** (rating, missuppfattningar,
  repetitionsutvärdering). Omförsöket är ett rent pedagogiskt UI-lager —
  annars skulle ratingen blåsas upp och adaptiviteten/rapporten ljuga
  (orubblig princip 5: framsteg styrs av appkod).
- **Tvåvalsfrågor (Ja/Nej) får inget omförsök** — andra knappen är per
  definition rätt (ren gissning). De går direkt till facit.
- Ledtråden är appens EGNA deterministiska text (missuppfattningsspecifik när
  motorn känner igen felet, annars en processledtråd efter uppgiftstyp) — inte
  AI-chatten. Barn med chatten på får en frivillig "Prata med Pi 💬"-knapp i
  ledtrådssteget; chatten öppnas ALDRIG automatiskt (lager 0 orört).

## Uppställningen (dec 2026)

Förälderns önskan: barnen ska göra ordentliga uträkningar, inte gissa.
Förut fanns uppställning bara i filmerna och som uppmaningen "använd gärna
kladdytan". Nu räknar barnet i ett rutnät med en ruta per siffra och
talsort, och appen pekar ut vilket STEG som gick snett.

**Var:** `add-sub-0-1000`, `skriftlig-mult`, `kort-division` och
`decimal-rakna`, på rena sifferuppgifter från nivå 4.

**Beslut med föräldern:**
- *Krav från mellannivå, inte frivilligt.* Nivå 1–3 har bildstöd och små
  tal och svaras som förut. Från nivå 4 kommer växling och minnessiffror
  in, och då räknas uppgiften i uppställningen. Ett frivilligt verktyg
  hade låtit den som gissar fortsätta gissa.
- *Bara övningspass.* Kunskapskollen svarar som förut (kladdytan finns
  kvar) — den ska mäta vad barnet kan utan att appen rättar varje steg.
  Blixt och diagnos berörs inte.

**Avvägningar i bygget (kan ändras):**
- *Textuppgifter och öppna utsagor har ingen uppställning.* Där är valet
  av räknesätt en del av uppgiften, och ett färdigt rutnät med plustecken
  hade gett bort det.
- *Små tal har ingen uppställning.* 45 − 9 räknas i huvudet via tian, och
  36 / 4 är tabellkunskap. Plus/minus kräver ett tresiffrigt tal, kort
  division en tvåsiffrig kvot.
- *Minnesrutorna rättas inte.* De är barnets egna anteckningar, som på
  papper. Den som håller minnessiffran i huvudet och får rätt svar ska
  inte få fel. Bara svarsraden bedöms.
- *Kommat är utsatt* i decimaluppställningen. Poängen är "komma under
  komma"; var kommat hamnar i svaret följer av rutnätet.

**Bokföringen** följer ledtrådstrappan: barnets FÖRSTA inlämning är
slutsvaret och det enda som når motorn (rating, feltyp). Därefter får
barnet rätta i samma rutnät, ett steg i taget. Kommer det förbi det
utpekade steget pekas nästa ut; fastnar det på samma steg två gånger
visas den färdiga uppställningen. Feltypen som bokförs kommer från
stegrättningen (glömd minnessiffra, glömd växling, glömd rest) — den vet
mer än slutsvaret ensamt.

## Expeditionsmodellen: årsgrind i stället för världsgrind

Beslutat med föräldern (juli 2026), efter en verklig observation: mellanbarnet
(åk 2) hade klarat allt åk 2-innehåll i Urtalens dal och matades då vidare
UPPÅT i dalen — "Räkna till 1000" (åk 3), stora tal (åk 4), negativa tal
(åk 5) — medan multiplikationen (åk 2 VT, nästa värld) förblev låst av den
gamla världsboss-grinden. Appen och skolan gick i otakt.

**Roten:** Lgr22 är en spiralläroplan — varje läsår återbesöker flera
områden. Världarna är tematiska (taluppfattning, geometri, statistik …), så
en grind PER VÄRLD tvingar barnet att göra klart ett tema flera år framåt
innan nästa tema ens börjar. En grind PER ÅRSKURS följer spiralen.

**Modellen:**
- **Resan går år för år.** Rekommendationen (`currentMomentId`) följer
  terminsordningen genom hela årskursen, över världsgränserna. Att "hoppa
  mellan världar" är expeditionens natur — Pi bär berättelsen ("nu reser vi
  till skogen; dalen väntar tills vi blivit starkare").
- **Årsväktaren är den hårda grinden.** När årskursens alla tränbara moment
  är behärskade vaknar årets väktare (Gryningsvakten i F … Kronvakten i 6).
  Striden är byggd som världsbossen: frågor från hela årets läroplan,
  sköldar, ingen klocka, fel straffas aldrig, obegränsade omförsök. Vinst
  öppnar nästa årskurs.
- **Grinden gäller bakåt — men bara de närmaste två åren.** Ett
  diagnosplacerat barn möter väktarna för de senaste åren under sin årskurs
  (snabbt för den som kan, och segrarna ger placeringen legitimitet), men
  **fjärranår** — tre år eller mer under barnets årskurs — auto-erövras
  (`grantedYears`). Mjukats upp på förälderns begäran (juli 2026): en
  tioåring ska inte behöva bossa förskoleklassen; sju strider i rad innan
  eget innehåll vore ett hinder, inte ett mål. Luckor i fjärranåren tränas
  fortfarande (rekommendationen fyller ofullständiga år först) — det är
  enbart väktarstriden som skänks.
- **Första passet går före grindarna** (förälderns beslut, dec 2026). Ett
  nyplacerat barn i åk 2 mötte två väktare och två blixtpass, 76 svar, innan
  det fått öva något. Nu tränas diagnosens startmoment EN gång först, och
  barnet möter sin första vän (`firstLessonId`). Ingen årskurs öppnas av det:
  när passet är klart står väktaren på tur som förut.
- **Förskoleklassens väktare har 8 frågor** (6 rätt krävs) i stället för 14
  (`guardianSize`). Alla sex moment täcks fortfarande.
- **Världsbossarna blev troféer.** De vaknar när en HEL värld är klar (alla
  årskurser) — en sällsynt, frivillig klimax som inte grindar något. Så är
  ett återbesök i en värld aldrig "samma boss igen": världens boss möter man
  EN gång, när världen verkligen är färdig.
- **Påbörjade moment över årskursen förstörs inte** (t.ex. mellanbarnets 0–1000):
  de behåller sitt tillstånd och sin rating, syns på kartan, men
  rekommendationen pekar dit först när deras år är öppet.
- **Sent tillkomna moment i fjärranår skänks** (aug 2026, efter äldsta barnets
  päron-räknande): moment som byggs EFTER ett barns diagnos ser ut som
  kunskapsluckor fast diagnosen bedömt året som behärskat — den kunde bara
  inte fråga om moment som inte fanns då. `backfillLateNewMoments` markerar
  dem behärskade, men enbart i fjärranår vars övriga moment är ≥80 %
  behärskade OCH när barnet bevisligen kommit längre (behärskat stoff i
  senare år) — diagnosens orörda moment OVANFÖR fronten har exakt samma
  form och är riktiga luckor som ska tränas. Av samma skäl hämtar
  uppvärmning och blandat-delen aldrig från fjärranår: en åk 5-elev ska
  inte repetera förskoleklassens taluppdelning. (Skattkistan gav förr en
  bonusuppgift med samma regel; sedan okt 2026 ger den en världsgåva.)

**Varför inte årskurstak utan väktare?** Ett osynligt tak känns som ett
stopp; en väktare är ett MÅL. Att erövra sitt läsår ger samma "jag klarade
tvåan!"-stolthet som skolavslutningen — kopplad till behärskning, aldrig
till hastighet eller jämförelse (orubblig princip 3).

## Kalla handen och lugn-läget (adaptivitet nedåt)

Byggt efter äldsta barnets återkoppling (juli 2026): "om jag inte klarar en fråga
blir det inte lättare". Motorn sänkte visserligen nivån vid fel — men två
dämpare gjorde den nästan döv för en snabb tioåring: slarvfiltret (snabba
±1-fel sänker inte ratingen) och +1-kryddan (15 % av uppgifterna serveras
ett steg över nivån). Tre spegelbilder av "heta handen" rättar till det:

1. **Lugn-läget** (2 fel i rad): +1-kryddan pausas — aldrig ett steg upp
   mitt i en felsvit.
2. **Kalla handen** (3 fel i rad): nästa uppgift läggs ett helt steg UNDER
   barnets nivå — en trygg landning att lyckas på — och Pi säger det varmt
   ("Vi tar en lite lugnare — du bestämmer takten!"). Struktursignalen *tre
   i rad* kan inte misstolkas som slarv, så den går förbi slarvfiltret.
3. **Efter ledtrappans båda försök** (fel två gånger på samma uppgift):
   nästa uppgift ett steg lägre — bottenledtrådens naturliga fortsättning.

Endast övningspass. Rating, prov, blixt och väktare påverkas inte (orubblig
princip 5); rätt svar nollställer sviten och den vanliga adaptiviteten tar
över igen.

## Världsbesök i stället för hopp (världsgruppering)

Förälderns observation (juli 2026): när expeditionen hoppar värld för varje
moment tappar "en ny del av världen öppnas"-ögonblicket sin laddning. Därför
grupperas årets moment **värld för värld inom varje terminshalva** (där
läroplanen inte kräver inbördes ordning). Resan blir några få tydliga
världsbesök per termin — man anländer, gör klart världens del av terminen,
och reser vidare — och Pi sätter ord på varje avresa ("Expeditionen reser
vidare till Bråkdrakens klippa! 🧭"). Terminsordningen och förkunskaps-
kedjorna påverkas inte.

## Familjesynk — "lokalt först" mjukas upp (aug 2026)

Grundprincipen har varit att all data bor lokalt (integritet, noll kostnad,
inga konton). När äldsta barnet glömde sin iPad på landet blev baksidan tydlig:
framsteget satt fast i en enhet. Medvetet val med föräldern (aug 2026):
principen mjukas upp till **"lokalt + förälderns eget moln"** — en frivillig
synk till en Cloudflare Worker som föräldern själv äger, sätter upp och kan
radera (uppsättning: `docs/SYNC.md`, kod: `cloud/sync-worker.js`).

Gränserna som INTE flyttas: synken är av tills föräldern slår på den; datat
ligger i förälderns eget Cloudflare-konto (ingen tredje part till); PIN,
AI-nyckel och familjekoden själv lämnar aldrig enheten
(`stripDeviceSecrets`); och krockregeln är per barn — nyaste versionen av
varje barn vinner (`mergeHouseholds`), så syskon kan spela på olika enheter
samtidigt. Samma barn på två enheter exakt samtidigt stöds inte (sist
uppladdad vinner) — det är en medveten förenkling, inte en bugg.

**Direktläsning av analysunderlaget (dec 2026).** Förälderns beslut: Claude
ska kunna läsa hur barnen använder appen utan att en fil skickas varje gång.
Avvägningen var tydlig för föräldern: uppgifterna är avidentifierade men inte
anonyma. Bara `analysisSnapshot` lämnas ut, via en egen läsnyckel som går att
stänga av. Av från början (`docs/SYNC.md`).

## Kvällslägret och myntekonomin (okt 2026)

Efter dagens pass kan barnet besöka Kvällslägret: hitta en vän (första
vännen hittas i världen barnet just tränade i), klappa den, klä sin hjälte
och köpa saker till lägret. Lägret syns inte alls förrän första vännen
väntar bakom stenen efter första avslutade övningspasset (beslut med
föräldern okt 2026): en upptäckt väcker nyfikenhet, en låst knapp blir
något att vänta vid. Det är en klassisk yttre belöningsloop, och
forskningen varnar för att sådana kan tränga undan lusten att räkna om de
blir målet (Deci, Koestner & Ryan 1999). Därför gäller fasta gränser, beslutade
med föräldern som en avgränsning av princip 3 i CLAUDE.md:

- **Mynt ges för vanan:** 20 mynt för dagens första *avslutade* pass, per
  lokal kalenderdag. Aldrig för rätt svar, aldrig för fart, aldrig fler
  pass = fler mynt. Ett avbrutet pass ger inget; ett svagt men avslutat
  pass ger lika mycket som ett felfritt. Pass betyder här ALL träning som
  spelas till slut: övningspass, blixtrunda, kunskapskoll, bosstrid eller
  årsväktare — vinst som förlust. (Förr räknades bara övningspass, men gula
  knappen leder ibland till en grind i stället, och ett barn bakom
  blixtgrinden kunde följa appens råd en hel kväll utan att vännen kom.)
- **Inget kostar mer än en veckas träning** (140 mynt). Priset står
  neutralt ("Kostar 60 mynt"), aldrig som en nedräkning att jaga.
- **Allt är kosmetiskt och kan inte förloras.** Djuren svälter inte och
  blir aldrig ledsna om barnet är borta; grundgodbiten är gratis. Vännernas
  favoritgodis (två per art, syns i boden när vännen bor i lägret) köps EN
  gång och tar sedan aldrig slut — förbrukningsvaror hade blivit ett behov
  att fylla på, en mätare i förklädnad (okt 2026). Inget i lägret
  påverkar rating, upplåsning eller rättning, och inget går att köpa som
  hjälper i matten.
- **Vännerna växer med barnets lärande (etapp 2, okt 2026):** fyra
  stadier (unge, ung, vuxen, följeslagare) räknade ur antalet behärskade
  moment sedan vännen hittades — aldrig ur poäng, fart eller mynt: ung vid
  5, vuxen vid 12 och följeslagare vid 25 (höjt från 3/7/13 efter förälderns
  invändning: följeslagaren ska vara ett halvårsmål, inte något en tioåring
  når efter några pass). Alla vänner växer upp med barnet: även vänner
  från innan tillväxten startades om som ungar (förälderns beslut okt 2026)
  med en vänlig ruta, "växer upp med dig", så att det aldrig känns som att
  vännen krympt. Moment som diagnosen placerade barnet på räknas aldrig. Ett moment som går till repetition räknas
  fortfarande, och efter omstarten kan stadiet aldrig sjunka under det
  barnet redan sett — inte ens om gränserna ändras igen. Nya vänner kommer vid
  barnets egna NYA milstolpar — nästa riktigt besegrade årsväktare, nästa
  världsboss, var tionde träningsdag (`HABIT_DAYS`; ersatte blixtpasset som
  milstolpe, förälderns beslut okt 2026: blixten handlar om fart, och
  belöningar ska hänga på vana och kunskap, aldrig hastighet) — i fast ordning: groda, räv, axolotl,
  drake, en i taget. Milstolpar som redan var nådda när första vännen kom
  räknas inte (förälderns beslut okt 2026: ett barn med gamla framsteg fick
  annars två vänner samma dag, och en ny vän ska belöna något barnet just
  klarat). Barn som redan hade fler vänner behåller dem. Inget slumpas, så syskon får aldrig
  "bättre tur" (princip 3).
- **Lägret är en kvällsstund efter träningen:** 15 minuter per dag (höjt
  från 3 när lyan blev en lekscen, förälderns beslut okt 2026), och först
  när HELA dagens mattetid är gjord (`practiceTimeDone`, förälderns beslut
  okt 2026 — förr räckte ett avslutat pass, och ett blixtpass på två
  minuter öppnade då en kvart i lägret medan resten av mattetiden blev
  ogjord). Mynten är oförändrade: dagens första avslutade pass. Innan
  mattetiden är gjord finns en snabbtitt på en minut (hälsa på, inte
  leka); sedan är lägret stängt och vännen vinkar på kartan i stället.
  När lägertiden är slut stänger lägret för dagen — förr gick det att
  sitta och titta runt utan gräns (förälderns beslut okt 2026). Tiden är lägrets egen klocka och drar inte av
  mattetiden — och mattetiden står still i lägret, så passets arbetstid kan
  aldrig väntas ut där. Lägertiden kan inte fyllas på med fler pass. Efter att dagens
  mattetid tagit slut kan barnet säga godnatt i lägret om lägertid finns
  kvar — ett mjukt avslut, inte mer skärmtid.
- **Skattkistan** efter ett starkt pass (≥80 %, ≥6 uppgifter, inte i det
  fokuserade flödet) ger en beständig, kosmetisk världsgåva i stället för
  den tidigare bonusuppgiften — kistan ska vara en överraskning, inte mer
  arbete.

Barnens beteende under testperioden avgör nästa steg (planen:
`docs/PLAN-LAGER.md`, etapp 2): fler vänner vid barnets egna milstolpar och
djur som växer med det barnet behärskar.


**Mer att göra, inget att vinna (dec 2026).** Sakerna i lägret gör något:
lekstocken lockar närmaste vän, mattan samlar alla, skattkistan öppnar
Trofésalen, och varje dag har en vän gömt sig på ett av tre ställen
("Tittut!"). Såpbubblorna, vindsnurran och trumman har var sin lek med
bild och ljud. Fler leksaker än lekplatser går att äga: en sak som ställs
på en upptagen plats byter med den som stod där. Vännerna går en sväng på egen hand, och ibland leker två av dem jage
i gläntan eller möts och hälsar — de gör saker MED VARANDRA, utan att
barnet behöver göra eller vinna något. En av dem börjar kvällen i
gläntan; gåvorna rör sig när man trycker på dem; och när en vän växer säger
rutan VAD barnet lärde sig ("Det hände för att du lärde dig …"), hämtat ur
de senast klarade kunskapskollarna — firandet ska peka på lärandet.
Lägret är dubbelt så brett (elden och gläntan) och rullas i sidled; världarnas
gåvor har sina bestämda platser i gläntans målade vindskydd (Tillägg 11:
krokar, hyllnischer och en korg) och ligger också i den öppna
skattkistan. Lösa gåvor på gräset såg utplacerade ut hur de än stod. Barnet
väljer fortfarande själv vilka (högst fyra) som hänger framme — valet är
barnets sätt att inreda, och skyddet blir aldrig överfullt. Vissa kvällar har väder (eldflugor, norrsken, stjärnfall) —
bestämt av datumet, lika för alla, aldrig en belöning. Mantlarna är
målade. Tittutleken minns sin runda och det längsta rekordet står i
minnesboken — ett eget rekord, aldrig jämfört med syskon och utan mynt
eller annan belöning. Minnesboken säger också hur många moment på kartan
som återstår innan vännen växer: kopplingen mellan lärande och läger ska
synas, men växandet styrs fortsatt bara av behärskade moment.

## Stapelmodellen och dag-för-dag-rapporten (okt 2026)

**Stapelmodellen** (Singapore "bar model", den best belagda delen av
Singapore-matten för textuppgifter): personerna i uppgiften ritas som
staplar i rätt proportioner, med "?" där det sökta sitter. Textuppgifterna
i addition/subtraktion har tre berättelsetyper — förändring, jämförelse,
saknad del — och modellen visas som stöd före svaret t.o.m. nivå 7 och som
lösningsbild efter fel svar. Från nivå 8 ska barnet själv tänka modellen;
bilden kommer bara i förklaringen. Åk 5 får de klassiska
modellproblemen ("gånger så mycket", "summa och skillnad"). Varje del ritas
minst ~30 px bred så att små delar syns, men radernas längd är proportionell
så att jämförelser stämmer.

**Dag för dag** i föräldraläget svarar på "gör barnen sitt bästa?" med flera
spår som är svåra att fuska med samtidigt: aktiv tid (bara vid pekning),
pausad tid (appen framme men orörd > 90 s — bokförs separat och dras inte
av), snabba gissningar (fel svar < 2,5 s, utom blixt), tempo (uppgifter per
aktiv minut) och ork (träffsäkerhet första vs andra halvan av dagen).
Signalerna formuleras som en lärare: skäl att prata, aldrig domar. Barnen
ser ingenting av detta (princip 3: ingen jämförelse, inget poängjagande).

**Att sitta av tiden** (dec 2026, förälderns iakttagelse och beslut). Barnen
kunde få dagens minuter att gå utan att räkna: en pekning var 90:e sekund
höll klockan igång, och lägret öppnade när minuterna var slut. Fyra ändringar:

- **Tiden tickar bara vid arbete** (`ui/workPulse.ts`, `App.tsx`): utöver
  pekning krävs ett besvarat svar (tre minuters arbetstid), en rättad
  uppställning eller en spelad filmscen/ett exempel (en minut). Tre minuter
  är medvetet generöst — långa funderingar ska aldrig straffas, och barnet
  ser ingen klocka för det (princip 2). Tid utan arbete bokförs som
  `stallSeconds` och dras inte av.
- **Pi frågar i stunden** (`SessionScreen`, bara övningspass): efter två
  minuter utan svar (fyra vid uppställning) frågar Pi "Hur går det?" och
  erbjuder film, lättare uppgifter eller att tänka vidare. En gång per
  uppgift, aldrig i koll/strid/blixt/diagnos.
- **Lägret kräver dagens uppgifter** (`engine/daywork.ts`): mattetiden gjord
  OCH 0,4 ärliga försök per minut av dagens tid (minst 5; 8 vid 20 min).
  Rätt eller fel spelar ingen roll, bara snabba gissningar räknas bort —
  det är en belöning för träningsvanan, inte för poäng eller fart
  (princip 3). Barnet ser "Uppgifter idag" på kartan. Avvägningen: ett barn
  som förbrukat tiden utan uppgifter får inget läger den dagen
  (`closed-work`); texten är saklig och pekar på i morgon.
- **Föräldern ser det**: "Tid utan svar" i Dag för dag, en signal vid minst
  tre minuter, och en not i Översikten när det hänt flera dagar.

**Årstiden i lägret** (dec 2026, Tillägg 10). På vintern ligger det snö i
lägret, i december är det julpyntat, tomten flyger över himlen då och då
och adventsljusen tänds söndag för söndag. Allt följer datumet och är lika
för alla barn: inget köps, inget tjänas och inget hänger på hur det gått i
matten (princip 3). Snögubben i gläntan bygger barnet med tre tryck och
klär sedan själv — skapande utan belöning. Lägertiden är densamma som
förut; julen ger inte mer tid.

**Räkna lite till — utan PIN** (dec 2026, förälderns förslag och beslut).
När dagens tid är slut kan barnet självt välja tio minuter till
(`engine/selftime.ts`), upp till ett tak per dag som föräldern sätter per
barn (av / 10 / 20 / 30 min; standard 20). Skälet: lust att räkna ska inte
behöva vänta på en vuxen med kod. Avvägningen mot "hjärnan lär sig bäst med
vila" löses med taket — föräldern äger fortfarande ramen, och förälderns
egen extratid med PIN finns kvar. Tre spärrar håller det ärligt:
extratiden ger INGA mynt och ingen extra lägertid (princip 3 — annars blir
den ett sätt att tjäna), den är aktivitetsbaserad som all annan mattetid,
och knappen säger "Bara om du har lust". Valet syns i "Dag för dag"
("Valde själv att räkna mer") — som en glad iakttagelse, inte en signal.
Chatten kan aldrig ge den (princip 5).

**Räkna till 100** (förskoleklass VT, okt 2026, förälderns önskan): barn som
inte når 100 fastnar nästan alltid vid tiotalsövergångarna (29 → 30) och på
ramsan "tjugotio". Över hälften av uppgifterna handlar därför om övergångarna
— efter, före, vilket tal saknas, tiotal, baklänges och "rakt under i
hundrarutan" — och felet 29 → 20 / 210 taggas som `ramsa-tiotal`. Hundrarutan
är stödet t.o.m. nivå 4 (det sökta talet som "?"). Muntligt prov med mikrofon
valdes bort: taligenkänning skickar ljud från enheten (princip 6) och tolkar
sexåringars snabba räknande opålitligt. Äldre barn som redan behärskar tal
till 100 får momentet skänkt (`backfillCountTo100`) så "Du är här" inte dras
tillbaka till förskoleklassen.


## Passlängd och kunskapskollens tempo (okt 2026)

Två beslut med föräldern efter granskningen av passen:

- **Passets längd följer årskursen** (`sessionSize` i `engine/session.ts`):
  förskoleklass ≈ 10 uppgifter, åk 1–2 ≈ 14, åk 3+ upp till 20 som förut.
  En sexårings uthållighet tar slut långt före tjugo uppgifter; ett pass som
  slutar medan det fortfarande går bra lär barnet att matte går att klara.
  Strukturen (repetition → nytt → blandat) är densamma, bara mängden krymper.
- **Kunskapskollen kräver två dagar** (`practicedOnEarlierDay` i
  `engine/rating.ts`): ett moment blir "redo" först när barnet tränat det en
  tidigare dag. Förr kunde ett enda fokuserat pass göra ett moment redo, och
  barnet nådde årets väktare innan grunderna satt. Spacing-effekten
  (Cepeda m.fl. 2006) är en av de mest robusta i inlärningsforskningen —
  det som sitter efter en natts sömn är det som faktiskt är inlärt. Barnet
  får ett varmt "kom tillbaka i morgon, då vill Pi se vad du kan" i stället
  för kollen samma dag.


## Spärren, kollens golv och "träna om" (okt 2026)

Analysen av barnens säkerhetskopia (23 okt) visade tre problem, och
föräldern beslutade om varje:

- **Gissning och kamp (spärren, `engine/struggle.ts`).** Förskoleklass-
  barnet gjorde 50–70 svar om dagen på åk 1-momentet "Över tian" med
  7–13 % rätt och en sekund per svar. Nu stannar Pi upp barnet efter tre
  snabba fel (läs eller lyssna, knappen väntar fyra sekunder), och vid
  högst ett rätt av sex får barnet välja: se förklaringen igen, lättare
  uppgifter (momentet vilar i dag och passet tränar närmaste förkunskap)
  eller ett försök till. "För svårt?" finns alltid i passet — att säga till
  är aldrig fel. Allt syns i "Dag för dag". För förskoleklass läses kortet
  upp automatiskt.
- **Kollens golv.** Kunskapskollen låg kring barnets egen övningsnivå, så
  ett moment kunde bli klart på nivå 2–3. Nu testar den alltid minst på
  årskursens mitt (nivå 4–6, `CHECK_MIN_LEVEL`). Klart ska betyda kan.
- **Träna om och backa (`engine/retrain.ts`, föräldraläget).** Moment som
  blev klara utan övning (gamla diagnosen, bossar) eller med låg
  träffsäkerhet listas, och föräldern väljer vilka som öppnas igen —
  väktare, troféer, vänner och mynt behålls. "Backa till en årskurs"
  stänger senare årskurser (årets väktare möts på nytt) och låser osäkert
  stoff där; säkra moment behålls. Föräldern ser listan och bekräftar
  innan något ändras.


## Bossens tur, köksbordet och avbrutna pass (dec 2026)

Sju varv med nya granskare varje gång (barnspelsdesigner, lärare, specialpedagog,
föräldrar) bedömde appen. Det som ändrade pedagogiken:

- **Barnet är den som kan (`engine/boss-turn.ts`).** Fyra granskare föreslog
  oberoende av varandra samma sak: låt barnet rätta trollet. Att förklara och
  rätta någon annans fel kräver att man förstår metoden, och tar udden av att
  själv ha fel. Barnet får veta ATT svaret är fel: "stämmer det?" vore femtio
  procent gissning. Bossens tur är en vanlig uppgift och ger inget extra.
- **Köksbordsfrågan (`domain/boss-blunders.ts`).** Passet slutar med något att
  berätta, och föräldern har samma fråga och svaret i Översikt.
- **Samma sort igen.** En uppgift som blev fel två gånger återkommer två
  uppgifter senare i samma sort med nya tal, så att barnet får visa att det
  förstod.
- **Svårt pass, ingen siffra.** Under hälften rätt säger slutkortet inte hur
  många. Föräldern ser siffran, barnet hör att det inte gav upp.
- **Kollens urval.** Högst två tvåvalsfrågor, ingen fråga två gånger och helst
  högst två av samma sort.
- **"Det här är nytt för mig"** i diagnosen räknas som fel utan att det sägs.
  Ett barn som slipper gissa hamnar rätt fortare.

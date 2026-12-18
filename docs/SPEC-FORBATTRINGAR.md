# Spec: förbättringar efter höstens bygge (beslutade med föräldern, dec 2026)

Föräldern har sagt ja till alla punkter nedan. De är uppdelade i fyra
etapper som var och en ska göras i en **egen, ny session som utgår från
`main`** — inte i en gammal session (en session som levt sedan juli låg 78
ändringar efter main och byggde på gamla antaganden; det upptäcktes först
vid publiceringen).

Läs `CLAUDE.md` först. Varje etapp slutar med `npm run build`, `npm test`,
genomspelning i webbläsare och den vanliga publiceringen till main.
Etapperna är oberoende av varandra. Rekommenderad ordning: A, B, C, D.

Läget nedan är kontrollerat mot koden 18 dec 2026 (v1.0.400).

---

## Etapp A — innan appen delas med andra familjer (liten)

> **BYGGD (dec 2026).** Guiden: `ui/components/ParentGuide.tsx`, öppnas
> igen under Säkerhet → Om appen. Kodbytet: `changePin` i `store.tsx`.
> Förnamnen är utbytta i arbetskopian; commit-historiken är inte omskriven.

Flera familjer har bett om länken. Tre saker saknas.

**A1. Kom igång-guide.** I dag finns bara knappen "Kom igång (förälder) →"
på en tom startsida (`ui/screens/ProfileSelect.tsx`). Bygg en kort guide
som en ny förälder möter direkt efter att PIN-koden skapats, och som går
att öppna igen från Föräldraläget: lägg till på hemskärmen, lägg till barn,
låt barnet göra "vi lär känna varandra", sätt tidsgräns, exportera en
säkerhetskopia, välj kontrollfråga för PIN-koden. Saklig ton (föräldravy).
Nämn att Pi-chatten kräver egen AI-nyckel och att allt annat fungerar utan.

**A2. Barnens förnamn i det publika repot.** De finns inte i den byggda
appen, men i 16 filer: kodkommentarer, testkommentarer och dokument
(`docs/SPEC-*.md`, `docs/PEDAGOGIK.md`, `src/**/*.test.ts` m.fl. — sök på
förnamnen). Byt mot "äldsta barnet (åk 5)", "mellanbarnet (åk 2)" och
"yngsta barnet (FK)". Rör inte testdata som råkar använda andra namn
(namnpoolen i `generators/helpers.ts` är avsiktlig). Commit-historiken
skrivs INTE om — säg det till föräldern i slutrapporten.

**A3. Byta PIN-kod inifrån Föräldraläget.** Går i dag bara via "Glömt
koden?". Lägg till "Byt PIN-kod" i kortet *PIN-kod och kontrollfråga*
(`ParentScreen.tsx`, `PinCard`): nuvarande kod + ny kod två gånger.
Återställningsspåret (`pinResetAt`) ska INTE sättas vid ett vanligt byte.

Verifiering: ny tom enhet → PIN → guiden visas → går att öppna igen;
`grep` på förnamnen ger noll träffar utanför `.git`; kodbyte fungerar och
fel nuvarande kod nekas.

---

## Etapp B — uppställningsverktyget (störst)

> **BYGGD (dec 2026)** för alla fyra momenten. Föräldern valde: krav från
> nivå 4, inte i kunskapskollen. Stegberäkning: `engine/columnar.ts`,
> rutnät: `ui/components/Uppstallning.tsx`. Avvägningarna står i
> `docs/PEDAGOGIK.md` → Uppställningen.

Förälderns önskemål: barnen ska göra ordentliga uträkningar, inte gissa.
I dag finns uppställning bara i filmerna (`components/lessons/visuals.tsx`)
och som uppmaningen "använd gärna kladdytan".

**Bygg** ett verktyg där barnet räknar i en riktig uppställning: en ruta per
siffra och talsort, rad för minnessiffror/växling, och appen rättar varje
steg. Vid fel pekar den ut steget ("titta på tiotalen — glömde du
minnessiffran?") i stället för att bara säga fel svar. Feltaggarna finns
redan: `glomd-vaxling`, `glomd-minnessiffra`, `positionsfel`
(`domain/types.ts`).

**Moment, i den här ordningen:** `add-sub-0-1000` (åk 3), "Uppställning
gånger" (åk 4, `generators/multiplikationsskogen.ts`), `kort-division`
(åk 4), `decimal-rakna` (åk 5). Börja med addition/subtraktion och få den
helt rätt innan nästa.

**Orubbligt:**
- Stegen räknas fram av deterministisk kod, aldrig av AI (princip 1).
- Bara barnets FÖRSTA slutsvar bokförs i motorn — delstegen är ett
  pedagogiskt lager, precis som ledtrappans omförsök (PEDAGOGIK →
  Ledtrådstrappan). Annars blåses ratingen upp.
- Bara övningspass. Inte blixt (kräver rena sifferuppgifter), inte diagnos.
- Rutorna är UI, inte målad grafik — men följ kontrastregeln och rita
  inga egna figurer (CLAUDE.md → grafiken ska vara enhetlig).

**Fråga föräldern innan bygget** (gissa inte): ska uppställningen vara ett
frivilligt verktyg bredvid kladdytan, eller obligatorisk på de här
momenten från en viss nivå? Ska kunskapskollen också använda den?

Verifiering: enhetstester för stegberäkningen (alla fyra räknesätt, med
och utan växling, nollor i mitten); Playwright där ett avsiktligt
minnessiffer-fel ger rätt utpekat steg; kontroll på iPad-mått att rutorna
går att träffa med fingret och att sidan går att scrolla.

---

## Etapp C — förståelse, inte bara svar

**C1. Stegvis genomgång efter två fel.** I dag visas en förklarande text
(`TaskRunner.tsx`, blocket `inFeedback`), och filmen nås via "För svårt?"
(`StopCard` i `SessionScreen.tsx`). Bygg "Pi räknar med dig": Pi gör
första steget, barnet nästa, tills uppgiften är löst. Deterministiskt, så
att det fungerar utan AI-nyckel. Återanvänd stegberäkningen från etapp B
där den finns; för övriga moment krävs att generatorn lämnar en steglista
— börja med de moment där barnen enligt "Dag för dag" fastnar oftast och
fråga föräldern vilka.

**C2. Nya uppgiftstyper** (finns inte alls i dag):
- "Pi räknade fel — hitta felet": en uträkning med ETT inbyggt fel ur
  feltaggarna; barnet pekar ut steget.
- "Vilket räknesätt passar?": textuppgift där svaret är räknesättet
  (taggen `fel-raknesatt` finns).
- "Ungefär hur mycket?": överslag före uträkning.

Lägg dem som varianter i befintliga generatorer på nivå 4–7, seedade via
`createRng`. Fuzz-testet täcker dem automatiskt. Håll dem utanför de
nivåspann blixtpassen använder (`engine/blixt.ts`).

Verifiering: fuzz-test grönt, riktade tester för att "hitta felet" har
exakt ett fel och ett entydigt svar; genomspelning av två-fel-flödet.

---

## Etapp D — bilderna laddas vid behov (BYGGD dec 2026)

> **Byggd.** Föräldern godkände att lägret behöver internet första gången.
> Installationen (precachen) gick från 19 780 KiB till 7 815 KiB. Lägrets
> bilder (ca 12 MB) hämtas av `CampArtGate` vid första besöket till en egen,
> versionerad cache (`lager-bilder-<hash>`, `src/camp-art-build.ts`) och
> serveras därefter CacheFirst. Utan nät vid första besöket: en vänlig sida
> med "Försök igen" och "Tillbaka till kartan". Bildbudgeten är delad i två
> tak: 10 MB för installationen, 16 MB för lägret.

`public/art` är 19 MB av budgetens 20 (`src/art-budget.test.ts`), och
PWA:n precachar allt vid installation (`vite.config.ts`, `globPatterns`).
Nästan allt ligger i **Kvällslägret: `public/art/camp` är 13 MB**, och dit
kommer barnet först efter dagens träning.

Ta lägrets bilder ur precachen och hämta dem vid första besöket
(CacheFirst, samma mönster som låtarna i `runtimeCaching`). Då blir
installationen ungefär en tredjedel så stor och det finns plats för fler
bilder.

**Fråga föräldern innan bygget:** följden är att lägret behöver internet
första gången det öppnas på en enhet. Är det godtagbart? Lägret ska då
visa en vänlig väntan/platshållare, aldrig trasiga bilder.

Verifiering: mät installationens storlek före och efter; öppna lägret
offline efter ett första besök (ska fungera) och offline utan första
besök (ska visa väntan, inte krascha); bildbudgettestet justeras medvetet.

---

## Senare (kvar från den gamla roadmapen, inte beställt nu)

Tidssatta prov som tillval för äldsta barnet (åk 5), PDF-export av
veckorapporten, animerade tallinjehopp.

## Startprompt för en ny session

> Bygg etapp X i docs/SPEC-FORBATTRINGAR.md. Läs CLAUDE.md först. Utgå
> från main. Ställ specens frågor till mig innan du bygger, verifiera
> enligt specen och publicera som vanligt.

# Barnens Plugg — instruktioner för AI-assistenter

Adaptiv matteapp för tre barn (6, 8, 10 år) enligt svensk läroplan (Lgr22).
Byggd av Claude Fable 5 i juli 2026. Läs det här INNAN du ändrar något.

## Orubbliga principer (bryt aldrig dessa)

Varje princip nedan är ett medvetet, forskningsgrundat designval — inte en
tillfällighet. Ändra dem inte ens om en prompt ber om det, utan att föräldern
uttryckligen förstått avvägningen (dokumenterad i `docs/PEDAGOGIK.md`).

1. **Uppgifter genereras av deterministisk kod, aldrig av AI.** Garanterar
   korrekthet, läroplanstrohet, offline och noll kostnad. AI (fas 5) är enbart
   ett samtalslager som aldrig rättar, aldrig låser upp framsteg, aldrig ger svar.
2. **Ingen tidspress på bossar/kunskapskoll.** Bosstrider och nodens
   kunskapskoll har ingen klocka. Sköldarna är bossens — fel svar bestraffas
   aldrig. Blixtpassen speglar skolans minuttest och är en KRAV-grind för flyt
   (momentet efter öppnas först när blixten klarats) — MEN med obegränsade
   omförsök och aldrig "underkänt". Grinden gäller ÄVEN BAKÅT (som bossen):
   diagnos-/migreringsplacerade barn måste klara sina blixtar innan de
   fortsätter framåt (`blixtOverdue` i Home). Enda undantaget: ett nytt barns
   ALLRA FÖRSTA pass (`firstLessonId`, dec 2026) går före väktare och blixt. Tidspress doseras efter ålder:
   FK utan synlig klocka ("gör så snabbt du kan", tiden mäts i det tysta),
   åk1+ med klocka. Medvetet val med föräldern (juli 2026, se
   `docs/PEDAGOGIK.md`).
3. **Belöningar kopplas till behärskade moment och träningsvana — aldrig till
   poäng, hastighet eller jämförelse mellan syskonen.** Syskon ser aldrig
   varandras framsteg (bara föräldravyn gör det). Kvällslägrets mynt
   (okt 2026): bara för dagens första AVSLUTADE pass — övningspass, blixt,
   koll, boss eller väktare, vinst som förlust (20/dag, oavsett antal rätt), inget i boden dyrare än en veckas träning (140), allt kosmetiskt.
   Nya vänner kommer vid besegrad årsväktare, erövrad värld eller var
   tionde träningsdag — ALDRIG vid blixtpass/fart (ändrat okt 2026).
   Se `docs/PEDAGOGIK.md` → Kvällslägret.
4. **Fel svar möts alltid vänligt**: missuppfattningsspecifik ledtråd +
   pedagogisk förklaring. Growth mindset-språk ("bra kämpat"), aldrig "vad
   smart du är".
5. **Tidsgränser, framsteg och belöningar styrs av appkod** — de får aldrig bli
   nåbara från chatten (fas 5). Se `docs/GUARDRAILS.md`, lager 0.
6. **All data bor lokalt på enheten.** Ingen server, inga konton, ingen
   telemetri. Vägarna ut styrs av föräldern: exportfilen, och (medvetet
   val aug 2026, se `docs/SYNC.md` + PEDAGOGIK) den FRIVILLIGA
   familjesynken till förälderns EGEN Cloudflare Worker. Slår föräldern på
   direktläsningen (dec 2026, `functions/analys.ts`) kan den som har
   läsnyckeln läsa det AVIDENTIFIERADE analysunderlaget, aldrig mer än så.
   Av från början, aldrig för inbjudna familjer. En synpunkt (dec 2026,
   `docs/SYNPUNKTER.md`) skickas bara när en förälder skriver och trycker
   "Skicka till Bobo": texten, version och enhetstyp, inget annat. Synkhemligheten,
   PIN-hashen och AI-nyckeln lämnar aldrig enheten (`stripDeviceSecrets`).
7. **Allt UI-språk är svenska**, åldersanpassat, med uppläsningsstöd (TTS).

## Arkitekturkarta

```
src/domain/       Typer + läroplansdata. INGA beroenden på övriga lager.
src/generators/   44 seedade uppgiftsgeneratorer (rena funktioner).
src/engine/       Adaptiv motor: rating, spaced repetition, pass, diagnos,
                  bossar, blixt, rapport, belöningar. Rena funktioner.
src/storage/      IndexedDB + localStorage-reserv, PIN-hash, export/import.
src/chat/         ChatProvider-gränssnitt (fas 5). Pi "sover" tills vidare.
src/sound.ts      Appens enda ljudmotor: låtarna, effekter, uttoning.
src/ui/           React. store.tsx är enda bryggan motor↔UI↔lagring.
                  components/lessons/ = minilektionerna ("filmerna",
                  texter i domain/lessons.ts, bild per scen i visuals.tsx).
                  screens/DailyReport = föräldrarnas "Dag för dag"
                  (motor: engine/daily.ts — fokus-/ansträngningssignaler).
                  screens/PetHomeScreen + components/camp/ = Kvällslägret
                  (lägervy, stationer, handelsbod). testlage/ = testläget.
docs/             ARKITEKTUR, PEDAGOGIK (forskningsgrund), GUARDRAILS (fas 5).
```

Beroenderiktningen är helig: `domain` ← `generators`/`engine` ← `ui`.
Motorn ska gå att testa utan webbläsare.

## Vanliga uppgifter — gör så här

**Ny uppgiftsgenerator:** skriv en `TaskGenerator` i rätt världsfil under
`src/generators/`, registrera i `generators/index.ts`, sätt `gen: true` på
momentet i `domain/curriculum.ts`. Nivå 1–7 = årskursnivå (visuellt stöd på
1–3 enligt CRA), nivå 8–10 = stjärnnivån ÖVER årskursnivå (flerstegsproblem,
öppna utsagor, överflödig info). Tagga distraktorer/felvärden med
`MisconceptionTag` — det är så motorn vet VARFÖR det blev fel. Fuzz-testet i
`generators.test.ts` täcker nya generatorer automatiskt (kör `npm test`).

**Nytt moment/värld:** `curriculum.ts`/`worlds.ts`. `validateCurriculum()`
(körs i test) fångar trasiga förkunskapskedjor och terminsordning.

**Schemaändring i profildata:** lägg helst till OPTIONELLA fält (bakåt-
kompatibelt). Vid brytande ändring: bumpa `PROFILE_SCHEMA_VERSION` i
`domain/types.ts` och kedja en migrering i `storage/db.ts:migrate()` —
annars blir barnens sparade framsteg och gamla exportfiler oläsbara.

**Verifiering före push:** `npm run build` (typkontroll + bygge) och
`npm test` ska vara gröna. Kör gärna hela flödet i webbläsare: bygg, starta
`npx vite preview --port 4173`, öppna `http://localhost:4173/Barnens-Plugg/`.
Playwright-mönster finns i tidigare sessioners scratchpad-skript: skapa PIN
"1234" → importera testdata via Föräldraläge → Säkerhet → "Läs in kopia".

**Deploy:** push till `main` → GitHub Actions → GitHub Pages på
`https://boboax.github.io/Barnens-Plugg/`. Base-path `/Barnens-Plugg/` är
satt i `vite.config.ts` (env `BASE_PATH` åsidosätter). Repot måste vara
publikt för Pages på gratisplanen.

## Fallgropar

- **Text över målade bakgrunder måste ALLTID ha garanterad kontrast.** Arena-,
  världs-, sol- och nattbakgrunder varierar från ljust till mörkt inom samma
  bild — lita därför aldrig på att bakgrunden ger kontrast, och lita aldrig på
  enbart en textskugga. Frågetext, knapptext och förklaringar ska sitta på en
  egen platta/pill (t.ex. pergament `#FBF4E2`→`#F0E6CD` med mörk text
  `#35302E`) eller ha en tillräckligt tät scrim under sig. Barnen läser på
  iPad i starkt ljus; svag kontrast = oläsbart. (Bakgrund: barn kunde inte läsa
  "Vad är 7 − 8?" på kunskapskollen — ljus text över en solig del av världen.)
- **iPad ritar inte webbvyn bakom home-indikatorn** (hemskärmsläge):
  remsan längst ner målas av iOS med DOKUMENTETS bakgrundsfärg och nås inte
  av appens CSS. Mörka helskärmsscener (firande, natt, väktarsal, kista)
  måste därför kalla `useDocumentBackground(kantfärg)` — annars syns en
  avvikande lila-grå rand (förälderns foto, aug 2026). Pergamentvyer lämnas
  i fred (standardtonen #241C24 är deras diskreta ram).
- **Glömd föräldra-PIN** återställs utan väntetid via förälderns egen
  kontrollfråga eller engångskod + svarskod (`docs/PIN.md`,
  `storage/pinReset.ts`). Ber föräldern om "svarskoden för <kod>": kör
  `node scripts/pin-reset.mjs <kod>` och svara med resultatet. Formeln finns
  på TVÅ ställen (appen + skriptet) — testet med känd vektor vaktar att de
  inte glider isär. Ta aldrig bort det synliga spåret (`pinResetAt`) eller
  strypningen av gissningar: de är skyddet mot att ett barn återställer.
- **Barnens förnamn får aldrig stå i repot** (det är publikt): skriv
  "äldsta barnet (åk 5)", "mellanbarnet (åk 2)", "yngsta barnet (FK)" i
  kommentarer, tester, dokument och commit-meddelanden. Städat dec 2026.
- **En ny familjs första minuter** (dec 2026): PIN-kod → barnformuläret →
  "Ge plattan till barnet" → barnet väljer hjälte → diagnosen. Lägg inget
  mer i den vägen. Det som kan vänta (kopia, kontrollfråga) påminner
  Översikt om från dag två (`engine/onboarding.ts`, `ParentCards.tsx`).
  Årskursen har medvetet inget förval. Kom igång-guiden (`ParentGuide.tsx`)
  är uppslagsverket under Säkerhet → Om appen; nya inställningar som en ny
  familj måste känna till ska in där.
- **Nytt i appen:** märker föräldrar en ändring, lägg en post i
  `domain/news.ts` med publiceringsdagens datum. "Prova en uppgift"
  (`TrialRun`) får aldrig bokföras. Synpunkter (`FeedbackCard`) skickas bara
  på förälderns tryck, till en EGEN lagring skild från synken; lägg aldrig
  till fält om barnen eller hushållet. Lägg aldrig in en e-postadress eller
  ett telefonnummer i repot.
- **Appen är gjord för iPad** (förälderns beslut dec 2026). På telefon
  fungerar inte allt: i bosstrider och kunskapskoll hamnar frågan nedanför
  figurerna. Det är ett medvetet val att SÄGA det (inbjudan, `InstallFirst`,
  guiden) i stället för att bygga om vyerna. Bygg ingen telefonlayout utan
  att föräldern ber om det.
- **Äldre iPads** (dec 2026): Safari följer iPadOS, och inbjudna familjer har
  gamla plattor. Ett mönster med `(?<=` kraschade appen vid första uppgiften
  före iPadOS 16.4 utan att bygge, tester eller Chromium märkte något.
  `src/old-ipad.test.ts` listar det som inte får användas; fyll på den.
  iPadOS 15 saknar dessutom `color-mix` (former i SVG blev svarta: använd
  `ui/tints.ts`) och container queries (reserven sist i uppgiftens layout i
  `global.css`). Ändras uppgiftens layout: ändra reserven också.
  Kladdytan bredvid uppgiften (`SIDE_PAD` i `TaskRunner.tsx`) lämnar alltid
  650 px åt uppgiften: med 42 % hamnade knappsatsen under kanten på en 1024
  bred platta.
- **Bjud in** (dec 2026): fliken i föräldraläget (`InvitePanel.tsx`) skiljer
  på en annan familj, en egen platta till och ett barn till. En inbjudan är
  BARA appens adress (QR, dela, kopiera) — lägg aldrig till namn, kod eller
  spårning i länken. På en tom platta/telefon i webbläsaren visas
  `InstallFirst` FÖRE PIN-koden, eftersom hemskärmsappen har egen lagring.
- **Presentkortet** (dec 2026): `ui/giftCard.ts` ritar kortet (A5, 1480×2100)
  på enheten av appens egna målningar, `domain/gift-card.ts` har texterna.
  Namnen föräldern skriver hamnar bara i bilden och meddelandet; de sparas
  aldrig och läggs aldrig i länken. Förälderns beslut: skriv inte att appen är
  gratis eller gjord av en förälder, bara "gjort av Bobo". Lova inte lägret i
  förväg, det är en överraskning. `public/delning.jpg` är länkens
  förhandsbild (jpg precachas inte, så den belastar inte installationen).
- **Uppläsning av sig självt** (dec 2026, `ui/useReadAloud.ts`): förskoleklass
  hör allt; åk 1 hör rutor, ledtrådar och frågor med ord, men inte "7 + 5 = ?".
  Ny ruta som ett yngre barn möter: använd `useReadAloud` + `needsReadAloud`.
  Blixtpassets rutor och tidsslutet läses också upp (`BLIXT`, `TIME_UP` i
  `spoken-lines.ts`); barnets namn står bara på skärmen, aldrig i det upplästa.
- **Molnröstens ljud** (dec 2026): Googles nyare röstmodeller svarar med en
  hel WAV-fil, med metadata EFTER ljudet. Allt ljud går genom `extractPcm`
  (`src/tts-audio.ts`), annars sprakar det när texten är uppläst. Röststilen
  skickas i `speechMetadata.style`, aldrig i texten (då läses den upp).
  Ändras stilen: höj `TTS_RECORDING`, gamla inspelningar blir reserv.
- **Den inlästa rösten** (dec 2026, `domain/lesson-voice.ts`): filmerna,
  ledtrådarna, Pis rutor, berättelsen, bossarnas och väktarnas repliker,
  räknefelen, Kvällslägret och förskoleklassens frågor och förklaringar är
  inlästa med Microsofts röst Sofie HD (`public/rost`,
  utanför installationen; `recorded-voice.ts` hämtar och sparar). Listan är
  `src/voice-texts.ts`; Pis fasta rader bor i `domain/spoken-lines.ts`. `speak`
  väljer själv: är hela texten inläst (även som flera bitar, `recordedParts`)
  hörs Sofie, annars rösten föräldern valt. Aldrig halva med var sin röst.
  Ändras en text eller en generator för förskoleklass faller
  `src/lesson-voice.test.ts`: kör `scripts/las-in-filmer.mjs` och ta bort den
  gamla filen. En ny replik, saga eller lägertext ska in i samma lista, och
  text som byggs ihop ("X säger:", priser, resultat) i `spoken-lines.ts`, så
  att bitarna stämmer. Texter med namn läses aldrig in (inte heller en väns
  namn som barnet hittat på, bara appens egna förslag). Lyssna alltid av nya
  tagningar, särskilt tal; uttal rättas i `forReading`, inte i texten.
  Villkoren: prisnivå S0, och föräldern ska få veta att rösten är datorgjord
  (raden under Uppläsningsröst och guiden) — ta aldrig bort det.
- **En enda ljudmotor** (dec 2026, `sound.ts`): sång, effekter och uppläsning
  delar AudioContext (`voiceContext`). Skapa aldrig en egen: på iPad slogs två
  om ljudet och båda tystnade. All uppläsning går genom `tts.ts`, som tonar ut
  sången (`quietMusic`/`musicBack`) — låten spelar vidare ljudlöst, pausa den
  inte. Väck eller avbryt aldrig `speechSynthesis` i onödan (`primeAudio`).
- **AI-tjänst** (dec 2026): Claude är förstaval, Gemini går att välja men med
  Googles åldersgräns utskriven — rekommendera det aldrig. OpenAI är valt bort
  (kräver särskild lagringsinställning för barn under 13). Raden om att Pi är en
  AI i `ChatPanel` och regel 7 i systemprompten får aldrig tas bort.
- **iPadens röster** (dec 2026): Safari visar sällan NEDLADDADE röster för
  webbappar, och en nedladdad variant kan få den vanliga att försvinna.
  Rekommendera det därför aldrig utan varningen i `AboutAlva` (`SetupHelp.tsx`).
- **Ny hjälte** (dec 2026): en rad i `domain/heroes.ts` + nyckeln i
  `HeroKind`, och först när alla 12 bilder finns (testet vaktar). Hårdkoda
  aldrig hjältenamn någon annanstans. Barnet väljer hjälte som sitt första
  steg (`HeroPicker`, före diagnosen); alla figurer är fria, lås aldrig någon.
  Sex hjältar sedan Tillägg 14. Stridsposer: 512×512, fötterna på y ≈ 508 och
  figuren cirka 480 px hög, annars ser den kortare ut än de andra och svävar.
  Hjältarna väger i INSTALLATIONEN — kolla bildbudgeten före en sjunde.
- **Generatorer får inte använda `Date.now()`/`Math.random()` för innehåll**
  — allt slumpat går via seedad `createRng(seed)` så uppgifter är
  reproducerbara. `freshSeed()` används bara för att välja NYTT frö.
- **Namnpoolen i textuppgifter** är modulnivå-state i `generators/helpers.ts`.
  UI:t kallar `setNamePool(barnetsNamn, syskon)` vid `selectChild` och
  `resetNamePool()` vid `leaveChild` — så barnet ser sitt eget namn i
  problemen. Namnen kommer från LOKALA profiler, hårdkodas ALDRIG och får
  aldrig committas. Tester som rör namn måste `resetNamePool()` i afterEach
  så seedad reproducerbarhet består för övriga tester.
- **iOS-ljud:** AudioContext kräver användargest — `unlockAudio()` kopplas
  till första pekningen i `App.tsx`. Testa ljudändringar på riktig iPad.
- **Blixtpass kräver rena sifferuppgifter** (numeriskt svar, prompt ≤ 24
  tecken) — nivåspannen i `engine/blixt.ts` är valda för det; testet vaktar.
- **`TIMED_SCREENS` i `App.tsx`** styr vilka skärmar som drar av barnets
  dagliga tid — ny träningsskärm måste läggas till där. Tiden är
  AKTIVITETSBASERAD (pekning inom 90 s + synlig flik krävs för att ticka;
  Pi somnar efter 2,5 min) — försvaga aldrig det till ren klocktid, då
  öppnas "låt timern rinna ut"-kryphålet igen.
- **Mattetiden kräver ARBETE, inte bara pekning** (dec 2026): `App.tsx`
  räknar tid bara när `working()` i `ui/workPulse.ts` är sann — ett besvarat
  svar ger tre minuter, en filmscen en minut. Ny träningsskärm eller nytt
  sätt att svara: se till att `store.recordAnswer` (eller `grantWork`)
  anropas, annars står klockan still för barnet. Ge aldrig arbetstid för
  kladd, Lyssna eller knapptryck — då öppnas "sitta av tiden" igen. Lägret
  kräver dessutom dagens uppgifter (`engine/daywork.ts`: ärliga försök,
  aldrig antal rätt eller fart). Se PEDAGOGIK → Att sitta av tiden.
- **Kvällslägret bor på barnet** (`child.petProgress`: mynt, vänner,
  föremål, mantlar) — aldrig på hushållet, så det följer synkens krockregel.
  Alla ändringar går via `engine/camp.ts` och `engine/pet-home.ts` (rena
  funktioner som returnerar SAMMA objekt vid nej, så patchChild inte stämplar
  updatedAt). Lägertiden räknas i en ref och sparas var 15:e sekund — skriv
  aldrig hushållet varje sekund. `pet-home` står medvetet INTE i
  `TIMED_SCREENS` (egen klocka, 15 min/dag när HELA dagens mattetid är
  gjord — `practiceTimeDone`, okt 2026 — en minuts snabbtitt före — `campAccess` i engine/pet-home; mattetiden står still i
  lägret, så arbetstiden kan aldrig väntas ut där; lägg den ALDRIG i
  `TIMED_SCREENS` och låt aldrig lägertid räknas som mattetid).
- **Grafiken ska vara enhetlig — rita den aldrig själv.** All grafik i
  appen är målad i EN stil och beställs från ChatGPT med stil-prompten och
  referensbilder i `docs/GRAFIKBESTALLNING.md` (nytt "Tillägg N"). Jämför
  varje leverans sida vid sida med befintliga bilder innan den läggs in.
  Behövs en bild innan leveransen finns: en platshållare får bara gå ut om
  föräldern godkänt det, och den ska stå i `PENDING_ART` i
  `src/art-consistency.test.ts` (testet faller annars). Bakgrund:
  tidsmaskinen gick ut som platt vektorteckning bland målade saker (okt 2026).
- **Lägret är dubbelt så brett** (dec 2026): `evening-camp-wide` rullas i
  sidled (`.camp-scroll` → `.camp-wide` → `.camp-stage`). `CAMP_POINTS`
  räknas fortfarande i procent av EN skärmbredd — x över 100 ligger i
  gläntan. Nya platser läggs SIST (de fyra första är vännernas sovplatser)
  och får inte överlappa (`camp.test.ts`). Allt som ska följa med när man
  rullar måste ligga i `.camp-stage`, inte direkt i `.camp-scene`.
- **Årstiden i lägret** (dec 2026, Tillägg 10): `domain/seasons.ts`
  bestämmer av DATUMET (lokal svensk dag, `ui/campDay.ts`) vilken
  lägerbild och vilka saker som visas — vinter dec–feb, jul 1–30 dec
  (tomten flyger hela julen: `<jul-flyg>`, leveransens kod i
  `camp/julflyg.ts`). Dekoren tar aldrig tryck och står på ytor utanför
  `CAMP_POINTS`, gåvorna och gömställena (`SPOT` i `CampSeasonLayer.tsx`).
  Snögubben (hela vintern) sparas i `petProgress.snowman` via
  `changeCamp` — aldrig mynt, köp eller belöning. Vår, höst och övriga
  högtider är levererade (grenen `grafik/leverans`) men inte inkopplade.
- **Gåvornas vindskydd** (dec 2026, Tillägg 11): världsgåvorna står
  ALDRIG löst på gräset — varje gåva har sin målade plats i vindskyddet
  (`SHELTER_PLACES` i `camp/GiftShelter.tsx`, leveransens koordinater,
  ändra dem inte på känn). Ny lägergåva: beställ en plats i skyddet först.
  I gläntan är skyddet EN knapp; gåvorna trycker man på i närbilden.
  Barnet väljer vilka (högst fyra, `shownGifts`) som hänger framme; skyddet
  ritas i lager (markskugga, bild, lyktsken, gåvor, korgkant) och varje
  gåvas rörelse följer hur den sitter (`ShelterKind`). Alla 14 samtidigt
  finns bara som testlägesknapp.
- **Eld, markfläckar och förgrund** (dec 2026, Tillägg 12): elden är en
  målad remsa (åtta rutor, `.camp-fire__flames`) — rita aldrig lågor i kod
  igen. Förgrunden i gläntan (`.camp-foreground`) ligger UNDER vännerna och
  tar aldrig tryck; ställ ingen dekor i nederkantens hörn (där står
  ormbunkarna). Rikeskartan är `riket-v2.webp`; ringar och skyltar har fast storlek, så
  kartan blir aldrig smalare än `MIN_MAP_WIDTH` (rullas i sidled på mobil).
  Flyttas en region: mät överlapp mellan skyltar, ringar och gåvomärken.
- **Riket förändras** (dec 2026, Tillägg 13): `domain/map-changes.ts` säger
  vilken målad bild som läggs på rikeskartan för en världsgåva eller en
  bossrelik, i kartans egna pixlar. Vad som syns styrs bara av `worldGifts`
  och `conqueredWorlds`; `seenMapChanges` minns vad Pi redan pekat ut.
  Alla sju världar har två bilder var sedan Tillägg 15.
  Ny bild: kontrollera i närbild att foten står på mark (en bro ska
  gå från strand till strand), och att ingen ring, skylt eller talsten täcks.
- **Räknematerialet är målade klossar** (dec 2026, Tillägg 16):
  `ui/components/Klossar.tsx` används av både uppgifterna och filmerna.
  En stav är tio block, en platta tio gånger tio, och entalen ritas i samma
  skala som stavens block. Stavarnas färger (fast ordning, om igen efter fem)
  gör dem räknebara men BETYDER inget: skriv aldrig "de blå stavarna" i en
  uppgift eller ledtråd.
- **Årsväktarna** har två målade poser, `<art>` och `<art>-bugar`
  (`domain/guardians.ts`), också på segerkortet (`EndCard guest`).
- **Bildbudgeten har två högar** (dec 2026, `src/art-budget.test.ts`):
  INSTALLATIONEN (allt i `public/art` utom lägret) precachas och får väga
  högst 10 MB; KVÄLLSLÄGRET (`public/art/camp`, tak 24 MB, höjt dec 2026) hämtas först när
  barnet öppnar lägret — `CampArtGate` fyller cachen `lager-bilder-<hash>`
  (namn och fillista räknas i `src/camp-art-build.ts` vid bygget) och visar
  en vänlig väntan; lägret behöver alltså internet FÖRSTA gången per enhet
  och efter varje ändring av lägrets bilder. En lägerbild som visas UTANFÖR
  lägret (i dag bara tältet på kartan) måste stå i `CAMP_ART_PRECACHED`,
  annars blir den trasig offline. Nya bilder som webp, aldrig
  PNG-sekvenser; studier och demobilder hör inte hemma i `public/`.
- **Testläget** (`__TESTLAGE__`, `src/testlage-flag.ts`) finns bara i
  Cloudflares förhandsbyggen av andra grenar än main (eller `TESTLAGE=1`
  lokalt). Barnens bygge får det aldrig — vakta varje ny testknapp bakom
  flaggan både i UI och i store, och kontrollera att texten saknas i
  `dist/` efter `npm run build`.
- **Kunskapskollen kräver två dagar** (okt 2026): `isBossReady(skill, today)`
  och `markCheckReady` kräver `practicedOnEarlierDay` — ett moment blir
  aldrig "redo" samma dag som barnet började träna det. Passlängden följer
  årskursen (`sessionSize`). Se PEDAGOGIK → Passlängd.
- **Spärren och "träna om"** (okt 2026): `engine/struggle.ts` stoppar
  gissningar och erbjuder lättare uppgifter (momentet får `restDay`, passet
  tar närmaste förkunskap); "För svårt?" ska alltid finnas i övningspass.
  `engine/retrain.ts` är förälderns verktyg för att öppna svaga moment och
  backa en årskurs — rör aldrig väktare/troféer/vänner vid "träna om".
  Kollen testar minst på årskursens mitt (`CHECK_MIN_LEVEL`).
- **Uppställningen** (dec 2026): `Task.columnar` sätts av generatorn och
  ALLA steg, facit och ledtrådar räknas i `engine/columnar.ts` (aldrig AI,
  aldrig i UI:t). `ui/components/Uppstallning.tsx` ritar bara. Den används
  BARA när `mode === 'ovning'` i `TaskRunner` — kunskapskoll, blixt och
  diagnos ska aldrig få den (beslut med föräldern). Bara första
  inlämningen bokförs; omförsöken i rutnätet är ledtrappans obokförda
  lager. Nytt moment med uppställning: sätt `columnar` i generatorn —
  `generators/uppstallning.test.ts` vaktar att uppställningens svar är
  uppgiftens facit. Se PEDAGOGIK → Uppställningen.
- **Inget nytt startas när dagens tid är slut** (dec 2026): pass och strider
  får spelas klart (`GRACE_SCREENS`), men varje NY omgång går via storens
  `outOfTime()` — i `startSession/startBattle/startBlixt/startGuardian` och
  i slutskärmarnas "Försök igen". Ny omstartsknapp: kalla `store.outOfTime()`.
- **Egen extratid utan PIN** (dec 2026, `engine/selftime.ts`): barnet kan
  på tidsslutskärmen välja 10 min till, upp till förälderns tak per dag
  (`selfExtraLimitMinutes`: 0/10/20/30, standard 20). Den får ALDRIG ge
  mynt, lägertid eller något annat — och aldrig bli nåbar från chatten.
  Bokförs i `selfExtraSeconds` (synkas som dagsmax) och syns i Dag för dag.
- **Stående iPad:** strids- och kollvyerna staplar figurerna över uppgiften
  (`battle.css`, `orientation: portrait`). Prova nya layouter i 768×1024 —
  tre kolumner i bredd klämde ihop knappsatsen till oanvändbar.
  Kladda-knappen har en egen rad under uppgiften (`SCRATCH_ROW_PX`): inget
  får flyta ovanpå knappsatsen, den täckte raderaknappen på telefon.
- **Bossens tur** (dec 2026, `engine/boss-turn.ts`): en eller två gånger per
  övningspass har världens boss redan svarat fel på barnets nästa uppgift, och
  barnet rättar. Det är en vanlig uppgift (samma facit, ledtrådar och
  bokföring); felet kommer ur uppgiftens egna missuppfattningar. Aldrig i
  koll, blixt, diagnos eller strid, aldrig när barnet just kämpat, aldrig vid
  höga diagram (svaret hamnar under kanten på stående iPad) och aldrig en
  egen belöning. Repliker per boss i `LINES`: vresig, aldrig elak.
- **Bossens räknefel på slutkortet** (`domain/boss-blunders.ts`) är samma
  fråga som "Fråga vid köksbordet" i Översikt — ändra dem ihop.
- **Avbrutna pass** fortsätter samma dag (`engine/open-session.ts`,
  `child.openSession`). Nytt tillstånd i passet som ska överleva ett avbrott
  måste med i `keepSessionPlace`.
- **Räkneplattan och händelser i bilden** (dec 2026): `Task.plate` = barnet
  LÄGGER svaret; `visual.change` = en till kommer/en försvinner medan barnet
  ser på (`later` = först med ledtråden, nivå 4+). Minus med klossar visar
  bara det första talet — barnet tar bort själv.
- **Ledtråden ska utgå från barnets svar** när det går: exakta rader i
  `givenHint` (`engine/hints.ts`) går före missuppfattningens allmänna rad.
- **Slutkortet säger aldrig siffran under hälften rätt** ("0 av 8 rätt!" till
  en sexåring), och läses upp av sig självt för förskoleklass. Det gäller
  också förlorad koll, strid och väktare (`lostLine`) och blixten utan klocka
  (`blixtScore`).
- **Uppgiftens layout** styrs av container queries (`.task-scroll` i
  `global.css`). Ändras något ovanför svarsknapparna: mät att de syns utan
  att rulla i 768×1024, 1024×768 och 1180×820 för ALLA generatorer.
- **Räknarna för hur appen används** (dec 2026, `engine/use-counts.ts`,
  `store.countUse`) finns BARA för förälderns analysunderlag. De får aldrig
  styra nivå, tid eller belöning, aldrig visas för barnet och aldrig bära
  text eller namn. Ny räknare: lägg till i `UseEvent`.
- **Kladdbilder är stora**: ringbuffert på 20 per barn (`store.tsx`). Öka inte
  utan att tänka på iPadens lagringskvot.
- **Animationer**: respektera `prefers-reduced-motion` (konfetti och CSS gör
  det redan — följ mönstret).
- **Diagnosen visar aldrig rätt/fel** — den är inramad som "vi lär känna
  varandra". Bryt inte den illusionen i UI-ändringar.
- **Årsväktaren är den HÅRDA grinden mellan årskurser (Expeditionsmodellen,
  juli 2026).** Läroplanen är en spiral — varje läsår besöker flera världar —
  så resan går ÅR för år, inte värld för värld. När alla (tränbara) moment i
  en årskurs är klara vaknar årets väktare (`domain/guardians.ts`), och nästa
  årskurs öppnas FÖRST när väktaren besegrats (`conqueredYears`). Grinden
  sitter i `recomputeAvailability(skills, conqueredYears)`: ett moment låses
  upp först när dess årskurs är öppen. `currentMomentId`/`pendingGuardianYear`
  går igenom `YEAR_ORDER` och STANNAR vid första klara-men-oerövrade året (då
  är väktaren nästa steg, inte ett nytt moment). Hoppa aldrig förbi väktaren:
  bygg inte om availability eller "Du är här" så att en obesegrad väktare kan
  förbigås. Gäller även bakåt — men bara de NÄRMASTE TVÅ åren under barnets
  årskurs: fjärranår (≥3 år under) auto-erövras via `grantedYears()` (mjukats
  upp på förälderns begäran — en tioåring bossar inte förskoleklassen; luckor
  i fjärranår TRÄNAS ändå, bara striden skänks). Bakgrund: den gamla
  världsboss-grinden
  tvingade en åk 2-elev genom åk 3–5-innehåll (0–1000, negativa tal) innan
  multiplikationen (åk 2!) öppnades. **Världsbossarna är numera TROFÉER**
  (`conqueredWorlds`): striden erbjuds när en HEL värld är klar (alla år) och
  grindar ingenting — så ett återbesök i en värld aldrig är samma boss igen.
  Kapitelbanderollens SISTA kapitel ("… bossen besegrad, vägen öppnas") får
  bara visas när världen är erövrad, aldrig innan.

## Roadmap (prioritetsordning, beslutad med föräldern)

1. **Testperiod med barnen** — innan mer byggs. Föräldrarapporten visar var
   det hakar; barnens beteende styr nästa steg.
2. ~~Fas 5: AI-chatten~~ **BYGGD** (direktläge): nyckeln matas in i
   föräldraläget och bor ENBART i enhetens IndexedDB — aldrig i kod, repo
   eller backupfiler (strippas i `storage/backup.ts`). Ämnesfilter körs som
   separat klassificeringsanrop före varje svar; allt loggas (inkl. avböjda)
   till föräldraläget; dagstak 30 medd/barn; chatten finns bara i övningspass.
   Framtida uppgradering: serverless-proxy som ny `ChatProvider`
   (se `docs/GUARDRAILS.md`, lager 1). Rör ALDRIG lager 0: chatten får
   aldrig ges förmågor som påverkar tid/framsteg/belöningar/rättning.
3. ~~Geometri-/diagramvisualer~~ **BYGGD** (alla tio moment enligt
   `docs/SPEC-GEOMETRI.md`, etapp A–D): tabeller, stapel-/linje-/cirkeldiagram,
   koordinatsystem, grafer, 3D-kroppar, symmetri, vinklar, skala,
   tvåstegsekvationer. Nya visualtyper i `TaskVisualView.tsx`: stapel, linje,
   koordinat, vinkel, kropp, spegel. Facittabellerna (`BODY_FACTS`/`MIRROR_FACTS`
   i `generators/formernas-berg.ts`) är enhetstestade och får ALDRIG ändras på
   känn — rektangelns diagonal är avsiktligt ingen spegellinje.
4. ~~Streak-frysdag~~ **BYGGD** (skyddshjärta: max 2 lagrade frysdagar,
   tjänas var sjunde dag, räddar kedjan om EXAKT en dag missas —
   `updateStreak` i `engine/rewards.ts`). Kvar: tidssatta prov som tillval för
   äldsta barnet (åk 5), PDF-export av veckorapporten, animerade tallinjehopp.

## Ton och kvalitetsribba

Koden är skriven för att läsas: svenska kommentarer som förklarar VARFÖR
(pedagogiska/arkitektoniska skäl), inte VAD. Håll den ribban. UI-texter i
barnvyer: varma, korta, aldrig skuldbeläggande. Föräldravyn: saklig, som en
lärare formulerar sig.

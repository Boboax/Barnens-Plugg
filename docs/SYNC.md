# Familjesynk — uppsättning (Cloudflare)

Synken låter barnen fortsätta på en annan enhet. Den är **frivillig** och
ägs helt av föräldern: din egen Cloudflare Worker, ditt eget lagringsutrymme,
din egen familjekod. Utan inställd synk fungerar appen precis som förut
(all data lokalt).

**Vad synkas:** barnens profiler, framsteg, streaks, belöningar, chattlogg.
**Vad synkas ALDRIG:** föräldra-PIN, AI-nyckeln, själva familjekoden.

**Krockregeln:** nyaste versionen av *varje barn* vinner. Olika barn på
olika plattor samtidigt går bra — samma barn på två plattor exakt samtidigt
ska undvikas (den som laddas upp sist vinner för det barnet).

## Engångsuppsättning (~5 minuter, i Cloudflare-panelen)

1. **Skapa lagringsutrymmet:** dash.cloudflare.com → *Storage & Databases*
   → *KV* → **Create a namespace** → namn t.ex. `plugg-sync`.

2. **Skapa Workern:** *Workers & Pages* → **Create** → *Create Worker* →
   namn t.ex. `plugg-sync` → **Deploy**. Tryck sedan **Edit code**, radera
   exempelkoden och klistra in hela innehållet i `cloud/sync-worker.js`
   från det här repot → **Deploy**.

3. **Koppla lagringen:** Workerns sida → *Settings* → *Bindings* →
   **Add** → *KV namespace* → Variable name: `PLUGG_KV`, Namespace:
   `plugg-sync` → spara (kräver ny deploy om panelen ber om det).

4. **Sätt familjekoden:** *Settings* → *Variables and Secrets* → **Add** →
   Type: *Secret*, Name: `SYNC_SECRET`, Value: en lång egen kod
   (t.ex. tre slumpord + siffror, minst 16 tecken) → spara.

5. **Kopiera Workerns adress** (ser ut som
   `https://plugg-sync.DITTKONTO.workers.dev`).

## I appen (på varje enhet)

Föräldraläget → **Säkerhet** → *Familjesynk*:
skriv in Workerns adress + familjekoden → **Spara** → **Synka nu**.

Därefter sköter appen sig själv: den hämtar vid varje start, och efter
varje ändring kör den en synkrunda — hämta, slå ihop, ladda upp. Den laddar
aldrig upp utan att först ha hämtat, så en nyss påkopplad platta kan inte
skriva över de andras profiler. "Synka nu" finns kvar för manuell kontroll.

Steg för steg för hela familjen (och vad som gäller vid dubbla profiler):
se `docs/LATHUND-CLOUDFLARE.md`, del B.

## Bra att veta

- Datat ligger som EN post i din KV-namnrymd — du kan titta på den och
  radera den när som helst i Cloudflare-panelen.
- Gratisnivån räcker med god marginal (1 000 skrivningar/dag; appen gör
  en per avslutad aktivitet).
- Byter du familjekod: uppdatera hemligheten i Cloudflare OCH i appens
  föräldraläge på varje enhet.

## Analysunderlag (okt 2026)

Föräldraläge → Säkerhet → "Spara analysunderlag" ger en liten fil för att
låta någon (t.ex. en AI-assistent) granska barnens nivåer på distans. Med
familjesynken innehåller den alla barn från alla plattor. Filen är
avskalad (`engine/analysis.ts`): barnen heter Barn A/B/C, och bara årskurs,
ålder, nivå per moment, dag-för-dag-siffror och de senaste 14 dagarnas svar
(generator/nivå/frö — uppgiften kan återskapas exakt) följer med, och sedan
dec 2026 räknare för hur appen används (`engine/use-counts.ts`: avbrutna
pass, genomgångar, bossens tur, "För svårt?", lägerbesök). Inga namn,
kladdbilder, chattloggar eller koder. Nyckeln "Barn A = …" visas bara på
enheten. Synkdatan själv lämnas aldrig ut: antingen skickar föräldern en
fil, eller slår på direktläsningen nedan (princip 6).

## Läsa underlaget direkt (dec 2026)

Förälderns beslut: Claude ska kunna läsa underlaget utan att en fil skickas.
Avstängt tills föräldern slår på det, och bara för den egna familjen.

- **Läsfunktionen** `functions/analys.ts` byggs av Cloudflare Pages ur repot
  tillsammans med testsidan. Den läser `household` ur samma lagring som
  synken och svarar med `analysisSnapshot`, inget annat. Den kan inte skriva.
- **Nyckeln** slumpas i appen (Föräldraläge → Säkerhet → Analysunderlag →
  *Direktläsning med nyckel*), visas en gång och sparas bara som hash i
  hushållet. "Stäng av" tar bort hashen, och läsfunktionen svarar nej så
  snart plattan har synkat. Familjekoden lämnas aldrig ut.
- **En koppling i Cloudflare, en gång:** Workers & Pages → `barnens-plugg` →
  *Settings* → *Bindings* → **Add** → *KV namespace* → Variable name
  `PLUGG_KV`, namespace `plugg-sync` → **Save**. Välj miljön *Production*:
  grenarnas testsidor ska inte nå barnens data. Gäller från nästa bygge.
- **Anrop:** `GET https://barnens-plugg.pages.dev/analys` med
  `Authorization: Bearer <läsnyckeln>`. Allt utom rätt nyckel ger 404.
- Med kopplingen kan kod på `main` läsa synklagringen. Ändra därför aldrig
  läsfunktionen så att den lämnar ut mer än `analysisSnapshot`.

## Krockregeln, skärpt dec 2026

- **Senaste svaret avgör vilket barn som är nyast** — `updatedAt` används
  bara när båda sidor har samma svar. En platta som legat öppen i flera
  dagar stämplade annars sin gamla version med dagens tid (tidsbokföringen)
  och skrev över nyare pass från en annan platta.
- **Appen hämtar molnet när den kommer fram igen** (`visibilitychange`) och
  när ett barn väljs — inte bara vid appstart.
- **Belöningar slås ihop per belöning**, inte per barn: en belöning föräldern
  lägger till på sin platta finns kvar även om barnet tränat på en annan.
  Borttagna belöningar hålls borta med `removedRewardIds`.
- **Förälderns inställningar och dagens tid följer sin egen färskaste sida**
  (`carryOver`, `settingsUpdatedAt`): tidsgräns, chatt av/på, årskurs och
  hjälte tas från den platta där föräldern senast ändrade dem, och använd
  tid + extratid slås ihop per dag (största värdet). En sänkt tidsgräns
  försvinner alltså inte för att barnet räknat vidare på en annan platta.
- **Chattloggen slås ihop rad för rad**, och bara en synkrunda går åt gången.
- Kvar att känna till: två plattor som BÅDA räknat nya uppgifter utan nät
  emellan slås inte ihop — den med senaste svaret vinner för det barnet.
- **Kontrollhämtning efter uppladdning** (`remoteLacks`): hämta–slå ihop–
  ladda upp är inte odelbart, så två plattor som synkar i samma ögonblick
  kan skriva över varandra. Några sekunder efter varje uppladdning hämtar
  appen därför molnet igen, och saknas något plattan har görs en runda
  till (högst två). Samma kontroll körs när appen kommer fram igen.
  Kvar att känna till: läggs plattan undan inom de sekunderna dröjer
  lagningen tills den öppnas nästa gång.
- **Föräldraläget hämtar molnet när det låses upp**, så att "träna om" och
  andra ändringar görs på barnets senaste läge.
- **Nyare appversion i molnet** (högre `schemaVersion`) vägras, precis som
  en sådan exportfil: plattan ber om att appen uppdateras i stället för att
  ladda upp en nedstämplad version.
- **Inläst kopia och borttagna barn** (`reviveRemoved`): ett barn som
  tagits bort får ett nytt id när det läses in från en kopia — annars tog
  synken bort det igen.
- **Förälderns ingrepp följer med** (`parentEdit`): "träna om" och "backa
  årskurs" stämplas och spelas upp på barnets nyaste version i `carryOver`,
  så att ingreppet inte försvinner för att barnet räknade på en annan platta.
- **Framtidsdaterade svar vinner inte** (`lastAnswerAt`): en platta med
  framflyttat datum kan inte skriva över verkliga, senare pass.

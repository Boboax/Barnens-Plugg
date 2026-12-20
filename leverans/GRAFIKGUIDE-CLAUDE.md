# Grafikguide för Claude · Gläntan, kvällslägret och världskartan

Kodunderlag från main ba483d79. Kontrollera aktuell kod innan du börjar. Läs [Tillägg 11](./TILLAGG-11.md) för de 14 gåvornas bildrutor, fästpunkter och korgens klippolygon. Börja med befintliga bilder på en separat arbetsgren. Låt main och live vara orörda.

![Sommarprov med alla gåvor](./gift-shelter-test.jpg)
![Vinterprov med alla gåvor](./gift-shelter-winter-test.jpg)

## 1. Första provet i gläntan

Även en ensam gåva ska se ut att hänga på sin krok eller vila på tyget. Barnet ska kunna upptäcka vad som händer genom att trycka på gåvan.

**Bevara valet i kistan.** I `src/engine/camp.ts` ger `shownGifts(child)` högst fyra valda gåvor, annars de tre senaste. Ett aktivt tomt val ska förbli tomt. Behåll kistan och `CampStations.tsx` som de fungerar i dag. Prova alla 14 samtidigt med lokala testdata. Ett eventuellt byte till automatisk visning av alla intjänade gåvor är ett separat produktbeslut.

**Montera skyddet som en grupp.** I `src/ui/components/camp/CampView.tsx`, ersätt placeringen via `GIFT_SLOTS[i]` med uppslag på gåvans id. Behåll `giftImage`, `playGift`, ljud, beskrivningar och spärrar för interaktion. Använd lägrets befintliga bildhantering. Välj vinterbilden via `season.winter` även under julen. Behåll hela 1536 × 1152-ytan vid WebP-export. Vid bildfel ska den tidigare gåvovyn fortfarande fungera.

I `.camp-stage` motsvarar en vy 100 procent och gläntan börjar vid x = 100 procent. Montaget ger följande startvärden från gläntans lokala (422, 206) och bredd 692 på 1536 × 1024. Justera hela gruppen om lekytan behöver mer plats.

```css
.gift-shelter {
  position: absolute;
  left: 127.474%;
  top: 20.117%;
  width: 45.052%;
  aspect-ratio: 4 / 3;
  pointer-events: none;
}
```

Inuti gruppen blir vänsterkant 100 × X / 1536 %, överkant 100 × Y / 1152 % och bredd 100 × sida / 1536 %. Behåll kvadratisk gåvobild. Nollställ den gamla klassens translate och minsta bildmått. Sätt pointer-events till auto på knapparna.

Vid 768 px vybredd blir vissa bildrutor bara 27 px breda. Separera tryckyta från bildstorlek. Använd en gemensam knapp för närbild om 44 × 44 CSS-px per gåva skulle ge överlapp. Låt horisontella svep rulla scenen. Undvik knappar inuti knappar. I närbild används samma komponent och koordinater med tydlig stängning, Escape och återställt fokus.

### Rita bakifrån och framåt

1. Prova en låg, mjuk markskugga under skyddet om markkanten syns. Kontrollera gräs respektive snö i kvällsljus.
2. Rita det tomma skyddet. Lägg ett svagt varmt sken på träet bakom den röda lyktan och ett svalare bakom spöklyktan. Visa bara skenet när respektive lykta är framme. Använd en radiell gradient med mjuk uttoning.
3. Ge honung, kudde och snäcka var sin smal kontaktskugga på tyget. Börja med 50–65 % av föremålets bredd, 6–9 % av höjden och 20–30 % opacitet. Kontrollera i närbild. Ta bort den generella kraftiga slagskuggan på dessa objekt. Skuggan ligger kvar när föremålet studsar.
4. Rita gåvorna. Krokarnas fästpunkter är lokalt (punktX − X, punktY − Y) i respektive bildruta. Använd dem som rotationscentrum. Kontrollera särskilt seglets mast och banérets tvärstång.
5. Återanvänd samma skyddsbild över bollarna och klipp fram korgens framkant enligt Tillägg 11. I DOM kan polygonen anges i procent med samma omräkning som ovan. Gör lagret dekorativt med tom alt-text och pointer-events none. Kontrollera att bollarna syns bakom kanten även i närbild.
6. Låt husdjur framför skyddet ligga över korgen. Prova `CHASE_PATH` vid (134,68) och `STROLL_SPOTS` vid (160,74). Kontrollera även gran, paket, kälke och snögubbe i `CampSeasonLayer.tsx`. Flytta först skyddet något uppåt vid konflikt. Behåll lekbanor och CAMP_POINTS.

### Finjustera reaktionerna i src/styles/camp.css

| Motiv | Första prov | Kontroll |
|---|---|---|
| Bollar | Ersätt gift-rolls 70 % sidoförflyttning inne i korgen med ett litet hopp på 5–8 % av sidan och en lätt vridning | Ingen boll rullar genom grannen eller över kanten |
| Vindspel och banér | Prova +4°, −3°, +1°, vila under 1,4 s vid tryck | Fästpunkten ligger kvar på kroken |
| Lyktor | Öka ljuset på träet och låt det klinga av under en sekund | Detaljerna i lyktan förblir synliga |
| Fjäril | Låt den göra en kort båge åt vänster och tillbaka. Den sitter redan nära överkanten | Kontrollera att gift-flutter ryms i scenen |
| Hyllföremål | Litet lyft med mjuk landning på samma punkt | Föremålet vilar på tyget efteråt |

Börja med reaktioner på tryck. Om scenen känns stilla, prova en svag vindpust i ett föremål åt gången. Respektera props.still, camp-still och prefers-reduced-motion. Ge stilla återkoppling med ljus eller markering. Pausa utanför synlig vy.

## 2. Grafik att beställa efter provet

Följande är förslag på nya filer. Beställ bara det som löser ett synligt problem. Bifoga skärmbild i faktisk storlek, referensbild, ankare och tänkt placering.

| Prioritet | Motiv och föreslagen fil | Metod och syfte |
|---|---|---|
| 1 | Mönsterfjäril, gift-monster-fjaril-wings.png, 1024 × 256 | Utgå från befintlig fjäril. Fyra lika 256-rutor med öppna, halvslutna, nästan slutna och halvöppna vingar. Samma kropp, antenner, färgteckning och centrum. Visa originalet i vila. Spela remsan under flygturen så att den flaxar. |
| 2 | Små tuvor och snökanter, camp-ground-grass.png och camp-ground-snow.png, vardera 1024 × 256 | Fyra fristående fläckar per remsa, transparent alfa. Prova en låg fläck vid vardera stolpfoten om marken ser påklistrad ut. Spara mitten fri. Återanvänd sparsamt vid andra markföremål i lägret. |
| 3 | Banérduk eller vindspelsdelar | Endast om närbilden avslöjar stel rörelse. Dela banéret i fast stång och separat tyg med samma 256 × 256-yta. För vindspel kan en fast överdel och hängande delar ha egna vridpunkter. Ta bort motsvarande hela originalbild när delarna visas. |
| 4 | En lokal förändring på rikeskartan | Välj en redan målad detalj i en värld, exempelvis ett fönster som tänds. Beställ ett transparent utsnitt i kartans originalskala med exakt x, y, bredd och höjd. Visa bara vid ett befintligt framsteg. Kontrollera läsbarheten innan fler världar beställs. |

Alla nya motiv ska följa originalens penselföring, färger och ljusriktning. Leverera transparent PNG utan inbakad markskugga för rörliga objekt. Exportera WebP med alfa till appen. Kontrollera kanter på mörk respektive ljus bakgrund och mät storleken efter export.

## 3. Kvällslägret och världskartan

**Kvällslägret.** Prova först samma princip på skattkistan. Låt skuggan ligga fast när locket öppnas och ett kort varmt sken falla på marken vid öppningen. Kontrollera om ljus redan är målat i bilden innan en effekt läggs till. Använd befintligt väder och säsongslager. Undvik ytterligare helskärmsfilter.

**Rikeskartan.** I `src/ui/components/RealmMap.tsx` finns redan riket.webp, moln, dimma, AmbientLife, väg och noder. Prova en lokal förändring under dimma, väg och knappar. Förankra den i kartbildens koordinater, följ samma skalning och beskärning. Låt den vara dold i oupptäckta områden. Om barnets nästa mål blir svårare att hitta, minska först kontrasten på den nya detaljen. Avstå från fler partiklar i första provet.

**Den enskilda världens bana.** I `src/ui/screens/Home.tsx` rullar noderna horisontellt över en bakgrund med cover. Koppla en eventuell markering till nodens behållare så att den följer scrollningen. Undvik att lägga detaljer som måste träffa en nod i den beskurna bakgrunden.

## 4. Granska innan leverans

- Jämför samma utsnitt före och efter med 0, 1, 4 och 14 gåvor. Använd 14 enbart i lokal testvy. Kontrollera även bortval, ny ordning och omladdning.
- Prova sommar, vinter och jul på liggande iPad-storlek och smal mobil. Granska helvy och närbild, särskilt krokarnas fästen, kudden och korgkanten.
- Prova svep, gåvotryck, husdjurens lek, kista, snögubbe och paus. Kontrollera att dekorativa lager aldrig fångar tryck och att hjälpen fungerar utan rörelse.
- Kör relevanta tester och bygge. Kontrollera bildbudgeten, att bara rätt årstid laddas och att rullningen förblir jämn. Redovisa vad som faktiskt testats respektive återstår på fysisk enhet.
- Visa jämförelsebilder och en kort rekommendation innan fler bilder beställs. Ändra inte matematik, progression, belöningar, sparformat eller live i detta grafikprov.

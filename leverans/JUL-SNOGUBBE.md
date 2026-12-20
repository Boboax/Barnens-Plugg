# Jul och vinter i Räknarnas rike

## Uppdrag till Claude

Hämta grafiken från Boboax/Barnens-Plugg på grafik/leverans, under leverans/. Bygg i separat preview. Låt main, live, befintliga demofiler, matematik, belöningar, timers och progression vara orörda. Merga inget. Visa resultatet för Bo.

Här finns färdiga bilder, en körbar tomteflygning och en fristående demo. Kopplingen till spelet, datumstyrning, interaktioner och profilsparande återstår. Använd befintlig säsongskalender. Datum och placeringar nedan är förslag där kalendern saknar regler.

## Tomten under HELA julperioden

Öppna jul-demo.html lokalt med julflyg.js, holiday-santa-sleigh.png och season-christmas.png i samma mapp. Demon visar bara flygningen och upprepar snabbt. I spelet laddas julflyg.js en gång. Montera följande element när jultemat är aktivt, även före och efter julafton. Ta bort det när lägret stängs eller temat byts.

    <jul-flyg src="leverans/holiday-santa-sleigh.png"></jul-flyg>

Anpassa src till publicerad mapp. Använd en relativt positionerad förälder i samma 3:1-koordinater som hela panoramat. Följ kameran och bakgrundens beskärning. Lägg elementet under förgrund och knappar. Utelämna demo-attributet i spelet.

Tomten och de två renarna rör sig som en sammanhållen illustration med lätt lutning, höjdvariation och ett avklingande guldspår. Inga separata benrörelser. En tur tar 12 sekunder från vänster till höger förbi månen. Sedan tre minuters paus. Dold flik avbryter och återkomst startar om. Vid minskad rörelse avstår komponenten från flygning. Den tar inga tryck.

## Bygg snögubben hela vintern

Visa även utanför jul i season-winter.png. Börja med en liten tryckyta i den öppna snön, gärna till höger. Första trycket lägger snowman-base.png, andra lägger till snowman-torso.png med knappar och kvistar, tredje lägger till snowman-head.png. Behåll tidigare lager. Ge bara den nya snöbollen en liten studs och snöpuff. Visa sedan valen. Tryck igen för att ändra.

Alla nio lager har transparent bildyta 768 × 1024. Samma storlek och origo, ingen trimning. Rita ovanpå kroppen i denna ordning, ett val per rad.

| Val | Första alternativ | Andra alternativ |
|---|---|---|
| Halsduk | snowman-red.png | snowman-green.png |
| Huvudbonad | snowman-hat.png | snowman-beanie.png |
| Näsa | snowman-carrot.png | snowman-rednose.png |

Visa första alternativen som startval. Spara steg 0–3 och val per barn via befintlig profilmekanism med bakåtkompatibla standardvärden. Dölj utanför vintern och bevara valen. Ändra inga befintliga sparvärden. Inga poäng eller köp.

## Övrig grafik och föreslagen användning

- Använd season-christmas.png under jul och season-winter.png resten av vintern, med fall-snow.png för diskret snö.
- holiday-sled.png är en separat träkälke för hela vintern. Placera i snön nära tältet.
- holiday-christmas-tree.png är den pyntade granen. Vid foten väljs en av holiday-gifts-1.png, holiday-gifts-2.png och holiday-gifts-3.png. Visa ett paket i början av julperioden, två från 13 december och tre från 24 december till julperiodens slut. Öka bredden med antalet. Den blå holiday-present.png hör till annat firande.
- holiday-advent-1.png till holiday-advent-4.png visar samma ljusstake med ett till fyra tända ljus. Byt hela bilden varje adventssöndag. Fjärde advent är söndagen före 25 december. Räkna bakåt veckovis, använd svensk lokal kalender och behåll fyra ljus resten av julen.
- holiday-lucia.png med lussekatter används 13 december. Håll isär från adventsljusstaken.
- holiday-gingerbread.png är ett pepparkakshus med upplysta fönster nära tältet.
- holiday-reindeer.png är en fristående ren. Låt den ibland kika fram bakom en gran i skogsbrynet och försvinna igen. Använd mask eller förgrund så att den står på marken.
- Behåll julflygningen om en annan högtid överlappar julen. Undvik att stapla alla dekorationer på samma plats.

## Kontroll i preview

Prova samtliga åtta snögubbar, omladdning mitt i bygget, profilbyte, iPad och mobil i båda riktningar. Testa adventsskiften, Lucia, dagarna före och efter julafton, nyår och vanlig vinter. Kontrollera att skatter, husdjur och andra tryckytor är fria, att inga dubbla flygningar startar och att minskad rörelse respekteras. Visa vad som faktiskt integrerats och lista eventuella avvikelser.

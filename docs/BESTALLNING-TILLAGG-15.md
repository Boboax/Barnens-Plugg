# Grafikbeställning · Tillägg 15 (dec 2026) — Riket förändras i alla världar

**Status: LEVERERAD och inbyggd 2026-12-22** (alla 12). Tre rutor blev andra än beställningens: Delningsbron är bredare så att fästena står på klippan, Procentspöket är flyttat från kristallen, och runplattorna är spegelvända längs stigens krök. Rätt rutor står i `src/domain/map-changes.ts`. Dokumentet är hela beställningen och går att läsa för sig. Det är fortsättningen på Tillägg 13, där Urtalens dal fick blommor och en bro.

## Uppdraget i korthet

**12 bilder**, två för var och en av de sex världar som är kvar. Den ena visas när barnet hittat världens gåva, den andra när världsbossen är besegrad. I dag markeras det med små runda märken.

Bossen kommer tillbaka som vän: draken flyger fritt, björnen delar med sig av kakan. Ingen boss på kartan får se arg, ledsen eller skrämmande ut.

| # | Filnamn | Mått | Visas när |
| --- | --- | --- | --- |
| 1 | `riket-skogen-eldflugor.png` | 800×800, transparent | Barnet har hittat världsgåvan Eldflugornas gångertavla |
| 2 | `riket-skogen-drake.png` | 800×600, transparent | Barnet har besegrat Tabelldraken |
| 3 | `riket-brak-bro.png` | 972×420, transparent | Barnet har hittat världsgåvan Delningsbron |
| 4 | `riket-brak-bjorn.png` | 800×720, transparent | Barnet har besegrat Bråkbjörnen |
| 5 | `riket-monster-runplattor.png` | 800×400, transparent | Barnet har hittat världsgåvan Gläntans runplattor |
| 6 | `riket-monster-orm.png` | 800×720, transparent | Barnet har besegrat Mönsterormen |
| 7 | `riket-former-kristallstig.png` | 800×400, transparent | Barnet har hittat världsgåvan Kristallstigen |
| 8 | `riket-former-jatte.png` | 800×800, transparent | Barnet har besegrat Stenjätten Kant |
| 9 | `riket-diagram-fyr.png` | 800×1200, transparent | Barnet har hittat världsgåvan Stapelfyren |
| 10 | `riket-diagram-blackfisk.png` | 800×640, transparent | Barnet har besegrat bläckfisken Plottrig |
| 11 | `riket-samband-kristall.png` | 800×800, transparent | Barnet har hittat världsgåvan Sambandets kristallfrö |
| 12 | `riket-samband-spoke.png` | 800×960, transparent | Barnet har besegrat Procentspöket |

**Ordning:** börja med 3, 4, 9 och 10 (Bråkdrakens klippa och Diagramöarna) och visa dem för föräldern. Fungerar de målas resten.

## Så visas de i appen

- Första gången barnet öppnar kartan efteråt tonar bilden fram med ett mjukt sken och Pi säger en rad. Sedan ligger den kvar. **Skenet gör appen; måla inget.**
- Bilden läggs ovanpå `riket-v2.webp` (2048×1118) i rutan som anges för varje bild. Rutorna är uppmätta i fem iPad-format så att varken ringar, namnskyltar eller Pi täcker dem.
- På en iPad blir de flesta bilder bara 35–90 punkter breda. Måla därför få, stora och tydliga former; små detaljer försvinner.

## Regler

1. **Lösa föremål, inte ommålad karta.** Måla bara det nya. Inget vatten, inga berg eller träd ur kartan ska följa med.
2. **Den röda ramen i utsnittet visar bara platsen.** Den får inte synas i bilden.
3. **Samma ljus och perspektiv som kartan:** dagsljus, lätt snett uppifrån.
4. **Underkanten** ska sluta i mjuka, oregelbundna former där föremålet står på mark eller i vatten, aldrig i en rak avskuren kant.
5. **Antal räknas.** Det här är en matteapp: står det sex plattor ska det vara exakt sex. Räkna efter i den färdiga bilden.
6. **Fyll bildytan:** föremålet ska gå nästan ända ut till kanterna, med högst 3 % luft, annars blir det för litet på kartan. Inget får vara avskuret.
7. **Kanter:** kontrollera mot både mörk och ljus bakgrund — inga ljusa kantlinjer.
8. **Leverans:** committa PNG-filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference images in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes. Transparent background (PNG with alpha), no ground shadow, no text, no letters, no digits, no frame, no border. The red rectangle in the attached map crop only shows where the image will be placed: never paint the rectangle or anything from the map.
```

### 1. `riket-skogen-eldflugor.png` — 800×800

Tabellernas djupa skog. Ruta på kartan: **x 764–904, y 444–584**. Eldflugorna svävar framför trädkronorna i skogsbrynet. Runorna i kartan får gärna synas emellan.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-skogen-eldflugor.webp`

```
Four small groups of glowing golden fireflies hovering in the air, placed in a loose square with clear empty space between the groups. EXACTLY three fireflies in every group, twelve in total, all the same size. Each firefly is large, round and simple, with a warm golden glow and tiny wings, readable when the whole image is shown only 50 pixels wide. Thin soft trails of golden light drift between the groups. Paint only the fireflies and their light: no trees, no leaves, no background glow filling the image.
```

### 2. `riket-skogen-drake.png` — 800×600

Tabellernas djupa skog. Ruta på kartan: **x 852–1028, y 24–156**. Draken flyger fritt på himlen ovanför bergen. Den behöver alltså inget fäste i marken.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-skogen-drake.webp` samt bossen `public/art/boss/tabelldraken.webp`

```
The green dragon from the attached character image, now friendly and free, gliding happily through the sky with wide open wings, seen from the side and slightly below, flying towards the LEFT. Same colours, scales and horns as in the reference, relaxed smile, eyes open. The whole body, both wings and the tail are inside the image. Simple strong silhouette with a slightly lighter edge light so that it stands out against a blue sky. Paint only the dragon: no treasure, no smoke, no clouds.
```

### 3. `riket-brak-bro.png` — 972×420

Bråkdrakens klippa. Ruta på kartan: **x 566–728, y 359–429**. Bron går från klippan till vänster till klippan till höger, tvärs över vattnet precis ovanför fallet. **Den måste nå land på båda sidor**: den förra bron hamnade fel för att platsen bara följde en strand.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-brak-bro.webp`

```
A golden arched bridge crossing open water from one rocky shore to the other, seen slightly from above in the same perspective as the attached map. It fills the whole width of the image: the left foot stands in the LOWER LEFT corner and the right foot in the LOWER RIGHT corner, each ending in a small rough stone foundation with a soft irregular lower edge. The bridge is built of EXACTLY eight equally wide golden sections, clearly separated by darker joints. Low simple railing. The open space under the arch is transparent. Paint only the bridge and its two stone foundations: no water, no waterfall, no mountains.
```

### 4. `riket-brak-bjorn.png` — 800×720

Bråkdrakens klippa. Ruta på kartan: **x 784–914, y 262–379**. Björnen sitter på snöfältet; älven syns bakom.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-brak-bjorn.webp` samt bossen `public/art/boss/brakbjorren.webp`

```
The brown bear from the attached character image, now friendly, sitting on the ground and smiling, seen from the front and slightly above. In front of the bear lies one large round golden cake cut into EXACTLY four equal quarters; the bear holds out one of the quarters towards the viewer, so three quarters remain on the plate. No shield, no weapon, no belts. The bear sits at the bottom centre of the image; a little soft snow around its paws hides the lower edge in an irregular shape. Large simple shapes that read clearly at 45 pixels wide. Paint only the bear, the cake and the little snow.
```

### 5. `riket-monster-runplattor.png` — 800×400

Den gömda algoritmens glänta. Ruta på kartan: **x 1226–1346, y 720–780**. Plattorna följer stigen som går från skogskanten till vänster ut mot sanden till höger.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-monster-runplattor.webp`

```
A row of EXACTLY six round flat stepping stones lying on the ground, seen slightly from above so that they look like flattened ovals, forming a gentle S-curve from the left edge to the right edge of the image. The stones alternate strictly in a repeating pattern: turquoise glowing spiral, violet glowing circle, turquoise glowing spiral, violet glowing circle, turquoise glowing spiral, violet glowing circle. All stones have the same size. Small tufts of grass at the lower edges make them sit in the ground. Paint only the stones and the small tufts: no path, no trees, no crystals.
```

### 6. `riket-monster-orm.png` — 800×720

Den gömda algoritmens glänta. Ruta på kartan: **x 1145–1265, y 549–657**. Ormen ligger på gräset vid den grå stenen, till vänster om det stora trädet.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-monster-orm.webp` samt bossen `public/art/boss/monsterormen.webp`

```
The purple and turquoise snake from the attached character image, now calm and friendly, resting in a neat spiral coil on the ground with its head raised and a gentle smile, looking towards the viewer. Normal kind round eyes, not spiral eyes. Its body has a clear repeating pattern of bands: purple, turquoise, purple, turquoise. The coil sits at the bottom centre of the image, with a few small grass tufts in front that hide the lower edge in an irregular shape. A slightly lighter edge light so that it stands out against a dark forest. Paint only the snake and the tufts.
```

### 7. `riket-former-kristallstig.png` — 800×400

Pyramidernas öken. Ruta på kartan: **x 1720–1844, y 554–616**. Kristallerna ligger över linjerna i sanden. De ska täcka det mesta av dem, så att ritningen ser ut att ha blivit en stig.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-former-kristallstig.webp`

```
A short path of EXACTLY six flat glowing crystal tiles lying on the ground, seen slightly from above, winding gently from the LOWER LEFT to the UPPER RIGHT of the image. The tiles are clear geometric shapes that fit together edge to edge: triangle, square, hexagon, triangle, square, hexagon, in turquoise, amber and rose. A little loose sand along the outer edges in soft irregular shapes. Large simple shapes that read clearly when shown only 45 pixels wide. Paint only the tiles and the little sand: no desert, no pyramids, no stone slabs.
```

### 8. `riket-former-jatte.png` — 800×800

Pyramidernas öken. Ruta på kartan: **x 1862–1992, y 508–638**. Jätten sitter på den stora stenplattan. Kaktusen bakom får gärna skymmas.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-former-jatte.webp` samt bossen `public/art/boss/stenjatten.webp`

```
The stone giant from the attached character image, now friendly, sitting comfortably with its legs forward and one hand raised in a greeting, seen from the front and slightly above. Same mossy grey blocks, turquoise eyes and turquoise crystal in the chest, warm smile. It sits at the bottom centre of the image and fills most of the height. The underside is flat and irregular, as if resting on a stone slab. Warm sunlight from the upper left. Paint only the giant: no slab, no loose stones, no symbols in the air.
```

### 9. `riket-diagram-fyr.png` — 800×1200

Diagramöarna. Ruta på kartan: **x 1650–1750, y 180–330**. Fyren står på ett eget litet skär ute i öppet vatten, mellan öarna och havsavgrunden.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-diagram-fyr.webp`

```
A small friendly lighthouse standing on its own little rocky islet in the sea, seen slightly from above in the same perspective as the attached map. The tower is built of EXACTLY five stacked blocks of equal height, like a bar in a bar chart, in clear colours from the bottom: blue, turquoise, yellow, orange, coral. On top a glass lantern room with a warm glowing light. The islet is low, rocky and a little green, at the bottom of the image, surrounded by a thin irregular ring of white foam that fades out to transparent. Paint only the lighthouse, the islet and the foam: no sea, no light beams, no boats.
```

### 10. `riket-diagram-blackfisk.png` — 800×640

Diagramöarna. Ruta på kartan: **x 1258–1378, y 130–226**. Bläckfisken ligger i viken mellan stranden och öarna.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-diagram-blackfisk.webp` samt bossen `public/art/boss/plottrig.webp`

```
The turquoise and violet octopus from the attached character image, now friendly, peeking up out of the sea and waving with two raised arms, with a big happy smile and normal kind round eyes, not spiral eyes. Only the head and upper arms are above the surface. The lower edge ends in soft irregular white foam and ripples that fade out to transparent. A slightly lighter edge light so that it stands out against blue water. Large simple shapes that read clearly at 45 pixels wide. Paint only the octopus and the foam: no sea, no papers, no charts, no dice, no ink.
```

### 11. `riket-samband-kristall.png` — 800×800

Sambandsgrottan. Ruta på kartan: **x 1792–1908, y 826–942**. Kristallerna växer på grottgolvet i högra delen av grottan.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-15-samband-kristall.webp`

```
EXACTLY three golden glowing crystals growing side by side from one small rocky base, seen slightly from above. The middle one is twice as tall as the left one, and the right one is twice as tall as the middle one: a clear staircase of doubling. Warm gold and white light, so that they stand out from the turquoise and violet crystals in the attached map. The rocky base is at the bottom centre with a soft irregular lower edge. Paint only the three crystals and their base: no cave, no mushrooms, no other crystals.
```

### 12. `riket-samband-spoke.png` — 800×960

Sambandsgrottan. Ruta på kartan: **x 1868–1978, y 728–860**. Spöket svävar vid grottans högra kant. Bergväggen bakom är ljusbrun, så spöket behöver tydlig färg.

Bifoga: `public/art/riket-v2.webp`, utsnittet `docs/referens/tillagg-15-samband-spoke.webp` samt bossen `public/art/boss/procentspoket.webp`

```
A small friendly ghost based on the attached character image: same flowing hood and swirling robe, but with a soft round kind face, happy eyes and a shy smile. NO skull, NO bones, nothing scary. It floats and waves with one hand. Clear blue-violet colour with a bright edge light, mostly opaque so that it reads well against light brown rock. The robe ends in soft swirls that fade out to transparent before the lower edge. Paint only the ghost: no symbols, no percent signs, no smoke.
```

## Efter leveransen (för Claude)

- Räkna antalen, granska mot ljus och mörk bakgrund, konvertera till webp.
- Lägg till raderna i `src/domain/map-changes.ts` (rutan, gåvans id, alt-text och Pis rad). Gåvornas id: `skogen-eldflugebo`, `skogen-relik`, `brak-bron`, `brak-relik`, `monster-runplattor`, `monster-relik`, `former-kristallstig`, `former-relik`, `diagram-fyr`, `diagram-relik`, `samband-kristallfro`, `samband-relik`.
- De runda märkena försvinner då av sig själva för världarna (`isPaintedOnMap`).
- Kontrollera i närbild att foten står på mark, att bron når båda stränderna och att ingen ring, skylt eller Pi täcks, i 1024×768, 768×1024, 820×1180, 1180×820 och 1366×1024.
- Relikernas `effect`-texter i `world-gifts.ts` säger "Bossreliken visas på kartan": skriv om dem till vad som faktiskt syns.
- Bilderna väger i installationen (7,8 av 10 MB använt dec 2026): sikta på högst 40 kB per bild.

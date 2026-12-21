# Grafikbeställning · Tillägg 13 (dec 2026) — Riket förändras

**Status: LEVERERAD och inbyggd dec 2026** (`src/domain/map-changes.ts`). Blommorna visas något mindre än rutan nedan, x 397–547, y 459–571: i full storlek hängde de ut över älven. Bron ligger inte i rutan nedan utan över Tiofloden, x 462–570, y 535–636: den beställda platsen följde bara stranden. Dokumentet är hela beställningen och går att läsa för sig.

## Uppdraget i korthet

Rikeskartan ska förändras när barnet kommit vidare, i stället för att få små runda märken. Vi börjar med ett prov i en värld, Urtalens dal: **2 bilder**. Fungerar de i spelet beställs de andra sex världarna (12 bilder) efteråt — inte nu.

| # | Filnamn | Mått | Visas när |
| --- | --- | --- | --- |
| 1 | `riket-talens-dal-blommor.png` | 800×600, transparent | Barnet har hittat världsgåvan Talsprångens blomfrö |
| 2 | `riket-talens-dal-bro.png` | 640×600, transparent | Barnet har besegrat världsbossen Växlartrollet, som vaktade Tioflodens bro |

## Så visas de i appen

- Första gången barnet öppnar kartan efteråt tonar bilden fram med ett mjukt sken och Pi säger en rad. Sedan ligger den bara kvar. **Skenet gör appen; måla inget.**
- Bilden läggs ovanpå `riket-v2.webp` (2048×1118) i rutan nedan. Rutorna är uppmätta i fem skärmformat (740–1366 px bred karta) så att varken ringar, namnskyltar eller Pi täcker dem.
- På en iPad blir rutorna bara 60–100 px breda. Måla därför få, stora och tydliga former; små detaljer försvinner.

## Regler

1. **Lösa föremål, inte ommålad karta.** Måla bara det nya. Inget gräs, vatten, inga stenar eller träd ur kartan ska följa med i bilden.
2. **Samma ljus och perspektiv som kartan:** dagsljus, lätt snett uppifrån.
3. **Underkanten** ska sluta i mjuka, oregelbundna former så att föremålet ser förankrat ut, aldrig en rak avskuren kant.
4. **Kanter:** kontrollera mot både mörk och ljus bakgrund — inga ljusa kantlinjer.
5. **Leverans:** committa PNG-filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference images in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes. Transparent background (PNG with alpha), no ground shadow, no text, no frame, no border.
```

### 1. `riket-talens-dal-blommor.png` — 800×600

Ruta på kartan: **x 378–578, y 440–590**. De höga blommorna ska stå till höger, framför den mörka granskogen; till vänster bara låga blommor, så att talstenarna 6, 3, 5 och 3 fortfarande går att läsa.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-13-dalen-blommor.webp` (röd ram = rutan)

```
Magical flowers that have just sprung up in the valley of the attached map; they will be placed exactly inside the red rectangle of the attached crop. On the RIGHT third of the image: three tall, sturdy fantasy flowers with large round blossoms in warm golden yellow, coral and white, with thick green stems and a few big leaves, reaching almost to the top of the image. From there a loose drift of low flowers in the same colours runs along the BOTTOM edge towards the left, no higher than a fifth of the image. The upper left two thirds of the image stay completely transparent. Large simple shapes that read clearly when shown only 100 pixels wide. Paint only the flowers: no grass field, no stones, no trees, no sky, no digits.
```

### 2. `riket-talens-dal-bro.png` — 640×600

Ruta på kartan: **x 112–240, y 770–890**. Bron går från klipporna på stranden nere till vänster upp till stenkajen till höger, över vattnet.

Bifoga: `public/art/riket-v2.webp` och utsnittet `docs/referens/tillagg-13-dalen-bro.webp` (röd ram = rutan)

```
A small, sturdy arched wooden footbridge with stone ends, seen slightly from above in the same perspective as the attached map; it will be placed exactly inside the red rectangle of the attached crop. It rises from the rocky shore at the LOWER LEFT corner of the image to the stone quay at the UPPER RIGHT edge, spanning open water. Exactly ten broad planks, a simple railing and one warm glowing lantern at each end. It looks freshly opened and welcoming. Large simple shapes that read clearly when shown only 60 pixels wide. Paint only the bridge and its two lanterns: no water, no shore, no quay, no ship, no characters.
```

## Efter leveransen (för Claude)

- Konvertera till webp, lägg i `public/art/`, prova i 1024×768, 768×1024 och 390×844.
- De runda gåvo- och relikmärkena tas bort för de världar som fått målade förändringar.
- Nytt VALFRITT fält på barnet för vilka förändringar som redan visats (godkänt av föräldern). Ingen ny belöning: bilderna styrs av `worldGifts` och `conqueredWorlds` som redan finns.
- Minskad rörelse: ingen intoning, bara Pis rad.

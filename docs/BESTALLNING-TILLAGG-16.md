# Grafikbeställning · Tillägg 16 (dec 2026) — Årsväktarna och räknematerialet

**Status: LEVERERAD och inbyggd 2026-12-22, bild 1–19.** Dessutom kom fem färgade tiostavar (turkos, korall, grön, lila, blå) som används i stället för nr 15, i fast ordning från vänster. Bild 20–24 (Hoppbäcken) målas INTE nu: de väntar på att barnen har provat leken. Dokumentet är hela beställningen och går att läsa för sig.

## Uppdraget i korthet

Två saker i appen är fortfarande ritade i kod och sticker ut bland målade bilder. Flera oberoende granskare har pekat på dem.

**Del A: de sju årsväktarna** (14 bilder). Striden mot årets väktare är det största ett barn gör på ett läsår, men väktaren är en enkel figur med lysande ögon. Världsbossarna är målade.

**Del B: räknematerialet** (5 bilder nu, 5 som väntar). Tiostavar och ental är kontorsblå och rosa rutor, och stenen i lägrets kurragömma är en ritad form.

| # | Filnamn | Mått | Visas när |
| --- | --- | --- | --- |
| 1–2 | `gryningsvakten.png`, `gryningsvakten-bugar.png` | 1000×1200, transparent | Striden efter förskoleklass |
| 3–4 | `stigvakten.png`, `stigvakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 1 |
| 5–6 | `brovakten.png`, `brovakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 2 |
| 7–8 | `portvakten.png`, `portvakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 3 |
| 9–10 | `tornvakten.png`, `tornvakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 4 |
| 11–12 | `stjarnvakten.png`, `stjarnvakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 5 |
| 13–14 | `kronvakten.png`, `kronvakten-bugar.png` | 1000×1200, transparent | Striden efter årskurs 6 |
| 15 | `mattestav-tio.png` | 160×1200, transparent | Tiotal i uppgifter och filmer |
| 16 | `mattestav-ett.png` | 240×240, transparent | Ental |
| 17 | `matteplatta-hundra.png` | 1200×1200, transparent | Hundratal |
| 18 | `sak-boll.png` | 512×512, transparent | Räkneuppgifter med bollar |
| 19 | `lager-mossesten.png` | 1000×560, transparent | Kurragömma i lägret |
| 20 | `backsten.png` | 512×400, transparent | Provet Hoppbäcken: stenen barnet hoppar på |
| 21 | `backsten-lera.png` | 512×400, transparent | Provet Hoppbäcken: lerig sten |
| 22 | `backen.png` | 2048×1400, täckande | Provet Hoppbäcken: vattnet stenarna ligger i |
| 23–24 | `trollet-sover.png`, `trollet-vaknar.png` | 1000×1000, transparent | Provet Hoppbäcken |

**Ordning:** börja med 5, 6 (Brovakten), 15 och 16 och visa dem för föräldern. Fungerar de målas de övriga väktarna och sedan 17–19. Bild 20–24 väntar.

## Regler

1. **En väktare är en uråldrig, vänlig beskyddare**, inte ett monster. Sträng men aldrig otäck: ett barn på sex år ska vilja möta den igen. Inget vapen riktat mot betraktaren.
2. **Vänd mot vänster.** I striden står väktaren till höger och tittar mot barnets hjälte, som bossarna gör.
3. **Fötterna längst ner**, högst 2 % luft under dem, och figuren cirka 96 % av bildens höjd. Annars svävar den eller ser liten ut.
4. **Samma skala och plats i båda poserna**, så att bytet inte hoppar.
5. **Ingen text, inga siffror, inga runor.** Skölden bär en symbol.
6. **Antal räknas.** En tiostav har exakt tio delar, en hundraplatta exakt tio gånger tio. Räkna efter i den färdiga bilden.
7. **Kanter:** kontrollera mot både mörk och ljus bakgrund — inga ljusa kantlinjer.
8. **Leverans:** committa PNG-filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference images in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes. Transparent background (PNG with alpha), no ground shadow, no text, no letters, no digits, no runes, no frame, no border.
```

## Del A: väktarna

Bifoga alltid `public/art/boss/vaxlartrollet.webp` och `public/art/boss/stenjatten.webp` (stil och skala) och arenan som står vid väktaren (färg och ljus).

Gemensam prompt, där `[VÄKTARE]` byts mot raden i tabellen:

```
Full body character, standing, turned three quarters to the LEFT, feet at the very bottom of the image. An ancient, kind and dignified guardian spirit: tall, wearing a long hooded cloak over simple ornate armour, with a visible warm face, calm glowing eyes and a hint of a smile. Holds a large round shield in front of the body. Seven guardians will form one family: same height, same cloak cut, same shield shape. This one: [VÄKTARE]
```

Den andra bilden görs ur den första:

```
The same guardian as in the attached image, same size and same position, now making a deep respectful bow towards the LEFT with a proud warm smile, the shield lowered to its side and one hand on the heart. Same colours, same light, feet in exactly the same place.
```

| Väktare | Arena att bifoga | `[VÄKTARE]` |
| --- | --- | --- |
| Gryningsvakten | `public/art/arena/formernas-berg.webp` | `The Guardian of Dawn. Golden yellow and cream cloak, the shield shows a rising sun. Small, round and gentle, the youngest of the family, soft morning light on the face.` |
| Stigvakten | `public/art/arena/multiplikationsskogen.webp` | `The Guardian of the Path. Moss green cloak with leaves and fern along the hem, the shield shows a winding path. Wooden armour, a walking staff on the back.` |
| Brovakten | `public/art/arena/talens-dal.webp` | `The Guardian of the Bridge. River blue cloak, armour of grey river stone, the shield shows an arched bridge. A little water mist around the hem.` |
| Portvakten | `public/art/arena/monsterskogen.webp` | `The Guardian of the Gate. Deep violet cloak, armour like old iron-bound oak doors, the shield shows an arched gate. A large ring of keys at the belt.` |
| Tornvakten | `public/art/arena/brakberget.webp` | `The Guardian of the Tower. Burnt orange cloak, armour of layered copper, the shield shows a tall tower. A small spyglass at the belt.` |
| Stjärnvakten | `public/art/arena/sambandsgrottan.webp` | `The Guardian of the Stars. Midnight blue cloak whose inside looks like a night sky, silver armour, the shield shows one large star.` |
| Kronvakten | `public/art/arena/diagramoarna.webp` | `The Guardian of the Crown. White and gold cloak, the shield shows a crown. The oldest and most magnificent of the family, a thin golden circlet over the hood.` |

## Del B: räknematerialet

Bifoga `public/art/tex/wood.webp`, `public/art/tex/stone.webp` och en räknebild ur `public/art/objekt/` (stilen på föremål barnen redan räknar).

### 15. `mattestav-tio.png` — 160×1200

```
One vertical counting rod carved from warm light wood, seen straight from the front, perfectly upright, filling the image from top to bottom. It consists of EXACTLY ten equal square blocks stacked on top of each other, clearly separated by nine dark carved grooves. Rounded corners, a soft highlight on the left side of every block. Flat front view, no perspective.
```

### 16. `mattestav-ett.png` — 240×240

```
One single square wooden cube, the same wood, colour and light as one block of the attached counting rod, seen straight from the front, filling the image. Rounded corners. Flat front view, no perspective.
```

### 17. `matteplatta-hundra.png` — 1200×1200

```
One square wooden board made of EXACTLY ten columns and ten rows of equal square blocks, one hundred in total, the same wood and light as the attached counting rod, clearly separated by dark carved grooves. Seen straight from the front, filling the image. Flat front view, no perspective.
```

### 18. `sak-boll.png` — 512×512

```
One old fashioned leather play ball in red and cream panels, round and simple, painted like the attached counting objects, filling the image. Readable when shown only 32 pixels wide.
```

### 19. `lager-mossesten.png` — 1000×560

Bifoga även `public/art/camp/evening-camp-wide.webp`.

```
One large low boulder covered with soft moss and a few tiny ferns, seen straight from the front, wide enough for a small animal to hide behind. Evening light with a warm glow from the left. The lower edge ends in soft irregular grass tufts.
```

### 20 och 21. `backsten.png`, `backsten-lera.png` — 512×400

```
One flat round stepping stone in a stream, seen slightly from above, pale grey with a large empty smooth top where a number will be placed. A thin irregular ring of water foam around the lower edge that fades out to transparent.
```

```
The same stepping stone as in the attached image, same size and position, now covered with glossy brown mud that drips over the edges. The top is still an even, dark brown surface where a light number will be placed.
```

### 22. `backen.png` — 2048×1400, täckande

Bifoga `public/art/world/talens-dal.webp`.

```
A wide calm forest stream seen from slightly above, filling almost the whole image, with low green banks only along the upper and lower edges. Soft clear blue green water with gentle ripples, no stones, no bridge, no animals, no strong contrasts, because numbered stones will be placed on top. Daylight.
```

### 23 och 24. `trollet-sover.png`, `trollet-vaknar.png` — 1000×1000

Bifoga `public/art/boss/vaxlartrollet.webp`.

```
The troll from the attached character image, curled up sitting and sleeping peacefully with closed eyes and a small smile, arms around the knees. Friendly and cosy, nothing scary. Sits at the bottom centre of the image.
```

```
The same troll in the same place and size, now awake, stretching and laughing with surprise, both arms in the air. Friendly.
```

## Efter leveransen (för Claude)

- Räkna delarna i 15 och 17, granska mot ljus och mörk bakgrund, konvertera till webp.
- Väktarna läggs i `public/art/boss/` och ersätter figuren i `GuardianFigure`; sköldens runa och `hue` behövs då inte längre.
- Material: `Tiobas` i `TaskVisualView.tsx` och motsvarande i `lessons/visuals.tsx`. Ordet i ledtrådarna är "stavar", så det kan stå kvar.
- `lager-mossesten` hör till lägret (`public/art/camp`, eget tak); resten väger i installationen. Där är 8,2 av 10 MB använt och Tillägg 15 tar upp till 0,5: sikta på högst 55 kB per väktarbild och 15 kB per föremål.

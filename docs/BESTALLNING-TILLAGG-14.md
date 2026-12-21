# Grafikbeställning · Tillägg 14 (dec 2026) — Flickor som hjältar

**Status: LEVERERAD i sin helhet (36 bilder) och inbyggd dec 2026.** Stridsposerna skalades upp cirka 10 % och sattes på bildens nederkant vid inläggningen, EN skala per hjälte, så att flickorna är lika långa som pojkarna och inte svävar. Dokumentet är hela beställningen och går att läsa för sig.

## Varför

Alla tre hjältar i appen är pojkar. Nu tillkommer tre flickor, lika modiga, lika rustade och med samma anfall som de tre som finns. De ska kännas som hjältar i egen rätt, inte som varianter av pojkarna — därför har de egna namn, egna färger och egen utrustning.

| Nyckel i filnamn | Namn i appen | Utrustning | Återanvänder anfallsbild |
| --- | --- | --- | --- |
| `skoldmo` | Sköldmö | svärd och rund sköld | `proj-svardsvag` |
| `spejare` | Spejare | båge | `proj-pil` |
| `magiker` | Magiker (har glasögon) | stav och magi | `proj-trollkula` |

## Två omgångar

- **Omgång 1 — 3 bilder:** en helfigur per hjälte. Föräldern godkänner utseendet INNAN något mer målas; allt annat bygger på helfiguren.
- **Omgång 2 — 33 bilder:** porträtt (3), stridsposer (12) och mantlar (18). En hjälte läggs in i appen först när alla hennes 12 bilder finns, så leverera gärna en hjälte i taget.

## Regler för alla bilder

1. **Påhittade barn.** Figurerna får inte likna någon verklig person och inte någon känd film- eller spelfigur.
2. **Samma stil för alla tre.** Dagens tre hjältar skiljer sig åt i stil. Använd **bågskytten** som stilförebild för alla tre flickorna: mjukt målad, inga hårda svarta konturer.
3. **Barnens ålder och proportioner** som dagens hjältar, cirka 8–9 år. Praktiska kläder för äventyr: hel rustning eller jacka, byxor och kängor. Ingen smink, inga klackar, ingen bar mage.
4. **Samma figur i varje bild:** ansikte, hår, färger och utrustning identiska med hennes helfigur från omgång 1. **Magikern har alltid sina runda mässingsglasögon på sig**, i alla 12 bilder.
5. **Stridsposerna** visar henne vänd snett åt HÖGER (bossen står till höger). Samma skala i alla fyra; fötterna nära bildens nederkant på samma höjd; inget avskuret.
6. **Ingen markskugga, ingen text, inga siffror.** Kontrollera kanterna mot mörk och ljus bakgrund.
7. **Leverans:** committa PNG-filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference images in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes. Transparent background (PNG with alpha), no ground shadow, no text, no frame, no border. The whole figure is visible with a little empty space around it. One single character per image.
```

---

## Omgång 1 — helfigurer

### 1. `skoldmo.png` — 1024×1536

Sköldmö, helfigur till spelarvalet och lägret.

Bifoga: `public/art/hero/bagskytt.webp` (stil och skala) och `public/art/hero/riddare.webp` (samma sorts hjälte: hållning och hur stor utrustningen är)

```
A new original hero: a brave girl of about nine with fair freckled skin, blue-grey eyes and long blonde hair in two thick braids. She wears practical bronze-and-steel armour — breastplate, shoulder guards, knee guards — over a forest-green tunic and brown trousers, sturdy leather boots, and a brown belt with a small pouch. She carries a one-handed steel sword and a ROUND shield, deep green with a bronze rim and an inlaid EIGHT-pointed star made of two overlapping squares, one rotated 45 degrees (never a six-pointed star). Full body, standing upright and facing the viewer, confident and friendly, same age, body proportions and framing as the attached heroes. She is an equal of the attached heroes, not a costume variant: her own face, hair, colours and equipment. An invented character who does not resemble any real person or known film or game character.
```

### 1b. `skoldmo.png` igen — ny sköld, allt annat oförändrat

Den levererade skölden har en sexuddig stjärna av två trianglar. Det är davidsstjärnan, en religiös symbol som inte hör hemma som mönster på en figur i spelet. Rätta den INNAN omgång 2, annars följer den med i tolv bilder. Samma filnamn, ersätter den gamla.

Bifoga: den levererade `leverans/skoldmo.png`

```
Use the attached picture as the exact model: same girl, same face, hair, clothes, pose, size, position and lighting. Change only one thing — the emblem on the round shield. Replace the six-pointed star with an EIGHT-pointed star made of two overlapping squares, one rotated 45 degrees, inlaid in the same bronze on the same deep green, with a small round bronze boss in the centre. No triangles forming a six-pointed star anywhere. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 2. `spejare.png` — 1024×1536

Spejare, helfigur till spelarvalet och lägret.

Bifoga: `public/art/hero/bagskytt.webp` (stil och skala) och `public/art/hero/bagskytt.webp` (samma sorts hjälte: hållning och hur stor utrustningen är)

```
A new original hero: a sharp-eyed girl of about nine with light olive skin, dark almond-shaped eyes and straight black hair in a high ponytail. She wears a mustard-yellow hooded scout jacket with quilted leather shoulder pads, dark-blue trousers, knee guards, laced leather boots, and a belt with a small brass compass and a rolled-up map. She carries a curved wooden bow with sky-blue wrappings and a quiver of arrows on her back. Full body, standing upright and facing the viewer, confident and friendly, same age, body proportions and framing as the attached heroes. She is an equal of the attached heroes, not a costume variant: her own face, hair, colours and equipment. An invented character who does not resemble any real person or known film or game character.
```

### 3. `magiker.png` — 1024×1536

Magiker, helfigur till spelarvalet och lägret.

Bifoga: `public/art/hero/bagskytt.webp` (stil och skala) och `public/art/hero/trollkarl.webp` (samma sorts hjälte: hållning och hur stor utrustningen är)

```
A new original hero: a curious girl of about eight with fair freckled skin, green eyes behind round brass glasses, and a big cloud of curly copper-red hair. She wears a knee-length plum-purple wizard coat with teal lining and gold embroidered circles, triangles and stars, grey trousers and sturdy boots, and a belt with a small thick book. She carries a wooden staff topped with a glowing teal crystal. Full body, standing upright and facing the viewer, confident and friendly, same age, body proportions and framing as the attached heroes. She is an equal of the attached heroes, not a costume variant: her own face, hair, colours and equipment. An invented character who does not resemble any real person or known film or game character.
```

---

## Omgång 2 — först när omgång 1 är godkänd

### Sköldmö

#### 4. `skoldmo-portratt.png` — 1024×1280

Bifoga: hennes godkända helfigur `skoldmo.png` och `public/art/hero/bagskytt-portratt.webp` (beskärning)

```
Head-and-shoulders portrait of exactly the same girl as in the attached full-body picture: same face, hair, clothes and colours. Friendly, confident look at the viewer. Same cropping as the attached portrait: the bust ends in a soft rounded shape at chest height. The face is large and centred so it reads well inside a small round frame.
```

#### 5. `skoldmo-idle.png` — 1024×1024 (vila)

Bifoga: `skoldmo.png` och `public/art/hero/poses/riddare-idle.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (sword and shield). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, standing in a relaxed but ready battle stance, sword held low, round shield in front of her side. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 6. `skoldmo-attack.png` — 1024×1024 (anfall)

Bifoga: `skoldmo.png` och `public/art/hero/poses/riddare-attack.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (sword and shield). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, swinging her sword forward to the right, sword arm fully extended, shield held close. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 7. `skoldmo-block.png` — 1024×1024 (försvar)

Bifoga: `skoldmo.png` och `public/art/hero/poses/riddare-block.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (sword and shield). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, crouching low behind her raised round shield, eyes looking over the rim, sword held back. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 8. `skoldmo-victory.png` — 1024×1024 (seger)

Bifoga: `skoldmo.png` och `public/art/hero/poses/riddare-victory.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (sword and shield). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, standing tall, one fist raised in joy, sword lowered, shield at her side, big smile. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 9–14. Sex mantlar — 768×1024 vardera

Bifoga: `skoldmo.png`. Samma prompt sex gånger; byt bara ut `[CLOAK]` mot texten i tabellen.

| # | Filnamn | `[CLOAK]` |
| --- | --- | --- |
| 9 | `mantle-skoldmo-starlight.png` | deep violet with a pale gold hem and a few tiny embroidered stars |
| 10 | `mantle-skoldmo-sunset.png` | warm rust red with a golden hem, fading slightly towards orange at the bottom |
| 11 | `mantle-skoldmo-moss.png` | forest green with a light leaf-green hem and a small embroidered lily pad |
| 12 | `mantle-skoldmo-dune.png` | sand brown with a pale gold hem and a small embroidered fox tail |
| 13 | `mantle-skoldmo-reef.png` | sea teal with a coral-pink hem and a small embroidered wave |
| 14 | `mantle-skoldmo-crystal.png` | dusky violet with a turquoise hem and a small embroidered crystal |

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: [CLOAK]. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### Spejare

#### 15. `spejare-portratt.png` — 1024×1280

Bifoga: hennes godkända helfigur `spejare.png` och `public/art/hero/bagskytt-portratt.webp` (beskärning)

```
Head-and-shoulders portrait of exactly the same girl as in the attached full-body picture: same face, hair, clothes and colours. Friendly, confident look at the viewer. Same cropping as the attached portrait: the bust ends in a soft rounded shape at chest height. The face is large and centred so it reads well inside a small round frame.
```

#### 16. `spejare-idle.png` — 1024×1024 (vila)

Bifoga: `spejare.png` och `public/art/hero/poses/bagskytt-idle.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (bow). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, standing in a relaxed but ready battle stance, bow held low with an arrow resting on the string. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 17. `spejare-attack.png` — 1024×1024 (anfall)

Bifoga: `spejare.png` och `public/art/hero/poses/bagskytt-attack.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (bow). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, just having released an arrow to the right, bow arm fully extended, the other hand back by her cheek; the arrow itself is NOT in the picture. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 18. `spejare-block.png` — 1024×1024 (försvar)

Bifoga: `spejare.png` och `public/art/hero/poses/bagskytt-block.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (bow). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, leaning back with the bow held across her body as protection and the free hand raised, focused. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 19. `spejare-victory.png` — 1024×1024 (seger)

Bifoga: `spejare.png` och `public/art/hero/poses/bagskytt-victory.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (bow). Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, standing tall, bow raised high in one hand, the other fist clenched in joy, big smile. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 20–25. Sex mantlar — 768×1024 vardera

Bifoga: `spejare.png`. Samma prompt sex gånger; byt bara ut `[CLOAK]` mot texten i tabellen.

| # | Filnamn | `[CLOAK]` |
| --- | --- | --- |
| 20 | `mantle-spejare-starlight.png` | deep violet with a pale gold hem and a few tiny embroidered stars |
| 21 | `mantle-spejare-sunset.png` | warm rust red with a golden hem, fading slightly towards orange at the bottom |
| 22 | `mantle-spejare-moss.png` | forest green with a light leaf-green hem and a small embroidered lily pad |
| 23 | `mantle-spejare-dune.png` | sand brown with a pale gold hem and a small embroidered fox tail |
| 24 | `mantle-spejare-reef.png` | sea teal with a coral-pink hem and a small embroidered wave |
| 25 | `mantle-spejare-crystal.png` | dusky violet with a turquoise hem and a small embroidered crystal |

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: [CLOAK]. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### Magiker

#### 26. `magiker-portratt.png` — 1024×1280

Bifoga: hennes godkända helfigur `magiker.png` och `public/art/hero/bagskytt-portratt.webp` (beskärning)

```
Head-and-shoulders portrait of exactly the same girl as in the attached full-body picture: same face, hair, clothes and colours. She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Friendly, confident look at the viewer. Same cropping as the attached portrait: the bust ends in a soft rounded shape at chest height. The face is large and centred so it reads well inside a small round frame.
```

#### 27. `magiker-idle.png` — 1024×1024 (vila)

Bifoga: `magiker.png` och `public/art/hero/poses/trollkarl-idle.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (staff and magic). She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, standing in a relaxed but ready battle stance, staff held in one hand with its foot near the ground. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 28. `magiker-attack.png` — 1024×1024 (anfall)

Bifoga: `magiker.png` och `public/art/hero/poses/trollkarl-attack.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (staff and magic). She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, thrusting her open hand forward to the right with a small swirl of teal magic at her fingertips, staff in the other hand, coat swinging. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 29. `magiker-block.png` — 1024×1024 (försvar)

Bifoga: `magiker.png` och `public/art/hero/poses/trollkarl-block.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (staff and magic). She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, one palm raised to the right holding up a transparent round teal shield of light with geometric lines, braced legs. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 30. `magiker-victory.png` — 1024×1024 (seger)

Bifoga: `magiker.png` och `public/art/hero/poses/trollkarl-victory.webp` (hållning, skala och fotplacering)

```
Exactly the same girl as in the attached full-body picture: same face, hair, clothes, colours and equipment (staff and magic). She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Full body, turned three-quarters to the RIGHT towards an enemy outside the picture, staff raised high with the crystal shining, the other fist clenched in joy, big laugh. Same scale, framing and foot position as the attached pose reference. Brave and friendly, never angry or hurt.
```

#### 31–36. Sex mantlar — 768×1024 vardera

Bifoga: `magiker.png`. Samma prompt sex gånger; byt bara ut `[CLOAK]` mot texten i tabellen.

| # | Filnamn | `[CLOAK]` |
| --- | --- | --- |
| 31 | `mantle-magiker-starlight.png` | deep violet with a pale gold hem and a few tiny embroidered stars |
| 32 | `mantle-magiker-sunset.png` | warm rust red with a golden hem, fading slightly towards orange at the bottom |
| 33 | `mantle-magiker-moss.png` | forest green with a light leaf-green hem and a small embroidered lily pad |
| 34 | `mantle-magiker-dune.png` | sand brown with a pale gold hem and a small embroidered fox tail |
| 35 | `mantle-magiker-reef.png` | sea teal with a coral-pink hem and a small embroidered wave |
| 36 | `mantle-magiker-crystal.png` | dusky violet with a turquoise hem and a small embroidered crystal |

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: [CLOAK]. Everything else identical to the attached picture. She always wears her round brass glasses, clearly visible, with both eyes showing through the lenses. Transparent background, no ground shadow, no text, no frame.
```

---

## Efter leveransen (för Claude)

- Webp enligt dagens mått: helfigur 640 px hög, porträtt 360, poser 512×512, mantlar 800. Lägg i `public/art/hero/`, `hero/poses/` och `camp/mantles/`.
- Lägg till nyckeln i `HeroKind` (`domain/types.ts`) och en rad i `domain/heroes.ts`. Testet `art-consistency.test.ts` kräver då alla 12 bilder och anfallet.
- Uppskattad storlek utifrån dagens hjältar: cirka 1 MB i installationen och 2 MB i lägret. Båda ryms i bildbudgeten.
- Prova strid i bredd och stående, spelarvalet med tre barn, porträttet i ringen och mantlarna i lägret.

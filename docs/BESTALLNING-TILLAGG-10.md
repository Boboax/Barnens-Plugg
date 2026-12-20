# Grafikbeställning · Tillägg 10 (dec 2026) — Årstider och högtider i kvällslägret

**Status: EJ BESTÄLLD.** Det här dokumentet är hela beställningen och går att läsa för sig.

## Uppdraget i korthet

Måla **10 bilder** så att kvällslägret följer året: snö på vintern, löv på hösten, blommor på våren, och en sak som dyker upp vid jul, lucia, midsommar, påsk och i slutet av oktober. Inget köps och inget är en belöning — lägret ser bara ut som årstiden.

| Del | Vad | Bilder | Prioritet |
| --- | --- | --- | --- |
| A | Årstider | 5 | 1 — vintern först (`season-winter.png`, `fall-snow.png`) |
| B | Högtider | 5 | 2 — julgranen och lucia först |

## Regler för alla bilder

1. **Stil:** börja varje bild med stil-prompten nedan, följd av bildens egen prompt. Där bildens prompt säger något annat än stil-prompten (lager med många små motiv) gäller bildens prompt.
2. **Referenser:** bifoga de referensbilder som står under bilden och jämför resultatet sida vid sida med dem.
3. **Format:** PNG med transparent bakgrund (alfa). Mått och filnamn exakt som angivet.
4. **Årstidslagren (del A, de tre första)** ska passa EXAKT över lägerbilden: samma storlek och beskärning, bara det nya målat, allt annat helt genomskinligt. Lägg lagret över lägerbilden och kontrollera att snön ligger på tälttaket och inte bredvid. Går det inte att få lagret att passa: leverera i stället hela lägerbilden ommålad för årstiden (3072×1024, inte transparent, samma tält, eld, sjö och kista på samma platser) och skriv det i leveransen.
5. **Inget i bilden utöver motivet:** ingen text, ingen ram, ingen markskugga, ingen ljusskiva bakom.
6. **Leverans:** committa filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference image exactly in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes, soft rim light from the left (warm campfire glow) and a faint cool moonlight from the right. Always: transparent background (PNG with alpha), no ground shadow, no text, no frame, no border, the whole figure visible with a little empty space around it, one single subject per image. Keep every character's colours, markings and accessories identical to its reference image.
```

## Checklista (10 filer)

| # | Del | Filnamn | Mått |
| --- | --- | --- | --- |
| 1 | A | `season-winter.png` | 3072×1024 |
| 2 | A | `season-autumn.png` | 3072×1024 |
| 3 | A | `season-spring.png` | 3072×1024 |
| 4 | A | `fall-snow.png` | 1024×1024 |
| 5 | A | `fall-leaves.png` | 1024×1024 |
| 6 | B | `holiday-christmas-tree.png` | 768×1024 |
| 7 | B | `holiday-lucia.png` | 640×640 |
| 8 | B | `holiday-midsummer-pole.png` | 768×1024 |
| 9 | B | `holiday-easter.png` | 640×640 |
| 10 | B | `holiday-pumpkin.png` | 640×640 |

## Del A · Årstider (lager över lägret)

### 1. `season-winter.png` — 3072×1024

Vinter (december–februari). Genomskinligt lager över hela lägret.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Make a transparent overlay for the attached camp panorama, exactly the same size and framing (3072×1024). Paint ONLY the things described below, placed so they fit the attached picture precisely (on the tent roof, the ground, the stones, the tree branches where they are in the picture). Everything else must be fully transparent — do not repaint the scene, the sky, the tent, the lake or any object. Same soft painterly style and the same lighting as the attached picture: warm campfire glow from the left half, cool moonlight elsewhere. No characters, no animals, no text, no frame. Winter: a soft layer of fresh snow on the big tent roof, on top of the stones and logs, on the tree roots and along the far edges of the grass; thin patches of snow on the open grass with plenty of green still showing through in the middle (objects are placed there); a little frost on the ferns; snow on the fallen tree and the jetty in the right half. The area around the campfire stays free of snow.
```

### 2. `season-autumn.png` — 3072×1024

Höst (september–november). Genomskinligt lager.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Make a transparent overlay for the attached camp panorama, exactly the same size and framing (3072×1024). Paint ONLY the things described below, placed so they fit the attached picture precisely (on the tent roof, the ground, the stones, the tree branches where they are in the picture). Everything else must be fully transparent — do not repaint the scene, the sky, the tent, the lake or any object. Same soft painterly style and the same lighting as the attached picture: warm campfire glow from the left half, cool moonlight elsewhere. No characters, no animals, no text, no frame. Autumn: scattered fallen leaves in warm yellow, orange and russet lying on the grass, gathered a little thicker along the edges, around the tree roots and by the stones; a few leaves on the tent roof and on the fallen tree; some branches at the top edge with yellow and orange leaves. Keep the middle of the grass mostly clear (objects are placed there).
```

### 3. `season-spring.png` — 3072×1024

Vår (mars–maj). Genomskinligt lager.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Make a transparent overlay for the attached camp panorama, exactly the same size and framing (3072×1024). Paint ONLY the things described below, placed so they fit the attached picture precisely (on the tent roof, the ground, the stones, the tree branches where they are in the picture). Everything else must be fully transparent — do not repaint the scene, the sky, the tent, the lake or any object. Same soft painterly style and the same lighting as the attached picture: warm campfire glow from the left half, cool moonlight elsewhere. No characters, no animals, no text, no frame. Spring: small clusters of wild flowers along the edges of the grass, around the tree roots and by the stones — white wood anemones, blue hepatica, yellow coltsfoot — and a few fresh light-green shoots on the nearest branches at the top edge. Keep the middle of the grass clear (objects are placed there).
```

### 4. `fall-snow.png` — 1024×1024

Fallande snö. Ska gå att upprepa sömlöst åt alla håll (kakel).

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
A seamless, tileable transparent texture of softly falling snowflakes: about forty small soft white flakes of three different sizes, evenly spread, slightly blurred as if drifting, with the same cool moonlit tone as the attached picture. The texture must repeat seamlessly on all four edges. Only the flakes. Transparent background, no text, no frame.
```

### 5. `fall-leaves.png` — 1024×1024

Fallande löv. Ska gå att upprepa sömlöst åt alla håll (kakel).

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
A seamless, tileable transparent texture of a few falling autumn leaves: about twelve small leaves in yellow, orange and russet, each at a different angle as if tumbling, evenly spread with plenty of space between them, same painterly style as the attached picture. The texture must repeat seamlessly on all four edges. Only the leaves. Transparent background, no text, no frame.
```

## Del B · Högtider (saker som ställs fram)

### 6. `holiday-christmas-tree.png` — 768×1024

Jul (hela december). Ställs i gläntan.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Vindsnurran: https://boboax.github.io/Barnens-Plugg/art/camp/items/toy-pinwheel.webp (i repot: `public/art/camp/items/toy-pinwheel.webp`)

```
A small Christmas tree in a wooden tub: a young spruce about as tall as a child, decorated with warm glowing candles-style lights, red apples, straw ornaments and a straw star on top, a little snow on the branches. A standalone object for a children's fantasy camp, same painterly style, same warm wood and brass materials and the same lighting (warm campfire rim light from the left, faint cool moonlight from the right) as the attached treasure chest and pinwheel. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 7. `holiday-lucia.png` — 640×640

Lucia (13 december). Ställs vid elden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Vindsnurran: https://boboax.github.io/Barnens-Plugg/art/camp/items/toy-pinwheel.webp (i repot: `public/art/camp/items/toy-pinwheel.webp`)

```
A low wooden stool with a Lucia crown of lingonberry twigs and five lit white candles lying on it, and beside it a small basket of golden saffron buns shaped like an S with raisins. A standalone object for a children's fantasy camp, same painterly style, same warm wood and brass materials and the same lighting (warm campfire rim light from the left, faint cool moonlight from the right) as the attached treasure chest and pinwheel. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 8. `holiday-midsummer-pole.png` — 768×1024

Midsommar (veckan kring midsommar). Ställs i gläntan.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Vindsnurran: https://boboax.github.io/Barnens-Plugg/art/camp/items/toy-pinwheel.webp (i repot: `public/art/camp/items/toy-pinwheel.webp`)

```
A small Swedish midsummer pole: a wooden cross-shaped pole wrapped in fresh green birch leaves and wild flowers, with two flower wreaths hanging from the crossbar, standing in a little mound of grass. A standalone object for a children's fantasy camp, same painterly style, same warm wood and brass materials and the same lighting (warm campfire rim light from the left, faint cool moonlight from the right) as the attached treasure chest and pinwheel. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 9. `holiday-easter.png` — 640×640

Påsk (påskveckan). Ställs vid elden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Vindsnurran: https://boboax.github.io/Barnens-Plugg/art/camp/items/toy-pinwheel.webp (i repot: `public/art/camp/items/toy-pinwheel.webp`)

```
A clay jug with birch twigs decorated with bright coloured feathers in yellow, pink, purple and green, and three painted eggs lying beside the jug. A standalone object for a children's fantasy camp, same painterly style, same warm wood and brass materials and the same lighting (warm campfire rim light from the left, faint cool moonlight from the right) as the attached treasure chest and pinwheel. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 10. `holiday-pumpkin.png` — 640×640

Höstlykta (sista veckan i oktober). Ställs vid elden. Vänlig, inte läskig.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Vindsnurran: https://boboax.github.io/Barnens-Plugg/art/camp/items/toy-pinwheel.webp (i repot: `public/art/camp/items/toy-pinwheel.webp`)

```
A friendly carved pumpkin lantern with a kind smiling face and a warm candle glowing inside, sitting on a few autumn leaves. Cosy and cheerful, not scary. A standalone object for a children's fantasy camp, same painterly style, same warm wood and brass materials and the same lighting (warm campfire rim light from the left, faint cool moonlight from the right) as the attached treasure chest and pinwheel. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

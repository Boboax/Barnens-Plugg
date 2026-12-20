# Grafikbeställning · Tillägg 10 (dec 2026) — Årstider och högtider i kvällslägret

**Status: LEVERERAD (grenen `grafik/leverans`). Vinter och jul är inlagda; vår, höst och övriga högtider väntar.** Det här dokumentet är hela beställningen och går att läsa för sig.

## Uppdraget i korthet

Måla **10 bilder** så att kvällslägret följer året. Varje årstid får en **egen, helt ommålad lägerbild** (vinter, höst, vår — sommaren är dagens bild), och ovanpå den läggs genomskinliga lager: fallande snö och löv, och en sak som dyker upp vid jul, lucia, midsommar, påsk och i slutet av oktober. Inget köps och inget är en belöning — lägret ser bara ut som årstiden.

| Del | Vad | Bilder | Prioritet |
| --- | --- | --- | --- |
| A | Årstider | 5 | 1 — vintern först (`camp-winter.png`, `fall-snow.png`) |
| B | Högtider | 5 | 2 — julgranen och lucia först |

## Regler för alla bilder

1. **Stil:** börja varje bild med stil-prompten nedan, följd av bildens egen prompt. Där bildens prompt säger något annat än stil-prompten (hela lägerbilder; kakel med många små motiv) gäller bildens prompt.
2. **Referenser:** bifoga de referensbilder som står under bilden och jämför resultatet sida vid sida med dem.
3. **Format:** PNG. De tre lägerbilderna (1–3) är HELA bilder utan genomskinlighet; alla övriga har transparent bakgrund (alfa). Mått och filnamn exakt som angivet.
4. **Lägerbilderna (1–3) är samma plats i ny årstid.** Utgå från den bifogade lägerbilden (bild-till-bild, inte en ny komposition): samma storlek och beskärning, och tältet, elden, stenarna, stockarna, det stora trädet, lyktan, sjön, bryggan, det fallna trädet och bergen på EXAKT samma platser och i samma storlek. Appen ställer saker och figurer på bestämda punkter i bilden, så inget får flytta sig. Mitten av gräset ska vara lugn och fri (där står barnens saker), och det ska fortfarande vara kväll med varmt eldsken till vänster och månljus till höger. Kontrollera genom att växla mellan originalet och den nya bilden: bara årstiden ska ändras.
5. **Inget i bilden utöver motivet:** ingen text, ingen ram, ingen markskugga, ingen ljusskiva bakom.
6. **Leverans:** committa filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference image exactly in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes, soft rim light from the left (warm campfire glow) and a faint cool moonlight from the right. Always: transparent background (PNG with alpha), no ground shadow, no text, no frame, no border, the whole figure visible with a little empty space around it, one single subject per image. Keep every character's colours, markings and accessories identical to its reference image.
```

## Checklista (10 filer)

| # | Del | Filnamn | Mått |
| --- | --- | --- | --- |
| 1 | A | `camp-winter.png` | 3072×1024 (hel bild) |
| 2 | A | `camp-autumn.png` | 3072×1024 (hel bild) |
| 3 | A | `camp-spring.png` | 3072×1024 (hel bild) |
| 4 | A | `fall-snow.png` | 1024×1024 |
| 5 | A | `fall-leaves.png` | 1024×1024 |
| 6 | B | `holiday-christmas-tree.png` | 768×1024 |
| 7 | B | `holiday-lucia.png` | 640×640 |
| 8 | B | `holiday-midsummer-pole.png` | 768×1024 |
| 9 | B | `holiday-easter.png` | 640×640 |
| 10 | B | `holiday-pumpkin.png` | 640×640 |

## Del A · Årstider (ny lägerbild per årstid + fallande lager)

### 1. `camp-winter.png` — 3072×1024 (hel bild)

Vinter (december–februari). Hela lägret ommålat.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Repaint the attached camp panorama as the same place in winter. This is an edit of the attached picture, not a new composition: keep exactly the same size and framing (3072×1024) and keep the tent, the campfire, the stones and logs, the big tree, the lantern post, the lake, the jetty, the fallen tree and the mountains in exactly the same positions and sizes. Same soft painterly style, still evening, same lighting: warm campfire glow in the left half, cool moonlight elsewhere. A full picture with no transparency. No characters, no animals, no text, no frame. Keep the middle of the grass calm and uncluttered (objects are placed there by the app). Winter: fresh snow covering the ground with a few trodden paths and a clear ring of bare ground around the campfire; snow on the tent roof, the stones, the logs, the tree roots, the fallen tree and the jetty; the big tree with bare, snow-dusted branches; snow-covered spruces and mountains; the lake frozen at the edges with moonlight on the ice; a crisp clear starry sky. The snow on the open ground should be a soft blue-grey in the moonlight, not bright white, so that pale objects and name labels placed on it stay readable.
```

### 2. `camp-autumn.png` — 3072×1024 (hel bild)

Höst (september–november). Hela lägret ommålat.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Repaint the attached camp panorama as the same place in autumn. This is an edit of the attached picture, not a new composition: keep exactly the same size and framing (3072×1024) and keep the tent, the campfire, the stones and logs, the big tree, the lantern post, the lake, the jetty, the fallen tree and the mountains in exactly the same positions and sizes. Same soft painterly style, still evening, same lighting: warm campfire glow in the left half, cool moonlight elsewhere. A full picture with no transparency. No characters, no animals, no text, no frame. Keep the middle of the grass calm and uncluttered (objects are placed there by the app). Autumn: the big tree and the deciduous trees in warm yellow, orange and russet; fallen leaves on the grass, gathered thicker along the edges, around the tree roots and by the stones, a few on the tent roof and the fallen tree; the grass slightly faded; a thin evening mist over the lake; a few mushrooms by the tree roots.
```

### 3. `camp-spring.png` — 3072×1024 (hel bild)

Vår (mars–maj). Hela lägret ommålat.

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
Repaint the attached camp panorama as the same place in spring. This is an edit of the attached picture, not a new composition: keep exactly the same size and framing (3072×1024) and keep the tent, the campfire, the stones and logs, the big tree, the lantern post, the lake, the jetty, the fallen tree and the mountains in exactly the same positions and sizes. Same soft painterly style, still evening, same lighting: warm campfire glow in the left half, cool moonlight elsewhere. A full picture with no transparency. No characters, no animals, no text, no frame. Keep the middle of the grass calm and uncluttered (objects are placed there by the app). Spring: fresh light-green grass and new pale-green leaves on the big tree; clusters of wild flowers along the edges of the grass, around the tree roots and by the stones — white wood anemones, blue hepatica, yellow coltsfoot; a last small patch of melting snow in the far shade; a slightly lighter, soft evening sky.
```

### 4. `fall-snow.png` — 1024×1024

Fallande snö, läggs som lager över vinterbilden. Ska gå att upprepa sömlöst åt alla håll (kakel).

Bifoga:
- Lägret (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)

```
A seamless, tileable transparent texture of softly falling snowflakes: about forty small soft white flakes of three different sizes, evenly spread, slightly blurred as if drifting, with the same cool moonlit tone as the attached picture. The texture must repeat seamlessly on all four edges. Only the flakes. Transparent background, no text, no frame.
```

### 5. `fall-leaves.png` — 1024×1024

Fallande löv, läggs som lager över höstbilden. Ska gå att upprepa sömlöst åt alla håll (kakel).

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

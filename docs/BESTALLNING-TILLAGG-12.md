# Grafikbeställning · Tillägg 12 (dec 2026) — Eld, rörelse och förankring

**Status: LEVERERAD (dec 2026), sju av åtta inlagda.** Det här dokumentet är hela beställningen och går att läsa för sig.

Inlagt: elden (`anim/camp-fire-flames`), fjärilens vingslag (`gifts/gift-monster-fjaril-wings`), markfläckarna (gräs under vännernas tält; snö under tält, gran, paket, pepparkakshus och kälke — snön tonas ner i appen, leveransen var ljusare än lägrets snö), kartan (`art/riket-v2.webp`, 533 kB, landmärkena kontrollerade mot regionknapparna — inga koordinater ändrade) och förgrunden i gläntan (ligger under vännerna så att namnskyltar aldrig döljs; pepparkakshuset flyttat ur hörnet).

INTE inlagt: bild 6, stenvalvets sken. Den passar kartan, men regionknappen för Urtalens dal ligger mitt över valvet och täcker skenet helt — den hade inte synts. En ny kartdetalj bör väljas vid ett landmärke som ligger BREDVID en knapp (t.ex. talstenarna till vänster om valvet).

## Uppdraget i korthet

Måla **upp till 8 bilder** som höjer kvaliteten där den grafiska genomgången (dec 2026) hittade synliga brister. De står i prioritetsordning — beställ uppifrån och sluta när det räcker. Grupp A och D ger mest.

| # | Grupp | Filnamn | Mått | Löser |
| --- | --- | --- | --- | --- |
| 1 | A | `camp-fire-flames.png` | 2048×320, transparent, 8 rutor à 256×320 | Lägerelden är en platt kodritad klump mitt i en målad bild |
| 2 | B | `gift-monster-fjaril-wings.png` | 1024×256, transparent, 4 rutor à 256×256 | Fjärilen flyger med stela vingar |
| 3 | C | `camp-ground-grass.png` | 1024×256, transparent, 4 fläckar à 256×256 | Köpta saker och tältet står på gräset utan övergång |
| 4 | C | `camp-ground-snow.png` | 1024×256, transparent, 4 fläckar à 256×256 | Gran, paket, kälke och pepparkakshus står ovanpå snön, inte i den |
| 5 | D | `riket-v2.png` | 2048×1118, ogenomskinlig | Rikeskartan är lågupplöst (1024×559) och tecknad med konturer, resten av appen är målad |
| 6 | D | `riket-detalj-talens-dal.png` | 256×224, transparent | Kartan ändras aldrig när barnet erövrar en värld |
| 7 | E | `camp-glade-foreground.png` | 1536×384, transparent | Gläntans nedre halva är en tom, platt gräsyta utan djup |
| 8 | E | `camp-glade-foreground-winter.png` | 1536×384, transparent | Samma, vinter |

Medvetet INTE beställt: lösa delar till banér, segel och vindspel. De gungar redan trovärdigt kring sina krokar i vindskyddet; fler delar skulle bara ge mer att hålla ordning på.

## Regler för alla bilder

1. **Stil:** börja varje bild med stil-prompten nedan, följd av bildens egen prompt. Där bildens prompt säger något annat än stil-prompten (flera rutor i en bild, ogenomskinlig bakgrund) gäller bildens prompt.
2. **Referenser:** bifoga de referensbilder som står under bilden. Lägg den färdiga bilden över referensen i rätt storlek och jämför sida vid sida: penselföring, färger och ljusriktning ska gå att förväxla med originalet.
3. **Remsor (bild 1–4):** rutorna ligger kant i kant från vänster till höger, alla exakt lika stora, utan linjer eller mellanrum. Motivets fästpunkt (eldens fot, fjärilens kropp) ska ligga på EXAKT samma pixel i varje ruta — annars hoppar bilden när remsan spelas.
4. **Ingen inbakad markskugga** på rörliga saker (eld, fjäril). Markfläckarna (3–4) och förgrunden (7–8) ÄR mark och målas med mjuk, uttonad kant.
5. **Kanter:** kontrollera varje transparent bild mot både mörk och ljus bakgrund — inga ljusa eller mörka kantlinjer.
6. **Inget i bilden utöver motivet:** ingen text, ingen ram, inga figurer.
7. **Leverans:** committa filerna som PNG till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude. Claude gör om dem till webp och mäter bildbudgeten.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference image exactly in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes, soft rim light from the left (warm campfire glow) and a faint cool moonlight from the right. Always: transparent background (PNG with alpha), no ground shadow, no text, no frame, no border, the whole figure visible with a little empty space around it, one single subject per image. Keep every character's colours, markings and accessories identical to its reference image.
```

---

## Grupp A — lägerelden

### 1. `camp-fire-flames.png` — 2048×320, transparent, 8 rutor à 256×320

Elden är lägrets mittpunkt och i dag det enda i scenen som inte är målat: tre runda kodritade former i gult och orange. Remsan spelas som en slinga (ungefär 10 rutor per sekund) ovanpå den målade eldstaden. Stenringen och veden finns redan i bakgrunden — måla BARA lågorna.

Placering i appen: eldens ruta är 8 % av scenens bredd och 13 % av dess höjd, med vänsterkant vid 67 % och överkant vid 47 % av lägerbildens vänstra halva (1536×1024). Lågans fot står mitt i rutans nederkant.

Bifoga:
- Lägret på sommaren (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`) — eldstaden syns till höger om mitten i vänstra halvan
- Lägret på vintern: https://boboax.github.io/Barnens-Plugg/art/camp/season/season-winter.webp (i repot: `public/art/camp/season/season-winter.webp`)
- En skärmbild av dagens eld i faktisk storlek (föräldern bifogar; den ska ERSÄTTAS, inte efterliknas)

```
A sprite strip of a small, friendly campfire flame for an animation loop: ONE image, 2048×320 pixels, containing EIGHT frames side by side, each exactly 256×320 pixels, no lines or gaps between frames. Each frame shows the same cosy campfire flame at a slightly different moment of its flicker, so that playing frames 1 to 8 and then 1 again gives a smooth, natural, endlessly looping fire. Paint ONLY the flames and a few tiny rising sparks: no logs, no stones, no ground, no smoke cloud, no glow halo around it. The base of the flame is centred on the bottom edge of every frame at exactly the same pixel position, about 150 pixels wide; the tips reach at most 280 pixels up and lean gently left and right from frame to frame, never outside the frame. Soft painterly style matching the attached camp picture: a pale warm yellow core, golden orange body, soft red-orange translucent tips, gentle brush texture, soft edges that fade to full transparency — not a cartoon flame with outlines and not a photo. The overall size and brightness stay the same in every frame so the loop does not pulse. Transparent background (PNG with alpha).
```

---

## Grupp B — mönsterfjärilen

### 2. `gift-monster-fjaril-wings.png` — 1024×256, transparent, 4 rutor à 256×256

Mönsterfjärilen sitter på kvisten på vindskyddets tak. När barnet trycker på den flyger den en kort båge och sätter sig igen — i dag med helt stilla vingar. Remsan spelas under flygturen; i vila visas originalbilden.

Bifoga:
- Fjärilen: `public/art/camp/gifts/gift-monster-fjaril.webp` (https://boboax.github.io/Barnens-Plugg/art/camp/gifts/gift-monster-fjaril.webp)
- Vindskyddet, så att storleken blir begriplig: `public/art/camp/gift-shelter.webp`

```
A sprite strip of the attached butterfly flapping its wings: ONE image, 1024×256 pixels, containing FOUR frames side by side, each exactly 256×256 pixels, no lines or gaps between frames. It is the SAME butterfly as in the attached reference in every frame — identical body, antennae, colours and wing pattern, same size, same viewing angle — and the body stays at exactly the same pixel position in every frame. Only the wings change: frame 1 wings fully open (as in the reference), frame 2 wings half closed, frame 3 wings almost closed (seen nearly edge-on, pattern foreshortened), frame 4 wings half open again. Playing 1-2-3-4-1 gives a soft, natural wingbeat. Same soft painterly style and lighting as the reference. No twig, no ground shadow, no motion lines, no text. Transparent background (PNG with alpha).
```

---

## Grupp C — markfläckar

Små bitar av mark som läggs under foten på saker som appen ställer ut, så att de står I gräset eller snön i stället för ovanpå. Används sparsamt: under tältet, julgranen, paketen, kälken, pepparkakshuset och köpta saker — aldrig på öppen yta som dekoration.

### 3. `camp-ground-grass.png` — 1024×256, transparent, 4 fläckar à 256×256

Bifoga:
- Lägret på sommaren (panoramat): `public/art/camp/evening-camp-wide.webp`
- Vindskyddet (titta på gräset vid stolpfötterna — samma sorts övergång): `public/art/camp/gift-shelter.webp`

```
ONE image, 1024×256 pixels, containing FOUR separate small ground patches side by side, each centred in its own 256×256 square, no lines between them. Each patch is a low, wide tuft of evening grass seen slightly from above, as it would gather around the foot of an object standing in the meadow of the attached camp picture: short soft grass blades, a hint of flattened grass in the middle, and in two of the four a few tiny white or violet flowers or a small pebble. Each patch is about 220 pixels wide and at most 90 pixels tall, sitting in the lower half of its square, and its edges fade softly to full transparency all around so it melts into the painted grass beneath. Same colours and evening light as the grass in the attached picture (deep green, cool moonlit highlights). The centre of every patch is calm and low so an object can stand on it. No objects, no shadows of objects, no text. Transparent background (PNG with alpha).
```

### 4. `camp-ground-snow.png` — 1024×256, transparent, 4 fläckar à 256×256

Bifoga:
- Lägret på vintern: `public/art/camp/season/season-winter.webp`
- Vindskyddet på vintern (titta på snön vid stolpfötterna): `public/art/camp/gift-shelter-winter.webp`
- Den färdiga `camp-ground-grass.png` (bild 3), för samma storlek och placering

```
ONE image, 1024×256 pixels, containing FOUR separate small snow patches side by side, each centred in its own 256×256 square, no lines between them. Each patch is a low, soft drift of snow as it gathers around the foot of an object standing in the snowy meadow of the attached winter camp picture: a gentle rim of snow, slightly pressed down in the middle, in two of the four a few dry grass straws poking through. Each patch is about 220 pixels wide and at most 90 pixels tall, sitting in the lower half of its square, same sizes and positions as in the attached grass strip, and its edges fade softly to full transparency. Snow in soft blue-grey moonlight like the attached winter picture — not bright white. No objects, no footprints, no text. Transparent background (PNG with alpha).
```

---

## Grupp D — rikeskartan

### 5. `riket-v2.png` — 2048×1118, ogenomskinlig

Kartan över hela Matteriket är appens äldsta bild. Två brister syns på iPad: den är bara 1024×559 pixlar och blir suddig, och den är tecknad med mörka konturlinjer medan världarna, striderna och lägret är mjukt målade. Beställ en ommålning — INTE en ny karta. Regionknapparna ligger på fasta platser ovanpå bilden, så varje landmärke måste stå kvar på exakt samma ställe.

Bifoga:
- Dagens karta: https://boboax.github.io/Barnens-Plugg/art/riket.webp (i repot: `public/art/riket.webp`)
- Stilreferens, en världsbakgrund: https://boboax.github.io/Barnens-Plugg/art/world/talens-dal.webp (i repot: `public/art/world/talens-dal.webp`)
- Stilreferens, lägret: `public/art/camp/evening-camp-wide.webp`

```
Repaint the attached fantasy map at twice the resolution: 2048×1118 pixels. This is an edit of that picture, not a new composition — every landmark stays in exactly the same position and at the same size relative to the frame: the green valley with numbered standing stones and the stone arch on the left, the snowy mountains and glacier with the river and two waterfalls, the dark spruce forest, the dark rune forest with the dragon skeleton in the middle, the harbour with sailing ships and the islands at the top right, the desert with pyramids and stone tablets on the right, the two crystal caves along the bottom, the airships in the sky, and the parchment border. Change ONLY the rendering: replace the inked comic-style outlines and flat cel shading with the soft painterly style of the attached style references — no dark outlines, soft brushwork, gentle gradients, rich but calm colours, a little atmospheric haze between near and far. Keep it bright and readable as a map seen from above at an angle; keep large calm areas (round buttons and labels will be placed on top of each region). No text, no labels, no numbers other than the ones carved on the standing stones, no characters. Opaque image, no transparency.
```

### 6. `riket-detalj-talens-dal.png` — 256×224, transparent

En enda lokal förändring på kartan: stenvalvet i Urtalens dal börjar lysa när barnet har erövrat världen. Den läggs under dimma, väg och knappar och visas aldrig i oupptäckta trakter. Fungerar den, beställs en detalj per värld senare — inte nu.

Beställ den i SAMMA chatt som bild 5, direkt efter, så att den passar den nya kartan. Utsnittet motsvarar i `riket-v2.png` (2048×1118) rutan med övre vänstra hörnet vid **x = 176, y = 416**, bredd **256**, höjd **224** (i dagens karta 1024×559: x = 88, y = 208, bredd 128, höjd 112).

Bifoga:
- Den färdiga `riket-v2.png` (bild 5)
- Ett utsnitt ur den: rutan ovan (föräldern eller Claude klipper ut det)

```
A small transparent overlay for the attached map, 256×224 pixels, matching the attached crop pixel for pixel: it will be placed exactly on top of that crop. Paint ONLY a soft magical light inside the stone arch and its glow on the stones and grass right next to it: a warm golden-white shimmer filling the opening of the arch, a few tiny sparkles, and a gentle warm light spilling onto the nearest standing stones and the ground. Everything else in the image is fully transparent — do not repaint the arch, the stones or the grass themselves. Same soft painterly style as the map. The light is calm and modest: it should read as "this place has woken up", not as a bright beacon that competes with buttons placed nearby. No text. Transparent background (PNG with alpha).
```

---

## Grupp E — gläntans förgrund (valfritt, prova sist)

Gläntan har sedan vindskyddet kom en tydlig mittpunkt, men bildens nedre halva är en jämn yta. En låg förgrundsremsa längs nederkanten ger djup: vännerna kan gå BAKOM en ormbunke. Risken är röra — därför låg, gles och bara i kanterna. Beställ först när A–D är inne och gläntan fortfarande känns platt.

Remsan läggs längst ner i gläntan (lägerbildens högra halva, 1536 bred) och täcker de nedersta 384 pixlarna. Mitten måste vara nästan tom: där står kälken och pepparkakshuset, och där leker vännerna.

### 7. `camp-glade-foreground.png` — 1536×384, transparent

Bifoga:
- Lägret på sommaren (panoramat): `public/art/camp/evening-camp-wide.webp` — titta på förgrunden vid elden i vänstra halvan (ormbunkar, mossiga stenar, blommor): samma sorts växter
- En skärmbild av gläntan med vindskyddet (föräldern bifogar)

```
A wide transparent foreground strip, 1536×384 pixels, to be laid along the bottom edge of the right half (the glade) of the attached camp picture. Paint a few plants and stones that are CLOSER to the viewer than everything else in the scene: in the bottom-left corner a cluster of ferns and a mossy stone reaching at most 300 pixels up; in the bottom-right corner a smaller cluster of ferns with a few white and violet flowers reaching at most 240 pixels up; between them, along the very bottom edge only, a few scattered low grass tufts no taller than 60 pixels. The middle 60 percent of the strip is otherwise EMPTY and fully transparent. Slightly darker and a little softer than the middle ground (they are near and in evening shadow), with a cool moonlit rim, exactly the plant types and brushwork of the foreground near the campfire in the attached picture. The plants are cut off by the bottom edge of the image as if they continue below it. No animals, no objects, no text. Transparent background (PNG with alpha).
```

### 8. `camp-glade-foreground-winter.png` — 1536×384, transparent

Bifoga:
- Lägret på vintern: `public/art/camp/season/season-winter.webp`
- Den färdiga `camp-glade-foreground.png` (bild 7)

```
Repaint the attached foreground strip (camp-glade-foreground.png) as the same plants in winter. This is an edit of that picture, not a new composition: exactly the same size and the same shapes in the same positions, the middle still empty and transparent. The ferns are bent under soft caps of snow, the stone has a snow cap, the flowers are gone and the low tufts are small snow-covered straws. Snow in soft blue-grey moonlight like the attached winter camp picture, not bright white. No animals, no objects, no text. Transparent background (PNG with alpha).
```

---

## Så används bilderna i appen (för den som lägger in dem)

- **1 Elden:** ersätter `.camp-fire i` (kodritade lågor) med en bakgrundsremsa som stegas i åtta steg; glöden och gnistorna behålls. Stilla bild (ruta 1) vid pausade rörelser och `prefers-reduced-motion`.
- **2 Fjärilen:** spelas bara under `shelter-arc` i `GiftShelter` (1,8 s), annars originalbilden.
- **3–4 Markfläckar:** en fläck under `.camp-season-item`, `.camp-tent` och `.camp-placed`; kontaktskuggorna från dec 2026 ligger kvar under.
- **5 Kartan:** byts i `RealmMap.tsx`. `REGIONS[].art` ska INTE behöva ändras — jämför gamla och nya kartan överlagrade innan bytet.
- **6 Kartdetaljen:** eget lager under dimman, bara när `conqueredWorlds` innehåller `talens-dal`. Ingen ny belöning, inget nytt sparfält.
- **7–8 Förgrunden:** eget lager överst i `.camp-stage` utan tryckyta (`pointer-events: none`), bara i gläntan.
- Alla läggs som webp. Lägrets bilder hör hemma i `public/art/camp/` (hämtas med lägret, tak 24 MB — i dag 19); kartan ligger i installationen (tak 10 MB — i dag 7,9, den nya kartan får väga högst 600 kB).

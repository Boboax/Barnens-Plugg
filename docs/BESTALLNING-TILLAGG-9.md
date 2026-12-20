# Grafikbeställning · Tillägg 9 (dec 2026) — Kvällslägret

**Status: ALLA 45 BILDER LEVERERADE 20 dec 2026 och inlagda i appen.** Vid inläggningen: mantlarna är beskurna till figuren, tre av trollkarlens mantlar (dune, reef, crystal) fick en vit ljuskant bortrensad ur alfakanalen, och vindsnurrans rutor är linjerade mot den stillastående bilden. Inget är ommålat. Det här dokumentet är hela beställningen och går att läsa för sig: stil, referensbilder, filnamn, mått och en färdig prompt per bild. Inget behöver hämtas från `docs/GRAFIKBESTALLNING.md`.

## Uppdraget i korthet

Måla **45 bilder** till kvällslägret i barnens matteapp, i exakt samma stil som de bilder som redan finns. Varje bild har ett eget avsnitt nedan med filnamn, mått, referensbilder och prompt. Prompten är komplett — ingenting ska fyllas i.

| Del | Vad | Bilder | Prioritet |
| --- | --- | --- | --- |
| A | Tre leksaker med egen lek | 6 | 1 — gör först |
| B | Kristalldrakens godis | 2 | 1 — gör först |
| G | Ett bredare läger att rulla i | 1 | 2 |
| D | Kvällsväder | 3 | 3 |
| E | Öppnad skattkista | 1 | 3 |
| F | Världarnas gåvor som målade saker | 14 | 4 |
| C | Målade mantlar (3 hjältar × 6 mantlar) | 18 | 5 — störst, kan vänta |

## Regler för alla bilder

1. **Stil:** börja varje bild med stil-prompten nedan, följd av bildens egen prompt. Där bildens prompt säger något annat än stil-prompten (effektbilder med flera bubblor, hela scener) gäller bildens prompt.
2. **Referenser:** bifoga de referensbilder som står under bilden. Jämför resultatet sida vid sida med dem — samma penselföring, samma ljus (varmt eldsken från vänster, svalt månljus från höger).
3. **Format:** PNG med transparent bakgrund (alfa), utom de två hela scenerna (`treasure-chest-open.png`, `evening-camp-wide.png`).
4. **Mått och filnamn:** exakt som angivet. Koden letar efter just dessa namn.
5. **Inget i bilden utöver motivet:** ingen text, ingen ram, ingen markskugga, ingen ljusskiva bakom.
6. **Leverans:** committa filerna till mappen `leverans/` på grenen `grafik/leverans` (skapad från `main`) — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.
7. Leverera gärna del för del i prioritetsordning. Skriv vilka filer som ingår i varje omgång.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference image exactly in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes, soft rim light from the left (warm campfire glow) and a faint cool moonlight from the right. Always: transparent background (PNG with alpha), no ground shadow, no text, no frame, no border, the whole figure visible with a little empty space around it, one single subject per image. Keep every character's colours, markings and accessories identical to its reference image.
```

## Referensbilder

- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)
- Honungskakan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treat-fox-honey-cake.webp (i repot: `public/art/camp/items/treat-fox-honey-cake.webp`)
- Lägerbilden: https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp.webp (i repot: `public/art/camp/evening-camp.webp`)
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

## Checklista (45 filer)

| # | Del | Filnamn | Mått |
| --- | --- | --- | --- |
| 1 | A | `toy-bubbles.png` | 640×640 |
| 2 | A | `toy-bubbles-fx.png` | 1024×1024 |
| 3 | A | `toy-pinwheel.png` | 640×640 |
| 4 | A | `toy-pinwheel-spin.png` | 2048×512 |
| 5 | A | `toy-drum.png` | 640×640 |
| 6 | A | `toy-drum-fx.png` | 1024×1024 |
| 7 | B | `treat-dragon-ember-berry.png` | 512×512 |
| 8 | B | `treat-dragon-crystal-candy.png` | 512×512 |
| 9 | G | `evening-camp-wide.png` | 3072×1024 |
| 10 | D | `weather-fireflies.png` | 1536×1024 |
| 11 | D | `weather-northern-lights.png` | 1536×1024 |
| 12 | D | `weather-shooting-star.png` | 1024×512 |
| 13 | E | `treasure-chest-open.png` | 1536×1024 |
| 14 | F | `gift-dalen-sifferboll.png` | 512×512 |
| 15 | F | `gift-dalen-lykta.png` | 512×512 |
| 16 | F | `gift-skogen-drakboll.png` | 512×512 |
| 17 | F | `gift-skogen-baner.png` | 512×512 |
| 18 | F | `gift-brak-honung.png` | 512×512 |
| 19 | F | `gift-brak-snokudde.png` | 512×512 |
| 20 | F | `gift-monster-fjaril.png` | 512×512 |
| 21 | F | `gift-monster-vindspel.png` | 512×512 |
| 22 | F | `gift-former-sandboll.png` | 512×512 |
| 23 | F | `gift-former-stjarntalt.png` | 512×512 |
| 24 | F | `gift-diagram-snacka.png` | 512×512 |
| 25 | F | `gift-diagram-segel.png` | 512×512 |
| 26 | F | `gift-samband-spokboll.png` | 512×512 |
| 27 | F | `gift-samband-spoklykta.png` | 512×512 |
| 28 | C | `mantle-riddare-starlight.png` | 768×1024 |
| 29 | C | `mantle-riddare-sunset.png` | 768×1024 |
| 30 | C | `mantle-riddare-moss.png` | 768×1024 |
| 31 | C | `mantle-riddare-dune.png` | 768×1024 |
| 32 | C | `mantle-riddare-reef.png` | 768×1024 |
| 33 | C | `mantle-riddare-crystal.png` | 768×1024 |
| 34 | C | `mantle-bagskytt-starlight.png` | 768×1024 |
| 35 | C | `mantle-bagskytt-sunset.png` | 768×1024 |
| 36 | C | `mantle-bagskytt-moss.png` | 768×1024 |
| 37 | C | `mantle-bagskytt-dune.png` | 768×1024 |
| 38 | C | `mantle-bagskytt-reef.png` | 768×1024 |
| 39 | C | `mantle-bagskytt-crystal.png` | 768×1024 |
| 40 | C | `mantle-trollkarl-starlight.png` | 768×1024 |
| 41 | C | `mantle-trollkarl-sunset.png` | 768×1024 |
| 42 | C | `mantle-trollkarl-moss.png` | 768×1024 |
| 43 | C | `mantle-trollkarl-dune.png` | 768×1024 |
| 44 | C | `mantle-trollkarl-reef.png` | 768×1024 |
| 45 | C | `mantle-trollkarl-crystal.png` | 768×1024 |

## Del A · Tre leksaker med egen lek

### 1. `toy-bubbles.png` — 640×640

Sak i boden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A small wooden bubble-blower toy for a children's fantasy camp, as a standalone object: a carved wooden bowl with soapy water, a wooden bubble wand with a brass ring resting on its edge, and two soap bubbles just leaving the ring. Same painterly style, warm wood and brass, campfire rim light from the left and faint cool moonlight from the right as the attached treasure chest and play log. Whole object visible, centered with a little empty space around it. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 2. `toy-bubbles-fx.png` — 1024×1024

Effekt som visas över scenen när barnet trycker på såpbubblorna.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A loose cloud of about twelve soap bubbles of different sizes drifting upwards, each with a soft rainbow sheen and a small warm campfire reflection on the left side and a cool moonlight glint on the right. Nothing else in the picture — no wand, no characters, no ground. Soft painterly digital fantasy illustration matching the attached images. Transparent background, no text, no frame.
```

### 3. `toy-pinwheel.png` — 640×640

Sak i boden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A small pinwheel toy stuck in a mossy wooden base, for a children's fantasy camp: four curved paper sails in warm red, gold, teal and cream, a brass pin in the middle, a slim wooden stick. Same painterly style, materials and lighting as the attached treasure chest and play log. Whole object visible, centered. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 4. `toy-pinwheel-spin.png` — 2048×512

Fyra rutor bredvid varandra. Gör `toy-pinwheel.png` först och bifoga den som förlaga.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
Use the attached pinwheel picture as the exact model. One wide image, 2048×512, four equal square frames side by side. Every frame shows the SAME pinwheel, same size, angle, position and lighting — only the sails turn: frame 1 at 0 degrees, frame 2 turned 22 degrees, frame 3 turned 45 degrees, frame 4 turned 67 degrees, with a slight soft motion blur on the sail tips. Transparent background, no shadow, no text, no frame lines.
```

### 5. `toy-drum.png` — 640×640

Sak i boden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A small hand drum for a children's fantasy camp: a round wooden body with a stretched cream drumskin, leather lacing in a zigzag around the side, two short wooden drumsticks with soft felt heads lying across it. Same painterly style, materials and lighting as the attached treasure chest and play log. Seen slightly from above, whole object visible, centered. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 6. `toy-drum-fx.png` — 1024×1024

Effekt som visas över scenen när barnet trycker på trumman.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A playful burst of eight small glowing musical notes and little golden sparkles spreading outwards and upwards from the lower centre of the picture, warm gold and soft teal. Nothing else in the picture. Soft painterly digital fantasy illustration matching the attached images. Transparent background, no text, no frame.
```

## Del B · Kristalldrakens godis

### 7. `treat-dragon-ember-berry.png` — 512×512

Kristalldrakens favoritgodis.

Bifoga:
- Honungskakan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treat-fox-honey-cake.webp (i repot: `public/art/camp/items/treat-fox-honey-cake.webp`)

```
A small cluster of three round glowing ember berries on a short twig — deep red berries with a warm orange glow inside, like tiny friendly lanterns, appetising and not scary, no flames. Soft painterly digital fantasy illustration matching the attached treat image. Centered, transparent background, no ground shadow, no text.
```

### 8. `treat-dragon-crystal-candy.png` — 512×512

Kristalldrakens favoritgodis.

Bifoga:
- Honungskakan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treat-fox-honey-cake.webp (i repot: `public/art/camp/items/treat-fox-honey-cake.webp`)

```
One piece of rock candy shaped like a small faceted crystal on a short wooden stick, translucent violet and turquoise with sugar sparkle, clearly a sweet and not a gemstone. Soft painterly digital fantasy illustration matching the attached treat image. Centered, transparent background, no ground shadow, no text.
```

## Del G · Ett bredare läger att rulla i

### 9. `evening-camp-wide.png` — 3072×1024

Hel scen, INTE transparent bakgrund — stryk "transparent background" och "one single subject" ur stil-prompten för den här bilden. Vänstra halvan ska vara dagens lägerbild oförändrad.

Bifoga:
- Lägerbilden: https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp.webp (i repot: `public/art/camp/evening-camp.webp`)

```
Extend the attached camp painting to the right into one seamless panorama, 3072×1024. The LEFT half (the first 1536 pixels) must be the attached picture unchanged: same tent, campfire, lake, chest, lanterns, same style and lighting. The RIGHT half continues the same clearing: the grass opens into a second, quieter glade by the lake shore with a small wooden jetty in the background, a fallen mossy tree along the back, and one more lantern post at the far right edge. Keep a wide area of open, evenly lit grass in the lower two thirds of the right half — empty, with nothing on it — because objects will be placed there. Same evening sky continuing to the right, same warm campfire light fading with distance and cool moonlight taking over. No characters, no animals, no text, no frame, no visible seam between the halves.
```

## Del D · Kvällsväder

### 10. `weather-fireflies.png` — 1536×1024

Genomskinligt lager som läggs över lägerbilden.

Bifoga:
- Lägerbilden: https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp.webp (i repot: `public/art/camp/evening-camp.webp`)

```
A transparent overlay for the attached camp scene, same size and framing: about thirty small warm yellow-green fireflies with soft glows scattered over the lower two thirds, denser near the edges, none in the exact centre. Only the fireflies — no background, no scenery. Transparent background, no text.
```

### 11. `weather-northern-lights.png` — 1536×1024

Genomskinligt lager som läggs över lägerbilden.

Bifoga:
- Lägerbilden: https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp.webp (i repot: `public/art/camp/evening-camp.webp`)

```
A transparent overlay for the attached camp scene, same size and framing: soft green and violet northern lights in gentle ribbons across the top third only, fading to fully transparent downwards. Only the lights — no background, no scenery. Transparent background, no text.
```

### 12. `weather-shooting-star.png` — 1024×512

Genomskinligt lager som läggs över lägerbilden.

Bifoga:
- Lägerbilden: https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp.webp (i repot: `public/art/camp/evening-camp.webp`)

```
One single shooting star with a long, soft, pale gold tail moving diagonally from upper left to lower right, with a few tiny sparkles along the tail. Only the star. Transparent background, no text.
```

## Del E · Öppnad skattkista

### 13. `treasure-chest-open.png` — 1536×1024

Hel scen, INTE transparent bakgrund — stryk "transparent background" och "one single subject" ur stil-prompten för den här bilden.

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)

```
The same treasure chest as in the attached picture, now seen close up from the front with the lid fully open, as a full scene: inside, an empty shelf lined with dark teal velvet with room for about eight small objects in two rows, warm golden light glowing up from inside the chest, the camp softly out of focus and dark behind it. Same painterly style and lighting as the attached chest. No objects on the shelf, no text, no frame.
```

## Del F · Världarnas gåvor som målade saker

### 14. `gift-dalen-sifferboll.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A soft blue cloth ball with small golden embroidered swirls (no readable digits). A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 15. `gift-dalen-lykta.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A round paper lantern in warm red with ten small glowing dots around its middle. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 16. `gift-skogen-drakboll.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A sturdy orange leather ball with a faint scale pattern and one thin curl of smoke. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 17. `gift-skogen-baner.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A small green cloth banner on a wooden pole with pine cones embroidered in neat groups. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 18. `gift-brak-honung.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A honeycomb-shaped chew toy in golden wax-yellow with a drop of honey. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 19. `gift-brak-snokudde.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A plump white cushion that looks like fresh snow, with pale blue tassels. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 20. `gift-monster-fjaril.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A friendly butterfly with a repeating pattern of teal and gold on its wings. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 21. `gift-monster-vindspel.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A wind chime of brass spirals hanging from a wooden ring. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 22. `gift-former-sandboll.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A faceted blue ball like a soft gem, with rounded edges. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 23. `gift-former-stjarntalt.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A star-shaped lantern made of glowing glass triangles in a brass frame. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 24. `gift-diagram-snacka.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A large spiral seashell in cream and pink with a faint shimmer inside. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 25. `gift-diagram-segel.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A small triangular cream sail on a short wooden mast with a red pennant. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 26. `gift-samband-spokboll.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A pale, slightly translucent white ball with a faint friendly smile. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

### 27. `gift-samband-spoklykta.png` — 512×512

Bifoga:
- Skattkistan: https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- Lekstocken: https://boboax.github.io/Barnens-Plugg/art/camp/items/play-log.webp (i repot: `public/art/camp/items/play-log.webp`)

```
A slim silver lantern with a soft bluish-white flame. A small standalone object for a children's fantasy camp, same painterly style, materials and lighting as the attached treasure chest and play log. Centered, whole object visible. Transparent background, no ground shadow, no glow disc, no text, no frame.
```

## Del C · Målade mantlar (3 hjältar × 6 mantlar)

### 28. `mantle-riddare-starlight.png` — 768×1024

Riddaren i stjärnmantel.

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: deep violet with a pale gold hem and a few tiny embroidered stars. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 29. `mantle-riddare-sunset.png` — 768×1024

Riddaren i solnedgångsmantel.

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: warm rust red with a golden hem, fading slightly towards orange at the bottom. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 30. `mantle-riddare-moss.png` — 768×1024

Riddaren i skogsgrodans mantel.

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: forest green with a light leaf-green hem and a small embroidered lily pad. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 31. `mantle-riddare-dune.png` — 768×1024

Riddaren i sandrävens mantel.

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sand brown with a pale gold hem and a small embroidered fox tail. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 32. `mantle-riddare-reef.png` — 768×1024

Riddaren i korallaxolotlens mantel.

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sea teal with a coral-pink hem and a small embroidered wave. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 33. `mantle-riddare-crystal.png` — 768×1024

Riddaren i kristalldrakens mantel (ny).

Bifoga:
- Riddaren: https://boboax.github.io/Barnens-Plugg/art/hero/riddare.webp (i repot: `public/art/hero/riddare.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: dusky violet with a turquoise hem and a small embroidered crystal. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 34. `mantle-bagskytt-starlight.png` — 768×1024

Bågskytten i stjärnmantel.

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: deep violet with a pale gold hem and a few tiny embroidered stars. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 35. `mantle-bagskytt-sunset.png` — 768×1024

Bågskytten i solnedgångsmantel.

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: warm rust red with a golden hem, fading slightly towards orange at the bottom. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 36. `mantle-bagskytt-moss.png` — 768×1024

Bågskytten i skogsgrodans mantel.

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: forest green with a light leaf-green hem and a small embroidered lily pad. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 37. `mantle-bagskytt-dune.png` — 768×1024

Bågskytten i sandrävens mantel.

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sand brown with a pale gold hem and a small embroidered fox tail. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 38. `mantle-bagskytt-reef.png` — 768×1024

Bågskytten i korallaxolotlens mantel.

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sea teal with a coral-pink hem and a small embroidered wave. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 39. `mantle-bagskytt-crystal.png` — 768×1024

Bågskytten i kristalldrakens mantel (ny).

Bifoga:
- Bågskytten: https://boboax.github.io/Barnens-Plugg/art/hero/bagskytt.webp (i repot: `public/art/hero/bagskytt.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: dusky violet with a turquoise hem and a small embroidered crystal. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 40. `mantle-trollkarl-starlight.png` — 768×1024

Trollkarlen i stjärnmantel.

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: deep violet with a pale gold hem and a few tiny embroidered stars. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 41. `mantle-trollkarl-sunset.png` — 768×1024

Trollkarlen i solnedgångsmantel.

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: warm rust red with a golden hem, fading slightly towards orange at the bottom. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 42. `mantle-trollkarl-moss.png` — 768×1024

Trollkarlen i skogsgrodans mantel.

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: forest green with a light leaf-green hem and a small embroidered lily pad. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 43. `mantle-trollkarl-dune.png` — 768×1024

Trollkarlen i sandrävens mantel.

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sand brown with a pale gold hem and a small embroidered fox tail. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 44. `mantle-trollkarl-reef.png` — 768×1024

Trollkarlen i korallaxolotlens mantel.

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: sea teal with a coral-pink hem and a small embroidered wave. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

### 45. `mantle-trollkarl-crystal.png` — 768×1024

Trollkarlen i kristalldrakens mantel (ny).

Bifoga:
- Trollkarlen: https://boboax.github.io/Barnens-Plugg/art/hero/trollkarl.webp (i repot: `public/art/hero/trollkarl.webp`)

```
Use the attached hero picture as the exact model: same character, same pose, same size, same position, same lighting. Change only one thing — the hero now wears a long travelling cloak over the shoulders, fastened with a small brass clasp, falling behind the back to the knees. Cloak colour: dusky violet with a turquoise hem and a small embroidered crystal. Everything else identical to the attached picture. Transparent background, no ground shadow, no text, no frame.
```

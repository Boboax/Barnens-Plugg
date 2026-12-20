# Grafikbeställning · Tillägg 11 (dec 2026) — Gåvornas vindskydd i gläntan

**Status: LEVERERAD och inlagd (dec 2026).** Det här dokumentet är hela beställningen och går att läsa för sig.

## Uppdraget i korthet

Måla **3 bilder**: ett litet vindskydd i gläntan där barnets världsgåvor har sina bestämda platser, i sommar- och vinterskick, plus en platskarta.

Bakgrund: gåvorna (14 fristående bilder) har stått löst på gräset i gläntan — först i ett rutnät, sedan utspridda. Båda såg utplacerade ut, utan sammanhang: en lykta som inte hänger någonstans, ett banér utan stång, inget som binder ihop sakerna med marken. Vindskyddet ska vara den målade plats som gör gåvorna till en del av världen: lyktorna hänger på krokar, bollarna ligger i en korg, kudden ligger på en hylla. Appen lägger sedan varje gåva på sin plats, och platserna fylls på allt eftersom barnet får gåvor.

| # | Filnamn | Mått | Vad |
| --- | --- | --- | --- |
| 1 | `gift-shelter.png` | 1536×1152, transparent | Vindskyddet, sommar |
| 2 | `gift-shelter-winter.png` | 1536×1152, transparent | Samma vindskydd med snö |
| 3 | `gift-shelter-guide.png` | 1536×1152 | Bild 1 med de 14 platserna numrerade |

## Regler för alla bilder

1. **Stil:** börja varje bild med stil-prompten nedan, följd av bildens egen prompt. Där bildens prompt säger något annat än stil-prompten (markskugga, flera platser i en bild) gäller bildens prompt.
2. **Referenser:** bifoga de referensbilder som står under bilden. Lägg det färdiga vindskyddet över lägerbildens högra halva (gläntan) och jämför: det ska se ut att stå där, inte ligga ovanpå.
3. **Tomt men förberett:** vindskyddet levereras UTAN gåvor. Varje plats ska vara tydligt tom och tydligt avsedd för något (en krok, en nisch, en korg).
4. **Platserna ska passa gåvorna.** Titta på de fjorton gåvobilderna: en gåva som läggs på sin plats i ungefär en sjundedel av vindskyddets bredd ska rymmas utan att täcka grannen. Krokarna ska sitta så att en upphängd sak hänger fritt framför skyddets mörka inre.
5. **Bild 2 är bild 1 med snö** — samma vindskydd, samma vinkel, samma platser på exakt samma ställen (bild-till-bild, inte en ny komposition). Annars stämmer inte platskartan.
6. **Bild 3 är bild 1 med siffror:** rita en tydlig siffra 1–14 på varje plats (krokarna 1–6 från vänster, nischerna 7–9 från vänster, korgens fyra platser 10–13 från vänster, fjärilskvisten 14). Den används bara för att läsa av koordinater och visas aldrig i appen.
7. **Inget i bilden utöver motivet:** ingen text (utom siffrorna i bild 3), ingen ram.
8. **Leverans:** committa filerna till mappen `leverans/` på grenen `grafik/leverans` — inte till `main` och inte till `public/`. Går inte det: ge filerna till föräldern, som laddar upp dem i chatten med Claude.

## Stil-prompt (klistras in först, varje gång)

```
You are creating art for a Swedish children's math app ("Räknarnas rike") for kids aged 6–10. Match the attached reference image exactly in style: soft painterly digital fantasy illustration, warm and friendly, rich but gentle colours, clean readable shapes, soft rim light from the left (warm campfire glow) and a faint cool moonlight from the right. Always: transparent background (PNG with alpha), no ground shadow, no text, no frame, no border, the whole figure visible with a little empty space around it, one single subject per image. Keep every character's colours, markings and accessories identical to its reference image.
```

## 1. `gift-shelter.png` — 1536×1152, transparent

Vindskyddet på sommaren. Det ställs i gläntans mitt, med ryggen mot sjön, och blir ungefär 45 % av skärmens bredd.

Bifoga:
- Lägret på sommaren (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)
- Lägret på vintern: https://boboax.github.io/Barnens-Plugg/art/camp/season/season-winter.webp (i repot: `public/art/camp/season/season-winter.webp`)
- Skattkistan (samma trä och mässing): https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- De fjorton gåvorna (ligger i `public/art/camp/gifts/`): `gift-brak-honung.webp`, `gift-brak-snokudde.webp`, `gift-dalen-lykta.webp`, `gift-dalen-sifferboll.webp`, `gift-diagram-segel.webp`, `gift-diagram-snacka.webp`, `gift-former-sandboll.webp`, `gift-former-stjarntalt.webp`, `gift-monster-fjaril.webp`, `gift-monster-vindspel.webp`, `gift-samband-spokboll.webp`, `gift-samband-spoklykta.webp`, `gift-skogen-baner.webp`, `gift-skogen-drakboll.webp`

```
A small open wooden lean-to shelter ("vindskydd") built by children's forest friends to keep their treasures: a slanted roof of bark and moss on four rough posts, open at the front, seen slightly from the front-left like the tent in the attached camp picture. It stands on the grass of the attached glade and must look painted INTO that scene: same soft painterly style, same evening light (cool moonlight from the upper right, a faint warm glow from one small lantern hanging inside), a soft contact shadow and a little trampled grass painted under it. The shelter is EMPTY but clearly made to hold things, with exactly these fourteen empty places, all clearly visible from the front and none hidden behind another:
- six sturdy wooden pegs or iron hooks along the front roof beam, evenly spaced, for hanging lanterns, a wind chime, a banner and a small sail;
- a back shelf with three shallow niches, each with a little folded cloth, for a honey cake, a small pillow and a sea shell;
- a low woven basket on the ground at the front, wide enough for four balls side by side;
- one small flowering twig sticking up from the right roof corner, a perch for a butterfly.
Warm wood and brass like the attached treasure chest. No objects in the places, no characters, no animals, no text, no frame. Whole shelter visible with a little empty space around it. Transparent background (PNG with alpha) outside the shelter and its ground shadow.
```

## 2. `gift-shelter-winter.png` — 1536×1152, transparent

Samma vindskydd på vintern (visas december–februari, även under julen).

Bifoga:
- Lägret på sommaren (panoramat): https://boboax.github.io/Barnens-Plugg/art/camp/evening-camp-wide.webp (i repot: `public/art/camp/evening-camp-wide.webp`)
- Lägret på vintern: https://boboax.github.io/Barnens-Plugg/art/camp/season/season-winter.webp (i repot: `public/art/camp/season/season-winter.webp`)
- Skattkistan (samma trä och mässing): https://boboax.github.io/Barnens-Plugg/art/camp/items/treasure-chest.webp (i repot: `public/art/camp/items/treasure-chest.webp`)
- De fjorton gåvorna (ligger i `public/art/camp/gifts/`): `gift-brak-honung.webp`, `gift-brak-snokudde.webp`, `gift-dalen-lykta.webp`, `gift-dalen-sifferboll.webp`, `gift-diagram-segel.webp`, `gift-diagram-snacka.webp`, `gift-former-sandboll.webp`, `gift-former-stjarntalt.webp`, `gift-monster-fjaril.webp`, `gift-monster-vindspel.webp`, `gift-samband-spokboll.webp`, `gift-samband-spoklykta.webp`, `gift-skogen-baner.webp`, `gift-skogen-drakboll.webp`
- Den färdiga `gift-shelter.png` (bild 1)

```
Repaint the attached shelter picture (gift-shelter.png) as the same shelter in winter. This is an edit of that picture, not a new composition: exactly the same size, angle and framing, and every peg, hook, niche, the basket and the twig in exactly the same position. Add a soft layer of fresh snow on the roof, a little snow on the tops of the posts and the rim of the basket, a few small icicles under the roof edge, and snow on the ground around it instead of grass; the twig on the roof corner becomes a small spruce twig with red berries. The inside stays dry and warm-lit. Snow in soft blue-grey moonlight like the attached winter camp picture, not bright white. Still empty: no objects in the places, no characters, no text, no frame. Transparent background.
```

## 3. `gift-shelter-guide.png` — 1536×1152

Platskartan. Behöver inte vara snygg, bara exakt.

Bifoga:
- Den färdiga `gift-shelter.png` (bild 1)

```
Take the attached shelter picture exactly as it is, same size, and draw a clear white number with a dark outline on each of the fourteen empty places: 1–6 on the six pegs or hooks from left to right, 7–9 on the three shelf niches from left to right, 10–13 on the four places in the basket from left to right, 14 on the twig at the roof corner. Put each number at the point where an object would hang from or rest on. Change nothing else.
```

## Vilken gåva som hör till vilken plats

| Plats | Gåva (fil i `public/art/camp/gifts/`) |
| --- | --- |
| Krok 1–6 | Tioflodens lykta, Hundraprocentslyktan, Geometrins stjärnlykta, Spiralvindspel, Skogens gruppbanér, Öarnas vindsegel |
| Nisch 7–9 | Honungskakan, Snömjuk kudde, Sångsnäckan |
| Korg 10–13 | Sifferbollen, Drakbollen, Prismabollen, Spökbollen |
| Kvist 14 | Mönsterfjärilen |

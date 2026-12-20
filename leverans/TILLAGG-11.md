# Tillägg 11 · Gåvornas vindskydd

Använd gift-shelter.png och under december–februari inklusive jul gift-shelter-winter.png. Behåll hela ytan 1536 × 1152 med alfa vid WebP-export. gift-shelter-guide.png är bara för avläsning.

Provmontering i högra halvan av panoramat (1536 × 1024) med vindskyddets övre vänstra hörn vid (422,206) och bredd 692 px, cirka 45 % av gläntans bredd. Kontrollera mot spelkontroller och övrig dekor på enheten.

![Sommar](gift-shelter-test.jpg)
![Vinter](gift-shelter-winter-test.jpg)

## Placering

Använd samma koordinater i båda årstiderna. Rita bara erhållna gåvor från public/art/camp/gifts/. X och Y anger övre vänstra hörnet på hela den obeskurna kvadratiska gåvobilden med angiven sida. Punkten anger platsen i kartan, inklusive bollarnas dolda nederkant. Alla mått är i vindskyddets originalpixlar och skalas med visad bredd / 1536.

| Nr | Fil | Punkt | X | Y | Sida |
|---|---|---|---:|---:|---:|
| 1 | gift-dalen-lykta.webp | 426, 376 | 336 | 360 | 181 |
| 2 | gift-samband-spoklykta.webp | 565, 376 | 472 | 359 | 185 |
| 3 | gift-former-stjarntalt.webp | 691, 376 | 617 | 363 | 149 |
| 4 | gift-monster-vindspel.webp | 850, 376 | 761 | 360 | 177 |
| 5 | gift-skogen-baner.webp | 981, 376 | 905 | 352 | 156 |
| 6 | gift-diagram-segel.webp | 1113, 376 | 1046 | 362 | 155 |
| 7 | gift-brak-honung.webp | 485, 718 | 424 | 605 | 120 |
| 8 | gift-brak-snokudde.webp | 768, 718 | 685 | 584 | 166 |
| 9 | gift-diagram-snacka.webp | 1049, 718 | 985 | 600 | 127 |
| 10 | gift-dalen-sifferboll.webp | 533, 914 | 451 | 765 | 162 |
| 11 | gift-skogen-drakboll.webp | 684, 925 | 596 | 753 | 174 |
| 12 | gift-former-sandboll.webp | 840, 925 | 759 | 772 | 164 |
| 13 | gift-samband-spokboll.webp | 993, 914 | 912 | 767 | 160 |
| 14 | gift-monster-fjaril.webp | 1288, 149 | 1221 | 44 | 136 |

## Korg

Rita först skyddet, sedan gåvorna. Rita sist samma skydd igen med följande klippolygon i originalpixlar så att korgkanten täcker bollarnas nederdel. Låt det övre lagret släppa igenom tryck.

```js
const rim = [[442,858],[537,875],[657,881],[802,881],[950,876],[1081,849],[1081,967],[442,967]]
ctx.save()
ctx.beginPath()
rim.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
ctx.closePath()
ctx.clip()
ctx.drawImage(shelter,0,0,1536,1152)
ctx.restore()
```

Testbilderna är fristående montage och ska inte paketeras i appen.


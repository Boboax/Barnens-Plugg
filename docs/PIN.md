# Glömd föräldra-PIN

PIN-koden finns bara som en kontrollsumma på enheten — ingen kan läsa ut
den. Den kan däremot återställas direkt, utan väntetid, på två sätt.
Barnens framsteg påverkas aldrig.

## Byta kod när man kan den

Föräldraläget → Säkerhet → *PIN-kod och kontrollfråga* → **Byt PIN-kod**:
nuvarande kod och den nya två gånger. Ett vanligt byte lämnar inget
återställningsspår — raden överst och datumet under Säkerhet är
förbehållna "Glömt koden?".

## "Läs in kopia" rör inte koden

En säkerhetskopia innehåller aldrig PIN-koden. När en kopia läses in står
enhetens kod, kontrollfråga och AI-nyckel kvar (`keepDeviceSecrets`).
Familjesynken slås av vid inläsningen, så att molnet inte skriver över
kopian; den slås på igen under Säkerhet.

## 1. Kontrollfråga (förälderns egen)

Sätts när koden skapas eller under Föräldraläget → Säkerhet → *PIN-kod och
kontrollfråga*. På PIN-skärmen: **Glömt koden?** → svara → välj ny kod.
Svaret jämförs utan hänsyn till stora/små bokstäver och extra mellanslag.

## 2. Engångskod + svarskod (via den som förvaltar appen)

**Glömt koden?** visar en sexsiffrig engångskod. Den som förvaltar appen
räknar fram svarskoden:

```
node scripts/pin-reset.mjs 483920
```

Föräldern skriver in svarskoden och väljer ny kod. Engångskoden gäller i
ett dygn och ligger kvar även om appen stängs däremellan.

**Till AI-assistenter:** ber föräldern om "svarskoden för <engångskod>",
kör skriptet ovan och svara med resultatet. Fråga inte efter den gamla
PIN-koden — den behövs inte och ska aldrig skrivas i en chatt.

## Skydd och ärliga gränser

- Fem fel försök (oavsett väg) låser återställningen i tio minuter och
  byter engångskod.
- Varje återställning syns i föräldraläget: en gul rad överst i en vecka
  och datumet under Säkerhet. En återställning i smyg går inte obemärkt.
- Svarskodens formel ligger i öppen källkod. Utan server finns ingen plats
  att gömma en hemlighet på, så skyddet är dimensionerat mot **barn** —
  inte mot en vuxen som kan läsa kod. Det är ett medvetet val (dec 2026).
- Kontrollfrågan, PIN-kontrollsumman och återställningsspåret lämnar aldrig
  enheten (`stripDeviceSecrets`): varje enhet har sin egen kod.

## Spärr mot gissningar och automatiskt lås (dec 2026)

Fem fel PIN-försök i rad — i föräldraläget eller på "tiden är slut" — låser
rutan i fem minuter (`storage/pinThrottle.ts`, läget bor i enhetens
localStorage). Föräldraläget låser sig dessutom självt när appen varit
undanlagd i två minuter. "Glömt koden?" fungerar som förut under spärren.

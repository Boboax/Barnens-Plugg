#!/usr/bin/env node
/* Räknar fram SVARSKODEN för en glömd föräldra-PIN.

   Appens "Glömt koden?" visar en sexsiffrig engångskod. Kör:

     node scripts/pin-reset.mjs 483920

   och ge svarskoden till föräldern. Formeln är densamma som
   resetResponseFor() i src/storage/pinReset.ts (testet där vaktar en
   känd vektor). Se docs/PIN.md. */
import { createHash } from 'node:crypto'

const challenge = (process.argv[2] ?? '').replace(/\D/g, '')
if (challenge.length !== 6) {
  console.error('Ange den sexsiffriga engångskoden från appen, t.ex.: node scripts/pin-reset.mjs 483920')
  process.exit(1)
}
const hex = createHash('sha256').update(`barnens-plugg:pin-reset:${challenge}`).digest('hex')
const response = String(parseInt(hex.slice(0, 12), 16) % 1_000_000).padStart(6, '0')
console.log(`Engångskod ${challenge} → svarskod ${response}`)

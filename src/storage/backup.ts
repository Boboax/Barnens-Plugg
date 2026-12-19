import { PROFILE_SCHEMA_VERSION } from '../domain/types'
import type { Household } from '../domain/types'
import { migrate } from './db'
import { stripDeviceSecrets } from './sync'
import { analysisSnapshot } from '../engine/analysis'

/* ============================================================
   Export/import av hela hushållet.

   Detta är den riktiga livlinan: iOS kan rensa webbdata,
   plattor byts ut. Exporten är en JSON-fil som delas via
   Filer/AirDrop och läses in på nya enheten.
   ============================================================ */

export function exportHousehold(household: Household): void {
  // Enhetshemligheter följer ALDRIG med i exporten (AI-nyckel, PIN-hash,
  // synkhemlighet) — de bor bara på enheten och matas in på nytt i
  // föräldraläget om profilen flyttas. PIN-hashen strippas för att en
  // osaltad hash av 4–6 siffror knäcks på millisekunder offline.
  const stamped: Household = { ...stripDeviceSecrets(household), lastBackupAt: new Date().toISOString() }
  const blob = new Blob([JSON.stringify(stamped, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `barnens-plugg-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  // Länken återkallas med fördröjning: iPad hinner annars inte alltid börja
  // spara filen innan den försvinner.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/** Analysunderlaget (se engine/analysis.ts): en avskalad fil utan namn,
    kladd och chatt som föräldern kan lämna för en nivågranskning. */
export function exportAnalysis(household: Household, appVersion?: string): void {
  const snapshot = analysisSnapshot(household, new Date(), appVersion)
  const blob = new Blob([JSON.stringify(snapshot, null, 1)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `barnens-plugg-analys-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Tolka en kopia. Egen funktion så att reglerna går att testa utan fil. */
export function parseBackup(text: string): Household {
  let parsed: Household | null
  try {
    parsed = JSON.parse(text) as Household | null
  } catch {
    throw new Error('Filen går inte att läsa — är det rätt fil?')
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.children)) {
    throw new Error('Filen ser inte ut som en Räknarnas rike-backup.')
  }
  // En kopia från en NYARE appversion kan innehålla sådant den här versionen
  // inte förstår — att läsa in den och stämpla ner versionen vore att tyst
  // förstöra data. Be föräldern uppdatera appen först.
  if ((parsed.schemaVersion ?? 1) > PROFILE_SCHEMA_VERSION) {
    throw new Error('Kopian kommer från en nyare version av appen. Uppdatera appen på den här enheten och försök igen.')
  }
  return migrate(parsed)
}

export function importHousehold(file: File): Promise<Household> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        resolve(parseBackup(String(reader.result)))
      } catch (e) {
        reject(e instanceof Error ? e : new Error('Kunde inte läsa filen.'))
      }
    }
    reader.onerror = () => reject(new Error('Kunde inte läsa filen.'))
    reader.readAsText(file)
  })
}

/** Dagar sedan senaste backup — styr påminnelsen i föräldraläget. */
export function daysSinceBackup(household: Household, now: string): number | null {
  if (!household.lastBackupAt) return null
  return Math.floor((new Date(now).getTime() - new Date(household.lastBackupAt).getTime()) / 86_400_000)
}

import type { Household } from '../domain/types'
import { analysisSnapshot } from './analysis'

/* ============================================================
   Läsnyckeln till analysunderlaget (förälderns beslut, dec 2026).

   Föräldern ville att en AI-assistent ska kunna läsa underlaget utan att en
   fil skickas varje gång. Läsfunktionen (functions/analys.ts) tar hushållet
   ur förälderns EGEN synklagring och lämnar bara ut det avidentifierade
   underlaget. Familjekoden behövs aldrig för det och lämnas aldrig ut.

   Appen slumpar nyckeln, visar den EN gång och sparar bara dess hash. Den
   gäller tills föräldern stänger av eller skapar en ny. Av = ingen hash =
   läsfunktionen svarar nej.
   ============================================================ */

const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')

export const hashReadKey = async (key: string): Promise<string> =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`raknarnas-rike:lasnyckel:${key}`))))

/** 256 bitar slump: går inte att gissa, och säger inget om familjekoden. */
export const newReadKey = (): string => `rr-${hex(crypto.getRandomValues(new Uint8Array(32)))}`

/** Stämmer nyckeln med den föräldern slagit på? */
export async function hasReadKey(household: Household | null, key: string): Promise<boolean> {
  const wanted = household?.analysisShare?.keyHash
  return Boolean(household && Array.isArray(household.children) && wanted && key) && (await hashReadKey(key)) === wanted
}

/** Underlaget om nyckeln stämmer, annars undefined. Svaret skiljer medvetet
    inte på fel nyckel, avstängt och tomt moln. */
export async function readShared(household: Household | null, key: string, now: Date): Promise<ReturnType<typeof analysisSnapshot> | undefined> {
  return household && (await hasReadKey(household, key)) ? analysisSnapshot(household, now) : undefined
}

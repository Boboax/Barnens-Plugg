import { readShared } from '../src/engine/analysis-share'
import type { Household } from '../src/domain/types'

/* Läsfunktion för analysunderlaget: GET /analys på testsidans adress
   (Cloudflare Pages bygger den ur repot). Den kan bara LÄSA och lämnar bara
   ut det avidentifierade underlaget, aldrig hushållet. Utan bindningen
   PLUGG_KV, utan rätt nyckel eller när föräldern stängt av blir svaret 404.
   Se docs/SYNC.md → Läsa underlaget direkt. */

interface Env { PLUGG_KV?: { get(key: string): Promise<string | null> } }

const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
const no = (): Response => new Response('Finns inte', { status: 404, headers: HEADERS })

export async function onRequestGet({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const key = /^Bearer (rr-[0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!key || !env.PLUGG_KV) return no()
  try {
    const household = JSON.parse((await env.PLUGG_KV.get('household')) ?? 'null') as Household | null
    const snapshot = await readShared(household, key, new Date())
    return snapshot ? Response.json(snapshot, { headers: HEADERS }) : no()
  } catch {
    // Aldrig feltexter ut: de kunde bära innehåll ur hushållet.
    return no()
  }
}

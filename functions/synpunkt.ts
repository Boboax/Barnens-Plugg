import { hasReadKey } from '../src/engine/analysis-share'
import { cleanFeedback, FEEDBACK_MAX_CHARS } from '../src/engine/feedback'
import type { Household } from '../src/domain/types'

/* Synpunkter från föräldrar. POST lägger en synpunkt i lagringen
   SYNPUNKTER_KV, GET läser dem med samma läsnyckel som analysunderlaget.
   Se docs/SYNPUNKTER.md.

   Egen lagring med flit: adressen är öppen, och den som skräpar ner ska
   aldrig kunna röra barnens data. PLUGG_KV används bara för att kontrollera
   läsnyckeln. */

interface Kv {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  list(options: { prefix: string; cursor?: string }): Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>
}
interface Env { SYNPUNKTER_KV?: Kv; PLUGG_KV?: Pick<Kv, 'get'> }
interface Ctx { request: Request; env: Env }

/** Cloudflares gratisnivå delar skrivningar mellan ALLA lagringar. Utan tak
    kunde skräppost ta dem från familjesynken. */
const MAX_PER_DAY = 60
const YEAR_S = 365 * 86_400

const HEADERS = {
  'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex',
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type',
}
const answer = (status: number): Response => new Response(null, { status, headers: HEADERS })

export const onRequestOptions = (): Response => answer(204)

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!env.SYNPUNKTER_KV) return answer(503)
  try {
    const body = await request.text()
    if (body.length > FEEDBACK_MAX_CHARS * 4) return answer(413)
    const feedback = cleanFeedback(JSON.parse(body))
    if (!feedback) return answer(400)
    const at = new Date().toISOString()
    const counter = `antal:${at.slice(0, 10)}`
    const today = Number(await env.SYNPUNKTER_KV.get(counter)) || 0
    if (today >= MAX_PER_DAY) return answer(429)
    await env.SYNPUNKTER_KV.put(`synpunkt:${at}:${crypto.randomUUID().slice(0, 8)}`, JSON.stringify({ at, ...feedback }), { expirationTtl: YEAR_S })
    await env.SYNPUNKTER_KV.put(counter, String(today + 1), { expirationTtl: 2 * 86_400 })
    return answer(204)
  } catch { return answer(400) }
}

/** Alla synpunkter, äldst först. Allt utom rätt nyckel ger 404. */
export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const no = (): Response => new Response('Finns inte', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  const key = /^Bearer (rr-[0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  const { SYNPUNKTER_KV: kv, PLUGG_KV } = env
  if (!key || !kv || !PLUGG_KV) return no()
  try {
    if (!(await hasReadKey(JSON.parse((await PLUGG_KV.get('household')) ?? 'null') as Household | null, key))) return no()
    const names: string[] = []
    let cursor: string | undefined
    do {
      const page = await kv.list({ prefix: 'synpunkt:', cursor })
      names.push(...page.keys.map((k) => k.name))
      cursor = page.list_complete ? undefined : page.cursor
    } while (cursor)
    // De senaste 40: en läsning får bara göra ett begränsat antal anrop.
    const texts = await Promise.all(names.slice(-40).map((n) => kv.get(n)))
    const synpunkter = texts.flatMap((t) => (t ? [JSON.parse(t) as unknown] : []))
    return Response.json({ totalt: names.length, synpunkter }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  } catch { return no() }
}

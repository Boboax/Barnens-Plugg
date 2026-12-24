import { describe, expect, it } from 'vitest'
import { onRequestGet, onRequestPost } from '../../functions/synpunkt'
import { hashReadKey, newReadKey } from './analysis-share'
import { cleanFeedback, FEEDBACK_MAX_CHARS, sendFeedback } from './feedback'

function store() {
  const data = new Map<string, string>()
  return {
    data,
    get: async (k: string) => data.get(k) ?? null,
    put: async (k: string, v: string) => { data.set(k, v) },
    list: async ({ prefix }: { prefix: string }) => ({ keys: [...data.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name })), list_complete: true }),
  }
}
const URL_ = 'https://x.test/synpunkt'
const post = (kv: ReturnType<typeof store> | undefined, body: unknown): Promise<Response> =>
  onRequestPost({ request: new Request(URL_, { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env: { SYNPUNKTER_KV: kv } })

describe('synpunkter', () => {
  it('sparar bara text, app och tid, aldrig adress eller okända fält', async () => {
    const kv = store()
    expect((await post(kv, { text: ' Knappen fastnar ', app: 'Version 1, iPad', barn: 'hemligt' })).status).toBe(204)
    const saved = [...kv.data].filter(([k]) => k.startsWith('synpunkt:')).map(([, v]) => JSON.parse(v) as object)
    expect(saved).toHaveLength(1)
    expect(Object.keys(saved[0]).sort()).toEqual(['app', 'at', 'text'])
    expect(saved[0]).toMatchObject({ text: 'Knappen fastnar', app: 'Version 1, iPad' })
    expect(JSON.stringify([...kv.data])).not.toContain('1.2.3.4')
  })

  it('nekar tomt, för långt och skräp, och har ett tak per dag', async () => {
    const kv = store()
    expect((await Promise.all(['inte json', { text: '  ' }, { text: 'a'.repeat(FEEDBACK_MAX_CHARS + 1) }, null].map((b) => post(kv, b)))).map((r) => r.status)).toEqual([400, 400, 400, 400])
    expect(kv.data.size).toBe(0)
    for (let i = 0; i < 60; i++) await post(kv, { text: `nr ${i}` })
    expect((await post(kv, { text: 'en till' })).status).toBe(429)
    expect((await post(undefined, { text: 'hej' })).status).toBe(503)
    expect(cleanFeedback({ text: 'hej' })).toEqual({ text: 'hej', app: '' })
  })

  it('läses bara med förälderns läsnyckel', async () => {
    const kv = store()
    await post(kv, { text: 'Hej Bobo' })
    const key = newReadKey()
    const home = JSON.stringify({ children: [], analysisShare: { at: '', keyHash: await hashReadKey(key) } })
    const read = (k?: string): Promise<Response> => onRequestGet({
      request: new Request(URL_, { headers: k ? { Authorization: `Bearer ${k}` } : {} }), env: { SYNPUNKTER_KV: kv, PLUGG_KV: { get: async () => home } },
    })
    expect(await (await read(key)).json()).toMatchObject({ totalt: 1, synpunkter: [{ text: 'Hej Bobo' }] })
    expect((await Promise.all([read(), read(newReadKey())])).map((r) => r.status)).toEqual([404, 404])
  })

  it('säger ärligt till när det inte gick fram', async () => {
    expect(await sendFeedback({ text: 'a', app: '' }, async () => new Response(null, { status: 503 }))).toBe(false)
    expect(await sendFeedback({ text: 'a', app: '' }, async () => { throw new Error('inget nät') })).toBe(false)
    expect(await sendFeedback({ text: 'a', app: '' }, async () => new Response(null, { status: 204 }))).toBe(true)
  })
})

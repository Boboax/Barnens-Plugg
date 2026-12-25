import { voicePath } from '../domain/lesson-voice'

/* Hämtar filmernas inlästa ljud (domain/lesson-voice.ts) och sparar det på
   enheten. Ljudet följer INTE med installationen (cirka 10 MB): en films
   scener hämtas när filmen öppnas, och föräldern kan spara alla på en gång.
   Utan nät och utan sparat ljud läser enhetens röst, som förut. */

const CACHE = 'film-rost'
const url = (text: string): string => `${import.meta.env.BASE_URL}${voicePath(text)}`

async function openCache(): Promise<Cache | null> {
  try { return await caches.open(CACHE) } catch { return null } // privat läge
}

/** Filmen hämtar alla scener när den öppnas och spelar den första strax
    efteråt: samma fil ska inte hämtas två gånger. */
const running = new Map<string, Promise<ArrayBuffer>>()

export async function lessonAudio(text: string): Promise<ArrayBuffer> {
  const job = running.get(text) ?? load(text).finally(() => running.delete(text))
  running.set(text, job)
  return (await job).slice(0) // avkodningen tömmer bufferten den får
}

async function load(text: string): Promise<ArrayBuffer> {
  const cache = await openCache()
  const saved = await cache?.match(url(text))
  if (saved) return saved.arrayBuffer()
  const res = await fetch(url(text), { signal: AbortSignal.timeout(8000) })
  // En värd kan svara med appens startsida i stället för 404.
  if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('audio/')) throw new Error(`filmljud: ${res.status}`)
  await cache?.put(url(text), res.clone()).catch(() => { /* fullt: spela ändå */ })
  return res.arrayBuffer()
}

/** Hur många av texterna som ligger sparade på enheten. */
export async function savedLessonAudio(texts: readonly string[]): Promise<number> {
  const have = new Set((await (await openCache())?.keys() ?? []).map((r) => new URL(r.url).pathname))
  return texts.filter((t) => have.has(new URL(url(t), location.href).pathname)).length
}

/** Sparar alla. Några i taget, så att appen inte tar hela nätet. */
export async function saveLessonAudio(texts: readonly string[], onProgress: (done: number) => void): Promise<number> {
  const queue = [...texts]
  let done = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let t = queue.shift(); t !== undefined; t = queue.shift()) {
      try { await lessonAudio(t); onProgress(++done) } catch { /* räknas som kvar */ }
    }
  }))
  return savedLessonAudio(texts)
}

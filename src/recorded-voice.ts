import { recordedParts } from './domain/spoken-text'
import { voicePath } from './domain/lesson-voice'
import { timeoutSignal } from './timeout-signal'

/* Hämtar de inlästa ljuden (domain/lesson-voice.ts) och sparar dem på enheten.
   Ljudet följer INTE med installationen (tillsammans drygt 92 MB): en fil
   hämtas när den behövs, och föräldern kan spara allt på en gång.
   Utan nät och utan sparat ljud läser enhetens röst, som förut. */

const CACHE = 'film-rost'
const NAME_LENGTH = 14
/** Filnamnen utan ändelse, i en enda sträng från bygget (vite.config.ts).
    Appen vet alltså vad som är inläst utan att fråga nätet. */
const files: ReadonlySet<string> = new Set(__VOICE_FILES__.match(new RegExp(`.{${NAME_LENGTH}}`, 'g')) ?? [])
const nameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1).replace('.mp3', '')
const url = (path: string): string => `${import.meta.env.BASE_URL}${path}`

export const hasRecording = (spoken: string): boolean => files.has(nameOf(voicePath(spoken)))

/** Filerna som läser hela texten, i ordning, eller null: då läser enhetens röst. */
export const recordingOf = (text: string): string[] | null => recordedParts(text, hasRecording)?.map(voicePath) ?? null

/** Allt inläst utom filmerna. */
export function otherRecordings(filmTexts: readonly string[]): string[] {
  const films = new Set(filmTexts.map(voicePath))
  const folder = voicePath('').replace(/[^/]+$/, '')
  return [...files].map((f) => `${folder}${f}.mp3`).filter((p) => !films.has(p))
}

async function openCache(): Promise<Cache | null> {
  try { return await caches.open(CACHE) } catch { return null } // privat läge
}

/** Filmen hämtar alla scener när den öppnas och spelar den första strax
    efteråt: samma fil ska inte hämtas två gånger. */
const running = new Map<string, Promise<ArrayBuffer>>()

export async function recordedAudio(path: string): Promise<ArrayBuffer> {
  const job = running.get(path) ?? load(path).finally(() => running.delete(path))
  running.set(path, job)
  return (await job).slice(0) // avkodningen tömmer bufferten den får
}

export const lessonAudio = (text: string): Promise<ArrayBuffer> => recordedAudio(voicePath(text))

async function load(path: string): Promise<ArrayBuffer> {
  const cache = await openCache()
  const saved = await cache?.match(url(path))
  if (saved) return saved.arrayBuffer()
  const res = await fetch(url(path), { signal: timeoutSignal(8000) })
  // En värd kan svara med appens startsida i stället för 404.
  if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('audio/')) throw new Error(`inläst ljud: ${res.status}`)
  await cache?.put(url(path), res.clone()).catch(() => { /* fullt: spela ändå */ })
  return res.arrayBuffer()
}

/** Hämtar i förväg det som är inläst, så att det låter direkt vid tryck. */
export function prewarmRecording(text: string): boolean {
  const paths = recordingOf(text)
  paths?.forEach((p) => void recordedAudio(p).catch(() => { /* enhetens röst tar över */ }))
  return paths !== null
}

/** Hur många av filerna som ligger sparade på enheten. */
export async function savedRecordings(paths: readonly string[]): Promise<number> {
  const have = new Set((await (await openCache())?.keys() ?? []).map((r) => new URL(r.url).pathname))
  return paths.filter((p) => have.has(new URL(url(p), location.href).pathname)).length
}

/** Sparar alla. Några i taget, så att appen inte tar hela nätet. */
export async function saveRecordings(paths: readonly string[], onProgress: (done: number) => void): Promise<number> {
  const queue = [...paths]
  let done = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p = queue.shift(); p !== undefined; p = queue.shift()) {
      try { await recordedAudio(p); onProgress(++done) } catch { /* räknas som kvar */ }
    }
  }))
  return savedRecordings(paths)
}

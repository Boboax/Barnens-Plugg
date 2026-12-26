/* ============================================================
   Talsyntes (Web Speech API) med svensk röst.

   Avgörande för de yngsta som inte läser flytande än — varje
   uppgift har en uppläsningsknapp.

   Röstkvaliteten styrs av vad enheten har installerat: iOS
   levererar en komprimerad standardröst (robotig), men en
   "förbättrad" variant kan laddas ner gratis i Inställningar →
   Tillgänglighet → Talat innehåll → Röster → Svenska.
   Appen rankar automatiskt den bästa tillgängliga rösten, och
   föräldraläget har en väljare med provlyssning. Valet sparas
   per enhet (röster skiljer sig mellan enheter).
   ============================================================ */

import { toSpoken } from './domain/spoken-text'
import { prewarmRecording, recordedAudio, recordingOf } from './recorded-voice'
import { extractPcm, toSamples } from './tts-audio'
import { musicBack, quietMusic, voiceContext } from './sound'

const VOICE_LS_KEY = 'barnens-plugg-rost'

/** Specialvärde i röstvalet: Geminis moln-TTS (mänsklig kvalitet). */
export const CLOUD_VOICE = 'moln'

let cachedVoices: SpeechSynthesisVoice[] | undefined

// Röstlistan laddas asynkront i vissa webbläsare.
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoices = undefined
  }
}

/**
 * Kvalitetspoäng: förbättrade/premiumröster högst, kända
 * lågkvalitetsvarianter ("compact", "eloquence") lägst.
 */
function voiceScore(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase()
  let score = 0
  if (/premium|enhanced|förbättrad|natural/.test(name)) score += 100
  if (/siri/.test(name)) score += 80
  if (v.localService) score += 10 // funkar offline
  if (v.lang === 'sv-SE') score += 5
  if (/compact|eloquence/.test(name)) score -= 60
  return score
}

/** Alla svenska röster på enheten, bäst först. */
export function swedishVoices(): SpeechSynthesisVoice[] {
  if (!ttsAvailable()) return []
  // Cacha ALDRIG en tom lista — iOS fyller på röstlistan sent (ibland
  // först efter att något talat), och en cachad tomma skulle aldrig läka.
  if (!cachedVoices || cachedVoices.length === 0) {
    cachedVoices = (window.speechSynthesis.getVoices() ?? [])
      .filter((v) => v.lang.toLowerCase().startsWith('sv'))
      .sort((a, b) => voiceScore(b) - voiceScore(a))
  }
  return cachedVoices
}

/**
 * Väck iOS röstlista: Safari rapporterar tomt tills något talat.
 * Anropas i en tryckgest (iOS kräver gest för första talet) — en
 * ljudlös mikroyttring som avbryts direkt räcker för att fylla listan.
 */
export function kickVoiceList(): void {
  if (!ttsAvailable()) return
  try {
    const kick = new SpeechSynthesisUtterance('hej')
    kick.volume = 0
    kick.rate = 2
    localVoiceUsed = true
    window.speechSynthesis.speak(kick)
    window.setTimeout(() => window.speechSynthesis.cancel(), 150)
  } catch { /* ofarligt */ }
}

/** Förälderns röstval för den här enheten (voiceURI), eller null = auto. */
export function preferredVoiceURI(): string | null {
  try { return localStorage.getItem(VOICE_LS_KEY) } catch { return null }
}

export function setPreferredVoice(voiceURI: string | null): void {
  try {
    if (voiceURI) localStorage.setItem(VOICE_LS_KEY, voiceURI)
    else localStorage.removeItem(VOICE_LS_KEY)
  } catch { /* privat läge */ }
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = swedishVoices()
  if (voices.length === 0) return null
  const preferred = preferredVoiceURI()
  if (preferred) {
    const match = voices.find((v) => v.voiceURI === preferred)
    if (match) return match
  }
  return voices[0] // bäst rankade
}

export const ttsAvailable = (): boolean =>
  typeof window !== 'undefined' && 'speechSynthesis' in window

/* ============================================================
   Moln-TTS via Gemini — mänsklig röstkvalitet.

   Använder samma API-nyckel som chatten (bor enbart på enheten).
   Genererat ljud cachas i minnet så återkommande fraser inte
   kostar nya anrop. Vid fel/offline: automatiskt tillbaka till
   enhetens lokala röst — uppläsningsknappen fungerar alltid.
   ============================================================ */

// Kandidater hämtas i första hand från nyckelns egen modellista
// (samma skäl som chatten: Google stänger äldre modeller för nya nycklar).
const TTS_FALLBACK_MODELS = ['gemini-2.5-flash-tts', 'gemini-2.5-flash-preview-tts']
let workingTtsModel: string | null = null

async function ttsCandidates(): Promise<string[]> {
  if (workingTtsModel) return [workingTtsModel]
  try {
    const { listGeminiModels } = await import('./chat/providers')
    const models = await listGeminiModels(cloudApiKey!)
    const ids = models
      .filter((m) => m.tts)
      .sort((a, b) => b.version - a.version || a.id.length - b.id.length)
      .map((m) => m.id)
    for (const known of TTS_FALLBACK_MODELS) if (!ids.includes(known)) ids.push(known)
    return ids.slice(0, 3)
  } catch {
    return [...TTS_FALLBACK_MODELS]
  }
}
/** Googles färdiga röster som kan passa Pi. Föräldern lyssnar och väljer. */
export const PI_VOICES = [
  { id: 'Leda', label: 'Ungdomlig (som förut)' },
  { id: 'Sulafat', label: 'Varm' },
  { id: 'Achernar', label: 'Mjuk' },
  { id: 'Vindemiatrix', label: 'Mild' },
  { id: 'Aoede', label: 'Lätt och ledig' },
  { id: 'Puck', label: 'Pigg' },
] as const
const PI_VOICE_LS_KEY = 'barnens-plugg-pi-rost'
export function piVoice(): string {
  try {
    const saved = localStorage.getItem(PI_VOICE_LS_KEY)
    if (PI_VOICES.some((v) => v.id === saved)) return saved!
  } catch { /* privat läge */ }
  return PI_VOICES[0].id
}
export function setPiVoice(id: string): void {
  try { localStorage.setItem(PI_VOICE_LS_KEY, id) } catch { /* privat läge */ }
  audioCache.clear() // minnescachen har bara texten som nyckel
}
const TTS_TIMEOUT_MS = 10_000
/** Hur Pi låter. Skickas i ett eget fält som aldrig läses upp (nyare
    modeller); äldre modeller får bara texten. Språket står här, eftersom
    Googles språkfält inte tar emot svenska. */
const TTS_STYLE = 'Swedish (rikssvenska) with natural Swedish prosody. A warm, friendly storyteller speaking to a six-year-old: '
  + 'calm and clear, gently playful, with small natural pauses. Never exaggerated.'
/** Ändras stilen: höj versionen, så hämtas nya inspelningar. De gamla ligger
    kvar som reserv när nätet eller kvoten är slut. */
const TTS_RECORDING = 'v2'

/** Vilken röst som senast lät, och varför. Bara för föräldraläget. */
export type VoiceReport = { kind: 'inspelad' } | { kind: 'moln'; model?: string } | { kind: 'lokal'; why: 'vald' | 'kvot' | 'fel' }
let lastVoice: VoiceReport | null = null
export const voiceReport = (): VoiceReport | null => lastVoice

let cloudApiKey: string | null = null
/** Googles gratiskvot för röst är liten. Svarar molnet "för många anrop"
    (429) vilar molnrösten en stund och den lokala rösten läser direkt —
    annars väntade varje filmscen tio sekunder på ett anrop som ändå nekas. */
let cloudPausedUntil = 0
const CLOUD_PAUSE_MS = 5 * 60_000
class QuotaError extends Error {}
let currentSource: { node: AudioBufferSourceNode; gain: GainNode } | null = null
let speakToken = 0
const audioCache = new Map<string, AudioBuffer>()
const AUDIO_CACHE_MAX = 60

/** Kopplas till hushållets Gemini-nyckel (null = moln-TTS av). */
export function configureCloudTts(geminiApiKey: string | null): void {
  cloudApiKey = geminiApiKey
}

/** Förälderns eget av/på-val för Googles röst (dec 2026): med rösten PÅ
    skickas uppgiftstexten — ibland med barnets förnamn — till Google.
    Valet bor per enhet, som röstvalet. Standard PÅ (så lät det förut). */
const CLOUD_OFF_LS_KEY = 'barnens-plugg-molnrost-av'
export function cloudVoiceEnabled(): boolean {
  try { return localStorage.getItem(CLOUD_OFF_LS_KEY) !== '1' } catch { return true }
}
export function setCloudVoiceEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(CLOUD_OFF_LS_KEY)
    else localStorage.setItem(CLOUD_OFF_LS_KEY, '1')
  } catch { /* privat läge — valet gäller då inte */ }
}
/** Finns en nyckel inlagd (oavsett av/på)? */
export const cloudTtsConfigured = (): boolean => cloudApiKey !== null
export const cloudTtsAvailable = (): boolean => cloudApiKey !== null && cloudVoiceEnabled()

const ensureAudioCtx = voiceContext

/** Gemini-TTS svarar med rå PCM (16-bit, 24 kHz mono) i base64. */
function base64ToBytes(base64: string): Uint8Array {
  const raw = atob(base64)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function rememberAudio(text: string, buffer: AudioBuffer): void {
  if (audioCache.size >= AUDIO_CACHE_MAX) {
    const oldest = audioCache.keys().next().value
    if (oldest !== undefined) audioCache.delete(oldest)
  }
  audioCache.set(text, buffer)
}

function toAudioBuffer(ctx: AudioContext, bytes: Uint8Array, fallbackRate: number): AudioBuffer {
  const audio = extractPcm(bytes, fallbackRate)
  const samples = toSamples(audio)
  if (samples.length === 0) throw new Error('tomt ljud')
  const buffer = ctx.createBuffer(1, samples.length, audio.rate)
  buffer.copyToChannel(samples, 0)
  return buffer
}

/** Pågående hämtningar: uppgiften förvärms när den visas och läses upp strax
    efter. Utan den här blev det två anrop för samma text, och kvoten tog
    slut dubbelt så fort. */
const inFlight = new Map<string, Promise<AudioBuffer>>()

function fetchCloudAudio(text: string): Promise<AudioBuffer> {
  const key = storeKey(text)
  const running = inFlight.get(key)
  if (running) return running
  const job = loadCloudAudio(text).finally(() => inFlight.delete(key))
  inFlight.set(key, job)
  return job
}

async function loadCloudAudio(text: string): Promise<AudioBuffer> {
  const ctx = ensureAudioCtx()
  if (!ctx || !cloudApiKey || !cloudVoiceEnabled()) throw new Error('moln-TTS ej konfigurerad')
  const cached = audioCache.get(text)
  if (cached) return cached
  const stored = await readStoredAudio(text)
  if (stored) {
    const buffer = toAudioBuffer(ctx, stored.pcm, stored.rate)
    rememberAudio(text, buffer)
    return buffer
  }
  try {
    return await requestCloudAudio(ctx, text)
  } catch (err) {
    // Hellre en äldre inspelning än enhetens röst när nät eller kvot är slut.
    const older = await readStoredAudio(text, olderKey(text))
    if (older) return toAudioBuffer(ctx, older.pcm, older.rate)
    throw err
  }
}

/** Ett anrop till en röstmodell. withStyle: den nyare formen med röststil. */
const ttsBody = (text: string, voice: string, withStyle: boolean): string => JSON.stringify({
  contents: [{ role: 'user', parts: [withStyle ? { text, speechMetadata: { style: TTS_STYLE } } : { text }] }],
  generationConfig: {
    responseModalities: ['AUDIO'],
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
  },
})

/** Modeller som sagt nej till röststilen: fråga dem inte igen. */
const plainModels = new Set<string>()

async function requestCloudAudio(ctx: AudioContext, text: string): Promise<AudioBuffer> {
  if (!cloudApiKey) throw new Error('moln-TTS ej konfigurerad')
  // Rösten bestäms när frågan ställs: den kan bytas medan svaret är på väg.
  const voice = piVoice()
  if (Date.now() < cloudPausedUntil) throw new QuotaError('molnrösten vilar (kvot)')
  const models = await ttsCandidates()
  let lastError: Error = new Error('okänt TTS-fel')
  for (const model of models) {
    try {
      const ask = async (withStyle: boolean): Promise<Response> => {
        const controller = new AbortController()
        const timer = window.setTimeout(() => controller.abort(), TTS_TIMEOUT_MS)
        try {
          return await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cloudApiKey!)}`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal, body: ttsBody(text, voice, withStyle) },
          )
        } finally { window.clearTimeout(timer) }
      }
      let res = await ask(!plainModels.has(model))
      if (res.status === 400 && !plainModels.has(model)) {
        plainModels.add(model)
        res = await ask(false)
      }
      if (res.status === 429) {
        cloudPausedUntil = Date.now() + CLOUD_PAUSE_MS
        throw new QuotaError(`TTS ${model}: kvoten slut`)
      }
      if (!res.ok) throw new Error(`TTS ${model}: ${res.status}`)
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[]
      }
      const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData
      if (!inline?.data) throw new Error(`TTS ${model}: tomt ljudsvar`)
      const rate = Number(/rate=(\d+)/.exec(inline.mimeType ?? '')?.[1] ?? 24000)
      const pcm = base64ToBytes(inline.data)
      const buffer = toAudioBuffer(ctx, pcm, rate)
      workingTtsModel = model
      if (voice === piVoice()) rememberAudio(text, buffer)
      void storeAudio(text, pcm, rate, voice)
      return buffer
    } catch (err) {
      if (err instanceof QuotaError) throw err
      lastError = err instanceof Error ? err : new Error(String(err))
    }
  }
  throw lastError
}

/** Har enhetens röst fått något att säga sedan den senast tystades? */
let localVoiceUsed = false
let quietGuard = 0

function speakLocal(text: string, voiceURI?: string, onEnd?: () => void): void {
  if (!ttsAvailable()) { onEnd?.(); return }
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'sv-SE'
  const voice =
    voiceURI && voiceURI !== CLOUD_VOICE
      ? swedishVoices().find((v) => v.voiceURI === voiceURI) ?? pickVoice()
      : pickVoice()
  if (voice) utterance.voice = voice
  utterance.rate = 0.92 // något lugnare för barn
  const mine = speakToken
  const finish = (): void => {
    if (mine === speakToken) { window.clearTimeout(quietGuard); localVoiceUsed = false; musicBack('enhetens röst') }
    onEnd?.()
  }
  utterance.onend = finish
  utterance.onerror = finish
  quietMusic('enhetens röst')
  // iPad glömmer ibland att säga att rösten är klar: sången ska ändå tillbaka.
  window.clearTimeout(quietGuard)
  quietGuard = window.setTimeout(() => { if (mine === speakToken) musicBack('enhetens röst') }, 5000 + text.length * 120)
  localVoiceUsed = true
  window.speechSynthesis.speak(utterance)
}

/**
 * Förvärm molnrösten: hämta ljudet till cachen i bakgrunden redan när
 * uppgiften VISAS, så att uppläsningsknappen spelar direkt vid tryck.
 * (Molnljudet genereras i ett svep — utan förvärmning väntar barnet
 * hela genereringstiden efter knapptrycket.) Inlästa texter hämtas på samma
 * sätt. Gör inget vid lokal röst.
 */
export function prewarmSpeak(text: string): void {
  if (prewarmRecording(text)) return
  if (!wantsCloud(preferredVoiceURI() ?? undefined)) return
  const spoken = toSpoken(text)
  if (audioCache.has(spoken)) return
  void fetchCloudAudio(spoken).catch(() => { /* tyst — knappen faller ändå tillbaka till lokal röst */ })
}

/** Molnrösten används när föräldern valt den — och även på "Automatiskt"
    när en Gemini-nyckel finns: bästa tillgängliga rösten ÄR då molnrösten
    (förälderns iakttagelse okt 2026: filmerna lät mekaniska med iPadens
    standardröst). Ett uttryckligt val av en lokal röst respekteras. */
const wantsCloud = (wanted: string | undefined): boolean =>
  cloudTtsAvailable() && (wanted === CLOUD_VOICE || !wanted)

function playBuffer(buffer: AudioBuffer, done: () => void): void {
  const ctx = ensureAudioCtx()
  if (!ctx) { done(); return }
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  source.buffer = buffer
  source.connect(gain).connect(ctx.destination)
  source.onended = () => { if (currentSource?.node === source) { currentSource = null; musicBack('rösten') } done() }
  quietMusic('rösten')
  source.start()
  currentSource = { node: source, gain }
  // iPad kan säga att ljudet är igång fast klockan står still efter ett
  // avbrott. Starta då om ljudmotorn — uppläsningen fortsätter där den var.
  const from = ctx.currentTime
  window.setTimeout(() => {
    if (currentSource?.node === source && ctx.currentTime === from) void ctx.suspend().then(() => ctx.resume()).catch(() => { /* nästa tryck väcker */ })
  }, 500)
}

/** En filmscen: den inlästa rösten (recorded-voice.ts), alltid, oavsett
    röstvalet. Saknas ljudet läser den vanliga rösten. */
export function speakRecorded(text: string, load: () => Promise<ArrayBuffer>, onEnd: () => void): void {
  stopSpeaking()
  const token = ++speakToken
  const done = (): void => { if (token === speakToken) onEnd() }
  const ctx = ensureAudioCtx()
  if (!ctx) { speakLive(text, undefined, onEnd); return }
  void load()
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      if (token !== speakToken) return
      playBuffer(buffer, done)
      lastVoice = { kind: 'inspelad' }
    })
    .catch(() => { if (token === speakToken) speakLive(text, undefined, onEnd) })
}

/** Så länge väntar ett barn på den inlästa rösten vid segt nät. Hämtningen
    fortsätter i bakgrunden, så nästa gång finns ljudet på enheten. */
const RECORDED_WAIT_MS = 2500
/** Andningspaus mellan två inlästa bitar: frågan och förklaringen. */
const PART_GAP_S = 0.25

/** Flera inlästa bitar efter varandra i ett enda ljud: då räcker ett stopp. */
async function decodeParts(ctx: AudioContext, paths: string[]): Promise<AudioBuffer> {
  const parts = await Promise.all(paths.map(async (p) => ctx.decodeAudioData(await recordedAudio(p))))
  if (parts.length === 1) return parts[0]
  const gap = Math.round(PART_GAP_S * parts[0].sampleRate)
  const joined = ctx.createBuffer(1, parts.reduce((n, p) => n + p.length + gap, -gap), parts[0].sampleRate)
  let at = 0
  for (const p of parts) { joined.copyToChannel(p.getChannelData(0), 0, at); at += p.length + gap }
  return joined
}

/** Läs upp en text på svenska. Är hela texten inläst (domain/lesson-voice.ts)
    hörs alltid den rösten, som i filmerna. Annars molnrösten om den är vald,
    och till sist enhetens egen.
    onEnd anropas när uppläsningen är klar (inte om den avbryts av
    stopSpeaking/ny uppläsning) — filmerna väntar in rösten med den. */
export function speak(text: string, voiceURI?: string, onEnd?: () => void): void {
  const paths = voiceURI === undefined ? recordingOf(text) : null // provlyssning: den valda rösten
  const ctx = paths && ensureAudioCtx()
  if (!paths || !ctx) { speakLive(text, voiceURI, onEnd); return }
  stopSpeaking()
  const token = ++speakToken
  const late = new Promise<never>((_, no) => { window.setTimeout(() => no(new Error('segt nät')), RECORDED_WAIT_MS) })
  void Promise.race([decodeParts(ctx, paths), late])
    .then((buffer) => {
      if (token !== speakToken) return // barnet gick vidare — släng
      playBuffer(buffer, () => { if (token === speakToken) onEnd?.() })
      lastVoice = { kind: 'inspelad' }
    })
    .catch(() => { if (token === speakToken) speakLive(text, undefined, onEnd) })
}

/** Texter som inte är inlästa: molnrösten eller enhetens röst. */
function speakLive(text: string, voiceURI?: string, onEnd?: () => void): void {
  stopSpeaking()
  const spoken = toSpoken(text)
  const wanted = voiceURI ?? preferredVoiceURI() ?? undefined
  const token = ++speakToken
  const done = (): void => { if (token === speakToken) onEnd?.() }

  if (!wantsCloud(wanted)) {
    lastVoice = { kind: 'lokal', why: 'vald' }
    speakLocal(spoken, wanted, done)
    return
  }
  void fetchCloudAudio(spoken)
    .then((buffer) => {
      if (token !== speakToken) return // barnet gick vidare — släng
      playBuffer(buffer, done)
      lastVoice = { kind: 'moln', model: workingTtsModel ?? undefined }
    })
    .catch((err) => {
      console.warn('Moln-TTS föll tillbaka till lokal röst:', err)
      if (token !== speakToken) return
      lastVoice = { kind: 'lokal', why: err instanceof QuotaError ? 'kvot' : 'fel' }
      speakLocal(spoken, undefined, done)
    })
}

/**
 * Lås upp ljudet för uppläsning — anropas DIREKT i en tryckgest (t.ex.
 * filmens ▶). iPad släpper bara fram ljud som startas i själva gesten;
 * filmen läser upp sina scener en stund efteråt (från en effekt och
 * timers), och då förblev både Web Audio och talsyntesen tysta (yngsta barnets
 * film, okt 2026). En tyst mikrobit i gesten räcker för resten av besöket.
 *
 * deviceVoice: väck även enhetens egen röst. Bara när den faktiskt ska läsa:
 * den tar över iPadens ljud, och då tystnade både sången och den inlästa
 * rösten (dec 2026).
 */
export function primeAudio(deviceVoice: boolean): void {
  try {
    const ctx = typeof window !== 'undefined' ? ensureAudioCtx() : null
    if (ctx) {
      const b = ctx.createBuffer(1, 1, 22050)
      const src = ctx.createBufferSource()
      src.buffer = b
      src.connect(ctx.destination)
      src.start()
    }
  } catch { /* ofarligt */ }
  if (deviceVoice && ttsAvailable()) {
    try {
      const u = new SpeechSynthesisUtterance(' ')
      u.volume = 0
      localVoiceUsed = true
      window.speechSynthesis.speak(u)
    } catch { /* ofarligt */ }
  }
}

/** Provlyssning i föräldraläget. */
export function speakSample(voiceURI?: string): void {
  speak('Hej! Så här låter jag. Vad är 47 + 25?', voiceURI)
}

export function stopSpeaking(): void {
  speakToken++
  // Avbryt bara om enhetens röst använts: på iPad river ett onödigt avbrott
  // ner ljudet för sången och den inlästa rösten.
  if (localVoiceUsed && ttsAvailable()) window.speechSynthesis.cancel()
  localVoiceUsed = false
  window.clearTimeout(quietGuard)
  musicBack('enhetens röst')
  musicBack('rösten')
  if (currentSource) {
    // Tona ut på 40 ms: ett tvärt stopp mitt i ett ord knäpper i högtalaren.
    try {
      const { node, gain } = currentSource
      const now = gain.context.currentTime
      gain.gain.setValueAtTime(1, now)
      gain.gain.linearRampToValueAtTime(0, now + 0.04)
      node.stop(now + 0.05)
    } catch { /* redan stoppad */ }
    currentSource = null
  }
}

/* ============================================================
   Sparad molnröst (IndexedDB) — filmerna offline med AI-rösten.

   Minnescachen ovan glöms när appen stängs, så varje filmscen kostade ett
   nytt anrop och en väntan. Ljudet sparas därför på enheten (rå PCM, ca
   48 kB per sekund — alla filmer ryms på några tiotal MB) under rösten +
   texten. Ingenting om barnet sparas eller skickas: bara filmernas och
   uppgifternas fasta texter. Nyckeln bor kvar i hushållets lagring.
   ============================================================ */

const TTS_DB = 'barnens-plugg-tts'
const TTS_STORE = 'ljud'
const storeKey = (text: string, voice = piVoice()): string => `${TTS_RECORDING}|${voice}|${text}`
/** Inspelningar från före dec 2026. */
const olderKey = (text: string): string => `Leda|${text}`
let ttsDb: Promise<IDBDatabase | null> | null = null

function openTtsDb(): Promise<IDBDatabase | null> {
  if (ttsDb) return ttsDb
  ttsDb = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(null); return }
      const req = indexedDB.open(TTS_DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(TTS_STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch { resolve(null) }
  })
  return ttsDb
}

async function readStoredAudio(text: string, key = storeKey(text)): Promise<{ pcm: Uint8Array; rate: number } | null> {
  const db = await openTtsDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const req = db.transaction(TTS_STORE, 'readonly').objectStore(TTS_STORE).get(key)
      req.onsuccess = () => {
        const v = req.result as { pcm: ArrayBuffer; rate: number } | undefined
        resolve(v ? { pcm: new Uint8Array(v.pcm), rate: v.rate } : null)
      }
      req.onerror = () => resolve(null)
    } catch { resolve(null) }
  })
}

async function storeAudio(text: string, pcm: Uint8Array, rate: number, voice: string): Promise<void> {
  const db = await openTtsDb()
  if (!db) return
  try {
    const copy = pcm.slice().buffer
    db.transaction(TTS_STORE, 'readwrite').objectStore(TTS_STORE).put({ pcm: copy, rate }, storeKey(text, voice))
  } catch { /* full lagring — rösten hämtas då från molnet nästa gång */ }
}

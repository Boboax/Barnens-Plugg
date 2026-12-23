/* Molnröstens ljudfiler: plocka ut själva ljudet och mjuka kanterna.

   Googles äldre röstmodeller svarade med rå PCM, de nyare med en hel
   WAV-fil. Filen har ett huvud före ljudet och ofta metadata EFTER det.
   Spelas hela filen som ljud blir metadatan ett sprakande när texten är
   uppläst (förälderns iakttagelse, dec 2026). Därför läses filens delar
   här, och bara delen "data" spelas. Rena funktioner, utan webbläsare. */

export interface Pcm { pcm: Uint8Array; rate: number }

const tag = (b: Uint8Array, at: number): string => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3])

/** Ljudet ur ett svar, vare sig det är en WAV-fil eller rå 16-bitars PCM. */
export function extractPcm(bytes: Uint8Array, fallbackRate: number): Pcm {
  if (bytes.length < 12 || tag(bytes, 0) !== 'RIFF' || tag(bytes, 8) !== 'WAVE') return { pcm: bytes, rate: fallbackRate }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let rate = fallbackRate
  let at = 12
  while (at + 8 <= bytes.length) {
    const name = tag(bytes, at)
    const size = view.getUint32(at + 4, true)
    const start = at + 8
    if (name === 'fmt ' && start + 16 <= bytes.length) {
      // Bara 16-bitars mono kan spelas rakt av. Annat ska falla tillbaka på
      // enhetens röst, inte bli brus.
      if (view.getUint16(start + 2, true) !== 1 || view.getUint16(start + 14, true) !== 16) throw new Error('okänt ljudformat')
      rate = view.getUint32(start + 4, true)
    }
    // Strömmade filer anger ibland en påhittad längd: ta då det som finns.
    if (name === 'data') return { pcm: bytes.slice(start, Math.min(bytes.length, start + size)), rate }
    at = start + size + (size % 2)
  }
  throw new Error('ljudfil utan ljud')
}

const FADE_IN_S = 0.005
const FADE_OUT_S = 0.03

/** 16-bitars PCM → flyttal, med mjuk start och slut. Ett ljud som börjar
    eller slutar tvärt knäpper i högtalaren. */
export function toSamples({ pcm, rate }: Pcm): Float32Array<ArrayBuffer> {
  const n = Math.floor(pcm.byteLength / 2)
  const view = new DataView(pcm.buffer, pcm.byteOffset, n * 2)
  const out = new Float32Array(n)
  const fadeIn = Math.min(n, Math.round(rate * FADE_IN_S))
  const fadeOut = Math.min(n, Math.round(rate * FADE_OUT_S))
  for (let i = 0; i < n; i++) {
    const soft = Math.min(1, i / (fadeIn || 1), (n - 1 - i) / (fadeOut || 1))
    out[i] = (view.getInt16(i * 2, true) / 32768) * soft
  }
  return out
}

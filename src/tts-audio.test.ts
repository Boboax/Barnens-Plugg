import { describe, expect, it } from 'vitest'
import { extractPcm, toSamples } from './tts-audio'

const RATE = 24_000
const tone = (n: number): Uint8Array => new Uint8Array(new Int16Array(n).fill(12_000).buffer)

/** En WAV-fil som Googles nyare modeller skickar: huvud, ljud, metadata sist. */
function wav(pcm: Uint8Array, { rate = RATE, channels = 1, dataSize = pcm.length } = {}): Uint8Array {
  const meta = new Uint8Array(400).fill(0x7f)
  const out = new Uint8Array(44 + pcm.length + 8 + meta.length)
  const v = new DataView(out.buffer)
  const put = (at: number, s: string): void => { for (let i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i) }
  put(0, 'RIFF'); v.setUint32(4, out.length - 8, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true)
  v.setUint16(20, 1, true); v.setUint16(22, channels, true); v.setUint32(24, rate, true); v.setUint16(34, 16, true)
  put(36, 'data'); v.setUint32(40, dataSize, true); out.set(pcm, 44)
  put(44 + pcm.length, 'LIST'); v.setUint32(48 + pcm.length, meta.length, true); out.set(meta, 52 + pcm.length)
  return out
}

describe('molnröstens ljud', () => {
  it('spelar bara ljudet i en WAV-fil, aldrig huvudet eller metadatan efteråt', () => {
    const pcm = tone(1000)
    const got = extractPcm(wav(pcm, { rate: 48_000 }), RATE)
    expect(got.rate).toBe(48_000)
    expect(got.pcm).toEqual(pcm)
  })

  it('lämnar rå PCM orörd', () => {
    const pcm = tone(50)
    expect(extractPcm(pcm, RATE)).toEqual({ pcm, rate: RATE })
  })

  it('klarar en påhittad längd men vägrar format den inte kan spela', () => {
    expect(extractPcm(wav(tone(100), { dataSize: 0xffffffff }), RATE).pcm.length).toBeGreaterThanOrEqual(200)
    expect(() => extractPcm(wav(tone(100), { channels: 2 }), RATE)).toThrow()
  })

  it('börjar och slutar mjukt, så att högtalaren inte knäpper', () => {
    const s = toSamples({ pcm: tone(RATE), rate: RATE })
    expect(s[0]).toBe(0)
    expect(s[s.length - 1]).toBe(0)
    expect(s[RATE / 2]).toBeCloseTo(12_000 / 32_768)
  })
})

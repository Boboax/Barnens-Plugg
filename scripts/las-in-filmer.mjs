/* Läser in texter som saknar ljud: filmerna, ledtrådarna, Pis rutor och
   förskoleklassens uppgifter (listan: src/voice-texts.ts).

   node scripts/las-in-filmer.mjs            läser in det som saknas
   node scripts/las-in-filmer.mjs --torr     visar bara vad som saknas

   Kräver ffmpeg och en nyckel till Azure Speech, prisnivå S0 (gratisnivån ger
   inte rätt att använda ljudet i appen). Nyckeln står i AZURE_SPEECH_KEY eller
   läggs på av nätverksproxyn; den får aldrig skrivas in här. Bara appens
   fasta texter skickas, aldrig något om barnen. */
import { build } from 'esbuild'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const REGION = process.env.AZURE_SPEECH_REGION ?? 'swedencentral'
const VOICE = 'sv-SE-Sofie:DragonLatestNeural'
const RATE = '-12%' // barntempo, cirka 11 tecken i sekunden

const tmp = mkdtempSync(join(tmpdir(), 'las-in-'))
const run = (cmd, args, input) => new Promise((ok, no) => {
  const p = execFile(cmd, args, { encoding: 'buffer', maxBuffer: 64e6, timeout: 90_000 }, (e, out, err) => (e ? no(new Error(`${cmd}: ${err}`)) : ok(out)))
  p.stdin.end(input)
})
const xml = (t) => t.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`)

let forReading, phonemes
async function record(text, file) {
  const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='sv-SE'><voice name='${VOICE}'><prosody rate='${RATE}'>${phonemes(xml(forReading(text)))}</prosody></voice></speak>`
  const wav = join(tmp, `${file.replace(/\W/g, '_')}.wav`)
  const key = process.env.AZURE_SPEECH_KEY
  const code = String(await run('curl', ['-s', '-m', '60', '--retry', '4', '--retry-delay', '3', '-o', wav, '-w', '%{http_code}', '-X', 'POST',
    `https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, '-H', 'Content-Type: application/ssml+xml',
    '-H', 'X-Microsoft-OutputFormat: riff-24khz-16bit-mono-pcm', '-H', 'User-Agent: raknarnas-rike',
    ...(key ? ['-H', `Ocp-Apim-Subscription-Key: ${key}`] : []), '--data-binary', '@-'], ssml))
  if (code !== '200') throw new Error(`Azure svarade ${code} för "${text.slice(0, 40)}"`)
  // Klipp tystnaden i kanterna (lämna lite luft) och jämna ut volymen.
  const edge = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.05'
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', `${edge},areverse,${edge.replace('0.05', '0.15')},areverse,loudnorm=I=-18:TP=-2:LRA=11`,
    '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', file])
}

try {
  const bundle = join(tmp, 'texter.mjs')
  await build({ stdin: { contents: "export { voiceTexts, forReading, phonemes } from './src/voice-texts'; export { voicePath } from './src/domain/lesson-voice'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: bundle, logLevel: 'error' })
  const all = await import(pathToFileURL(bundle).href)
  const { voicePath } = all
  forReading = all.forReading
  phonemes = all.phonemes
  const texts = all.voiceTexts()
  const missing = texts.filter((t) => !existsSync(join('public', voicePath(t))))
  console.log(`${texts.length} texter, ${missing.length} saknar ljud (${missing.join('').length} tecken).`)
  if (process.argv.includes('--torr')) missing.forEach((t) => console.log(' -', t))
  else {
    const queue = [...missing]
    const failed = []
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let t = queue.shift(); t !== undefined; t = queue.shift()) {
        const file = join('public', voicePath(t))
        mkdirSync(dirname(file), { recursive: true })
        try { await record(t, file) } catch (e) { failed.push(e.message) }
      }
    }))
    console.log(`Inlästa: ${missing.length - failed.length}. Misslyckade: ${failed.length}`)
    failed.forEach((f) => console.log(' !', f))
    if (failed.length) process.exitCode = 1
  }
} finally { rmSync(tmp, { recursive: true, force: true }) }

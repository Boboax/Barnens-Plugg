import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

/* ============================================================
   Lägrets port (dec 2026): hämtar lägrets bilder första gången
   Kvällslägret öppnas på en enhet.

   Bilderna (13 MB) följer inte längre med installationen — se
   src/camp-art-build.ts. Här hämtas ALLA på en gång till en egen cache,
   så att lägret sedan fungerar helt utan internet: en ny vän, en ny pryl
   eller en vän som växer får aldrig bli en trasig bild mitt i leken.

   Barnet ser en vänlig väntan med en mätare, aldrig trasiga bilder.
   Saknas internet säger porten det rakt ut och visar vägen tillbaka.
   Lägrets klocka sitter innanför porten: väntan kostar ingen lägertid.
   ============================================================ */

const { cache: CACHE, files: FILES } = __CAMP_ART__
const url = (file: string): string => new URL(`${import.meta.env.BASE_URL}art/camp/${file}`, location.href).href
const PARALLEL = 6

type Phase = 'kollar' | 'hamtar' | 'klar' | 'utan-nat'

/** Vilka av lägrets bilder saknas i cachen? */
async function missingFiles(): Promise<string[]> {
  const cache = await caches.open(CACHE)
  const have = new Set((await cache.keys()).map((r) => r.url))
  return FILES.filter((f) => !have.has(url(f)))
}

/** Äldre upplagor av lägrets bilder (annat cachenamn) tar bara plats. */
async function dropOldCaches(): Promise<void> {
  for (const name of await caches.keys()) {
    if (name.startsWith('lager-bilder-') && name !== CACHE) await caches.delete(name)
  }
}

export function CampArtGate({ children, onBack }: { children: ReactNode; onBack(): void }) {
  // Utan Cache Storage (mycket gammal webbläsare, vissa privata lägen) finns
  // inget att fylla: bilderna laddas då som vanliga bilder direkt från nätet.
  const supported = typeof caches !== 'undefined'
  const [phase, setPhase] = useState<Phase>(supported ? 'kollar' : 'klar')
  const [done, setDone] = useState(0)
  const [total, setTotal] = useState(0)
  const run = useRef(0)

  const load = useCallback(async (): Promise<void> => {
    const id = ++run.current
    const alive = (): boolean => run.current === id
    try {
      const missing = await missingFiles()
      if (!alive()) return
      if (missing.length === 0) return setPhase('klar')
      setTotal(missing.length)
      setDone(0)
      setPhase('hamtar')
      const cache = await caches.open(CACHE)
      let next = 0
      let failed = false
      const worker = async (): Promise<void> => {
        while (next < missing.length && !failed && alive()) {
          const file = missing[next++]
          try {
            const res = await fetch(url(file))
            // En saknad fil ger en HTML-sida med 404 — den får aldrig
            // hamna i cachen som om den vore en bild.
            if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('image/')) throw new Error(file)
            await cache.put(url(file), res)
            if (alive()) setDone((n) => n + 1)
          } catch {
            failed = true
          }
        }
      }
      await Promise.all(Array.from({ length: PARALLEL }, worker))
      if (!alive()) return
      // Det som hann hämtas ligger kvar: nästa försök fortsätter därifrån.
      setPhase(failed ? 'utan-nat' : 'klar')
      if (!failed) void dropOldCaches()
    } catch {
      if (alive()) setPhase('utan-nat')
    }
  }, [])

  useEffect(() => {
    if (supported) void load()
    return () => { run.current++ }
  }, [supported, load])

  if (phase === 'klar') return <>{children}</>

  // Kollen av cachen tar några millisekunder: visa bara pergamentet, så att
  // "packas upp" inte blinkar förbi varje gång lägret öppnas.
  if (phase === 'kollar') return <div style={{ height: '100%', background: 'linear-gradient(180deg, #FBF4E2, #F0E6CD)' }} />

  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div className="screen-fade" style={{
      height: '100%', display: 'grid', placeItems: 'center', padding: 24,
      background: 'linear-gradient(180deg, #FBF4E2, #F0E6CD)', color: '#35302E',
    }}>
      <div role="status" aria-live="polite" style={{ textAlign: 'center', maxWidth: 420, display: 'grid', gap: 14, justifyItems: 'center' }}>
        {/* Tältet följer med installationen (CAMP_ART_PRECACHED) och finns därför alltid. */}
        <img src={`${import.meta.env.BASE_URL}art/camp/items/pet-tent.webp`} alt="" width={120} height={120}
          className={phase === 'utan-nat' ? undefined : 'float-soft'} style={{ objectFit: 'contain' }} />
        {phase === 'utan-nat' ? (
          <>
            <h2 className="display" style={{ margin: 0, fontSize: 28 }}>Lägret behöver internet första gången</h2>
            <p style={{ margin: 0, fontWeight: 700, lineHeight: 1.5 }}>
              Be en vuxen koppla upp plattan mot internet. Sedan packar vi upp lägret, och efter det fungerar det utan nät.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => void load()}>Försök igen</button>
              <button className="btn btn-quiet" onClick={onBack}>Tillbaka till kartan</button>
            </div>
          </>
        ) : (
          <>
            <h2 className="display" style={{ margin: 0, fontSize: 28 }}>Lägret packas upp …</h2>
            <p style={{ margin: 0, fontWeight: 700, lineHeight: 1.5 }}>Det går fort, och behövs bara första gången.</p>
            <div aria-hidden="true" style={{ width: 'min(320px, 80vw)', height: 16, borderRadius: 99, background: '#E2D4B0', border: '2px solid #8A7A58', overflow: 'hidden' }}>
              <div data-testid="lager-matare" style={{ width: `${pct}%`, height: '100%', background: '#3FA87A', transition: 'width .2s ease' }} />
            </div>
            <button className="btn btn-quiet" onClick={onBack}>Tillbaka till kartan</button>
          </>
        )}
      </div>
    </div>
  )
}

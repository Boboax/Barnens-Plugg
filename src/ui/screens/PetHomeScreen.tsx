import { CAMP, PET_NAME_IDEAS } from '../../domain/spoken-lines'
import { useEffect, useRef, useState } from 'react'
import { sfx } from '../../sound'
import type { ChildProfile } from '../../domain/types'
import { DAILY_PET_COINS, PET_STAGE_NAMES, petSpecies, type CampPet } from '../../domain/pet-home'
import { catalogItem, type CampCatalogItem } from '../../domain/camp'
import { worldById } from '../../domain/worlds'
import { campAccess, homeSecondsLeft, peekSecondsLeft, petGrewUnseen, petStage, recentlyLearned } from '../../engine/pet-home'
import { momentById } from '../../domain/curriculum'
import { speak, stopSpeaking } from '../../tts'
import { fireConfetti } from '../fx/confetti'
import { useStore } from '../store'
import { needsReadAloud, useReadAloud } from '../useReadAloud'
import { useDocumentBackground } from '../useDocumentBackground'
import { campImage } from '../components/camp/campArt'
import { CampView } from '../components/camp/CampView'
import { CampShop, type ShopTab } from '../components/camp/CampShop'
import { CampStations, STATIONS, stationName, type StationId } from '../components/camp/CampStations'
import { petStageImage, worldImage } from '../components/camp/campArt'
import '../../styles/camp.css'

/* ============================================================
   Kvällslägret — en kort stund när dagens mattetid är gjord.

   Barnet hittar en vän i världen det just tränat i, och kan sedan klappa
   den, klä sin hjälte och ställa fram saker från handelsboden. Lägret är
   rent kosmetiskt (princip 3) och har en egen klocka (15 min/dag) som
   INTE drar av matte-tiden — skärmen står därför inte i TIMED_SCREENS, och
   mattetiden står still medan barnet är här (ingen "vänta ut passet").
   ============================================================ */

type View = 'camp' | 'shop' | StationId

/** Lägertiden sparas i klumpar. Varje sparning skriver hela hushållet till
    IndexedDB och bumpar barnets updatedAt (synkens krockregel), så en
    skrivning per sekund gav 180 skrivningar per besök och lät den platta
    som stod i lägret alltid vinna synken. */
const SAVE_EVERY_SECONDS = 15

/**
 * Räknar lägertid i en ref och sparar var 15:e sekund, när appen göms
 * och när skärmen lämnas. Skärmen ritas om först när den VISADE minuten
 * ändras (eller tiden tar slut) — inte varje sekund, eftersom lägerscenen
 * med eld, eldflugor och animerade djur är tung att rita.
 */
function useCampSeconds(child: ChildProfile, peek: boolean, paused: { current: boolean }): number {
  const { spendHomeTime, spendPeekTime } = useStore()
  const saved = peek ? peekSecondsLeft(child, new Date()) : homeSecondsLeft(child, new Date())
  const savedRef = useRef(saved)
  savedRef.current = saved
  const spendRef = useRef(peek ? spendPeekTime : spendHomeTime)
  spendRef.current = peek ? spendPeekTime : spendHomeTime
  const pending = useRef(0)
  const [left, setLeft] = useState(saved)

  useEffect(() => {
    const flush = (): void => {
      if (pending.current <= 0) return
      spendRef.current(pending.current)
      // Det sparade värdet når savedRef vid nästa rendering; tills dess
      // räknar vi av från det vi vet så att nedräkningen inte hoppar.
      savedRef.current -= pending.current
      pending.current = 0
    }
    const tick = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      // Upptäckten, namngivningen och "har växt!" är en del av belöningen —
      // de ska inte äta av leken som kommer efter.
      if (paused.current) return
      if (savedRef.current - pending.current <= 0) return
      pending.current += 1
      const remaining = Math.max(0, savedRef.current - pending.current)
      // Tiden slut → spara direkt, så att motorn också nekar ändringar.
      if (pending.current >= SAVE_EVERY_SECONDS || remaining === 0) flush()
      // Snabbtitten (en minut) visar sekunder; lägertiden bara hela minuter.
      setLeft((prev) => (!peek && remaining > 0 && Math.ceil(prev / 60) === Math.ceil(remaining / 60) ? prev : remaining))
    }, 1000)
    const onHide = (): void => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.clearInterval(tick)
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  }, [])

  return left
}

export function PetHomeScreen() {
  const store = useStore()
  const child = store.activeChild
  useDocumentBackground('#121c27') // iPad-remsan följer lägrets nattkant
  useEffect(() => () => stopSpeaking(), [])
  const counted = useRef(false)
  useEffect(() => {
    if (!counted.current) { counted.current = true; store.countUse('lagerBesok') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!child) return null
  return <Camp child={child} />
}

function Camp({ child }: { child: ChildProfile }) {
  const store = useStore()
  const { pets, coins, encounter } = child.petProgress
  // Dörren bestäms när barnet kommer in: lägertid när dagens mattetid är
  // gjord, annars en snabbtitt på en minut (bara titta), annars stängt.
  const [access] = useState(() => campAccess(child, new Date()))
  const peek = access === 'peek'
  const clockPaused = useRef(false)
  const left = useCampSeconds(child, peek, clockPaused)
  // Förvarning: avskedet kom förr mitt i en lek utan att någon sagt till.
  const warned = useRef(false)
  useEffect(() => {
    if (peek || warned.current || left > 120 || left <= 0) return
    warned.current = true
    setMessage('Snart säger vi godnatt — två minuter kvar i lägret.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, peek])
  const canInteract = !peek && left > 0

  const [view, setView] = useState<View>('camp')
  const [moving, setMoving] = useState(true)
  // En väntande upptäckt visas direkt när barnet kommer in (oftast direkt
  // efter passet) — en knapp i lägret märktes inte.
  const [finding, setFinding] = useState(encounter !== undefined)
  const [shopTab, setShopTab] = useState<ShopTab>('shop')
  const [selectedId, setSelectedId] = useState('')
  const [placingId, setPlacingId] = useState('')
  const [greetingPetId, setGreetingPetId] = useState('')
  const [message, setMessage] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  // Ny vy → fokus på rubriken (skärmläsare och tangentbord hamnar rätt).
  useEffect(() => { heading.current?.focus() }, [view])
  useEffect(() => {
    if (!greetingPetId) return
    const t = window.setTimeout(() => setGreetingPetId(''), 2300)
    return () => window.clearTimeout(t)
  }, [greetingPetId])

  const leave = (): void => store.go(store.secondsLeftToday(child) <= 0 ? 'time-up' : 'home')
  const shopRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const open = (next: View): void => {
    setView(next)
    setPlacingId('')
    setSelectedId('')
    setFinding(false)
    setMessage('') // "Snögubben är klar!" hängde kvar i nästa rum
  }
  const back = (): void => {
    if (finding) setFinding(false)
    else if (view !== 'camp') open('camp')
    else leave()
  }

  // Första vännen visas direkt; en senare upptäckt väntar på barnets tryck.
  const discovering = encounter !== undefined && (pets.length === 0 || finding)
  const preview = view === 'shop' && shopTab === 'shop' ? catalogItem(selectedId) : undefined

  const startPlacing = (instanceId: string): void => {
    setPlacingId(instanceId)
    if (instanceId) {
      setView('shop')
      setShopTab('packing')
      setSelectedId('')
      setMessage('Välj en markerad plats i lägret.')
    }
  }
  const place = (point?: string): void => {
    const instance = child.petProgress.items.find((i) => i.id === placingId)
    const item = instance && catalogItem(instance.itemId)
    store.changeCamp({ type: 'place', instanceId: placingId, point })
    setPlacingId('')
    if (item) setMessage(point ? `${item.name} står nu på sin nya plats.` : `${item.name} ligger nu i packningen.`)
  }
  const buy = (item: CampCatalogItem): void => {
    // Nytt köp-id per tryck — samma id två gånger dras aldrig (engine/camp).
    store.changeCamp({ type: 'buy', itemId: item.id, purchaseId: crypto.randomUUID() })
    setSelectedId('')
    sfx.mynt()
    if (item.kind === 'tent') {
      setMessage('Tältet står vid elden! Tryck på det för att gå in.')
    } else if (item.kind === 'gadget') {
      setMessage(`${item.name} står nu i ${stationName('friends', child)}. Tryck på den där för att snurra tiden!`)
    } else if (item.kind === 'treat') {
      setMessage(`${item.name} ligger nu i godisskålen i ${stationName('friends', child)}. Den tar aldrig slut!`)
    } else {
      setShopTab('packing')
      setMessage(`${item.name} finns i packningen. Ställ fram den när du vill.`)
    }
  }
  const greet = (pet: CampPet): void => {
    setGreetingPetId(pet.id)
    setMessage(pet.care?.resting ? `${pet.name} sover tryggt.` : `${pet.name} blir glad att se dig!`)
  }

  const showWorkspace = !discovering && pets.length > 0
  // Omstarten först ("växer upp med dig"), sedan "har växt!" — en vän och
  // en ruta i taget, och bara när barnet faktiskt är i lägret.
  const fresh = showWorkspace ? pets.find((pet) => pet.freshStart) : undefined
  const grown = showWorkspace && !fresh ? pets.find((pet) => petGrewUnseen(child, pet)) : undefined
  clockPaused.current = discovering || !!fresh || !!grown
  return (
    // Lyan är en lekscen som fyller skärmen — sidan scrollar då inte, så
    // vännen och sakerna i rummet alltid syns samtidigt.
    <main className={`camp-page screen-fade ${moving ? '' : 'camp-still'}${view === 'friends' && showWorkspace ? ' camp-page--stage' : ''}${view === 'camp' && showWorkspace ? ' camp-page--fill' : ''}${view === 'shop' && showWorkspace ? ' camp-page--shop' : ''}`}>
      <header className="wood-bar camp-topbar">
        <button className="chip" onClick={back}>← {view === 'camp' && !finding ? 'Till kartan' : 'Till lägret'}</button>
        <h1 className="display">Kvällslägret</h1>
        <button className="chip camp-motion-toggle" aria-pressed={!moving} onClick={() => setMoving(!moving)}>
          {moving ? 'Pausa rörelser' : 'Starta rörelser'}
        </button>
        <span className="camp-wallet" aria-label={`${coins} mynt`}>● {coins} mynt</span>
      </header>

      {/* Avskedet väntar tills en "har växt!"-ruta är läst — annars hamnade
          de ovanpå varandra. */}
      {left <= 0 && !discovering && !fresh && !grown && (
        <CampGoodbye
          petName={pets[0]?.name}
          beforePass={access === 'peek' || access === 'closed-before'}
          needsWork={access === 'closed-work'}
          onLeave={leave}
        />
      )}
      {fresh && <FreshStartCard pet={fresh} onDone={() => store.dismissPetFreshStart(fresh.id)} />}
      {grown && <GrowthCard pet={grown} stage={petStage(child, grown)} learned={recentlyLearned(child).map((id) => momentById(id).title)} onDone={() => store.markPetGrowthSeen(grown.id)} />}

      {discovering && encounter ? (
        <Discovery
          key={encounter.species}
          speciesId={encounter.species}
          worldId={encounter.worldId}
          onAdopt={(name) => { store.adoptPet(name); setFinding(false) }}
          // "Vi ses snart igen": utan vän finns inget läger att stanna i —
          // tillbaka till kartan. Med vänner stängs bara upptäckten.
          onLater={() => { setFinding(false); if (pets.length === 0) leave() }}
        />
      ) : !showWorkspace ? (
        <section className="camp-welcome card">
          <h2 className="display">Vem väntar på dig?</h2>
          <p>Gör klart ett övningspass. På vägen tillbaka kan du hitta en vän i världen du besökt.</p>
          <p>Dagens första färdiga pass ger {DAILY_PET_COINS} mynt till lägret.</p>
          <button className="btn btn-primary" onClick={leave}>Till äventyret</button>
        </section>
      ) : (
        <div className="camp-workspace">
          <nav className="camp-navigation" aria-label="Platser i lägret">
            <button className="chip" aria-current={view === 'camp' ? 'page' : undefined} onClick={() => open('camp')}>Vid elden</button>
            {STATIONS.map((id) => (
              <button key={id} className="chip" aria-current={view === id ? 'page' : undefined} onClick={() => open(id)}>
                {stationName(id, child)}
              </button>
            ))}
            <button className="chip" aria-current={view === 'shop' ? 'page' : undefined} onClick={() => open('shop')}>Handelsboden</button>
          </nav>
          <h2 className="display camp-view-heading" tabIndex={-1} ref={heading}>
            {view === 'camp' ? 'En stund tillsammans' : view === 'shop' ? 'Handelsboden' : stationName(view, child)}
          </h2>
          {/* I boden ligger lägerbilden överst (sakerna ställs ut i den) och
              varorna under — på iPad syntes bara bilden, och fliken såg ut
              att inte göra något. Knappen rullar ner till hyllorna. */}
          {view === 'shop' && (
            <button className="chip camp-to-shelves" style={{ alignSelf: 'flex-start', marginBottom: 8 }}
              onClick={() => shopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              Se varorna ↓
            </button>
          )}
          {encounter && (
            <button className="camp-discovery-call" onClick={() => setFinding(true)}>
              Någon följde dina fotspår … Upptäck en ny vän
            </button>
          )}

          {(view === 'camp' || view === 'shop') && (
            <div ref={sceneRef} className="camp-scene-slot">
            <CampView
              child={child}
              still={!moving}
              onChange={store.changeCamp}
              canInteract={canInteract}
              placingId={placingId}
              preview={preview}
              greetingPetId={greetingPetId}
              onGreet={greet}
              onOpenFriends={() => open('friends')}
              onOpenWardrobe={() => open('wardrobe')}
              onOpenTrophies={() => open('trophies')}
              onStartPlacing={startPlacing}
              onPlace={place}
              onMessage={setMessage}
            />
            </div>
          )}
          {view === 'shop' && (
            <div ref={shopRef} className="camp-shop-slot">
            <CampShop
              child={child}
              canInteract={canInteract}
              tab={shopTab}
              onTab={(tab) => { setShopTab(tab); setSelectedId(''); setPlacingId('') }}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onBuy={buy}
              onStartPlacing={startPlacing}
              onShowPreview={() => sceneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            />
            </div>
          )}
          {view !== 'camp' && view !== 'shop' && (
            <CampStations
              key={view}
              station={view}
              child={child}
              canInteract={canInteract}
              onChange={store.changeCamp}
              onMessage={setMessage}
              onPacking={() => { open('shop'); setShopTab('packing') }}
            />
          )}

          <footer className="camp-footer">
            <p role="status">{message || 'Vännerna har det bra här. Dina saker finns alltid kvar.'}</p>
            <span>{peek
              ? (left > 15 ? '⏳ Snabbtitt. Leka går efter dagens mattetid' : '⏳ Snart går vi tillbaka till kartan')
              : canInteract
                ? `${Math.ceil(left / 60)} min lägertid kvar idag`
                : 'Lägertiden är slut för idag.'}</span>
          </footer>
        </div>
      )}
    </main>
  )
}

/** När en vän som funnits länge startas om som unge (förälderns beslut okt
    2026): sägs som något fint — vännen växer nu upp TILLSAMMANS med barnet
    — så att det aldrig känns som att den krympt eller att barnet gjort fel. */
function FreshStartCard({ pet, onDone }: { pet: CampPet; onDone(): void }) {
  const text = `${pet.name} vill växa upp tillsammans med dig! Från och med nu växer ${pet.name} när du lär dig nya saker i matten. Just nu är ${pet.name} en liten unge — lär dig fem nya saker, så blir ${pet.name} större.`
  return (
    <div className="camp-growth" role="dialog" aria-label={`${pet.name} växer upp med dig`}>
      <div className="camp-growth__card">
        <span className="camp-eyebrow">{PET_STAGE_NAMES[1]}</span>
        <img src={petStageImage(pet.species, 1)} alt="" />
        <h2 className="display">{pet.name} växer upp med dig!</h2>
        <p>{text.slice(text.indexOf('Från och med'))}</p>
        <div className="camp-growth__actions">
          <button className="chip" onClick={() => speak(text)}>Lyssna</button>
          <button className="btn btn-primary" onClick={onDone}>Vad roligt!</button>
        </div>
      </div>
    </div>
  )
}

/** Firandet när en vän når ett nytt stadium. Kopplat till barnets lärande
    (behärskade moment), aldrig till poäng eller tid — och säger det. */
function GrowthCard({ pet, stage, learned, onDone }: { pet: CampPet; stage: ReturnType<typeof petStage>; learned: string[]; onDone(): void }) {
  // Säg VAD barnet lärde sig — då pekar firandet på lärandet, inte på lägret.
  const why = learned.length > 0
    ? `Det hände för att du lärde dig ${learned.map((t) => `”${t}”`).join(' och ')}.`
    : CAMP.grows
  const text = `${CAMP.grown(pet.name, PET_STAGE_NAMES[stage])} ${why}`
  // Momenten sägs ett och ett: då räcker de inlästa titlarna till alla par.
  const spoken = learned.length > 0
    ? `${CAMP.grown(pet.name, PET_STAGE_NAMES[stage])} ${CAMP.learned} ${learned.map((t) => `${t}.`).join(' ')}`
    : text
  useEffect(() => { fireConfetti({ count: 90 }) }, [])
  return (
    <div className="camp-growth" role="dialog" aria-label={`${pet.name} har växt`}>
      <div className="camp-growth__card">
        <span className="camp-eyebrow">{PET_STAGE_NAMES[stage]}</span>
        <img src={petStageImage(pet.species, stage)} alt="" />
        <h2 className="display">{pet.name} har växt!</h2>
        <p>{text.slice(text.indexOf('Nu är'))}</p>
        <div className="camp-growth__actions">
          <button className="chip" onClick={() => speak(spoken)}>Lyssna</button>
          <button className="btn btn-primary" onClick={onDone}>Hurra!</button>
        </div>
      </div>
    </div>
  )
}

/** Artens eget namn först, sedan två till som skiftar mellan arterna. */
function nameIdeas(defaultName: string, speciesId: string): string[] {
  const k = [...speciesId].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return [defaultName, PET_NAME_IDEAS[k % PET_NAME_IDEAS.length], PET_NAME_IDEAS[(k + 3) % PET_NAME_IDEAS.length]]
}

/** Upptäckten: något prasslar bakom en mossig sten i världen barnet just
    tränade i. Berättelsens "från" är barnets egen väg, inte artens. */
function Discovery({ speciesId, worldId, onAdopt, onLater }: {
  speciesId: CampPet['species']
  worldId: string
  onAdopt(name: string): void
  onLater(): void
}) {
  const [revealed, setRevealed] = useState(false)
  // Vännen får hoppa fram och synas innan namnkortet kommer.
  const [met, setMet] = useState(false)
  const lift = (): void => { if (revealed) return; sfx.tittut(); setRevealed(true); window.setTimeout(() => setMet(true), 1500) }
  const [name, setName] = useState('')
  const species = petSpecies(speciesId)
  const world = worldById(worldId)
  useEffect(() => { sfx.prassel() }, [])
  const readAloud = needsReadAloud(useStore().activeChild?.schoolYear)
  const story = revealed
    ? `${CAMP.met(species.name, world.name)} ${CAMP.nameIt}`
    : CAMP.rustle(world.name)
  // Mötet är passets bästa stund, och de yngsta kan inte läsa det (dec 2026).
  const spoken = revealed ? `${story} ${CAMP.pickName}` : `${story} ${CAMP.look}`
  useReadAloud(spoken, readAloud && (!revealed || met), revealed ? 300 : 1200)

  return (
    <section className="camp-discovery" style={{ backgroundImage: `url(${worldImage(world.id)})` }}>
      <div className={`camp-find-scene${revealed ? ' is-met' : ''}`} onClick={lift} aria-hidden="true">
        <div className="camp-moss-stone" style={{ backgroundImage: `url(${campImage('lager-mossesten')})` }} />
        {/* En ny vän är alltid en unge — den växer med barnets lärande. */}
        <img className={revealed ? 'camp-found' : 'camp-peeking'} src={petStageImage(species.id, 1)} alt="" />
      </div>
      <div className={`camp-story${revealed && !met ? ' camp-story--wait' : ''}`}>
        <span className="camp-eyebrow">En ny vän från {world.name}</span>
        <h2 className="display">{revealed ? 'Vill du följa med?' : 'Vem gömmer sig där?'}</h2>
        <p>{story}</p>
        <button className="chip" onClick={() => speak(spoken)}>Lyssna</button>
        {!revealed ? (
          <button className="btn btn-primary" onClick={lift}>Titta bakom stenen</button>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); onAdopt(name) }}>
            <label htmlFor="pet-name">Vad heter din nya vän?</label>
            <input
              id="pet-name"
              value={name}
              maxLength={24}
              placeholder={`Till exempel ${species.defaultName}`}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
            {/* Namnförslag att trycka på: en sexåring som inte skriver än ska
                inte fastna vid tangentbordet med sin nya vän framför sig. */}
            <div className="camp-name-ideas" role="group" aria-label="Namnförslag">
              {nameIdeas(species.defaultName, speciesId).map((idea) => (
                <button key={idea} type="button" className={`chip${name === idea ? ' is-on' : ''}`}
                  onClick={() => { setName(idea); speak(idea) }}>{idea}</button>
              ))}
            </div>
            <button className="btn btn-primary" disabled={!name.trim()}>Följ med till lägret!</button>
          </form>
        )}
        <button className="chip" onClick={onLater}>Vi ses snart igen</button>
      </div>
    </section>
  )
}

/* När lägertiden (eller snabbtitten) är slut stänger lägret vänligt: ingen
   tidsgräns att sitta och titta efter — lägret är belöningen efter mattetiden,
   aldrig ett ställe att vara på i stället för det. Tillbaka till kartan av
   sig självt efter en stund. */
function CampGoodbye({ petName, beforePass, needsWork, onLeave }: { petName?: string; beforePass: boolean; needsWork: boolean; onLeave(): void }) {
  useEffect(() => {
    const t = window.setTimeout(onLeave, 9000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const who = petName ?? 'Vännerna'
  return (
    <div className="camp-growth" role="dialog" aria-label="Lägret stänger">
      <div className="camp-growth__card">
        <p className="camp-eyebrow">{needsWork ? 'Lägret öppnar i morgon' : beforePass ? 'Snabbtitten är slut' : 'Lägertiden är slut'}</p>
        <h2>{beforePass || needsWork ? `${who} vinkar!` : 'Hej då för idag!'}</h2>
        <p>{needsWork
          // Tiden gjord men för få uppgifter: barnet har ALDRIG haft lägertid
          // i dag, så "lägertiden är slut" var fel besked.
          ? 'Lägret öppnar när dagens uppgifter är gjorda. Vi ses i morgon!'
          : beforePass
          ? `Träna klart dagens mattetid och gör dagens uppgifter, så ses ni i lägret och kan leka i 15 minuter.`
          : `${who} ska vila nu. Vi ses i lägret i morgon efter mattetiden!`}</p>
        <div className="camp-growth__actions">
          <button className="btn btn-primary" onClick={onLeave}>Till kartan</button>
        </div>
      </div>
    </div>
  )
}

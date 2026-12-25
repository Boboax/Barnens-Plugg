/* ============================================================
   Ljudmotorn — chiptune-musik och effekter, helt syntetiserad
   med Web Audio API. Inga ljudfiler = fungerar offline och
   väger ingenting.

   iOS kräver en användargest innan ljud får spelas: unlockAudio()
   kopplas till första pekningen (görs i App.tsx). Musik som
   beställts innan dess startar automatiskt när låset släpper.
   ============================================================ */

export type MusicMood = 'varld' | 'boss' | 'blixt'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let musicBus: GainNode | null = null
/** All musik går genom den här: tonas ner medan något läses upp. */
let duckGain: GainNode | null = null
let sfxBus: GainNode | null = null
let unlocked = false
let pendingMood: MusicMood | null = null
let currentMood: MusicMood | null = null
let stepTimer: number | null = null

const LS_KEY = 'barnens-plugg-ljud'
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(LS_KEY) === 'av'

/* ---------- Volymnivåer (0–1), justerbara av barnen ----------
   Musik (mp3-låtarna) och effekter styrs var för sig så man kan dämpa den ena
   utan den andra. Sparas mellan sessioner. 0,5 = nuvarande balans; interna
   maxtaken håller "full" behagligt (inte öronbedövande). */
const LS_MUSIC = 'barnens-plugg-musikvol'
const LS_SFX = 'barnens-plugg-ljudvol'
const MUSIC_MAX = 1.0 // mp3-låtarnas volym vid full reglage
const CHIP_MAX = 0.11 // chiptune-musikbussen vid full
const SFX_MAX = 0.32 // effektbussen vid full
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
const readVol = (key: string, fallback: number): number => {
  try {
    const v = parseFloat(localStorage.getItem(key) ?? '')
    return Number.isFinite(v) ? clamp01(v) : fallback
  } catch { return fallback }
}
let musicVolume = readVol(LS_MUSIC, 0.5)
let sfxVolume = readVol(LS_SFX, 0.5)

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(ctx.destination)
    musicBus = ctx.createGain()
    musicBus.gain.value = musicVolume * CHIP_MAX
    duckGain = ctx.createGain()
    duckGain.gain.value = quietFor.size > 0 ? 0 : 1
    duckGain.connect(master)
    musicBus.connect(duckGain)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = sfxVolume * SFX_MAX
    sfxBus.connect(master)
    ctx.onstatechange = recover
  }
  wake()
  return ctx
}

/** iPad har ett eget läge, 'interrupted', när något annat tar över ljudet
    (talsyntesen, ett samtal). Väck därför allt som inte redan spelar. */
function wake(): void {
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !audioHidden) void ctx.resume().catch(() => { /* kräver en pekning: unlockAudio provar igen */ })
}

/** Ljudet avbröts utifrån: väck det igen. Medan enhetens egen röst talar
    äger den ljudet, då väntar vi tills den är klar (musicBack). */
function recover(): void {
  if (unlocked && !quietFor.has('enhetens röst')) wake()
}

/* ---------- Sången tonas ut medan något läses upp ----------
   Låten stannar inte, den fortsätter ljudlöst: att pausa och starta den får
   iPad att byta ljudläge, och då kunde både låten och rösten tystna
   (förälderns iakttagelse dec 2026). */
export type QuietReason = 'rösten' | 'enhetens röst' | 'film'
const quietFor = new Set<QuietReason>()
let backTimer: number | null = null
const FADE_OUT_S = 0.15 // tidskonstant: tyst efter ungefär en halv sekund
const FADE_IN_S = 0.6
/** Kort andhämtning innan sången kommer tillbaka, så att den inte pumpar
    upp och ner mellan två meningar. */
const MUSIC_BACK_MS = 1200

function fadeMusic(to: 0 | 1): void {
  if (ctx && duckGain) duckGain.gain.setTargetAtTime(to, ctx.currentTime, to === 0 ? FADE_OUT_S : FADE_IN_S)
  for (const t of [trkStart, trkTheme, trkBoss[0], trkBoss[1]]) if (t && !routed.has(t)) t.volume = to * musicVolume * MUSIC_MAX
}

export function quietMusic(reason: QuietReason): void {
  quietFor.add(reason)
  if (backTimer !== null) { window.clearTimeout(backTimer); backTimer = null }
  fadeMusic(0)
}

export function musicBack(reason: QuietReason): void {
  if (!quietFor.delete(reason) || quietFor.size > 0) return
  if (backTimer !== null) window.clearTimeout(backTimer)
  backTimer = window.setTimeout(() => {
    backTimer = null
    wake()
    fadeMusic(1)
    // Avbröts låten av iPad under tiden ska den komma igång igen av sig själv.
    if (mCurrent?.paused && !mCurrent.ended && !musicPaused && !audioHidden && unlocked) gesturePlay(mCurrent)
  }, MUSIC_BACK_MS)
}

/** Uppläsningens utgång. Samma ljudmotor som musiken: med två motorer
    slogs de om ljudet på iPad. Går förbi "ljud av", som bara gäller musik
    och effekter — barnet som inte läser själv behöver rösten ändå. */
export function voiceContext(): AudioContext | null {
  return ensure()
}

/** Effektutgången (låst upp vid första pekningen) — för vännernas läten,
    så att de följer effektreglaget och ljud av/på och aldrig behöver en
    egen AudioContext som iPad håller tyst utanför en gest. */
export function sfxOutput(): { ctx: AudioContext; bus: GainNode } | null {
  const c = ensure()
  return c && sfxBus ? { ctx: c, bus: sfxBus } : null
}

/** Anropas vid varje pekning — låser upp ljudet på iOS första gången, och
    väcker det om något har avbrutit det sedan dess. */
export function unlockAudio(): void {
  const c = ensure()
  if (!c || unlocked) return
  unlocked = true
  if (mCurrent) routeTrack(mCurrent)
  if (pendingMood) {
    const mood = pendingMood
    pendingMood = null
    startMusic(mood)
  }
}

export const isMuted = (): boolean => muted

export function setMuted(value: boolean): void {
  muted = value
  try { localStorage.setItem(LS_KEY, value ? 'av' : 'pa') } catch { /* privat läge */ }
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05)
  // Låtarna är riktiga ljudfiler (utanför Web Audio-mastern) — styr separat.
  if (value) mCurrent?.pause()
  else if (mCurrent) gesturePlay(mCurrent)
}

/* ---------- Musikregissör (riktiga låtfiler) ----------
   Medvetet undantag från "inga ljudfiler"-principen: målade låtar.
   - 'start' : startlåten spelas EN gång (klipps inte när man går till kartan).
   - 'spel'  : när startlåten är slut loopar temalåten som bakgrund.
   - 'boss'  : de två bosslåtarna spelas om vartannat i loop tills striden är slut.
   Spelas via HTMLAudioElement, respekterar ljud av/på, och försöker igen vid
   första gest om webbläsaren blockerar autoplay. Ligger utanför PWA-precachen. */
type MusicScene = 'start' | 'spel' | 'boss'
const B = import.meta.env.BASE_URL
const URL_START = `${B}audio/startlat.mp3`
const URL_THEME = `${B}audio/temalat.mp3`
const URL_BOSS = [`${B}audio/bosslat.mp3`, `${B}audio/bosslat2.mp3`]

let mScene: MusicScene | null = null
let mCurrent: HTMLAudioElement | null = null
let startEnded = false
let startPlayed = false // uggle-låten spelas EN gång per app-öppning, aldrig om
let trkStart: HTMLAudioElement | null = null
let trkTheme: HTMLAudioElement | null = null
const trkBoss: (HTMLAudioElement | null)[] = [null, null]

function mkTrack(url: string, loop: boolean): HTMLAudioElement {
  const a = new Audio(url); a.loop = loop; a.preload = 'auto'; a.volume = quietFor.size > 0 ? 0 : musicVolume * MUSIC_MAX; return a
}

/* iPad (Safari) ignorerar HTMLAudioElement.volume — den är alltid 1 där,
   så musikreglaget gjorde ingenting och låten hördes även på minimum
   (förälderns iakttagelse okt 2026). Låtarna kopplas därför genom Web
   Audio: element → egen förstärkare (musikvolymen) → mastern (ljud av/på).
   Kopplingen görs första gången ett spår spelas efter att ljudet låsts upp,
   och kan bara göras en gång per element. */
let trackGain: GainNode | null = null
const routed = new WeakSet<HTMLAudioElement>()
function routeTrack(a: HTMLAudioElement): void {
  if (routed.has(a) || !ctx || !master || !unlocked) return
  try {
    if (!trackGain) {
      trackGain = ctx.createGain()
      trackGain.gain.value = musicVolume * MUSIC_MAX
      trackGain.connect(duckGain ?? master)
    }
    ctx.createMediaElementSource(a).connect(trackGain)
    a.volume = 1 // volymen styrs nu av förstärkaren, inte elementet
    routed.add(a)
  } catch { /* äldre webbläsare: elementets egen volym får räcka */ }
}
let retryCleanup: (() => void) | null = null
function gesturePlay(a: HTMLAudioElement): void {
  if (muted) return
  routeTrack(a)
  a.play().catch(() => {
    // Bara EN väntande gest-retry i taget (undvik att lyssnare hopar sig när
    // play() nekas upprepade gånger innan första användargesten).
    retryCleanup?.()
    const retry = (): void => {
      retryCleanup = null
      window.removeEventListener('pointerdown', retry)
      window.removeEventListener('keydown', retry)
      if (mCurrent === a && !muted) { routeTrack(a); void a.play().catch(() => { /* ge upp tyst */ }) }
    }
    retryCleanup = () => {
      window.removeEventListener('pointerdown', retry)
      window.removeEventListener('keydown', retry)
    }
    window.addEventListener('pointerdown', retry, { once: true })
    window.addEventListener('keydown', retry, { once: true })
  })
}
function setCurrent(a: HTMLAudioElement): void {
  mCurrent = a
  for (const t of [trkStart, trkTheme, trkBoss[0], trkBoss[1]]) if (t && t !== a) t.pause()
  gesturePlay(a)
}
function playThemeLoop(): void {
  if (!trkTheme) trkTheme = mkTrack(URL_THEME, true)
  setCurrent(trkTheme)
}
function ensureStart(): HTMLAudioElement {
  if (!trkStart) {
    trkStart = mkTrack(URL_START, false)
    // När startlåten tar slut tar temalåten vid (om vi inte är i en boss).
    trkStart.onended = () => { startEnded = true; if (mScene === 'spel' || mScene === 'start') playThemeLoop() }
  }
  return trkStart
}
function playStartOnce(): void { startPlayed = true; setCurrent(ensureStart()) }

/** Börja hämta startlåten redan under laddningsskärmen så den kan starta
    direkt när barnet trycker vidare (annars märks fördröjningen första gången). */
export function preloadStartSong(): void { ensureStart().load() }
function playBossLoop(): void {
  if (!trkBoss[0]) {
    trkBoss[0] = mkTrack(URL_BOSS[0], false)
    trkBoss[1] = mkTrack(URL_BOSS[1], false)
    // De två bosslåtarna växlar i evig loop tills scenen byts.
    trkBoss[0].onended = () => { if (mScene === 'boss' && trkBoss[1]) setCurrent(trkBoss[1]) }
    trkBoss[1].onended = () => { if (mScene === 'boss' && trkBoss[0]) setCurrent(trkBoss[0]) }
  }
  setCurrent(trkBoss[0]!)
}

/** Väljer musikscen efter appens läge. Idempotent: samma scen återupptar bara. */
export function setMusicScene(scene: MusicScene): void {
  musicPaused = false
  if (scene === mScene) {
    if (mCurrent && !muted && mCurrent.paused) gesturePlay(mCurrent)
    return
  }
  mScene = scene
  if (scene === 'boss') playBossLoop()
  // Uggle-låten spelas bara EN gång (vid app-öppning). Kommer man tillbaka till
  // startskärmen sen loopar temalåten i stället — ingen omstart av ugglelåten.
  else if (scene === 'start') { if (!startPlayed) playStartOnce(); else playThemeLoop() }
  else {
    // 'spel': låt uggle-låten spela klart om den fortfarande går, annars tema (loop).
    if (trkStart && !startEnded && mCurrent === trkStart) {
      trkBoss[0]?.pause(); trkBoss[1]?.pause()
    } else playThemeLoop()
  }
}

/** Pausar musiken utan att glömma scenen (t.ex. när Pi somnar). */
export function pauseMusic(): void { musicPaused = true; mCurrent?.pause() }
let musicPaused = false

/* ---------- Volymreglage (barnvänliga) ---------- */

export const getMusicVolume = (): number => musicVolume
export const getSfxVolume = (): number => sfxVolume

/** Sätt musikvolymen (0–1). Gäller mp3-låtarna och chiptune-bussen direkt. */
export function setMusicVolume(v: number): void {
  musicVolume = clamp01(v)
  try { localStorage.setItem(LS_MUSIC, String(musicVolume)) } catch { /* privat läge */ }
  for (const t of [trkStart, trkTheme, trkBoss[0], trkBoss[1]]) if (t && !routed.has(t)) t.volume = quietFor.size > 0 ? 0 : musicVolume * MUSIC_MAX
  if (trackGain) trackGain.gain.value = musicVolume * MUSIC_MAX
  if (musicBus) musicBus.gain.value = musicVolume * CHIP_MAX
}

/** Sätt effektvolymen (0–1). Gäller alla ljudeffekter direkt. */
export function setSfxVolume(v: number): void {
  sfxVolume = clamp01(v)
  try { localStorage.setItem(LS_SFX, String(sfxVolume)) } catch { /* privat läge */ }
  if (sfxBus) sfxBus.gain.value = sfxVolume * SFX_MAX
}

/* ---------- App-livscykel: tysta ljudet när appen göms/stängs ----------
   På iOS fortsätter en HTMLAudioElement spela även när PWA:n läggs i
   bakgrunden eller "stängs" (flikbyte, hemknapp, låst skärm) — låten hörs
   då kvar. Vi pausar därför ALLA låtspår och suspenderar Web Audio-kontexten
   så fort appen tappar fokus/göms, och återupptar (om ljud är på och låten
   spelade) när den blir synlig igen. Scenen glöms aldrig.

   iOS standalone-PWA fyrar INTE `visibilitychange` pålitligt vid bakgrund/
   skärmlås — därför lyssnar vi även på window `blur`/`focus` och `pagehide`/
   `pageshow`. Alla pekar på samma idempotenta hide/show (en `audioHidden`-
   vakt gör att överlappande signaler inte skriver över "spelade den?"-minnet,
   annars kunde återupptagningen tappas när två hide-signaler kom tätt). */
let wasPlayingBeforeHide = false
let audioHidden = false
function onAppHide(): void {
  if (audioHidden) return
  audioHidden = true
  wasPlayingBeforeHide = !!mCurrent && !mCurrent.paused
  // Pausa varje spår, inte bara mCurrent — så inget hänger kvar om spåren
  // hunnit växla (bosslåtarna) precis när appen göms.
  for (const t of [trkStart, trkTheme, trkBoss[0], trkBoss[1]]) t?.pause()
  if (ctx && ctx.state === 'running') void ctx.suspend()
}
function onAppShow(): void {
  if (!audioHidden) return
  audioHidden = false
  wake()
  if (wasPlayingBeforeHide && mCurrent && !muted) gesturePlay(mCurrent)
  wasPlayingBeforeHide = false
}

/** Kopplar ljudet till appens synlighet/fokus. Anropas en gång vid appstart. */
let lifecycleInstalled = false
export function installAudioLifecycle(): void {
  if (typeof document === 'undefined' || lifecycleInstalled) return
  lifecycleInstalled = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onAppHide()
    else onAppShow()
  })
  // blur/focus är den pålitligaste bakgrundssignalen i iOS standalone-PWA;
  // pagehide/pageshow täcker bfcache-frys och appstängning.
  window.addEventListener('blur', onAppHide)
  window.addEventListener('focus', onAppShow)
  window.addEventListener('pagehide', onAppHide)
  window.addEventListener('pageshow', onAppShow)
}

/* ---------- Tonhjälpare ---------- */

const freq = (base: number, semitones: number): number => base * 2 ** (semitones / 12)

interface ToneOpts {
  at?: number // ctx-tid; default nu
  dur?: number
  type?: OscillatorType
  gain?: number
  slideTo?: number // glid till denna frekvens
  bus?: 'sfx' | 'music'
}

function tone(frequency: number, opts: ToneOpts = {}): void {
  const c = ensure()
  if (!c || !sfxBus || !musicBus) return
  const at = opts.at ?? c.currentTime
  const dur = opts.dur ?? 0.15
  const osc = c.createOscillator()
  osc.type = opts.type ?? 'triangle'
  osc.frequency.setValueAtTime(frequency, at)
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, at + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(opts.gain ?? 1, at + 0.012)
  g.gain.exponentialRampToValueAtTime(0.001, at + dur)
  osc.connect(g)
  g.connect(opts.bus === 'music' ? musicBus : sfxBus)
  osc.start(at)
  osc.stop(at + dur + 0.05)
}

/* ---------- Ljudeffekter ---------- */

const C5 = 523.25

export const sfx = {
  /** Knapptryck — kort mjukt klick. */
  klick(): void {
    tone(freq(C5, 7), { dur: 0.05, type: 'sine', gain: 0.5 })
  },
  /** Rätt svar — glatt tvåtonspling. */
  ratt(): void {
    const c = ensure(); if (!c) return
    tone(freq(C5, 0), { dur: 0.12, gain: 0.9 })
    tone(freq(C5, 7), { at: c.currentTime + 0.09, dur: 0.22, gain: 0.9 })
  },
  /** Fel svar — mjukt och vänligt, aldrig hårt. */
  fel(): void {
    tone(freq(C5, -7), { dur: 0.25, type: 'sine', gain: 0.6, slideTo: freq(C5, -10) })
  },
  /** Sköld knäcks i bosstriden. */
  skold(): void {
    const c = ensure(); if (!c) return
    tone(freq(C5, -2), { dur: 0.06, type: 'square', gain: 0.7 })
    tone(freq(C5, 5), { at: c.currentTime + 0.05, dur: 0.09, type: 'square', gain: 0.6 })
    tone(freq(C5, 12), { at: c.currentTime + 0.11, dur: 0.18, gain: 0.8 })
  },
  /** Bossens fniss när svaret var fel. */
  bossFniss(): void {
    const c = ensure(); if (!c) return
    tone(freq(C5, -14), { dur: 0.09, type: 'square', gain: 0.45 })
    tone(freq(C5, -12), { at: c.currentTime + 0.1, dur: 0.09, type: 'square', gain: 0.45 })
  },
  /** Fanfar — boss besegrad, moment klart. */
  fanfar(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    const notes = [0, 4, 7, 12, 12, 16]
    notes.forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.11, dur: i >= 4 ? 0.4 : 0.14, gain: 0.9 }))
  },
  /** STOR fanfar — världsboss besegrad (klimax ska LÅTA som klimax). */
  fanfarStor(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    // Längre stigande fras + avslutande treklang som ringer ut.
    const run = [0, 4, 7, 12, 16, 19, 24]
    run.forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.13, dur: 0.18, gain: 0.9 }))
    ;[12, 16, 19].forEach((n) => tone(freq(C5, n), { at: t + run.length * 0.13 + 0.05, dur: 1.1, gain: 0.85 }))
    tone(freq(C5, -12), { at: t + run.length * 0.13 + 0.05, dur: 1.2, type: 'sine', gain: 1.0 })
  },
  /** Streak-milstolpe — lågan växer! */
  streak(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    ;[0, 5, 9, 12].forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.09, dur: 0.2, gain: 0.85 }))
    tone(freq(C5, 17), { at: t + 4 * 0.09, dur: 0.5, gain: 0.9, slideTo: freq(C5, 24) })
  },
  /** Ny värld avslöjas — Pi anländer. Ljus, stigande "vägen öppnas"-fanfar. */
  varldUpp(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    ;[0, 4, 7, 12, 16].forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.11, dur: 0.22, gain: 0.85 }))
    ;[12, 19].forEach((n) => tone(freq(C5, n), { at: t + 5 * 0.11 + 0.03, dur: 0.7, gain: 0.85 }))
  },
  /** Nytt rekord / stjärnnivå. */
  rekord(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    ;[0, 7, 12, 19, 24].forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.07, dur: 0.16, gain: 0.85 }))
  },
  /** Skattkista öppnas — kort, glittrig uppåtstuds. */
  skatt(): void {
    const c = ensure(); if (!c) return
    const t = c.currentTime
    ;[0, 12, 19, 24].forEach((n, i) => tone(freq(C5, n), { at: t + i * 0.06, dur: 0.13, type: 'triangle', gain: 0.8 }))
    // Glittrande topp som ringer ut.
    ;[28, 31].forEach((n, i) => tone(freq(C5, n), { at: t + 0.24 + i * 0.05, dur: 0.3, gain: 0.5 }))
  },
  /** Combo-pling — stiger med combons längd. */
  combo(steps: number): void {
    tone(freq(C5, 12 + Math.min(steps, 8)), { dur: 0.18, gain: 0.8 })
  },
  /** Whoosh — skärmbyte/start. */
  whoosh(): void {
    tone(220, { dur: 0.28, type: 'sine', gain: 0.4, slideTo: 880 })
  },
  /** Vindspelet — några klara toner som klingar ut. */
  klang(): void {
    const c = ensure(); if (!c) return
    for (const [i, s] of [12, 7, 16, 9].entries()) tone(freq(C5, s), { at: c.currentTime + i * 0.17, dur: 0.7, type: 'sine', gain: 0.4 })
  },
  /** Lägrets trumma — tre mjuka dunk. */
  trumma(): void {
    const c = ensure(); if (!c) return
    for (const [i, f] of [110, 110, 147].entries()) tone(f, { at: c.currentTime + i * 0.22, dur: 0.2, type: 'sine', gain: 0.9, slideTo: f * 0.6 })
  },
  /** Såpbubblor — små stigande blipp. */
  bubblor(): void {
    const c = ensure(); if (!c) return
    for (const [i, s] of [0, 4, 7, 12, 9].entries()) tone(freq(C5, s), { at: c.currentTime + i * 0.13, dur: 0.1, type: 'sine', gain: 0.35, slideTo: freq(C5, s + 5) })
  },
  /** Rätt i blixten: kort och ljust, skilt från knappsatsens klick — barnet
      tittar på knapparna och behöver HÖRA kvittensen. */
  blixtRatt(): void {
    tone(freq(C5, 12), { dur: 0.09, type: 'triangle', gain: 0.75, slideTo: freq(C5, 16) })
  },
  /** Inte rätt i kollen: mjukt och neutralt, inte samma ljud som en knapp. */
  nastan(): void {
    tone(freq(C5, -5), { dur: 0.2, type: 'sine', gain: 0.5 })
  },
  /** Något rör sig bakom stenen eller busken — torra små raspar. */
  prassel(): void {
    const c = ensure(); if (!c) return
    for (const [i, f] of [190, 240, 170, 260].entries()) tone(f, { at: c.currentTime + i * 0.07, dur: 0.05, type: 'square', gain: 0.18, slideTo: f * 0.7 })
  },
  /** En ny vän eller en som gömt sig: två hopp och ett litet läte. */
  tittut(): void {
    const c = ensure(); if (!c) return
    for (const [i, s] of [0, 5].entries()) tone(freq(C5, s), { at: c.currentTime + i * 0.13, dur: 0.12, type: 'sine', gain: 0.6, slideTo: freq(C5, s + 7) })
    for (const [i, s] of [12, 16, 19].entries()) tone(freq(C5, s), { at: c.currentTime + 0.32 + i * 0.08, dur: 0.22, type: 'triangle', gain: 0.6 })
  },
  /** Köp i handelsboden — två mynt mot varandra. */
  mynt(): void {
    const c = ensure(); if (!c) return
    for (const [i, s] of [19, 24].entries()) tone(freq(C5, s), { at: c.currentTime + i * 0.08, dur: 0.25, type: 'triangle', gain: 0.5 })
  },
  /** Bossen sätter sig: en djup duns och en suck av lättnad. */
  duns(): void {
    const c = ensure(); if (!c) return
    tone(130, { dur: 0.3, type: 'sine', gain: 1, slideTo: 48 })
    tone(freq(C5, -5), { at: c.currentTime + 0.35, dur: 0.5, type: 'triangle', gain: 0.45, slideTo: freq(C5, -12) })
  },
  /** Hoppbäcken: varje sten har sin ton, så hopp på 3 och hopp på 4 blir två
      olika melodier. Femtonsskala: allt klingar ihop. */
  hopp(stone: number, low = false): void {
    const scale = [0, 2, 4, 7, 9]
    const n = scale[stone % 5] + 12 * (Math.floor(stone / 5) % 2) - (low ? 12 : 0)
    tone(freq(C5, n), { dur: 0.22, type: low ? 'sine' : 'triangle', gain: 0.7 })
  },
  ackord(): void {
    const c = ensure(); if (!c) return
    for (const n of [0, 4, 7, 12]) tone(freq(C5, n), { at: c.currentTime, dur: 1, type: 'triangle', gain: 0.55 })
  },
  plask(): void {
    tone(420, { dur: 0.28, type: 'sine', gain: 0.8, slideTo: 90 })
  },
  /** Tick — sista sekunderna i blixtpasset. */
  tick(): void {
    tone(freq(C5, 12), { dur: 0.04, type: 'square', gain: 0.35 })
  },
}

/* ---------- Musik: stegsekvenser i chiptune-stil ---------- */

interface MoodDef {
  tempo: number // BPM, åttondelar spelas
  wave: OscillatorType
  base: number
  /** Melodi i halvtonssteg från basen; null = paus. Loopas. */
  melody: (number | null)[]
  /** Baston varannan/var fjärde steg; null = paus. */
  bass: (number | null)[]
  melodyGain: number
}

const A3 = 220
const MOODS: Record<MusicMood, MoodDef> = {
  // Äventyrsmusik: lugn pentatonisk vandring, dur.
  varld: {
    tempo: 96, wave: 'triangle', base: A3 * (2 ** (3 / 12)), // C4
    melody: [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12, 9, 7, 4, null,
             2, 4, 7, 9, 12, 9, 7, 4, 7, 4, 2, 0, 2, 4, 0, null],
    bass: [-12, null, null, null, -5, null, null, null, -3, null, null, null, -7, null, null, null,
           -12, null, null, null, -5, null, null, null, -3, null, null, null, -5, null, -7, null],
    melodyGain: 0.8,
  },
  // Bossmusik: moll, drivande basgång.
  boss: {
    tempo: 138, wave: 'square', base: A3, // A3 moll
    melody: [0, null, 3, 0, 5, 3, 0, -2, 0, null, 3, 5, 7, 5, 3, 2,
             0, null, 3, 0, 8, 7, 5, 3, 2, 3, 5, 3, 2, 0, -2, null],
    bass: [-12, -12, null, -12, -12, null, -9, null, -12, -12, null, -12, -7, null, -9, null,
           -12, -12, null, -12, -12, null, -9, null, -5, null, -7, null, -12, null, -12, null],
    melodyGain: 0.5,
  },
  // Blixtmusik: snabb puls, framåt.
  blixt: {
    tempo: 160, wave: 'triangle', base: A3 * (2 ** (5 / 12)), // D4
    melody: [0, 7, 12, 7, 0, 7, 12, 14, 0, 7, 12, 7, 2, 9, 14, 9],
    bass: [-12, null, -12, null, -10, null, -10, null, -12, null, -12, null, -7, null, -5, null],
    melodyGain: 0.7,
  },
}

export function startMusic(mood: MusicMood): void {
  if (!unlocked) {
    pendingMood = mood
    return
  }
  if (currentMood === mood && stepTimer !== null) return
  stopMusic()
  const c = ensure()
  if (!c) return
  currentMood = mood
  const def = MOODS[mood]
  const stepSeconds = 60 / def.tempo / 2 // åttondelar
  let step = 0
  const playStep = (): void => {
    const at = c.currentTime + 0.02
    const m = def.melody[step % def.melody.length]
    const b = def.bass[step % def.bass.length]
    if (m !== null) tone(freq(def.base, m), { at, dur: stepSeconds * 0.9, type: def.wave, gain: def.melodyGain, bus: 'music' })
    if (b !== null) tone(freq(def.base, b), { at, dur: stepSeconds * 1.7, type: 'sine', gain: 1.0, bus: 'music' })
    step++
  }
  playStep()
  stepTimer = window.setInterval(playStep, stepSeconds * 1000)
}

export function stopMusic(): void {
  if (stepTimer !== null) {
    window.clearInterval(stepTimer)
    stepTimer = null
  }
  currentMood = null
  pendingMood = null
}

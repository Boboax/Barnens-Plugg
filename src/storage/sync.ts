import { mergeUseCounts } from '../engine/use-counts'
import type { ChatLogEntry, ChildProfile, Household, Reward } from '../domain/types'
import { PROFILE_SCHEMA_VERSION } from '../domain/types'
import { migrate } from './db'
import { grantedYears, recomputeAvailability } from '../engine/progress'
import { blixtBlockedMoments } from '../engine/blixt'
import { backToYear, retrainMoments } from '../engine/retrain'

/* ============================================================
   Familjesynk via förälderns EGEN Cloudflare Worker.

   Medvetet val med föräldern (aug 2026, se docs/PEDAGOGIK.md):
   grundprincipen "all data lokalt" mjukas upp till "lokalt +
   förälderns eget moln" — synken är frivillig, ägs helt av
   föräldern (egen Worker, egen KV, egen hemlighet) och kan
   raderas när som helst. Workern finns i cloud/sync-worker.js,
   uppsättningsguiden i docs/SYNC.md.

   Krockregel: nyaste versionen av VARJE BARN vinner (updatedAt).
   Så kan mellanbarnet spela på en platta och äldsta barnet på en annan
   samtidigt — det enda som inte går är SAMMA barn på två
   enheter på en gång (sist uppladdad vinner då).
   ============================================================ */

export interface SyncConfig {
  endpoint: string
  secret: string
}

/** Enhetshemligheter som ALDRIG lämnar enheten — varken i exportfilen
    eller i synkdatat: AI-nyckeln, PIN-hashen (med kontrollfråga och
    återställningsspår, som hör till just den enhetens PIN) och
    synkhemligheten själv. */
export function stripDeviceSecrets(household: Household): Household {
  const { chat, parentPinHash, pinRecovery, pinResetAt, sync, ...rest } = household
  void chat
  void parentPinHash
  void pinRecovery
  void pinResetAt
  void sync
  return rest as Household
}

/**
 * "Läs in kopia": kopian ersätter barnens data, men enhetens egna
 * hemligheter står kvar. Kopian innehåller dem aldrig (stripDeviceSecrets),
 * så förut försvann PIN-koden vid inläsning — föräldraläget stod öppet tills
 * någon valde en ny kod, och den som kom dit först valde den (dec 2026).
 *
 * Kvar: PIN-koden med kontrollfråga och återställningsspår, och AI-nyckeln.
 * Familjesynken slås däremot AV, som förut: annars hade nästa synk hämtat
 * nyare barn från molnet och skrivit över den kopia föräldern just valt att
 * gå tillbaka till. Föräldern slår på synken igen när kopian ska gälla.
 *
 * Enhetens värden vinner alltid — även över en gammal exportfil från tiden
 * innan hemligheterna ströks ur exporten.
 */
export function keepDeviceSecrets(device: Household, incoming: Household): Household {
  const next: Household = { ...stripDeviceSecrets(incoming) }
  if (device.parentPinHash) next.parentPinHash = device.parentPinHash
  if (device.pinRecovery) next.pinRecovery = device.pinRecovery
  if (device.pinResetAt) next.pinResetAt = device.pinResetAt
  if (device.chat) next.chat = device.chat
  return next
}

/** När ändrades barnet senast? Gamla profiler saknar updatedAt —
    då duger senaste svaret, och allra sist skapelsedatumet. */
const childStamp = (c: ChildProfile): string =>
  c.updatedAt ?? c.answers[c.answers.length - 1]?.at ?? c.createdAt

/** Senaste SVARET — det som faktiskt är framsteg. Svar daterade i
    FRAMTIDEN räknas inte: en platta med framflyttat datum (eller fel
    klocka) vann annars över verkliga, senare pass från andra plattor ända
    tills det riktiga datumet hunnit ikapp. En timmes marginal för klockor
    som går lite olika. */
const lastAnswerAt = (c: ChildProfile): string => {
  const limit = new Date(Date.now() + 3_600_000).toISOString()
  for (let i = (c.answers?.length ?? 0) - 1; i >= 0; i--) {
    const at = c.answers[i]?.at
    if (typeof at === 'string' && at <= limit) return at
  }
  return ''
}

/**
 * Är `a` en nyare version av barnet än `b`? Senaste svaret avgör först,
 * updatedAt bara när svaren är desamma.
 *
 * Bakgrund (dec 2026): en platta som legat öppen sedan i söndags stämplade
 * sin gamla version med dagens klockslag så fort tiden började ticka — och
 * skrev då över måndagens pass från den andra plattan. Tidsbokföring och
 * andra småändringar får aldrig väga tyngre än räknade uppgifter.
 */
const isNewer = (a: ChildProfile, b: ChildProfile): boolean => {
  const [aa, ba] = [lastAnswerAt(a), lastAnswerAt(b)]
  return aa !== ba ? aa > ba : childStamp(a) > childStamp(b)
}

/** Belöningarna slås ihop per belöning (inte per barn): förälderns nya
    belöning på en platta får inte försvinna för att barnet tränat på en
    annan. Tidsstämplarna (uppnådd/inlöst/firad) behålls från den sida som
    har dem; borttagna belöningar stannar borta via removedRewardIds. */
function mergeRewards(local: Reward[], remote: Reward[], gone: Set<string>, childKept: (id: string) => boolean): Reward[] {
  const out = new Map<string, Reward>()
  let changed = false
  for (const r of local) {
    if (gone.has(r.id) || !childKept(r.childId)) { changed = true; continue }
    out.set(r.id, r)
  }
  for (const r of remote) {
    if (gone.has(r.id) || !childKept(r.childId)) continue
    const l = out.get(r.id)
    if (!l) { out.set(r.id, r); changed = true; continue }
    const earnedAt = l.earnedAt ?? r.earnedAt
    const redeemedAt = l.redeemedAt ?? r.redeemedAt
    const celebratedAt = l.celebratedAt ?? r.celebratedAt
    if (earnedAt !== l.earnedAt || redeemedAt !== l.redeemedAt || celebratedAt !== l.celebratedAt) {
      out.set(r.id, { ...l, earnedAt, redeemedAt, celebratedAt })
      changed = true
    }
  }
  return changed ? [...out.values()] : local
}

/** Per dag: den största siffran från någon av sidorna (tid kan bara växa). */
function maxPerDay(a: Record<string, number> | undefined, b: Record<string, number> | undefined): Record<string, number> | undefined {
  if (!b) return a
  if (!a) return b
  let out = a
  for (const [day, v] of Object.entries(b)) {
    if ((a[day] ?? 0) < v) { if (out === a) out = { ...a }; out[day] = v }
  }
  return out
}

/**
 * Vinnaren (nyaste svaren) får med sig det som INTE är svar från den andra
 * sidan: förälderns färskaste inställningar och dagens tid. Annars kunde en
 * sänkt tidsgräns eller en avstängd chatt försvinna för att barnet svarade
 * på en annan platta en minut senare (granskningen dec 2026).
 * Returnerar SAMMA objekt när inget behövde hämtas.
 */
function carryOver(winner: ChildProfile, other: ChildProfile): ChildProfile {
  let next = winner
  if ((other.settingsUpdatedAt ?? '') > (winner.settingsUpdatedAt ?? '')) {
    next = {
      ...next,
      dailyLimitMinutes: other.dailyLimitMinutes,
      selfExtraLimitMinutes: other.selfExtraLimitMinutes,
      chatEnabled: other.chatEnabled,
      hero: other.hero,
      schoolYear: other.schoolYear,
      settingsUpdatedAt: other.settingsUpdatedAt,
    }
    // Ny årskurs flyttar årsgrinden — tillgängligheten räknas om, som i updateChild.
    if (other.schoolYear !== winner.schoolYear) {
      next = { ...next, skills: recomputeAvailability(next.skills, grantedYears(next), blixtBlockedMoments(next)) }
    }
  }
  // Förälderns ingrepp i framstegen spelas upp på vinnaren om den inte
  // redan sett det: "träna om" på förälderns platta försvann annars tyst
  // när barnet samtidigt räknade på en annan.
  const edit = other.parentEdit
  if (edit && edit.at > (next.parentEdit?.at ?? '')) {
    const day = edit.at.slice(0, 10)
    const applied = edit.kind === 'retrain' ? retrainMoments(next, edit.momentIds, day) : backToYear(next, edit.year, day)
    next = { ...applied, parentEdit: edit }
  }
  const usageSeconds = maxPerDay(next.usageSeconds, other.usageSeconds) ?? next.usageSeconds
  const extraSeconds = maxPerDay(next.extraSeconds, other.extraSeconds)
  const selfExtraSeconds = maxPerDay(next.selfExtraSeconds, other.selfExtraSeconds)
  if (usageSeconds !== next.usageSeconds || extraSeconds !== next.extraSeconds || selfExtraSeconds !== next.selfExtraSeconds) next = { ...next, usageSeconds, extraSeconds, selfExtraSeconds }
  const useCounts = mergeUseCounts(next.useCounts, other.useCounts)
  if (useCounts !== next.useCounts) next = { ...next, useCounts }
  return next
}

/** Chattloggen slås ihop rad för rad (inte per barn): ett avböjt meddelande
    som var barnets sista händelse ska ändå nå förälderns platta. Samma
    ringbuffert som i appen (400 rader). */
const chatKey = (e: ChatLogEntry): string => `${e.at}|${e.childId}|${e.role}|${e.text.length}|${e.text.slice(0, 24)}`
function mergeChatLog(local: ChatLogEntry[], remote: ChatLogEntry[], childKept: (id: string) => boolean): ChatLogEntry[] {
  const seen = new Set(local.map(chatKey))
  const extra = remote.filter((e) => !seen.has(chatKey(e)))
  const dropped = local.some((e) => !childKept(e.childId))
  if (extra.length === 0 && !dropped) return local
  const all = [...local, ...extra].filter((e) => childKept(e.childId)).sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)).slice(-400)
  // Bara äldre rader som ändå faller utanför ringbufferten → inget nytt.
  return all.length === local.length && all.every((e, i) => e === local[i]) ? local : all
}

/**
 * Slå ihop lokalt och hämtat hushåll. Per barn vinner versionen med de
 * senaste svaren (isNewer), men förälderns inställningar och dagens tid
 * följer sin egen färskaste sida (carryOver). Belöningar slås ihop per
 * belöning och chattloggen rad för rad. Enhetsfält (PIN, AI-nyckel,
 * synkinställning, blixtmål) behålls alltid från den lokala sidan.
 */
export function mergeHouseholds(local: Household, remote: Household | null): Household {
  if (!remote || !Array.isArray(remote.children)) return local
  // Borttagna profiler är borta på BÅDA sidor — annars väcker molnet (eller
  // en annan platta) liv i ett barn som föräldern tagit bort.
  const localRemoved = local.removedChildIds ?? []
  const removed = new Set([...localRemoved, ...(remote.removedChildIds ?? [])])
  const newlyRemoved = removed.size > localRemoved.length
  const byId = new Map<string, ChildProfile>()
  for (const c of local.children) if (!removed.has(c.id)) byId.set(c.id, c)
  let childrenChanged = false
  for (const rc of remote.children) {
    if (removed.has(rc.id)) continue
    const lc = byId.get(rc.id)
    const merged = !lc ? rc : isNewer(rc, lc) ? carryOver(rc, lc) : carryOver(lc, rc)
    if (merged !== lc) { byId.set(rc.id, merged); childrenChanged = true }
  }
  // Inget nyare i molnet → samma objekt tillbaka. Då kan UI:t slå ihop med
  // en funktionell uppdatering utan att trigga en ny sparning/uppladdning.
  const schemaVersion = Math.max(local.schemaVersion ?? 1, remote.schemaVersion ?? 1)
  const localGone = local.removedRewardIds ?? []
  const goneRewards = new Set([...localGone, ...(remote.removedRewardIds ?? [])])
  const childKept = (id: string): boolean => byId.has(id)
  const rewards = mergeRewards(local.rewards ?? [], remote.rewards ?? [], goneRewards, childKept)
  const rewardsSame = rewards === local.rewards && goneRewards.size === localGone.length
  const chatLog = mergeChatLog(local.chatLog ?? [], remote.chatLog ?? [], childKept)
  const shareNewer = (remote.analysisShare?.at ?? '') > (local.analysisShare?.at ?? '')
  if (!shareNewer && !childrenChanged && !newlyRemoved && rewardsSame && chatLog === local.chatLog && schemaVersion === local.schemaVersion) return local
  return {
    ...local,
    children: [...byId.values()],
    rewards,
    removedRewardIds: goneRewards.size > 0 ? [...goneRewards] : undefined,
    chatLog,
    removedChildIds: removed.size > 0 ? [...removed] : undefined,
    ...(shareNewer ? { analysisShare: remote.analysisShare } : {}),
    schemaVersion,
  }
}

/**
 * Saknar molnet något som den här plattan har? Två plattor som synkar i
 * samma ögonblick kan skriva över varandra (hämta–slå ihop–ladda upp är
 * inte odelbart), och den som laddade upp först märkte det förr aldrig.
 * Används för en kontrollhämtning strax efter varje uppladdning.
 */
export function remoteLacks(local: Household, remote: Household | null): boolean {
  if (!remote) return true
  return mergeHouseholds(remote, stripDeviceSecrets(local)) !== remote
}

/**
 * Inläst kopia: ett barn som tagits bort (och därför står i
 * removedChildIds på plattor och i molnet) får ett NYTT id, med belöningar
 * och chattlogg omflyttade. Annars tog familjesynken bort barnet igen vid
 * första rundan — kopian gick inte att ångra med (granskningen dec 2026).
 */
export function reviveRemoved(current: Household, incoming: Household, newId: (old: string) => string): Household {
  const gone = new Set(current.removedChildIds ?? [])
  const map = new Map<string, string>()
  for (const c of incoming.children) if (gone.has(c.id)) map.set(c.id, newId(c.id))
  if (map.size === 0) return incoming
  const id = (old: string): string => map.get(old) ?? old
  return {
    ...incoming,
    children: incoming.children.map((c) => (map.has(c.id) ? { ...c, id: id(c.id) } : c)),
    rewards: (incoming.rewards ?? []).map((r) => (map.has(r.childId) ? { ...r, childId: id(r.childId) } : r)),
    chatLog: (incoming.chatLog ?? []).map((e) => (map.has(e.childId) ? { ...e, childId: id(e.childId) } : e)),
  }
}

/** Hämta molnets hushåll. null = molnet är tomt (första synken). */
export async function pullRemote(cfg: SyncConfig): Promise<Household | null> {
  // Timeout: appstarten får aldrig hänga på ett dött nät (iPad offline).
  const ctrl = new AbortController()
  const t = window.setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(cfg.endpoint, {
      headers: { Authorization: `Bearer ${cfg.secret}` },
      signal: ctrl.signal,
    })
    if (res.status === 401) throw new Error('Fel familjekod — kontrollera synkinställningen.')
    if (!res.ok) throw new Error(`Synktjänsten svarade ${res.status}.`)
    const data = (await res.json()) as Household | null
    if (data === null) return null
    if (!Array.isArray(data.children)) throw new Error('Oväntat svar från synktjänsten.')
    // Samma spärr som för exportfilen: ett moln från en NYARE appversion
    // kan bära fält den här versionen inte förstår — och migrate stämplade
    // förr ner versionen och laddade upp den igen.
    if ((data.schemaVersion ?? 1) > PROFILE_SCHEMA_VERSION) {
      throw new Error('En annan platta har en nyare version av appen. Uppdatera appen här, så fungerar synken igen.')
    }
    // Molnet kan bära en äldre schemaversion (annan enhet, äldre app).
    return migrate(data)
  } finally {
    window.clearTimeout(t)
  }
}

/** Ladda upp hushållet (utan enhetshemligheter). */
export async function pushRemote(cfg: SyncConfig, household: Household): Promise<void> {
  const res = await fetch(cfg.endpoint, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${cfg.secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(stripDeviceSecrets(household)),
  })
  if (!res.ok) throw new Error(`Synktjänsten svarade ${res.status}.`)
}

/**
 * En synkrunda: HÄMTA molnet, slå ihop, ladda upp det sammanslagna.
 * Varje uppladdning går hit — aldrig rakt upp med enbart lokal data.
 * Förr laddade appen upp enhetens hushåll fem sekunder efter en ändring
 * utan att först hämta; en nyss påkopplad platta (eller en som startat
 * offline) skrev då över molnet med sina egna profiler och syskonens
 * framsteg från andra plattor försvann ur molnet.
 * Returnerar molnets version så att anroparen kan slå in den i sitt
 * aktuella tillstånd (det kan ha ändrats under nätverksanropet).
 */
export async function syncRound(cfg: SyncConfig, local: Household): Promise<{ remote: Household | null; merged: Household }> {
  const remote = await pullRemote(cfg)
  const merged = mergeHouseholds(local, remote)
  await pushRemote(cfg, merged)
  return { remote, merged }
}

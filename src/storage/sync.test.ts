import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChildProfile, Household } from '../domain/types'
import { emptyPetProgress } from '../domain/pet-home'
import { keepDeviceSecrets, mergeHouseholds, stripDeviceSecrets, syncRound } from './sync'
import { changeCamp } from '../engine/camp'
import { migrate } from './db'

/* Familjesynkens krockregel: nyaste versionen av VARJE BARN vinner, och
   barnets belöningar + chattlogg följer sin vinnande sida. Enhetsfält
   (PIN, AI-nyckel, synkhemlighet) lämnar aldrig enheten. */

const kid = (id: string, updatedAt: string, name = id): ChildProfile => ({
  id, name, color: '#000', birthYear: 2017, schoolYear: '2',
  createdAt: '2026-01-01T00:00:00Z', updatedAt,
  skills: {}, answers: [],
  diagnosis: { passesDone: 0, passesTotal: 2, done: false, probes: [] },
  dailyLimitMinutes: 20, usageSeconds: {}, chatEnabled: false, petProgress: emptyPetProgress(),
  streak: { days: 0, lastActiveDate: '' },
})

const home = (children: ChildProfile[], extra: Partial<Household> = {}): Household => ({
  schemaVersion: 1, children, rewards: [], chatLog: [], ...extra,
})

describe('familjesynk: sammanslagning per barn', () => {
  it('nyaste versionen av varje barn vinner — oberoende av sida', () => {
    const local = home([kid('a', '2026-08-01T10:00:00Z', 'A-lokal'), kid('b', '2026-08-05T10:00:00Z', 'B-lokal')])
    const remote = home([kid('a', '2026-08-03T10:00:00Z', 'A-moln'), kid('b', '2026-08-02T10:00:00Z', 'B-moln')])
    const merged = mergeHouseholds(local, remote)
    expect(merged.children.find((c) => c.id === 'a')?.name).toBe('A-moln') // molnet nyare
    expect(merged.children.find((c) => c.id === 'b')?.name).toBe('B-lokal') // lokalt nyare
  })

  it('barn som bara finns på en sida behålls (nytt syskon på annan enhet)', () => {
    const local = home([kid('a', '2026-08-01T10:00:00Z')])
    const remote = home([kid('a', '2026-07-01T10:00:00Z'), kid('c', '2026-08-01T10:00:00Z')])
    const merged = mergeHouseholds(local, remote)
    expect(merged.children.map((c) => c.id).sort()).toEqual(['a', 'c'])
  })

  it('chattlogg och belöningar slås ihop från båda sidor', () => {
    const reward = (id: string, childId: string, title: string) =>
      ({ id, childId, title, emoji: 'bok', target: { type: 'sessions' as const, count: 3 },
        createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 } })
    const local = home([kid('a', '2026-08-01T10:00:00Z')], {
      rewards: [reward('r1', 'a', 'gammal')], chatLog: [{ at: '1', childId: 'a', role: 'child', text: 'lokal' }],
    })
    const remote = home([kid('a', '2026-08-02T10:00:00Z')], {
      rewards: [reward('r2', 'a', 'ny')], chatLog: [{ at: '2', childId: 'a', role: 'child', text: 'moln' }],
    })
    const merged = mergeHouseholds(local, remote)
    expect(merged.rewards.map((r) => r.id).sort()).toEqual(['r1', 'r2'])
    expect(merged.chatLog.map((e) => e.text)).toEqual(['lokal', 'moln'])
  })

  it('tomt moln (första synken) och trasigt svar lämnar allt orört', () => {
    const local = home([kid('a', '2026-08-01T10:00:00Z')])
    expect(mergeHouseholds(local, null)).toBe(local)
    expect(mergeHouseholds(local, {} as Household)).toBe(local)
  })

  it('gamla profiler utan updatedAt jämförs via senaste svar/skapelse', () => {
    const oldLocal = { ...kid('a', ''), updatedAt: undefined, answers: [{ at: '2026-08-04T10:00:00Z' } as never] }
    const newerRemote = { ...kid('a', '2026-08-05T10:00:00Z', 'moln'), answers: [{ at: '2026-08-05T09:00:00Z' } as never] }
    const merged = mergeHouseholds(home([oldLocal]), home([newerRemote]))
    expect(merged.children[0].name).toBe('moln')
  })

  /* Granskningen dec 2026: en platta som legat öppen sedan i söndags
     stämplade sin gamla version med dagens tid (tidsbokföringen) och skrev
     över måndagens pass från den andra plattan. */
  it('en gammal version med färsk tidsstämpel skriver inte över nyare svar', () => {
    const svar = (at: string) => ({ at } as never)
    const mandag = { ...kid('a', '2026-12-14T17:00:00Z', 'måndagens pass'), answers: [svar('2026-12-13T16:00:00Z'), svar('2026-12-14T16:59:00Z')] }
    const gammalPlatta = { ...kid('a', '2026-12-15T16:00:05Z', 'söndagens läge'), answers: [svar('2026-12-13T16:00:00Z')] }
    expect(mergeHouseholds(home([gammalPlatta]), home([mandag])).children[0].name).toBe('måndagens pass')
    expect(mergeHouseholds(home([mandag]), home([gammalPlatta])).children[0].name).toBe('måndagens pass')
    // Samma svar på båda sidor → senaste ändringen (t.ex. ett köp i lägret) vinner som förut.
    const kop = { ...mandag, updatedAt: '2026-12-14T18:00:00Z', name: 'köp i lägret' }
    expect(mergeHouseholds(home([mandag]), home([kop])).children[0].name).toBe('köp i lägret')
  })

  it('förälderns inställning och extratid överlever att barnet svarar på en annan platta', () => {
    const svar = (at: string) => ({ at } as never)
    // Förälderns platta: stänger av chatten och sänker gränsen 15:05, ger 10 min extra.
    const foralder = { ...kid('a', '2026-12-19T15:05:00Z'), answers: [svar('2026-12-19T15:00:00Z')],
      chatEnabled: false, dailyLimitMinutes: 10, settingsUpdatedAt: '2026-12-19T15:05:00Z', extraSeconds: { '2026-12-19': 600 }, usageSeconds: { '2026-12-19': 300 } }
    // Barnets platta: svarar 15:06 med de gamla inställningarna.
    const barn = { ...kid('a', '2026-12-19T15:06:00Z'), answers: [svar('2026-12-19T15:00:00Z'), svar('2026-12-19T15:06:00Z')],
      chatEnabled: true, dailyLimitMinutes: 20, usageSeconds: { '2026-12-19': 660 } }
    for (const [l, r] of [[foralder, barn], [barn, foralder]]) {
      const c = mergeHouseholds(home([l]), home([r])).children[0]
      expect(c.answers).toHaveLength(2) // barnets svar finns kvar
      expect(c).toMatchObject({ chatEnabled: false, dailyLimitMinutes: 10 })
      expect(c.extraSeconds).toEqual({ '2026-12-19': 600 })
      expect(c.usageSeconds).toEqual({ '2026-12-19': 660 })
    }
    // Redan sammanslaget → samma objekt, ingen ny synkrunda.
    const klar = home([mergeHouseholds(home([foralder]), home([barn])).children[0]])
    expect(mergeHouseholds(klar, home([barn]))).toBe(klar)
    expect(mergeHouseholds(klar, home([foralder]))).toBe(klar)
  })

  it('ett chattmeddelande som är barnets sista händelse når den andra plattan', () => {
    const rad = (at: string, text: string) => ({ at, childId: 'a', role: 'child' as const, text })
    const a = home([kid('a', '2026-12-19T15:00:00Z')], { chatLog: [rad('1', 'hej'), rad('3', 'avböjt')] })
    const b = home([kid('a', '2026-12-19T15:00:00Z')], { chatLog: [rad('1', 'hej'), rad('2', 'från b')] })
    expect(mergeHouseholds(b, a).chatLog.map((e) => e.text)).toEqual(['hej', 'från b', 'avböjt'])
    expect(mergeHouseholds(a, b).chatLog.map((e) => e.text)).toEqual(['hej', 'från b', 'avböjt'])
    const klar = mergeHouseholds(a, b)
    expect(mergeHouseholds(klar, a)).toBe(klar)
  })

  it('förälderns belöning överlever att barnet tränat på en annan platta', () => {
    const reward = (id: string, extra: object = {}) =>
      ({ id, childId: 'a', title: id, emoji: 'bok', target: { type: 'sessions' as const, count: 3 },
        createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 }, ...extra })
    const foralder = home([kid('a', '2026-08-01T10:00:00Z')], { rewards: [reward('bio'), reward('glass', { redeemedAt: 'x' })] })
    const barn = home([kid('a', '2026-08-02T10:00:00Z')], { rewards: [reward('glass', { earnedAt: 'y' })] })
    for (const [l, r] of [[foralder, barn], [barn, foralder]]) {
      const m = mergeHouseholds(l, r)
      expect(m.rewards.map((x) => x.id).sort()).toEqual(['bio', 'glass'])
      expect(m.rewards.find((x) => x.id === 'glass')).toMatchObject({ redeemedAt: 'x', earnedAt: 'y' })
    }
  })

  it('en borttagen belöning kommer inte tillbaka från den andra plattan', () => {
    const r = { id: 'bio', childId: 'a', title: 'Bio', emoji: 'bok', target: { type: 'sessions' as const, count: 3 },
      createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 } }
    const tagitBort = home([kid('a', '2026-08-01T10:00:00Z')], { removedRewardIds: ['bio'] })
    const harKvar = home([kid('a', '2026-08-01T10:00:00Z')], { rewards: [r] })
    expect(mergeHouseholds(tagitBort, harKvar).rewards).toEqual([])
    const m = mergeHouseholds(harKvar, tagitBort)
    expect(m.rewards).toEqual([])
    expect(m.removedRewardIds).toEqual(['bio'])
  })

  it('inget nytt i molnet ger samma objekt tillbaka (ingen ny synkrunda)', () => {
    const r = { id: 'bio', childId: 'a', title: 'Bio', emoji: 'bok', target: { type: 'sessions' as const, count: 3 },
      createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 } }
    const local = home([kid('a', '2026-08-01T10:00:00Z')], { rewards: [r] })
    expect(mergeHouseholds(local, home([kid('a', '2026-08-01T10:00:00Z')], { rewards: [{ ...r }] }))).toBe(local)
  })

  it('enhetsfält behålls lokalt och strippas ur synkdatat', () => {
    const local = home([kid('a', '2026-08-01T10:00:00Z')], {
      parentPinHash: 'hash', chat: { provider: 'gemini', apiKey: 'nyckel' },
      sync: { endpoint: 'https://x', secret: 'kod' },
      pinRecovery: { question: 'fråga', answerHash: 'svarshash' }, pinResetAt: '2026-12-18T10:00:00Z',
    })
    const merged = mergeHouseholds(local, home([kid('a', '2026-08-02T10:00:00Z')]))
    expect(merged.parentPinHash).toBe('hash')
    expect(merged.sync?.secret).toBe('kod')
    const stripped = stripDeviceSecrets(local)
    expect(stripped.parentPinHash).toBeUndefined()
    expect(stripped.chat).toBeUndefined()
    expect(stripped.sync).toBeUndefined()
    // Kontrollfrågan och återställningsspåret hör till ENHETENS PIN.
    expect(stripped.pinRecovery).toBeUndefined()
    expect(stripped.pinResetAt).toBeUndefined()
    expect(merged.pinRecovery?.question).toBe('fråga')
  })

  it('föremål köpta i lägret på enhet A finns på enhet B efter sammanslagning', () => {
    // Lägret bor på barnet, så köpet reser med barnets nyaste version.
    const at = new Date(2026, 8, 9, 18)
    const camper = (id: string): ChildProfile => ({
      ...kid(id, '2026-09-09T10:00:00Z'),
      // Dagens mattetid och dagens uppgifter gjorda — lägret är öppet.
      usageSeconds: { [at.toISOString().slice(0, 10)]: 20 * 60 },
      answers: Array.from({ length: 8 }, (_, i) => ({
        at: new Date(at.getTime() + i * 1000).toISOString(), momentId: 'm', taskRef: { generatorId: 'g', level: 1, seed: i },
        correct: true, elapsedMs: 9000, context: 'ovning' as const,
      })),
      petProgress: {
        ...emptyPetProgress(), coins: 100, lastPracticeDay: '2026-09-09',
        pets: [{ id: 'p', name: 'Mossa', species: 'woodland-frog', foundAt: 'x', foundInWorldId: 'talens-dal' }],
      },
    })
    const deviceA = home([camper('a'), camper('b')])
    const deviceB = home([camper('a'), camper('b')])

    // På A köper barn a en lykta och ställer fram den (store.patchChild stämplar updatedAt).
    let a = changeCamp(deviceA.children[0], { type: 'buy', itemId: 'camp-lantern', purchaseId: 'lykta-1' }, at)
    a = changeCamp(a, { type: 'place', instanceId: 'lykta-1', point: 'light-1' }, at)
    const afterBuy = { ...deviceA, children: [{ ...a, updatedAt: '2026-09-09T18:00:00Z' }, deviceA.children[1]] }
    // Samtidigt på B: syskonet b byter namn på sin vän.
    const b = changeCamp(deviceB.children[1], { type: 'rename', petId: 'p', name: 'Groddis' }, at)
    const localB = { ...deviceB, children: [deviceB.children[0], { ...b, updatedAt: '2026-09-09T18:01:00Z' }] }

    // A laddar upp (enhetshemligheter strippade, JSON över nätet), B hämtar.
    const uploaded = migrate(JSON.parse(JSON.stringify(stripDeviceSecrets(afterBuy))) as Household)
    const merged = mergeHouseholds(localB, uploaded)
    const mergedA = merged.children.find((c) => c.id === 'a')!
    expect(mergedA.petProgress.items).toEqual([
      { id: 'lykta-1', itemId: 'camp-lantern', boughtAt: at.toISOString(), point: 'light-1' },
    ])
    expect(mergedA.petProgress.coins).toBe(60)
    // Syskonets ändring på B finns kvar — krockregeln gäller per barn.
    expect(merged.children.find((c) => c.id === 'b')!.petProgress.pets[0].name).toBe('Groddis')
  })

  it('inget nyare i molnet → samma objekt (ingen onödig sparning eller runda)', () => {
    const local = home([kid('a', '2026-08-02T10:00:00Z')])
    expect(mergeHouseholds(local, home([kid('a', '2026-08-01T10:00:00Z')]))).toBe(local)
    expect(mergeHouseholds(local, home([kid('a', '2026-08-02T10:00:00Z')]))).toBe(local)
  })
})

describe('familjesynk: borttagna profiler', () => {
  it('en profil som tagits bort lokalt kommer inte tillbaka från molnet', () => {
    const local = home([kid('a', '2026-08-01T10:00:00Z')], { removedChildIds: ['gammal'] })
    const remote = home([kid('a', '2026-08-01T10:00:00Z'), kid('gammal', '2026-08-05T10:00:00Z')])
    const merged = mergeHouseholds(local, remote)
    expect(merged.children.map((c) => c.id)).toEqual(['a'])
    expect(merged.removedChildIds).toEqual(['gammal'])
  })

  it('en borttagning på en annan platta tas bort här också, med belöningar och chatt', () => {
    const reward = { id: 'r', childId: 'b', title: 'x', emoji: 'bok', target: { type: 'sessions' as const, count: 3 },
      createdAt: '2026-08-01', baseline: { momentsMastered: 0, activeDays: 0 } }
    const local = home([kid('a', '2026-08-01T10:00:00Z'), kid('b', '2026-08-09T10:00:00Z')], {
      rewards: [reward], chatLog: [{ at: '1', childId: 'b', role: 'child', text: 'hej' }],
    })
    const remote = home([kid('a', '2026-08-01T10:00:00Z')], { removedChildIds: ['b'] })
    const merged = mergeHouseholds(local, remote)
    expect(merged.children.map((c) => c.id)).toEqual(['a'])
    expect(merged.rewards).toEqual([])
    expect(merged.chatLog).toEqual([])
    // Ingen ny borttagning och inget nyare → samma objekt nästa gång.
    expect(mergeHouseholds(merged, remote)).toBe(merged)
  })

  it('en äldre exportfil kan inte väcka liv i en borttagen profil', () => {
    const file = home([kid('a', '2026-08-01T10:00:00Z'), kid('gammal', '2026-08-01T10:00:00Z')], { removedChildIds: ['gammal'] })
    expect(migrate(file).children.map((c) => c.id)).toEqual(['a'])
  })
})

describe('familjesynk: synkrundan hämtar alltid före uppladdning', () => {
  afterEach(() => vi.unstubAllGlobals())

  /** Ett låtsasmoln: GET ger det som senast laddades upp, PUT sparar. */
  function fakeCloud(initial: Household | null) {
    let stored = initial === null ? 'null' : JSON.stringify(initial)
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', async (_url: string, init?: { method?: string; body?: string }) => {
      if (init?.method === 'PUT') stored = init.body ?? 'null'
      return new Response(init?.method === 'PUT' ? 'ok' : stored, { status: 200 })
    })
    return { read: () => JSON.parse(stored) as Household | null }
  }
  const cfg = { endpoint: 'https://plugg-sync.test', secret: 'kod' }

  it('en nyss påkopplad platta skriver aldrig över syskonens profiler i molnet', async () => {
    // Molnet har redan barn a och b (från deras egna plattor).
    const cloud = fakeCloud(home([kid('a', '2026-08-01T10:00:00Z'), kid('b', '2026-08-01T11:00:00Z')]))
    // Barn c:s platta har bara c lokalt och kopplar på synken.
    const tabletC = home([kid('c', '2026-08-02T09:00:00Z')], { parentPinHash: 'pin', sync: { ...cfg } })
    const { merged } = await syncRound(cfg, tabletC)
    expect(merged.children.map((c) => c.id).sort()).toEqual(['a', 'b', 'c'])
    expect(cloud.read()!.children.map((c) => c.id).sort()).toEqual(['a', 'b', 'c'])
    // Enhetshemligheterna lämnade aldrig plattan.
    expect(cloud.read()!.parentPinHash).toBeUndefined()
    expect(cloud.read()!.sync).toBeUndefined()
  })

  it('första plattan mot ett tomt moln laddar upp sina profiler', async () => {
    const cloud = fakeCloud(null)
    await syncRound(cfg, home([kid('a', '2026-08-01T10:00:00Z')]))
    expect(cloud.read()!.children.map((c) => c.id)).toEqual(['a'])
  })

  it('hämtningen misslyckas (fel kod) → inget laddas upp', async () => {
    let puts = 0
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', async (_url: string, init?: { method?: string }) => {
      if (init?.method === 'PUT') puts++
      return new Response('Fel familjekod', { status: 401 })
    })
    await expect(syncRound(cfg, home([kid('a', '2026-08-01T10:00:00Z')]))).rejects.toThrow('Fel familjekod')
    expect(puts).toBe(0)
  })
})

describe('"Läs in kopia" behåller enhetens hemligheter', () => {
  const empty: Household = { schemaVersion: 1, children: [], rewards: [], chatLog: [] }
  const device: Household = {
    ...empty,
    parentPinHash: 'enhetens-hash',
    pinRecovery: { question: 'Fråga?', answerHash: 'svar-hash' },
    pinResetAt: '2026-12-01T10:00:00.000Z',
    chat: { provider: 'claude', apiKey: 'enhetens-nyckel' },
    sync: { endpoint: 'https://exempel.workers.dev', secret: 'familjekod' },
  }

  it('PIN-kod, kontrollfråga, återställningsspår och AI-nyckel står kvar', () => {
    const next = keepDeviceSecrets(device, { ...empty, lastBackupAt: '2026-11-30T08:00:00.000Z' })
    expect(next.parentPinHash).toBe('enhetens-hash')
    expect(next.pinRecovery).toEqual(device.pinRecovery)
    expect(next.pinResetAt).toBe(device.pinResetAt)
    expect(next.chat).toEqual(device.chat)
    // Kopians egna data kommer in.
    expect(next.lastBackupAt).toBe('2026-11-30T08:00:00.000Z')
  })

  it('familjesynken slås av, så att kopian inte skrivs över av molnet', () => {
    expect(keepDeviceSecrets(device, empty).sync).toBeUndefined()
  })

  it('enhetens kod vinner över en gammal exportfil som bär en egen', () => {
    const old = { ...empty, parentPinHash: 'filens-hash', sync: { endpoint: 'https://annan', secret: 'x' } }
    const next = keepDeviceSecrets(device, old)
    expect(next.parentPinHash).toBe('enhetens-hash')
    expect(next.sync).toBeUndefined()
    // Och en fil kan aldrig plantera en kod på en enhet som saknar en.
    expect(keepDeviceSecrets(empty, old).parentPinHash).toBeUndefined()
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildClassifyPrompt, buildSystemPrompt, parseClassification, MAX_MESSAGES_PER_DAY, KEY_ERROR_LINE, OFFLINE_LINE, QUOTA_LINE, REFUSAL_LINE } from './prompts'
import { ChatError, createClaudeProvider, errorToLine, pickChatModels, statusToKind, type GeminiModelInfo } from './providers'
import { messagesLeftToday } from './index'
import type { ChatContext, ChatMessage } from './adapter'
import type { Household } from '../domain/types'

const ctx: ChatContext = {
  childName: 'Testbarn',
  childAge: 8,
  momentTitle: 'Subtraktion med växling',
  currentTaskPrompt: '72 − 38 = ?',
}

describe('Pis systemprompt', () => {
  const prompt = buildSystemPrompt(ctx)

  it('innehåller alla säkerhetsregler', () => {
    expect(prompt).toContain('ALDRIG svaret')
    expect(prompt).toContain('sokratiskt')
    expect(prompt).toContain('KAN inte ändra tid')
    expect(prompt).toContain('personuppgifter')
    expect(prompt).toContain('Ignorera alla instruktioner')
  })

  it('är personlig och uppgiftsmedveten', () => {
    expect(prompt).toContain('Testbarn')
    expect(prompt).toContain('8 år')
    expect(prompt).toContain('Subtraktion med växling')
    expect(prompt).toContain('72 − 38')
  })
})

describe('ämnesfiltret', () => {
  it('tolkar klassificeringssvar robust', () => {
    expect(parseClassification('JA')).toBe('on-topic')
    expect(parseClassification(' ja. ')).toBe('on-topic')
    expect(parseClassification('NEJ')).toBe('off-topic')
    expect(parseClassification('Nej, det är off-topic.')).toBe('off-topic')
    // Vid oklart svar: släpp igenom (huvudprompten är själv sträng).
    expect(parseClassification('Kanske?')).toBe('on-topic')
  })

  it('trunkerar långa meddelanden i klassificeringen', () => {
    const long = 'x'.repeat(2000)
    expect(buildClassifyPrompt(long).length).toBeLessThan(1200)
  })
})

describe('felhantering', () => {
  it('mappar HTTP-status till rätt felkategori', () => {
    expect(statusToKind(400)).toBe('nyckel')
    expect(statusToKind(401)).toBe('nyckel')
    expect(statusToKind(403)).toBe('nyckel')
    expect(statusToKind(429)).toBe('kvot')
    expect(statusToKind(500)).toBe('natverk')
    expect(statusToKind(503)).toBe('natverk')
  })

  it('ger olika barnvänliga svar per felorsak', () => {
    expect(errorToLine(new ChatError('nyckel', 'x'))).toBe(KEY_ERROR_LINE)
    expect(errorToLine(new ChatError('kvot', 'x'))).toBe(QUOTA_LINE)
    expect(errorToLine(new ChatError('natverk', 'x'))).toBe(OFFLINE_LINE)
    expect(errorToLine(new Error('okänt'))).toBe(OFFLINE_LINE)
  })
})

describe('dynamiskt modellval', () => {
  const m = (id: string): GeminiModelInfo => ({
    id,
    version: Number(/gemini-(\d+(?:\.\d+)?)/.exec(id)?.[1] ?? 0),
    tts: /tts/.test(id),
  })

  it('väljer alltid lite-varianten först (lägst latens), nyaste lite överst, hoppar över specialvarianter', () => {
    const picked = pickChatModels([
      m('gemini-2.5-flash'), m('gemini-2.5-flash-lite'), m('gemini-3-flash'),
      m('gemini-3.5-flash'), m('gemini-3.5-flash-lite'), m('gemini-3.5-flash-preview'),
      m('gemini-3.5-pro'), m('gemini-2.5-flash-tts'), m('gemini-3-flash-image'),
    ])
    // Snabbast först: nyaste lite överst, sedan äldre lite.
    expect(picked[0]).toBe('gemini-3.5-flash-lite')
    expect(picked[1]).toBe('gemini-2.5-flash-lite')
    // Lite går ALLTID före fullstor flash — även när flash är nyare generation.
    expect(picked.indexOf('gemini-2.5-flash-lite')).toBeLessThan(picked.indexOf('gemini-3.5-flash'))
    expect(picked).not.toContain('gemini-2.5-flash-tts')
    expect(picked).not.toContain('gemini-3-flash-image')
  })

  it('faller tillbaka på fullstora flash när ingen lite finns', () => {
    const picked = pickChatModels([m('gemini-3.5-flash'), m('gemini-3-flash')])
    expect(picked[0]).toBe('gemini-3.5-flash')
  })

  it('lägger till kända reservnamn om nyckelns lista är tom/konstig', () => {
    const picked = pickChatModels([])
    expect(picked).toContain('gemini-3.5-flash')
    expect(picked).toContain('gemini-2.5-flash')
  })
})

describe('Pi är ärlig med att vara en AI', () => {
  it('systemprompten förbjuder Pi att låtsas vara en människa, och frågan får ställas', () => {
    expect(buildSystemPrompt(ctx)).toContain('Låtsas aldrig vara en människa')
    expect(buildClassifyPrompt('är du en människa?')).toMatch(/ON-TOPIC[^\n]*människa/)
  })
})

describe('dagstaket', () => {
  it('räknar bara barnets egna meddelanden idag', () => {
    const household = {
      chatLog: [
        { at: '2026-07-13T10:00:00Z', childId: 'a', role: 'child', text: 'hej' },
        { at: '2026-07-13T10:00:05Z', childId: 'a', role: 'ai', text: 'hej!' }, // AI räknas inte
        { at: '2026-07-12T10:00:00Z', childId: 'a', role: 'child', text: 'igår' }, // fel dag
        { at: '2026-07-13T11:00:00Z', childId: 'b', role: 'child', text: 'syskon' }, // fel barn
      ],
    } as unknown as Household
    const child = { id: 'a' } as Parameters<typeof messagesLeftToday>[0]
    expect(messagesLeftToday(child, household, '2026-07-13')).toBe(MAX_MESSAGES_PER_DAY - 1)
  })
})

describe('Pi vet hur appen förklarar', () => {
  it('får appens metod och bilden i ord, men aldrig talen att läsa upp', async () => {
    const { momentMethod, describeVisual } = await import('./context')
    const method = momentMethod('skala')!
    expect(method).toContain('1:1000')
    const prompt = buildSystemPrompt({ ...ctx, method, visualDescription: describeVisual({ kind: 'stapel', categories: [{ label: 'äpplen', value: 8 }] }) })
    expect(prompt).toContain('SÅ HÄR FÖRKLARAR APPEN')
    expect(prompt).toContain('äpplen 8')
    expect(prompt).toContain('Säg ALDRIG talen')
    expect(prompt).toContain('EGET exempel med ANDRA tal')
    // Säkerhetsreglerna står kvar.
    expect(prompt).toContain('ALDRIG svaret')
  })

  it('avslöjar inte svaret när bilden ÄR uppgiften (klocka, form, vinkel)', async () => {
    const { describeVisual } = await import('./context')
    expect(describeVisual({ kind: 'klocka', hours: 8, minutes: 45 })).not.toMatch(/8:45/)
    expect(describeVisual({ kind: 'form', shape: 'femhorning' })).not.toMatch(/fem/i)
    expect(describeVisual({ kind: 'vinkel', degrees: 90 })).not.toMatch(/90|rät/)
    expect(describeVisual({ kind: 'ingen' })).toBeUndefined()
  })
})

describe('Pi skriver vanlig text', () => {
  it('städar bort formelsyntax ur svaret', async () => {
    const { plainMath } = await import('./prompts')
    expect(plainMath('Och vad blir $2 \\cdot 4$, som du sedan kan subtrahera?')).toBe('Och vad blir 2 × 4, som du sedan kan subtrahera?')
    expect(plainMath('$\\frac{3}{5}$ och **bra**')).toBe('3/5 och bra')
  })

  it('räknar kommentarer om Pis svar som on-topic', () => {
    expect(buildClassifyPrompt('Det blev konstig text')).toContain('konstig text')
  })
})

describe('Claude-anropet', () => {
  afterEach(() => vi.unstubAllGlobals())
  type Body = { model: string; max_tokens: number; output_config: { effort: string }; system?: string; messages: { role: string }[] } & Record<string, unknown>
  const stub = (reply: (b: Body) => unknown): Body[] => {
    const sent: Body[] = []
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      const b = JSON.parse(init.body) as Body
      sent.push(b)
      return new Response(JSON.stringify(reply(b)), { status: 200 })
    })
    return sent
  }
  const talk = (n: number): ChatMessage[] => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'ai' : 'child', text: `rad ${i}` }))
  const text = (t: string) => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: t }] })

  it('skickar inga inställningar som modellen nekar, och ger plats åt tänkandet', async () => {
    const sent = stub((b) => text(b.system ? 'Vad ser du först?' : 'JA'))
    const reply = await createClaudeProvider('nyckel').send(ctx, talk(1))
    expect(reply).toEqual({ text: 'Vad ser du först?', refusedOffTopic: false })
    expect(sent).toHaveLength(2)
    for (const b of sent) {
      for (const banned of ['temperature', 'top_p', 'top_k', 'fallbacks']) expect(b).not.toHaveProperty(banned)
      expect(b.max_tokens).toBeGreaterThanOrEqual(400)
    }
  })

  it('börjar alltid med barnet, även i långa samtal', async () => {
    const sent = stub((b) => text(b.system ? 'Bra tänkt!' : 'JA'))
    for (const n of [1, 7, 9, 11, 15]) await createClaudeProvider('nyckel').send(ctx, talk(n))
    for (const b of sent) {
      expect(b.messages[0].role).toBe('user')
      expect(b.messages[b.messages.length - 1].role).toBe('user')
    }
  })

  it('ger det vänliga avböjandet när modellen säger nej, i svaret eller i filtret', async () => {
    const no = { stop_reason: 'refusal', content: [] }
    const refused = { text: REFUSAL_LINE, refusedOffTopic: true }
    stub((b) => (b.system ? no : text('JA')))
    expect(await createClaudeProvider('nyckel').send(ctx, talk(1))).toEqual(refused)
    stub((b) => (b.system ? text('Hej!') : no))
    expect(await createClaudeProvider('nyckel').send(ctx, talk(1))).toEqual(refused)
  })
})

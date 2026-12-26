import { timeoutSignal } from '../timeout-signal'

/* ============================================================
   Synpunkter till Bobo (förälderns beslut, dec 2026).

   En förälder skriver, trycker på en knapp och texten hamnar i en EGEN
   lagring hos Cloudflare, skild från familjesynken. Inget skickas utan
   trycket, och inget om barnen, framstegen eller hushållet följer med: bara
   texten, appens version, enhetstypen och datumet. Mottagningen
   (functions/synpunkt.ts) sparar varken IP-adress eller avsändare.
   ============================================================ */

export const FEEDBACK_URL = 'https://barnens-plugg.pages.dev/synpunkt'
export const FEEDBACK_MAX_CHARS = 2000

export interface Feedback { text: string; app: string }

/** Det som får sparas. Adressen är öppen för vem som helst, så allt utom
    de två kända textfälten släpps. */
export function cleanFeedback(raw: unknown): Feedback | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const { text, app } = raw as Record<string, unknown>
  if (typeof text !== 'string' || !text.trim() || text.length > FEEDBACK_MAX_CHARS) return undefined
  return { text: text.trim(), app: typeof app === 'string' ? app.slice(0, 120) : '' }
}

/** true = framme. Vid allt annat får föräldern skicka på annat sätt. */
export async function sendFeedback(feedback: Feedback, post: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await post(FEEDBACK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feedback),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: timeoutSignal(12_000),
    })
    return res.ok
  } catch { return false }
}

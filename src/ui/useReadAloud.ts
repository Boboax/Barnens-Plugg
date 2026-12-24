import { useEffect } from 'react'
import type { SchoolYear } from '../domain/types'
import { isMuted } from '../sound'
import { speak, stopSpeaking, ttsAvailable } from '../tts'

/** Förskoleklass och åk 1 läser inte flytande. */
export const needsReadAloud = (year: SchoolYear | undefined): boolean => year === 'F' || year === '1'

/** Läses uppgiften upp av sig själv? Förskoleklass hör allt. Åk 1 hör frågor med
    ord i, men inte "7 + 5 = ?": det kan de läsa, och en röst vid varje tal stör. */
export const readsTaskAloud = (year: SchoolYear | undefined, prompt: string): boolean =>
  year === 'F' || (year === '1' && (prompt.match(/[a-zåäö]{2,}/gi)?.length ?? 0) >= 2)

/** Läser upp en ruta av sig själv när den visas, för den som inte kan läsa den
    (granskning dec 2026: uppgifterna lästes upp men inte rutorna emellan, så
    barnet fastnade på vägen till sin första uppgift). Tystnar när rutan lämnas.
    Skriv aldrig barnets namn i texten: molnrösten skickar den vidare. */
export function useReadAloud(text: string, on: boolean, delayMs = 600): void {
  useEffect(() => {
    if (!on || !ttsAvailable() || isMuted()) return
    const t = window.setTimeout(() => speak(text), delayMs)
    return () => { window.clearTimeout(t); stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, on])
}

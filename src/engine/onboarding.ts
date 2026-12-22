import type { NewsItem } from '../domain/news'
import type { ChildProfile, Household, SchoolYear } from '../domain/types'
import { YEAR_ORDER } from '../domain/curriculum'

/* ============================================================
   Vad en ny familj behöver veta — och NÄR (dec 2026).

   Uppstarten kortades till PIN-kod och barn. Det som inte behövs för att
   börja räkna (säkerhetskopia, kontrollfråga) kommer i stället som en
   påminnelse när barnet har något att förlora.
   ============================================================ */

const DAY = 86_400_000

/** Vanligt födelseår för årskursen: förskoleklass börjar det kalenderår
    barnet fyller sex. Läsåret byter i augusti. Bara ett förslag — barn som
    börjat tidigare eller senare rättas av föräldern. */
export function suggestedBirthYear(year: SchoolYear, now: Date): number {
  const schoolStart = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1
  return schoolStart - 6 - YEAR_ORDER.indexOf(year)
}

const firstChildAt = (children: readonly ChildProfile[]): number =>
  Math.min(...children.map((c) => new Date(c.createdAt).getTime()))

export type SetupTask = 'backup' | 'recovery'

/** Så gammal får säkerhetskopian bli innan Översikt påminner. */
export const BACKUP_REMIND_DAYS = 30

/** Det som återstår att ordna. Tomt första dagen och tills något barn har
    börjat räkna: dag ett ska föräldern bara behöva komma igång. */
export function pendingSetup(h: Pick<Household, 'children' | 'lastBackupAt' | 'pinRecovery'>, now: Date): SetupTask[] {
  if (!h.children.some((c) => c.answers.length > 0)) return []
  if (new Date(firstChildAt(h.children)).toDateString() === now.toDateString()) return []
  const tasks: SetupTask[] = []
  if (!h.lastBackupAt || now.getTime() - new Date(h.lastBackupAt).getTime() > BACKUP_REMIND_DAYS * DAY) tasks.push('backup')
  if (!h.pinRecovery) tasks.push('recovery')
  return tasks
}

/** De två första veckorna förklarar Översikt vad som är normalt. */
export function inFirstWeeks(children: readonly ChildProfile[], now: Date): boolean {
  return children.length > 0 && now.getTime() - firstChildAt(children) < 14 * DAY
}

/** Olästa nyheter. En familj som är nyare än nyheten får den aldrig: för dem
    är inget "nytt". */
export function unreadNews(news: readonly NewsItem[], children: readonly ChildProfile[], lastRead: string | null): NewsItem[] {
  if (children.length === 0) return []
  const joined = new Date(firstChildAt(children)).toISOString().slice(0, 10)
  return news.filter((n) => n.date.slice(0, 10) > joined && n.date > (lastRead ?? ''))
}

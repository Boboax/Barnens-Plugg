import type { Task } from '../../domain/types'
import { sv } from '../../generators/helpers'
import { speak, ttsAvailable } from '../../tts'
import { Icon, isObjektIcon, ObjektIcon } from './Icon'

/* "De här tittar vi på" (dec 2026): kollen och blixten sa bara "4 av 8" —
   barnet fick aldrig veta VILKA som blev fel eller hur man tänker. Visas
   först när rundan är slut, så provet i sig förblir utan rättning.
   Högst tre: fler blir en lista över misslyckanden i stället för hjälp. */

/** `given` = barnets eget svar: utan det syns inte hur det tänkte. */
export type MissedTask = Task & { given?: number | string }

export function MissedList({ tasks }: { tasks: MissedTask[] }) {
  // Samma fråga kan ha missats två gånger i en blixt.
  const shown = [...new Map(tasks.map((t) => [t.prompt, t])).values()].slice(0, 3)
  if (shown.length === 0) return null
  return (
    <div className="missed">
      <p className="missed__title">{shown.length === 1 ? 'Den här tittar vi på:' : 'De här tittar vi på:'}</p>
      {shown.map((t) => {
        const answer = t.answer.kind === 'numeric'
          ? `${sv(t.answer.value)}${t.answer.unit ? ` ${t.answer.unit}` : ''}`
          : t.answer.choices.find((c) => c.correct)?.text ?? ''
        return (
          <div key={t.prompt} className="missed__row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="missed__task">
                {t.prompt} <span className="missed__answer">{isObjektIcon(answer) ? <ObjektIcon name={answer} size={22} /> : answer}</span>
              </div>
              <div className="missed__why">
                {t.given !== undefined && !isObjektIcon(String(t.given)) && <>Du svarade {typeof t.given === 'number' ? sv(t.given) : t.given}. </>}{t.explanation}
              </div>
            </div>
            {ttsAvailable() && (
              <button className="chip" onClick={() => speak(`${t.spokenPrompt ?? t.prompt}. ${t.explanation}`)} aria-label="Lyssna"
                style={{ flexShrink: 0, minHeight: 44, minWidth: 44 }}><Icon name="ljud" size={18} /></button>
            )}
          </div>
        )
      })}
    </div>
  )
}

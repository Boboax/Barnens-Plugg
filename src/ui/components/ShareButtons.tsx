import { CopyButton } from './SetupHelp'

/** Dela via enhetens egen delningsmeny när den finns, annars kopiera.
    Appen skickar aldrig något själv — föräldern väljer mottagare. */
export function ShareButtons({ text, url, shareLabel, copyLabel, disabled }: {
  text: string; url?: string; shareLabel: string; copyLabel: string; disabled?: boolean
}) {
  const canShare = typeof navigator.share === 'function'
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {canShare && (
        <button
          className="btn btn-primary" disabled={disabled}
          onClick={() => { void navigator.share({ title: 'Räknarnas rike', text, ...(url ? { url } : {}) }).catch(() => { /* avbrutet */ }) }}
        >{shareLabel}</button>
      )}
      <CopyButton text={url ? `${text}\n${url}` : text} label={copyLabel} primary={!canShare} disabled={disabled} />
    </div>
  )
}

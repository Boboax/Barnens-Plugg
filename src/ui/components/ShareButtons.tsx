import { CopyButton } from './SetupHelp'

/** Dela via enhetens egen delningsmeny när den finns, annars kopiera.
    Appen skickar aldrig något själv — föräldern väljer mottagare. */
export function ShareButtons({ text, url, shareLabel, copyLabel, disabled, quiet }: {
  text: string; url?: string; shareLabel: string; copyLabel: string; disabled?: boolean
  /** Bredvid en viktigare knapp: inget eget huvudval. */
  quiet?: boolean
}) {
  const canShare = typeof navigator.share === 'function'
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {canShare && (
        <button
          className={quiet ? 'btn btn-quiet' : 'btn btn-primary'} disabled={disabled}
          onClick={() => { void navigator.share({ title: 'Räknarnas rike', text, ...(url ? { url } : {}) }).catch(() => { /* avbrutet */ }) }}
        >{shareLabel}</button>
      )}
      <CopyButton text={url ? `${text}\n${url}` : text} label={copyLabel} primary={!canShare && !quiet} disabled={disabled} />
    </div>
  )
}

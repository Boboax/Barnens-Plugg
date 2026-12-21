/* Var körs appen? Behövs för att ge en ny familj RÄTT installationssteg. */

/** Körs appen från hemskärmen (installerad)? iOS har en egen flagga. */
export const runsStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches === true ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

export type InstallTarget = 'ios-safari' | 'ios-annan' | 'android' | 'dator'

/** iPad med skrivbordsläge (standard) utger sig för att vara en Mac — men en
    Mac har ingen pekskärm. Länkar som öppnas inne i Messenger, Instagram
    m.fl. visas i appens egen webbvy, där "Lägg till på hemskärmen" ofta
    saknas; den vyn anger inte "Safari/" (eller sitt eget namn). */
export function installTarget(ua: string, touchPoints: number): InstallTarget {
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
  if (ios) {
    const otherBrowser = /CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram|Line\//.test(ua)
    return /Safari\//.test(ua) && !otherBrowser ? 'ios-safari' : 'ios-annan'
  }
  return /Android/.test(ua) ? 'android' : 'dator'
}

/** Telefonskärm? Appen är gjord för iPad; på telefon ryms inte allt (t.ex.
    bosstriderna). Kortaste sidan, så att det gäller även liggande. */
export const isPhoneScreen = (width: number, height: number): boolean => Math.min(width, height) < 600

/** Enhetstyp i klartext, för synpunkter: "iPad", "iPhone", "Android", "dator". */
export function deviceName(ua: string, touchPoints: number): string {
  if (/iPhone|iPod/.test(ua)) return 'iPhone'
  const t = installTarget(ua, touchPoints)
  return t === 'android' ? 'Android' : t === 'dator' ? 'dator' : 'iPad'
}

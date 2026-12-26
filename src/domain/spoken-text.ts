/* Texten som den ska låta. Den inlästa rösten, molnrösten och enhetens röst
   läser samma form, och de inlästa filerna heter efter den. */

/** Gör matematiska symboler uppläsbara. */
export const toSpoken = (text: string): string =>
  text
    .replaceAll('+', ' plus ')
    .replaceAll('−', ' minus ')
    .replaceAll('×', ' gånger ')
    .replaceAll(' / ', ' delat med ')
    .replaceAll('=', ' är lika med ')
    .replaceAll('__', ' vad ')
    .replaceAll('%', ' procent')
    .replace(/(\d)\s?–\s?(\d)/g, '$1 till $2')
    // Bilder och pilar i texten: annars läses "🔥" som "eld" mitt i meningen.
    .replace(/[\p{Extended_Pictographic}\u{FE0F}▶→←✓]/gu, ' ')
    .replace(/\s+/g, ' ')
    // "Hur många blir det?. Först är det 4." — frågan och förklaringen ihop.
    .replace(/([?!])\./g, '$1')
    .trim()

/**
 * Delar en text i bitar som alla finns inlästa, eller null om någon del saknas.
 * Slutkortet är till exempel "Bra jobbat!" + "6 av 8 rätt!" + "Träna lite till!":
 * delarna är inlästa var för sig i stället för varje tänkbar kombination.
 * Längsta möjliga bit först, så att en hel förklaring läses i ett svep.
 * Halva texten med en röst och resten med en annan får aldrig hända.
 */
export function recordedParts(text: string, has: (part: string) => boolean): string[] | null {
  const sentences = toSpoken(text).split(/(?<=[.!?…])\s+/).filter(Boolean)
  const from = (i: number): string[] | null => {
    if (i === sentences.length) return []
    for (let end = sentences.length; end > i; end--) {
      const whole = sentences.slice(i, end).join(' ')
      const part = [whole, whole.replace(/\.$/, '')].find(has)
      const rest = part === undefined ? null : from(end)
      if (part !== undefined && rest) return [part, ...rest]
    }
    return null
  }
  return sentences.length > 0 && sentences.length <= 12 ? from(0) : null
}

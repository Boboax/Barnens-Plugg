/* ============================================================
   Appens inlästa röst (förälderns val, dec 2026).

   Filmerna, ledtrådarna, Pis rutor och förskoleklassens uppgifter är inlästa
   en gång med Microsofts röst Sofie och följer med appen som ljudfiler. Då
   låter de lika för alla familjer, utan AI-nyckel och utan att någon text
   lämnar plattan. Från årskurs 1 har uppgifterna nya tal varje gång och läses
   av enhetens röst. Vad som är inläst: src/voice-texts.ts.

   Harper, en flerspråkig röst, provades först men uttalade ”nio” och ”hundra”
   konstigt. Taligenkänning märker inte sådant: låt en människa lyssna på
   räkneorden innan en ny röst väljs.

   Filen heter efter texten. Ändras en text saknas alltså dess ljud, testet
   (src/lesson-voice.test.ts) säger till, och scripts/las-in-filmer.mjs läser
   in just den. Byts röst eller tempo: höj LESSON_VOICE, annars spelar
   plattorna sina sparade gamla filer.
   ============================================================ */

export const LESSON_VOICE = 'sofie-1'

/** Kort, stabilt namn för en text (cyrb53). Samma i appen, skriptet och testet. */
export function voiceFileName(text: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${(4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0')}.mp3`
}

/** Sökväg under public/. */
export const voicePath = (text: string): string => `rost/${LESSON_VOICE}/${voiceFileName(text)}`

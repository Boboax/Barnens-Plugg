import { useState } from 'react'

/* Vad föräldern läst eller valt bort i Översikt. Ligger i localStorage, inte
   i hushållet: det gäller den här enheten och ska varken exporteras eller
   synkas. Går det förlorat visas rutan en gång till, inget värre. */

const read = (key: string): string | null => { try { return localStorage.getItem(`foralder-${key}`) } catch { return null } }

export function useParentNote(key: string): [string | null, (value: string) => void] {
  const [value, setValue] = useState(() => read(key))
  return [value, (v) => {
    setValue(v)
    try { localStorage.setItem(`foralder-${key}`, v) } catch { /* privat läge */ }
  }]
}

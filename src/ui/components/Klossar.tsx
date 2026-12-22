import type { CSSProperties } from 'react'

/* Räknematerialet (Tillägg 16, dec 2026): målade träklossar i stället för
   blå och rosa rutor. En stav är ALLTID tio block och en platta alltid tio
   gånger tio, i samma skala som entalen bredvid: barnet ska kunna se att tio
   lösa klossar är lika långa som staven.

   Stavarna växlar färg i fast ordning, från vänster och om igen efter fem.
   Färgen betyder inget i sig; den gör stavarna lättare att räkna en och en,
   och sju stavar syns som fem och två. */

const base = `${import.meta.env.BASE_URL}art/material/`
const STAVAR = ['turkos', 'korall', 'gron', 'lila', 'bla'] as const

export const stavBild = (index: number): string => `${base}stav-${STAVAR[index % STAVAR.length]}.webp`
export const entalBild = `${base}ett.webp`
export const hundraBild = `${base}hundra.webp`

/** Bildytan är 160×1200 och blocken 120 breda: visa hela ytan, annars blir
    blocken inte kvadratiska. */
export const STAV_RATIO = 160 / 1200

/** En tiostav, height hög. Tar bara blockens bredd i raden. */
export function Stav({ index, height }: { index: number; height: number }) {
  const w = height * STAV_RATIO
  return <img src={stavBild(index)} alt="" draggable={false} style={{ display: 'block', width: w, height, margin: `0 ${-w / 8}px`, flexShrink: 0, maxWidth: 'none' }} />
}

export function Kloss({ size, style }: { size: number; style?: CSSProperties }) {
  return <img src={entalBild} alt="" draggable={false} style={{ display: 'block', width: size, height: size, ...style }} />
}

export function Hundraplatta({ size }: { size: number }) {
  // Fogarna i bilden är genomskinliga: mörkt trä bakom gör rutorna räknebara.
  return <img src={hundraBild} alt="" draggable={false} style={{ display: 'block', width: size, height: size, flexShrink: 0, borderRadius: 3, background: '#5A3412' }} />
}

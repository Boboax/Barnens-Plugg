/* Blandade färger, uträknade här i stället för med CSS-funktionen color-mix:
   den kom först i iPadOS 16.2, och på en äldre iPad blev formerna i
   geometriuppgifterna svarta (en ogiltig fyllning i SVG ritas svart).
   Grundfärgerna är samma som i global.css; testet vaktar att de följs åt. */

export const PALETTE = {
  primary: '#4A56C6', card: '#F8F1E0', sun: '#FFC94D', coral: '#FF7A6E', mint: '#3FA87A', white: '#FFFFFF',
} as const

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** `share` procent av `color`, resten `base` — som color-mix(in srgb, …). */
export function mix(color: keyof typeof PALETTE, share: number, base: keyof typeof PALETTE = 'white'): string {
  const a = channels(PALETTE[color])
  const b = channels(PALETTE[base])
  return '#' + a.map((v, i) => Math.round((v * share + b[i] * (100 - share)) / 100).toString(16).padStart(2, '0')).join('')
}

/** Färgen med genomskinlighet, som en blandning med `transparent`. */
export function sheer(color: keyof typeof PALETTE, share: number): string {
  return `rgba(${channels(PALETTE[color]).join(', ')}, ${share / 100})`
}

/* ============================================================
   Lägrets årskalender (Tillägg 10, dec 2026): vinter och jul.

   Lägret ser ut som årstiden — inget köps, inget tjänas, inget är en
   belöning (princip 3). Allt bestäms av DATUMET i svensk lokal kalender
   och är lika för alla barn. Ren funktion, så att adventsskiften, lucia
   och nyår går att testa utan webbläsare.

   Byggt hittills: vintern (dec–feb) och julen (1–30 dec). Vår, höst och
   övriga högtider är levererade som bilder men inte inkopplade än.
   ============================================================ */

export interface CampSeason {
  /** Lägerbilden: sommarbilden gäller tills övriga årstider kopplats in. */
  background: 'summer' | 'winter' | 'christmas'
  /** December–februari: snö, kälke och snögubbe. */
  winter: boolean
  /** Julperioden 1–30 december: tomten flyger, granen står i gläntan. */
  christmas: boolean
  /** Tända ljus i adventsljusstaken (0 = ingen stake). */
  advent: 0 | 1 | 2 | 3 | 4
  /** Paket under granen: ett från 1 dec, två från lucia, tre från julafton. */
  gifts: 0 | 1 | 2 | 3
  lucia: boolean
  /** 31 dec–2 jan: nyårshattarna står framme. */
  newYear: boolean
}

const utc = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d)
const DAY = 86_400_000

/** Första advent för ett år: fjärde advent är söndagen FÖRE 25 december
    (aldrig juldagen själv), första advent tre veckor tidigare. */
export function firstAdvent(year: number): string {
  const xmas = new Date(utc(year, 12, 25))
  const back = xmas.getUTCDay() === 0 ? 7 : xmas.getUTCDay()
  return new Date(xmas.getTime() - back * DAY - 21 * DAY).toISOString().slice(0, 10)
}

/** `day` är en lokal kalenderdag, ÅÅÅÅ-MM-DD. */
export function campSeason(day: string): CampSeason {
  const [y, m, d] = day.split('-').map(Number)
  const winter = m === 12 || m <= 2
  const christmas = m === 12 && d <= 30
  let advent = 0
  if (christmas) {
    const [fy, fm, fd] = firstAdvent(y).split('-').map(Number)
    const weeks = Math.floor((utc(y, m, d) - utc(fy, fm, fd)) / (7 * DAY))
    advent = Math.max(0, Math.min(4, weeks + 1))
  }
  return {
    background: christmas ? 'christmas' : winter ? 'winter' : 'summer',
    winter,
    christmas,
    advent: advent as CampSeason['advent'],
    gifts: !christmas ? 0 : d >= 24 ? 3 : d >= 13 ? 2 : 1,
    lucia: m === 12 && d === 13,
    newYear: (m === 12 && d === 31) || (m === 1 && d <= 2),
  }
}

/** Snögubben (hela vintern): barnet rullar tre snöbollar och väljer sedan
    halsduk, huvudbonad och näsa. Ren lek — inga mynt, inga köp. */
export interface Snowman {
  /** 0 = inte påbörjad, 1 = botten, 2 = kropp, 3 = huvud (klar). */
  step: 0 | 1 | 2 | 3
  scarf: 0 | 1
  hat: 0 | 1
  nose: 0 | 1
}
export const SNOWMAN_START: Snowman = { step: 0, scarf: 0, hat: 0, nose: 0 }
export const SNOWMAN_PARTS = {
  scarf: { label: 'Halsduk', options: ['snowman-red', 'snowman-green'], names: ['Röd halsduk', 'Grön halsduk'] },
  hat: { label: 'Huvudbonad', options: ['snowman-hat', 'snowman-beanie'], names: ['Hög hatt', 'Stickad mössa'] },
  nose: { label: 'Näsa', options: ['snowman-carrot', 'snowman-rednose'], names: ['Morotsnäsa', 'Röd näsa'] },
} as const
export type SnowmanPart = keyof typeof SNOWMAN_PARTS
export const SNOWMAN_BODY = ['snowman-base', 'snowman-torso', 'snowman-head'] as const

/** Lagren som ska ritas, nerifrån och upp (samma bildyta och origo). */
export function snowmanLayers(s: Snowman): string[] {
  const layers: string[] = SNOWMAN_BODY.slice(0, s.step)
  if (s.step < 3) return layers
  return [...layers, SNOWMAN_PARTS.scarf.options[s.scarf], SNOWMAN_PARTS.hat.options[s.hat], SNOWMAN_PARTS.nose.options[s.nose]]
}

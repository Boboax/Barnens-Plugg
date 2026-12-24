/* Presentkortets tillfällen (dec 2026). Jul föreslås i december fram till
   annandagen; föräldern kan alltid välja själv. */
export type Occasion = 'jul' | 'fodelsedag' | 'present'

export const OCCASIONS: readonly [Occasion, string][] = [['jul', 'Julklapp'], ['fodelsedag', 'Födelsedag'], ['present', 'Bara för att']]

export const isChristmasCardSeason = (now: Date): boolean =>
  (now.getMonth() === 11 && now.getDate() <= 26) || (now.getMonth() === 10 && now.getDate() >= 15)

/** Dagarna då julklappar öppnas: då hälsar appens första skärm god jul. */
export const isChristmas = (now: Date): boolean => now.getMonth() === 11 && now.getDate() >= 23 && now.getDate() <= 30

export const suggestedOccasion = (now: Date): Occasion => (isChristmasCardSeason(now) ? 'jul' : 'present')

export const cardHeadline = (occasion: Occasion, to: string): string => {
  const name = to.trim()
  if (occasion === 'jul') return name ? `God jul, ${name}!` : 'God jul!'
  if (occasion === 'fodelsedag') return name ? `Grattis, ${name}!` : 'Grattis!'
  return name ? `Till ${name}!` : 'En present till er!'
}

/** Meddelandet som följer med kortet. Namnen är de föräldern själv skrev på
    kortet; appen fyller aldrig i några, och de finns aldrig i länken. */
export const giftMessage = (occasion: Occasion, to = '', from = ''): string =>
  `🎁 ${cardHeadline(occasion, to)} Här är ett matteäventyr${from.trim() ? ` från ${from.trim()}` : ''}: Räknarnas rike.\n` +
  'Välj en hjälte, tänd ljusen i riket och möt drakar och jättar på vägen. För förskoleklass till åk 6.\n\n' +
  'Så gör den vuxna, på en iPad (det tar några minuter):\n' +
  '1. Öppna länken i Safari.\n' +
  '2. Tryck på Dela-knappen, fyrkanten med en pil uppåt, och välj ”Lägg till på hemskärmen”.\n' +
  '3. Öppna appen från hemskärmen, välj en PIN-kod och lägg in barnet.\n\n' +
  'Ingen reklam och inga konton. Allt sparas på er egen iPad, och vi ser inget av det. På telefon fungerar inte allt.\n' +
  'Appen är gjord av Bobo.'

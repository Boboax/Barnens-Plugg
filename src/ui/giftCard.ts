import qrcode from 'qrcode-generator'
import { cardHeadline, type Occasion } from '../domain/gift-card'

/* ============================================================
   Presentkortet (dec 2026, förälderns önskan: appen ska gå att ge bort i
   julklapp). Kortet sätts ihop av appens egna målningar på en canvas och blir
   en bild i A5 som går att skriva ut eller skicka.

   Namnen föräldern skriver hamnar BARA i bilden. De sparas inte och finns
   inte i QR-koden, som är appens adress och inget annat (princip 6).
   ============================================================ */

export const CARD_W = 1480
export const CARD_H = 2100

export interface GiftCard { occasion: Occasion; to: string; from: string; url: string }

const art = (path: string): string => `${import.meta.env.BASE_URL}art/${path}`

/** Lägrets målningar finns inte i installationen: utan nät blir de null och
    kortet ritas med valvet i stället. */
const load = (path: string): Promise<HTMLImageElement | null> => new Promise((resolve) => {
  const img = new Image()
  img.onload = () => resolve(img)
  img.onerror = () => resolve(null)
  img.src = art(path)
})

/** QR-koden som en enda bana. Fyra rutors vit marginal krävs för att alla
    kameror ska hitta den. */
export function qrPath(text: string): { d: string; n: number } {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  let d = ''
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c + 4},${r + 4}h1v1h-1z`
  return { d, n: count + 8 }
}

type Ctx = CanvasRenderingContext2D

function lines(ctx: Ctx, text: string, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) { out.push(line); line = word } else line = next
  }
  return line ? [...out, line] : out
}

/** Ritar texten rad för rad och ger tillbaka y för nästa stycke. */
function paragraph(ctx: Ctx, text: string, x: number, y: number, width: number, lead: number): number {
  for (const l of lines(ctx, text, width)) { ctx.fillText(l, x, y); y += lead }
  return y
}

const DISPLAY = 'Grenze, "Palatino Linotype", Georgia, serif'
const BODY = 'ui-rounded, -apple-system, "SF Pro Rounded", "Segoe UI", Roboto, sans-serif'

/** Rubriken krymper tills ett långt namn får plats på en rad. */
function headline(ctx: Ctx, text: string, x: number, y: number, width: number): void {
  let size = 118
  do { ctx.font = `700 ${size}px ${DISPLAY}`; size -= 4 } while (ctx.measureText(text).width > width && size > 56)
  ctx.fillText(text, x, y)
}

/** Bilden täcker rutan (som background-size: cover). */
function cover(ctx: Ctx, img: HTMLImageElement, w: number, h: number, focusX: number): void {
  const k = Math.max(w / img.width, h / img.height)
  ctx.drawImage(img, -(img.width * k - w) * focusX, -(img.height * k - h) / 2, img.width * k, img.height * k)
}

/** Figur med fötterna på y, mittad på x, med en mjuk markskugga. */
function stand(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, h: number): void {
  if (!img) return
  const w = (img.width / img.height) * h
  ctx.save()
  ctx.translate(x, y - 6)
  ctx.scale(1, 0.16)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.46)
  g.addColorStop(0, 'rgba(12,14,40,.55)')
  g.addColorStop(1, 'rgba(12,14,40,0)')
  ctx.fillStyle = g
  ctx.fillRect(-w, -w, w * 2, w * 2)
  ctx.restore()
  ctx.drawImage(img, x - w / 2, y - h, w, h)
}

export async function drawGiftCard(canvas: HTMLCanvasElement, card: GiftCard): Promise<void> {
  const xmas = card.occasion === 'jul'
  const heroes = ['magiker', 'riddare', 'skoldmo', 'spejare']
  const [night, vault, logo, sleigh, gifts, pi, parchment, , ...figures] = await Promise.all([
    xmas ? load('camp/season/season-christmas.webp') : null, load('startbg.webp'), load('logo.webp'),
    xmas ? load('camp/season/holiday-santa-sleigh.webp') : null,
    load(xmas ? 'camp/season/holiday-gifts-3.webp' : 'camp/season/holiday-gifts-1.webp'),
    load('pi/hejar.webp'), load('tex/parchment.webp'),
    // Typsnittet måste vara laddat innan canvasen ritar, annars blir det reservens.
    document.fonts?.load(`700 100px Grenze`).catch(() => undefined),
    ...heroes.map((h) => load(`hero/${h}.webp`)),
  ])
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const sceneH = 1100

  // Scenen
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, CARD_W, sceneH); ctx.clip()
  ctx.fillStyle = '#241C24'; ctx.fillRect(0, 0, CARD_W, sceneH)
  const scene = night ?? vault
  if (scene) cover(ctx, scene, CARD_W, sceneH, night ? 0.86 : 0.5)
  if (night && sleigh) ctx.drawImage(sleigh, 60, 40, 560, 560 * sleigh.height / sleigh.width)
  if (logo) {
    const w = 900
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14
    ctx.drawImage(logo, (CARD_W - w) / 2, night ? 200 : 60, w, w * logo.height / logo.width)
    ctx.restore()
  }
  const floor = 1062
  stand(ctx, figures[0], 170, floor, 470)
  stand(ctx, figures[1], 440, floor, 470)
  stand(ctx, figures[2], 1040, floor, 470)
  stand(ctx, figures[3], 1310, floor, 470)
  stand(ctx, gifts, 740, floor + 20, 350)
  if (pi && !gifts) stand(ctx, pi, 740, floor, 330)
  ctx.restore()

  // Pergamentet
  ctx.fillStyle = '#F6ECD5'; ctx.fillRect(0, sceneH, CARD_W, CARD_H - sceneH)
  // Utdragen över hela ytan: som mönster syntes skarvarna mitt på kortet.
  if (parchment) ctx.drawImage(parchment, 0, sceneH, CARD_W, CARD_H - sceneH)
  ctx.fillStyle = '#C9A24A'; ctx.fillRect(0, sceneH, CARD_W, 10)

  const left = 90
  const width = CARD_W - left * 2
  ctx.textAlign = 'center'
  ctx.fillStyle = '#7A1F1F'
  headline(ctx, cardHeadline(card.occasion, card.to), CARD_W / 2, 1226, width)
  ctx.fillStyle = '#35302E'
  ctx.font = `600 46px ${BODY}`
  let y = paragraph(ctx, 'Här är ett helt äventyr! Välj din hjälte, tänd ljusen i riket och möt drakar och jättar på vägen.', CARD_W / 2, 1304, width - 60, 58)
  ctx.font = `700 54px ${DISPLAY}`
  // Utan namn blir det en rad att skriva på för hand.
  ctx.fillText(card.from.trim() ? `Från ${card.from.trim()}` : 'Från ______________________', CARD_W / 2, y + 18, width)
  y += 80

  // QR och stegen för den vuxna
  const { d, n } = qrPath(card.url)
  const qr = 400
  // Nederst lämnas drygt 6 mm: många skrivare klipper kanten.
  const top = CARD_H - qr - 192
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  // Rundade hörn finns från iPadOS 16; raka duger på en äldre.
  if (typeof ctx.roundRect === 'function') ctx.roundRect(left, top, qr, qr, 28)
  else ctx.rect(left, top, qr, qr)
  ctx.fill()
  ctx.strokeStyle = '#C9A24A'; ctx.lineWidth = 5; ctx.stroke()
  ctx.save()
  ctx.translate(left, top); ctx.scale(qr / n, qr / n)
  ctx.fillStyle = '#000'; ctx.fill(new Path2D(d))
  ctx.restore()

  const tx = left + qr + 56
  const tw = CARD_W - left - tx
  ctx.textAlign = 'left'
  ctx.fillStyle = '#35302E'
  ctx.font = `700 48px ${DISPLAY}`
  ctx.fillText('Till den vuxna', tx, top + 44)
  let ty = top + 108
  const steps = [
    'Rikta iPadens kamera mot koden, eller skriv adressen längst ner i Safari.',
    'Lägg appen på hemskärmen. Hur står på sidan som öppnas.',
    'Öppna appen från hemskärmen och lägg in barnet.',
  ]
  steps.forEach((s, i) => {
    ctx.font = `800 36px ${BODY}`; ctx.fillText(`${i + 1}.`, tx, ty)
    ctx.font = `600 36px ${BODY}`; ty = paragraph(ctx, s, tx + 50, ty, tw - 50, 45) + 14
  })
  ctx.font = `600 31px ${BODY}`
  ctx.fillStyle = '#5B5048'
  ctx.textAlign = 'center'
  ctx.fillText('Matteäventyr på iPad för förskoleklass till åk 6. Gjort av Bobo.', CARD_W / 2, CARD_H - 146, width)
  ctx.fillText('Ingen reklam, inga konton. Allt stannar på er iPad.', CARD_W / 2, CARD_H - 106, width)
  ctx.font = `800 33px ${BODY}`
  ctx.fillStyle = '#35302E'
  ctx.fillText(card.url.replace(/^https?:\/\//, ''), CARD_W / 2, CARD_H - 62, width)
}


/* Tomtens flygtur över lägret (Tillägg 10, levererad som julflyg.js).

   Ett eget element, <jul-flyg src="…">, som ritar tomten och renarna på en
   canvas i panoramats 3:1-yta: en tur på tolv sekunder från vänster till
   höger förbi månen, sedan tre minuters paus. Koden är leveransens, bara
   typad — rörelsen (banan, lutningen, guldspåret) ska inte ändras på känn.
   Dold flik avbryter, minskad rörelse = ingen flygning, och elementet tar
   inga tryck. Registreras en gång, hur många gånger modulen än laddas. */

class JulFlyg extends HTMLElement {
  private frame = 0
  private timer: number | undefined
  private cleanup: (() => void) | undefined

  connectedCallback(): void {
    this.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'
    this.setAttribute('aria-hidden', 'true')
    const canvas = document.createElement('canvas')
    canvas.width = 2400
    canvas.height = 800
    canvas.style.width = canvas.style.height = '100%'
    this.replaceChildren(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const art = new Image()
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = (): void => { cancelAnimationFrame(this.frame); clearTimeout(this.timer); ctx.clearRect(0, 0, 2400, 800) }
    const y = (x: number): number => 68 + 55 * (x - 0.385) ** 2 + 5 * Math.sin(29 * x)
    const play = (): void => {
      stop()
      if (document.hidden || reduce.matches || !art.naturalWidth || !this.isConnected) return
      const start = performance.now()
      const draw = (now: number): void => {
        const t = (now - start) / 12000
        const x = t * 1.44 - 0.22
        ctx.clearRect(0, 0, 2400, 800)
        if (t >= 1) {
          this.timer = window.setTimeout(play, this.hasAttribute('demo') ? 900 : 180000)
          return
        }
        const w = 230 + 40 * Math.sin(Math.PI * t)
        const h = w * art.height / art.width
        for (let i = 0; i < 36; i++) {
          const a = (i / 36 + t * 11) % 1
          const px = x - w / 4800 - a * 0.103
          const py = y(px) + h * 0.13 + a * (40 + 26 * Math.sin(i * 31))
          ctx.save(); ctx.translate(px * 2400, py)
          ctx.globalAlpha = (1 - a) ** 2
          ctx.fillStyle = '#ffe2a0'; ctx.shadowColor = '#ffad33'; ctx.shadowBlur = 8
          const r = 2 + 2 * Math.cos(i * 13 + t * 82)
          ctx.fillRect(-r, -0.85, 2 * r, 1.7); ctx.fillRect(-0.85, -r, 1.7, 2 * r)
          ctx.restore()
        }
        ctx.save(); ctx.translate(x * 2400, y(x)); ctx.rotate(0.032 * Math.cos(x * 29))
        ctx.drawImage(art, -w / 2, -h / 2, w, h); ctx.restore()
        this.frame = requestAnimationFrame(draw)
      }
      this.frame = requestAnimationFrame(draw)
    }
    art.onload = play
    art.src = this.getAttribute('src') || 'holiday-santa-sleigh.png'
    document.addEventListener('visibilitychange', play)
    reduce.addEventListener('change', play)
    this.cleanup = (): void => {
      stop(); art.onload = null
      document.removeEventListener('visibilitychange', play)
      reduce.removeEventListener('change', play)
    }
  }

  disconnectedCallback(): void { this.cleanup?.() }
}

if (typeof customElements !== 'undefined' && !customElements.get('jul-flyg')) customElements.define('jul-flyg', JulFlyg)

export {}

// Placera i samma 3:1-yta som panoramat. Inga globala spelberoenden.
if (!customElements.get('jul-flyg')) customElements.define('jul-flyg', class extends HTMLElement {
  connectedCallback() {
    this.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';
    this.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');
    canvas.width=2400; canvas.height=800;
    canvas.style.width=canvas.style.height='100%';
    this.replaceChildren(canvas);
    const ctx=canvas.getContext('2d');
    const art=new Image();
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const stop=()=>{cancelAnimationFrame(this.frame);clearTimeout(this.timer);ctx.clearRect(0,0,2400,800)};
    const y=x=>68+55*(x-.385)**2+5*Math.sin(29*x);
    const play=()=>{
      stop();
      if(document.hidden||reduce.matches||!art.naturalWidth||!this.isConnected)return;
      const start=performance.now();
      const draw=now=>{
        const t=(now-start)/12000, x=t*1.44-.22;
        ctx.clearRect(0,0,2400,800);
        if(t>=1){
          this.timer=setTimeout(play,this.hasAttribute('demo')?900:180000);
          return;
        }
        const w=230+40*Math.sin(Math.PI*t), h=w*art.height/art.width;
        for(let i=0;i<36;i++){
          const a=(i/36+t*11)%1, px=x-w/4800-a*.103;
          const py=y(px)+h*.13+a*(40+26*Math.sin(i*31));
          ctx.save();ctx.translate(px*2400,py);
          ctx.globalAlpha=(1-a)**2;
          ctx.fillStyle='#ffe2a0';ctx.shadowColor='#ffad33';ctx.shadowBlur=8;
          const r=2+2*Math.cos(i*13+t*82);
          ctx.fillRect(-r,-.85,2*r,1.7);ctx.fillRect(-.85,-r,1.7,2*r);
          ctx.restore();
        }
        ctx.save();ctx.translate(x*2400,y(x));ctx.rotate(.032*Math.cos(x*29));
        ctx.drawImage(art,-w/2,-h/2,w,h);ctx.restore();
        this.frame=requestAnimationFrame(draw);
      };
      this.frame=requestAnimationFrame(draw);
    };
    art.onload=play;
    art.src=this.getAttribute('src')||'holiday-santa-sleigh.png';
    document.addEventListener('visibilitychange',play);
    reduce.addEventListener('change',play);
    this.cleanup=()=>{stop();art.onload=null;document.removeEventListener('visibilitychange',play);reduce.removeEventListener('change',play)};
  }
  disconnectedCallback(){this.cleanup?.()}
});

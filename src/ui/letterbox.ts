// Cinema bars for the intro cutscene (game/intro.ts): two black bars that cut a 16:9 screen down to 2.39:1, a black
// sheet for fades, and a body class that hides every HUD element while a cutscene plays. No text, ever.

const CSS = `
.cine-bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:2147483000;pointer-events:none;transition:height 1.1s cubic-bezier(.65,0,.25,1)}
.cine-bar.t{top:0}.cine-bar.b{bottom:0}
.cine-on .cine-bar{height:calc((100vh - 100vw / 2.39) / 2)}
.cine-black{position:fixed;inset:0;background:#000;z-index:2147483001;pointer-events:none;opacity:0}
body.cine > *:not(canvas):not(#game):not(.cine-ui){visibility:hidden!important}
body.cine #game > *:not(canvas){visibility:hidden!important}
body.cine{cursor:none}
`;

export class Letterbox {
  private top: HTMLDivElement;
  private bot: HTMLDivElement;
  private sheet: HTMLDivElement;

  constructor() {
    const st = document.createElement('style');
    st.className = 'cine-ui';
    st.textContent = CSS;
    document.head.appendChild(st);
    const mk = (cls: string) => { const d = document.createElement('div'); d.className = 'cine-ui ' + cls; document.body.appendChild(d); return d; };
    this.top = mk('cine-bar t');
    this.bot = mk('cine-bar b');
    this.sheet = mk('cine-black');
  }

  /** Hide the HUD and put the bars up (`instant`: no slide, e.g. behind a black sheet). */
  show(instant = false) {
    document.body.classList.add('cine');
    this.bars(true, instant);
  }

  bars(on: boolean, instant = false) {
    for (const b of [this.top, this.bot]) b.style.transition = instant ? 'none' : '';
    document.body.classList.toggle('cine-on', on);
    if (instant) void this.top.offsetHeight;
    for (const b of [this.top, this.bot]) b.style.transition = '';
  }

  /** The black sheet's opacity, 0..1 (driven by the director every frame, so it follows a fixed-step capture). */
  black(k: number) { this.sheet.style.opacity = String(Math.max(0, Math.min(1, k))); }

  /** Bars gone, HUD back. */
  hide() {
    this.bars(false);
    this.black(0);
    document.body.classList.remove('cine');
  }
}

// Cinema bars for the intro cutscene (game/intro.ts): two black bars that cut a 16:9 screen down to 2.39:1, a black
// sheet for fades, a subtitle line in the bottom bar, and a body class that hides every HUD element while a cutscene
// plays.

const CSS = `
.cine-bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:2147483000;pointer-events:none;transition:height 1.1s cubic-bezier(.65,0,.25,1)}
.cine-bar.t{top:0}.cine-bar.b{bottom:0}
.cine-on .cine-bar{height:calc((100vh - 100vw / 2.39) / 2)}
.cine-black{position:fixed;inset:0;background:#000;z-index:2147483001;pointer-events:none;opacity:0}
body.cine > *:not(canvas):not(#game):not(.cine-ui){visibility:hidden!important}
body.cine #game > *:not(canvas){visibility:hidden!important}
body.cine{cursor:none}
.cine-sub{position:fixed;left:6vw;right:6vw;bottom:0;height:calc((100vh - 100vw / 2.39) / 2);min-height:56px;display:flex;align-items:center;justify-content:center;z-index:2147483002;pointer-events:none;color:#efebe2;font-family:var(--font);font-size:clamp(15px,1.45vw,28px);line-height:1.25;text-align:center;opacity:0;transition:opacity .12s linear}
.cine-sub.on{opacity:1}
`;

export class Letterbox {
  private top: HTMLDivElement;
  private bot: HTMLDivElement;
  private sheet: HTMLDivElement;
  private sub: HTMLDivElement;

  constructor() {
    const st = document.createElement('style');
    st.className = 'cine-ui';
    st.textContent = CSS;
    document.head.appendChild(st);
    const mk = (cls: string) => { const d = document.createElement('div'); d.className = 'cine-ui ' + cls; document.body.appendChild(d); return d; };
    this.top = mk('cine-bar t');
    this.bot = mk('cine-bar b');
    this.sheet = mk('cine-black');
    this.sub = mk('cine-sub');
  }

  /** A subtitle in the bottom bar (null: none). Plain text, no names, no box. */
  say(text: string | null) {
    if (text) { if (this.sub.textContent !== text) this.sub.textContent = text; this.sub.classList.add('on'); }
    else this.sub.classList.remove('on');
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

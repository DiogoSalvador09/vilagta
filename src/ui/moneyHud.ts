// Money, top right: the balance in a heavy display face (Passion One, Fontstage, SIL OFL 1.1), white with a dark
// outline; each change shows under it for a few seconds, green when money comes in, red when it goes out.
const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export class MoneyHud {
  private readonly el: HTMLDivElement;
  private readonly val: HTMLDivElement;
  private readonly delta: HTMLDivElement;
  private shown: number | null = null;
  private timer = 0;

  constructor() {
    const face = new FontFace('VilaHud', `url(${import.meta.env.BASE_URL}assets/fonts/PassionOne-Black.ttf)`);
    face.load().then((f) => document.fonts.add(f)).catch(() => { /* the fallback face is fine */ });
    this.el = document.createElement('div');
    this.el.id = 'money'; this.el.className = 'hud';
    this.val = document.createElement('div'); this.val.className = 'mv';
    this.delta = document.createElement('div'); this.delta.className = 'md';
    this.el.append(this.val, this.delta);
    document.body.appendChild(this.el);
  }

  set(money: number) {
    const m = Math.round(money);
    if (this.shown !== null && m !== this.shown) {
      const d = m - this.shown;
      this.delta.textContent = (d > 0 ? '+' : '−') + eur.format(Math.abs(d));
      this.delta.className = 'md on ' + (d > 0 ? 'up' : 'down');
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => { this.delta.className = 'md'; }, 3500);
    }
    this.shown = m;
    this.val.textContent = eur.format(m);
  }
}

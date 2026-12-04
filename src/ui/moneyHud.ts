// Money, top right (in the #tr stack: stars, money, weapon): a green wallet, then the balance as "€12.345" in white,
// tall heavy digits (Anton, SIL OFL 1.1) with a thin black outline; a change shows for a few seconds on its own line
// underneath, green when money comes in, red when it goes out.

/** A green wallet (drawn here): the back flap, the body, the clasp with its stud. */
const WALLET = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
<rect x="4.6" y="3.6" width="13.4" height="5.6" rx="1.5" fill="#9be8ab" stroke="#06200e" stroke-width="1.1"/>
<rect x="2.6" y="6.8" width="18.8" height="13.6" rx="2.6" fill="#45c264" stroke="#06200e" stroke-width="1.2"/>
<rect x="14.2" y="11.1" width="7.2" height="5" rx="1.7" fill="#2a8a44" stroke="#06200e" stroke-width="1.1"/>
<circle cx="16.9" cy="13.6" r="1.05" fill="#d4f7dc"/></svg>`;

/** "€12.345" / "€4,50" (dots between thousands, cents only when there are some). */
function eur(v: number) {
  const cents = Math.round(Math.abs(v) * 100), whole = Math.floor(cents / 100), c = cents % 100;
  return '€' + String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (c ? ',' + String(c).padStart(2, '0') : '');
}

let fontsAsked = false;
/** The HUD's own faces (money, weapon wheel): "VilaUi" 600 and 800. */
export function loadUiFonts() {
  if (fontsAsked) return;
  fontsAsked = true;
  const base = import.meta.env.BASE_URL + 'assets/fonts/';
  for (const [file, weight] of [['BarlowCondensed-SemiBold.ttf', '600'], ['BarlowCondensed-ExtraBold.ttf', '800']]) {
    new FontFace('VilaUi', `url(${base}${file})`, { weight }).load().then((f) => document.fonts.add(f)).catch(() => { /* fallback face */ });
  }
  new FontFace('VilaMoney', `url(${base}Anton-Regular.ttf)`).load().then((f) => document.fonts.add(f)).catch(() => { /* fallback face */ });
}

/** Hidden until the balance changes (shown a few seconds) or while Tab is held (update's `peek`). */
export class MoneyHud {
  private readonly el: HTMLDivElement;
  private readonly val: HTMLSpanElement;
  private readonly delta: HTMLSpanElement;
  private shown: number | null = null;
  private timer = 0;
  private showFor = 0;
  private on = false;

  /** Goes into `parent` before `before` (the weapon line), or at its end. */
  constructor(parent: HTMLElement, before: Element | null = null) {
    loadUiFonts();
    const el = (this.el = document.createElement('div'));
    el.id = 'money';
    el.innerHTML = `<span class="row">${WALLET}<span class="mv"></span></span><span class="md"></span>`;
    this.val = el.querySelector('.mv')!; this.delta = el.querySelector('.md')!;
    parent.insertBefore(el, before);
  }

  set(money: number) {
    const m = Math.round(money * 100) / 100;   // cents (food prices)
    if (this.shown !== null && m !== this.shown) {
      const d = Math.round((m - this.shown) * 100) / 100;
      this.delta.textContent = (d > 0 ? '+' : '−') + eur(d);
      this.delta.className = 'md on ' + (d > 0 ? 'up' : 'down');
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => { this.delta.className = 'md'; }, 3500);
      this.showFor = 4.5;
      this.show(true);
    }
    this.shown = m;
    this.val.textContent = (m < 0 ? '−' : '') + eur(m);
  }

  /** Every frame: `peek` = Tab held. */
  update(dt: number, peek: boolean) {
    this.showFor = Math.max(0, this.showFor - dt);
    this.show(peek || this.showFor > 0);
  }

  private show(on: boolean) { if (on !== this.on) { this.on = on; this.el.classList.toggle('on', on); } }
}

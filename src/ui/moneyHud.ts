// Money, top right (in the #tr stack: stars, money, weapon): the balance in green with a black outline (Titan One,
// SIL OFL 1.1) with a small round cash icon after it; a change shows for a few seconds to its left,
// green when money comes in, red when it goes out.
const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

let fontsAsked = false;
/** The HUD's own faces (money, weapon wheel): "VilaUi" 600 and 800. */
export function loadUiFonts() {
  if (fontsAsked) return;
  fontsAsked = true;
  const base = import.meta.env.BASE_URL + 'assets/fonts/';
  for (const [file, weight] of [['BarlowCondensed-SemiBold.ttf', '600'], ['BarlowCondensed-ExtraBold.ttf', '800']]) {
    new FontFace('VilaUi', `url(${base}${file})`, { weight }).load().then((f) => document.fonts.add(f)).catch(() => { /* fallback face */ });
  }
  new FontFace('VilaMoney', `url(${base}TitanOne-Regular.ttf)`).load().then((f) => document.fonts.add(f)).catch(() => { /* fallback face */ });
}

/** A wallet in a dark green disc (drawn here). */
const CASH_ICON = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
<circle cx="12" cy="12" r="10.6" fill="#173323" stroke="#2c6a43" stroke-width="1.3"/>
<path d="M6.4 9.2h9.8a1.6 1.6 0 0 1 1.6 1.6v4.4a1.6 1.6 0 0 1-1.6 1.6H7.8a1.4 1.4 0 0 1-1.4-1.4z" fill="#7ee09c"/>
<path d="M6.4 9.2 14.2 6.9a.9.9 0 0 1 1.1.7l.3 1.6" fill="none" stroke="#7ee09c" stroke-width="1.3" stroke-linejoin="round"/>
<rect x="13.6" y="11.3" width="4.6" height="2.9" rx="1" fill="#173323"/><circle cx="15.3" cy="12.75" r=".75" fill="#7ee09c"/></svg>`;

export class MoneyHud {
  private readonly val: HTMLSpanElement;
  private readonly delta: HTMLSpanElement;
  private shown: number | null = null;
  private timer = 0;

  /** Goes into `parent` before `before` (the weapon line), or at its end. */
  constructor(parent: HTMLElement, before: Element | null = null) {
    loadUiFonts();
    const el = document.createElement('div');
    el.id = 'money';
    el.innerHTML = `<span class="md"></span><span class="mv"></span>${CASH_ICON}`;
    this.val = el.querySelector('.mv')!; this.delta = el.querySelector('.md')!;
    parent.insertBefore(el, before);
  }

  set(money: number) {
    const m = Math.round(money * 100) / 100;   // cents (food prices)
    if (this.shown !== null && m !== this.shown) {
      const d = Math.round((m - this.shown) * 100) / 100;
      this.delta.textContent = (d > 0 ? '+' : '−') + eur.format(Math.abs(d));
      this.delta.className = 'md on ' + (d > 0 ? 'up' : 'down');
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => { this.delta.className = 'md'; }, 3500);
    }
    this.shown = m;
    this.val.textContent = eur.format(m);
  }
}

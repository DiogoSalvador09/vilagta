// Money, top right (in the #tr stack: stars, money, weapon), laid out as GTA does it: the balance as "€12.345" in
// green, tall heavy digits (Anton, SIL OFL 1.1) with a thin black outline, no icon; a change shows for a few seconds
// on its own line underneath, green when money comes in, red when it goes out.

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
    el.innerHTML = `<span class="mv"></span><span class="md"></span>`;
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
    }
    this.shown = m;
    this.val.textContent = (m < 0 ? '−' : '') + eur(m);
  }
}

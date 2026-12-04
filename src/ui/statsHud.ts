// Health, hunger and thirst, top left, in the GTA 6 manner: an outlined (or solid) glyph in a dark disc, and a chunky
// pastel bar with a dark border whose empty stretch is a dark shade of the same colour. Health is that game's pink,
// hunger fried-chicken orange, thirst baby blue. Hidden until something changes (a hit, getting hungry or thirsty,
// a meal) or while Tab is held; a lost stretch lingers as a pale ghost on the bar before it slides away.
import type { Needs } from '../game/needs';

const ICONS = {
  health: `<path d="M12 19.6s-7-4.2-7-9.4A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 7 2.4c0 5.2-7 9.4-7 9.4z" fill="none" stroke-width="2.3" stroke-linejoin="round"/>`,
  hunger: `<ellipse cx="9.4" cy="9.4" rx="5.9" ry="4.7" transform="rotate(-45 9.4 9.4)" stroke="none"/>
<path d="M12.4 12.4 16.9 16.9" stroke-width="2.6" stroke-linecap="round" fill="none"/>
<circle cx="18.6" cy="16.3" r="1.75" stroke="none"/><circle cx="16.3" cy="18.6" r="1.75" stroke="none"/>`,
  thirst: `<path d="M12 4.4c3 4 5.5 7.1 5.5 10.2a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6.2 5.5-10.2z" fill="none" stroke-width="2.3" stroke-linejoin="round"/>`,
};
const COLOURS = { health: '#f5a6c8', hunger: '#f7a552', thirst: '#8fd3fb' };
type Stat = keyof typeof COLOURS;

/** `hex` darkened towards the HUD's near-black (the empty stretch of a bar). */
function shade(hex: string, k: number) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), d = [24, 22, 30];
  return `rgb(${c.map((v, i) => Math.round(d[i] + (v - d[i]) * k)).join(',')})`;
}

const CSS = `
#stats { position: fixed; left: 2.2vw; top: 2.6vh; z-index: 10; pointer-events: none; display: flex; flex-direction: column; gap: .95vh;
  opacity: 0; transform: translateX(-1.2vh); transition: opacity .35s ease, transform .35s ease; }
#stats.on { opacity: 1; transform: none; }
#stats .st { display: flex; align-items: center; gap: .9vh; }
#stats .ic { width: 3.5vh; height: 3.5vh; min-width: 26px; min-height: 26px; border-radius: 50%; background: rgba(32,32,38,.92);
  box-shadow: 0 0 0 .2vh rgba(14,14,18,.9), 0 .2vh .9vh rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; }
#stats .ic svg { width: 64%; height: 64%; }
#stats .bar { position: relative; width: max(130px, 19vh); height: max(13px, 1.95vh); overflow: hidden; box-sizing: border-box;
  border: max(2px, .26vh) solid rgba(16,16,20,.95); border-radius: .25vh; box-shadow: 0 .2vh .8vh rgba(0,0,0,.3); }
#stats .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: left center; }
#stats .bar .gh { background: rgba(255,255,255,.6); }
`;

export class StatsHud {
  private readonly el: HTMLDivElement;
  private readonly fill = {} as Record<Stat, HTMLElement>;
  private readonly ghost = {} as Record<Stat, HTMLElement>;
  private readonly ghostV = { health: 1, hunger: 1, thirst: 1 };
  private readonly ghostHold = { health: 0, hunger: 0, thirst: 0 };
  private readonly shown = { health: -1, hunger: -1, thirst: -1 };
  private timer = 0;
  private on = false;

  constructor(private readonly needs: Needs) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el = document.createElement('div');
    this.el.id = 'stats';
    for (const k of Object.keys(COLOURS) as Stat[]) {
      const c = COLOURS[k];
      const row = document.createElement('div');
      row.className = 'st';
      row.innerHTML = `<div class="ic"><svg viewBox="0 0 24 24" fill="${c}" stroke="${c}" aria-hidden="true">${ICONS[k]}</svg></div>`
        + `<div class="bar" style="background:${shade(c, 0.36)}"><i class="gh"></i><i class="fl" style="background:${c}"></i></div>`;
      this.ghost[k] = row.querySelector('.gh')!;
      this.fill[k] = row.querySelector('.fl')!;
      this.el.appendChild(row);
    }
    document.body.appendChild(this.el);
    needs.onChange = () => this.flash(5);
  }

  /** Show for `seconds` (then fade, unless Tab is held). */
  flash(seconds: number) { this.timer = Math.max(this.timer, seconds); }

  /** Every frame: `peek` = Tab held. */
  update(dt: number, peek: boolean) {
    this.timer = Math.max(0, this.timer - dt);
    const on = peek || this.timer > 0;
    if (on !== this.on) { this.on = on; this.el.classList.toggle('on', on); }
    for (const k of Object.keys(COLOURS) as Stat[]) {
      const v = this.needs[k];
      // the ghost waits a moment where the value was, then slides down to it; a gain moves it up at once
      if (v >= this.ghostV[k]) { this.ghostV[k] = v; this.ghostHold[k] = 0; }
      else if ((this.ghostHold[k] += dt) > 0.8) this.ghostV[k] = Math.max(v, this.ghostV[k] - dt * 0.5);
      if (Math.abs(v - this.shown[k]) > 0.0005) { this.shown[k] = v; this.fill[k].style.transform = `scaleX(${v})`; }
      this.ghost[k].style.transform = `scaleX(${this.ghostV[k]})`;
    }
  }
}

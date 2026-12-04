// Health, hunger and thirst, top left: an icon in a dark disc and a slim bar each (red, fried-chicken orange, blue).
// Hidden until something changes (a hit, getting hungry or thirsty, a meal) or while Tab is held; a lost stretch
// lingers as a pale ghost on the bar before it slides away.
import type { Needs } from '../game/needs';

const ICONS = {
  health: `<path d="M12 20.3s-7.6-4.5-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.7-7.6 10.2-7.6 10.2z"/>`,
  hunger: `<ellipse cx="9.6" cy="9.4" rx="6.1" ry="4.9" transform="rotate(-45 9.6 9.4)"/>
<path d="M12.6 12.4 17.4 17.2" stroke-width="2.4" stroke-linecap="round" fill="none"/>
<circle cx="18.9" cy="16.6" r="1.7"/><circle cx="16.6" cy="18.9" r="1.7"/>`,
  thirst: `<path d="M12 3.4c3.3 4.4 6.1 7.8 6.1 11.2a6.1 6.1 0 0 1-12.2 0c0-3.4 2.8-6.8 6.1-11.2z"/>`,
};
const COLOURS = { health: '#e8403f', hunger: '#f0922e', thirst: '#3aa6f2' };
type Stat = keyof typeof COLOURS;

const CSS = `
#stats { position: fixed; left: 2.2vw; top: 2.6vh; z-index: 10; pointer-events: none; display: flex; flex-direction: column; gap: 1vh;
  opacity: 0; transform: translateX(-1.2vh); transition: opacity .35s ease, transform .35s ease; }
#stats.on { opacity: 1; transform: none; }
#stats .st { display: flex; align-items: center; gap: 1vh; }
#stats .ic { width: 3vh; height: 3vh; min-width: 22px; min-height: 22px; border-radius: 50%; background: rgba(18,20,24,.62);
  box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 .2vh .8vh rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; }
#stats .ic svg { width: 62%; height: 62%; }
#stats .bar { position: relative; width: clamp(150px, 13vw, 250px); height: clamp(6px, .85vh, 10px); border-radius: 1px; overflow: hidden;
  background: rgba(10,12,14,.5); box-shadow: 0 0 0 1px rgba(255,255,255,.1), 0 .15vh .6vh rgba(0,0,0,.35); }
#stats .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: left center; }
#stats .bar .gh { background: rgba(255,255,255,.55); }
#stats .bar .fl { box-shadow: inset 0 1px 0 rgba(255,255,255,.25); }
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
        + `<div class="bar"><i class="gh"></i><i class="fl" style="background:linear-gradient(${c}, ${c}cc)"></i></div>`;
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

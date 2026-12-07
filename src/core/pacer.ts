// Frame pacing for high-refresh screens, and an optional frame-time meter.
//
// The browser calls requestAnimationFrame once per display refresh: on Diogo's 239 Hz monitor every 4.2 ms. A frame of
// the town costs 6-10 ms, so it was drawn on every 2nd or 3rd refresh at random (8.3 ms, 12.5 ms, 8.3 ms...): the
// motion stutters even at a high average fps, worst when turning the camera (Diogo 4 Dec: 'choppy when I move my
// mouse'). Smooth motion needs EVEN frames, so the pacer draws on every n-th refresh, with n the smallest that the
// frame reliably fits in (240 Hz: 120, 80 or 60 fps; 144 Hz: 144 or 72; 60 Hz: always 60). It measures the refresh
// interval and the frame cost as it runs, steps down at once when frames miss, and back up only after a calm spell.
// It never paces below ~55 fps (a slow PC on a 60 Hz screen keeps drawing every refresh). `?fps=N` fixes the target.

const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0; };
const RATES = [60, 75, 90, 100, 120, 144, 165, 240, 360];
/** The display's refresh interval from rAF intervals (each is a whole number of refreshes): the slowest standard
 *  rate whose interval fits nearly all of them. A busy frame spans several refreshes, so the shortest interval alone
 *  would be wrong; and a 60 Hz screen's intervals also fit 120 or 240, hence the slowest rate that fits. */
const refresh = (d: number[]) => {
  for (const hz of RATES) {
    const v = 1000 / hz;
    let ok = 0; for (const x of d) { const m = Math.round(x / v); if (m >= 1 && Math.abs(x - m * v) < 0.7 + 0.004 * x) ok++; }
    if (ok >= d.length * 0.85) return v;
  }
  return pct(d, 0.2);
};

export class Pacer {
  /** draw on every n-th display refresh */
  n = 1;
  /** the measured display refresh interval, ms (0 until measured: every refresh is drawn meanwhile) */
  vs = 0;
  private lastRaf = 0;
  private lastDrawn = 0;
  private deltas: number[] = [];
  private work: number[] = [];
  private gaps: number[] = [];
  private calm = 0;
  /** the slowest rate that late frames forced lately (n) and when: no faster rate for 15 s after */
  private failN = 0;
  private failT = -1e9;
  /** decisions skipped so far (the warm-up just after loading) */
  private warm = 0;
  private forced: number;
  private off: boolean;
  private readonly fromUrl: boolean;

  constructor() {
    const u = new URLSearchParams(location.search), q = Number(u.get('fps'));
    this.forced = q > 0 ? q : 0;
    this.off = u.has('nopace');   // every refresh drawn (measuring the raw frame cost)
    this.fromUrl = this.forced > 0 || this.off;
  }

  /** Gráficos › Limite de FPS: 0 the pacer's own choice, N about N a second (a whole number of refreshes, so
   *  still even), -1 every refresh. `?fps=` / `?nopace` in the address win. */
  setCap(fps: number) {
    if (this.fromUrl) return;
    this.off = fps < 0; this.forced = fps > 0 ? fps : 0; this.calm = 0;
    // a fixed rate at once (once the refresh is known); automatic starts from every refresh and steps down if needed
    this.n = this.forced && this.vs ? Math.max(1, Math.round(1000 / this.forced / this.vs)) : 1;
  }

  /** First thing in the rAF callback: false = not this refresh (just request the next frame and return). */
  tick(now: number): boolean {
    if (this.off) return true;
    if (this.lastRaf) {
      const d = now - this.lastRaf;
      if (d > 0.5 && d < 50) { this.deltas.push(d); if (this.deltas.length > 300) this.deltas.shift(); }
    }
    this.lastRaf = now;
    // by time, not by callbacks: a slow frame swallows refreshes, and the next one is still due n refreshes after
    // the last one drawn
    if (this.vs && this.lastDrawn && now < this.lastDrawn + (this.n - 0.5) * this.vs) return false;
    if (this.lastDrawn) this.gaps.push(now - this.lastDrawn);
    this.lastDrawn = now;
    return true;
  }

  /** Play starts (the loading screen is gone): back to every refresh, and the next ~180 frames only measure. */
  restart() {
    if (this.off) return;
    this.warm = 0; this.calm = 0; this.work.length = 0; this.gaps.length = 0;
    this.n = this.forced && this.vs ? Math.max(1, Math.round(1000 / this.forced / this.vs)) : 1;
  }

  /** At the end of a drawn frame: `ms` = the CPU work it took. */
  done(ms: number) {
    this.work.push(ms);
    if (this.work.length >= 90) this.decide();
  }

  /** The target frame rate now. */
  get fps() { return this.vs ? 1000 / (this.vs * this.n) : 0; }

  private decide() {
    if (this.deltas.length < 30) { this.work.length = 0; this.gaps.length = 0; return; }
    const first = !this.vs;
    this.vs = refresh(this.deltas);
    // the first ~180 frames after loading (GPU uploads, first draws of everything) only measure the screen: judged,
    // they dropped it to 60 fps and it took seconds to climb back (Diogo 7 Dec: 'a real game is at 240 from the jump')
    if (this.warm < 2) { this.warm++; if (this.forced) this.n = Math.max(1, Math.round(1000 / this.forced / this.vs)); this.work.length = 0; this.gaps.length = 0; return; }
    const vs = this.vs;
    const nMax = Math.max(1, Math.floor(18.5 / vs));   // never below ~55 fps
    let need: number, room = 0;
    if (this.forced) need = Math.max(1, Math.round(1000 / this.forced / vs));
    else {
      const w95 = pct(this.work, 0.95), w99 = pct(this.work, 0.99), g90 = this.gaps.length ? pct(this.gaps, 0.9) : 0;
      // the CPU part, with room for the GPU: 95% of frames well inside the target, 99% inside it (a rate that
      // misses once a second is a stutter; an even lower rate is not)
      need = 1;
      while (need < nMax && (w95 > need * vs * 0.8 || w99 > need * vs * 0.95)) need++;
      // frames still late (GPU-bound, or a busy PC): straight to the rate the late frames fit (not one step a decision),
      // and that faster rate isn't tried again for 15 s. The step back up only looks at the CPU, so a GPU-bound view
      // (the car fills the screen) went 240 -> 120 -> 240 -> stutter -> 120 every second or two (Diogo 7 Dec: "every
      // time I get in the car it lags for a couple of seconds")
      if (!first && g90 > this.n * vs * 1.3) { need = Math.max(need, this.n + 1, Math.ceil(g90 / vs - 0.15)); this.failN = need; this.failT = performance.now(); }
      need = Math.min(need, nMax);
      // a faster rate only with a clear margin (no flipping between two rates on a borderline frame cost)
      room = 1; while (room < nMax && (w95 > room * vs * 0.65 || w99 > room * vs * 0.8)) room++;
    }
    if (need > this.n || this.forced) { this.n = need; this.calm = 0; }
    else if (room < this.n && need < this.n && !(this.n - 1 < this.failN && performance.now() - this.failT < 15000)) { if (++this.calm >= 3) { this.n--; this.calm = 0; } }
    else this.calm = 0;
    this.work.length = 0; this.gaps.length = 0;
  }
}

/** A small frame-time meter (bottom-left): fps, the pacing target, the worst frame of the last 2 s and a live graph
 *  of the frame intervals (the line is the paced target). White = on time, yellow = a bit late, red = a stutter. */
export class PerfMeter {
  private el: HTMLDivElement;
  private g: CanvasRenderingContext2D;
  private txt: HTMLSpanElement;
  private ft: number[] = [];
  private acc = 0;
  private frames = 0;
  private on = true;

  constructor(parent: HTMLElement = document.body) {
    this.el = document.createElement('div');
    // top left (the minimap has the bottom left)
    this.el.style.cssText = 'position:fixed;left:16px;top:16px;z-index:50;padding:6px 8px 4px;background:rgba(12,14,18,.55);border-radius:6px;font:12px Bahnschrift,system-ui,sans-serif;color:#fff;font-variant-numeric:tabular-nums;pointer-events:none';
    const c = document.createElement('canvas'); c.width = 240; c.height = 60; c.style.display = 'block'; c.style.marginBottom = '3px';
    this.g = c.getContext('2d')!;
    this.txt = document.createElement('span');
    this.el.append(c, this.txt);
    parent.appendChild(this.el);
  }

  /** Shown or not (Definições › Ecrã › Mostrar FPS); hidden, it does no work. */
  show(on: boolean) { this.on = on; this.el.style.display = on ? '' : 'none'; if (!on) { this.ft.length = 0; this.acc = 0; this.frames = 0; } }

  update(intervalMs: number, pacer?: Pacer) {
    if (!this.on) return;
    const ft = this.ft; ft.push(intervalMs); if (ft.length > 240) ft.shift();
    this.acc += intervalMs; this.frames++;
    const target = pacer?.vs ? pacer.vs * pacer.n : 1000 / 60;
    if (this.acc > 500) {
      const recent = ft.slice(-Math.round(2000 / target));
      this.txt.textContent = `${Math.round(1000 * this.frames / this.acc)} fps${pacer ? ` (alvo ${Math.round(pacer.fps)} · ecrã ${Math.round(1000 / pacer.vs)} Hz)` : ''} · pior ${Math.max(...recent).toFixed(0)} ms`;
      this.acc = 0; this.frames = 0;
    }
    const g = this.g, H = 60, sc = H / 50;   // 50 ms full height
    g.clearRect(0, 0, 240, H);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, H - target * sc, 240, 1);
    ft.forEach((v, i) => {
      g.fillStyle = v > target * 1.9 ? '#ff5a4a' : v > target * 1.25 ? '#ffc24a' : '#e6e6e6';
      const h = Math.min(H, v * sc); g.fillRect(i, H - h, 1, h);
    });
  }
}

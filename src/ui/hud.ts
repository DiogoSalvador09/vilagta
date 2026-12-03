// HUD: minimap, azulejo street plaque, speed, radio name + wheel, pause map, loading wall.
import { STATIONS, stationLogo, type Station } from '../audio/radio';
import { GtaMap, drawPlayer } from './gtamap';
import { WEAPONS, PISTOL, type WeaponId } from '../sim/weapons';
import { loadingProgress, loadingReady } from './loading';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class Hud {
  private mini = $<HTMLCanvasElement>('minimap');
  private miniG = this.mini.getContext('2d')!;
  private plaque = $('plaque');
  private plaqueText = $('plaque-text');
  private speed = $('speed-n');
  private radioName = $('radio-name');
  private radioSub = $('radio-sub');
  private toast = $('toast');
  private wheel = $('wheel');
  private pause = $('pause');
  private pauseCanvas = $<HTMLCanvasElement>('pause-map');
  private street = '';
  private plaqueTimer = 0;
  private radioTimer = 0;
  private toastTimer = 0;
  wheelOpen = false;
  wheelPick = -1;
  paused = false;

  /** Waypoint (metres) and the GPS route to it (flat x,z list), shared by the minimap and the pause map. */
  waypoint: { x: number; z: number } | null = null;
  route: number[] | null = null;
  private routeT = 0;
  private me = { x: 0, z: 0, heading: 0 };
  private view = { cx: 0, cz: 0, ppm: 0.35 };
  private miniT = 0;

  constructor(private map: GtaMap) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.mini.width = Math.round(280 * dpr); this.mini.height = Math.round(180 * dpr);
    this.bindPauseMap();
    this.buildWheel();
  }

  update(dt: number, x: number, z: number, heading: number, kmh: number, street: string | null) {
    this.me = { x, z, heading };
    // GPS: re-route every second while a waypoint is set; arriving clears it.
    if (this.waypoint) {
      if (Math.hypot(this.waypoint.x - x, this.waypoint.z - z) < 15) { this.waypoint = null; this.route = null; this.say('Chegaste ao destino'); }
      else if ((this.routeT -= dt) <= 0) { this.routeT = 1; this.route = this.map.router.route(x, z, this.waypoint.x, this.waypoint.z); }
    }
    // Minimap (GTA V style): rectangular, rotates with you, player low in the frame, zooms out with speed. ~30 Hz.
    if ((this.miniT -= dt) <= 0) {
      this.miniT = 1 / 30;
      const W = this.mini.width, H = this.mini.height, dpr = W / 280;
      const ppm = (1.25 - Math.min(0.75, kmh / 160)) * dpr;
      this.map.draw(this.miniG, W, H, x, z, ppm, Math.PI + heading, { blips: true, route: this.route, waypoint: this.waypoint, dpr: dpr * 0.85, anchorY: 0.66 });
      drawPlayer(this.miniG, W / 2, H * 0.66, 0, 7 * dpr);
    }

    this.speed.textContent = String(Math.round(kmh));

    if (street && street !== this.street) {
      this.street = street;
      this.plaqueText.textContent = street;
      this.plaque.classList.add('on');
      this.plaqueTimer = 4.5;
    }
    if (this.plaqueTimer > 0 && (this.plaqueTimer -= dt) <= 0) this.plaque.classList.remove('on');
    if (this.radioTimer > 0 && (this.radioTimer -= dt) <= 0) $('radio').classList.remove('on');
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toast.classList.remove('on');
  }

  showStation(s: Station | null) {
    const logo = stationLogo(s), img = $<HTMLImageElement>('radio-logo');
    if (logo) { img.src = logo; img.style.display = ''; } else img.style.display = 'none';
    this.radioName.textContent = s ? s.name : 'Rádio desligado';
    this.radioSub.textContent = s?.region ?? (s ? 'ao vivo' : '');
    $('radio').classList.add('on');
    this.radioTimer = 3.5;
  }

  say(text: string, seconds = 2.5) {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    this.toastTimer = seconds;
  }

  private buildWheel() {
    const items = [{ name: 'Desligar', region: '' }, ...STATIONS];
    const ring = $('wheel-ring');
    items.forEach((s, i) => {
      const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
      const el = document.createElement('div');
      el.className = 'wheel-item';
      el.style.left = `${50 + Math.cos(a) * 43}%`;
      el.style.top = `${50 + Math.sin(a) * 43}%`;
      const logo = i === 0 ? null : stationLogo(s as Station);
      const tile = i === 0 ? '<div class="wl-tile wl-off"><svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.3 7.5a8 8 0 1 0 11.4 0"/></svg></div>' : logo ? `<img class="wl-tile" src="${logo}" alt="">` : `<div class="wl-tile wl-name">${s.name}</div>`;
      el.innerHTML = `${tile}<span>${s.name}</span>${'region' in s && s.region ? `<small>${s.region}</small>` : ''}`;
      ring.appendChild(el);
    });
  }

  openWheel(current: number) {
    this.wheelOpen = true; this.wheelPick = current; this.wheel.classList.add('on'); this.markWheel();
  }

  /** dx,dy: accumulated mouse direction while the wheel is open; step: keyboard nudge. */
  steerWheel(dx: number, dy: number, step: number) {
    const n = STATIONS.length + 1;
    if (Math.hypot(dx, dy) > 30) {
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      const slot = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / n)) % n;
      this.wheelPick = slot - 1;
    }
    if (step) this.wheelPick = ((this.wheelPick + 1 + step + n) % n) - 1;
    this.markWheel();
  }

  private markWheel() {
    const els = this.wheel.querySelectorAll('.wheel-item');
    els.forEach((e, i) => e.classList.toggle('sel', i === this.wheelPick + 1));
    const s = this.wheelPick >= 0 ? STATIONS[this.wheelPick] : null;
    $('wheel-centre').innerHTML = s ? `${s.name}${s.region ? `<small>${s.region}</small>` : ''}` : 'Desligar';
  }

  closeWheel(): number { this.wheelOpen = false; this.wheel.classList.remove('on'); return this.wheelPick; }

  // ---- weapons: the wheel (hold Tab), the aim dot, the rounds left ----
  weaponWheelOpen = false;
  private wPick: WeaponId = 'pistol';
  private wInfo = { ammo: 0, reloading: false, suppressed: true };
  private wGunImg: SVGElement | null = null;
  private wBuilt = false;
  private ammoT = 0;
  private buildWeapons() {
    // The ring: eight wedges round a light hub; each weapon drawn side-on with its rounds under it; the
    // picked wedge lights up blue with an accent arc on its rim. Name and details sit in the hub.
    const svg = $('ww-svg'), NS = 'http://www.w3.org/2000/svg', R0 = 60, R1 = 96;
    const pt = (r: number, a: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
    const el = (tag: string, attrs: Record<string, string>) => {
      const e = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      svg.appendChild(e);
      return e;
    };
    el('circle', { r: String(R0 - 1.2), class: 'hub' });
    for (let s = 0; s < 8; s++) {
      const a0 = (s - 0.5) * (Math.PI / 4) + 0.01, a1 = (s + 0.5) * (Math.PI / 4) - 0.01;
      const w = WEAPONS.find((x) => x.slot === s);
      const seg = el('path', { d: `M ${pt(R0, a0)} L ${pt(R1, a0)} A ${R1} ${R1} 0 0 1 ${pt(R1, a1)} L ${pt(R0, a1)} A ${R0} ${R0} 0 0 0 ${pt(R0, a0)} Z`, class: `seg${w ? '' : ' empty'}` });
      seg.dataset.slot = String(s);
      const rim = el('path', { d: `M ${pt(R1 + 2.4, a0 + 0.03)} A ${R1 + 2.4} ${R1 + 2.4} 0 0 1 ${pt(R1 + 2.4, a1 - 0.03)}`, class: 'rim' });
      rim.dataset.slot = String(s);
      if (!w) continue;
      const am = s * (Math.PI / 4), rm = (R0 + R1) / 2, cx = Math.sin(am) * rm, cy = -Math.cos(am) * rm - 3;
      const big = w.wheelIcon !== undefined, iw = big ? 18.7 * (w.wheelAspect?.[1] ?? 2.57) : 21, ih = big ? 18.7 : 21;   // the suppressed pistol, 360x140
      const img = el('image', { href: import.meta.env.BASE_URL + (w.wheelIconSup ?? w.wheelIcon ?? w.icon), width: String(iw), height: String(ih), x: (cx - iw / 2).toFixed(2), y: (cy - ih / 2).toFixed(2), class: big ? 'gun' : 'glyph' });
      img.dataset.slot = String(s);
      if (big) { img.dataset.cx = String(cx); this.wGunImg = img; }
      if (w.id === 'pistol') {
        const t = el('text', { x: cx.toFixed(2), y: (cy + ih / 2 + 7.5).toFixed(2), class: 'amm' });
        t.textContent = `∞ / ${PISTOL.clip}`;
      }
    }
    $<HTMLImageElement>('xhair').src = import.meta.env.BASE_URL + 'assets/ui/crosshair_dot.png';
    this.wBuilt = true;
  }
  openWeapons(current: WeaponId, ammo: number, reloading: boolean, suppressed = true) {
    if (!this.wBuilt) this.buildWeapons();
    this.weaponWheelOpen = true; this.wPick = current; this.wInfo = { ammo, reloading, suppressed };
    // the pistol's picture with or without its suppressor (same scale: the bare gun is just shorter)
    const w = WEAPONS.find((x) => x.id === 'pistol'), img = this.wGunImg;
    if (w?.wheelIcon && img) {
      const iw = 18.7 * (w.wheelAspect?.[suppressed ? 1 : 0] ?? 2.57);
      img.setAttribute('href', import.meta.env.BASE_URL + (suppressed && w.wheelIconSup ? w.wheelIconSup : w.wheelIcon));
      img.setAttribute('width', iw.toFixed(2)); img.setAttribute('x', (Number(img.dataset.cx) - iw / 2).toFixed(2));
    }
    $('wwheel').classList.add('on'); this.markWeapons();
  }
  /** dx,dy: accumulated mouse movement since the wheel opened; the wedge it points at is picked (empty ones keep the last). */
  steerWeapons(dx: number, dy: number) {
    if (Math.hypot(dx, dy) < 28) return;
    const a = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
    const slot = Math.round(a / (Math.PI / 4)) % 8;
    const w = WEAPONS.find((x) => x.slot === slot);
    if (w && w.id !== this.wPick) { this.wPick = w.id; this.markWeapons(); }
  }
  private markWeapons() {
    const slot = WEAPONS.find((x) => x.id === this.wPick)!.slot;
    $('ww-svg').querySelectorAll<SVGElement>('[data-slot]').forEach((e) => e.classList.toggle('sel', e.dataset.slot === String(slot)));
    const w = WEAPONS.find((x) => x.id === this.wPick)!;
    const detail = w.id !== 'pistol' ? 'Corpo a corpo' : this.wInfo.reloading ? 'A recarregar' : `${this.wInfo.ammo} / ${PISTOL.clip} no carregador`;
    $('ww-centre').innerHTML = `<b>${w.name}</b><span class="nav"><i>‹</i>1 / 1<i>›</i></span><small>${detail}</small><small>${w.id === 'pistol' && this.wInfo.suppressed ? 'Silenciador' : 'Sem acessórios'}</small>`;
  }
  closeWeapons(): WeaponId { this.weaponWheelOpen = false; $('wwheel').classList.remove('on'); return this.wPick; }
  /** Each frame on foot: the aim dot (red over a person) and the rounds counter (stays a few seconds after use). */
  weaponHud(dt: number, o: { weapon: WeaponId; aiming: boolean; onPed: boolean; ammo: number; reloading: boolean; used: boolean }) {
    if (!this.wBuilt) this.buildWeapons();
    const x = $<HTMLImageElement>('xhair'), red = o.onPed ? 'crosshair_dot_red.png' : 'crosshair_dot.png';
    x.classList.toggle('on', o.aiming);
    if (!x.src.endsWith(red)) x.src = import.meta.env.BASE_URL + 'assets/ui/' + red;
    if (o.used || o.aiming || o.reloading) this.ammoT = 3.5;
    this.ammoT -= dt;
    const el = $('ammo'), show = o.weapon === 'pistol' && this.ammoT > 0;
    el.classList.toggle('on', show); el.classList.toggle('reload', o.reloading);
    if (show) {
      const icon = $<HTMLImageElement>('ammo-icon'), want = import.meta.env.BASE_URL + WEAPONS[1].icon;
      if (!icon.src.endsWith(WEAPONS[1].icon)) icon.src = want;
      const t = String(o.ammo);
      if ($('ammo-clip').textContent !== t) $('ammo-clip').textContent = t;
    }
  }
  /** A shot dropped someone: the red X round the aim (restarts on a quick second kill). */
  killMark() {
    const k = $('killx');
    k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop');
  }
  /** Leaving the street (car, bike): no aim dot, no rounds. */
  weaponHudOff() { $('xhair').classList.remove('on'); $('ammo').classList.remove('on'); this.ammoT = 0; }

  togglePause(x: number, z: number) {
    this.paused = !this.paused;
    this.pause.classList.toggle('on', this.paused);
    if (!this.paused) return;
    document.exitPointerLock?.();
    this.view = { cx: x, cz: z, ppm: 0.9 };
    this.drawPause();
  }

  /** Full-screen map: drag to pan, wheel to zoom (around the cursor), click to set / clear a waypoint. */
  private bindPauseMap() {
    const cv = this.pauseCanvas;
    let drag: { x: number; y: number; moved: boolean } | null = null;
    const dpr = () => Math.min(2, devicePixelRatio || 1);
    cv.addEventListener('mousedown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: false }; });
    addEventListener('mouseup', (e) => {
      if (!drag || !this.paused) { drag = null; return; }
      if (!drag.moved) {
        const r = cv.getBoundingClientRect();
        const wx = this.view.cx + (e.clientX - r.left - r.width / 2) / (this.view.ppm), wz = this.view.cz + (e.clientY - r.top - r.height / 2) / (this.view.ppm);
        if (this.waypoint && Math.hypot(this.waypoint.x - wx, this.waypoint.z - wz) < 12 / this.view.ppm) { this.waypoint = null; this.route = null; }
        else { this.waypoint = { x: wx, z: wz }; this.routeT = 0; this.route = this.map.router.route(this.me.x, this.me.z, wx, wz); }
        this.drawPause();
      }
      drag = null;
    });
    addEventListener('mousemove', (e) => {
      if (!drag || !this.paused) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      this.view.cx -= dx / this.view.ppm; this.view.cz -= dy / this.view.ppm;
      drag.x = e.clientX; drag.y = e.clientY;
      this.drawPause();
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
      const wx = this.view.cx + mx / this.view.ppm, wz = this.view.cz + my / this.view.ppm;
      this.view.ppm = Math.min(6, Math.max(0.12, this.view.ppm * Math.pow(0.85, Math.sign(e.deltaY))));
      this.view.cx = wx - mx / this.view.ppm; this.view.cz = wz - my / this.view.ppm;
      this.drawPause();
    }, { passive: false });
    addEventListener('resize', () => { if (this.paused) this.drawPause(); });
    void dpr;
  }

  private drawPause() {
    const cv = this.pauseCanvas, dpr = Math.min(2, devicePixelRatio || 1);
    const W = (cv.width = Math.round(cv.clientWidth * dpr)), H = (cv.height = Math.round(cv.clientHeight * dpr));
    const g = cv.getContext('2d')!;
    const toScreen = this.map.draw(g, W, H, this.view.cx, this.view.cz, this.view.ppm * dpr, 0, { labels: true, blips: true, route: this.route, waypoint: this.waypoint, dpr });
    const [px, py] = toScreen(this.me.x, this.me.z);
    drawPlayer(g, px, py, -this.me.heading + Math.PI, 11 * dpr);
  }
}

export function setLoading(fraction: number, label: string) {
  ((window as unknown as { __bootLog?: string[] }).__bootLog ??= []).push(`${(performance.now() / 1000).toFixed(2)} ${label}`);
  loadingProgress(fraction, label);
}

/** Town ready: show "Pronto · carrega em Enter" and resolve when the player goes in. */
export function hideLoading(): Promise<void> { return loadingReady(); }

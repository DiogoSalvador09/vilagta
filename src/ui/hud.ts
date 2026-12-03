// HUD: minimap, azulejo street plaque, speed, radio name + wheel, pause map, loading wall.
import { STATIONS, stationLogo, type Station } from '../audio/radio';
import { GtaMap, drawPlayer } from './gtamap';
import { WEAPONS, type WeaponId } from '../sim/weapons';
import { loadUiFonts } from './moneyHud';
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
  private wInfo = { ammo: 0, reloading: false, suppressed: true };
  private wGunImg: HTMLImageElement | null = null;
  private wCurrent: WeaponId = 'pistol';
  private wBuilt = false;
  private ammoT = 0;
  private buildWeapons() {
    // Eight frosted cards on a thin ring, clockwise from the top (slot 0); offsets in vh from the middle (the
    // diagonals sit a little flatter than 45 degrees, as on the reference).
    loadUiFonts();
    const ring = $('ww-ring');
    const OFF: [number, number][] = [[0, -24.9], [21.1, -14.8], [26.6, 0], [21.1, 14.8], [0, 24.9], [-21.1, 14.8], [-26.6, 0], [-21.1, -14.8]];
    OFF.forEach(([x, y], s) => {
      const c = document.createElement('div');
      c.className = 'card'; c.dataset.slot = String(s);
      c.style.left = `${x}vh`; c.style.top = `${y}vh`;
      const w = WEAPONS.find((q) => q.slot === s);
      if (!w) c.innerHTML = '<i class="plus"></i>';
      else {
        const img = document.createElement('img');
        img.alt = '';
        if (w.id === 'pistol') {
          c.classList.add('has-strip');
          c.innerHTML = '<i class="glow teal"></i><div class="strip"><span class="clip"></span><span class="res">∞</span></div>';
          img.src = import.meta.env.BASE_URL + (w.wheelIconSup ?? w.wheelIcon ?? w.icon);
          this.wGunImg = img;
        } else {
          c.innerHTML = '<i class="glow pink"></i>';
          img.src = import.meta.env.BASE_URL + w.icon; img.className = 'glyph';
        }
        c.appendChild(img);
        c.insertAdjacentHTML('beforeend', '<i class="tick"></i>');
      }
      ring.appendChild(c);
    });
    $<HTMLImageElement>('xhair').src = import.meta.env.BASE_URL + 'assets/ui/crosshair_dot.png';
    this.wBuilt = true;
  }
  openWeapons(current: WeaponId, ammo: number, reloading: boolean, suppressed = true) {
    if (!this.wBuilt) this.buildWeapons();
    this.weaponWheelOpen = true; this.wCurrent = current; this.wInfo = { ammo, reloading, suppressed };
    this.wSlot = WEAPONS.find((x) => x.id === current)?.slot ?? 0;
    // the pistol's picture with or without its suppressor; its rounds on the strip
    const w = WEAPONS.find((x) => x.id === 'pistol');
    if (w?.wheelIcon && this.wGunImg) this.wGunImg.src = import.meta.env.BASE_URL + (suppressed && w.wheelIconSup ? w.wheelIconSup : w.wheelIcon);
    const clip = $('ww-ring').querySelector('.clip');
    if (clip) clip.textContent = reloading ? '—' : String(ammo);
    $('wwheel').classList.add('on'); this.markWeapons();
  }
  /** dx,dy: the wheel's virtual stick (mouse movement since it opened, held to a short radius by the caller): the
   *  card it points at is picked, empty ones too (letting go on one keeps what's in hand). */
  steerWeapons(dx: number, dy: number) {
    if (Math.hypot(dx, dy) < 22) return;
    const a = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
    const slot = Math.round(a / (Math.PI / 4)) % 8;
    if (slot !== this.wSlot) { this.wSlot = slot; this.markWeapons(); }
  }
  private wSlot = 0;
  private markWeapons() {
    const eq = WEAPONS.find((x) => x.id === this.wCurrent)?.slot, w = WEAPONS.find((x) => x.slot === this.wSlot);
    $('ww-ring').querySelectorAll<HTMLElement>('.card').forEach((e) => {
      e.classList.toggle('sel', e.dataset.slot === String(this.wSlot));
      e.classList.toggle('eq', e.dataset.slot === String(eq));
    });
    // the name and the kind of weapon (pt-PT), as on the reference: big, then small under it
    const [name, kind] = !w ? ['Vazio', 'Sem arma neste espaço']
      : w.id === 'pistol' ? ['Pistola', this.wInfo.reloading ? 'A recarregar' : this.wInfo.suppressed ? 'Arma de porte · silenciador' : 'Arma de porte']
      : ['Desarmado', 'Corpo a corpo'];
    $('ww-centre').innerHTML = `<b>${name}</b><small>${kind}</small>`;
  }
  /** Closes the wheel: the weapon on the picked card, or null on an empty one. */
  closeWeapons(): WeaponId | null {
    this.weaponWheelOpen = false; $('wwheel').classList.remove('on');
    return WEAPONS.find((x) => x.slot === this.wSlot)?.id ?? null;
  }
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

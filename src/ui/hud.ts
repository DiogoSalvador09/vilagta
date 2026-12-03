// HUD: minimap, azulejo street plaque, speed, radio name + wheel, pause map, loading wall.
import { STATIONS, stationLogo, type Station } from '../audio/radio';
import { GtaMap, drawPlayer, C_MINI } from './gtamap';
import { WEAPONS, type WeaponId } from '../sim/weapons';
import { loadUiFonts } from './moneyHud';
import { loadingProgress, loadingReady } from './loading';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// ---- GPS helpers (route = flat [x, z, ...] in metres) ----
/** The route from the point on it nearest (x, z) onwards. */
function trimRoute(r: number[], x: number, z: number): number[] {
  let best = 0, bd = Infinity, bx = r[0], bz = r[1];
  for (let i = 0; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], dx = r[i + 2] - ax, dz = r[i + 3] - az, L = dx * dx + dz * dz;
    const t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    const px = ax + dx * t, pz = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < bd) { bd = d; best = i; bx = px; bz = pz; }
  }
  return [bx, bz, ...r.slice(best + 2)];
}
function routeLength(r: number[]) { let s = 0; for (let i = 0; i + 3 < r.length; i += 2) s += Math.hypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]); return s; }
const fmtDist = (m: number) => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',')} km`;
type NavIcon = 'turn' | 'keep' | 'straight' | 'arrive';
/** 24x24 stroked arrows (drawn for the right; mirrored for the left). */
const NAV_ICON: Record<NavIcon, string> = {
  turn: 'M7 21V12.5Q7 7.5 12 7.5H18M14.5 4L18 7.5L14.5 11',
  keep: 'M9 21V14.5L16.5 7M11.5 6.5H17V12',
  straight: 'M12 21V4.5M7.5 9L12 4.5L16.5 9',
  arrive: 'M12 21.5S5.5 14.8 5.5 10A6.5 6.5 0 0 1 18.5 10C18.5 14.8 12 21.5 12 21.5ZM12 12.3A2.3 2.3 0 1 0 12 7.7A2.3 2.3 0 1 0 12 12.3Z',
};
/** The next manoeuvre along the route: the first bend sharper than ~25 degrees (judged over 10 m either side,
 *  the sharpest vertex of that corner), else "straight on" to the end. */
function nextTurn(r: number[]): { text: string; dist: number; icon: NavIcon; left: boolean } | null {
  const n = r.length / 2;
  if (n < 2) return null;
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(r[i * 2] - r[i * 2 - 2], r[i * 2 + 1] - r[i * 2 - 1]));
  const total = cum[n - 1];
  if (total < 40) return { text: 'Chegaste ao destino', dist: total, icon: 'arrive', left: false };
  const at = (s: number): [number, number] => {
    s = Math.max(0, Math.min(total, s));
    let i = 1; while (i < n - 1 && cum[i] < s) i++;
    const t = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return [r[i * 2 - 2] + (r[i * 2] - r[i * 2 - 2]) * t, r[i * 2 - 1] + (r[i * 2 + 1] - r[i * 2 - 1]) * t];
  };
  const bend = (i: number) => {
    const [ax, az] = at(cum[i] - 10), [bx, bz] = at(cum[i] + 10), vx = r[i * 2], vz = r[i * 2 + 1];
    const a1 = Math.atan2(vz - az, vx - ax), a2 = Math.atan2(bz - vz, bx - vx);
    let d = a2 - a1; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    return d;   // > 0: a right turn (x east, z south)
  };
  for (let i = 1; i < n - 1; i++) {
    if (cum[i] < 4) continue;
    let d = bend(i);
    if (Math.abs(d) < 0.44) continue;
    let k = i;   // the sharpest vertex within the next 12 m: the corner itself
    for (let j = i + 1; j < n - 1 && cum[j] - cum[i] < 12; j++) { const e = bend(j); if (Math.abs(e) > Math.abs(d)) { d = e; k = j; } }
    const left = d < 0, sharp = Math.abs(d) > 0.75;
    return { text: sharp ? (left ? 'Vira à esquerda' : 'Vira à direita') : (left ? 'Mantém-te à esquerda' : 'Mantém-te à direita'), dist: cum[k], icon: sharp ? 'turn' : 'keep', left };
  }
  return { text: 'Segue em frente', dist: total, icon: 'straight', left: false };
}
/** Waypoint pin (cyan drop with a dark dot), its tip at (x, y + s). */
function drawPin(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save(); g.translate(x, y - s * 0.6);
  g.beginPath(); g.moveTo(0, s * 1.25); g.bezierCurveTo(-s * 0.35, s * 0.7, -s, s * 0.25, -s, -s * 0.15); g.arc(0, -s * 0.15, s, Math.PI, 0); g.bezierCurveTo(s, s * 0.25, s * 0.35, s * 0.7, 0, s * 1.25); g.closePath();
  g.fillStyle = C_MINI.route; g.fill(); g.lineWidth = s * 0.16; g.strokeStyle = 'rgba(10,30,34,0.9)'; g.stroke();
  g.beginPath(); g.arc(0, -s * 0.15, s * 0.36, 0, Math.PI * 2); g.fillStyle = 'rgba(10,30,34,0.9)'; g.fill();
  g.restore();
}
/** The north disc: dark, white N. */
function drawNorth(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = 'rgba(16,18,22,0.92)'; g.fill();
  g.fillStyle = '#fff'; g.font = `600 ${Math.round(r * 1.3)}px Bahnschrift, 'Segoe UI', Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', x, y + r * 0.08); g.restore();
}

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
  private navT = 0;
  private navEl = $('nav');
  /** Wanted level (stars): the minimap turns red while the police are after you. */
  wanted = 0;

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
    // GPS line from where you are (the route is re-planned once a second; in between it's cut at your spot)
    const trimmed = this.route ? trimRoute(this.route, x, z) : null;
    // Minimap: rounded, light and faded, rotates with you, player low in the frame, zooms out with speed; the
    // route a thick cyan line fading in ahead of you; north and the waypoint held to the edge; red while wanted.
    if ((this.miniT -= dt) <= 0) {
      this.miniT = 1 / 30;
      const g = this.miniG, W = this.mini.width, H = this.mini.height, dpr = W / 280, AY = 0.68;
      const ppm = (1.25 - Math.min(0.75, kmh / 160)) * dpr, rot = Math.PI + heading;
      // wanted: the ground washes red (multiply keeps the streets readable), pulsing a little; route and blips stay
      const k = 0.85 + 0.15 * Math.sin(performance.now() / 260);
      const tint = this.wanted > 0 ? `rgb(${Math.round(225 * k)}, ${Math.round(72 * k)}, ${Math.round(62 * k)})` : undefined;
      const toScreen = this.map.draw(g, W, H, x, z, ppm, rot, { blips: true, route: trimmed, dpr: dpr * 0.85, anchorY: AY, pal: C_MINI, routePx: 7, routeFade: [9, 40], tint });
      const ax = W / 2, ay = H * AY, m = 15 * dpr;
      // a point held inside the frame (inset from the rounded corners) along the line from the player
      const edge = (px: number, py: number): [number, number] => {
        const dx = px - ax, dy = py - ay;
        let t = 1;
        if (dx > 0) t = Math.min(t, (W - m - ax) / dx); else if (dx < 0) t = Math.min(t, (m - ax) / dx);
        if (dy > 0) t = Math.min(t, (H - m - ay) / dy); else if (dy < 0) t = Math.min(t, (m - ay) / dy);
        return [ax + dx * t, ay + dy * t];
      };
      if (this.waypoint) { const [px, py] = toScreen(this.waypoint.x, this.waypoint.z); const [ex, ey] = edge(px, py); drawPin(g, ex, ey, 9 * dpr); }
      { const [nx, ny] = toScreen(x, z - 1e5); const [ex, ey] = edge(nx, ny); drawNorth(g, ex, ey, 9 * dpr); }
      // the player: a white arrow in a dark disc
      g.beginPath(); g.arc(ax, ay, 9.5 * dpr, 0, Math.PI * 2); g.fillStyle = 'rgba(18,20,24,0.92)'; g.fill();
      g.lineWidth = 1.2 * dpr; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
      drawPlayer(g, ax, ay + 0.6 * dpr, 0, 5.2 * dpr, true);
      if (trimmed) {
        g.save(); g.font = `600 ${14 * dpr}px VilaUi, Bahnschrift, sans-serif`; g.textBaseline = 'top';
        g.fillStyle = this.wanted > 0 ? '#fff' : '#1b1d22'; g.shadowColor = this.wanted > 0 ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; g.shadowBlur = 4 * dpr;
        g.fillText(fmtDist(routeLength(trimmed)), 13 * dpr, 11 * dpr);
        g.restore();
      }
    }
    // the turn card above the map: what to do next and how far, ~5 Hz
    if ((this.navT -= dt) <= 0) {
      this.navT = 0.2;
      const nav = trimmed ? nextTurn(trimmed) : null;
      this.navEl.classList.toggle('on', !!nav); document.body.classList.toggle('nav-on', !!nav);
      if (nav) {
        $('nav-what').textContent = nav.text; $('nav-dist').textContent = fmtDist(nav.dist);
        $('nav-path').setAttribute('d', NAV_ICON[nav.icon]);
        $('nav-ic').style.transform = nav.left ? 'scaleX(-1)' : '';
      }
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

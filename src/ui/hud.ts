// HUD: minimap, azulejo street plaque, speed, radio name + wheel, pause map, loading wall.
import { STATIONS, stationLogo, type Station } from '../audio/radio';
import { GtaMap, drawPlayer, drawWaypoint, miniPalette, C_MINI, PAUSE_LOOK } from './gtamap';
import { WEAPONS, ITEMS, type WeaponId, type ItemId } from '../sim/weapons';
import { loadUiFonts } from './moneyHud';
import { loadingProgress, loadingReady } from './loading';
import { nightUniforms } from '../world/lighting';
import { SettingsMenu } from './settingsMenu';

/** The items page's cigar card: a cigar side-on, tilted up, band near the head, ash and a glowing tip. */
const CIGAR_SVG = `<svg class="cig" viewBox="0 0 120 40" aria-hidden="true">
  <g transform="rotate(-14 60 20)">
    <rect x="10" y="13" width="88" height="14" rx="7" fill="#6b4022"/>
    <rect x="10" y="13" width="88" height="5" rx="2.5" fill="#8a5631" opacity=".7"/>
    <rect x="24" y="12.5" width="9" height="15" fill="#c9a24c"/>
    <rect x="25.5" y="12.5" width="2" height="15" fill="#e7cf86"/>
    <rect x="94" y="13.5" width="12" height="13" rx="3" fill="#b9b6ae"/>
    <rect x="104" y="14.5" width="4" height="11" rx="2" fill="#ff6a2a"/>
  </g></svg>`;

/** The items page's binoculars card. */
const BINOC_SVG = `<svg class="cig" viewBox="0 0 120 60" aria-hidden="true">
  <g fill="#1c1d1f"><rect x="22" y="14" width="30" height="40" rx="9"/><rect x="68" y="14" width="30" height="40" rx="9"/>
  <rect x="30" y="6" width="16" height="12" rx="4"/><rect x="74" y="6" width="16" height="12" rx="4"/></g>
  <rect x="50" y="22" width="20" height="10" rx="3" fill="#4a4d52"/>
  <ellipse cx="37" cy="50" rx="11" ry="3" fill="#3a6c96"/><ellipse cx="83" cy="50" rx="11" ry="3" fill="#3a6c96"/></svg>`;
/** What the game tells the wheel about a food stack: how many, the top one's name and picture. */
export interface ItemCard { count: number; name: string; thumb: string | null; drink: boolean }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** The pause map lies back like GTA VI's: tilted this far, seen through a CSS perspective of this many screen heights
 *  (1500 px on the 900 px tall screen it was picked on, so every window sees the same picture), the view centre this
 *  far down the screen. */
const TILT = (38 * Math.PI) / 180, PERSP_H = 1500 / 900, TILT_Y = 0.56;
const TSIN = Math.sin(TILT), TCOS = Math.cos(TILT);
const persp = () => PERSP_H * innerHeight;
/** The closest the pause map zooms in (CSS px per metre); the farthest out is the whole map (hud.clampView). */
const PPM_MAX = 6;
/** How far (CSS px) the pause map's centre may stray off the map (GtaMap.nearestDrawn). */
const NEAR_PX = 60;
/** Screen point (CSS px from the top left) -> offset (CSS px) on the tilted plane from the view centre: u east, v south. */
function planeAt(X: number, Y: number): { u: number; v: number } | null {
  const P = persp(), Yo = Y - innerHeight * TILT_Y, den = P * TCOS + Yo * TSIN;
  if (den < 1) return null;   // at or past the horizon (never on screen at this tilt)
  const v = (Yo * P) / den;
  return { u: (X - innerWidth / 2) / (P / (P - v * TSIN)), v };
}
/** Offset on the tilted plane -> screen point (CSS px). */
function screenAt(u: number, v: number): [number, number] {
  const P = persp(), s = P / (P - v * TSIN);
  return [innerWidth / 2 + u * s, innerHeight * TILT_Y + v * TCOS * s];
}

// ---- GPS helpers (route = flat [x, z, ...] in metres) ----
/** The route from the point on it nearest (x, z) onwards; where the line passes you twice (it doubled back),
 *  the later pass. */
function trimRoute(r: number[], x: number, z: number): number[] {
  const near: { i: number; d: number; px: number; pz: number }[] = [];
  let bd = Infinity;
  for (let i = 0; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], dx = r[i + 2] - ax, dz = r[i + 3] - az, L = dx * dx + dz * dz;
    const t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    const px = ax + dx * t, pz = az + dz * t, d = Math.sqrt((px - x) ** 2 + (pz - z) ** 2);
    near.push({ i, d, px, pz }); bd = Math.min(bd, d);
  }
  let pick = near[0];
  for (const c of near) if (c.d <= bd + 2.5) pick = c;   // the last segment as close as the closest
  return pick ? [pick.px, pick.pz, ...r.slice(pick.i + 2)] : r;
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
/** The next manoeuvre along the route, called the way a car GPS does: only at junctions (3+ roads meet) where
 *  the route really leaves its road; bends in a road, and going straight over a crossing, say nothing. The
 *  angle is judged over 15 m either side of the junction: under ~26 deg nothing, to ~55 deg "keep", sharper
 *  "turn". A route that starts behind you: turn around. Nothing ahead: straight on to the destination. */
function nextTurn(r: number[], junction: (x: number, z: number) => boolean, facing: number | null): { text: string; dist: number; icon: NavIcon; left: boolean } | null {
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
  const wrap = (d: number) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  const bend = (i: number) => {
    const [ax, az] = at(cum[i] - 15), [bx, bz] = at(cum[i] + 15), vx = r[i * 2], vz = r[i * 2 + 1];
    return wrap(Math.atan2(bz - vz, bx - vx) - Math.atan2(vz - az, vx - ax));   // > 0: a right turn (x east, z south)
  };
  // the route heads off behind you (in a vehicle): turn around first
  if (facing !== null) {
    const [bx, bz] = at(Math.min(15, total));
    const routeDir = Math.atan2(bx - r[0], bz - r[1]);   // heading convention: forward = (sin h, cos h)
    if (Math.abs(wrap(routeDir - facing)) > 2.2 && Math.hypot(bx - r[0], bz - r[1]) > 5) return { text: 'Inverte a marcha', dist: 0, icon: 'turn', left: true };
  }
  for (let i = 1; i < n - 1; i++) {
    if (cum[i] < 3 || !junction(r[i * 2], r[i * 2 + 1])) continue;
    const d = bend(i), a = Math.abs(d);
    if (a < 0.45) continue;
    const left = d < 0;
    if (a > 2.6) return { text: 'Inverte a marcha', dist: cum[i], icon: 'turn', left: true };
    const sharp = a > 0.95;
    return { text: sharp ? (left ? 'Vira à esquerda' : 'Vira à direita') : (left ? 'Mantém-te à esquerda' : 'Mantém-te à direita'), dist: cum[i], icon: sharp ? 'turn' : 'keep', left };
  }
  return { text: 'Segue em frente', dist: total, icon: 'straight', left: false };
}

export class Hud {
  private mini = $<HTMLCanvasElement>('minimap');
  private miniG = this.mini.getContext('2d', { willReadFrequently: false })!;   // on screen: GPU drawing (core/cpuCanvas.ts)
  private miniNight = -1;
  private miniPal = C_MINI;
  private plaque = $('plaque');
  private plaqueText = $('plaque-text');
  private speed = $('speed-n');
  private speedBox = $('speed');
  private gearEl = $('speed-g');
  private tach = $('tach');
  private tachF = $('tach-f');
  private vehOn = false;
  private gearTxt = '';
  private radioName = $('radio-name');
  private radioSub = $('radio-sub');
  private toast = $('toast');
  private wheel = $('wheel');
  private pause = $('pause');
  private pauseCanvas = $<HTMLCanvasElement>('pause-map');
  /** Names, blips and you, upright over the tilted map. */
  private pauseTop = $<HTMLCanvasElement>('pause-map-top');
  /** A pause-map redraw is queued for the next frame (drags and wheels come faster than frames). */
  private pauseQueued = false;
  private street = '';
  private plaqueTimer = 0;
  private radioTimer = 0;
  private toastTimer = 0;
  wheelOpen = false;
  wheelPick = -1;
  paused = false;
  /** Which page of the pause screen is up. */
  pauseTab: 'map' | 'set' = 'map';
  readonly settings: SettingsMenu;
  private cursor: { x: number; y: number } | null = null;
  private msgT = 0;

  /** Waypoint (metres) and the GPS route to it (flat x,z list), shared by the minimap and the pause map. */
  waypoint: { x: number; z: number } | null = null;
  route: number[] | null = null;
  private routeT = 0;
  private me = { x: 0, z: 0, heading: 0 };
  private view = { cx: 0, cz: 0, ppm: 0.35 };
  private navT = 0;
  private navEl = $('nav');
  /** Wanted level (stars): the minimap turns red while the police are after you. */
  wanted = 0;

  constructor(private map: GtaMap) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.mini.width = Math.round(280 * dpr); this.mini.height = Math.round(180 * dpr);
    this.settings = new SettingsMenu(this.pause, () => this.showPauseTab('map'));    this.pause.querySelectorAll<HTMLElement>('#pause-tabs span').forEach((b) => { b.onclick = () => this.showPauseTab(b.dataset.t as 'map' | 'set'); });
    this.bindPauseMap();
    this.buildWheel();
    this.map.onData = () => { if (this.paused) this.redrawPause(); };
  }

  /** heading: where the body / vehicle faces; o.view: where the camera looks (the minimap turns with it, at
   *  once); o.vehicle: driving (the turn card only shows then). */
  update(dt: number, x: number, z: number, heading: number, kmh: number, street: string | null, o: { view?: number; vehicle?: boolean; gear?: string; rpm?: number; red?: number } = {}) {
    this.me = { x, z, heading };
    const view = o.view ?? heading;
    // The minimap's colours follow the light: pale grey by day, deep navy-violet at night (a pale day map glowed
    // like a lamp in the dark corner); the pink route and the blips stay readable on both. Stepped in 5%.
    const nq = Math.round(nightUniforms.uNight.value * 20) / 20;
    if (nq !== this.miniNight) { this.miniNight = nq; this.miniPal = miniPalette(nq); }
    // GPS: re-route every second while a waypoint is set; arriving clears it.
    if (this.waypoint) {
      if (Math.hypot(this.waypoint.x - x, this.waypoint.z - z) < 15) { this.waypoint = null; this.route = null; this.say('Chegaste ao destino'); }
      else if ((this.routeT -= dt) <= 0) { this.routeT = 1; this.route = this.map.router.route(x, z, this.waypoint.x, this.waypoint.z, o.vehicle ? heading : undefined); }
    }
    // GPS line from where you are (the route is re-planned once a second; in between it's cut at your spot)
    const trimmed = this.route ? trimRoute(this.route, x, z) : null;
    // Minimap: rounded, light and faded, turns with the camera every frame (the arrow shows where you face),
    // player low in the frame, zooms out with speed; the route a thick cyan line fading in ahead of you; the
    // waypoint held to the edge; red while wanted. (Vector draw, <1 ms.)
    {
      const g = this.miniG, W = this.mini.width, H = this.mini.height, dpr = W / 280, AY = 0.68;
      const ppm = (1.25 - Math.min(0.75, kmh / 160)) * dpr, rot = Math.PI + view;
      // wanted: the ground washes red (multiply keeps the streets readable), pulsing a little; route and blips stay
      const k = 0.85 + 0.15 * Math.sin(performance.now() / 260);
      const tint = this.wanted > 0 ? `rgb(${Math.round(225 * k)}, ${Math.round(72 * k)}, ${Math.round(62 * k)})` : undefined;
      const toScreen = this.map.draw(g, W, H, x, z, ppm, rot, { blips: true, route: trimmed, dpr: dpr * 0.85, anchorY: AY, pal: this.miniPal, routePx: 7, routeFade: [9, 40], tint });
      const ax = W / 2, ay = H * AY, m = 15 * dpr;
      // a point held inside the frame (inset from the rounded corners) along the line from the player
      const edge = (px: number, py: number): [number, number] => {
        const dx = px - ax, dy = py - ay;
        let t = 1;
        if (dx > 0) t = Math.min(t, (W - m - ax) / dx); else if (dx < 0) t = Math.min(t, (m - ax) / dx);
        if (dy > 0) t = Math.min(t, (H - m - ay) / dy); else if (dy < 0) t = Math.min(t, (m - ay) / dy);
        return [ax + dx * t, ay + dy * t];
      };
      if (this.waypoint) { const [px, py] = toScreen(this.waypoint.x, this.waypoint.z); const [ex, ey] = edge(px, py); drawWaypoint(g, ex, ey, 7 * dpr); }
      // the player: a white arrow in a dark disc, turned by where you face relative to the camera
      g.beginPath(); g.arc(ax, ay, 9.5 * dpr, 0, Math.PI * 2); g.fillStyle = 'rgba(18,20,24,0.92)'; g.fill();
      g.lineWidth = 1.2 * dpr; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
      drawPlayer(g, ax, ay, view - heading, 5.2 * dpr, true);
      if (trimmed) {
        g.save(); g.font = `600 ${14 * dpr}px VilaUi, Bahnschrift, sans-serif`; g.textBaseline = 'top';
        const light = this.wanted > 0 || this.miniNight > 0.5;
        g.fillStyle = light ? '#fff' : '#1b1d22'; g.shadowColor = light ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; g.shadowBlur = 4 * dpr;
        g.fillText(fmtDist(routeLength(trimmed)), 13 * dpr, 11 * dpr);
        g.restore();
      }
    }
    // the turn card above the map: what to do next and how far, ~5 Hz
    if ((this.navT -= dt) <= 0) {
      this.navT = 0.2;
      const nav = trimmed && o.vehicle ? nextTurn(trimmed, (px, pz) => this.map.router.junction(px, pz), heading) : null;
      this.navEl.classList.toggle('on', !!nav); document.body.classList.toggle('nav-on', !!nav);
      if (nav) {
        $('nav-what').textContent = nav.text; $('nav-dist').textContent = fmtDist(nav.dist);
        $('nav-path').setAttribute('d', NAV_ICON[nav.icon]);
        $('nav-ic').style.transform = nav.left ? 'scaleX(-1)' : '';
      }
    }

    this.speed.textContent = String(Math.round(kmh));
    // gear + revs (Diogo 4 Dec: show the real gearbox): only in a vehicle
    const veh = !!o.vehicle && o.gear !== undefined;
    if (veh !== this.vehOn) { this.vehOn = veh; this.speedBox.classList.toggle('veh', veh); }
    if (veh) {
      if (o.gear !== this.gearTxt) { this.gearTxt = o.gear!; this.gearEl.textContent = o.gear!; }
      const red = o.red || 7000, f = Math.min(1, (o.rpm || 0) / (red * 1.04));
      this.tachF.style.width = (f * 100).toFixed(1) + '%';
      this.tach.classList.toggle('lim', (o.rpm || 0) >= red * 0.985);
    }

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

  /** The street on the plaque now (the H screenshots). */
  currentStreet(): string | null { return this.street || null; }
  say(text: string, seconds = 2.5) {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    this.toastTimer = seconds;
  }

  private hintEl: HTMLDivElement | null = null;
  private hintNow = '';
  /** The sports controls (a ball at the feet, a basketball in the hands): a small list on the right, html rows
   *  with <kbd>; null hides them. */
  sportHint(html: string | null) {
    if ((html ?? '') === this.hintNow) return;
    this.hintNow = html ?? '';
    if (!this.hintEl) {
      const el = document.createElement('div');
      el.className = 'hud';
      el.style.cssText = 'right:22px;top:50%;transform:translateY(-50%);font-size:12px;line-height:1.85;white-space:nowrap;text-align:right;background:rgba(10,12,16,.32);padding:8px 12px;border-radius:8px;opacity:0;transition:opacity .25s ease;pointer-events:none;';
      document.body.appendChild(el);
      this.hintEl = el;
    }
    if (html) this.hintEl.innerHTML = html;
    this.hintEl.style.opacity = html ? '.9' : '0';
  }

  private meterEl: { box: HTMLDivElement; fill: HTMLDivElement; zone: HTMLDivElement; label: HTMLDivElement } | null = null;
  /** The sports meter (a shot's power, a jump shot's timing) over the player: v 0..1, null hides it; `zone` a
   *  green band (the good release), `label` a word under it. */
  meter(v: number | null, o: { zone?: [number, number] | null; label?: string; color?: string } = {}) {
    if (v === null) { if (this.meterEl) this.meterEl.box.style.opacity = '0'; return; }
    if (!this.meterEl) {
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:50%;top:58%;width:210px;height:9px;margin-left:-105px;border-radius:5px;background:rgba(12,14,18,.55);box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.35);overflow:visible;z-index:6;pointer-events:none;transition:opacity .15s ease;';
      const zone = document.createElement('div');
      zone.style.cssText = 'position:absolute;top:0;bottom:0;background:rgba(90,220,120,.55);border-radius:3px;';
      const fill = document.createElement('div');
      fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;border-radius:5px;';
      const label = document.createElement('div');
      label.style.cssText = 'position:absolute;left:0;right:0;top:14px;text-align:center;font:600 13px VilaUi,Bahnschrift,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);letter-spacing:.04em;';
      box.append(zone, fill, label);
      document.body.appendChild(box);
      this.meterEl = { box, fill, zone, label };
    }
    const m = this.meterEl, t = Math.max(0, Math.min(1, v));
    m.box.style.opacity = '1';
    m.fill.style.width = `${(t * 100).toFixed(1)}%`;
    m.fill.style.background = o.color ?? `hsl(${(48 - 48 * t * t).toFixed(0)}, 95%, ${(58 - 6 * t).toFixed(0)}%)`;
    if (o.zone) { m.zone.style.display = 'block'; m.zone.style.left = `${o.zone[0] * 100}%`; m.zone.style.width = `${(o.zone[1] - o.zone[0]) * 100}%`; }
    else m.zone.style.display = 'none';
    m.label.textContent = o.label ?? '';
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
  /** The wheel's two pages: 0 weapons, 1 items (the mouse wheel turns the page while Tab is held). */
  private wTab = 0;
  private wSmoking = true;
  /** Set by the game: a food stack's card (items page). */
  itemCard?: (id: string) => ItemCard | null;
  private buildWeapons() {
    loadUiFonts();
    this.buildRing();
    $<HTMLImageElement>('xhair').src = import.meta.env.BASE_URL + 'assets/ui/crosshair_dot.png';
    this.wBuilt = true;
  }
  /** Eight frosted cards on a thin ring, clockwise from the top (slot 0), for the page shown; offsets in vh from
   *  the middle (the diagonals sit a little flatter than 45 degrees, as on the reference). */
  private buildRing() {
    const ring = $('ww-ring');
    ring.querySelectorAll('.card').forEach((e) => e.remove());
    this.wGunImg = null;
    const OFF: [number, number][] = [[0, -24.9], [21.1, -14.8], [26.6, 0], [21.1, 14.8], [0, 24.9], [-21.1, 14.8], [-26.6, 0], [-21.1, -14.8]];
    OFF.forEach(([x, y], s) => {
      const c = document.createElement('div');
      c.className = 'card'; c.dataset.slot = String(s);
      c.style.left = `${x}vh`; c.style.top = `${y}vh`;
      if (this.wTab === 1) {
        const it = ITEMS.find((q) => q.slot === s);
        const card = it && it.id !== 'cigar' && it.id !== 'binoculars' ? this.itemCard?.(it.id) ?? null : null;
        if (!it || (card && card.count === 0)) c.innerHTML = '<i class="plus"></i>';
        else if (card) {
          c.classList.add('has-strip');
          c.innerHTML = `<i class="glow amber"></i><div class="strip"><span class="res">×${card.count}</span></div>${card.thumb ? `<img class="food" alt="" src="${card.thumb}">` : ''}`;
        } else {
          c.classList.add('has-strip');
          c.innerHTML = `<i class="glow amber"></i><div class="strip"><span class="res">${it.id === 'cigar' ? '∞' : ''}</span></div>${it.id === 'cigar' ? CIGAR_SVG : BINOC_SVG}`;
        }
        ring.appendChild(c);
        return;
      }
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
  }
  /** Turn the wheel's page (weapons / items): the picked card goes back to that page's own. */
  weaponTab(dir: number) {
    if (!this.weaponWheelOpen || !dir) return;
    this.wTab = 1 - this.wTab;   // two pages: either way turns it
    this.showTab();
  }
  private showTab() {
    $('ww-tabs').querySelectorAll('.row span').forEach((e, i) => e.classList.toggle('on', i === this.wTab));
    this.buildRing();
    this.wSlot = this.wTab === 1 ? 0 : WEAPONS.find((x) => x.id === this.wCurrent)?.slot ?? 0;
    this.fillPistolCard();
    $('ww-hint').innerHTML = this.wTab === 1 ? 'Larga <kbd>Tab</kbd> para usar.' : 'Larga <kbd>Tab</kbd> para equipar.';
    this.markWeapons();
  }
  openWeapons(current: WeaponId, ammo: number, reloading: boolean, suppressed = true, smoking = true) {
    if (!this.wBuilt) this.buildWeapons();
    this.weaponWheelOpen = true; this.wCurrent = current; this.wInfo = { ammo, reloading, suppressed }; this.wSmoking = smoking;
    if (this.wTab !== 0) { this.wTab = 0; $('ww-tabs').querySelectorAll('.row span').forEach((e, i) => e.classList.toggle('on', i === 0)); this.buildRing(); $('ww-hint').innerHTML = 'Larga <kbd>Tab</kbd> para equipar.'; }
    this.wSlot = WEAPONS.find((x) => x.id === current)?.slot ?? 0;
    this.fillPistolCard();
    $('wwheel').classList.add('on'); this.markWeapons();
  }
  /** The pistol's picture with or without its suppressor; its rounds on the strip. */
  private fillPistolCard() {
    const { ammo, reloading, suppressed } = this.wInfo;
    const w = WEAPONS.find((x) => x.id === 'pistol');
    if (w?.wheelIcon && this.wGunImg) this.wGunImg.src = import.meta.env.BASE_URL + (suppressed && w.wheelIconSup ? w.wheelIconSup : w.wheelIcon);
    const clip = $('ww-ring').querySelector('.clip');
    if (clip) clip.textContent = reloading ? '—' : String(ammo);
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
    const eq = this.wTab === 0 ? WEAPONS.find((x) => x.id === this.wCurrent)?.slot : -1, w = WEAPONS.find((x) => x.slot === this.wSlot);
    $('ww-ring').querySelectorAll<HTMLElement>('.card').forEach((e) => {
      e.classList.toggle('sel', e.dataset.slot === String(this.wSlot));
      e.classList.toggle('eq', e.dataset.slot === String(eq));
    });
    if (this.wTab === 1) {
      const it = ITEMS.find((x) => x.slot === this.wSlot);
      const card = it && it.id !== 'cigar' && it.id !== 'binoculars' ? this.itemCard?.(it.id) ?? null : null;
      const [name, kind] = !it ? ['Vazio', 'Sem item neste espaço']
        : it.id === 'cigar' ? ['Charuto', this.wSmoking ? 'Deitar fora' : 'Acender um']
        : it.id === 'binoculars' ? ['Binóculos', 'Botão direito: ver · roda: zoom']
        : !card || card.count === 0 ? [it.name, 'Vazio · compra no Burger Ranch']
        : [card.name, `${card.drink ? 'Beber' : 'Comer'} · ${card.count} de 6`];
      $('ww-centre').innerHTML = `<b>${name}</b><small>${kind}</small>`;
      return;
    }
    // the name and the kind of weapon (pt-PT), as on the reference: big, then small under it
    const [name, kind] = !w ? ['Vazio', 'Sem arma neste espaço']
      : w.id === 'pistol' ? ['Pistola', this.wInfo.reloading ? 'A recarregar' : this.wInfo.suppressed ? 'Arma de porte · silenciador' : 'Arma de porte']
      : ['Desarmado', 'Corpo a corpo'];
    $('ww-centre').innerHTML = `<b>${name}</b><small>${kind}</small>`;
  }
  /** Closes the wheel: the weapon (or item) on the picked card, or null on an empty one. */
  closeWeapons(): WeaponId | ItemId | null {
    this.weaponWheelOpen = false; $('wwheel').classList.remove('on');
    if (this.wTab === 1) return ITEMS.find((x) => x.slot === this.wSlot)?.id ?? null;
    return WEAPONS.find((x) => x.slot === this.wSlot)?.id ?? null;
  }
  /** Which page the wheel is on (0 weapons, 1 items). */
  get weaponPage() { return this.wTab; }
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
    this.showPauseTab('map');
    this.view = { cx: x, cz: z, ppm: 0.9 };
    this.clampView();
    this.drawPause();
  }

  showPauseTab(t: 'map' | 'set') {
    this.pauseTab = t;
    this.pause.classList.toggle('set', t === 'set');
    this.pause.querySelectorAll<HTMLElement>('#pause-tabs span').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'set') this.settings.shown();
  }
  /** The map spot under the mouse (metres), for "travel here". */
  cursorWorld(): { x: number; z: number; mpp: number } | null {
    return this.cursor ? this.worldAt(this.cursor.x, this.cursor.y) : null;
  }
  /** The world spot (metres) under a screen point (CSS px) of the tilted map, and the metres one screen px spans there. */
  private worldAt(X: number, Y: number): { x: number; z: number; mpp: number } | null {
    const p = planeAt(X, Y);
    if (!p) return null;
    const P = persp(), s = P / (P - p.v * TSIN);
    return { x: this.view.cx + p.u / this.view.ppm, z: this.view.cz + p.v / this.view.ppm, mpp: 1 / (this.view.ppm * s) };
  }
  /** Screen point (CSS px) of a world spot on the tilted map. */
  private screenOf(x: number, z: number) { return screenAt((x - this.view.cx) * this.view.ppm, (z - this.view.cz) * this.view.ppm); }
  centrePause() { this.view.cx = this.me.x; this.view.cz = this.me.z; this.clampView(); this.redrawPause(); }
  /** What the screen shows of the tilted plane (CSS px from the view centre): its far (top) and near (bottom) edges,
   *  and its half-width along the top, the widest (the far end is foreshortened). */
  private planeSpan() {
    const vw = innerWidth, vh = innerHeight, P = persp(), y0 = planeAt(vw / 2, 0)!.v, y1 = planeAt(vw / 2, vh)!.v;
    return { y0, y1, hw: vw / 2 / (P / (P - y0 * TSIN)) };
  }
  /** Keep the pause map on the map (the friend, 5 Dec: "cant zoom out where theres no map bro, gotta lock that zoom"):
   *  the screen never shows past the land the map has (map.extent: no void, no empty sea), zoomed all the way out the
   *  whole region spans it, and its centre stays near something drawn (the extent's corners are empty). */
  private clampView() {
    const v = this.view, e = this.map.extent, { y0, y1, hw } = this.planeSpan();
    const most = Math.max((2 * hw) / (e.maxx - e.minx), (y1 - y0) / (e.maxz - e.minz));
    v.ppm = Math.min(PPM_MAX, Math.max(most, v.ppm));
    const near = this.map.nearestDrawn(v.cx, v.cz);
    if (near) {
      const dx = v.cx - near[0], dz = v.cz - near[1], d = Math.hypot(dx, dz), D = NEAR_PX / v.ppm;
      if (d > D) { v.cx = near[0] + (dx * D) / d; v.cz = near[1] + (dz * D) / d; }
    }
    // the widest part of the screen's view is its far (top) edge; its near (bottom) edge sits y1 below the centre
    const hx = hw / v.ppm, clamp = (lo: number, hi: number, c: number) => (lo < hi ? Math.min(hi, Math.max(lo, c)) : (lo + hi) / 2);
    v.cx = clamp(e.minx + hx, e.maxx - hx, v.cx);
    v.cz = clamp(e.minz - y0 / v.ppm, e.maxz - y1 / v.ppm, v.cz);
  }
  /** A warning on the map (no street there, no room for the car...). */
  pauseSay(text: string) {
    const el = $('pause-msg'); el.textContent = text; el.classList.add('on');
    clearTimeout(this.msgT); this.msgT = window.setTimeout(() => el.classList.remove('on'), 2600);
  }

  /** Full-screen map: drag to pan (the spot you grabbed stays under the mouse: on the tilted map a screen pixel is
   *  worth more metres the higher up it is), wheel to zoom round the cursor, click to set / clear a waypoint. */
  private bindPauseMap() {
    const cv = this.pauseCanvas;
    let drag: { x: number; y: number; wx: number; wz: number; moved: boolean } | null = null;
    cv.addEventListener('mousedown', (e) => {
      const w = this.worldAt(e.clientX, e.clientY);
      drag = w ? { x: e.clientX, y: e.clientY, wx: w.x, wz: w.z, moved: false } : null;
    });
    addEventListener('mouseup', (e) => {
      if (!drag || !this.paused || this.pauseTab !== 'map') { drag = null; return; }
      const w = drag.moved ? null : this.worldAt(e.clientX, e.clientY);
      drag = null;
      if (!w) return;
      const wp = this.waypoint, at = wp && this.screenOf(wp.x, wp.z);
      if (at && Math.hypot(at[0] - e.clientX, at[1] - e.clientY) < 14) { this.waypoint = null; this.route = null; }
      else { this.waypoint = { x: w.x, z: w.z }; this.routeT = 0; this.route = this.map.router.route(this.me.x, this.me.z, w.x, w.z); }
      this.redrawPause();
    });
    addEventListener('mousemove', (e) => {
      this.cursor = { x: e.clientX, y: e.clientY };
      if (!drag || !this.paused) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) <= 3) return;
      drag.moved = true;
      const p = planeAt(e.clientX, e.clientY);
      if (!p) return;
      this.view.cx = drag.wx - p.u / this.view.ppm; this.view.cz = drag.wz - p.v / this.view.ppm;
      this.clampView();
      // held at an edge: hold the spot now under the mouse instead, so dragging back moves the map at once
      drag.wx = this.view.cx + p.u / this.view.ppm; drag.wz = this.view.cz + p.v / this.view.ppm;
      this.redrawPause();
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = planeAt(e.clientX, e.clientY);
      if (!p) return;
      const wx = this.view.cx + p.u / this.view.ppm, wz = this.view.cz + p.v / this.view.ppm;
      // (0.75 a notch: out over the whole region from the town in ~8 of them: "proper scroll out to check faster")
      this.view.ppm = Math.min(PPM_MAX, this.view.ppm * Math.pow(0.75, Math.sign(e.deltaY)));
      this.clampView();   // (the zoom stops where the whole map fills the screen)
      this.view.cx = wx - p.u / this.view.ppm; this.view.cz = wz - p.v / this.view.ppm;
      this.clampView();
      this.redrawPause();
    }, { passive: false });
    addEventListener('resize', () => { if (this.paused) { this.clampView(); this.redrawPause(); } });
  }
  /** Redraw the pause map on the next frame, once, however many drags and wheel steps come before it. */
  private redrawPause() {
    if (this.pauseQueued) return;
    this.pauseQueued = true;
    requestAnimationFrame(() => { this.pauseQueued = false; if (this.paused) this.drawPause(); });
  }

  /** The pause map, GTA VI's default view (the friend's pick of four styles, 4 Dec): the map laid back in perspective
   *  (CSS 3D on the canvas, so the tilt is the compositor's work, not the drawing's), the buildings raised; names,
   *  blips and you upright on a flat canvas over it. The canvas is the bounding box of what the screen sees of the
   *  tilted plane (wide at the far top, the bottom corners off screen). */
  private drawPause() {
    const cv = this.pauseCanvas, top = this.pauseTop, dpr = Math.min(2, devicePixelRatio || 1);
    const vw = innerWidth, vh = innerHeight, P = persp(), { y0, y1, hw } = this.planeSpan();
    const half = hw + 24, w = Math.ceil(2 * half), h = Math.ceil(y1 - y0);
    Object.assign(cv.style, { left: `${vw / 2 - half}px`, top: `${vh * TILT_Y + y0}px`, width: `${w}px`, height: `${h}px`, transformOrigin: `${half}px ${-y0}px`, transform: `perspective(${P}px) rotateX(${TILT}rad)` });
    // at most 1.25 canvas px per CSS px: the canvas is ~2.5x the screen's area, and its far half is shrunk by the tilt
    const k = Math.min(1.25, dpr), W = Math.round(w * k), H = Math.round(h * k);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    this.map.draw(cv.getContext('2d', { willReadFrequently: false })!, W, H, this.view.cx, this.view.cz, this.view.ppm * k, 0, { route: this.route, dpr: k, routePx: 5.5, look: PAUSE_LOOK, anchorY: -y0 / h });
    const TW = Math.round(vw * dpr), TH = Math.round(vh * dpr);
    if (top.width !== TW || top.height !== TH) { top.width = TW; top.height = TH; }
    const tg = top.getContext('2d', { willReadFrequently: false })!;
    tg.clearRect(0, 0, TW, TH);
    const project = (x: number, z: number) => { const [X, Y] = this.screenOf(x, z); return [X * dpr, Y * dpr]; };
    this.map.marks(tg, project, PAUSE_LOOK.pal, true, true, this.waypoint, dpr);
    // you: a white arrow in a dark disc, as on the minimap
    const [px, py] = project(this.me.x, this.me.z);
    tg.beginPath(); tg.arc(px, py, 12.5 * dpr, 0, Math.PI * 2); tg.fillStyle = 'rgba(18,20,24,0.92)'; tg.fill();
    tg.lineWidth = 1.5 * dpr; tg.strokeStyle = 'rgba(255,255,255,0.6)'; tg.stroke();
    drawPlayer(tg, px, py, -this.me.heading + Math.PI, 6.8 * dpr, true);
  }
}

export function setLoading(fraction: number, label: string) {
  ((window as unknown as { __bootLog?: string[] }).__bootLog ??= []).push(`${(performance.now() / 1000).toFixed(2)} ${label}`);
  loadingProgress(fraction, label);
}

/** Town ready: show "Pronto · carrega em Enter" and resolve when the player goes in. */
export function hideLoading(): Promise<void> { return loadingReady(); }

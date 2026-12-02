// HUD: minimap, azulejo street plaque, speed, radio name + wheel, pause map, loading wall.
import { STATIONS, type Station } from '../audio/radio';
import { MAP_COLOURS, TownMap } from './map';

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

  constructor(private map: TownMap) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.mini.width = this.mini.height = Math.round(208 * dpr);
    this.buildWheel();
  }

  update(dt: number, x: number, z: number, heading: number, kmh: number, street: string | null) {
    const size = this.mini.width;
    this.map.drawMini(this.miniG, size, x, z, heading, 170 + Math.min(220, kmh * 1.6));
    // Player marker: whitewash chevron with an ochre edge, fixed (map rotates under it).
    const g = this.miniG, cx = size / 2, cy = size * 0.62, k = size / 208;
    g.save(); g.translate(cx, cy); g.scale(k, k);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath();
    g.fillStyle = '#f4f2ec'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = MAP_COLOURS.main; g.stroke();
    g.restore();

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
      el.style.left = `${50 + Math.cos(a) * 41}%`;
      el.style.top = `${50 + Math.sin(a) * 41}%`;
      el.innerHTML = `<span>${s.name}</span>${'region' in s && s.region ? `<small>${s.region}</small>` : ''}`;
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
    $('wheel-centre').textContent = s ? s.name : 'Desligar';
  }

  closeWheel(): number { this.wheelOpen = false; this.wheel.classList.remove('on'); return this.wheelPick; }

  togglePause(x: number, z: number) {
    this.paused = !this.paused;
    this.pause.classList.toggle('on', this.paused);
    if (!this.paused) return;
    const cv = this.pauseCanvas;
    const W = (cv.width = cv.clientWidth * Math.min(2, devicePixelRatio || 1));
    const H = (cv.height = cv.clientHeight * Math.min(2, devicePixelRatio || 1));
    const g = cv.getContext('2d')!;
    const src = this.map.canvas;
    const s = Math.min(W / src.width, H / src.height);
    const ox = (W - src.width * s) / 2, oy = (H - src.height * s) / 2;
    g.fillStyle = MAP_COLOURS.land; g.fillRect(0, 0, W, H);
    g.drawImage(src, ox, oy, src.width * s, src.height * s);
    const px = ox + (x - this.map.box.minx) * this.map.ppm * s, py = oy + (z - this.map.box.minz) * this.map.ppm * s;
    g.beginPath(); g.arc(px, py, 7 * (W / cv.clientWidth), 0, Math.PI * 2);
    g.fillStyle = '#f4f2ec'; g.fill(); g.lineWidth = 3; g.strokeStyle = MAP_COLOURS.main; g.stroke();
  }
}

export function setLoading(fraction: number, label: string) {
  ((window as unknown as { __bootLog?: string[] }).__bootLog ??= []).push(`${(performance.now() / 1000).toFixed(2)} ${label}`);
  const fill = document.getElementById('barra-fill');
  if (fill) fill.style.transform = `scaleX(${Math.max(0.02, Math.min(1, fraction))})`;
  const l = document.getElementById('load-label');
  if (l) l.textContent = label;
}

export function hideLoading() {
  const el = document.getElementById('loading');
  if (!el) return;
  el.classList.add('done');
  setTimeout(() => el.remove(), 900);
}

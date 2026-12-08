// Procedural textures for the trees, painted once at load:
//  - a 2048² foliage atlas (4×4 cells of 512): leaf clusters per species, pine needle tufts, a pinnate palm
//    frond, a Washingtonia fan leaf and a dead-frond skirt. Painted on a canvas, then the colour of the
//    transparent texels is filled from nearby leaves so mipmaps don't fringe dark.
//  - tileable bark albedo + normal maps (broadleaf, pine plates, Phoenix diamonds, Washingtonia rings),
//    generated straight into typed arrays from periodic noise / Voronoi.
import * as THREE from 'three';
import { rng, clamp, lerp } from './util';

export const ATLAS = 2048;
export const CELL = 512;
const COLS = ATLAS / CELL;

export const Cell = {
  Plane: 0, Ficus: 1, Olive: 2, Jacaranda: 3,
  JacarandaBloom: 4, Orange: 5, StonePine: 6, MaritimePine: 7,
  Frond: 8, /* 8..9: one frond spans two cells */ Fan: 10, Skirt: 11,
  Broad: 12, Rachis: 13, StonePineDark: 14, Carob: 15,
} as const;

export interface UVRect { u0: number; v0: number; u1: number; v1: number }

/** UV rectangle of a cell (texture v = 1 at the canvas top). `span` cells wide. */
export function cellRect(cell: number, span = 1): UVRect {
  const cx = cell % COLS, cy = Math.floor(cell / COLS);
  const pad = 2 / ATLAS;
  return { u0: (cx * CELL) / ATLAS + pad, u1: ((cx + span) * CELL) / ATLAS - pad, v1: 1 - (cy * CELL) / ATLAS - pad, v0: 1 - ((cy + 1) * CELL) / ATLAS + pad };
}

// Fan leaf polar mapping, shared by the painter and the geometry: r 0..1 from the petiole, a in [-FAN_A, FAN_A].
export const FAN_A = THREE.MathUtils.degToRad(80);
/** Fan (r, a) -> cell-local (x right, y DOWN), both 0..1. */
export function fanLocal(r: number, a: number): [number, number] {
  const x = 0.5 + 0.47 * r * Math.sin(a) / Math.sin(FAN_A);
  const y = 0.97 - 0.9 * r * (0.38 + 0.62 * Math.cos(a));
  return [x, y];
}
/** Fan (r, a) -> atlas UV. */
export function fanUV(r: number, a: number): [number, number] {
  const R = cellRect(Cell.Fan);
  const [x, y] = fanLocal(r, a);
  return [lerp(R.u0, R.u1, x), lerp(R.v1, R.v0, y)];
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h.toFixed(1)},${clamp(s, 0, 100).toFixed(1)}%,${clamp(l, 0, 100).toFixed(1)}%,${a})`;

type Shape = 'ovate' | 'lance' | 'lobed' | 'round';

/** One leaf from its attachment point along +x after the transform. Lit half + midrib for relief. */
function leaf(g: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, wid: number, shape: Shape, h: number, s: number, l: number, rib = true) {
  g.save();
  g.translate(x, y); g.rotate(ang);
  const w = len * wid;
  const path = new Path2D();
  if (shape === 'lobed') {
    // Plane-tree style palmate leaf: 5 lobes around the centre.
    const c = len * 0.5, n = 44;
    for (let i = 0; i <= n; i++) {
      const th = -Math.PI + (i / n) * Math.PI * 2;
      const lobe = Math.pow(Math.abs(Math.cos(th * 2.5)), 1.4);
      const r = len * 0.5 * (0.5 + 0.5 * lobe) * (Math.abs(th) > 2.7 ? 0.35 : 1);
      const px = c + Math.cos(th) * r, py = Math.sin(th) * r * (wid * 2);
      if (i === 0) path.moveTo(px, py); else path.lineTo(px, py);
    }
    path.closePath();
  } else {
    const fat = shape === 'round' ? 1.15 : shape === 'lance' ? 0.75 : 1;
    path.moveTo(0, 0);
    path.bezierCurveTo(len * 0.2, -w * fat, len * 0.7, -w * 0.85 * fat, len, 0);
    path.bezierCurveTo(len * 0.7, w * 0.85 * fat, len * 0.2, w * fat, 0, 0);
  }
  g.fillStyle = hsl(h, s, l);
  g.fill(path);
  // One half catches more light than the other (folded leaf), the tip is a little lighter.
  g.save(); g.clip(path);
  g.fillStyle = hsl(h + 4, s, l + 7, 0.55);
  g.fillRect(0, -len, len * 1.2, len);
  const gr = g.createLinearGradient(0, 0, len, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,230,0.10)');
  g.fillStyle = gr; g.fillRect(0, -len, len * 1.2, len * 2);
  g.restore();
  if (rib) {
    g.strokeStyle = hsl(h + 8, s * 0.7, l + 12, 0.5);
    g.lineWidth = Math.max(0.8, len * 0.025);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.92, 0); g.stroke();
  }
  g.restore();
}

interface ClusterOpts {
  shape: Shape; len: [number, number]; wid: number;
  twigs: [number, number]; perTwig: number; spread: number;
  h: number; s: number; l: number; hv: number; lv: number;
  under?: { h: number; s: number; l: number; p: number }; // silvery undersides (olive)
  twig: string;
}

interface Leaf { x: number; y: number; a: number; len: number; z: number; h: number; s: number; l: number }

/** A cluster of leaves on a little branch, fanning up from the bottom of the cell. */
function paintCluster(g: CanvasRenderingContext2D, ox: number, oy: number, o: ClusterOpts, R: () => number, extra?: (leaves: Leaf[]) => void) {
  const cx = ox + CELL / 2, cy = oy + CELL / 2, rad = CELL * 0.47;
  const bx = cx + (R() - 0.5) * 30, by = oy + CELL - 18;
  const nT = Math.round(lerp(o.twigs[0], o.twigs[1], R()));
  const leaves: Leaf[] = [];
  g.lineCap = 'round';
  for (let k = 0; k < nT; k++) {
    const f = nT === 1 ? 0 : k / (nT - 1) - 0.5;
    const ang = -Math.PI / 2 + f * o.spread + (R() - 0.5) * 0.3;
    const L = rad * lerp(1.4, 1.95, R()) * (1 - 0.3 * Math.abs(f));
    let tx = bx + Math.cos(ang) * L, ty = by + Math.sin(ang) * L * 1.05;
    const d = Math.hypot(tx - cx, ty - cy);
    if (d > rad * 0.8) { tx = cx + ((tx - cx) / d) * rad * 0.8; ty = cy + ((ty - cy) / d) * rad * 0.8; }
    const mx = (bx + tx) / 2 + (R() - 0.5) * 60, my = (by + ty) / 2 + (R() - 0.5) * 40;
    const pt = (t: number): [number, number] => [(1 - t) * (1 - t) * bx + 2 * (1 - t) * t * mx + t * t * tx, (1 - t) * (1 - t) * by + 2 * (1 - t) * t * my + t * t * ty];
    // twig
    g.strokeStyle = o.twig;
    for (let sgm = 0; sgm < 4; sgm++) {
      const [x0, y0] = pt(sgm / 4), [x1, y1] = pt((sgm + 1) / 4);
      g.lineWidth = lerp(5, 1.4, sgm / 3);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    for (let i = 0; i < o.perTwig; i++) {
      const t = lerp(0.18, 1, i / Math.max(1, o.perTwig - 1));
      const [px, py] = pt(t);
      const [qx, qy] = pt(Math.min(1, t + 0.02));
      const dir = Math.atan2(qy - py, qx - px);
      const side = i % 2 === 0 ? 1 : -1;
      const a = i === o.perTwig - 1 ? dir + (R() - 0.5) * 0.3 : dir + side * lerp(0.45, 1.05, R());
      let len = lerp(o.len[0], o.len[1], R()) * lerp(0.8, 1.05, t);
      // keep the tip inside the cell's circle
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      const de = Math.hypot(ex - cx, ey - cy);
      if (de > rad) len *= Math.max(0.3, 1 - (de - rad) / len);
      const under = o.under && R() < o.under.p;
      leaves.push({
        x: px, y: py, a, len, z: R(),
        h: under ? o.under!.h : o.h + (R() - 0.5) * o.hv, s: under ? o.under!.s : o.s + (R() - 0.5) * 10,
        l: under ? o.under!.l + (R() - 0.5) * 8 : o.l + (R() - 0.5) * o.lv,
      });
    }
  }
  extra?.(leaves);
  leaves.sort((a, b) => a.z - b.z);
  // deeper leaves darker: draw in depth order, scaling lightness by depth
  for (const lf of leaves) leaf(g, lf.x, lf.y, lf.a, lf.len, o.wid, o.shape, lf.h, lf.s, lf.l - (1 - lf.z) * 9);
}

/** Pine needle tufts on short twigs. */
function paintNeedles(g: CanvasRenderingContext2D, ox: number, oy: number, R: () => number, o: { tufts: number; per: number; len: [number, number]; h: number; s: number; l: number; width: number; spread: number }) {
  const cx = ox + CELL / 2, cy = oy + CELL / 2, rad = CELL * 0.47;
  const bx = cx, by = oy + CELL - 20;
  g.lineCap = 'round';
  const needles: { x: number; y: number; a: number; len: number; z: number }[] = [];
  const twigs: [number, number, number, number][] = [];
  for (let k = 0; k < o.tufts; k++) {
    const f = o.tufts === 1 ? 0 : k / (o.tufts - 1) - 0.5;
    const ang = -Math.PI / 2 + f * 2.3 + (R() - 0.5) * 0.35;
    const L0 = rad * lerp(1.2, 1.7, R()) * (1 - 0.25 * Math.abs(f));
    let tx = bx + Math.cos(ang) * L0, ty = by + Math.sin(ang) * L0;
    { const d = Math.hypot(tx - cx, ty - cy); if (d > rad * 0.72) { tx = cx + ((tx - cx) / d) * rad * 0.72; ty = cy + ((ty - cy) / d) * rad * 0.72; } }
    twigs.push([bx + (R() - 0.5) * 20, by, tx, ty]);
    for (let i = 0; i < o.per; i++) {
      const t = lerp(0.3, 1, Math.sqrt(R()));
      const px = lerp(bx, tx, t), py = lerp(by, ty, t);
      const a = ang + (R() - 0.5) * o.spread;
      let len = lerp(o.len[0], o.len[1], R()) * lerp(0.7, 1, t);
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      const de = Math.hypot(ex - cx, ey - cy);
      if (de > rad) len *= Math.max(0.2, 1 - (de - rad) / len);
      needles.push({ x: px, y: py, a, len, z: R() });
    }
  }
  g.strokeStyle = hsl(22, 35, 22);
  for (const [x0, y0, x1, y1] of twigs) { g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  needles.sort((a, b) => a.z - b.z);
  for (const n of needles) {
    const l = o.l + (R() - 0.5) * 10 - (1 - n.z) * 10;
    g.strokeStyle = hsl(o.h + (R() - 0.5) * 10, o.s + (R() - 0.5) * 10, l);
    g.lineWidth = o.width * lerp(0.8, 1.2, R());
    const ex = n.x + Math.cos(n.a) * n.len, ey = n.y + Math.sin(n.a) * n.len;
    const bend = (R() - 0.5) * n.len * 0.25;
    g.beginPath(); g.moveTo(n.x, n.y);
    g.quadraticCurveTo((n.x + ex) / 2 - Math.sin(n.a) * bend, (n.y + ey) / 2 + Math.cos(n.a) * bend, ex, ey); g.stroke();
    // light catching the outer third
    g.strokeStyle = hsl(o.h + 8, o.s + 6, l + 12, 0.6);
    g.lineWidth *= 0.7;
    g.beginPath(); g.moveTo(lerp(n.x, ex, 0.6), lerp(n.y, ey, 0.6)); g.lineTo(ex, ey); g.stroke();
  }
}

/** Pinnate (Phoenix) frond across two cells: base at u=0, tip at u=1, rachis along the middle. */
function paintFrond(g: CanvasRenderingContext2D, ox: number, oy: number, R: () => number) {
  const W = CELL * 2, cy = oy + CELL / 2;
  g.lineCap = 'round';
  const items: { x: number; y: number; a: number; len: number; w: number; z: number; spine: boolean }[] = [];
  for (let x = 14; x < W - 6; x += 5.2) {
    const t = x / W;
    for (const side of [-1, 1]) {
      const spine = t < 0.11;
      const env = spine ? lerp(0.12, 0.3, t / 0.11) : Math.pow(Math.sin(Math.PI * Math.min(1, (t - 0.06) * 1.04)), 0.6);
      const len = 236 * env * lerp(0.85, 1.04, R());
      const a = side * lerp(0.78, 1.05, R()) * (spine ? 1.2 : 1);
      items.push({ x: ox + x + (R() - 0.5) * 3, y: cy, a, len, w: spine ? 0.04 : lerp(0.05, 0.075, R()), z: R(), spine });
    }
  }
  items.sort((a, b) => a.z - b.z);
  for (const it of items) {
    if (it.spine) {
      g.strokeStyle = hsl(52, 45, lerp(45, 60, R())); g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(it.x + Math.cos(it.a) * it.len, it.y + Math.sin(it.a) * it.len); g.stroke();
      continue;
    }
    leaf(g, it.x, it.y, it.a, it.len, it.w, 'lance', 82 + (R() - 0.5) * 12, 34 + (R() - 0.5) * 10, 30 + (R() - 0.5) * 9 - (1 - it.z) * 6, true);
  }
  // rachis
  for (let i = 0; i < 8; i++) {
    const x0 = ox + (i / 8) * W, x1 = ox + ((i + 1) / 8) * W;
    g.strokeStyle = hsl(62, 38, 48 - i * 1.5);
    g.lineWidth = lerp(13, 3, i / 7);
    g.beginPath(); g.moveTo(x0, cy); g.lineTo(x1, cy); g.stroke();
  }
}

/** Washingtonia fan: pleated segments radiating from the petiole, splitting into drooping threads. */
function paintFan(g: CanvasRenderingContext2D, ox: number, oy: number, R: () => number) {
  const P = (r: number, a: number): [number, number] => { const [x, y] = fanLocal(r, a); return [ox + x * CELL, oy + y * CELL]; };
  const N = 44;
  for (let k = 0; k < N; k++) {
    const a0 = -FAN_A + (k / N) * FAN_A * 2, a1 = -FAN_A + ((k + 1) / N) * FAN_A * 2, am = (a0 + a1) / 2;
    const split = lerp(0.62, 0.8, R());
    const l = lerp(34, 44, R());
    const h = 88 + (R() - 0.5) * 10;
    // solid part of the segment (one pleat: lit half + shaded half)
    for (const [aa, ab, dl] of [[a0, am, 6], [am, a1, -5]] as [number, number, number][]) {
      g.fillStyle = hsl(h, 30, l + dl);
      g.beginPath();
      let [x, y] = P(0.06, aa); g.moveTo(x, y);
      for (let i = 1; i <= 8; i++) { [x, y] = P(lerp(0.06, split, i / 8), aa); g.lineTo(x, y); }
      for (let i = 8; i >= 0; i--) { [x, y] = P(lerp(0.06, split, i / 8), ab); g.lineTo(x, y); }
      g.closePath(); g.fill();
    }
    // two threads per segment out to the tip
    for (const f of [0.3, 0.7]) {
      const aT = lerp(a0, a1, f);
      g.strokeStyle = hsl(h - 4, 26, l - 2);
      g.lineWidth = 3.2;
      g.beginPath();
      let [x, y] = P(split - 0.02, aT); g.moveTo(x, y);
      const end = lerp(0.9, 1.0, R());
      for (let i = 1; i <= 5; i++) { [x, y] = P(lerp(split, end, i / 5), aT + (R() - 0.5) * 0.02); g.lineTo(x, y); }
      g.stroke();
    }
    // fold line
    g.strokeStyle = hsl(h, 25, l - 14, 0.6); g.lineWidth = 1.2;
    g.beginPath(); let [x, y] = P(0.08, a1); g.moveTo(x, y); [x, y] = P(split, a1); g.lineTo(x, y); g.stroke();
  }
  // hastula (where the petiole meets the blade)
  const [hx, hy] = P(0, 0);
  g.fillStyle = hsl(60, 25, 38);
  g.beginPath(); g.ellipse(hx, hy - 8, 22, 14, 0, 0, Math.PI * 2); g.fill();
}

/** Dead hanging fronds under a Washingtonia crown. */
function paintSkirt(g: CanvasRenderingContext2D, ox: number, oy: number, R: () => number) {
  g.fillStyle = hsl(32, 18, 30);
  g.fillRect(ox, oy, CELL, 40);
  for (let i = 0; i < 160; i++) {
    const x = ox + R() * CELL, w = lerp(5, 14, R()), len = lerp(300, 495, R());
    g.fillStyle = hsl(30 + (R() - 0.5) * 14, lerp(14, 30, R()), lerp(28, 56, R()));
    g.beginPath(); g.moveTo(x - w / 2, oy); g.lineTo(x + w / 2, oy);
    g.lineTo(x + w * 0.2 + (R() - 0.5) * 10, oy + len); g.lineTo(x - w * 0.2 + (R() - 0.5) * 10, oy + len * 0.96); g.closePath(); g.fill();
  }
}

/** Fern-like bipinnate sprigs (jacaranda), optionally with lilac panicles. */
function paintJacaranda(g: CanvasRenderingContext2D, ox: number, oy: number, R: () => number, bloom: boolean) {
  const cx = ox + CELL / 2, cy = oy + CELL / 2, rad = CELL * 0.47;
  const bx = cx, by = oy + CELL - 18;
  g.lineCap = 'round';
  const sprigs = 11;
  for (let k = 0; k < sprigs; k++) {
    const f = k / (sprigs - 1) - 0.5;
    const ang = -Math.PI / 2 + f * 2.6 + (R() - 0.5) * 0.3;
    const L0 = rad * lerp(1.3, 1.8, R()) * (1 - 0.25 * Math.abs(f));
    let tx = bx + Math.cos(ang) * L0, ty = by + Math.sin(ang) * L0;
    { const d = Math.hypot(tx - cx, ty - cy); if (d > rad * 0.75) { tx = cx + ((tx - cx) / d) * rad * 0.75; ty = cy + ((ty - cy) / d) * rad * 0.75; } }
    g.strokeStyle = hsl(70, 25, 30); g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(tx, ty); g.stroke();
    // pinnae
    for (let i = 0; i < 9; i++) {
      const t = lerp(0.3, 0.98, i / 8);
      const px = lerp(bx, tx, t), py = lerp(by, ty, t);
      for (const side of [-1, 1]) {
        const a = ang + side * lerp(0.6, 1.0, R());
        const pl = lerp(40, 70, R()) * (1 - 0.3 * Math.abs(t - 0.6));
        for (let j = 0; j < 9; j++) {
          const s = (j + 1) / 10;
          const qx = px + Math.cos(a) * pl * s, qy = py + Math.sin(a) * pl * s;
          if (Math.hypot(qx - cx, qy - cy) > rad) continue;
          for (const s2 of [-1, 1]) {
            const la = a + s2 * 1.0;
            g.fillStyle = hsl(100 + (R() - 0.5) * 12, 46, lerp(22, 34, R()));
            g.beginPath(); g.ellipse(qx + Math.cos(la) * 4, qy + Math.sin(la) * 4, 5.5, 2.4, la, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }
  }
  if (bloom) {
    for (let p = 0; p < 11; p++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * rad * 0.78;
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.8;
      for (let i = 0; i < 34; i++) {
        const fa = R() * Math.PI * 2, fd = Math.sqrt(R()) * 34;
        const fx = px + Math.cos(fa) * fd, fy = py + Math.sin(fa) * fd * 1.3;
        g.fillStyle = hsl(262 + (R() - 0.5) * 16, lerp(38, 55, R()), lerp(48, 68, R()));
        g.beginPath(); g.ellipse(fx, fy, lerp(6, 9, R()), lerp(4, 6, R()), R() * 3, 0, Math.PI * 2); g.fill();
        g.fillStyle = hsl(268, 35, 36, 0.5);
        g.beginPath(); g.ellipse(fx + 2, fy + 2, 3, 2, 0, 0, Math.PI * 2); g.fill();
      }
    }
  }
}

function paintRachis(g: CanvasRenderingContext2D, ox: number, oy: number) {
  // Solid petiole/rachis texture: fibrous yellow-green to tan.
  const gr = g.createLinearGradient(ox, 0, ox + CELL, 0);
  gr.addColorStop(0, hsl(45, 30, 40)); gr.addColorStop(1, hsl(70, 32, 42));
  g.fillStyle = gr; g.fillRect(ox, oy, CELL, CELL);
  g.strokeStyle = 'rgba(40,30,10,0.18)'; g.lineWidth = 1;
  for (let y = oy + 3; y < oy + CELL; y += 6) { g.beginPath(); g.moveTo(ox, y); g.lineTo(ox + CELL, y); g.stroke(); }
}

/** The foliage atlas as an sRGB DataTexture (rows flipped so texture v=1 is the canvas top). */
export function foliageAtlas(maxAniso: number): THREE.DataTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = ATLAS;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  const at = (cell: number): [number, number] => [(cell % COLS) * CELL, Math.floor(cell / COLS) * CELL];
  const R = rng(1234);

  let [x, y] = at(Cell.Plane);
  paintCluster(g, x, y, { shape: 'lobed', len: [78, 112], wid: 0.42, twigs: [6, 7], perTwig: 6, spread: 2.6, h: 84, s: 46, l: 27, hv: 12, lv: 12, twig: hsl(30, 25, 28) }, R);
  [x, y] = at(Cell.Ficus);
  paintCluster(g, x, y, { shape: 'ovate', len: [40, 60], wid: 0.26, twigs: [9, 10], perTwig: 11, spread: 2.8, h: 104, s: 46, l: 21, hv: 10, lv: 10, twig: hsl(30, 20, 30) }, R);
  [x, y] = at(Cell.Olive);
  paintCluster(g, x, y, { shape: 'lance', len: [44, 66], wid: 0.13, twigs: [10, 11], perTwig: 14, spread: 2.8, h: 78, s: 18, l: 34, hv: 10, lv: 8, under: { h: 70, s: 12, l: 58, p: 0.35 }, twig: hsl(35, 12, 38) }, R);
  [x, y] = at(Cell.Jacaranda);
  paintJacaranda(g, x, y, R, false);
  [x, y] = at(Cell.JacarandaBloom);
  paintJacaranda(g, x, y, R, true);
  [x, y] = at(Cell.Orange);
  {
    const ox = x, oy = y;
    paintCluster(g, x, y, { shape: 'ovate', len: [46, 64], wid: 0.3, twigs: [9, 10], perTwig: 10, spread: 2.8, h: 108, s: 44, l: 22, hv: 8, lv: 10, twig: hsl(30, 20, 30) }, R, () => {});
    for (let i = 0; i < 6; i++) {
      const fx = ox + lerp(120, 390, R()), fy = oy + lerp(150, 400, R()), r = lerp(15, 20, R());
      const gr = g.createRadialGradient(fx - r * 0.35, fy - r * 0.35, r * 0.1, fx, fy, r);
      gr.addColorStop(0, '#ffb24a'); gr.addColorStop(0.6, '#ee7f12'); gr.addColorStop(1, '#b8540a');
      g.fillStyle = gr; g.beginPath(); g.arc(fx, fy, r, 0, Math.PI * 2); g.fill();
      leaf(g, fx + (R() - 0.5) * 20, fy - r * 0.6, -Math.PI / 2 + (R() - 0.5) * 2, 44, 0.3, 'ovate', 108, 44, 24); // a leaf over each fruit
    }
  }
  [x, y] = at(Cell.StonePine);
  paintNeedles(g, x, y, R, { tufts: 13, per: 120, len: [44, 72], h: 92, s: 30, l: 27, width: 2.6, spread: 2.4 });
  [x, y] = at(Cell.StonePineDark);
  paintNeedles(g, x, y, R, { tufts: 14, per: 125, len: [40, 66], h: 98, s: 30, l: 21, width: 2.7, spread: 2.6 });
  [x, y] = at(Cell.MaritimePine);
  paintNeedles(g, x, y, R, { tufts: 10, per: 100, len: [70, 110], h: 84, s: 32, l: 30, width: 2.2, spread: 1.9 });
  [x, y] = at(Cell.Frond);
  paintFrond(g, x, y, R);
  [x, y] = at(Cell.Fan);
  paintFan(g, x, y, R);
  [x, y] = at(Cell.Skirt);
  paintSkirt(g, x, y, R);
  [x, y] = at(Cell.Broad);
  paintCluster(g, x, y, { shape: 'ovate', len: [52, 78], wid: 0.3, twigs: [7, 8], perTwig: 9, spread: 2.7, h: 92, s: 46, l: 26, hv: 12, lv: 12, twig: hsl(28, 22, 28) }, R);
  [x, y] = at(Cell.Rachis);
  paintRachis(g, x, y);
  [x, y] = at(Cell.Carob);
  paintCluster(g, x, y, { shape: 'round', len: [44, 62], wid: 0.36, twigs: [8, 9], perTwig: 10, spread: 2.7, h: 98, s: 40, l: 21, hv: 8, lv: 10, twig: hsl(25, 22, 26) }, R);

  const img = g.getImageData(0, 0, ATLAS, ATLAS).data;
  const out = bleedAndFlip(img, ATLAS, ATLAS);
  const tex = new THREE.DataTexture(out, ATLAS, ATLAS, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

/** Fill the colour of transparent texels from the average of nearby leaves (16 px blocks), flip rows. */
function bleedAndFlip(src: Uint8ClampedArray, W: number, H: number): Uint8Array {
  const B = 16, bw = W / B, bh = H / B;
  const acc = new Float32Array(bw * bh * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = src[i + 3];
    if (a < 8) continue;
    const b = ((y / B) | 0) * bw + ((x / B) | 0);
    acc[b * 4] += src[i] * a; acc[b * 4 + 1] += src[i + 1] * a; acc[b * 4 + 2] += src[i + 2] * a; acc[b * 4 + 3] += a;
  }
  const col = new Float32Array(bw * bh * 3);
  const has = new Uint8Array(bw * bh);
  for (let b = 0; b < bw * bh; b++) if (acc[b * 4 + 3] > 0) {
    col[b * 3] = acc[b * 4] / acc[b * 4 + 3]; col[b * 3 + 1] = acc[b * 4 + 1] / acc[b * 4 + 3]; col[b * 3 + 2] = acc[b * 4 + 2] / acc[b * 4 + 3]; has[b] = 1;
  }
  // grow into empty blocks
  for (let pass = 0; pass < 12; pass++) {
    const nh = has.slice();
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const b = by * bw + bx;
      if (has[b]) continue;
      let r = 0, gg = 0, bb = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = bx + dx, Y = by + dy;
        if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue;
        const q = Y * bw + X;
        if (!has[q]) continue;
        r += col[q * 3]; gg += col[q * 3 + 1]; bb += col[q * 3 + 2]; n++;
      }
      if (n) { col[b * 3] = r / n; col[b * 3 + 1] = gg / n; col[b * 3 + 2] = bb / n; nh[b] = 1; }
    }
    has.set(nh);
  }
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, a = src[i + 3];
    const b = ((y / B) | 0) * bw + ((x / B) | 0);
    const t = a / 255;
    out[o] = src[i] * t + col[b * 3] * (1 - t);
    out[o + 1] = src[i + 1] * t + col[b * 3 + 1] * (1 - t);
    out[o + 2] = src[i + 2] * t + col[b * 3 + 2] * (1 - t);
    out[o + 3] = a;
  }
  return out;
}

// ---------------------------------------------------------------- bark

/** Periodic value noise: lattice of `p` cells over [0,1). */
function periodicNoise(p: number, R: () => number): (u: number, v: number) => number {
  const g = new Float32Array(p * p);
  for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    const x = u * p, y = v * p;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % p) + p) % p, y0 = ((iy % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const a = g[y0 * p + x0], b = g[y0 * p + x1], c = g[y1 * p + x0], d = g[y1 * p + x1];
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
}

/** Periodic anisotropic noise: px cells across u, py along v. */
function periodicNoise2(px: number, py: number, R: () => number): (u: number, v: number) => number {
  const g = new Float32Array(px * py);
  for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    const x = u * px, y = v * py;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % px) + px) % px, y0 = ((iy % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = g[y0 * px + x0], b = g[y0 * px + x1], c = g[y1 * px + x0], d = g[y1 * px + x1];
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
}

export type BarkKind = 'broad' | 'pine' | 'phoenix' | 'washingtonia';
export interface BarkTex { map: THREE.DataTexture; normal: THREE.DataTexture }

const hex = (s: string): [number, number, number] => { const c = new THREE.Color(s); return [c.r * 255, c.g * 255, c.b * 255]; };
const mixc = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Bark albedo + tangent-space normal, tileable in both directions. */
export function barkTextures(kind: BarkKind, maxAniso: number): BarkTex {
  const N = 512;
  const R = rng(kind.length * 977 + 13);
  const hgt = new Float32Array(N * N);
  const rgb = new Float32Array(N * N * 3);
  const set = (i: number, c: [number, number, number]) => { rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2]; };
  const fine = periodicNoise(64, R), mid = periodicNoise(16, R), low = periodicNoise(5, R);

  if (kind === 'broad') {
    const fur = periodicNoise2(9, 3, R), fur2 = periodicNoise2(18, 6, R);
    const dark = hex('#3b3329'), light = hex('#8f8676'), moss = hex('#6d6a4c'), pale = hex('#a89e8b');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = y * N + x;
      const f = fur(u, v) * 0.65 + fur2(u, v) * 0.35;
      const ridge = 1 - Math.abs(f * 2 - 1);
      const h = Math.pow(ridge, 1.6) * 0.75 + fine(u, v) * 0.25;
      hgt[i] = h;
      let c = mixc(dark, light, clamp(h * 1.25, 0, 1));
      const m = low(u, v);
      if (m > 0.62) c = mixc(c, pale, (m - 0.62) * 1.4);
      if (m < 0.3) c = mixc(c, moss, (0.3 - m) * 1.2);
      c = mixc(c, c.map((q) => q * (0.85 + mid(u, v) * 0.3)) as [number, number, number], 1);
      set(i, c);
    }
  } else if (kind === 'pine') {
    // Stone/maritime pine: elongated grey-brown plates split by deep dark fissures.
    const cx = 6, cy = 4;
    const pts: number[] = [];
    for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) pts.push((i + 0.15 + R() * 0.7) / cx, (j + 0.15 + R() * 0.7) / cy);
    // (plates toned to the Mata's trunks on Street View, rd011-rd019, 8 Dec 2026: dark grey-brown, the red only faint)
    const plate = hex('#6e5646'), plate2 = hex('#7d6250'), grey = hex('#7a726b'), fiss = hex('#211812');
    const pv = new Float32Array(cx * cy);
    for (let k = 0; k < pv.length; k++) pv[k] = R();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = y * N + x;
      // warp so plate edges aren't straight
      const wu = u + (mid(u, v) - 0.5) * 0.06, wv = v + (mid(v, u) - 0.5) * 0.08;
      let f1 = 9, f2 = 9, id = 0;
      const gx = Math.floor(wu * cx), gy = Math.floor(wv * cy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = gx + dx, Y = gy + dy;
        const ix = ((X % cx) + cx) % cx, iy = ((Y % cy) + cy) % cy;
        const k = iy * cx + ix;
        const px = pts[k * 2] + Math.floor(X / cx), py = pts[k * 2 + 1] + Math.floor(Y / cy);
        const ddx = (wu - px) * cx, ddy = (wv - py) * cy * 0.55;
        const d = Math.sqrt(ddx * ddx + ddy * ddy);
        if (d < f1) { f2 = f1; f1 = d; id = k; } else if (d < f2) f2 = d;
      }
      const edge = f2 - f1;
      const h = clamp(edge * 3.2, 0, 1);
      const hh = Math.pow(h, 0.5) * (0.75 + fine(u, v) * 0.25) + (pv[id] - 0.5) * 0.1;
      hgt[i] = hh;
      let c = mixc(plate, plate2, pv[id] * 0.7 + fine(u, v) * 0.3);
      c = mixc(c, grey, clamp((mid(u * 2, v * 2) - 0.45) * 1.6, 0, 0.7) * h);
      c = mixc(fiss, c, clamp(h * 2.4, 0, 1));
      set(i, c);
    }
  } else if (kind === 'phoenix') {
    // Diamond leaf-base scars of a Canary palm trunk.
    const A = 7, B = 7;
    const base = hex('#8a7759'), top = hex('#a59272'), groove = hex('#3c3125');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = y * N + x;
      const a = u * A + v * B, b = u * A - v * B;
      const fa = a - Math.floor(a), fb = b - Math.floor(b);
      const e = Math.min(fa, 1 - fa, fb, 1 - fb);
      const inner = clamp(e * 7, 0, 1);
      const scar = 1 - Math.abs(fa - 0.5) * 2; // ridge across each diamond
      const h = Math.pow(inner, 0.6) * (0.7 + 0.3 * scar) * (0.8 + fine(u, v) * 0.2);
      hgt[i] = h;
      let c = mixc(base, top, scar * 0.6 + mid(u, v) * 0.4);
      c = mixc(groove, c, clamp(inner * 1.6, 0, 1));
      c = c.map((q) => q * (0.85 + fine(u * 2, v * 2) * 0.25)) as [number, number, number];
      set(i, c);
    }
  } else {
    // Washingtonia: smooth grey with close horizontal rings and fine vertical cracks.
    const rings = 22;
    const cracks = periodicNoise2(70, 4, R);
    const light = hex('#968f82'), dark = hex('#5f584e'), warm = hex('#8a7a66');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = y * N + x;
      const rv = v * rings + (mid(u, v) - 0.5) * 0.5;
      const fr = rv - Math.floor(rv);
      const ring = Math.pow(Math.abs(Math.sin(fr * Math.PI)), 0.4);
      const ck = cracks(u, v);
      const crack = ck < 0.22 ? (0.22 - ck) * 3 : 0;
      const h = ring * 0.8 + fine(u, v) * 0.2 - crack * 0.5;
      hgt[i] = h;
      let c = mixc(dark, light, clamp(ring * 0.8 + fine(u, v) * 0.3, 0, 1));
      c = mixc(c, warm, clamp(low(u, v) - 0.4, 0, 0.6));
      c = mixc(c, dark, clamp(crack, 0, 0.6));
      set(i, c);
    }
  }

  const map = new Uint8Array(N * N * 4), nrm = new Uint8Array(N * N * 4);
  const strength = kind === 'pine' ? 5.5 : kind === 'broad' ? 4.5 : 3.5;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    map[i * 4] = rgb[i * 3]; map[i * 4 + 1] = rgb[i * 3 + 1]; map[i * 4 + 2] = rgb[i * 3 + 2]; map[i * 4 + 3] = 255;
    const l = hgt[y * N + ((x - 1 + N) % N)], r = hgt[y * N + ((x + 1) % N)];
    const d = hgt[((y - 1 + N) % N) * N + x], u = hgt[((y + 1) % N) * N + x];
    let nx = (l - r) * strength, ny = (d - u) * strength, nz = 1;
    const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
    nrm[i * 4] = (nx * 0.5 + 0.5) * 255; nrm[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; nrm[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; nrm[i * 4 + 3] = 255;
  }
  const mk = (data: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, maxAniso);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: mk(map, true), normal: mk(nrm, false) };
}

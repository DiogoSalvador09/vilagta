// The A22's furniture short of the Ponte, as the 2021 KartaView drive shows it (ref-norte/REFERENCE.md §7; kv #2063,
// #2066): the "algarve" welcome arch across the motorway at x -1384 - a print-faced beam bowed up between two blue
// posts outside the hard shoulders, on a white column in the median - and the blue advance sign for exit 18 on the
// westbound verge 100 m on. The faces are drawn in code like the town's signs (world/signs.ts: the DR 22-A/98 blue,
// Arial); the arch's print likewise - the sea, a beach at its left end, "bem-vindo · algarve · welcome · bienvenido"
// laid out as on the photo - and its posts' lettering ("algarve", www.visitalgarve.pt; the tourism board's logo left out).
import * as THREE from 'three';
import type { Road } from './data';

const BLUE = '#0a4f9e', WHITE = '#f8f8f5', BLACK = '#151515', AMBER = '#efa62f', POST_BLUE = '#1d4c98';
const SANS = 'Arial, Helvetica, "Liberation Sans", sans-serif';
const BRAND = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
type G = CanvasRenderingContext2D;
type V3 = number[];
type Sec = [number, number, number, number, number];

// the arch (m): its underside's ends over the road, its depth at the ends, how far its top and underside bow up
// mid-span (2.65 m deep there), its thickness; the posts' widths at foot and head, their thickness, their plinths
const CLEAR = 5.6, END_T = 1.6, TOP_BOW = 1.35, BOT_BOW = 0.3, BEAM_D = 0.4, POST_W0 = 0.6, POST_W1 = 1.2, POST_D = 0.5, PLINTH = 0.6;
const beamT = (u: number) => END_T + (TOP_BOW - BOT_BOW) * Math.sin(Math.PI * u);
// exit 18's sign: px a metre on its canvas, its width, its three panels' heights and the gaps between them
const SK = 333, SIGN_W = 3.0, SIGN_HS = [0.62, 1.95, 0.62], SIGN_GAP = 0.06;
const SIGN_H = SIGN_HS[0] + SIGN_HS[1] + SIGN_HS[2] + 2 * SIGN_GAP;

/** Where a carriageway heading west (or east) passes nearest (x, z): its line's point, the travel direction and its
 *  right, and its section in the travel's own frame (left edge, lanes' left, lanes' right, right edge, lanes). */
interface Spot { x: number; z: number; tx: number; tz: number; nx: number; nz: number; S: Sec }
function spot(cw: Road[], x: number, z: number, west: boolean): Spot | null {
  let best: Spot | null = null, bd = 30;
  for (const r of cw) {
    if (!r.motorway || r.bridge) continue;
    const p = r.pts, sg = r.oneway < 0 ? -1 : 1;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const L = Math.sqrt(L2), tx = (dx / L) * sg, tz = (dz / L) * sg;
      if (west !== tx < 0) continue;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x, qz - z);
      if (d >= bd) continue;
      bd = d;
      const s = r.motorway(qx, qz);
      best = { x: qx, z: qz, tx, tz, nx: -tz, nz: tx, S: sg > 0 ? s : [-s[3], -s[2], -s[1], -s[0], s[4]] };
    }
  }
  return best;
}
/** A world point off a spot: `lat` m right of its travel, `al` m along it, at height y. */
const at = (s: Spot, lat: number, y: number, al = 0): V3 => [s.x + s.nx * lat + s.tx * al, y, s.z + s.nz * lat + s.tz * al];

// ------------------------------------------------------------------------------------------------ the faces
function canvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
function tex(c: HTMLCanvasElement, aniso: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return t;
}
function rrect(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath(); g.fillStyle = fill; g.fill();
}
function label(g: G, s: string, x: number, y: number, px: number, color: string, font = SANS, weight = 'bold', align: CanvasTextAlign = 'center') {
  g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
/** The size (px) at which `s` runs `w` px long. */
function sized(g: G, s: string, w: number, font: string, weight: string): number {
  g.font = `${weight} 100px ${font}`;
  return (100 * w) / g.measureText(s).width;
}

/** Exit 18's advance sign: three panels down a 1024 x 1152 canvas, 333 px a metre. */
function signFace(): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 1152);
  const W = Math.round(SIGN_W * SK), hs = SIGN_HS.map((h) => Math.round(h * SK)), gap = Math.round(SIGN_GAP * SK);
  g.fillStyle = '#8f9597'; g.fillRect(0, 0, 1024, 1152);
  let y = 0;
  const panel = (h: number) => { rrect(g, 0, y, W, h, 22, WHITE); rrect(g, 9, y + 9, W - 18, h - 18, 15, BLUE); const t = y; y += h + gap; return t; };
  // the exit's number, black on amber, and the arrow off up to the right
  let t = panel(hs[0]);
  rrect(g, 42, t + 36, 150, hs[0] - 72, 10, AMBER);
  label(g, '18', 117, t + hs[0] / 2 + 3, 98, BLACK);
  g.save(); g.translate(W - 120, t + hs[0] / 2); g.rotate(-Math.PI / 4); g.fillStyle = WHITE;
  g.beginPath(); g.moveTo(-58, -13); g.lineTo(16, -13); g.lineTo(16, -40); g.lineTo(62, 0); g.lineTo(16, 40); g.lineTo(16, 13); g.lineTo(-58, 13); g.closePath(); g.fill();
  g.restore();
  // where it goes: the road numbers in their white boxes
  t = panel(hs[1]);
  const shield = (s: string, cx: number, cy: number) => {
    g.font = `bold 84px ${SANS}`; const w = g.measureText(s).width + 44;
    rrect(g, cx - w / 2, cy - 52, w, 104, 12, WHITE); rrect(g, cx - w / 2 + 7, cy - 45, w - 14, 90, 8, BLACK); rrect(g, cx - w / 2 + 12, cy - 40, w - 24, 80, 5, WHITE);
    label(g, s, cx, cy + 3, 84, BLACK);
  };
  const row = (k: number) => t + hs[1] * (0.15 + 0.235 * k);
  shield('N122', W / 2, row(0));
  label(g, 'Castro Marim', W / 2, row(1), 98, WHITE);
  // "V. R. S.ta António", the "ta" raised and underlined
  g.font = `bold 98px ${SANS}`;
  const a = 'V. R. S.', b = ' António', wa = g.measureText(a).width, wb = g.measureText(b).width;
  g.font = `bold 56px ${SANS}`;
  const wt = g.measureText('ta').width, x0 = W / 2 - (wa + wt + 4 + wb) / 2, yl = row(2);
  label(g, a, x0, yl, 98, WHITE, SANS, 'bold', 'left');
  label(g, 'ta', x0 + wa + 2, yl - 20, 56, WHITE, SANS, 'bold', 'left');
  g.fillStyle = WHITE; g.fillRect(x0 + wa + 4, yl + 6, wt - 2, 5);
  label(g, b, x0 + wa + wt + 4, yl, 98, WHITE, SANS, 'bold', 'left');
  g.font = `bold 98px ${SANS}`; const wbeja = g.measureText('Beja').width;
  g.font = `bold 84px ${SANS}`; const wsh = g.measureText('IC27').width + 44;
  const gx = W / 2 - (wsh + 34 + wbeja) / 2;
  shield('IC27', gx + wsh / 2, row(3));
  label(g, 'Beja', gx + wsh + 34, row(3) + 2, 98, WHITE, SANS, 'bold', 'left');
  // how far
  t = panel(hs[2]);
  label(g, '2000 m', W / 2, t + hs[2] / 2 + 3, 104, WHITE);
  return tex(c, 8);
}

/** The arch's print, 2048 px along the beam: its front (the sea, a beach at the left end, the greeting) over its back
 *  (the sea). Each half's rows run from the beam's underside to its top at every point along it; `span` (m) sets the
 *  height so the lettering keeps its shape where the beam is deepest (it's stretched up where the beam is shallower). */
function archFace(span: number): THREE.CanvasTexture {
  const W = 2048, H = Math.round((W * beamT(0.5)) / span);
  const [c, g] = canvas(W, H * 2);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sea = (oy: number, beach: boolean) => {
    const across = g.createLinearGradient(0, 0, W, 0);
    across.addColorStop(0, '#36b2c6'); across.addColorStop(0.3, '#2398c0'); across.addColorStop(0.65, '#1c7fb6'); across.addColorStop(1, '#1a68a8');
    g.fillStyle = across; g.fillRect(0, oy, W, H);
    const down = g.createLinearGradient(0, oy, 0, oy + H);
    down.addColorStop(0, 'rgba(8,40,90,0.22)'); down.addColorStop(1, 'rgba(120,220,235,0.18)');
    g.fillStyle = down; g.fillRect(0, oy, W, H);
    // the water's ripples
    for (let k = 0; k < 1400; k++) {
      const y = oy + rnd() * H, x = rnd() * W, len = 20 + rnd() * 120, amp = 0.6 + rnd() * 1.8;
      g.strokeStyle = rnd() < 0.55 ? `rgba(255,255,255,${0.05 + rnd() * 0.12})` : `rgba(4,36,80,${0.05 + rnd() * 0.12})`;
      g.lineWidth = 0.8 + rnd() * 1.6;
      g.beginPath(); g.moveTo(x, y);
      for (let u = 8; u <= len; u += 8) g.lineTo(x + u, y + Math.sin(u * 0.11 + k) * amp);
      g.stroke();
    }
    if (beach) {
      // the beach at the left end: dry sand, its wet edge, the surf (the waterline at the top and at the bottom)
      const x0 = W * 0.03, x1 = W * 0.17;
      g.beginPath(); g.moveTo(0, oy); g.lineTo(x0, oy); g.lineTo(x1, oy + H); g.lineTo(0, oy + H); g.closePath();
      const sand = g.createLinearGradient(0, oy, x1, oy + H);
      sand.addColorStop(0, '#f3eee4'); sand.addColorStop(0.7, '#e6dccb'); sand.addColorStop(1, '#d4c4a6');
      g.fillStyle = sand; g.fill();
      const line = (off: number, w: number, a: number, col = '255,255,255') => {
        g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = w;
        g.beginPath(); g.moveTo(x0 + off, oy); g.lineTo(x1 + off, oy + H); g.stroke();
      };
      line(-4, 6, 0.55, '190,172,140');
      line(5, 7, 0.9);
      line(16, 12, 0.45);
      line(34, 16, 0.18);
    }
    // the print's panels' joints
    g.strokeStyle = 'rgba(0,28,60,0.22)'; g.lineWidth = 1.5;
    for (const u of [0.156, 0.366, 0.522, 0.63, 0.844]) { g.beginPath(); g.moveTo(u * W, oy); g.lineTo(u * W, oy + H); g.stroke(); }
  };
  sea(0, true);
  sea(H, false);
  // the lettering where the photo has it: along the beam (u), up it as a share of its depth there (f), its length as a
  // share of the beam's
  g.save();
  g.shadowColor = 'rgba(0,25,55,0.35)'; g.shadowBlur = 4;
  for (const [s, u, f, w, weight] of [['bem-vindo', 0.25, 0.64, 0.122, '700'], ['algarve', 0.49, 0.55, 0.244, '300'], ['welcome', 0.71, 0.69, 0.105, '700'], ['bienvenido', 0.85, 0.34, 0.132, '700']] as const) {
    const px = sized(g, s, w * W, BRAND, weight);
    g.save(); g.translate(u * W, (1 - f) * H); g.scale(1, beamT(0.5) / beamT(u));
    label(g, s, 0, 0, px, WHITE, BRAND, weight);
    g.restore();
  }
  g.restore();
  return tex(c, 16);
}

/** The arch posts' fronts side by side, each half 1.2 m across (its head): "algarve" up the left one, the web address
 *  up the right one. */
function postFace(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 768);
  g.fillStyle = POST_BLUE; g.fillRect(0, 0, 256, 768);
  for (const [s, cx, f, len, max] of [['algarve', 64, 0.6, 0.28, 70], ['www.visitalgarve.pt', 192, 0.45, 0.72, 54]] as const) {
    const px = Math.min(max, sized(g, s, len * 768, BRAND, '600'));
    g.save(); g.translate(cx, (1 - f) * 768); g.rotate(-Math.PI / 2);
    label(g, s, 0, 0, px, WHITE, BRAND, '600');
    g.restore();
  }
  return tex(c, 8);
}

// ------------------------------------------------------------------------------------------------ geometry
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
class Acc {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; idx: number[] = [];
  /** A flat quad a-b-c-d, counter-clockwise seen from the side it faces, a uv per corner. */
  quad(a: V3, b: V3, c: V3, d: V3, uv: number[][] = UV) {
    const k = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c, d]) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(nx, ny, nz); }
    for (const t of uv) this.uv.push(t[0], t[1]);
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** A hull from 4 corners at its foot then 4 at its head, each counter-clockwise from above; `skip` one side (0-3). */
  hull(c: V3[], skip = -1) {
    for (let i = 0; i < 4; i++) if (i !== skip) { const j = (i + 1) % 4; this.quad(c[i], c[j], c[j + 4], c[i + 4]); }
    this.quad(c[4], c[5], c[6], c[7]);
  }
  /** An upright round column, smooth-shaded. */
  tube(cx: number, cz: number, r: number, y0: number, y1: number, n = 16) {
    const k = this.pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      this.pos.push(cx + c * r, y0, cz + s * r, cx + c * r, y1, cz + s * r);
      this.nrm.push(c, 0, s, c, 0, s);
      this.uv.push(i / n, 0, i / n, 1);
    }
    for (let i = 0; i < n; i++) { const a = k + i * 2; this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  mesh(m: THREE.Material, name: string): THREE.Mesh | null {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
}

export interface A22Props { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } | null }

export function buildA22Props(cw: Road[], ground: (x: number, z: number) => number): A22Props {
  const group = new THREE.Group();
  group.name = 'a22-props';
  const face = new Acc(), steel = new Acc(), print = new Acc(), postFront = new Acc(), blue = new Acc(), white = new Acc(), col = new Acc();
  const gy = (p: V3) => ground(p[0], p[2]);

  // ---- exit 18's advance sign: three panels on three posts, 2.6 m out past the westbound hard shoulder, facing the traffic
  const s = spot(cw, -1490, -4766, true);
  if (s) {
    const lat = s.S[3] + 2.6, half = SIGN_W / 2, y0 = gy(at(s, lat, 0)) + 1.8, y1 = y0 + SIGN_H;
    const P = (l: number, y: number) => at(s, lat + l, y), B = (l: number, y: number) => at(s, lat + l, y, 0.05);
    const u1 = Math.round(SIGN_W * SK) / 1024, v0 = 1 - Math.round(SIGN_H * SK) / 1152;
    face.quad(P(-half, y0), P(half, y0), P(half, y1), P(-half, y1), [[0, v0], [u1, v0], [u1, 1], [0, 1]]);
    steel.quad(B(half, y0), B(-half, y0), B(-half, y1), B(half, y1));
    steel.quad(P(half, y0), B(half, y0), B(half, y1), P(half, y1));
    steel.quad(B(-half, y0), P(-half, y0), P(-half, y1), B(-half, y1));
    steel.quad(P(-half, y1), P(half, y1), B(half, y1), B(-half, y1));
    steel.quad(B(-half, y0), B(half, y0), P(half, y0), P(-half, y0));
    for (const l of [-1.15, 0, 1.15]) {
      const c = (dl: number, da: number, y: number) => at(s, lat + l + dl, y, 0.11 + da);
      const yb = gy(c(0, 0, 0)) - 0.4, yt = y1 - 0.05;
      const k = [c(-0.05, -0.05, yb), c(0.05, -0.05, yb), c(0.05, 0.05, yb), c(-0.05, 0.05, yb), c(-0.05, -0.05, yt), c(0.05, -0.05, yt), c(0.05, 0.05, yt), c(-0.05, 0.05, yt)];
      steel.hull(k); col.hull(k);
    }
  }

  // ---- the welcome arch across the whole motorway, in the westbound carriageway's frame (lat to its right): a post
  // 2 m past each hard shoulder, the column on the median between the carriageways' edges
  let span = 0;
  const w = spot(cw, -1384, -4776, true);
  if (w) {
    const latOf = (x: number, z: number) => (x - w.x) * w.nx + (z - w.z) * w.nz;
    const e = spot(cw, w.x - w.nx * 10, w.z - w.nz * 10, false);
    const latM = e ? (w.S[0] + latOf(e.x + e.nx * e.S[0], e.z + e.nz * e.S[0])) / 2 : w.S[0] - 0.305;
    const latE = e ? latOf(e.x + e.nx * e.S[3], e.z + e.nz * e.S[3]) : 2 * latM - w.S[3];
    const lat0 = latE - 2, lat1 = w.S[3] + 2;
    span = lat1 - lat0;
    const base = ground(w.x, w.z) + 0.04 + CLEAR;
    const yb = (u: number) => base + BOT_BOW * Math.sin(Math.PI * u), yt = (u: number) => base + END_T + TOP_BOW * Math.sin(Math.PI * u);
    const F = (l: number, y: number) => at(w, l, y, -BEAM_D / 2), K = (l: number, y: number) => at(w, l, y, BEAM_D / 2);
    const N = 40;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N, l0 = lat0 + span * u0, l1 = lat0 + span * u1;
      print.quad(F(l0, yb(u0)), F(l1, yb(u1)), F(l1, yt(u1)), F(l0, yt(u0)), [[u0, 0.5], [u1, 0.5], [u1, 1], [u0, 1]]);
      print.quad(K(l1, yb(u1)), K(l0, yb(u0)), K(l0, yt(u0)), K(l1, yt(u1)), [[1 - u1, 0], [1 - u0, 0], [1 - u0, 0.5], [1 - u1, 0.5]]);
      blue.quad(F(l1, yt(u1)), K(l1, yt(u1)), K(l0, yt(u0)), F(l0, yt(u0)));
      blue.quad(K(l1, yb(u1)), F(l1, yb(u1)), F(l0, yb(u0)), K(l0, yb(u0)));
    }
    // the posts: blades widening up to the beam's top, lettered on the side facing the westbound traffic, on white plinths
    for (const [lat, side] of [[lat0, 0], [lat1, 1]] as const) {
      const foot = gy(at(w, lat, 0)), y0 = foot + PLINTH, y1 = yt(side) + 0.12;
      const c = (l: number, y: number, a: number) => at(w, lat + l, y, a);
      const lo = [c(-POST_W0 / 2, y0, -POST_D / 2), c(POST_W0 / 2, y0, -POST_D / 2), c(POST_W0 / 2, y0, POST_D / 2), c(-POST_W0 / 2, y0, POST_D / 2)];
      const hi = [c(-POST_W1 / 2, y1, -POST_D / 2), c(POST_W1 / 2, y1, -POST_D / 2), c(POST_W1 / 2, y1, POST_D / 2), c(-POST_W1 / 2, y1, POST_D / 2)];
      const uc = side ? 0.75 : 0.25, a = (0.25 * POST_W0) / POST_W1;
      postFront.quad(lo[0], lo[1], hi[1], hi[0], [[uc - a, 0], [uc + a, 0], [uc + 0.25, 1], [uc - 0.25, 1]]);
      blue.hull([...lo, ...hi], 0);
      col.hull([...lo, ...hi]);
      const p = [c(-0.45, foot - 0.3, -0.35), c(0.45, foot - 0.3, -0.35), c(0.45, foot - 0.3, 0.35), c(-0.45, foot - 0.3, 0.35), c(-0.45, y0, -0.35), c(0.45, y0, -0.35), c(0.45, y0, 0.35), c(-0.45, y0, 0.35)];
      white.hull(p); col.hull(p);
    }
    // the white column on the median
    const uM = (latM - lat0) / span, m = at(w, latM, 0), mf = gy(m);
    white.tube(m[0], m[2], 0.22, mf - 0.2, yb(uM) + 0.1);
    const mc = (l: number, a: number, y: number) => at(w, latM + l, y, a);
    col.hull([mc(-0.2, -0.2, mf - 0.2), mc(0.2, -0.2, mf - 0.2), mc(0.2, 0.2, mf - 0.2), mc(-0.2, 0.2, mf - 0.2), mc(-0.2, -0.2, mf + 4), mc(0.2, -0.2, mf + 4), mc(0.2, 0.2, mf + 4), mc(-0.2, 0.2, mf + 4)]);
  }

  const add = (m: THREE.Mesh | null) => { if (m) group.add(m); };
  add(face.mesh(new THREE.MeshStandardMaterial({ map: signFace(), roughness: 0.4, metalness: 0 }), 'a22-sign-18'));
  add(steel.mesh(new THREE.MeshStandardMaterial({ color: 0xa9aeb0, roughness: 0.5, metalness: 0.85 }), 'a22-sign-steel'));
  if (span > 0) {
    add(print.mesh(new THREE.MeshStandardMaterial({ map: archFace(span), roughness: 0.6, metalness: 0 }), 'a22-arch'));
    add(postFront.mesh(new THREE.MeshStandardMaterial({ map: postFace(), roughness: 0.55, metalness: 0 }), 'a22-arch-posts'));
  }
  add(blue.mesh(new THREE.MeshStandardMaterial({ color: POST_BLUE, roughness: 0.55, metalness: 0.1 }), 'a22-arch-blue'));
  add(white.mesh(new THREE.MeshStandardMaterial({ color: 0xe9e8e2, roughness: 0.5, metalness: 0 }), 'a22-arch-white'));
  console.info(`[a22] exit 18 sign ${s ? 'up' : 'missing'}, arch ${span > 0 ? `${span.toFixed(1)} m across` : 'missing'}`);
  return { group, collider: col.idx.length ? { verts: Float32Array.from(col.pos), idx: Uint32Array.from(col.idx) } : null };
}

// SULDRIVE, stand automóvel: Av. Ministro Duarte Pacheco, Lote 22 r/c, Urbanização Cidade Real. This is the owner's own
// business, and the logo is used at his request.
//  - Where: the stand's own map pin (37.192745, -7.418342, from its website) falls in OSM way 1537677045, the corner
//    block of Av. Ministro Duarte Pacheco x Rua Combatentes da Grande Guerra; Diogo confirmed it (3 Dec 2026). It used
//    to sit on way 1537677059 (the rounded-prow block on Rua Dr. José Sequeira Colaço Fernandes), which was wrong.
//  - Size: the block's real footprint and LiDAR eaves (11.9 m -> ground floor + 3 storeys); no annex, no parking bays.
//  - Upper floors (from the owner's photos): peach render, white bands and cornice, balconies, roller shutters.
//  - The showroom storey has the look of the owner's reference picture: a cream fascia box carrying the navy logo
//    (the stand's own artwork, public/assets/suldrive/logo.png, from suldrive.pt), full-height glass in slim pale
//    frames, cream piers, glass doors, a glass corner entrance and a navy banner on a pole by the corner. Also the
//    flats' bronze door and the small shop with its 3 AC units.
//  - Inside: a white floor, a lit ceiling, the logo on the back walls and 5 cars (the game's own car, no badges).
//    It reads by day and glows at night.
//  - The showroom carries on to the left along Rua Combatentes da Grande Guerra into the next block, OSM way
//    1537677046: the big vehicle door, then glass. The rest of that block's ground floor is its flats' own (windows,
//    their street door). The block (G+4, LiDAR eaves 14.2 m) is drawn here too.
//  - A tall glazed storey (owner: "higher ceiling"): the first floor at 4.4 m; the storeys above share one ~2.35 m grid,
//    fitted so both blocks' eaves stay on their LiDAR heights (and their bands line up along the street).
// The roofs stay the generic LiDAR ones: buildings.ts draws only the roof of "shell" buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { World } from './data';
import type { Terrain } from './ground';
import type { Physics } from '../sim/physics';
import type RAPIER from '@dimforge/rapier3d-compat';
import { nightUniforms } from './lighting';
import { textures as kitTextures } from './landmarks/kit';
import { buildCarVisual, buildBodyGeometry, BODY_HI } from '../sim/carModel';
import { wheelPartsLite } from '../sim/car/wheel';

/** Where a car bought is left: teleport position (1 m over the road) and heading. */
export interface KerbSpot { pos: THREE.Vector3; heading: number }
/** The stand for the game side (src/game/dealership): where its door is, and a free kerb spot outside (found when
 *  asked, among the parked cars of the moment). */
export interface DealerSite { door: THREE.Vector3; kerb(): KerbSpot }
export interface Suldrive { group: THREE.Group; site: DealerSite }

const ID = 1537677045, ID_W = 1537677046;     // the corner block; the next block west on Rua Combatentes
const GF_TOP = 4.4;                            // first-floor level: the tall showroom storey
const SILL = 0.1, FAS0 = 3.25, PIER = 0.62;   // glass from a low base up to the fascia box (FAS0 .. GF_TOP)
const IN_FLOOR = 0.2, IN_CEIL = 4.15;
const LOGO_AR = 1222 / 318;                    // the logo artwork's width / height
const NAVY = '#1b2244', CREAM = '#f1ead9';

type V3 = [number, number, number];
type UV = [number, number];
interface Frame { ox: number; oz: number; nx: number; nz: number; tx: number; tz: number }
/** A facade line or arc: u along it (metres), w out of the wall (outward normal), right-handed (t, up, n). */
interface Path { L: number; curved: boolean; pt(u: number, w: number): [number, number]; nrm(u: number): [number, number] }

const linePath = (sx: number, sz: number, tx: number, tz: number, L: number): Path => ({
  L, curved: false,
  pt: (u, w) => [sx + tx * u - tz * w, sz + tz * u + tx * w],
  nrm: () => [-tz, tx],
});
const frameAt = (p: Path, u: number): Frame => {
  const [ox, oz] = p.pt(u, 0), [nx, nz] = p.nrm(u);
  return { ox, oz, nx, nz, tx: nz, tz: -nx };
};

// ---------------------------------------------------------------- geometry batching (one draw call per material)
interface Part { p: number[]; n: number[]; uv: number[] }
class Mesher {
  readonly parts = new Map<THREE.Material, Part>();
  private part(m: THREE.Material): Part {
    let e = this.parts.get(m);
    if (!e) this.parts.set(m, (e = { p: [], n: [], uv: [] }));
    return e;
  }
  /** Quad, re-wound if needed so it faces `want` (also its flat normal unless per-vertex normals are given). */
  quad(m: THREE.Material, q: V3[], uv: UV[], want: V3, ns?: V3[]) {
    const e = this.part(m);
    let [a, b, c] = q;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (nx * nx + ny * ny + nz * nz < 1e-14) {
      [a, b, c] = [q[0], q[2], q[3]];
      nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    }
    const flip = nx * want[0] + ny * want[1] + nz * want[2] < 0;
    const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    const wl = Math.hypot(want[0], want[1], want[2]) || 1;
    const fn: V3 = [want[0] / wl, want[1] / wl, want[2] / wl];
    for (const i of order) {
      e.p.push(q[i][0], q[i][1], q[i][2]);
      const nn = ns ? ns[i] : fn;
      e.n.push(nn[0], nn[1], nn[2]);
      e.uv.push(uv[i][0], uv[i][1]);
    }
  }
  tri(m: THREE.Material, t: V3[], uv: UV[], want: V3) {
    const e = this.part(m);
    const [a, b, c] = t;
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const order = nx * want[0] + ny * want[1] + nz * want[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { e.p.push(...t[i]); e.n.push(...want); e.uv.push(...uv[i]); }
  }
  geo(m: THREE.Material, src: THREE.BufferGeometry, mat: THREE.Matrix4) {
    const g = (src.index ? src.toNonIndexed() : src.clone()).applyMatrix4(mat);
    const e = this.part(m), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      e.p.push(P.getX(i), P.getY(i), P.getZ(i));
      e.n.push(N.getX(i), N.getY(i), N.getZ(i));
      e.uv.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0);
    }
  }
  build(group: THREE.Group, cast: Set<THREE.Material>): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [m, e] of this.parts) {
      if (!e.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = cast.has(m); mesh.receiveShadow = true;
      mesh.name = 'suldrive';
      group.add(mesh); out.push(mesh);
    }
    return out;
  }
}

// ---------------------------------------------------------------- textures (canvas, crisp, tiled in metres)
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function cvs(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d')! }; }
function ctex(c: HTMLCanvasElement, repeat: boolean, tile?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  if (tile) t.repeat.set(1 / tile[0], 1 / tile[1]);
  return t;
}

/** Polished light marble with soft clouds, veins and 0.6 m slab joints (tile 1.2 m). */
function marbleTex() {
  const S = 512, { c, g } = cvs(S, S), r = rng(11);
  g.fillStyle = '#e3e1dc'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 120, v = Math.round(196 + r() * 44);
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${v},${v},${v - 5},0.28)`); grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    let x = r() * S, y = r() * S;
    g.strokeStyle = `rgba(118,116,110,${0.12 + r() * 0.26})`; g.lineWidth = 0.6 + r() * 1.8;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (r() - 0.3) * 80; y += (r() - 0.5) * 55; g.lineTo(x, y); }
    g.stroke();
  }
  g.fillStyle = 'rgba(96,94,90,0.6)';
  g.fillRect(0, 0, S, 2); g.fillRect(0, S / 2 - 1, S, 2); g.fillRect(0, 0, 2, S); g.fillRect(S / 2 - 1, 0, 2, S);
  return ctex(c, true, [1.2, 1.2]);
}

/** White PVC roller shutter slats (tile 0.5 m). */
function shutterTex() {
  const W = 64, H = 256, { c, g } = cvs(W, H), n = 11;
  for (let i = 0; i < n; i++) {
    const y = (i * H) / n, h = H / n, grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, '#fbfbf9'); grd.addColorStop(0.7, '#e7e7e2'); grd.addColorStop(1, '#b9b9b2');
    g.fillStyle = grd; g.fillRect(0, y, W, h);
  }
  return ctex(c, true, [0.5, 0.5]);
}

/** Balcony railing: square balusters every 0.11 m and a bottom rail (alpha-tested, 1 m tile). */
function railTex() {
  const S = 256, { c, g } = cvs(S, S);
  g.fillStyle = '#ffffff';
  for (let x = 0; x < S; x += 28) g.fillRect(x + 11, 0, 6, S);
  g.fillRect(0, S - 30, S, 8);
  return ctex(c, true, [1, 0.96]);
}

/** Showroom floor: large pale porcelain tiles, 0.6 m (tile 1.2 m). */
function floorTex() {
  const S = 512, { c, g } = cvs(S, S), r = rng(5);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const v = Math.round(234 + r() * 12);
    g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect((i * S) / 2, (j * S) / 2, S / 2, S / 2);
  }
  g.fillStyle = '#c4c4bf';
  g.fillRect(0, 0, S, 3); g.fillRect(0, S / 2 - 1, S, 3); g.fillRect(0, 0, 3, S); g.fillRect(S / 2 - 1, 0, 3, S);
  return ctex(c, true, [1.2, 1.2]);
}

/** Ceiling emission: a 1.2 x 0.6 m LED panel every 2.4 m. */
function ceilTex() {
  const S = 256, { c, g } = cvs(S, S);
  g.fillStyle = '#262626'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#ffffff'; g.fillRect(S * 0.25, S * 0.375, S * 0.5, S * 0.25);
  return ctex(c, true, [2.4, 2.4]);
}

/** Light thrown on the pavement at night: bright at the glass, fading out over ~3 m. */
function glowTex() {
  const { c, g } = cvs(16, 256), grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
  return ctex(c, false);
}

/** Outdoor AC unit front: fan grille and side slats. */
function acTex() {
  const W = 256, H = 176, { c, g } = cvs(W, H);
  g.fillStyle = '#efefeb'; g.fillRect(0, 0, W, H);
  const cx = H * 0.55, cy = H / 2, R = H * 0.4;
  g.fillStyle = '#3c4145'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d6d6d0'; g.lineWidth = 2;
  for (let k = 1; k < 7; k++) { g.beginPath(); g.arc(cx, cy, (R * k) / 7, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
  g.fillStyle = '#c8c8c2'; for (let y = 18; y < H - 18; y += 9) g.fillRect(W * 0.72, y, W * 0.22, 3);
  return ctex(c, false);
}



// ---------------------------------------------------------------- the SULDRIVE logo (vector, drawn on canvas)
const FONT = (cap: number) => `900 ${Math.round(cap / 0.716)}px "Arial Black", "Arial Bold", Gadget, Arial, sans-serif`;

/** The road swoosh: a curved road narrowing into the distance, with its dashed centre line, plus a thin stripe. */
function drawRoad(g: CanvasRenderingContext2D, x0: number, base: number, em: number, h: number, ink: string) {
  const ribbon = (P0: number[], Q: number[], P1: number[], w0: number, w1: number, fill: string) => {
    const pt = (s: number) => [(1 - s) * (1 - s) * P0[0] + 2 * (1 - s) * s * Q[0] + s * s * P1[0], (1 - s) * (1 - s) * P0[1] + 2 * (1 - s) * s * Q[1] + s * s * P1[1]];
    const L: number[][] = [], R: number[][] = [];
    for (let i = 0; i <= 48; i++) {
      const s = i / 48, [x, y] = pt(s), [xa, ya] = pt(Math.max(0, s - 0.01)), [xb, yb] = pt(Math.min(1, s + 0.01));
      const tl = Math.hypot(xb - xa, yb - ya) || 1, tx = (xb - xa) / tl, ty = (yb - ya) / tl, w = (w0 + (w1 - w0) * s) / 2;
      L.push([x - ty * w, y + tx * w]); R.push([x + ty * w, y - tx * w]);
    }
    g.fillStyle = fill; g.beginPath();
    L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath(); g.fill();
    return pt;
  };
  const P0 = [x0 + 0.18 * em, base + 0.03 * h], Q = [x0 + 1.22 * em, base - 0.52 * h], P1 = [x0 + 0.5 * em, base - 1.42 * h];
  const road = ribbon(P0, Q, P1, 0.74 * h, 0.07 * h, ink);
  ribbon([P0[0] + 0.5 * em, P0[1]], [Q[0] + 0.42 * em, Q[1] - 0.02 * h], [P1[0] + 0.2 * em, P1[1] + 0.02 * h], 0.16 * h, 0.025 * h, ink);
  // dashed centre line, shrinking with distance
  g.strokeStyle = '#ffffff'; g.lineCap = 'butt';
  for (let s = 0.05; s < 0.86;) {
    const len = 0.1 * (1 - s * 0.65), gap = 0.07 * (1 - s * 0.65);
    const [xa, ya] = road(s), [xb, yb] = road(Math.min(0.9, s + len));
    g.lineWidth = Math.max(1.5, 0.085 * h * (1 - s * 0.85));
    g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
    s += len + gap;
  }
}

/** "SULDRIVE" in heavy black capitals, the V drawn as a check-mark tick, the road swoosh to its left. */
function drawLogo(g: CanvasRenderingContext2D, cx: number, cy: number, capH: number, maxW: number, ink = '#111214') {
  const layout = (h: number) => {
    g.font = FONT(h);
    const wA = g.measureText('SULDRI').width, wE = g.measureText('E').width;
    const em = 1.25 * h, gap = 0.3 * h, wV = 1.02 * h, sp = 0.06 * h;
    return { h, wA, wE, em, gap, wV, sp, total: em + gap + wA + sp + wV + sp + wE };
  };
  let L = layout(capH);
  if (L.total > maxW) L = layout((capH * maxW) / L.total);
  const h = L.h, x0 = cx - L.total / 2, base = cy + h * 0.62;
  drawRoad(g, x0, base, L.em, h, ink);
  g.font = FONT(h); g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const xt = x0 + L.em + L.gap;
  g.fillText('SULDRI', xt, base);
  const xv = xt + L.wA + L.sp, sw = 0.27 * h;
  g.save(); g.strokeStyle = ink; g.lineWidth = sw; g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(xv + 0.04 * L.wV, base - 0.62 * h); g.lineTo(xv + 0.4 * L.wV, base - 0.5 * sw); g.lineTo(xv + 1.02 * L.wV, base - 1.24 * h); g.stroke();
  g.restore();
  g.fillText('E', xv + L.wV + L.sp, base);
}

/** The logo in one ink on a clear canvas: the stand's own artwork, or the drawn one above if it didn't load. */
function logoInk(img: HTMLImageElement | null, ink: string, w = 1222, h = 318): HTMLCanvasElement {
  const { c, g } = cvs(w, h);
  if (img) {
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = ink; g.fillRect(0, 0, w, h);
  } else drawLogo(g, w / 2, h / 2, h * 0.5, w * 0.94, ink);
  return c;
}

/** The fascia's logo decal: navy on clear. */
function logoTex(img: HTMLImageElement | null) { return ctex(logoInk(img, NAVY), false); }

/** The logo panel on the showroom's back walls: navy on white. */
function signTex(img: HTMLImageElement | null) {
  const W = 1024, H = 288, { c, g } = cvs(W, H), lw = W * 0.86, lh = lw / LOGO_AR;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.drawImage(logoInk(img, NAVY), (W - lw) / 2, (H - lh) / 2, lw, lh);
  return ctex(c, false);
}

/** The street banner: navy cloth with a cream hem line, the logo in cream reading upwards (the road at the foot). */
function bannerTex(img: HTMLImageElement | null) {
  const W = 256, H = 1024, { c, g } = cvs(W, H), lw = H * 0.8, lh = lw / LOGO_AR;
  g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(241,234,217,0.55)'; g.lineWidth = 3; g.strokeRect(9, 9, W - 18, H - 18);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2);
  g.drawImage(logoInk(img, CREAM), -lw / 2, -lh / 2, lw, lh);
  g.restore();
  return ctex(c, false);
}

// ---------------------------------------------------------------- the building
export async function buildSuldrive(world: World, terrain: Terrain, phys: Physics): Promise<Suldrive | null> {
  const bld = world.buildings.find((x) => x.id === ID);
  if (!bld || bld.pts.length !== 12) { console.warn('suldrive: OSM way', ID, 'not as expected, keeping the generic building'); return null; }
  const at = (i: number) => new THREE.Vector2(bld.pts[i * 2], bld.pts[i * 2 + 1]);
  if (at(2).distanceTo(new THREE.Vector2(-236.0, 198.2)) > 1 || at(4).distanceTo(new THREE.Vector2(-232.6, 220.4)) > 1) {
    console.warn('suldrive: footprint moved, keeping the generic building'); return null;
  }
  // The next block west (the showroom's left part): OSM way 1537677046, sharing the party wall P0-P5.
  const bW = world.buildings.find((x) => x.id === ID_W);
  if (!bW || bW.pts.length !== 8 || new THREE.Vector2(bW.pts[4], bW.pts[5]).distanceTo(new THREE.Vector2(-260.0, 227.8)) > 1) {
    console.warn('suldrive: OSM way', ID_W, 'not as expected, keeping the generic buildings'); return null;
  }
  const W1 = new THREE.Vector2(bW.pts[4], bW.pts[5]), W2 = new THREE.Vector2(bW.pts[6], bW.pts[7]);   // front west end, back west end
  let wallH = 11.9, wallHW = 14.2;
  try {
    const r = await fetch('/world/heights.json');
    if (r.ok) {
      const h = (await r.json()) as Record<string, [number, number]>;
      if (h[ID]?.[0] > 8) wallH = h[ID][0];
      if (h[ID_W]?.[0] > 8) wallHW = h[ID_W][0];
    }
  } catch { /* keep the measured defaults */ }
  const logoImg = await new THREE.ImageLoader().loadAsync('/assets/suldrive/logo.png').catch(() => null);

  // Same ground as buildings.ts (each block's lowest corner) so the generic roofs sit exactly on these walls; the
  // ground floor of both is drawn from the lower one, and each block's eaves are measured from that.
  const ground = (b: typeof bld) => { let m = Infinity; for (let i = 0; i < b.pts.length / 2; i++) m = Math.min(m, terrain.heightAt(b.pts[i * 2], b.pts[i * 2 + 1])); return Math.max(-0.5, m); };
  const gC = ground(bld), gW = ground(bW), g = Math.min(gC, gW);
  const eavesC = gC - g + wallH, eavesW = gW - g + wallHW;
  // Storeys over the showroom, one per OSM level above the ground floor, filling up to each block's own eaves.
  const storeys = (lv: number, eaves: number, fallback: number) => {
    const n = lv >= 2 && lv <= 8 ? lv - 1 : fallback, fh = (eaves - GF_TOP - 0.45) / n;
    return { fh, fl: Array.from({ length: n }, (_, i) => GF_TOP + i * fh) };
  };
  const SC = storeys(bld.levels, eavesC, 3), SW = storeys(bW.levels, eavesW, 4);

  // ---- materials
  const plaster = kitTextures().plaster.clone(); plaster.repeat.set(1 / 1.2, 1 / 1.2); plaster.needsUpdate = true;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const render = std({ color: '#eaa98b', map: plaster, roughness: 0.92 });
  const white = std({ color: '#f3f1ec', roughness: 0.55 });
  const marble = std({ map: marbleTex(), roughness: 0.3 });
  const cream = std({ color: '#e3d6b8', roughness: 0.62 });                                    // pier cladding
  const fascia = std({ color: '#ecdfc0', roughness: 0.5, emissive: '#fff1d6', emissiveIntensity: 0 });
  const frame = std({ color: '#eee8da', roughness: 0.32, metalness: 0.3 });                    // slim pale frames
  const logoMat = std({ map: logoTex(logoImg), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const bannerMat = std({ map: bannerTex(logoImg), roughness: 0.85 });
  const metal = std({ color: '#b9bec2', roughness: 0.32, metalness: 0.85 });
  const glassDark = std({ color: '#26303a', roughness: 0.06, metalness: 0.7 });
  const glassLit = std({ color: '#26303a', roughness: 0.06, metalness: 0.7, emissive: '#ffcf8c', emissiveIntensity: 0 });
  const shutter = std({ map: shutterTex(), roughness: 0.5 });
  const rail = std({ color: '#151617', map: railTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.5 });
  const railSolid = std({ color: '#151617', roughness: 0.45, metalness: 0.5 });
  const bronze = railSolid;   // the flats' door, the desk top, the banner pole: same dark metal
  const showGlass = std({ color: '#d4e2e8', transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.2, depthWrite: false });
  const inFloor = std({ map: floorTex(), roughness: 0.14, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const inWall = std({ color: '#f4f4f1', roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 0.35 });
  const ceilMap = ceilTex();
  const ceil = std({ color: '#f2f2f0', roughness: 0.9, emissive: '#ffffff', emissiveMap: ceilMap, emissiveIntensity: 1 });
  const signMap = signTex(logoImg);
  const sign = std({ map: signMap, roughness: 0.5, emissive: '#ffffff', emissiveMap: signMap, emissiveIntensity: 0.3 });
  const acFront = std({ map: acTex(), roughness: 0.6 });
  const glow = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#fff0d6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // Shadow casters: the walls, cornices/balconies, railings and the fascia box. The piers sit nearly flush, and the
  // plinth, frames and small metal parts throw nothing visible, so they skip the shadow passes (fewer draw calls).
  const cast = new Set<THREE.Material>([render, white, railSolid, rail, fascia]);

  const M = new Mesher();
  const colV: number[] = [], colI: number[] = [];
  const colQuad = (q: V3[]) => { const i = colV.length / 3; for (const p of q) colV.push(...p); colI.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const P3 = (p: Path, u: number, v: number, w: number): V3 => { const [x, z] = p.pt(u, w); return [x, g + v, z]; };
  const L3 = (f: Frame, lu: number, v: number, w: number): V3 => [f.ox + f.tx * lu + f.nx * w, g + v, f.oz + f.tz * lu + f.nz * w];
  const segs = (p: Path, u0: number, u1: number) => (p.curved ? Math.max(1, Math.ceil((u1 - u0) / 0.5)) : 1);

  /** Vertical surface along a path at offset w, facing out (sgn 1) or in (-1); uvf maps (u, v) to texture coords. */
  const strip = (m: THREE.Material, p: Path, u0: number, u1: number, v0: number, v1: number, w: number, sgn = 1, uvf?: (u: number, v: number) => UV) => {
    const k = segs(p, u0, u1), f = uvf ?? ((u: number, v: number): UV => [u, v]);
    for (let i = 0; i < k; i++) {
      const ua = u0 + ((u1 - u0) * i) / k, ub = u0 + ((u1 - u0) * (i + 1)) / k;
      const na = p.nrm(ua), nb = p.nrm(ub), NA: V3 = [na[0] * sgn, 0, na[1] * sgn], NB: V3 = [nb[0] * sgn, 0, nb[1] * sgn];
      M.quad(m, [P3(p, ua, v0, w), P3(p, ub, v0, w), P3(p, ub, v1, w), P3(p, ua, v1, w)], [f(ua, v0), f(ub, v0), f(ub, v1), f(ua, v1)],
        [(NA[0] + NB[0]) / 2, 0, (NA[2] + NB[2]) / 2], [NA, NB, NB, NA]);
    }
  };
  /** Horizontal surface along a path between offsets w0..w1, facing up (1) or down (-1). */
  const hband = (m: THREE.Material, p: Path, u0: number, u1: number, v: number, w0: number, w1: number, up: number) => {
    const k = segs(p, u0, u1);
    for (let i = 0; i < k; i++) {
      const ua = u0 + ((u1 - u0) * i) / k, ub = u0 + ((u1 - u0) * (i + 1)) / k;
      M.quad(m, [P3(p, ua, v, w0), P3(p, ub, v, w0), P3(p, ub, v, w1), P3(p, ua, v, w1)], [[ua, w0], [ub, w0], [ub, w1], [ua, w1]], [0, up, 0]);
    }
  };
  /** An extruded band along a path (cornice, plinth, fascia, balcony slab): front, top, bottom, end caps. */
  const ledge = (m: THREE.Material, p: Path, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, caps = true) => {
    strip(m, p, u0, u1, v0, v1, w1, 1);
    hband(m, p, u0, u1, v1, w0, w1, 1);
    hband(m, p, u0, u1, v0, w0, w1, -1);
    if (caps) for (const [u, s] of [[u0, -1], [u1, 1]]) {
      const f = frameAt(p, u);
      M.quad(m, [P3(p, u, v0, w0), P3(p, u, v0, w1), P3(p, u, v1, w1), P3(p, u, v1, w0)], [[w0, v0], [w1, v0], [w1, v1], [w0, v1]], [f.tx * s, 0, f.tz * s]);
    }
  };
  /** Box in the local frame f (flat, tangent to the path there). */
  const fbox = (m: THREE.Material, f: Frame, lu0: number, lu1: number, v0: number, v1: number, w0: number, w1: number, back = false) => {
    const N: V3 = [f.nx, 0, f.nz], T: V3 = [f.tx, 0, f.tz];
    M.quad(m, [L3(f, lu0, v0, w1), L3(f, lu1, v0, w1), L3(f, lu1, v1, w1), L3(f, lu0, v1, w1)], [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], N);
    if (back) M.quad(m, [L3(f, lu0, v0, w0), L3(f, lu1, v0, w0), L3(f, lu1, v1, w0), L3(f, lu0, v1, w0)], [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], [-N[0], 0, -N[2]]);
    M.quad(m, [L3(f, lu0, v1, w0), L3(f, lu1, v1, w0), L3(f, lu1, v1, w1), L3(f, lu0, v1, w1)], [[lu0, w0], [lu1, w0], [lu1, w1], [lu0, w1]], [0, 1, 0]);
    M.quad(m, [L3(f, lu0, v0, w0), L3(f, lu1, v0, w0), L3(f, lu1, v0, w1), L3(f, lu0, v0, w1)], [[lu0, w0], [lu1, w0], [lu1, w1], [lu0, w1]], [0, -1, 0]);
    for (const [lu, s] of [[lu0, -1], [lu1, 1]]) {
      M.quad(m, [L3(f, lu, v0, w0), L3(f, lu, v0, w1), L3(f, lu, v1, w1), L3(f, lu, v1, w0)], [[w0, v0], [w1, v0], [w1, v1], [w0, v1]], [T[0] * s, 0, T[2] * s]);
    }
  };
  const box = (m: THREE.Material, p: Path, uc: number, du: number, v0: number, v1: number, w0: number, w1: number, back = false) =>
    fbox(m, frameAt(p, uc), -du / 2, du / 2, v0, v1, w0, w1, back);
  /** Flat quad in the local frame, facing out (or in). */
  const fquad = (m: THREE.Material, f: Frame, lu0: number, lu1: number, v0: number, v1: number, w: number, uv?: UV[], sgn = 1) =>
    M.quad(m, [L3(f, lu0, v0, w), L3(f, lu1, v0, w), L3(f, lu1, v1, w), L3(f, lu0, v1, w)], uv ?? [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], [f.nx * sgn, 0, f.nz * sgn]);
  const r = rng(ID);

  // ---- outline: OSM way 1537677045, the corner block of Av. Ministro Duarte Pacheco x Rua Combatentes da Grande Guerra.
  // OSM order: P0 / P1 the back (party walls with 1537677046 and 1537677044), P2 the avenue front's north end, P3 / P4 the
  // cut corner facing the junction, P5 the side street front's west end.
  const P = [0, 1, 2, 3, 4, 5].map(at), ring = P;
  const cen = P.reduce((acc, q) => acc.add(q), new THREE.Vector2()).multiplyScalar(1 / P.length);
  const ringW = [P[0], P[5], W1, W2];                       // the west block, counter-clockwise like OSM
  const cenW = ringW.reduce((acc, q) => acc.clone().add(q), new THREE.Vector2()).multiplyScalar(1 / 4);
  const ringAll = [P[0], P[1], P[2], P[3], P[4], P[5], W1, W2];   // the showroom floor: both blocks, party wall gone
  /** Straight wall a -> b with its normal pointing away from the block centred at c (u runs a -> b). */
  const out = (a: THREE.Vector2, b: THREE.Vector2, c = cen): Path => {
    for (const [p0, p1] of [[a, b], [b, a]]) {
      const L = p0.distanceTo(p1), p = linePath(p0.x, p0.y, (p1.x - p0.x) / L, (p1.y - p0.y) / L, L);
      const [x0, z0] = p.pt(L / 2, 0), [nx, nz] = p.nrm(0);
      if (nx * (x0 - c.x) + nz * (z0 - c.y) > 0) return p;
    }
    throw new Error('suldrive: degenerate wall');
  };
  const east = out(P[3], P[2]);    // the avenue front, u from the corner north to the party wall
  const cut = out(P[4], P[3]);     // the cut corner
  const south = out(P[5], P[4]);   // the side street front, u from the party wall east to the corner
  const southW = out(W1, P[5], cenW);   // the west block's front on the side street, u from its west end (the big door)
  const backW = out(W2, P[0], cenW);    // its back over the yard
  const partyW = out(W1, W2, cenW);     // its party wall with the next block (1537677047)
  // The ground floor is the showroom: OSM shop nodes inside it are stale.
  for (let i = world.shops.length - 1; i >= 0; i--) {
    const s = world.shops[i];
    if (insideRing(s.x, s.z, ringAll)) { console.info('suldrive: stale shop node dropped', s.kind, s.name); world.shops.splice(i, 1); }
  }

  // ================================================================ ground floor (the showroom)
  // The owner's reference picture: a cream fascia box with the navy logos over full-height glass in slim pale frames,
  // cream piers, glass doors, the cars on show in plain view.
  type Kind = 'show' | 'shop' | 'door' | 'corner' | 'entry' | 'big';
  interface Bay { u0: number; u1: number; k: Kind; ac?: boolean }
  /** Glass from v0 up to the fascia in a slim pale frame (sill and head rails, jambs). */
  const glazing = (p: Path, oa: number, ob: number, v0: number) => {
    strip(showGlass, p, oa, ob, v0, FAS0, -0.06);
    ledge(frame, p, oa, ob, v0, v0 + 0.05, -0.085, -0.035, false);
    ledge(frame, p, oa, ob, FAS0 - 0.05, FAS0, -0.085, -0.035, false);
    box(frame, p, oa + 0.025, 0.05, v0, FAS0, -0.085, -0.035);
    box(frame, p, ob - 0.025, 0.05, v0, FAS0, -0.085, -0.035);
  };
  /** Slim mullions splitting oa..ob into ~1.6 m panes. */
  const mullions = (p: Path, oa: number, ob: number, v0: number) => {
    const n = Math.max(1, Math.round((ob - oa) / 1.6));
    for (let i = 1; i < n; i++) box(frame, p, oa + ((ob - oa) * i) / n, 0.045, v0, FAS0, -0.085, -0.035);
  };
  /** Showroom window: full-height glass on a low stone base. */
  const showWindow = (p: Path, oa: number, ob: number) => {
    ledge(marble, p, oa, ob, -0.4, SILL, -0.1, 0.05, false);
    glazing(p, oa, ob, SILL);
    mullions(p, oa, ob, SILL);
  };
  /** Glass door(s) in the glass wall: door frame and transom rail, long push bars, glass side lights. */
  const glassDoor = (p: Path, oa: number, ob: number, leaves: 1 | 2) => {
    const uc = (oa + ob) / 2, dw = Math.min(leaves * 1.0, ob - oa - 0.4), DT = 2.55;
    ledge(marble, p, oa, ob, -0.4, 0.04, -0.12, 0.06, false);                                   // flush threshold
    glazing(p, oa, ob, 0.04);
    for (const s of [-1, 1]) box(frame, p, uc + s * (dw / 2 + 0.03), 0.06, 0.04, FAS0, -0.09, -0.03);   // door jambs
    mullions(p, oa, uc - dw / 2 - 0.06, 0.04);
    mullions(p, uc + dw / 2 + 0.06, ob, 0.04);
    ledge(frame, p, uc - dw / 2, uc + dw / 2, DT, DT + 0.06, -0.09, -0.03, false);             // transom rail
    if (leaves === 2) box(frame, p, uc, 0.05, 0.04, DT, -0.09, -0.03);
    for (const x of leaves === 2 ? [uc - 0.13, uc + 0.13] : [uc + dw / 2 - 0.16]) box(metal, p, x, 0.035, 0.75, 1.95, -0.02, 0.05);   // push bars
  };
  /** The flats' street door (dark bronze, glazed, with a transom light). */
  const entryDoor = (p: Path, oa: number, ob: number) => {
    const uc = (oa + ob) / 2, f = frameAt(p, uc), h = 0.6, dt = 2.45, tr = FAS0 - 0.05;        // door, transom light top
    ledge(marble, p, oa, ob, -0.4, 0.06, -0.12, 0.13, false);
    strip(render, p, oa, uc - h - 0.08, 0.06, FAS0, -0.03);
    strip(render, p, uc + h + 0.08, ob, 0.06, FAS0, -0.03);
    fbox(white, f, -h - 0.08, h + 0.08, dt, dt + 0.07, -0.05, 0.03);
    fbox(white, f, -h - 0.08, -h, 0.06, tr, -0.05, 0.03); fbox(white, f, h, h + 0.08, 0.06, tr, -0.05, 0.03);
    fbox(white, f, -h - 0.08, h + 0.08, tr - 0.06, tr, -0.05, 0.03);
    fquad(render, f, -h - 0.08, h + 0.08, tr, FAS0, -0.03);
    fquad(glassDark, f, -h, h, dt + 0.07, tr - 0.06, -0.035);
    fbox(bronze, f, -h, h, 0.06, dt, -0.07, -0.04);
    fquad(glassDark, f, -h + 0.12, h - 0.12, 0.9, dt - 0.15, -0.035);
    fbox(metal, f, h - 0.2, h - 0.17, 0.95, 1.35, -0.04, 0.02);
  };
  /** The big vehicle door: a glazed sectional door (pale rails, clear panels, a solid bottom panel) from the
   *  pavement up to the fascia, no plinth, so cars drive in and out. */
  const bigDoor = (p: Path, oa: number, ob: number) => {
    const top = FAS0 - 0.05;
    ledge(marble, p, oa, ob, -0.4, 0.04, -0.14, 0.06, false);                                  // flush threshold
    strip(showGlass, p, oa, ob, 0.62, top, -0.07);
    strip(frame, p, oa + 0.06, ob - 0.06, 0.04, 0.62, -0.06);                                 // solid bottom section
    for (let i = 0; i <= 5; i++) {                                                             // section rails
      const v = 0.62 + ((top - 0.62) * i) / 5;
      ledge(frame, p, oa, ob, v - 0.03, v + 0.03, -0.09, -0.04, false);
    }
    for (const u of [oa + 0.05, ob - 0.05]) box(frame, p, u, 0.1, 0.04, FAS0, -0.1, -0.02);   // guides
    for (let k = 1; k < 4; k++) box(frame, p, oa + ((ob - oa) * k) / 4, 0.045, 0.62, top, -0.085, -0.05);
    box(metal, p, (oa + ob) / 2, 0.5, 0.95, 1.0, -0.05, 0.0);                                  // handle bar
    ledge(frame, p, oa, ob, top, FAS0, -0.08, -0.01, false);
  };
  /** One run of the showroom front: the fascia box over it, cream piers, then each bay. */
  const groundFloor = (p: Path, bays: Bay[], piers: [boolean, boolean]) => {
    const u0 = bays[0].u0, u1 = bays[bays.length - 1].u1;
    ledge(fascia, p, u0, u1, FAS0, GF_TOP - 0.02, -0.34, 0.16, true);
    const bounds = [u0, ...bays.map((b) => b.u1)];
    bounds.forEach((u, i) => {
      const first = i === 0, last = i === bounds.length - 1;
      if ((first && !piers[0]) || (last && !piers[1])) return;
      const uc = first ? u + PIER / 2 : last ? u - PIER / 2 : u;
      box(cream, p, uc, PIER, -0.4, FAS0, -0.32, 0.06);
      box(marble, p, uc, PIER + 0.02, -0.4, SILL, -0.12, 0.075);
    });
    bays.forEach((bay, i) => {
      const oa = bay.u0 + (i === 0 ? (piers[0] ? PIER : 0) : PIER / 2);
      const ob = bay.u1 - (i === bays.length - 1 ? (piers[1] ? PIER : 0) : PIER / 2);
      if (bay.k === 'show' || bay.k === 'shop') showWindow(p, oa, ob);
      else if (bay.k === 'door' || bay.k === 'corner') glassDoor(p, oa, ob, 2);
      else if (bay.k === 'big') bigDoor(p, oa, ob);
      else entryDoor(p, oa, ob);
      if (bay.ac) {                                                                              // the three AC units
        const f = frameAt(p, (oa + ob) / 2);
        for (const lu of [-1.32, -0.42, 0.48]) {
          fbox(white, f, lu, lu + 0.82, GF_TOP + 0.1, GF_TOP + 0.64, 0, 0.29);
          fquad(acFront, f, lu + 0.02, lu + 0.8, GF_TOP + 0.12, GF_TOP + 0.62, 0.292, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
      }
    });
  };
  /** The navy logos along the fascia over a showroom stretch a..b: one per ~6.5 m, centred in its share. */
  const logos = (p: Path, a: number, b: number) => {
    const n = Math.max(1, Math.round((b - a) / 6.5)), lw = Math.min(3.4, (b - a) / n - 0.7), lh = lw / LOGO_AR;
    const vc = (FAS0 + GF_TOP - 0.02) / 2;
    for (let i = 0; i < n; i++) {
      const f = frameAt(p, a + ((i + 0.5) * (b - a)) / n);
      fquad(logoMat, f, -lw / 2, lw / 2, vc - lh / 2, vc + lh / 2, 0.165, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };
  const evenBays = (u0: number, u1: number, kinds: Kind[]): Bay[] => kinds.map((k, i) => ({ u0: u0 + ((u1 - u0) * i) / kinds.length, u1: u0 + ((u1 - u0) * (i + 1)) / kinds.length, k }));

  // Avenue front from the corner: two showroom windows, the glass doors, a window, then the flats' door and the small
  // shop at the party wall (AC units over it). Side street: showroom, doors, showroom. The cut corner: the entrance.
  const eastBays = evenBays(0, east.L, ['show', 'show', 'door', 'show', 'entry', 'shop']);
  eastBays[5].ac = true;
  groundFloor(east, eastBays, [true, true]);
  groundFloor(cut, [{ u0: 0, u1: cut.L, k: 'corner' }], [false, false]);
  groundFloor(south, evenBays(0, south.L, ['show', 'door', 'show']), [true, true]);
  // ...and on to the left into the west block: the big vehicle door (its east end shares the corner block's pier).
  // West of the big door the ground floor is the flats' own (below).
  const BIG = 5.0, uCut = southW.L - BIG;
  groundFloor(southW, [{ u0: uCut, u1: southW.L, k: 'big' }], [true, false]);
  logos(east, 0, eastBays[3].u1);
  logos(cut, 0, cut.L);
  logos(south, 0, south.L);
  logos(southW, uCut, southW.L);
  const floors = SC.fl;
  // ================================================================ upper floors
  const shutterK = () => { const x = r(); return x < 0.3 ? 0 : x < 0.55 ? 0.18 : x < 0.8 ? 0.45 : 0.85; };
  /** Window or balcony door in the local frame at u: surround, glass, mullion, sill, shutter box, roller shutter. */
  const opening = (p: Path, uc: number, F: number, door: boolean, fh: number) => {
    // head 0.35 m under the next floor (shutter box included), so it fits the storey height
    const f = frameAt(p, uc), h = door ? 0.66 : 0.6, v1 = F + fh - 0.35, v0 = door ? F + 0.06 : Math.min(F + 0.9, v1 - 1.0);
    const lit = r() < 0.38, k = shutterK();
    fquad(lit ? glassLit : glassDark, f, -h, h, v0, v1, 0.012);
    fbox(white, f, -h - 0.09, -h, v0, v1, -0.06, 0.055); fbox(white, f, h, h + 0.09, v0, v1, -0.06, 0.055);
    fbox(white, f, -h - 0.09, h + 0.09, v1, v1 + 0.24, -0.06, 0.075);                         // shutter box
    if (!door) fbox(white, f, -h - 0.12, h + 0.12, v0 - 0.06, v0, -0.06, 0.08);               // sill
    fbox(white, f, -0.025, 0.025, v0, v1, 0.012, 0.04);                                        // mullion
    if (k > 0) fquad(shutter, f, -h, h, v1 - (v1 - v0) * k, v1, 0.035, [[-h, v1 - (v1 - v0) * k], [h, v1 - (v1 - v0) * k], [h, v1], [-h, v1]]);
  };
  const balcony = (p: Path, uc: number, F: number) => {
    const f = frameAt(p, uc), h = 1.0, d = 0.92;
    fbox(white, f, -h, h, F - 0.13, F + 0.04, -0.05, d, false);
    fquad(rail, f, -h + 0.02, h - 0.02, F + 0.04, F + 1.0, d - 0.03, [[-h, 0], [h, 0], [h, 1], [-h, 1]]);
    for (const s of [-1, 1]) {
      const lu = s * (h - 0.02);
      M.quad(rail, [L3(f, lu, F + 0.04, 0), L3(f, lu, F + 0.04, d - 0.03), L3(f, lu, F + 1.0, d - 0.03), L3(f, lu, F + 1.0, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], [f.tx * s, 0, f.tz * s]);
      fbox(railSolid, f, lu - 0.025, lu + 0.025, F + 0.99, F + 1.04, 0, d);
    }
    fbox(railSolid, f, -h, h, F + 0.99, F + 1.04, d - 0.06, d);
  };
  const upper = (p: Path, u0: number, u1: number, kinds: ('W' | 'B')[], S: { fh: number; fl: number[] }, ownBalconies = true) => {
    const bw = (u1 - u0) / kinds.length;
    for (const F of S.fl) kinds.forEach((k, i) => {
      const uc = u0 + (i + 0.5) * bw;
      opening(p, uc, F, k === 'B', S.fh);
      if (k === 'B' && ownBalconies) balcony(p, uc, F);
    });
  };
  const bands = (p: Path, u0: number, u1: number, top: number, fl: number[]) => {
    for (const F of fl.slice(1)) if (F < top - 1) ledge(white, p, u0, u1, F - 0.1, F + 0.08, -0.02, 0.035, true);
    ledge(white, p, u0, u1, top - 0.34, top, -0.05, 0.34, true);                               // cornice under the eaves
  };

  for (const [pa, kinds] of [[east, ['W', 'B', 'W', 'W', 'B', 'W']], [south, ['W', 'B', 'W']], [cut, ['B']]] as [Path, ('W' | 'B')[]][]) {
    strip(render, pa, 0, pa.L, GF_TOP, eavesC, 0);
    upper(pa, 0, pa.L, kinds, SC);
    bands(pa, 0, pa.L, eavesC, SC.fl);
  }
  // back: the west face over the yard (windows above the ground floor), the north party wall (plain render)
  const back = out(P[0], P[1]);
  strip(render, back, 0, back.L, -0.4, eavesC, 0);
  for (const F of floors) for (let k = 0; k < 3; k++) opening(back, (back.L * (k + 0.5)) / 3, F, false, SC.fh);
  ledge(white, back, 0, back.L, eavesC - 0.34, eavesC, -0.05, 0.34, true);
  { const pw = out(P[1], P[2]); strip(render, pw, 0, pw.L, -0.4, eavesC, 0); }

  // the west block: one storey more (G+4), same peach facade over the glass, windows over the yard behind
  strip(render, southW, 0, southW.L, GF_TOP, eavesW, 0);
  upper(southW, 0, southW.L, ['W', 'B', 'W', 'W', 'B', 'W'], SW);
  bands(southW, 0, southW.L, eavesW, SW.fl);
  strip(render, backW, 0, backW.L, -0.4, eavesW, 0);
  for (const F of SW.fl) for (let k = 0; k < 5; k++) opening(backW, (backW.L * (k + 0.5)) / 5, F, false, SW.fh);
  ledge(white, backW, 0, backW.L, eavesW - 0.34, eavesW, -0.05, 0.34, true);
  strip(render, partyW, 0, partyW.L, -0.4, eavesW, 0);
  { const pw = out(P[0], P[5], cenW); strip(render, pw, 0, pw.L, eavesC - 0.4, eavesW, 0); }   // above the corner block
  // ...and its ground floor west of the big door, the flats' own: render on a stone plinth, two windows, their door
  {
    const bw = uCut / 3;
    for (const i of [0, 2]) {
      const a = i * bw, b = a + bw;
      strip(render, southW, a, b, -0.4, GF_TOP, 0);
      ledge(marble, southW, a, b, -0.4, 0.45, -0.02, 0.04, i === 0);
      opening(southW, (a + b) / 2, 0, false, 3.05);
    }
    entryDoor(southW, bw, 2 * bw);
    strip(render, southW, bw, 2 * bw, FAS0, GF_TOP, 0);
    ledge(white, southW, 0, uCut, GF_TOP - 0.1, GF_TOP + 0.08, -0.02, 0.035, true);           // first-floor band
  }

  /** Flat polygon (floor, ceiling, roof) at height v facing up/down; optionally solid. */
  const poly = (m: THREE.Material, pts: THREE.Vector2[], v: number, up: number, solid = false) => {
    const tris = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const t of tris) {
      const q = t.map((i): V3 => [pts[i].x, g + v, pts[i].y]);
      M.tri(m, q, t.map((i): UV => [pts[i].x, pts[i].y]), [0, up, 0]);
      if (solid) { const i0 = colV.length / 3; for (const p of q) colV.push(...p); colI.push(i0, i0 + 1, i0 + 2); }
    }
  };

  // ================================================================ interior (the showroom; the shop unit walled off)
  // One floor through the corner block and the east part of the west block (the party wall is open at showroom
  // level), closed by a partition across the west block where the flats' ground floor begins.
  const tCut = uCut / southW.L;
  const cutF = new THREE.Vector2().lerpVectors(W1, P[5], tCut), cutB = new THREE.Vector2().lerpVectors(W2, P[0], tCut);
  const ringShow = [P[0], P[1], P[2], P[3], P[4], P[5], cutF, cutB];
  poly(inFloor, ringShow, IN_FLOOR, 1);
  poly(ceil, ringShow, IN_CEIL, -1);
  for (const pw of [out(P[0], P[1]), out(P[1], P[2])]) strip(inWall, pw, 0, pw.L, IN_FLOOR, IN_CEIL, -0.08, -1);
  // the showroom's stretch of the west block's back wall, cutB..P0 (out() may run backW either way)
  const [bx0, bz0] = backW.pt(0, 0), bA = Math.hypot(cutB.x - bx0, cutB.y - bz0), bB = Math.hypot(P[0].x - bx0, P[0].y - bz0);
  const bU0 = Math.min(bA, bB), bU1 = Math.max(bA, bB);
  strip(inWall, backW, bU0, bU1, IN_FLOOR, IN_CEIL, -0.08, -1);
  { const pw = out(cutF, cutB, cen); strip(inWall, pw, 0, pw.L, IN_FLOOR, IN_CEIL, -0.08, -1); }
  {
    const u = eastBays[4].u0, [nx, nz] = east.nrm(u);
    let d = 0.4; for (; d < 30; d += 0.1) { const [x, z] = east.pt(u, -d); if (!insideRing(x, z, ring)) break; }
    const [sx, sz] = east.pt(u, -0.36), len = d - 0.36 - 0.1;
    const pw = linePath(sx, sz, -nx, -nz, len);
    strip(inWall, pw, 0, pw.L, IN_FLOOR, IN_CEIL, 0.05, 1);
    strip(inWall, pw, 0, pw.L, IN_FLOOR, IN_CEIL, -0.05, -1);
  }
  // the logo on the back walls facing each glass front, and a reception desk
  for (const [pw, k] of [[backW, (bU0 + bU1) / 2 / backW.L], [out(P[0], P[1]), 0.45]] as [Path, number][]) {
    const [nx, nz] = pw.nrm(0), [mx, mz] = pw.pt(pw.L * k, -0.12);
    const f: Frame = { ox: mx, oz: mz, nx: -nx, nz: -nz, tx: -nz, tz: nx };
    fquad(sign, f, -1.55, 1.55, 2.45, 3.32, 0, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  {
    const d = frameAt(south, south.L * 0.3);
    fbox(white, d, -1.1, 1.1, IN_FLOOR, IN_FLOOR + 1.02, -7.4, -6.65, true);
    fbox(bronze, d, -1.15, 1.15, IN_FLOOR + 1.02, IN_FLOOR + 1.07, -7.45, -6.6, true);
  }

  // ================================================================ street: night light thrown on the footway in front of the glass
  const drive = world.roads.filter((rd) => rd.drivable && rd.pts.length >= 4);
  const kerbDist = (x: number, z: number) => {
    let best = Infinity;
    for (const rd of drive) {
      for (let i = 0; i + 3 < rd.pts.length; i += 2) {
        const ax = rd.pts[i], az = rd.pts[i + 1], bx = rd.pts[i + 2], bz = rd.pts[i + 3];
        if (Math.min(ax, bx) > x + 30 || Math.max(ax, bx) < x - 30 || Math.min(az, bz) > z + 30 || Math.max(az, bz) < z - 30) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz) - rd.width / 2);
      }
    }
    return best;
  };
  const kerbW = (p: Path, u: number, back: number) => { for (let w = 0.8; w < 9; w += 0.05) { const [x, z] = p.pt(u, w); if (kerbDist(x, z) < back) return w; } return -1; };
  const lift = (dy: number) => ([x, z]: [number, number]): V3 => [x, terrain.heightAt(x, z) + dy, z];
  for (const [pa, u0, u1] of [[east, 0, east.L], [cut, 0, cut.L], [south, 0, south.L], [southW, uCut, southW.L]] as [Path, number, number][]) {
    const k = Math.max(1, Math.ceil((u1 - u0) / 1.5));
    for (let i = 0; i < k; i++) {
      const ua = u0 + ((u1 - u0) * i) / k, ub = u0 + ((u1 - u0) * (i + 1)) / k, w1 = Math.max(0.6, Math.min(3.4, kerbW(pa, (ua + ub) / 2, 0) - 0.1));
      const q = [pa.pt(ua, 0.12), pa.pt(ub, 0.12), pa.pt(ub, w1), pa.pt(ua, w1)].map(lift(0.025));
      M.quad(glow, q, [[0, 0], [1, 0], [1, (w1 - 0.12) / 3.28], [0, (w1 - 0.12) / 3.28]], [0, 1, 0]);
    }
  }

  // The banner (owner's reference picture): a navy flag on a dark pole at the pavement's corner on the junction,
  // straight out from the cut corner and 0.8 m in from the kerb, facing the junction; the logo reads upwards on both sides.
  {
    const uF = cut.L / 2;
    let kw = 1.5; for (; kw < 20; kw += 0.05) { const [x, z] = cut.pt(uF, kw); if (kerbDist(x, z) < 0) break; }
    const w = Math.max(1.5, kw - 0.8);
    const [px, pz] = cut.pt(uF, w), fc = frameAt(cut, uF);
    const F: Frame = { ...fc, ox: px, oz: pz };
    const base = terrain.heightAt(px, pz) + 0.16 - g, top = base + 6.6, b0 = base + 2.75, b1 = base + 6.25, bw = 0.9;
    fbox(bronze, F, -0.05, 0.05, base, top, -0.05, 0.05, true);                                   // the pole
    fbox(bronze, F, -0.08, 0.08, base, base + 0.12, -0.08, 0.08, true);                          // its foot
    for (const v of [b0 - 0.05, b1]) fbox(bronze, F, -bw - 0.12, -0.05, v, v + 0.05, -0.02, 0.02, true);   // arms
    fquad(bannerMat, F, -bw - 0.1, -0.1, b0, b1, 0.006, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    fquad(bannerMat, F, -bw - 0.1, -0.1, b0, b1, -0.006, [[1, 0], [0, 0], [0, 1], [1, 1]], -1);
    const c = (lu: number, w2: number): V3 => L3(F, lu, base, w2), d = (lu: number, w2: number): V3 => L3(F, lu, base + 2.4, w2);
    for (const [a, b] of [[[-0.05, -0.05], [0.05, -0.05]], [[0.05, -0.05], [0.05, 0.05]], [[0.05, 0.05], [-0.05, 0.05]], [[-0.05, 0.05], [-0.05, -0.05]]] as [number, number][][]) {
      colQuad([c(a[0], a[1]), c(b[0], b[1]), d(b[0], b[1]), d(a[0], a[1])]);
    }
  }

  // For the game side: the door the stand's list opens at (in front of the corner entrance), and the kerb outside the
  // big door where a car bought is left: out from the door to the carriageway's edge (the drawn kerb's step, by
  // physics rays), facing west in the lane on the stand's side, sliding along until a car-sized box touches nothing
  // fixed (parked cars, trees, posts).
  const fixedOnly = (c: RAPIER.Collider) => { const b = c.parent(); return !b || b.isFixed(); };
  const groundAt = (x: number, z: number) => {
    const top = g + 3.2, hit = phys.world.castRay(new phys.R.Ray({ x, y: top, z }, { x: 0, y: -1, z: 0 }), 8, true, undefined, undefined, undefined, undefined, fixedOnly);
    return hit ? top - hit.timeOfImpact : terrain.heightAt(x, z);
  };
  const kerbSpot = (): KerbSpot => {
    // the drivable road nearest the big door, the lane on the stand's side, facing that lane's (right-hand) traffic
    const [dx, dz] = southW.pt(uCut + BIG / 2, 0);
    let best = Infinity, px = dx, pz = dz, tx = 1, tz = 0, hw = 3;
    for (const rd of drive) {
      for (let i = 0; i + 3 < rd.pts.length; i += 2) {
        const ax = rd.pts[i], az = rd.pts[i + 1], sx = rd.pts[i + 2] - ax, sz = rd.pts[i + 3] - az, l2 = sx * sx + sz * sz || 1;
        const t = Math.max(0, Math.min(1, ((dx - ax) * sx + (dz - az) * sz) / l2)), qx = ax + t * sx, qz = az + t * sz, d = Math.hypot(dx - qx, dz - qz);
        if (d < best) { best = d; px = qx; pz = qz; const l = Math.sqrt(l2); tx = sx / l; tz = sz / l; hw = rd.width / 2; }
      }
    }
    let nx = dx - px, nz = dz - pz; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const off = Math.max(0, Math.min(hw * 0.5, hw - 1.2)), x = px + nx * off, z = pz + nz * off;
    // a car facing f has its right side at (-fz, fx): pick the way along the road that puts the stand on its right
    const s = -tz * nx + tx * nz > 0 ? 1 : -1;
    return { pos: new THREE.Vector3(x, groundAt(x, z) + 1.0, z), heading: Math.atan2(tx * s, tz * s) };
  };
  const [doorX, doorZ] = cut.pt(cut.L / 2, 1.3);
  const site: DealerSite = { door: new THREE.Vector3(doorX, terrain.heightAt(doorX, doorZ), doorZ), kerb: kerbSpot };

  // Collider: the outer walls of both blocks up to their eaves (the generic roofs bring their own). Glass, doors and
  // the big door included: the showroom is seen, not entered (only the church is enterable).
  for (let i = 0; i < ringAll.length; i++) {
    const a = ringAll[i], b = ringAll[(i + 1) % ringAll.length], top = i < 5 ? eavesC : eavesW;
    colQuad([[a.x, g - 0.4, a.y], [b.x, g - 0.4, b.y], [b.x, g + top, b.y], [a.x, g + top, a.y]]);
  }

  const group = new THREE.Group();
  group.name = 'suldrive';
  const meshes = M.build(group, cast);
  phys.addStaticMesh(new Float32Array(colV), new Uint32Array(colI));

  // ================================================================ the cars on show
  const cars = new THREE.Group();
  cars.name = 'suldrive-cars';
  try {
    // Static cars seen through glass: a mid-detail shell (step 0.044; the 0.032 one was 132k tris a car) and the
    // traffic's cheap merged wheels.
    const bodyGeo = buildBodyGeometry(BODY_HI), showGeo = buildBodyGeometry(0.044);
    const wl = wheelPartsLite();
    const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const push = (mat: THREE.Material, geo: THREE.BufferGeometry) => { let list = byMat.get(mat); if (!list) byMat.set(mat, (list = [])); list.push(geo); };
    const wheel = (mat: THREE.Matrix4, side: number) => {
      for (const [src, mm] of [[wl.tyre, wl.rubber], [wl.alloy, wl.alloyMat], [wl.dark, wl.darkMat]] as [THREE.BufferGeometry, THREE.Material][]) {
        const geo = (src.index ? src.toNonIndexed() : src.clone()).applyMatrix4(mat);
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
        if (side < 0) {                     // mirrored: restore the winding
          const P = geo.attributes.position.array as Float32Array, N = geo.attributes.normal.array as Float32Array;
          for (let t = 0; t < P.length; t += 9) for (let c = 0; c < 3; c++) {
            [P[t + 3 + c], P[t + 6 + c]] = [P[t + 6 + c], P[t + 3 + c]];
            [N[t + 3 + c], N[t + 6 + c]] = [N[t + 6 + c], N[t + 3 + c]];
          }
        }
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        push(mm, geo);
      }
    };
    const place = (paint: string, se: Path, u: number, w: number, turn: number) => {
      const vis = buildCarVisual(new THREE.Color(paint), 0), root = vis.body;
      const drop: THREE.Object3D[] = [...vis.wheels];
      root.traverse((o) => { if ((o as THREE.Light).isLight) { drop.push(o); const t = (o as THREE.SpotLight).target; if (t) drop.push(t); } });
      for (const o of drop) o.removeFromParent();
      const f = frameAt(se, u), [x, z] = se.pt(u, w);
      const fx = f.nx * Math.cos(turn) + f.tx * Math.sin(turn), fz = f.nz * Math.cos(turn) + f.tz * Math.sin(turn);
      root.position.set(x, g + IN_FLOOR, z);
      root.rotation.y = Math.atan2(fx, fz);
      root.updateMatrixWorld(true);
      // wheels at rest, fronts turned a little for the display (same layout as the driven car)
      ([[0.8, 1.3, 1], [-0.8, 1.3, -1], [0.8, -1.3, 1], [-0.8, -1.3, -1]] as [number, number, number][]).forEach(([wx, wz, side], i) => {
        const m4 = new THREE.Matrix4().makeTranslation(wx, 0.34, wz)
          .multiply(new THREE.Matrix4().makeRotationY(i < 2 ? 0.28 : 0))
          .multiply(new THREE.Matrix4().makeTranslation(-side * 0.024, 0, 0))
          .multiply(new THREE.Matrix4().makeScale(side, 1, 1));
        wheel(root.matrixWorld.clone().multiply(m4), side);
      });
      // The body comes split (shell rest + hinged panels, all in the paint material, panels at rest): swap the
      // lot for one mid-detail shell in the shell's frame.
      const paintMat = vis.panels?.[0]?.mesh.material as THREE.Material | undefined, shellObj = vis.panels?.[0]?.pivot.parent;
      if (paintMat && shellObj) {
        const body = new THREE.Mesh(showGeo, paintMat);
        shellObj.matrixWorld.decompose(body.position, body.quaternion, body.scale);
        cars.add(body);
      }
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        // (instanced parts, e.g. the headlamp glow quads, can't be baked through one matrix: a display car's lamps are off)
        if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return;
        if (paintMat && shellObj && m.material === paintMat) return;
        if (m.geometry === bodyGeo) {
          const body = new THREE.Mesh(showGeo, m.material);
          m.matrixWorld.decompose(body.position, body.quaternion, body.scale);
          cars.add(body);
          return;
        }
        let geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
        if (geo.index) geo = geo.toNonIndexed();
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        push(m.material, geo);
      });
    };
    place('#eceae4', east, 3.3, -3.4, 0.62);
    place('#8f1d22', east, 8.6, -3.5, -0.6);
    place('#2e3238', south, 2.6, -4.6, 0.5);
    place('#1f3d6b', southW, uCut + 2.6, -3.9, 0.55);   // the west block's part, behind the big door
    place('#c9cbcc', southW, uCut + 2.5, -9.2, -0.1);   // and behind it, by the back wall
    for (const [mat, list] of byMat) {
      const geo = mergeGeometries(list, false);
      if (geo) cars.add(new THREE.Mesh(geo, mat));
    }
    cars.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
    group.add(cars);
  } catch (e) { console.warn('suldrive: show cars skipped', e); }

  // ================================================================ day/night: the showroom glows after dusk
  const centre = new THREE.Vector3(cen.x, g + 6, cen.y);
  let lastN = -1;
  const sync = (cam: THREE.Camera) => {
    cars.visible = cam.position.distanceToSquared(centre) < 110 * 110;
    const n = nightUniforms.uNight.value;
    if (Math.abs(n - lastN) < 0.002) return;
    lastN = n;
    glassLit.emissiveIntensity = n * 1.5;
    fascia.emissiveIntensity = n * 0.42;   // a backlit sign box after dusk
    inWall.emissiveIntensity = 0.35 + n * 0.6;
    inFloor.emissiveIntensity = 0.12 + n * 0.3;
    ceil.emissiveIntensity = 1 + n * 1.8;
    sign.emissiveIntensity = 0.3 + n * 0.8;
    glow.opacity = n * 0.55;
    glow.visible = n > 0.02;
  };
  for (const m of meshes) m.onBeforeRender = (_r, _s, cam) => sync(cam);

  bld.shell = true; // buildings.ts: roof only, these walls stand in for the generic ones
  bW.shell = true;
  console.info('suldrive: built', { meshes: meshes.length, cars: cars.children.length, eavesC, eavesW, storeyC: +SC.fh.toFixed(2), storeyW: +SW.fh.toFixed(2) });
  return { group, site };
}

function insideRing(x: number, z: number, r: THREE.Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}


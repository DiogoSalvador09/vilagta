// Rua Reinaldo Manuel dos Santos nº 15 (OSM 377019537) and its low white neighbour nº 17 / 17A (OSM 377019536),
// rebuilt from the owner's photos and videos (Dec 2026) and Street View (May 2026):
//  - outside: rés-do-chão + 3 floors in ochre plaster, grey-green band under the first balconies, grey marble
//    plinth; ground floor (south -> north) small window, sectional garage door with a 3-pane transom, the nº 15
//    entrance (champagne aluminium, frosted glass), the street cabinet, two windows with white roller shutters;
//    the floors are balconies running the whole front, with a step above the door and a fold further north,
//    closed with white aluminium marquises (the 1st floor's north part is open: AC unit, trellis, pots);
//    low tiled hip roof. Footprint, wall height (12.0 m) and ridge (13.1 m) are the LiDAR / OSM ones.
//  - inside, walkable: the entrance corridor in patterned azulejo, mailboxes, marble floor; the U stair (white
//    treads, dark grey risers, white balusters, dark handrail) with two doors and the wooden meter cabinets on
//    every landing, plants on the 2nd, the skylight on top; the owner's flat (white door, 2nd floor) laid out from
//    his video: corridor, sala, cozinha with dispensa, three quartos, two bathrooms, the enclosed varanda.
// Local frame F: s along the front from the south corner (0) to the north one (W), o out of the front (o < 0 is
// inside, the back wall at -D), y absolute.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { beam, hipRoof, prism, trs } from './kit';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addDoor } from '../doors';
import { nightUniforms } from '../lighting';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, textTex, tileMat } from './civicKit';
import { phMat } from './ref/phTex';
import { mergeStatic } from './mergeStatic';

/** OSM ways drawn here instead of by the generic building pass. */
export const REINALDO_BUILDINGS = [377019537, 377019536];

// ---------- the street ----------
// Rua Reinaldo Manuel dos Santos runs straight (OSM centre line 187.5,540.4 -> 238.1,730.7). The long block across
// from nº 15 (OSM 264634672) is drawn with its balconies on the road: its front is set back to leave a pavement,
// so the street is as wide as in the 2026 Street View. White globes on posts line that pavement.
export const REINALDO_STREET = 'Rua Reinaldo Manuel dos Santos';
const SA: P = [187.5, 540.4], SB: P = [238.1, 730.7];
const SL = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), ST: P = [(SB[0] - SA[0]) / SL, (SB[1] - SA[1]) / SL];
const ACROSS = 264634672, ACROSS_FRONT = -6.0, ACROSS_BACK = -18.6;   // that block's front row, metres from the centre line (the road: see ROAD_O / ROAD_W)
// The road as it is (owner, Dec 2026: "a estrada é maior e o passeio mais pequeno"): 8 m of asphalt between narrow
// pavements, about 1.1 m each side; its centre 0.9 m toward the block across, since nº 15's front stands at o = +4.2.
const ROAD_W = 8.0, ROAD_O = -0.9;
/** Road hook (data.ts): Rua Reinaldo widened to ROAD_W and shifted to ROAD_O off its OSM centre line. */
export function reinaldoRoad<R extends { name: string | null; width: number; pts: Float32Array<ArrayBuffer> }>(r: R): R {
  if (r.name !== REINALDO_STREET) return r;
  const pts = new Float32Array(r.pts);
  for (let i = 0; i < pts.length; i += 2) { pts[i] += -ST[1] * ROAD_O; pts[i + 1] += ST[0] * ROAD_O; }
  return { ...r, width: ROAD_W, pts };
}
// the houses across, south -> north, coloured as in the 2026 Street View (red, yellow, blue and white, ochre...)
const ACROSS_COLOURS = ['#d9483b', '#f2c25c', '#cfe0ef', '#f3efe6', '#e7a24a', '#d9483b', '#f6d77c', '#c9dcec', '#f3efe6', '#e8b54f', '#cf5a43', '#f2c25c', '#dfe9f1', '#f0c86a'];
type SO = [number, number];
const toSO = (x: number, z: number): SO => [(x - SA[0]) * ST[0] + (z - SA[1]) * ST[1], (x - SA[0]) * -ST[1] + (z - SA[1]) * ST[0]];
const fromSO = (s: number, o: number): [number, number] => [SA[0] + ST[0] * s - ST[1] * o, SA[1] + ST[1] * s + ST[0] * o];
/** Sutherland-Hodgman against o < lim (keepBelow) or o > lim. */
function clipO(ring: SO[], lim: number, keepBelow: boolean): SO[] {
  const inside = (q: SO) => (keepBelow ? q[1] <= lim : q[1] >= lim), out: SO[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) { const t = (lim - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, lim]); }
  }
  return out;
}
function ccw(r: SO[]): Float32Array {
  const xz = r.map(([s, o]) => fromSO(s, o));
  let a = 0; for (let i = 0; i < xz.length; i++) { const p = xz[i], q = xz[(i + 1) % xz.length]; a += p[0] * q[1] - q[0] * p[1]; }
  if (a < 0) xz.reverse();
  return new Float32Array(xz.flat());
}
/** Building hook (data.ts): the long block across from nº 15 becomes a row of coloured houses set back from the
 *  road (a pavement in front, as in the Street View) and the rest of the block behind them. */
export function reinaldoAcross<B extends { id: number; pts: Float32Array; colour: string | null }>(b: B): B[] {
  // the neighbours the enlarged nº 15 grows into: the low house south (trimmed along the front), two sheds from the
  // aerial in the yard behind (one goes, the long one is cut at the new back wall)
  if (b.id === SOUTH) return halfClip(b, TT, -GROW);
  if (b.id === YARD_SHED) return [];
  if (b.id === YARD_LONG) return halfClip(b, [-TT[1], TT[0]], -(D * KO + 0.3));
  if (b.id !== ACROSS) return [b];
  const ring: SO[] = []; for (let i = 0; i < b.pts.length; i += 2) ring.push(toSO(b.pts[i], b.pts[i + 1]));
  const out: B[] = [];
  const rest = clipO(ring, ACROSS_BACK, true);
  // (the rest: its walls, balconies and mansard are ref/b_rio_bloco.ts's, from the drone photos; kept as a landmark for the map)
  if (rest.length >= 3) out.push({ ...b, pts: ccw(rest), landmark: true });
  let s0 = Infinity, s1 = -Infinity; for (const [s] of ring) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
  const n = ACROSS_COLOURS.length, w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w, c = a + w;
    out.push({ ...b, id: ACROSS * 100 + i, colour: ACROSS_COLOURS[i], pts: ccw([[a, ACROSS_FRONT], [c, ACROSS_FRONT], [c, ACROSS_BACK], [a, ACROSS_BACK]]) });
  }
  return out;
}
/** Lamp posts along the pavement across from nº 15: [x, z, toward-road x, z]. */
const LAMP_O = (ROAD_O - ROAD_W / 2 + ACROSS_FRONT) / 2;   // the middle of the pavement across
export function REINALDO_LAMPS(): [number, number, number, number][] {
  const nx = -ST[1], nz = ST[0], out: [number, number, number, number][] = [];
  for (let s = 16; s < SL - 5; s += 22) out.push([SA[0] + ST[0] * s + nx * LAMP_O, SA[1] + ST[1] * s + nz * LAMP_O, nx, nz]);
  return out;
}

const A: P = [212.6, 651.4], B: P = [208.8, 636.6];       // front corners (south, north)
const W = Math.hypot(B[0] - A[0], B[1] - A[1]);           // 15.3 m of front
const D = 17.1, WT = 0.25;                                  // depth, outer wall
// Drawn larger than its footprint: the owner found the real proportions cramped in the game (Dec 2026), so nº 15 is
// 60 % wider and 30 % deeper, grown evenly into its two low neighbours (both trimmed to fit, see reinaldoAcross) and
// back into the empty yard; the street front stays on its line.
const KS = 1.6, KO = 1.3, GROW = (W * (KS - 1)) / 2;
const TT: P = [(B[0] - A[0]) / W, (B[1] - A[1]) / W];
const A2: P = [A[0] - TT[0] * GROW, A[1] - TT[1] * GROW];
const N17_OSM: P[] = [[205.99, 624.78], [208.8, 636.6], [197.0, 639.6], [195.2, 632.4], [191.6, 633.3], [188.8, 629.3]];   // (north side out to the blue-tiled block's wall, ref/b_oeiras.ts: no gap between them)
const N17: P[] = N17_OSM.map((p, i) => (i === 1 || i === 2 ? [p[0] + TT[0] * GROW, p[1] + TT[1] * GROW] : p));
const SOUTH = 377019538, YARD_SHED = -23, YARD_LONG = -505;   // the low house south of nº 15; sheds behind (extra-buildings.json)
/** Keeps the part of a footprint with dot(p - A, dir) <= lim. */
function halfClip<T extends { pts: Float32Array }>(b: T, dir: P, lim: number): T[] {
  const out: P[] = [], n = b.pts.length / 2, d = (i: number) => (b.pts[2 * i] - A[0]) * dir[0] + (b.pts[2 * i + 1] - A[1]) * dir[1] - lim;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, di = d(i), dj = d(j);
    if (di <= 0) out.push([b.pts[2 * i], b.pts[2 * i + 1]]);
    if ((di <= 0) !== (dj <= 0)) { const t = di / (di - dj); out.push([b.pts[2 * i] + (b.pts[2 * j] - b.pts[2 * i]) * t, b.pts[2 * i + 1] + (b.pts[2 * j + 1] - b.pts[2 * i + 1]) * t]); }
  }
  return out.length >= 3 ? [{ ...b, pts: new Float32Array(out.flat()) }] : [];
}

// core (corridor, lobbies, stair) between the two flats
const C0 = 6.4, C1 = 8.9;              // core walls' inner faces
const LOB0 = -6.6, LOB1 = -8.6;        // landing in front of the flats' doors
const HL0 = -10.8, HL1 = -12.1;        // half landing at the back
const FA: [number, number] = [7.8, C1], FB: [number, number] = [C0, 7.5];   // flight A goes back on the right (north, as in the video), B comes forward
// balcony front (s, o): the step over the door, the fold further north, the chamfer at the north end
const PL: P[] = [[0, 1.2], [7.5, 1.2], [7.75, 0.95], [12.3, 1.1], [15.0, 0.95], [W, 0.75]];

type Hole = [number, number, number, number];   // a0, a1 along the wall, y0, y1

// ---------- textures ----------
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function marbleTex(base: string, vein: string, seed: number, joint?: string, tiles = 1): THREE.CanvasTexture {
  const S = 256, r = rnd(seed);
  const t = textTex(S, S, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 70; k++) {
      x.strokeStyle = vein; x.globalAlpha = 0.05 + r() * 0.18; x.lineWidth = 0.5 + r() * 2.5;
      const y0 = r() * S, sl = (r() - 0.3) * 0.8;
      x.beginPath(); x.moveTo(-10, y0);
      for (let px = 0; px <= S + 10; px += 16) x.lineTo(px, y0 + px * sl + (r() - 0.5) * 14);
      x.stroke();
    }
    x.globalAlpha = 1;
    if (joint) { x.fillStyle = joint; const st = S / tiles; for (let i = 0; i < tiles; i++) { x.fillRect(i * st, 0, 1.5, S); x.fillRect(0, i * st, S, 1.5); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** The entrance corridor's grey-green damask azulejo (4 x 4 tiles of 15 cm). */
function azulejoTex(): THREE.CanvasTexture {
  const t = textTex(256, 256, (x) => {
    x.fillStyle = '#e9e7da'; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const X = i * 64, Y = j * 64, c = 32;
      x.strokeStyle = '#6d7865'; x.lineWidth = 5;
      for (const [cx, cy, a] of [[0, 0, 0], [64, 0, 0.5], [64, 64, 1], [0, 64, 1.5]] as const) {
        x.beginPath(); x.arc(X + cx, Y + cy, 24, a * Math.PI, (a + 0.5) * Math.PI); x.stroke();
      }
      x.fillStyle = '#7f8b75';
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; x.beginPath(); x.ellipse(X + c + Math.cos(a) * 11, Y + c + Math.sin(a) * 11, 10, 5, a, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#55604e'; x.beginPath(); x.arc(X + c, Y + c, 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d3cfc0'; x.fillRect(X, Y, 64, 1.5); x.fillRect(X, Y, 1.5, 64);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function gridTex(bg: string, line: string, n: number): THREE.CanvasTexture {
  const t = textTex(128, 128, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.fillStyle = line; const st = 128 / n; for (let i = 0; i < n; i++) { x.fillRect(i * st, 0, 1.5, 128); x.fillRect(0, i * st, 128, 1.5); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Concrete breeze-block screen (nº 17's band). */
function breezeTex(): THREE.CanvasTexture {
  const t = textTex(128, 128, (x) => {
    x.fillStyle = '#e8e8e4'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#3e4246';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const cx = i * 32 + 16, cy = j * 32 + 16;
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; x.beginPath(); x.ellipse(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 5, 3, a, 0, Math.PI * 2); x.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });

export function buildReinaldo(terrain: Terrain, phys: Physics): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'reinaldo15';
  const cb = new CB(terrain, phys);
  const F = new Fr(A2[0], A2[1], TT[0], TT[1], KS, KO);
  let FF = F;   // the frame box() and W3() draw in (the flat inside switches to true metres)
  // street level at the front (the door sill); the plinth goes below for the slope
  const G = Math.max(cb.ground(F.W(1, 1.5)), cb.ground(F.W(W / 2, 1.5)), cb.ground(F.W(W - 1, 1.5)));
  const F0 = G + 0.3, FL = [F0, F0 + 3.0, F0 + 5.85, F0 + 8.7], ROOF = F0 + 11.55, EAVE = G + 12.0;

  // ---------- materials ----------
  // (walls: Poly Haven's sprayed render, plastered_wall, neutralised so the paint colours stay as they were; the plinth
  // the grey veined marble of the Street View photo, marble_01)
  const yellow = phMat('plastered_wall', 1, { color: '#f2c66c' }), band = phMat('plastered_wall', 1, { color: '#c4c6b8' }), white = phMat('plastered_wall', 1, { color: '#f7f5ef' });
  const plinth = phMat('marble_01', 0.6, { color: '#b4b3ad', rough: 0.5 });
  for (const m of [yellow, band, white]) m.normalScale.set(0.45, 0.45);
  const marbleL = std({ map: marbleTex('#ebe8e1', '#9a958b', 5, '#c9c4b8', 2), roughness: 0.35 });
  const marbleD = std({ map: marbleTex('#5b6266', '#c9cfd2', 7), roughness: 0.4 });
  const skirt = std({ color: '#8a6a4c', map: marbleTex('#d8c3a5', '#6b4d34', 9), roughness: 0.45 });
  const azul = std({ map: azulejoTex(), roughness: 0.25 });
  const stairWall = plasterMat('#ede6b6');
  const alu = paintMat('#f2f2ee', 0.4, 0.15), champagne = paintMat('#c9bb9b', 0.35, 0.55);
  const dark = new THREE.MeshStandardMaterial({ color: '#4a565e', roughness: 0.12, metalness: 0.35 }), frosted = std({ color: '#e8eceb', roughness: 0.25, emissive: '#2a2c2b' });
  const clear = new THREE.MeshStandardMaterial({ color: '#a8bcc6', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  const shutter = paintMat('#f1f0ea', 0.5, 0.1), black = paintMat('#1d1e20', 0.5, 0.2);
  const wood = paintMat('#4a2a1d', 0.55, 0.05), woodGold = paintMat('#a8742f', 0.45, 0.05), doorWhite = paintMat('#f3f2ee', 0.45, 0.05);
  const garageMat = paintMat('#ece8dd', 0.5, 0.15), cabinet = paintMat('#d8d8d1', 0.6, 0.1);
  const terracotta = paintMat('#b0603c', 0.8, 0), leaf = paintMat('#3f6b35', 0.8, 0), leafL = paintMat('#5c8a3e', 0.8, 0);
  const roofTile = tileMat('#b07b5e');
  const floorWood = phMat('laminate_floor_03', 1, { color: '#ffffff', rough: 0.6 });   // the light oak laminate of the video (Poly Haven 2k)
  const tileW = new THREE.MeshStandardMaterial({ roughness: 0.18, map: textTex(1024, 1024, (x) => {   // the big white marble-look slabs of the bathrooms (60 x 120)
    x.fillStyle = '#f4f3f0'; x.fillRect(0, 0, 1024, 1024);
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let v = 0; v < 26; v++) {   // soft grey veins
      x.strokeStyle = `rgba(120,118,115,${0.08 + rnd() * 0.22})`; x.lineWidth = 0.6 + rnd() * 2.2;
      x.beginPath(); let px = rnd() * 1024, py = rnd() * 1024; x.moveTo(px, py);
      for (let k = 0; k < 14; k++) { px += (rnd() - 0.3) * 90; py += (rnd() - 0.5) * 60; x.lineTo(px, py); }
      x.stroke();
    }
    x.strokeStyle = '#d6d4cf'; x.lineWidth = 3; x.strokeRect(0, 0, 1024, 1024); x.beginPath(); x.moveTo(512, 0); x.lineTo(512, 1024); x.stroke();
  }) });
  const tileFloor = std({ map: gridTex('#d9d5cc', '#a8a39a', 3), roughness: 0.4 });
  const flatWall = plasterMat('#f6f4ef'), ceiling = plasterMat('#fbfaf7');
  const steel0 = paintMat('#c3c6c8', 0.3, 0.8);
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff1d0', emissiveIntensity: 2.2 });
  cb.b.setUV(yellow, 2.4); cb.b.setUV(azul, 0.45); cb.b.setUV(marbleL, 1.2); cb.b.setUV(plinth, 1.6);
  cb.b.setUV(floorWood, 2.2); cb.b.setUV(tileW, 1.2); cb.b.setUV(tileFloor, 1.2); cb.b.setUV(skirt, 1.5);

  // ---------- helpers in the frame ----------
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, col = false) => {
    if (Math.abs(s1 - s0) < 1e-3 || Math.abs(o1 - o0) < 1e-3 || y1 - y0 < 1e-3) return;
    cb.box(m, FF, s0, s1, o0, o1, y0, y1);
    if (col) cb.solid(FF, Math.min(s0, s1), Math.max(s0, s1), Math.min(o0, o1), Math.max(o0, o1), y0, y1);
  };
  // a door leaf the player opens with E: parts are [material, x0, x1, y0, y1, z0, z1] in the hinge's frame (x along s, z along o)
  const door = (hinge: P, y: number, parts: [THREE.Material, number, number, number, number, number, number][], openAngle: number, leafBox: [number, number, number, number, number, number]) => {
    const leaf = new THREE.Group();
    for (const [m, x0, x1, y0, y1, z0, z1] of parts) {
      const me = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) * FF.ks, y1 - y0, (z1 - z0) * FF.ko), m);
      me.position.set(((x0 + x1) / 2) * FF.ks, (y0 + y1) / 2, ((z0 + z1) / 2) * FF.ko); me.castShadow = me.receiveShadow = true; leaf.add(me);
    }
    addDoor(phys, grp, { hinge: new THREE.Vector3(hinge[0], y, hinge[1]), rot: F.rot, leaf, openAngle, leafBox: [leafBox[0] * FF.ks, leafBox[1] * FF.ks, leafBox[2], leafBox[3], leafBox[4] * FF.ko, leafBox[5] * FF.ko] });
  };
  const cut = (lo: number, hi: number, y0: number, y1: number, holes: Hole[], put: (a: number, b: number, y0: number, y1: number) => void) => {
    // split along the wall at every hole edge; in each strip, keep what no hole covers (holes may share a strip)
    const hs = holes.map((h) => [Math.min(h[0], h[1]), Math.max(h[0], h[1]), h[2], h[3]] as Hole).filter((h) => h[1] > lo && h[0] < hi);
    const xs = [...new Set([lo, hi, ...hs.flatMap((h) => [Math.max(lo, h[0]), Math.min(hi, h[1])])])].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2;
      if (b - a < 1e-4) continue;
      const ys = hs.filter((h) => h[0] < m && h[1] > m).map((h) => [Math.max(y0, h[2]), Math.min(y1, h[3])]).filter((r) => r[1] > r[0]).sort((p, q) => p[0] - q[0]);
      let cy = y0;
      for (const [p, q] of ys) { if (p > cy) put(a, b, cy, p); cy = Math.max(cy, q); }
      if (cy < y1) put(a, b, cy, y1);
    }
  };
  /** Wall parallel to the front (thickness o0..o1), running s0..s1, with holes along s. */
  const wallS = (m: THREE.Material, o0: number, o1: number, s0: number, s1: number, y0: number, y1: number, holes: Hole[] = [], col = true) =>
    cut(Math.min(s0, s1), Math.max(s0, s1), y0, y1, holes, (a, b, p, q) => box(m, a, b, o0, o1, p, q, col));
  /** Wall across the depth (thickness s0..s1), running o0..o1, with holes along o. */
  const wallO = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, holes: Hole[] = [], col = true) =>
    cut(Math.min(o0, o1), Math.max(o0, o1), y0, y1, holes, (a, b, p, q) => box(m, s0, s1, a, b, p, q, col));
  const W3 = (s: number, o: number, y: number) => { const [x, z] = FF.W(s, o); return new THREE.Vector3(x, y, z); };
  /** Box pitched about the s axis (stairs' soffits, ramps): centre (s, o, y), size w (s) x h x d (o). */
  const pitched = (m: THREE.Material | null, s: number, o: number, y: number, w: number, h: number, d: number, pitch: number, col = false) => {
    const [x, z] = F.W(s, o);
    if (m) cb.b.add(m, new THREE.BoxGeometry(w, h, d), trs(x, y, z, F.rot, 1, 1, 1, pitch));
    if (col) {
      const R = phys.R, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, F.rot, 0, 'YXZ'));
      phys.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    }
  };
  /** Straight piece between two (s, o) points (balcony fronts on the folded line). */
  const seg = (m: THREE.Material, p: P, q: P, inset0: number, inset1: number, y0: number, y1: number, col = false) => {
    const a = F.W(p[0], p[1]), b = F.W(q[0], q[1]), f = Fr.on(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Fr.on's normal points out of the building when the points run along +s (same as F)
    cb.box(m, f, 0, L, -inset1, -inset0, y0, y1);
    if (col) cb.solid(f, 0, L, -inset1, -inset0, y0, y1);
    return { f, L };
  };
  const oAt = (s: number) => {
    for (let i = 0; i < PL.length - 1; i++) { const [s0, o0] = PL[i], [s1, o1] = PL[i + 1]; if (s <= s1) return o0 + ((o1 - o0) * (s - s0)) / (s1 - s0); }
    return PL[PL.length - 1][1];
  };
  /** The balcony line between s0 and s1 as (s, o) points. */
  const line = (s0: number, s1: number): P[] => [[s0, oAt(s0)], ...PL.filter((p) => p[0] > s0 && p[0] < s1), [s1, oAt(s1)]];
  const flatWin = (Fw: Fr, s: number, y: number, w: number, h: number, glass: THREE.Material, blind: number) =>
    cb.win(Fw, s, y, w, h, { frame: alu, glass, cols: 2, ft: 0.06, surround: plinth, sw: 0.09, sp: 0.03, sill: plinth, blind: shutter, blindFrac: blind });

  const Fback = F.sub(W, -D, 2);                 // s' = W - s, out of the back
  const sb = (s: number) => W - s;

  // ---------- ground slab, floors, roof slab ----------
  // ground floor slab (the flats' floors are not entered); lower just inside the door: two steps up to the corridor
  box(marbleL, 0, 6.7, 0, -D, G - 0.5, F0, true); box(marbleL, 8.6, W, 0, -D, G - 0.5, F0, true);
  box(marbleL, 6.7, 8.6, -0.55, -D, G - 0.5, F0, true); box(marbleL, 6.7, 8.6, 0, -0.55, G - 0.5, G + 0.15, true);
  box(plinth, 0, W, 0, 0.05, G - 0.5, G - 0.02);           // foot of the plinth on a sloping street
  for (let k = 1; k <= 3; k++) {
    const y = FL[k];
    const slab = (s0: number, s1: number, o0: number, o1: number) => { box(white, s0, s1, o0, o1, y - 0.22, y, true); };
    slab(0, C0, -WT, -D + WT); slab(C1, W, -WT, -D + WT);
    slab(C0, C1, -WT, LOB1); slab(C0, C1, HL1, -D + WT);
  }
  // roof slab with the skylight shaft over the stair
  const SK: [number, number, number, number] = [6.6, 8.7, -8.7, -11.9];
  box(white, 0, SK[0], 0, -D, ROOF - 0.25, ROOF + 0.15, true); box(white, SK[1], W, 0, -D, ROOF - 0.25, ROOF + 0.15, true);
  box(white, SK[0], SK[1], 0, SK[2], ROOF - 0.25, ROOF + 0.15, true); box(white, SK[0], SK[1], SK[3], -D, ROOF - 0.25, ROOF + 0.15, true);

  // ---------- outer walls ----------
  const g = G;
  const frontHoles: Hole[] = [
    [0.55, 1.75, g + 1.15, g + 2.25],                    // small window, far south
    [2.35, 5.15, g - 0.6, g + 2.3],                      // garage
    [2.35, 5.15, g + 2.42, g + 2.95],                    // garage transom
    [7.65 - 0.7 / KS, 7.65 + 0.7 / KS, g - 0.6, g + 2.6],   // nº 15 (true size in the wider shell)
    [9.75, 11.2, g + 1.0, g + 2.25], [13.05, 14.55, g + 1.0, g + 2.25],
    [10.3, 11.3, FL[1] + 0.9, FL[1] + 2.15], [12.9, 14.2, FL[1] + 0.05, FL[1] + 2.15],   // 1st floor, open balcony
    [6.75, 8.6, FL[2] + 0.02, FL[2] + 2.25], [9.6, 11.2, FL[2] + 0.02, FL[2] + 2.25], [12.2, 14.6, FL[2] + 0.02, FL[2] + 2.25],   // 2º Esq.: sala (2) and quarto 3 doors to the varanda
  ];
  wallS(yellow, -WT, 0, 0, W, G - 0.5, ROOF - 0.25, frontHoles);
  const backCols: [number, number][] = [[1.0, 2.1], [2.9, 4.0], [4.7, 5.8], [9.5, 10.6], [11.3, 12.5], [13.3, 14.6]];
  const backHoles: Hole[] = [];
  const backCols2: [number, number][] = [[1.0, 2.1], [2.9, 4.0], [4.7, 5.8], [8.0, 9.4], [10.6, 11.7], [12.9, 14.4]];   // 2nd floor: the 2º Esq.'s cozinha, quarto 1, quarto 2
  for (let k = 0; k <= 3; k++) for (const [a, b] of (k === 2 ? backCols2 : backCols)) backHoles.push([a, b, FL[k] + 0.95, FL[k] + 2.15]);
  // back and sides are white (the owner, Dec 2026); only the street front is yellow
  wallS(white, -D, -D + WT, 0, W, G - 0.5, ROOF - 0.25, backHoles);
  wallO(white, 0, WT, -WT, -D + WT, G - 0.5, ROOF - 0.25);
  wallO(white, W - WT, W, -WT, -D + WT, G - 0.5, ROOF - 0.25);
  // back windows: dark, the 2º Esq.'s clear
  for (let k = 0; k <= 3; k++) for (const [a, b] of (k === 2 ? backCols2 : backCols)) {
    const mine = k === 2 && a > 7.5;
    flatWin(Fback, sb((a + b) / 2), FL[k] + 0.95, b - a, 1.2, mine ? clear : dark, mine ? 0.3 : 0.25 + ((a * 7 + k * 3) % 5) * 0.12);
  }

  // ---------- ground floor front ----------
  const Fo = F;
  // plinth (grey marble) and the grey-green band under the first balconies
  wallS(plinth, 0, 0.03, 0, W, G - 0.02, g + 0.95, [frontHoles[1], frontHoles[3]], false);
  wallS(band, 0, 0.015, 0, W, g + 2.3, FL[1] - 0.22, [frontHoles[2], frontHoles[3]], false);
  flatWin(Fo, 1.15, g + 1.15, 1.2, 1.1, dark, 0.5);
  flatWin(Fo, 10.475, g + 1.0, 1.45, 1.25, dark, 0.45);
  flatWin(Fo, 13.8, g + 1.0, 1.5, 1.25, dark, 0.6);
  // garage: sectional door, marble surround, handle; the transom strip over it
  box(garageMat, 2.35, 5.15, -0.14, -0.1, g - 0.02, g + 2.3, true);
  for (let y = g + 0.25; y < g + 2.3; y += 0.255) box(paintMat('#c9c4b7', 0.6, 0.1), 2.35, 5.15, -0.1, -0.095, y, y + 0.012);
  box(black, 4.45, 4.8, -0.1, -0.07, g + 0.25, g + 0.33);
  for (const [a, b] of [[2.23, 2.35], [5.15, 5.27]]) box(plinth, a, b, -0.02, 0.03, g - 0.02, g + 2.42);
  box(plinth, 2.23, 5.27, -0.02, 0.03, g + 2.3, g + 2.42);
  cb.win(Fo, 3.75, g + 2.42, 2.8, 0.53, { frame: alu, glass: std({ color: '#6f7472', roughness: 0.4, metalness: 0.2 }), cols: 3, ft: 0.05 });
  // nº 15: marble surround, champagne frame, frosted transom, the leaf (E opens it). Drawn at true size about the
  // door's centre (s = 7.65), not stretched with the shell.
  { const [cx, cz] = F.W(7.65, 0); FF = new Fr(cx - TT[0] * 7.65, cz - TT[1] * 7.65, TT[0], TT[1]); }
  for (const [a, b] of [[6.83, 6.95], [8.35, 8.47]]) box(plinth, a, b, -0.02, 0.04, g - 0.02, g + 2.72);
  box(plinth, 6.83, 8.47, -0.02, 0.04, g + 2.6, g + 2.72);
  box(plinth, 6.95, 8.35, -0.25, 0.04, g - 0.02, g + 0.05, true);   // sill
  box(champagne, 6.95, 8.35, -0.12, -0.06, g + 2.05, g + 2.13);
  for (const [a, b] of [[6.95, 7.02], [8.28, 8.35]]) box(champagne, a, b, -0.12, -0.06, g + 0.05, g + 2.6);
  box(champagne, 6.95, 8.35, -0.12, -0.06, g + 2.53, g + 2.6);
  box(frosted, 7.02, 8.28, -0.1, -0.08, g + 2.13, g + 2.53);
  // the leaf: hinge at the north jamb, swings in (E opens / shuts it, world/doors.ts)
  {
    const L = 1.26, y0 = g + 0.06;
    door(FF.W(8.30, -0.06), y0, [
      [champagne, -L, 0, 0, 0.08, -0.06, 0], [champagne, -L, 0, 1.92, 2.0, -0.06, 0], [champagne, -0.08, 0, 0, 2.0, -0.06, 0], [champagne, -L, -L + 0.08, 0, 2.0, -0.06, 0],
      [champagne, -L + 0.08, -0.08, 0.08, 0.62, -0.05, -0.01], [frosted, -L + 0.08, -0.08, 0.62, 1.92, -0.04, -0.02], [champagne, -L + 0.08, -0.08, 0.86, 0.98, -0.065, 0.005],
      [champagne, -L + 0.1, -L + 0.13, 0.7, 1.5, -0.1, -0.08], [champagne, -L + 0.1, -L + 0.13, 0.7, 1.5, 0.02, 0.04],
    ], -1.45, [-L, 0, 0, 2.0, -0.06, 0]);
  }
  box(paintMat('#d9d9d4', 0.5, 0.3), 6.78, 6.84, 0.02, 0.06, g + 1.15, g + 1.6);   // intercom
  {
    const num = textTex(128, 112, (x) => {
      x.fillStyle = '#f5f3ec'; x.fillRect(0, 0, 128, 112);
      x.strokeStyle = '#2d4f9a'; x.lineWidth = 3; x.strokeRect(6, 6, 116, 100);
      x.fillStyle = '#2d4f9a'; for (const [cx, cy] of [[14, 14], [114, 14], [14, 98], [114, 98]]) { x.beginPath(); x.arc(cx, cy, 5, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#111'; x.font = 'bold 64px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('15', 64, 60);
    });
    cb.plane(num, Fo, 7.65, 0.012, g + 2.95, 0.2, 0.175);
  }
  FF = F;
  // street cabinet (EDP) and the down pipe at the north end
  box(cabinet, 8.75, 9.65, 0, 0.34, G - 0.1, g + 1.12, true);
  box(paintMat('#b9bab4', 0.6, 0.1), 9.195, 9.205, 0.34, 0.345, g + 0.1, g + 1.05);
  cb.cyl(paintMat('#c9cdc9', 0.5, 0.2), Fo, W - 0.14, 0.09, 0.05, 0.05, G - 0.1, ROOF, 8);
  // overhead cables under the first slab and the drop at the step
  for (const [y, o] of [[FL[1] - 0.32, 0.05], [FL[1] - 0.4, 0.08]] as const) {
    for (let s = 0; s < W; s += 1.9) cb.b.add(black, beam(W3(s, o, y - Math.sin((s / W) * 9) * 0.04), W3(Math.min(W, s + 1.9), o, y - Math.sin((Math.min(W, s + 1.9) / W) * 9) * 0.04), 0.018));
  }
  cb.b.add(black, beam(W3(7.58, 1.0, ROOF), W3(7.58, 0.06, FL[1] - 0.3), 0.02));

  // ---------- balconies and marquises ----------
  const slabPoly = (y0: number, y1: number, grow = 0) => {
    const ring: P[] = [F.W(0, 0), ...PL.map(([s, o]) => F.W(s, o + grow)), F.W(W, 0)];
    cb.b.add(yellow, prism(ring.flat(), y0, y1));
    cb.solid(F, 0, W, 0, 0.8, y0, y1);
  };
  const alum = (Fm: Fr, L: number, y0: number, y1: number, glass: THREE.Material, col: boolean) => {
    const n = Math.max(1, Math.round(L / 1.15));
    cb.box(glass, Fm, 0, L, -0.07, -0.05, y0, y1);
    for (let i = 0; i <= n; i++) { const s = (L * i) / n; cb.box(alu, Fm, Math.max(0, s - 0.035), Math.min(L, s + 0.035), -0.09, -0.03, y0, y1); }
    for (const y of [y0, y1 - 0.05, y1 - 0.42]) cb.box(alu, Fm, 0, L, -0.09, -0.03, y, y + 0.05);
    if (col) cb.solid(Fm, 0, L, -0.09, -0.03, y0, y1);
  };
  for (let k = 1; k <= 4; k++) {
    const y = k <= 3 ? FL[k] : ROOF;
    slabPoly(y - 0.25, y + 0.02 + (k === 4 ? 0.13 : 0), k === 4 ? 0.06 : 0);
    if (k === 4) break;
    // solid parapet along the folded line with its two ends
    const top = y + 1.02;
    const pl = line(0, W);
    for (let i = 0; i < pl.length - 1; i++) seg(yellow, pl[i], pl[i + 1], 0, 0.12, y, top, true);
    box(yellow, 0, 0.12, 0, PL[0][1], y, top, true); box(yellow, W - 0.12, W, 0, PL[PL.length - 1][1], y, top, true);
    // marquise: the whole front on the 2nd and 3rd floors, the south part only on the 1st
    const yTop = FL[k + 1] !== undefined ? FL[k + 1] - 0.25 : ROOF - 0.25;
    const glazedTo = k === 1 ? 10.1 : W;
    const parts: [number, number, THREE.Material][] = k === 2 ? [[0, C0, dark], [C0, W, clear]] : [[0, glazedTo, dark]];
    for (const [a, b, gm] of parts) {
      const l = line(a, b);
      for (let i = 0; i < l.length - 1; i++) {
        const f = Fr.on(F.W(l[i][0], l[i][1]), F.W(l[i + 1][0], l[i + 1][1]));
        alum(f, f.len(F.W(l[i + 1][0], l[i + 1][1])), top, yTop, gm, true);
      }
    }
    // side glazing at the ends (and where the 1st floor's glazing stops)
    const sideAt = (s: number, gm: THREE.Material) => {
      const f = F.sub(s, 0, 1); // t' along n (out), n' along -t
      alum(f, oAt(s) - 0.08, top, yTop, gm, true);
    };
    sideAt(0.06, dark);
    if (k === 1) sideAt(glazedTo, dark); else sideAt(W - 0.06, k === 2 ? clear : dark);
    // partition between the two flats' balconies
    const pt = k === 2 ? C0 - 0.05 : 9.05;
    box(yellow, pt - 0.05, pt + 0.05, -0.02, oAt(pt) - 0.12, top, yTop, true);
  }
  // 1st floor, open part: grey band on the back wall, two windows, the LG unit, trellis and pots
  wallS(band, 0, 0.015, 10.1, W, FL[1] + 2.15, FL[2] - 0.22, [], false);
  flatWin(Fo, 10.8, FL[1] + 0.9, 1.0, 1.25, dark, 0.5);
  cb.win(Fo, 13.55, FL[1] + 0.05, 1.3, 2.1, { frame: alu, glass: dark, cols: 2, ft: 0.06, surround: plinth, sw: 0.08, sp: 0.03, blind: shutter, blindFrac: 0.2 });
  box(paintMat('#f4f4f2', 0.4, 0.1), 11.55, 12.4, 0.02, 0.32, FL[1] + 2.0, FL[1] + 2.58);
  cb.cyl(paintMat('#3a3d40', 0.5, 0.2), Fo, 11.85, 0.33, 0.22, 0.22, FL[1] + 2.06, FL[1] + 2.07, 16);
  box(black, 11.6, 12.35, 0.05, 0.28, FL[1] + 1.95, FL[1] + 2.0);
  const trellis = paintMat('#8a6a44', 0.8, 0);
  for (const c of [11.55, 12.4]) for (let i = -4; i <= 4; i++) {
    cb.b.add(trellis, beam(W3(c - 0.3 + i * 0.07, 0.03, FL[1] + 1.0), W3(c + 0.3 + i * 0.07, 0.03, FL[1] + 1.9), 0.02, 0.01));
    cb.b.add(trellis, beam(W3(c + 0.3 + i * 0.07, 0.03, FL[1] + 1.0), W3(c - 0.3 + i * 0.07, 0.03, FL[1] + 1.9), 0.02, 0.01));
  }
  for (let i = 0; i < 11; i++) {
    const s = 10.3 + i * 0.42, o = oAt(s) - 0.2, r = 0.09 + ((i * 37) % 5) * 0.015;
    cb.cyl(i % 3 ? terracotta : paintMat('#2f4a3a', 0.7, 0), Fo, s, o, r * 0.8, r, FL[1] + 1.02, FL[1] + 1.02 + r * 1.6, 10);
    cb.b.add(i % 2 ? leaf : leafL, new THREE.IcosahedronGeometry(r * 1.2, 0), trs(...(W3(s, o, FL[1] + 1.02 + r * 2.1).toArray() as [number, number, number])));
  }

  // ---------- roof ----------
  cb.geo(roofTile, hipRoof(W, D, EAVE + 1.1 - EAVE, 0.3), F, W / 2, -D / 2, ROOF + 0.15);
  // skylight: shaft through the roof, glazed lantern with a frame grid
  const sky1 = EAVE + 1.65;
  wallS(white, SK[2] + 0.1, SK[2], SK[0] - 0.1, SK[1] + 0.1, ROOF - 0.25, sky1 - 0.4);
  wallS(white, SK[3], SK[3] - 0.1, SK[0] - 0.1, SK[1] + 0.1, ROOF - 0.25, sky1 - 0.4);
  wallO(white, SK[0] - 0.1, SK[0], SK[2], SK[3], ROOF - 0.25, sky1 - 0.4);
  wallO(white, SK[1], SK[1] + 0.1, SK[2], SK[3], ROOF - 0.25, sky1 - 0.4);
  box(clear, SK[0] - 0.1, SK[1] + 0.1, SK[2] + 0.1, SK[3] - 0.1, sky1 - 0.4, sky1 - 0.38);
  for (let s = SK[0]; s <= SK[1] + 0.01; s += (SK[1] - SK[0]) / 3) box(alu, s - 0.03, s + 0.03, SK[2] + 0.1, SK[3] - 0.1, sky1 - 0.4, sky1 - 0.34);
  for (let o = SK[2]; o >= SK[3] - 0.01; o -= (SK[2] - SK[3]) / 4) box(alu, SK[0] - 0.1, SK[1] + 0.1, o - 0.03, o + 0.03, sky1 - 0.4, sky1 - 0.34);

  // ---------- the core: corridor, lobbies, stairs ----------
  const CW = 0.15;   // core wall thickness
  // party walls on both sides of the core, full height, with the flats' doors on each landing
  const doorO: Hole = [-7.23, -8.13, 0, 0];
  for (const [s0, s1, sideMat] of [[C0 - CW, C0, stairWall], [C1, C1 + CW, stairWall]] as const) {
    const holes: Hole[] = [];
    for (let k = 1; k <= 3; k++) holes.push([doorO[0], doorO[1], FL[k], FL[k] + 2.05]);
    holes.push([doorO[0], doorO[1], F0, F0 + 2.05]);
    wallO(sideMat, s0, s1, LOB0, HL1, F0, ROOF - 0.25, holes);
    // in front of the landing: the corridor below, the flats' front rooms above
    // (on the 2nd floor the north one is gone: that space is the 2º Esq.'s sala)
    if (s0 === C1) { wallO(yellow, s0, s1, -WT, LOB0, FL[1] - 0.22, FL[2]); wallO(yellow, s0, s1, -WT, LOB0, FL[3] - 0.2, ROOF - 0.25); }
    else wallO(yellow, s0, s1, -WT, LOB0, FL[1] - 0.22, ROOF - 0.25);
  }
  wallS(stairWall, HL1 - CW, HL1, C0 - CW, C1 + CW, F0, ROOF - 0.25);          // back of the stair
  wallS(stairWall, LOB0 + CW, LOB0, C0, C1, FL[1] - 0.22, ROOF - 0.25);        // front of the landings above the corridor
  // ground corridor (1.9 m), azulejo to 1.7 m, yellow above; two steps up inside the door
  const K0 = 6.7, K1 = 8.6;
  for (const [s0, s1, inner] of [[K0 - CW, K0, K0], [K1, K1 + CW, K1]] as const) {
    wallO(stairWall, s0, s1, -WT, LOB0, G, FL[1] - 0.22);
    const sgn = inner === K0 ? 1 : -1;
    box(azul, inner, inner + sgn * 0.012, -WT, LOB0, F0, F0 + 2.0);
    box(white, inner, inner + sgn * 0.012, -WT, LOB0, F0 + 2.0, FL[1] - 0.22);
    box(skirt, inner, inner + sgn * 0.016, -WT, LOB0, F0 - 0.02, F0 + 0.08);
  }
  wallS(stairWall, LOB0 + CW, LOB0, C0, K0 - CW, F0, FL[1] - 0.22);
  wallS(stairWall, LOB0 + CW, LOB0, K1 + CW, C1, F0, FL[1] - 0.22);
  box(ceiling, K0, K1, -WT, LOB0, FL[1] - 0.24, FL[1] - 0.22);
  // mailboxes on the south wall near the door, notice board by the lobby
  box(paintMat('#eeeeea', 0.4, 0.2), K0 + 0.012, K0 + 0.2, -1.5, -2.6, F0 + 1.0, F0 + 1.6);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(black, K0 + 0.2, K0 + 0.205, -1.56 - i * 0.26, -1.74 - i * 0.26, F0 + 1.1 + j * 0.27, F0 + 1.14 + j * 0.27);
  box(paintMat('#b8875a', 0.9, 0), C0, C0 + 0.02, -6.65, -7.15, F0 + 1.2, F0 + 1.7);
  // landings, half landings, flights
  const NOSE = 0.02;
  const flight = (fs: [number, number], oA: number, oB: number, y0: number, y1: number, n: number) => {
    const h = (y1 - y0) / n, run = oB - oA, r = run / n, dir = Math.sign(run);
    for (let i = 0; i < n; i++) {
      const a = oA + i * r, b = oA + (i + 1) * r, top = y0 + (i + 1) * h;
      box(marbleD, fs[0], fs[1], a, b, top - h - 0.02, top - 0.03);
      box(marbleL, fs[0], fs[1], a - dir * NOSE, b, top - 0.03, top);
    }
    // ramp through the nosings (the player walks on it) and the white soffit under it
    const len = (Math.abs(run) - Math.abs(r)) * F.ko, slope = (y1 - y0 - h) / len, pitch = Math.atan(slope) * dir * -1;   // in metres
    const cl = Math.hypot(len, y1 - y0 - h);
    const oc = oA + (run - r) / 2, yc = y0 + h + (y1 - y0 - h) / 2;
    pitched(null, (fs[0] + fs[1]) / 2, oc, yc - 0.05, (fs[1] - fs[0]) * F.ks, 0.1, cl + Math.abs(r) * F.ko, pitch, true);
    pitched(white, (fs[0] + fs[1]) / 2, oc, yc - 0.34, (fs[1] - fs[0]) * F.ks, 0.12, cl + Math.abs(r) * F.ko, pitch);
    // white balusters and the dark handrail on the well side
    const ws = fs === FA ? FA[0] + 0.03 : FB[1] - 0.03;
    for (let i = 0; i < n; i++) {
      const o = oA + (i + 0.5) * r, yb = y0 + (i + 1) * h;
      box(white, ws - 0.012, ws + 0.012, o - 0.012, o + 0.012, yb, yb + 0.9);
    }
    cb.b.add(black, beam(W3(ws, oA, y0 + h + 0.92), W3(ws, oB, y1 + 0.92), 0.05, 0.04));
  };
  for (let k = 0; k < 3; k++) {
    const y0 = FL[k], y1 = FL[k + 1], mid = (y0 + y1) / 2, n = k === 0 ? 9 : 8;
    flight(FA, LOB1, HL0, y0, mid, n);
    box(marbleL, C0, C1, HL0, HL1, mid - 0.22, mid, true);
    box(white, C0, C1, HL0, HL1, mid - 0.24, mid - 0.22);
    flight(FB, HL0, LOB1, mid, y1, n);
    // half landing's railing between the flights' rails
    box(white, FB[1] - 0.03, FA[0] + 0.03, HL0 - 0.012, HL0 + 0.012, mid, mid + 0.9);
  }
  for (let k = 1; k <= 3; k++) box(marbleL, C0, C1, LOB0, LOB1, FL[k] - 0.02, FL[k] + 0.0, false);
  // top landing: guard over the last flight A's void
  box(white, FA[0], C1, LOB1 - 0.012, LOB1 + 0.012, FL[3], FL[3] + 0.9, true);
  cb.b.add(black, beam(W3(FA[0], LOB1, FL[3] + 0.92), W3(C1, LOB1, FL[3] + 0.92), 0.05, 0.04));
  // skirting along the stair walls
  for (let k = 0; k <= 3; k++) {
    box(skirt, C0, C0 + 0.015, LOB0, HL1, FL[k], FL[k] + 0.08); box(skirt, C1 - 0.015, C1, LOB0, HL1, FL[k], FL[k] + 0.08);
  }
  // landing doors, meter cabinets, lamps; plants on the 2nd
  const flatDoor = (s: number, side: 1 | -1, y: number, m: THREE.Material, open: boolean) => {
    const o0 = doorO[0], o1 = doorO[1];
    box(marbleL, s, s + side * 0.03, o0 + 0.07, o0, y, y + 2.12);
    box(marbleL, s, s + side * 0.03, o1, o1 - 0.07, y, y + 2.12);
    box(marbleL, s, s + side * 0.03, o0 + 0.07, o1 - 0.07, y + 2.05, y + 2.12);
    if (!open) {
      box(m, s - side * 0.12, s - side * 0.07, o0, o1, y, y + 2.05, true);
      box(paintMat('#c8c8c4', 0.3, 0.8), s - side * 0.02, s + side * 0.0, o1 + 0.06, o1 + 0.14, y + 0.98, y + 1.02);
      box(paintMat('#5a4b3e', 0.95, 0), s + side * 0.05, s + side * 0.65, o0 - 0.05, o1 + 0.05, y, y + 0.015);   // doormat
    }
  };
  for (let k = 0; k <= 3; k++) {
    const y = FL[k];
    const southM = k === 2 ? paintMat('#6b4426', 0.5, 0.05) : k === 3 ? woodGold : wood;
    flatDoor(C0, 1, y, southM, false);
    flatDoor(C1, -1, y, k === 3 ? woodGold : wood, k === 2);
    // meter cabinet on the wall facing the stair (two dark wooden doors)
    const cy = y + 1.1;
    if (k > 0) box(wood, 7.2, 8.2, LOB0, LOB0 - 0.1, cy, cy + 0.95);
    if (k > 0) box(black, 7.2, 8.2, LOB0 - 0.1, LOB0 - 0.105, cy + 0.47, cy + 0.49);
    cb.cyl(lamp, F, 7.65, (LOB0 + LOB1) / 2, 0.16, 0.16, (k < 3 ? FL[k + 1] : ROOF) - 0.3, (k < 3 ? FL[k + 1] : ROOF) - 0.25, 16);
  }
  cb.cyl(lamp, F, 7.65, -3.5, 0.14, 0.14, FL[1] - 0.3, FL[1] - 0.25, 16);
  for (const [s, o, r] of [[6.85, -6.95, 0.22], [8.45, -6.9, 0.18]] as const) {
    cb.cyl(terracotta, F, s, o, r * 0.8, r, FL[2], FL[2] + r * 1.6, 12);
    cb.b.add(leaf, new THREE.IcosahedronGeometry(r * 1.9, 1), trs(...(W3(s, o, FL[2] + r * 2.4).toArray() as [number, number, number]), 0, 1, 1.3, 1));
  }

  // ---------- the owner's flat: 2º Esq., the white door (north half of the 2nd floor) ----------
  // From his sketch (the hall straight on from the door to the bathroom; on the right the sala by the door and quarto 3
  // with its bathroom, both onto the enclosed varanda; on the left the long cozinha by the door, quarto 1 with its
  // bathroom on the hall, quarto 2) and his video IMG_8665 for the look. Laid out in true metres inside the enlarged
  // shell (FF = an unscaled frame), so furniture keeps its real size; doors 1.2 m wide so the game camera gets through.
  const Fi = new Fr(A2[0], A2[1], TT[0], TT[1]); FF = Fi;
  const ms = (s: number) => s * KS, mo = (o: number) => o * KO;
  const y2 = FL[2], c2 = FL[3] - 0.22, S1 = ms(W - WT), O0 = mo(-WT), O1 = mo(-D + WT);
  const PW = 0.12, DH = y2 + 2.2;
  const CS1 = ms(C1 + CW), CO1 = mo(HL1 - CW), D0 = mo(doorO[0]), D1 = mo(doorO[1]);
  // the sala and the cozinha also take the room in front of / behind the stair (south to the core's far wall)
  const SS0 = ms(C0), LF = mo(LOB0 + CW);
  for (const [a, b, p, q] of [[CS1, S1, O0, O1], [SS0, CS1, O0, LF], [SS0, CS1, CO1, O1]]) { box(floorWood, a, b, p, q, y2, y2 + 0.015); box(ceiling, a, b, p, q, c2 - 0.01, c2); }
  // white lining on the outer walls; the flat's south wall (the stair, then the empty space behind it)
  const FH: [number, number][] = [[ms(6.75), ms(8.6)], [ms(9.6), ms(11.2)], [ms(12.2), ms(14.6)]];   // the glass doors to the varanda
  wallS(flatWall, O0 - 0.012, O0, SS0, S1, y2, c2, FH.map(([a, b]) => [a, b, y2, y2 + 2.25] as Hole), false);
  wallS(flatWall, O1, O1 + 0.012, SS0, S1, y2, c2, backCols2.filter(([a]) => a > 7.5).map(([a, b]) => [ms(a), ms(b), y2 + 0.95, y2 + 2.15] as Hole), false);
  wallO(flatWall, S1 - 0.012, S1, O0, O1, y2, c2, [], false);
  wallO(flatWall, CS1, CS1 + 0.012, mo(LOB0), CO1, y2, c2, [[D0, D1, y2, y2 + 2.05]], false);
  wallO(flatWall, SS0, SS0 + 0.012, O0, LF, y2, c2, [], false); wallS(flatWall, LF, LF + 0.012, SS0, ms(C1), y2, c2, [], false);   // sala: south wall, the landing's front
  wallO(flatWall, SS0 - 0.14, SS0 + 0.012, CO1, O1, y2, c2); wallS(flatWall, CO1 - 0.012, CO1, SS0, CS1, y2, c2, [], false);   // cozinha: south wall, the stair's back
  const pwS = (o: number, s0: number, s1: number, holes: [number, number][] = []) => wallS(flatWall, o - PW / 2, o + PW / 2, s0, s1, y2, c2, holes.map(([a, b]) => [a, b, y2, DH] as Hole));
  const pwO = (s: number, o0: number, o1: number, holes: [number, number][] = []) => wallO(flatWall, s - PW / 2, s + PW / 2, o0, o1, y2, c2, holes.map(([a, b]) => [a, b, y2, DH] as Hole));
  // hall o HF..HB; right (front): sala | quarto 3 (+ bathroom); left (back): cozinha | quarto 1 (+ bathroom) | quarto 2; bathroom at the end
  const HF = -8.55, HB = -11.25, SQ = 18.4, KQ = 15.9, QQ = 19.6, BW_ = 22.2, BB_ = -12.95, E3S = 20.75, E3B = -6.3, E1N = KQ + 1.45, E1B = -13.6;
  pwS(HF, CS1, S1, [[15.2, 16.4], [19.4, 20.6]]);         // sala's door by the entrance, quarto 3's further on (and the two bathrooms apart)
  pwO(SQ, O0, HF);                                       // sala | quarto 3
  pwO(E3S, E3B, HF, [[-6.65, -7.85]]); pwS(E3B, E3S, S1);  // quarto 3's bathroom: from the line of the hall door to the end wall, the door at its side
  pwS(HB, CS1, BW_, [[14.56, 15.84], [17.6, 18.8], [QQ + 0.06, BW_ - 0.06]]);   // cozinha and quarto 1 doors, the way to quarto 2
  pwO(KQ, HB, O1);                                       // cozinha | quarto 1
  pwO(QQ, BB_, O1);                                      // quarto 1 | quarto 2
  pwS(BB_, QQ, S1, [[QQ + 0.25, QQ + 1.45]]);                      // quarto 2's door off the hall's end (and the bathroom's back)
  pwO(QQ, HB, BB_);                                       // the hall's end beside quarto 2's door
  pwO(BW_, HF, BB_, [[-9.15, -10.65]]);                   // the bathroom ahead
  pwO(E1N, HB, E1B, [[-11.75, -12.95]]); pwS(E1B, KQ, E1N + PW / 2);   // quarto 1's bathroom, on the hall
  // round column at the entrance, on the right (as in the video)
  cb.cyl(flatWall, Fi, CS1 + 0.26, HF, 0.26, 0.26, y2, c2, 20); cb.solid(Fi, CS1 + 0.02, CS1 + 0.5, HF - 0.22, HF + 0.22, y2, c2);
  // tiles: cozinha and the three bathrooms
  const tileF = (a: number, b: number, p: number, q: number) => box(tileFloor, a, b, p, q, y2 + 0.015, y2 + 0.02);
  tileF(CS1, KQ - 0.06, HB - 0.06, O1); tileF(SS0, CS1, CO1, O1); tileF(BW_ + 0.06, S1, HF - 0.06, BB_ + 0.06); tileF(E3S + 0.06, S1, E3B - 0.06, HF + 0.06); tileF(KQ + 0.06, E1N - 0.06, HB - 0.06, E1B + 0.06);
  box(tileW, S1 - 0.02, S1 - 0.012, HF - 0.06, BB_ + 0.06, y2, y2 + 2.0); box(tileW, S1 - 0.02, S1 - 0.012, E3B - 0.06, HF + 0.06, y2, y2 + 2.0); box(tileW, KQ + 0.06, KQ + 0.068, HB - 0.06, E1B + 0.06, y2, y2 + 2.0);
  // glass doors to the varanda; its floor
  for (const [a, b] of FH) cb.win(Fi, (a + b) / 2, y2 + 0.02, b - a, 2.23, { frame: alu, glass: clear, cols: 2, ft: 0.06 });
  // white plaster on the inner half of their reveals (the yellow render is only outside)
  for (const [a, b] of FH) { box(flatWall, a - 0.01, a + 0.012, -0.08, -WT - 0.01, y2, y2 + 2.26); box(flatWall, b - 0.012, b + 0.01, -0.08, -WT - 0.01, y2, y2 + 2.26); box(flatWall, a - 0.01, b + 0.01, -0.08, -WT - 0.01, y2 + 2.24, y2 + 2.27); }
  // its floor the whole length of the front (it stopped at the sala, leaving the slab's render showing at the south end)
  box(tileFloor, WT + 0.02, ms(W) - 0.15, 0, mo(0.9), y2 + 0.02, y2 + 0.03);
  // the white door: hinge on the front jamb, swings 90° into the hall (E opens / shuts it)
  const DW = D1 - D0;
  door(Fi.W(CS1, D0), y2 + 0.005, [
    [doorWhite, -0.05, 0, 0, 2.04, DW, 0],
    [steel0, -0.09, -0.05, 0.98, 1.02, DW + 0.06, DW + 0.14], [steel0, 0, 0.04, 0.98, 1.02, DW + 0.06, DW + 0.14],
  ], -Math.PI / 2, [-0.05, 0, 0, 2.04, DW, 0]);

  // ---------- furniture ----------
  const fur = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, h0: number, h1: number, col = false) => box(m, Math.min(s0, s1), Math.max(s0, s1), Math.max(o0, o1), Math.min(o0, o1), y2 + h0, y2 + h1, col);
  const oak = phMat('oak_veneer_01', 0.8, { color: '#f0dcb8', rough: 0.9 }), walnut = paintMat('#6e4a2c', 0.55, 0), whiteF = paintMat('#f1f0ec', 0.4, 0.05);
  const steel = paintMat('#c3c6c8', 0.3, 0.8), linen = paintMat('#eeebe4', 0.9, 0);
  const screen = new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: 0.15, metalness: 0.3, emissive: '#16202c' });
  const rgb = new THREE.MeshStandardMaterial({ color: '#7a3cff', emissive: '#6a2cff', emissiveIntensity: 1.4 });
  const rgb2 = new THREE.MeshStandardMaterial({ color: '#00c8ff', emissive: '#00b4ff', emissiveIntensity: 1.2 });
  const clothes = [paintMat('#2b2f3a', 0.9, 0), paintMat('#8a8f96', 0.9, 0), paintMat('#5a2f2f', 0.9, 0), paintMat('#e5e2da', 0.9, 0), paintMat('#3e5a46', 0.9, 0)];
  // Real furniture models (Poly Haven, CC0, 1k textures, public/assets/props/<id>): loaded after the town is up and
  // dropped in place; the colliders are plain boxes added now. `face`: the way its front looks, in (s, o).
  const inner = new THREE.Group(); inner.name = 'reinaldo15-furniture';
  const gltfs = new Map<string, Promise<THREE.Group>>();
  const loadProp = (id: string) => {
    let pr = gltfs.get(id);
    if (!pr) { pr = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/${id}/${id}.gltf`).then((g) => g.scene); gltfs.set(id, pr); }
    return pr;
  };
  const prop = (id: string, s_: number, o: number, face: [number, number], o2: { w?: number; h?: number; y?: number; hang?: boolean; col?: [number, number, number]; keep?: boolean; tint?: string } = {}) => {
    const [x, z] = Fi.W(s_, o), [x1, z1] = Fi.W(s_ + face[0], o + face[1]);
    const rot = Math.atan2(x1 - x, z1 - z);
    if (o2.col) {   // collider: width across the front, depth, height
      const [cw, cd, chh] = o2.col, ux = face[0], uo = face[1];
      const a = Math.abs(ux) > Math.abs(uo);
      cb.solid(Fi, s_ - (a ? cd : cw) / 2, s_ + (a ? cd : cw) / 2, o - (a ? cw : cd) / 2, o + (a ? cw : cd) / 2, y2, y2 + chh);
    }
    loadProp(id).then((scene) => {
      const m = scene.clone(true);
      const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
      // its long side across the front (a model may be authored either way round)
      const turn = o2.w !== undefined && size.z > size.x * 1.15 && !o2.hang && !o2.keep;   // keep: a chair is deeper than wide, and already faces its own way
      const k = o2.w ? o2.w / Math.max(size.x, size.z) : o2.h ? o2.h / size.y : 1;
      m.scale.setScalar(k);
      const c = box.getCenter(new THREE.Vector3());
      const g = new THREE.Group();
      m.position.set(-c.x * k, (o2.hang ? -box.max.y : -box.min.y) * k, -c.z * k);
      const tw = new THREE.Group(); tw.add(m); if (turn) tw.rotation.y = Math.PI / 2;
      g.add(tw);
      g.position.set(x, o2.hang ? c2 : y2 + (o2.y ?? 0), z); g.rotation.y = rot;
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; if (o2.tint) { const c = (mm.material as THREE.MeshStandardMaterial).clone(); c.color.set(o2.tint); mm.material = c; } } });
      inner.add(g);
    }).catch((e) => console.warn('prop', id, e));
  };

  const rbox = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, h0: number, h1: number, r: number) => {
    const ds = Math.abs(s1 - s0), dO = Math.abs(o1 - o0), dh = h1 - h0;
    cb.geo(m, new RoundedBoxGeometry(ds, dh, dO, 3, Math.min(r, ds / 2.01, dO / 2.01, dh / 2.01)), Fi, (s0 + s1) / 2, (o0 + o1) / 2, y2 + (h0 + h1) / 2);
  };
  /** Bed with its head against a wall at s = s0 (alongS) or at o = o0: a padded headboard, a deep mattress, the cover
   *  falling over the sides and foot with rounded edges, two plump pillows, a bedside table each side. */
  const bed = (s0: number, s1: number, o0: number, o1: number, alongS: boolean, cover: THREE.Material) => {
    const ds = Math.sign(s1 - s0), dO = Math.sign(o1 - o0);
    const S = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
    const head = phMat('leather_white', 1.5, { color: '#efe9df', rough: 0.8 });
    cb.solid(Fi, ...S(s0, s1), ...S(o0, o1), y2, y2 + 0.6);
    if (alongS) {
      rbox(walnut, ...S(s0 + ds * 0.08, s1), ...S(o0, o1), 0.08, 0.3, 0.02);                                  // base
      rbox(linen, ...S(s0 + ds * 0.1, s1 - ds * 0.02), ...S(o0 + dO * 0.02, o1 - dO * 0.02), 0.3, 0.54, 0.06); // mattress
      rbox(cover, ...S(s0 + ds * 0.55, s1 + ds * 0.03), ...S(o0 - dO * 0.03, o1 + dO * 0.03), 0.26, 0.6, 0.07);   // cover
      rbox(head, ...S(s0, s0 + ds * 0.1), ...S(o0 - dO * 0.06, o1 + dO * 0.06), 0.1, 1.15, 0.04);              // headboard
      const om = (o0 + o1) / 2, hw = Math.abs(o1 - o0) / 2;
      for (const c of [om - hw / 2, om + hw / 2]) rbox(linen, ...S(s0 + ds * 0.14, s0 + ds * 0.5), c - hw * 0.44, c + hw * 0.44, 0.52, 0.7, 0.08);
      for (const oc of [o0 - dO * 0.25, o1 + dO * 0.25]) prop('side_table_01', s0 + ds * 0.22, oc, [ds, 0], { w: 0.42, col: [0.42, 0.42, 0.55] });
    } else {
      rbox(walnut, ...S(s0, s1), ...S(o0 + dO * 0.08, o1), 0.08, 0.3, 0.02);
      rbox(linen, ...S(s0 + ds * 0.02, s1 - ds * 0.02), ...S(o0 + dO * 0.1, o1 - dO * 0.02), 0.3, 0.54, 0.06);
      rbox(cover, ...S(s0 - ds * 0.03, s1 + ds * 0.03), ...S(o0 + dO * 0.55, o1 + dO * 0.03), 0.26, 0.6, 0.07);
      rbox(head, ...S(s0 - ds * 0.06, s1 + ds * 0.06), ...S(o0, o0 + dO * 0.1), 0.1, 1.15, 0.04);
      const sm = (s0 + s1) / 2, hw = Math.abs(s1 - s0) / 2;
      for (const c of [sm - hw / 2, sm + hw / 2]) rbox(linen, c - hw * 0.44, c + hw * 0.44, ...S(o0 + dO * 0.14, o0 + dO * 0.5), 0.52, 0.7, 0.08);
      for (const sc of [s0 - ds * 0.25, s1 + ds * 0.25]) prop('side_table_01', sc, o0 + dO * 0.22, [0, dO], { w: 0.42, col: [0.42, 0.42, 0.55] });
    }
  };
  /** Toilet, its cistern against the wall that lies (backDs, backDo) from it: a turned ceramic bowl, seat and lid,
   *  a rounded cistern with its flush plate. */
  const ceramic = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 0.1, metalness: 0.02 });
  const bowlGeo = new THREE.LatheGeometry([[0.0, 0], [0.13, 0], [0.15, 0.08], [0.16, 0.22], [0.19, 0.36], [0.2, 0.4], [0.17, 0.41], [0.15, 0.3], [0.04, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const seatGeo = new THREE.TorusGeometry(0.155, 0.025, 10, 28).rotateX(Math.PI / 2);
  const lidGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.02, 28);
  const wc = (s_: number, o: number, backDs: number, backDo: number) => {
    const alongS = backDs !== 0, k = 1.25;
    const sx = alongS ? k : 1, sz = alongS ? 1 : k, sh = backDs * 0.06, oh = backDo * 0.06;
    cb.geo(ceramic, bowlGeo, Fi, s_ - sh, o - oh, y2, 0, sx, 1, sz);
    cb.geo(ceramic, seatGeo, Fi, s_ - sh, o - oh, y2 + 0.425, 0, sx, 1, sz);
    cb.geo(ceramic, lidGeo, Fi, s_ - sh, o - oh, y2 + 0.45, 0, sx, 1, sz);
    const cs = s_ + backDs * 0.22, co = o + backDo * 0.22, hw = 0.19, hd = 0.09;
    rbox(ceramic, cs - (alongS ? hd : hw), cs + (alongS ? hd : hw), co - (alongS ? hw : hd), co + (alongS ? hw : hd), 0.38, 0.82, 0.04);
    rbox(steel, cs - backDs * hd - 0.06 * (alongS ? 0.1 : 1), cs - backDs * hd + 0.06 * (alongS ? 0.1 : 1), co - backDo * hd - 0.06 * (alongS ? 1 : 0.1), co - backDo * hd + 0.06 * (alongS ? 1 : 0.1), 0.66, 0.74, 0.005);
    cb.solid(Fi, s_ - 0.22, s_ + 0.22, o - 0.22, o + 0.22, y2, y2 + 0.45);
  };
  /** Walk-in shower: a low white tray, a clear glass screen in a black frame on its open side, a rain head on an arm
   *  and the mixer bar (as in the video). */
  const shower = (s0: number, s1: number, o0: number, o1: number) => {
    const blk = paintMat('#16171a', 0.35, 0.6);
    rbox(whiteF, Math.min(s0, s1), Math.max(s0, s1), Math.min(o0, o1), Math.max(o0, o1), 0, 0.06, 0.02);
    cb.solid(Fi, Math.min(s0, s1), Math.max(s0, s1), Math.min(o0, o1), Math.max(o0, o1), y2, y2 + 0.06);
    box(clear, Math.min(s0, s1), Math.max(s0, s1), o0, o0 - 0.012 * Math.sign(o0 - o1), y2 + 0.06, y2 + 2.0);
    for (const [a, b] of [[Math.min(s0, s1), Math.min(s0, s1) + 0.03], [Math.max(s0, s1) - 0.03, Math.max(s0, s1)]]) box(blk, a, b, o0 + 0.01 * Math.sign(o0 - o1), o0 - 0.02 * Math.sign(o0 - o1), y2 + 0.06, y2 + 2.0);
    box(blk, Math.min(s0, s1), Math.max(s0, s1), o0 + 0.01 * Math.sign(o0 - o1), o0 - 0.02 * Math.sign(o0 - o1), y2 + 1.97, y2 + 2.0);
    const sm = (s0 + s1) / 2, ob = o1 + 0.04 * Math.sign(o0 - o1), om = (o0 + o1) / 2;
    box(blk, sm - 0.012, sm + 0.012, ob, ob + 0.03 * Math.sign(o0 - o1), y2 + 0.9, y2 + 2.1);            // riser
    box(blk, sm - 0.012, sm + 0.012, ob, om, y2 + 2.08, y2 + 2.1);                                       // arm
    cb.cyl(blk, Fi, sm, om, 0.13, 0.13, y2 + 2.04, y2 + 2.06, 24);                                       // rain head
    box(blk, sm - 0.09, sm + 0.09, ob, ob + 0.05 * Math.sign(o0 - o1), y2 + 1.0, y2 + 1.06);            // mixer
  };
  /** Basin on a cabinet standing on the floor, its back to the wall at o = o0 (or s = s0 when alongS), mirror above. */
  const vanity = (s0: number, s1: number, o0: number, o1: number, alongS = false) => {
    fur(oak, s0, s1, o0, o1, 0.25, 0.8, true); fur(ceramic, s0, s1, o0, o1, 0.8, 0.86);   // wall-hung oak cabinet, white basin top (video)
    const sm = (s0 + s1) / 2, om = (o0 + o1) / 2;
    if (alongS) { fur(black, s0 + 0.04, s0 + 0.1, om - 0.03, om + 0.03, 0.86, 1.08); box(mirror, Math.min(s0, s0 + 0.008), Math.max(s0, s0 + 0.008), o0 - 0.05, o1 + 0.05, y2 + 1.1, y2 + 1.9); }
    else { fur(black, sm - 0.03, sm + 0.03, o0, o0 + Math.sign(o1 - o0) * 0.1, 0.86, 1.08); box(mirror, s0 + 0.05, s1 - 0.05, o0, o0 + Math.sign(o1 - o0) * 0.008, y2 + 1.1, y2 + 1.9); }
  };
  const mirror = paintMat('#cfd8db', 0.05, 0.6);
  // ceiling lights, one or more per room as in a real flat: the discs glow and the nearest ones really light the
  // rooms once it gets dark; by day the house is lit by the sun through the windows
  const ceilLamp = new THREE.MeshStandardMaterial({ color: '#f4f1ea', emissive: '#ffe9c4', emissiveIntensity: 0 });
  const LAMPS: THREE.Vector3[] = [];
  const lampAt = (s_: number, o: number) => {
    cb.cyl(ceilLamp, Fi, s_, o, 0.16, 0.16, c2 - 0.035, c2 - 0.005, 16);
    const [x, z] = Fi.W(s_, o); LAMPS.push(new THREE.Vector3(x, c2 - 0.7, z));
  };

  // hall: the long brown sideboard on the left with the wall light over it, white shoe cabinet on the right, the
  // picture on the end wall, coats and the shoe rack by the cozinha
  fur(walnut, 16.6, 18.1, HF - 0.06, HF - 0.5, 0, 0.82, true); fur(oak, 16.58, 18.12, HF - 0.06, HF - 0.52, 0.82, 0.86);
  box(lamp, 17.27, 17.43, HF - 0.06, HF - 0.11, y2 + 1.75, y2 + 1.95); box(lamp, 21.3, 21.46, HF - 0.06, HF - 0.11, y2 + 1.75, y2 + 1.95);
  fur(whiteF, 18.25, 19.25, HF - 0.06, HF - 0.4, 0, 1.0, true);
  prop('hanging_picture_frame_02', BW_ - 0.08, -10.95, [1, 0], { w: 0.5, y: 1.35 });   // the picture at the end of the hall
  prop('ceramic_vase_01', 17.75, HF - 0.28, [0, 1], { h: 0.4, y: 0.86 });             // on the sideboard
  fur(black, 16.0, 16.65, HB + 0.06, HB + 0.38, 0, 0.9, true);   // shoe rack
  cb.cyl(walnut, Fi, 17.2, HB + 0.35, 0.03, 0.03, y2, y2 + 1.75, 6);   // coat stand
  for (const [s_, o] of [[15.6, -9.9], [18.0, -9.9], [20.6, -9.9]] as const) lampAt(s_, o);
  // sala (by the entrance, out to the varanda): the long TV unit with shelves on the south wall, dining table for six,
  // black leather sofa by the glass doors, AC over them, the Christmas tree
  prop('modern_wooden_cabinet', SS0 + 0.24, -3.7, [1, 0], { w: 2.4, col: [2.4, 0.45, 0.6] });   // TV unit
  fur(screen, SS0 + 0.02, SS0 + 0.07, -2.8, -4.6, 1.0, 2.0);
  for (const h of [1.25, 1.7]) fur(black, SS0 + 0.01, SS0 + 0.26, -5.0, -7.2, h, h + 0.04);
  // black leather three-seater facing the TV, as in the video (Poly Haven has only period sofas): rounded cushions
  // in black leather (Poly Haven leather_white, darkened), on a low black plinth
  {
    const lea = phMat('leather_white', 1.5, { color: '#2a2a2c', rough: 0.75 }), S0 = 13.15, S1 = 14.05, OA = -2.45, OB = -4.95;
    rbox(black, S0 + 0.05, S1 - 0.05, OA - 0.05, OB + 0.05, 0.02, 0.2, 0.02);
    for (const [a, b] of [[OA, OA - 0.22], [OB + 0.22, OB]]) rbox(lea, S0, S1, a, b, 0.05, 0.64, 0.08);   // arms
    rbox(lea, S1 - 0.28, S1, OA - 0.2, OB + 0.2, 0.15, 0.9, 0.09);                                       // back
    for (let k = 0; k < 3; k++) {
      const o0 = OA - 0.22 - k * 0.687, o1 = o0 - 0.687;
      rbox(lea, S0 + 0.02, S1 - 0.26, o0 - 0.005, o1 + 0.005, 0.2, 0.46, 0.08);                          // seat cushions
      rbox(lea, S1 - 0.46, S1 - 0.24, o0 - 0.01, o1 + 0.01, 0.46, 0.86, 0.09);                           // back cushions
    }
    cb.solid(Fi, S0, S1, OB, OA, y2, y2 + 0.8);
  }
  prop('modern_coffee_table_01', 12.1, -3.7, [-1, 0], { w: 1.2, col: [1.2, 0.6, 0.45] });
  prop('potted_plant_02', SS0 + 0.45, -0.95, [1, 0], { h: 0.95 }); prop('potted_plant_04', 15.0, -7.9, [0, 1], { h: 0.6 });
  prop('hanging_picture_frame_01', 13.85, LF + 0.03, [0, -1], { w: 0.7, y: 1.3 });
  prop('throw_pillows_01', 13.55, -3.7, [-1, 0], { w: 1.0, y: 0.42 });
  // dining table for six, a metre wide, clear of the sofa's back and of the wall; the chair model looks along -z, so
  // `face` is the way its back is
  fur(oak, 15.95, 16.95, -3.6, -5.8, 0.72, 0.77, true); fur(walnut, 16.25, 16.65, -4.2, -5.2, 0, 0.72);
  // six tall-backed chairs, beige linen on a light oak frame (from the video)
  const linenB = phMat('rough_linen', 2, { color: '#f0cfa2', rough: 0.95 });
  for (const o of [-4.0, -4.7, -5.4]) for (const [sc, d] of [[15.4, -1], [17.5, 1]] as const) {
    for (const [a, b] of [[-0.2, -0.16], [0.16, 0.2]]) for (const [c, e] of [[-0.2, -0.16], [0.16, 0.2]]) fur(oak, sc + a, sc + b, o + c, o + e, 0, 0.44);
    rbox(oak, sc - 0.22, sc + 0.22, o - 0.22, o + 0.22, 0.42, 0.46, 0.01);
    rbox(linenB, sc - 0.21, sc + 0.21, o - 0.21, o + 0.21, 0.46, 0.52, 0.03);
    const bs = sc + d * 0.2;
    for (const oo of [o - 0.23, o + 0.2]) rbox(oak, Math.min(bs, bs + d * 0.05), Math.max(bs, bs + d * 0.05), oo, oo + 0.03, 0.44, 1.08, 0.01);   // oak posts
    rbox(linenB, Math.min(bs - d * 0.01, bs + d * 0.055), Math.max(bs - d * 0.01, bs + d * 0.055), o - 0.2, o + 0.2, 0.5, 1.06, 0.02);   // linen back, both sides
    cb.solid(Fi, sc - 0.23, sc + 0.23, o - 0.23, o + 0.23, y2, y2 + 0.95);
  }
  {   // display cabinet on the landing wall: walnut, glass front, lit shelves with vases, books and bowls
    const V0 = 11.6, V1 = 13.2, VB = LF + 0.03, VF = LF + 0.45, gold = paintMat('#c9a75a', 0.3, 0.8);
    fur(walnut, V0, V1, VB, VF, 0, 0.12, true); fur(walnut, V0, V1, VB, VF, 1.86, 1.92);
    fur(walnut, V0, V0 + 0.04, VB, VF, 0, 1.92, true); fur(walnut, V1 - 0.04, V1, VB, VF, 0, 1.92, true); fur(walnut, V0, V1, VB, VB + 0.02, 0, 1.92);
    fur(walnut, V0, V1, VB, VF, 0.12, 0.62);                                  // closed drawers below
    for (const s_ of [V0 + 0.4, V1 - 0.4]) fur(steel, s_ - 0.1, s_ + 0.1, VF, VF + 0.015, 0.4, 0.42);
    for (const h of [0.62, 1.04, 1.45]) fur(paintMat('#e9e4da', 0.3, 0), V0 + 0.04, V1 - 0.04, VB + 0.02, VF - 0.03, h, h + 0.02);
    fur(walnut, (V0 + V1) / 2 - 0.02, (V0 + V1) / 2 + 0.02, VB, VF, 0.62, 1.86);
    box(clear, V0 + 0.04, V1 - 0.04, VF - 0.01, VF, y2 + 0.62, y2 + 1.86);
    prop('ceramic_vase_01', V0 + 0.3, VB + 0.22, [0, 1], { h: 0.3, y: 0.64 });
    prop('ceramic_vase_01', V1 - 0.35, VB + 0.22, [0, 1], { h: 0.22, y: 1.47 });
    const books = [paintMat('#7a2e2a', 0.8, 0), paintMat('#2f4a5e', 0.8, 0), paintMat('#d7cdb8', 0.8, 0), paintMat('#3d5a3f', 0.8, 0)];
    for (let i = 0; i < 7; i++) fur(books[i % 4], V0 + 0.1 + i * 0.05, V0 + 0.14 + i * 0.05, VB + 0.05, VB + 0.3, 1.06, 1.3 + (i % 3) * 0.03);
    for (let i = 0; i < 5; i++) fur(books[(i + 1) % 4], V1 - 0.7 + i * 0.05, V1 - 0.66 + i * 0.05, VB + 0.05, VB + 0.28, 0.64, 0.86 + (i % 2) * 0.03);
    cb.cyl(gold, Fi, V1 - 0.35, VB + 0.22, 0.13, 0.08, y2 + 1.06, y2 + 1.12, 16);      // a bowl
    cb.cyl(paintMat('#efe9de', 0.2, 0.1), Fi, V0 + 0.45, VB + 0.22, 0.05, 0.06, y2 + 1.47, y2 + 1.65, 12);   // candle holders
    cb.cyl(gold, Fi, V0 + 0.65, VB + 0.22, 0.04, 0.05, y2 + 1.47, y2 + 1.7, 12);
    fur(paintMat('#20242a', 0.4, 0.2), (V0 + V1) / 2 + 0.15, (V0 + V1) / 2 + 0.4, VB + 0.04, VB + 0.06, 1.47, 1.75);   // a photo frame
    fur(paintMat('#ffe2a8', 0.5, 0), V0 + 0.06, V1 - 0.06, VB + 0.1, VB + 0.3, 1.835, 1.84);   // the strip light under the top
  }
  box(whiteF, 16.0, 17.0, O0 - 0.012, O0 - 0.25, y2 + 2.35, y2 + 2.62);   // AC unit
  {   // the Christmas tree: tiers of branches, baubles, a star, in a pot
    const TS = SS0 + 0.6, TO = -7.75, pine = paintMat('#24502f', 0.85, 0), pine2 = paintMat('#2e6339', 0.85, 0);
    cb.cyl(paintMat('#8c3b2a', 0.7, 0), Fi, TS, TO, 0.2, 0.16, y2, y2 + 0.3, 14); cb.cyl(paintMat('#5a3a22', 0.8, 0), Fi, TS, TO, 0.05, 0.05, y2 + 0.3, y2 + 0.5, 6);
    [[0.5, 0.45, 1.0], [0.42, 0.85, 1.35], [0.32, 1.2, 1.65], [0.2, 1.5, 1.95]].forEach(([r, a, b], i) => cb.cyl(i % 2 ? pine2 : pine, Fi, TS, TO, r, 0.03, y2 + a, y2 + b, 12));
    const bm = [paintMat('#c8202a', 0.25, 0.4), paintMat('#d9b44a', 0.2, 0.8), paintMat('#e8e4dc', 0.25, 0.3)];
    for (let i = 0; i < 22; i++) {
      const h = 0.55 + (i * 0.061) % 1.25, r = 0.5 * (1 - (h - 0.45) / 1.55) + 0.02, a = i * 2.4;
      cb.cyl(bm[i % 3], Fi, TS + Math.cos(a) * r, TO + Math.sin(a) * r, 0.04, 0.04, y2 + h, y2 + h + 0.07, 8);
    }
    cb.cyl(paintMat('#ffd76a', 0.2, 0.6), Fi, TS, TO, 0.08, 0.01, y2 + 1.95, y2 + 2.12, 5);
  }
  for (const [s_, o] of [[12.3, -4.3], [16.45, -4.7], [14.3, -7.0]] as const) lampAt(s_, o);
  // varanda (enclosed, sala to quarto 3): clothes lines and washing, the washing machine at the north end
  for (const o of [0.4, 0.8]) cb.b.add(paintMat('#e9d36a', 0.6, 0), beam(W3(ms(C0) + 0.3, o, y2 + 2.1), W3(ms(W) - 0.3, o, y2 + 2.1), 0.006));
  for (let s_ = 11.0; s_ < 14.0; s_ += 0.5) fur(clothes[Math.floor(s_ * 3) % clothes.length], s_, s_ + 0.32, 0.75, 0.85, 1.45, 2.08);
  fur(whiteF, ms(W) - 0.9, ms(W) - 0.3, 0.2, 0.8, 0.02, 0.87, true);
  // quarto 3 (front, north, onto the varanda) with its bathroom in the corner by the hall
  // wardrobe against the bathroom wall facing the window; bedside table, bed (grey covers), bedside table on the end
  // wall; across from the bed the chest of drawers with the big TV
  // the covers in the video: grey with white stripes (quarto 3), blue fleece (quarto 1), black and white leaves (quarto 2)
  const stripeT = textTex(512, 512, (x) => { x.fillStyle = '#8d9094'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#5f6266'; x.fillRect(0, 150, 512, 220); x.fillStyle = '#eceae6'; for (const y of [190, 236, 300]) x.fillRect(0, y, 512, 14); });
  const coverGrey = new THREE.MeshStandardMaterial({ map: stripeT, roughness: 0.95 });
  const leafT = textTex(512, 512, (x) => { x.fillStyle = '#f1efea'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#141414'; for (let i = 0; i < 40; i++) { const cx = (i * 97) % 512, cy = (i * 61) % 512; x.save(); x.translate(cx, cy); x.rotate(i * 0.9); x.beginPath(); x.ellipse(0, 0, 46, 16, 0, 0, Math.PI * 2); x.fill(); x.restore(); } });
  leafT.wrapS = leafT.wrapT = THREE.RepeatWrapping; leafT.repeat.set(2, 2);
  const coverLeaf = new THREE.MeshStandardMaterial({ map: leafT, roughness: 0.95 });
  const coverBlue = phMat('rough_linen', 2, { color: '#4f9fd8', rough: 1 });
  bed(S1, S1 - 2.05, -2.2, -3.8, true, coverGrey);
  {
    const A0 = 21.0, A1 = 23.7, AB = E3B + PW / 2, AF = AB + 0.6;
    fur(whiteF, A0, A1, AB, AF, 0, 2.25, true);
    for (let i = 1; i < 3; i++) fur(paintMat('#d9d7d1', 0.5, 0), A0 + i * 0.9 - 0.005, A0 + i * 0.9 + 0.005, AF, AF + 0.005, 0.05, 2.2);
    for (const s_ of [A0 + 0.8, A0 + 1.0, A0 + 1.7, A0 + 1.9]) fur(steel, s_ - 0.012, s_ + 0.012, AF, AF + 0.03, 0.95, 1.35);
    fur(walnut, SQ + PW / 2, SQ + 0.52, -2.0, -4.0, 0, 0.8, true); fur(oak, SQ + PW / 2, SQ + 0.53, -2.0, -4.0, 0.8, 0.83);
    for (const h of [0.2, 0.45, 0.7]) for (const o of [-2.5, -3.5]) fur(steel, SQ + 0.52, SQ + 0.53, o + 0.15, o - 0.15, h, h + 0.02);
    fur(screen, SQ + 0.1, SQ + 0.13, -2.15, -3.85, 1.12, 2.08); fur(black, SQ + 0.07, SQ + 0.1, -2.12, -3.88, 1.1, 2.1);   // 75" TV on the wall
    fur(black, SQ + 0.2, SQ + 0.4, -2.3, -2.55, 0.83, 0.88);   // the box
  }
  wc(S1 - 0.25, -6.75, 1, 0); shower(S1 - 1.0, S1, -7.3, HF + 0.07);
  vanity(21.7, 22.5, HF + PW / 2, HF + 0.52);
  lampAt(21.2, -3.0); lampAt(22.4, -7.4);
  prop('mid_century_lounge_chair', 20.1, -1.0, [1, -1], { w: 0.8, col: [0.75, 0.75, 0.9] });   // reading chair by the glass door
  // bathroom at the end of the hall: shower along the back, toilet, basin with mirror
  shower(BW_ + 0.07, S1, -11.9, BB_ + 0.07);
  wc(S1 - 0.25, -9.2, 1, 0);
  vanity(BW_ + 0.3, BW_ + 1.0, HF - PW / 2, HF - 0.52);
  lampAt(23.1, -10.7);
  // cozinha (left of the entrance, long, the window at the back): the dispensa on the left as you go in, a white
  // table, white base units under oak uppers and the gold splashback on the left, the american fridge and the oven
  // column on the right, the washing machine under the counter
  fur(whiteF, SS0 + 0.02, SS0 + 0.64, -16.0, -21.8, 0, 0.88, true); fur(paintMat('#f4f4f2', 0.25, 0.05), SS0 + 0.02, SS0 + 0.66, -16.0, -21.8, 0.88, 0.92);
  fur(black, SS0 + 0.1, SS0 + 0.55, -16.6, -17.2, 0.92, 0.93); fur(steel, SS0 + 0.12, SS0 + 0.52, -19.0, -19.6, 0.92, 0.93);
  fur(oak, SS0 + 0.02, SS0 + 0.37, -16.0, -21.8, 1.5, 2.2); {   // the gold faceted 3D splashback: triangles in gold shades, metallic
    const goldT = textTex(1024, 256, (x) => { let r = 3; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 32; i++) for (let j = 0; j < 8; j++) for (const up of [0, 1]) { const l = 25 + rnd() * 45; x.fillStyle = `hsl(${36 + rnd() * 8},${55 + rnd() * 20}%,${l}%)`; x.beginPath(); const X = i * 32, Y = j * 32;
        if (up) { x.moveTo(X, Y); x.lineTo(X + 32, Y); x.lineTo(X + 32, Y + 32); } else { x.moveTo(X, Y); x.lineTo(X, Y + 32); x.lineTo(X + 32, Y + 32); } x.closePath(); x.fill(); } });
    goldT.wrapS = THREE.RepeatWrapping; goldT.repeat.set(2.5, 1);
    const goldM = new THREE.MeshStandardMaterial({ map: goldT, metalness: 0.85, roughness: 0.28, color: '#ffffff', side: THREE.DoubleSide }); goldT.repeat.set(5, 1);
    // (its own mesh: the merged builder re-projects UVs, which smears a facet pattern into stripes)
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.58), goldM), [gx, gz] = Fi.W(SS0 + 0.035, -18.9);
    gm.position.set(gx, y2 + 1.21, gz); gm.rotation.y = Fi.rot + Math.PI / 2; gm.receiveShadow = true; grp.add(gm);
    // doors: a seam every 0.6 m on the oak uppers and the white base units, long steel bar handles
    const seam = paintMat('#3b3025', 0.8, 0);
    for (let o = -16.0; o > -21.8 + 0.1; o -= 0.6) {
      fur(seam, SS0 + 0.37, SS0 + 0.375, o - 0.004, o + 0.004, 1.5, 2.2); fur(paintMat('#bdbdb8', 0.6, 0), SS0 + 0.64, SS0 + 0.645, o - 0.003, o + 0.003, 0.08, 0.86);
      fur(steel, SS0 + 0.375, SS0 + 0.39, o - 0.08, o - 0.095, 1.55, 1.75); fur(steel, SS0 + 0.645, SS0 + 0.66, o - 0.08, o - 0.095, 0.62, 0.82);
    }
  }
  fur(paintMat('#3a3c40', 0.3, 0.3), SS0 + 0.64, SS0 + 0.66, -17.8, -18.35, 0.05, 0.85);
  // the tall units in a row on the right wall, from the corner by the window: oven column, american fridge, dispensa
  const T0 = O1 + 0.02;
  fur(whiteF, KQ - 0.68, KQ - PW / 2, T0, T0 + 1.35, 0, 2.2, true); fur(screen, KQ - 0.69, KQ - 0.68, T0 + 0.3, T0 + 0.9, 0.9, 1.45);
  fur(steel, KQ - 0.8, KQ - PW / 2, T0 + 1.4, T0 + 2.4, 0, 1.85, true); fur(black, KQ - 0.81, KQ - 0.8, T0 + 1.895, T0 + 1.905, 0.02, 1.83);
  for (const o of [T0 + 1.84, T0 + 1.96]) fur(steel, KQ - 0.86, KQ - 0.82, o - 0.015, o + 0.015, 0.7, 1.5);
  fur(whiteF, KQ - 0.7, KQ - PW / 2, T0 + 2.45, T0 + 3.65, 0, 2.2, true); fur(steel, KQ - 0.72, KQ - 0.7, T0 + 3.0, T0 + 3.04, 0.95, 1.15);   // dispensa
  for (const [s_, o] of [[13.0, -17.2], [13.0, -20.2], [15.2, -13.5]] as const) lampAt(s_, o);
  prop('wall_clock', 12.4, CO1 - 0.03, [0, -1], { w: 0.34, y: 1.75 });
  // quarto 1 (his): bathroom just left inside the door (toilet on the left, shower in the right corner); bed on the
  // left facing right, a bedside table each side; sliding wardrobe by the bed on the bathroom wall (one door half
  // open, clothes hanging, drawers shut); chest of drawers facing the bed with the big TV on the wall, PS5 and pad;
  // beside it the gaming desk: PC, two monitors, LED keyboard, mouse on a big mat, headset on its stand, two speakers
  wc(KQ + 0.3, -11.7, -1, 0); shower(KQ + 0.07, E1N - 0.07, -12.7, E1B + 0.07);
  vanity(E1N - 0.7, E1N - PW / 2, HB - PW / 2, HB - 0.5);   // basin on the hall wall, beside the door
  lampAt((KQ + E1N) / 2, -12.4);
  const WS0 = KQ + 0.07, WS1 = E1N, WO0 = E1B - 0.07, WO1 = E1B - 0.67;   // wardrobe against the bathroom's back wall, doors facing the room
  // white, closed, two sliding doors with long steel handles (he did not like the open walnut one)
  fur(whiteF, WS0, WS1, WO0, WO1, 0, 2.25, true);
  fur(paintMat('#dcdad4', 0.5, 0), (WS0 + WS1) / 2 - 0.005, (WS0 + WS1) / 2 + 0.005, WO1, WO1 - 0.005, 0.05, 2.2);
  for (const s_ of [(WS0 + WS1) / 2 - 0.12, (WS0 + WS1) / 2 + 0.12]) fur(steel, s_ - 0.012, s_ + 0.012, WO1, WO1 - 0.03, 0.85, 1.45);
  bed(KQ + PW / 2, KQ + 2.15, -15.0, -16.6, true, coverBlue);
  fur(walnut, QQ - 0.5, QQ - 0.06, -15.0, -16.6, 0, 0.78, true);
  for (const h of [0.22, 0.48]) fur(steel, QQ - 0.51, QQ - 0.5, -15.5, -16.1, h, h + 0.02);
  fur(screen, QQ - 0.12, QQ - 0.07, -14.9, -16.7, 1.15, 2.13); fur(black, QQ - 0.125, QQ - 0.115, -14.88, -16.72, 1.13, 2.15);
  fur(whiteF, QQ - 0.35, QQ - 0.25, -16.15, -16.45, 0.78, 1.18); fur(black, QQ - 0.36, QQ - 0.24, -16.27, -16.33, 0.78, 1.18);
  fur(whiteF, QQ - 0.44, QQ - 0.32, -15.5, -15.66, 0.78, 0.83);
  const GE = QQ - 0.06, SH = O1 + 0.08 - -19.4, GD0 = SH - 17.3, GD1 = SH - 19.4;   // the whole setup in the corner by the window
  const extraStatic: THREE.Object3D[] = [];   // built here but merged with the house below
  {   // the gaming setup, modelled from the video (no free CC0 gaming chair / PC exists to download): black desk on
    // steel legs with a desk-wide mat, two 27" monitors on stands, an RGB keyboard and mouse, the PC tower with a
    // glass side and lit fans, the headset on its stand, two speakers, and the black-and-red racing chair
    const blkL = phMat('leather_white', 2, { color: '#1b1b1d', rough: 0.6 }), redL = phMat('leather_white', 3, { color: '#3a3b40', rough: 0.6 });   // the dark grey pads (the TITAN chair in the video)
    const metal = paintMat('#2a2b2f', 0.35, 0.8), matM = paintMat('#151518', 0.95, 0);
    const desktop = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveIntensity: 0.35, map: null, emissiveMap: textTex(512, 288, (x) => {
      const g = x.createLinearGradient(0, 0, 512, 288); g.addColorStop(0, '#1d2b6b'); g.addColorStop(0.55, '#6a2bb8'); g.addColorStop(1, '#e0457b'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
      x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) x.fillRect(14, 16 + i * 40, 28, 28);
      x.fillStyle = 'rgba(10,10,14,0.85)'; x.fillRect(0, 270, 512, 18);
    }) });
    const keysT = textTex(512, 160, (x) => { x.fillStyle = '#0d0d10'; x.fillRect(0, 0, 512, 160);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 21; c++) { const h = (c * 17 + r * 40) % 360; x.fillStyle = `hsl(${h},90%,${r === 0 ? 45 : 60}%)`; x.fillRect(6 + c * 24, 8 + r * 25, 20, 20); x.fillStyle = '#1a1a1e'; x.fillRect(8 + c * 24, 10 + r * 25, 16, 16); } });
    const keys = new THREE.MeshStandardMaterial({ color: '#ffffff', map: keysT, emissive: '#ffffff', emissiveMap: keysT, emissiveIntensity: 0.6, roughness: 0.5 });
    // desk
    rbox(black, GE - 0.78, GE, GD1, GD0, 0.72, 0.76, 0.01); cb.solid(Fi, GE - 0.78, GE, GD1, GD0, y2, y2 + 0.76);
    for (const o of [GD0 - 0.08, GD1 + 0.08]) { rbox(metal, GE - 0.7, GE - 0.08, o - 0.03, o + 0.03, 0, 0.03, 0.01); rbox(metal, GE - 0.42, GE - 0.36, o - 0.03, o + 0.03, 0.03, 0.72, 0.01); }
    rbox(matM, GE - 0.7, GE - 0.3, GD1 + 0.3, GD0 - 0.3, 0.76, 0.765, 0.01);
    // monitors
    for (const [a, b] of [[SH - 18.3, SH - 17.62], [SH - 19.04, SH - 18.36]] as const) {
      const m = (a + b) / 2;
      rbox(black, GE - 0.2, GE - 0.17, a, b, 0.92, 1.32, 0.008); box(desktop, GE - 0.201, GE - 0.2, a + 0.012, b - 0.012, y2 + 0.935, y2 + 1.31);
      rbox(metal, GE - 0.16, GE - 0.12, m - 0.03, m + 0.03, 0.77, 1.05, 0.01); rbox(metal, GE - 0.28, GE - 0.06, m - 0.12, m + 0.12, 0.765, 0.775, 0.005);
    }
    // keyboard, mouse
    rbox(black, GE - 0.62, GE - 0.47, SH - 18.7, SH - 17.95, 0.765, 0.785, 0.008); box(keys, GE - 0.61, GE - 0.48, SH - 18.69, SH - 17.96, y2 + 0.785, y2 + 0.787);
    box(rgb2, GE - 0.625, GE - 0.465, SH - 18.705, SH - 17.945, y2 + 0.766, y2 + 0.768);
    cb.geo(black, new THREE.SphereGeometry(0.03, 16, 10), Fi, GE - 0.56, SH - 18.86, y2 + 0.772, 0, 2.0, 0.6, 1.3);
    // PC tower on the floor: black case, glass side, three lit fans
    rbox(black, GE - 0.58, GE - 0.12, GD0 - 0.35, GD0 - 0.1, 0, 0.5, 0.01); cb.solid(Fi, GE - 0.58, GE - 0.12, GD0 - 0.35, GD0 - 0.1, y2, y2 + 0.5);
    box(clear, GE - 0.57, GE - 0.13, GD0 - 0.352, GD0 - 0.357, y2 + 0.03, y2 + 0.47);
    for (const h of [0.12, 0.25, 0.38]) cb.geo(rgb, new THREE.TorusGeometry(0.05, 0.008, 6, 20), Fi, GE - 0.55, GD0 - 0.22, y2 + h, 0, 1, 1, 1);
    // headset on its stand, speakers
    rbox(metal, GE - 0.36, GE - 0.29, GD1 + 0.15, GD1 + 0.23, 0.765, 1.05, 0.01);
    cb.geo(black, new THREE.TorusGeometry(0.09, 0.012, 8, 20, Math.PI), Fi, GE - 0.325, GD1 + 0.19, y2 + 0.98, Math.PI / 2, 1, 1, 1);
    for (const o of [SH - 17.4, SH - 19.3]) rbox(black, GE - 0.2, GE - 0.08, o - 0.05, o + 0.05, 0.765, 0.95, 0.01);
    // the racing chair facing the desk, a design of our own in the style of the one in the video: five-star base on
    // twin-wheel casters, gas lift, bucket seat with raised side bolsters, a tall reclined back with shoulder wings and
    // the two harness slots, dark grey pads, head and lumbar cushions, adjustable armrests
    const cs = GE - 1.05, co = SH - 18.28, back = cs - 0.27;
    {
      const plastic = paintMat('#141416', 0.45, 0.1), chrome = paintMat('#c9ccd0', 0.22, 0.95), stitch = paintMat('#7c7f86', 0.8, 0);
      const ch = new THREE.Group();
      const add = (m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0) => {
        const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, 0); me.castShadow = me.receiveShadow = true; ch.add(me); return me;
      };
      const rb = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
      // base and lift
      for (let k = 0; k < 5; k++) {
        const an = (k / 5) * Math.PI * 2 + 0.31, cx = Math.sin(an), cz = Math.cos(an);
        add(plastic, new THREE.BoxGeometry(0.05, 0.035, 0.33).translate(0, 0, 0.165), 0, 0.09, 0, 0, an);
        add(plastic, new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), cx * 0.33, 0.065, cz * 0.33);
        for (const sd of [-1, 1]) add(plastic, new THREE.CylinderGeometry(0.03, 0.03, 0.022, 14).rotateZ(Math.PI / 2), cx * 0.33 + Math.cos(an) * sd * 0.014, 0.03, cz * 0.33 - Math.sin(an) * sd * 0.014, 0, an);
      }
      add(plastic, new THREE.CylinderGeometry(0.05, 0.06, 0.06, 16), 0, 0.09, 0);
      add(plastic, new THREE.CylinderGeometry(0.035, 0.045, 0.16, 16), 0, 0.2, 0);
      add(chrome, new THREE.CylinderGeometry(0.024, 0.024, 0.12, 16), 0, 0.33, 0);
      add(plastic, new THREE.BoxGeometry(0.28, 0.04, 0.3), 0, 0.4, 0);
      add(plastic, new THREE.BoxGeometry(0.12, 0.012, 0.025), 0.2, 0.4, 0.05);   // recline lever
      // seat: centre cushion, two bolsters, piping
      add(redL, rb(0.36, 0.08, 0.5, 0.035), 0, 0.46, 0.02);
      for (const sd of [-1, 1]) {
        add(blkL, rb(0.1, 0.13, 0.52, 0.045), sd * 0.225, 0.48, 0.02, 0, 0).rotation.z = sd * -0.12;
        add(stitch, new THREE.BoxGeometry(0.006, 0.006, 0.48), sd * 0.178, 0.503, 0.02);
      }
      add(blkL, rb(0.56, 0.05, 0.08, 0.02), 0, 0.44, 0.26);   // front lip
      // back: racing silhouette with shoulder wings and harness slots, extruded with a soft bevel
      const S = new THREE.Shape();
      S.moveTo(-0.27, 0); S.lineTo(0.27, 0);
      S.bezierCurveTo(0.27, 0.15, 0.24, 0.28, 0.25, 0.4); S.bezierCurveTo(0.3, 0.5, 0.3, 0.58, 0.27, 0.64);
      S.bezierCurveTo(0.22, 0.68, 0.17, 0.7, 0.17, 0.76); S.bezierCurveTo(0.17, 0.86, 0.12, 0.9, 0, 0.9);
      S.bezierCurveTo(-0.12, 0.9, -0.17, 0.86, -0.17, 0.76); S.bezierCurveTo(-0.17, 0.7, -0.22, 0.68, -0.27, 0.64);
      S.bezierCurveTo(-0.3, 0.58, -0.3, 0.5, -0.25, 0.4); S.bezierCurveTo(-0.24, 0.28, -0.27, 0.15, -0.27, 0);
      for (const sd of [-1, 1]) { const h = new THREE.Path(); h.absellipse(sd * 0.1, 0.71, 0.028, 0.045, 0, Math.PI * 2, false, 0); S.holes.push(h); }
      const bg = new THREE.Group(); bg.position.set(0, 0.47, -0.24); bg.rotation.x = -0.14; ch.add(bg);
      const backGeo = new THREE.ExtrudeGeometry(S, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 16 });
      const bm = new THREE.Mesh(backGeo, blkL); bm.castShadow = bm.receiveShadow = true; bg.add(bm);
      // the dark grey centre pad and the side wings' piping on the front face
      const P = new THREE.Shape(); P.moveTo(-0.15, 0.06); P.lineTo(0.15, 0.06); P.lineTo(0.15, 0.6); P.bezierCurveTo(0.12, 0.64, 0.06, 0.65, 0, 0.65); P.bezierCurveTo(-0.06, 0.65, -0.12, 0.64, -0.15, 0.6); P.lineTo(-0.15, 0.06);
      const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(P, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }), redL); pm.position.z = 0.09; pm.castShadow = true; bg.add(pm);
      for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.58, 0.006), stitch); st.position.set(sd * 0.168, 0.35, 0.12); bg.add(st); }
      // head and lumbar cushions
      const hp = new THREE.Mesh(rb(0.24, 0.12, 0.08, 0.04), blkL); hp.position.set(0, 0.79, 0.13); bg.add(hp);
      const lp = new THREE.Mesh(rb(0.3, 0.16, 0.09, 0.045), blkL); lp.position.set(0, 0.2, 0.15); bg.add(lp);
      // armrests: post on an L bracket from under the seat, padded top
      for (const sd of [-1, 1]) {
        add(plastic, new THREE.BoxGeometry(0.16, 0.025, 0.05), sd * 0.22, 0.4, -0.02);
        add(plastic, rb(0.045, 0.26, 0.07, 0.015), sd * 0.3, 0.52, -0.02);
        add(plastic, rb(0.09, 0.035, 0.26, 0.015), sd * 0.3, 0.665, 0.0);
      }
      const [x0, z0] = Fi.W(cs, co), [x1, z1] = Fi.W(cs + 1, co);
      ch.position.set(x0, y2, z0); ch.rotation.y = Math.atan2(x1 - x0, z1 - z0); extraStatic.push(ch);
    }
    cb.solid(Fi, back - 0.08, cs + 0.3, co - 0.33, co + 0.33, y2, y2 + 1.3);
  }
  fur(paintMat('#4a4f57', 0.95, 0), KQ + 1.2, QQ - 0.55, -14.6, -17.0, 0, 0.01);   // rug
  for (const o of [-15.8, -18.4, -20.8]) lampAt((KQ + QQ) / 2, o);
  // quarto 2 (left, at the end), as he drew it: window on the back wall; bed with its head on the north wall, a
  // bedside table each side, a chest of drawers beside it; wardrobe on the hall wall; on the south wall the chest with
  // the TV and another chest; the door at the south end of the hall wall
  bed(S1, S1 - 2.05, -18.2, -19.8, true, coverLeaf);
  fur(walnut, S1 - 0.48, S1 - 0.02, -14.5, -16.5, 0, 0.85, true); for (const h of [0.3, 0.6]) fur(steel, S1 - 0.49, S1 - 0.48, -15.2, -15.8, h, h + 0.02);
  fur(whiteF, S1 - 1.9, S1 - 0.02, BB_ - 0.08, BB_ - 0.68, 0, 2.2, true); fur(steel, S1 - 0.97, S1 - 0.95, BB_ - 0.69, BB_ - 0.7, 0.9, 1.3);
  fur(walnut, QQ + 0.08, QQ + 0.52, -17.6, -19.9, 0, 0.7, true); fur(screen, QQ + 0.26, QQ + 0.31, -18.1, -19.4, 0.78, 1.5); fur(black, QQ + 0.24, QQ + 0.33, -18.6, -18.9, 0.7, 0.78);
  fur(walnut, QQ + 0.08, QQ + 0.52, -14.3, -15.8, 0, 0.85, true); for (const h of [0.3, 0.6]) fur(steel, QQ + 0.52, QQ + 0.53, -14.8, -15.3, h, h + 0.02);
  lampAt((QQ + S1) / 2, -15.5); lampAt((QQ + S1) / 2, -19.0);

  lampAt(12.5, 0.45); lampAt(17.5, 0.45); lampAt(22.0, 0.45);   // varanda
  lampAt((QQ + BW_) / 2, (HB + BB_) / 2);                         // the hall's end by quarto 2
  // one real light per room. Only three lights exist and they are always in the scene (switching a light on or off
  // by visibility changes the light count and recompiles every material in the town: a freeze). They are the rooms
  // nearest you; a light keeps its room while that room stays among the nearest, and one moving to a new room fades
  // in there, so nothing flickers. Dark (intensity 0) once you leave the flat or by day.
  const ROOMS = ([[18.0, -9.9], [12.3, -4.3], [16.45, -4.7], [13.0, -18.5], [17.75, -18.0], [21.8, -17.3], [21.2, -3.0], [23.0, -10.7], [17.5, 0.45], [23.6, -6.6], [16.6, -12.2]] as [number, number][])
    .map(([s_, o]) => { const [x, z] = Fi.W(s_, o); return new THREE.Vector3(x, c2 - 0.6, z); });
  const slots = [0, 1, 2].map(() => { const pl = new THREE.PointLight(0xffe6c0, 0, 7, 2); pl.castShadow = false; grp.add(pl); return { pl, room: -1, k: 0 }; });
  const camP = new THREE.Vector3();
  const FLATC = (() => { const [x, z] = Fi.W(17, -10); return new THREE.Vector3(x, 0, z); })();
  let inside = false, lastT = -1;
  grp.userData.update = (t: number, cam?: THREE.Camera) => {
    const dt = lastT < 0 ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    const on = THREE.MathUtils.smoothstep(nightUniforms.uNight.value, 0.25, 0.6);
    ceilLamp.emissiveIntensity = on * 2.4;
    if (cam) {
      cam.getWorldPosition(camP);
      { const dd = Math.hypot(camP.x - FLATC.x, camP.z - FLATC.z); inner.visible = dd < 14 || (dd < 35 && camP.y > y2 - 1.5); }   // in or by the flat, or up at its level
      let d = Infinity;
      if (Math.abs(camP.y - y2 - 1.5) < 2.2) for (const l of LAMPS) d = Math.min(d, Math.hypot(l.x - camP.x, l.z - camP.z));
      inside = inside ? d < 6.5 : d < 4.0;
      grp.userData.inside = inside;   // a margin both ways so it does not switch back and forth at the door
    }
    if (inside) {   // by day too, dimmer: the warm light bounced off the floors and white walls in the video
      // the three nearest rooms, the ones already lit counted 2 m nearer (so they do not trade places at a doorway)
      const held = new Set(slots.map((s) => s.room));
      const want = ROOMS.map((r, i) => ({ i, d: Math.hypot(r.x - camP.x, r.z - camP.z) - (held.has(i) ? 2 : 0) })).sort((a, b) => a.d - b.d).slice(0, 3).map((r) => r.i);
      const free = slots.filter((s) => !want.includes(s.room));
      for (const i of want) if (!slots.some((s) => s.room === i)) { const s = free.shift()!; s.room = i; s.k = 0; s.pl.position.copy(ROOMS[i]); }
      for (const s of slots) { s.k = Math.min(1, s.k + dt * 3); s.pl.intensity = Math.max(on * 4.5, 2.2) * s.k; }
    } else for (const s of slots) { s.pl.intensity = 0; s.room = -1; }
  };
  // perf: the house's ~200 batches and the chair's parts merged into a few meshes per tile (mergeStatic; the ceiling
  // discs stay apart, their glow is switched at night); the loaded furniture is only drawn within 35 m of the flat
  const built = cb.build('reinaldo15');
  for (const o of extraStatic) built.add(o);
  built.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === ceilLamp) m.userData.keep = true; });
  // the pieces wholly inside the flat (their material used nowhere else: floors, furniture, tiles) go with the
  // furniture, drawn only near the flat
  const innerStatic = new THREE.Group(), bb = new THREE.Box3();
  built.updateMatrixWorld(true);
  for (const o of [...built.children]) {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.keep) continue;
    bb.setFromObject(m);
    if (bb.min.y >= y2 - 0.08 && bb.max.y <= c2 + 0.08) innerStatic.add(m);
  }
  try { grp.add(mergeStatic(built, { tile: 40 })); } catch (e) { console.error('reinaldo merge failed', e); grp.add(built); }
  try { inner.add(mergeStatic(innerStatic, { tile: 40 })); } catch (e) { console.error('reinaldo inner merge failed', e); inner.add(innerStatic); }
  grp.add(inner);

  // ---------- nº 17 / 17A: low white house to the north ----------
  try { grp.add(buildN17(terrain, phys, G)); } catch (e) { console.error('reinaldo 17 failed', e); }
  return grp;
}

/** nº 17 / 17A: white, grey door and window panels, a breeze-block band, the upper floor set back under awnings. */
function buildN17(terrain: Terrain, phys: Physics, G: number): THREE.Group {
  const cb = new CB(terrain, phys);
  // s from our north corner going north, n out to the street; squeezed along s to the width nº 15 leaves it
  const L = Math.hypot(N17_OSM[0][0] - N17_OSM[1][0], N17_OSM[0][1] - N17_OSM[1][1]);
  const F0 = Fr.on(N17[1], N17[0]), F = new Fr(F0.ox, F0.oz, F0.tx, F0.tz, F0.len(N17[0]) / L, 1);
  const whiteW = plasterMat('#f1f0eb'), greyP = paintMat('#8d9194', 0.7, 0.05), doorG = paintMat('#4f5559', 0.5, 0.2);
  const tile = tileMat('#b46d4e');
  const awning = new THREE.MeshStandardMaterial({ color: '#2f3442', roughness: 0.9, side: THREE.DoubleSide });
  const breeze = new THREE.MeshStandardMaterial({ map: breezeTex(), roughness: 0.85 });
  const glass = glassMat(), base = new THREE.MeshStandardMaterial({ map: marbleTex('#8f9599', '#3e4448', 13), roughness: 0.5 });
  cb.b.setUV(breeze, 0.5); cb.b.setUV(base, 1.6);
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, F, s0, s1, o0, o1, y0, y1);
  const H1 = G + 4.25, H2 = G + 6.8, SET = 1.8;
  cb.mass(whiteW, N17, G - 0.5, H1);
  const up: P[] = [F.W(L, -SET), F.W(0, -SET), ...N17.slice(2)];
  cb.mass(whiteW, up, H1, H2);
  box(whiteW, 0, L, 0, 0.12, H1 - 0.1, H1 + 0.05);                                // ledge
  box(base, 0, L, 0, 0.02, G - 0.1, G + 0.5);
  // ground floor: 17A, cabinets, window, 17 with its tile panel, the shuttered opening at the north end
  const panel = (s0: number, s1: number) => box(greyP, s0, s1, 0, 0.012, G + 0.5, G + 3.25);
  panel(0.2, 1.15); panel(1.7, 2.8); panel(4.25, 5.25); panel(6.7, 7.45);
  box(doorG, 0.3, 1.05, 0.012, 0.03, G, G + 2.25);
  box(glass, 0.42, 0.93, 0.03, 0.035, G + 1.0, G + 2.1);
  box(paintMat('#e4e4de', 0.6, 0.1), 1.25, 1.62, 0, 0.12, G + 0.9, G + 1.6);
  box(paintMat('#e4e4de', 0.6, 0.1), 1.25, 1.62, 0, 0.12, G + 0.2, G + 0.8);
  box(glass, 1.8, 2.7, 0.012, 0.03, G + 1.3, G + 2.3); box(paintMat('#6f7477', 0.6, 0.1), 1.8, 2.7, 0.012, 0.035, G + 2.3, G + 2.55);
  box(doorG, 4.35, 5.15, 0.012, 0.03, G, G + 2.3); box(glass, 4.5, 5.0, 0.03, 0.035, G + 0.6, G + 2.1);
  box(paintMat('#3a3d40', 0.35, 0.1), 5.15, 5.45, 0, 0.03, G, G + 2.4);
  box(paintMat('#e9d9a6', 0.6, 0), 4.6, 4.9, 0.012, 0.02, G + 2.55, G + 3.0);      // the saint's tile
  box(paintMat('#5a5f62', 0.6, 0.1), 6.8, 7.35, 0.012, 0.03, G + 0.6, G + 2.4);
  for (const [a, b] of [[1.6, 2.75], [4.0, 5.2], [6.4, 7.45], [8.6, 9.8]]) box(breeze, a, b, 0, 0.015, G + 3.6, G + 4.0);
  // upper floor behind the awnings
  for (const s of [1.0, 4.2, 7.4]) box(glass, s, s + 1.4, -SET, -SET + 0.03, H1 + 0.6, H1 + 1.9);
  const segs = 3, sl = L / segs;
  for (let i = 0; i < segs; i++) {
    const a = i * sl + 0.1, b = (i + 1) * sl - 0.1, [x0, z0] = F.W((a + b) / 2, -SET / 2 + 0.05);
    const g = new THREE.PlaneGeometry((b - a) * F.ks, Math.hypot(SET, 1.1));
    cb.b.add(awning, g, trs(x0, H2 - 0.75, z0, F.rot, 1, 1, 1, -Math.PI / 2 + Math.atan2(1.1, SET)));
    for (const s of [a + 0.1, b - 0.1]) { const [x, z] = F.W(s, 0.05); cb.b.add(paintMat('#e8e8e4', 0.5, 0.3), beam(new THREE.Vector3(x, H1 + 0.05, z), new THREE.Vector3(x, H2 - 1.25, z), 0.04)); }
  }
  cb.geo(tile, hipRoof(L, 9.5, 1.2, 0.3), F, L / 2, -SET - 4.75, H2);
  return cb.build('reinaldo17');
}

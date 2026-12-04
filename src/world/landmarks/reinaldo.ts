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
//    his sketch and opened up to the whole floor: hall, sala, cozinha, three quartos, escritório, three bathrooms, varanda.
// Local frame F: s along the front from the south corner (0) to the north one (W), o out of the front (o < 0 is
// inside, the back wall at -D), y absolute.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { beam, hipRoof, prism, textures, trs } from './kit';
import { addDoor } from '../doors';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, textTex, tileMat } from './civicKit';

/** OSM ways drawn here instead of by the generic building pass. */
export const REINALDO_BUILDINGS = [377019537, 377019536];

// ---------- the street ----------
// Rua Reinaldo Manuel dos Santos runs straight (OSM centre line 187.5,540.4 -> 238.1,730.7). The long block across
// from nº 15 (OSM 264634672) is drawn with its balconies on the road: its front is set back to leave a pavement,
// so the street is as wide as in the 2026 Street View. White globes on posts line that pavement.
export const REINALDO_STREET = 'Rua Reinaldo Manuel dos Santos';
const SA: P = [187.5, 540.4], SB: P = [238.1, 730.7];
const SL = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), ST: P = [(SB[0] - SA[0]) / SL, (SB[1] - SA[1]) / SL];
const ACROSS = 264634672, ACROSS_FRONT = -5.0;   // that block's front, metres from the centre line (road half-width 3.25)
/** Building footprint hook (data.ts): sets the block across the street back. */
export function reinaldoStreetFront(id: number, p: Float32Array): Float32Array {
  if (id !== ACROSS) return p;
  const nx = -ST[1], nz = ST[0];
  for (let i = 0; i < p.length; i += 2) {
    const o = (p[i] - SA[0]) * nx + (p[i + 1] - SA[1]) * nz;
    if (o > ACROSS_FRONT) { p[i] += (ACROSS_FRONT - o) * nx; p[i + 1] += (ACROSS_FRONT - o) * nz; }
  }
  return p;
}
/** Lamp posts along the pavement across from nº 15: [x, z, toward-road x, z]. */
export function REINALDO_LAMPS(): [number, number, number, number][] {
  const nx = -ST[1], nz = ST[0], out: [number, number, number, number][] = [];
  for (let s = 16; s < SL - 5; s += 22) out.push([SA[0] + ST[0] * s - nx * 3.95, SA[1] + ST[1] * s - nz * 3.95, nx, nz]);
  return out;
}

const A: P = [212.6, 651.4], B: P = [208.8, 636.6];       // front corners (south, north)
const W = Math.hypot(B[0] - A[0], B[1] - A[1]);           // 15.3 m of front
const D = 17.1, WT = 0.25;                                  // depth, outer wall
const N17: P[] = [[206.3, 626.1], [208.8, 636.6], [197.0, 639.6], [195.2, 632.4], [191.6, 633.3], [190.7, 630.2]];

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
  const F = Fr.on(A, B);
  // street level at the front (the door sill); the plinth goes below for the slope
  const G = Math.max(cb.ground(F.W(1, 1.5)), cb.ground(F.W(W / 2, 1.5)), cb.ground(F.W(W - 1, 1.5)));
  const F0 = G + 0.3, FL = [F0, F0 + 3.0, F0 + 5.85, F0 + 8.7], ROOF = F0 + 11.55, EAVE = G + 12.0;

  // ---------- materials ----------
  const yellow = plasterMat('#efc46c'), band = plasterMat('#b7bfb2'), white = plasterMat('#f4f2ec');
  const plinth = std({ map: marbleTex('#a4abaf', '#4c5458', 3), roughness: 0.45 });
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
  const floorWood = std({ color: '#c49a6c', map: textures().deck, roughness: 0.6 });
  const tileW = std({ map: gridTex('#f2f2ef', '#c9c9c4', 6), roughness: 0.3 });
  const tileFloor = std({ map: gridTex('#d9d5cc', '#a8a39a', 3), roughness: 0.4 });
  const flatWall = plasterMat('#f6f4ef'), ceiling = plasterMat('#fbfaf7');
  const steel0 = paintMat('#c3c6c8', 0.3, 0.8);
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff1d0', emissiveIntensity: 2.2 });
  cb.b.setUV(yellow, 2.4); cb.b.setUV(azul, 0.45); cb.b.setUV(marbleL, 1.2); cb.b.setUV(plinth, 1.6);
  cb.b.setUV(floorWood, 2.2); cb.b.setUV(tileW, 0.9); cb.b.setUV(tileFloor, 1.2); cb.b.setUV(skirt, 1.5);

  // ---------- helpers in the frame ----------
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, col = false) => {
    if (Math.abs(s1 - s0) < 1e-3 || Math.abs(o1 - o0) < 1e-3 || y1 - y0 < 1e-3) return;
    cb.box(m, F, s0, s1, o0, o1, y0, y1);
    if (col) cb.solid(F, Math.min(s0, s1), Math.max(s0, s1), Math.min(o0, o1), Math.max(o0, o1), y0, y1);
  };
  // a door leaf the player opens with E: parts are [material, x0, x1, y0, y1, z0, z1] in the hinge's frame (x along s, z along o)
  const door = (hinge: P, y: number, parts: [THREE.Material, number, number, number, number, number, number][], openAngle: number, leafBox: [number, number, number, number, number, number]) => {
    const leaf = new THREE.Group();
    for (const [m, x0, x1, y0, y1, z0, z1] of parts) {
      const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = me.receiveShadow = true; leaf.add(me);
    }
    addDoor(phys, grp, { hinge: new THREE.Vector3(hinge[0], y, hinge[1]), rot: F.rot, leaf, openAngle, leafBox });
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
  const W3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return new THREE.Vector3(x, y, z); };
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
    [6.95, 8.35, g - 0.6, g + 2.6],                      // nº 15
    [9.75, 11.2, g + 1.0, g + 2.25], [13.05, 14.55, g + 1.0, g + 2.25],
    [10.3, 11.3, FL[1] + 0.9, FL[1] + 2.15], [12.9, 14.2, FL[1] + 0.05, FL[1] + 2.15],   // 1st floor, open balcony
    [1.6, 4.0, FL[2] + 0.02, FL[2] + 2.25], [5.0, 7.4, FL[2] + 0.02, FL[2] + 2.25], [10.3, 12.4, FL[2] + 0.02, FL[2] + 2.25],   // the owner's floor: sala and quarto 3 doors to the varanda
  ];
  wallS(yellow, -WT, 0, 0, W, G - 0.5, ROOF - 0.25, frontHoles);
  const backCols: [number, number][] = [[1.0, 2.1], [2.9, 4.0], [4.7, 5.8], [9.5, 10.6], [11.3, 12.5], [13.3, 14.6]];
  const backHoles: Hole[] = [];
  const backCols2: [number, number][] = [[1.2, 2.6], [3.0, 4.4], [7.4, 8.9], [11.3, 12.5], [13.3, 14.6]];   // the owner's floor
  for (let k = 0; k <= 3; k++) for (const [a, b] of (k === 2 ? backCols2 : backCols)) backHoles.push([a, b, FL[k] + 0.95, FL[k] + 2.15]);
  wallS(yellow, -D, -D + WT, 0, W, G - 0.5, ROOF - 0.25, backHoles);
  wallO(yellow, 0, WT, -WT, -D + WT, G - 0.5, ROOF - 0.25);
  wallO(yellow, W - WT, W, -WT, -D + WT, G - 0.5, ROOF - 0.25);
  // back windows: dark, the 2º Esq.'s clear
  for (let k = 0; k <= 3; k++) for (const [a, b] of (k === 2 ? backCols2 : backCols)) {
    const mine = k === 2;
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
  // nº 15: marble surround, champagne frame, frosted transom; the leaf stands open against the corridor wall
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
    door(F.W(8.30, -0.06), y0, [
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
    const parts: [number, number, THREE.Material][] = k === 2 ? [[0, W, clear]] : [[0, glazedTo, dark]];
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
    sideAt(0.06, k === 2 ? clear : dark);
    if (k === 1) sideAt(glazedTo, dark); else sideAt(W - 0.06, k === 2 ? clear : dark);
    // partition between the two flats' balconies
    if (k !== 2) box(yellow, 9.0, 9.1, -0.02, oAt(9.05) - 0.12, top, yTop, true);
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
    wallO(yellow, s0, s1, -WT, LOB0, FL[1] - 0.22, FL[2] - 0.22); wallO(yellow, s0, s1, -WT, LOB0, FL[3] - 0.22, ROOF - 0.25);   // the 2nd floor is all one flat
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
    const len = Math.abs(run) - Math.abs(r), slope = (y1 - y0 - h) / len, pitch = Math.atan(slope) * dir * -1;
    const cl = Math.hypot(len, y1 - y0 - h);
    const oc = oA + (run - r) / 2, yc = y0 + h + (y1 - y0 - h) / 2;
    pitched(null, (fs[0] + fs[1]) / 2, oc, yc - 0.05, fs[1] - fs[0], 0.1, cl + Math.abs(r), pitch, true);
    pitched(white, (fs[0] + fs[1]) / 2, oc, yc - 0.34, fs[1] - fs[0], 0.12, cl + Math.abs(r), pitch);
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

  // ---------- the owner's flat: the whole 2nd floor around the stair (his sketch, opened up to the full floor) ----------
  // front: sala (south) | quarto 3 with its bathroom (north); a passage in front of the stair; middle: cozinha (south),
  // the hall from the white door (north of the stair) and the big bathroom; back: quarto 1 with its bathroom,
  // the escritório behind the stair, quarto 2.
  const y2 = FL[2], c2 = FL[3] - 0.22, S0 = WT, S1 = W - WT, O0 = -WT, O1 = -D + WT;
  const PW = 0.1, DH = y2 + 2.05;
  const CS0 = C0 - CW, CS1 = C1 + CW, CO0 = LOB0, CO1 = HL1 - CW;      // the stair block (not the flat)
  const flatRects: [number, number, number, number][] = [[S0, CS0, O0, O1], [CS1, S1, O0, O1], [CS0, CS1, O0, CO0], [CS0, CS1, CO1, O1]];
  for (const [a, b, p, q] of flatRects) { box(floorWood, a, b, p, q, y2, y2 + 0.015); box(ceiling, a, b, p, q, c2 - 0.01, c2); }
  // white lining on the outer walls and the stair block's faces
  const frontIn: Hole[] = [[1.6, 4.0, y2, y2 + 2.25], [5.0, 7.4, y2, y2 + 2.25], [10.3, 12.4, y2, y2 + 2.25]];
  wallS(flatWall, O0 - 0.012, O0, S0, S1, y2, c2, frontIn, false);
  wallS(flatWall, O1, O1 + 0.012, S0, S1, y2, c2, backCols2.map(([a, b]) => [a, b, y2 + 0.95, y2 + 2.15] as Hole), false);
  wallO(flatWall, S1 - 0.012, S1, O0, O1, y2, c2, [], false);
  wallO(flatWall, S0, S0 + 0.012, O0, O1, y2, c2, [], false);
  wallO(flatWall, CS0 - 0.012, CS0, CO0, CO1, y2, c2, [[doorO[0], doorO[1], y2, y2 + 2.05]], false);
  wallO(flatWall, CS1, CS1 + 0.012, CO0, CO1, y2, c2, [[doorO[0], doorO[1], y2, y2 + 2.05]], false);
  wallS(flatWall, CO0 + CW + 0.012, CO0 + CW, CS0, CS1, y2, c2, [], false);
  wallS(flatWall, CO1, CO1 - 0.012, CS0, CS1, y2, c2, [], false);
  const pwS = (o: number, s0: number, s1: number, holes: Hole[] = []) => wallS(flatWall, o - PW / 2, o + PW / 2, s0, s1, y2, c2, holes);
  const pwO = (s: number, o0: number, o1: number, holes: Hole[] = []) => wallO(flatWall, s - PW / 2, s + PW / 2, o0, o1, y2, c2, holes);
  const FB_ = -5.25, MB = -12.4, HE = 10.5;   // front rooms' back wall, back rooms' front wall, the hall's east wall
  pwS(FB_, S0, S1, [[6.2, 8.8, y2, y2 + 2.3], [10.0, 10.8, y2, DH]]);        // sala opening, quarto 3 door
  pwO(9.05, O0, FB_ + PW / 2);                                                  // sala | quarto 3
  pwO(13.3, -3.4, FB_ + PW / 2, [[-4.0, -4.75, y2, DH]]); pwS(-3.4, 13.3, S1); // quarto 3's bathroom
  pwS(-6.55, S0, CS0, [[4.4, 5.3, y2, DH]]);                                    // cozinha's door from the passage
  pwS(-6.55, HE, S1);                                                           // big bathroom's front
  pwO(HE, -6.5, O1, [[-7.9, -8.7, y2, DH], [-10.6, -11.4, y2, DH]]);           // hall | bathroom, quarto 2
  pwS(-9.05, HE, S1);                                                           // bathroom | quarto 2
  pwS(MB, S0, CS0);                                                             // cozinha | quarto 1
  pwO(6.25, MB, O1, [[-12.8, -13.6, y2, DH]]);                                  // quarto 1 | escritório
  pwO(4.7, MB, -14.4, [[-13.0, -13.7, y2, DH]]); pwS(-14.4, 4.7, 6.2);        // quarto 1's bathroom
  // tiled floors and wall tiles in the kitchen and bathrooms
  const tileF = (a: number, b: number, p: number, q: number) => box(tileFloor, a, b, p, q, y2 + 0.015, y2 + 0.02);
  tileF(S0, CS0, -6.6, MB + 0.05); tileF(HE + 0.05, S1, -6.6, -9.0); tileF(13.35, S1, -3.45, FB_ - 0.05); tileF(4.75, 6.2, MB - 0.05, -14.35);
  box(tileW, S0 + 0.012, S0 + 0.02, -6.7, MB, y2, y2 + 1.5); box(tileW, S1 - 0.02, S1 - 0.012, -6.6, -9.0, y2, y2 + 1.5);
  // glass doors to the varanda (clear, seen from the street too); the varanda's floor along the whole front
  for (const [a, b] of [[1.6, 4.0], [5.0, 7.4], [10.3, 12.4]]) cb.win(F, (a + b) / 2, y2 + 0.02, b - a, 2.23, { frame: alu, glass: clear, cols: 2, ft: 0.06 });
  box(tileFloor, 0.12, W - 0.12, 0, 0.9, y2 + 0.02, y2 + 0.03);
  // the white door: hinge on the front jamb, swings into the hall (E opens / shuts it)
  door(F.W(CS1, doorO[0]), y2 + 0.005, [
    [doorWhite, -0.05, 0, 0, 2.04, -0.9, 0],
    [steel0, -0.09, -0.05, 0.98, 1.02, -0.84, -0.76], [steel0, 0, 0.04, 0.98, 1.02, -0.84, -0.76],
  ], -0.94 * Math.PI, [-0.05, 0, 0, 2.04, -0.9, 0]);

  // furniture (boxes; colliders on the big pieces)
  const fur = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, h0: number, h1: number, col = false) => box(m, s0, s1, o0, o1, y2 + h0, y2 + h1, col);
  const sofa = paintMat('#6b7076', 0.9, 0), cushion = paintMat('#c9b99a', 0.9, 0), oak = paintMat('#a9865e', 0.6, 0), whiteF = paintMat('#f1f0ec', 0.4, 0.05);
  const steel = paintMat('#c3c6c8', 0.3, 0.8), linen = paintMat('#e9e4da', 0.9, 0), blanket = paintMat('#5f7d8e', 0.9, 0), blanket2 = paintMat('#b2694f', 0.9, 0);
  const plant = (s: number, o: number, r = 0.2) => {
    cb.cyl(terracotta, F, s, o, r * 0.8, r, y2, y2 + r * 2, 12);
    cb.b.add(leaf, new THREE.IcosahedronGeometry(r * 2, 1), trs(...(W3(s, o, y2 + r * 4.5).toArray() as [number, number, number]), 0, 1, 1.4, 1));
  };
  // sala: sofa against the south wall facing a TV unit, rug, coffee table; dining table by the glass doors
  fur(sofa, S0 + 0.02, S0 + 0.95, -1.4, -4.4, 0, 0.42, true); fur(sofa, S0 + 0.02, S0 + 0.27, -1.4, -4.4, 0.42, 0.85);
  fur(sofa, S0 + 0.27, S0 + 0.95, -1.4, -1.6, 0.42, 0.62); fur(sofa, S0 + 0.27, S0 + 0.95, -4.2, -4.4, 0.42, 0.62);
  for (const o of [-2.0, -2.7, -3.4]) fur(cushion, S0 + 0.27, S0 + 0.4, o, o - 0.55, 0.45, 0.8);
  fur(paintMat('#8c7b68', 0.95, 0), 1.4, 3.3, -1.6, -4.2, 0, 0.01);
  fur(oak, 1.8, 2.6, -2.4, -3.3, 0, 0.4, true);
  fur(whiteF, 3.5, 3.9, -1.8, -4.0, 0, 0.5, true); fur(black, 3.45, 3.5, -2.0, -3.8, 0.75, 1.45);
  fur(oak, 5.3, 6.9, -2.1, -3.3, 0.72, 0.76, true); fur(oak, 5.35, 6.85, -2.15, -3.25, 0, 0.72);
  for (const s_ of [5.7, 6.5]) for (const [o, back] of [[-1.75, -1.55], [-3.65, -3.85]] as const) { fur(oak, s_ - 0.2, s_ + 0.2, o - 0.2, o + 0.2, 0.43, 0.47); fur(oak, s_ - 0.2, s_ + 0.2, back - 0.02, back + 0.02, 0.47, 0.9); fur(black, s_ - 0.02, s_ + 0.02, o - 0.02, o + 0.02, 0, 0.43); }
  plant(8.5, -0.7, 0.2); plant(0.6, -4.8, 0.16);
  // quarto 3: bed against the passage wall, wardrobe, desk by the glass door
  const bed = (s0: number, s1: number, o0: number, o1: number, headAtO0: boolean, cover: THREE.Material) => {
    fur(oak, s0, s1, o0, o1, 0.1, 0.3, true); fur(linen, s0 + 0.03, s1 - 0.03, o0, o1, 0.3, 0.5);
    fur(cover, s0 + 0.02, s1 - 0.02, headAtO0 ? o0 + 0.6 : o0, headAtO0 ? o1 : o1 - 0.6, 0.48, 0.55);
    const hb = headAtO0 ? [o0, o0 + 0.06] : [o1 - 0.06, o1];
    fur(oak, s0, s1, hb[0], hb[1], 0.1, 1.05);
    const pil = headAtO0 ? [o0 + 0.08, o0 + 0.45] : [o1 - 0.45, o1 - 0.08];
    fur(whiteF, s0 + 0.1, s1 - 0.1, pil[0], pil[1], 0.5, 0.62);
    for (const ns of [s0 - 0.5, s1 + 0.05]) fur(oak, ns, ns + 0.45, hb[0], headAtO0 ? hb[0] + 0.4 : hb[1] - 0.4, 0, 0.5);
  };
  bed(11.2, 12.8, FB_ - 0.05, FB_ - 2.05, true, blanket);
  fur(oak, 9.1, 9.7, -0.6, -2.8, 0, 2.1, true);
  fur(whiteF, 13.4, 14.8, -0.5, -1.1, 0.72, 0.76, true); fur(black, 13.9, 14.3, -0.75, -0.8, 0.76, 1.1);
  // cozinha: counter along the south wall, hob, sink, fridge, upper cupboards; a table in the middle
  fur(whiteF, S0, S0 + 0.62, -7.6, MB + 0.05, 0, 0.88, true); fur(paintMat('#3b3d40', 0.3, 0.1), S0, S0 + 0.64, -7.6, MB + 0.05, 0.88, 0.92);
  fur(steel, S0 + 0.1, S0 + 0.5, -9.0, -9.6, 0.92, 0.93); fur(black, S0 + 0.08, S0 + 0.52, -10.6, -11.2, 0.92, 0.93);
  fur(steel, S0, S0 + 0.68, -6.65, -7.55, 0, 1.85, true); fur(whiteF, S0, S0 + 0.35, -7.6, MB + 0.05, 1.5, 2.2);
  fur(whiteF, 2.6, 4.0, -8.8, -10.2, 0.72, 0.76, true); fur(black, 3.25, 3.35, -9.45, -9.55, 0, 0.72);
  for (const [s_, o] of [[2.35, -9.5], [4.25, -9.5]] as const) { fur(oak, s_ - 0.2, s_ + 0.2, o - 0.2, o + 0.2, 0.43, 0.47); fur(black, s_ - 0.02, s_ + 0.02, o - 0.02, o + 0.02, 0, 0.43); }
  // quarto 1 (+ bathroom), escritório, quarto 2
  bed(1.6, 3.2, O1 + 0.02, O1 + 2.05, true, blanket2);
  fur(oak, S0, S0 + 0.6, -12.6, -14.6, 0, 2.1, true);
  fur(oak, 7.2, 9.2, O1, O1 + 0.65, 0.72, 0.76, true); fur(oak, 7.25, 7.3, O1, O1 + 0.6, 0, 0.72); fur(oak, 9.1, 9.15, O1, O1 + 0.6, 0, 0.72);
  fur(black, 7.9, 8.5, O1 + 0.1, O1 + 0.13, 0.76, 1.15); fur(sofa, 7.95, 8.45, O1 + 0.85, O1 + 1.3, 0, 0.48);
  fur(oak, HE - 0.45 - PW / 2, HE - PW / 2, -13.0, -15.6, 0, 2.0, true);
  bed(11.9, 13.5, O1 + 0.02, O1 + 2.05, true, blanket);
  fur(oak, 14.45, S1, -9.5, -11.5, 0, 2.1, true);
  fur(whiteF, HE + 0.05, HE + 0.65, -13.4, -14.8, 0.72, 0.76, true);
  // bathrooms
  const wc = (s_: number, o: number) => { fur(whiteF, s_ - 0.18, s_ + 0.18, o - 0.25, o + 0.25, 0, 0.42); fur(whiteF, s_ - 0.18, s_ + 0.18, o - 0.25, o - 0.1, 0.42, 0.8); };
  const basin = (a: number, b: number, p: number, q: number) => { fur(whiteF, a, b, p, q, 0.6, 0.85); fur(steel, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, p, q, 0.85, 0.95); };
  fur(whiteF, S1 - 0.72, S1, -6.7, -8.4, 0, 0.55, true); fur(paintMat('#cfe2e6', 0.1, 0.1), S1 - 0.66, S1 - 0.06, -6.8, -8.3, 0.5, 0.52);
  wc(12.4, -8.65); basin(13.0, 13.7, -8.5, -8.95);
  wc(14.6, -4.85 + 0.25); basin(13.4, 13.9, -3.5, -3.95);
  wc(5.6, -14.0); basin(5.4, 6.1, -12.5, -12.9);
  // hall: shoe cabinet and mirror; ceiling lights in every room
  box(whiteF, CS1 + 0.012, CS1 + 0.36, -9.0, -10.0, y2, y2 + 0.9, true);
  box(paintMat('#cfd8db', 0.05, 0.6), CS1 + 0.012, CS1 + 0.02, -9.1, -9.9, y2 + 1.2, y2 + 1.9);
  for (const [s_, o] of [[2.6, -2.8], [6.1, -2.7], [12.0, -2.6], [14.2, -4.3], [7.6, -5.9], [3.2, -9.4], [9.8, -9.5], [12.8, -7.8], [2.4, -14.6], [5.4, -13.4], [8.3, -14.6], [12.8, -13.0]] as const)
    cb.cyl(lamp, F, s_, o, 0.15, 0.15, c2 - 0.04, c2 - 0.01, 16);

  grp.add(cb.build('reinaldo15'));

  // ---------- nº 17 / 17A: low white house to the north ----------
  try { grp.add(buildN17(terrain, phys, G)); } catch (e) { console.error('reinaldo 17 failed', e); }
  return grp;
}

/** nº 17 / 17A: white, grey door and window panels, a breeze-block band, the upper floor set back under awnings. */
function buildN17(terrain: Terrain, phys: Physics, G: number): THREE.Group {
  const cb = new CB(terrain, phys);
  const F = Fr.on(N17[1], N17[0]);            // s from our north corner going north, n out to the street
  const L = F.len(N17[0]);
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
    const g = new THREE.PlaneGeometry(b - a, Math.hypot(SET, 1.1));
    cb.b.add(awning, g, trs(x0, H2 - 0.75, z0, F.rot, 1, 1, 1, -Math.PI / 2 + Math.atan2(1.1, SET)));
    for (const s of [a + 0.1, b - 0.1]) { const [x, z] = F.W(s, 0.05); cb.b.add(paintMat('#e8e8e4', 0.5, 0.3), beam(new THREE.Vector3(x, H1 + 0.05, z), new THREE.Vector3(x, H2 - 1.25, z), 0.04)); }
  }
  cb.geo(tile, hipRoof(L, 9.5, 1.2, 0.3), F, L / 2, -SET - 4.75, H2);
  return cb.build('reinaldo17');
}

// Buildings rebuilt from the photos Diogo sends (one block of code each, on the real OSM footprint and LiDAR height).
// They are 'shell' buildings (data.ts): buildings.ts keeps their roof (aerial-photo kind and colour, LiDAR ridge) and
// this module draws and collides the walls: the street front as in the photo, the other open walls plainly.
//
//  - Rua Dr. Teófilo Braga 104-113 (Street View May 2026 sent by Diogo, Mapillary 2022):
//    * Crédito Agrícola (OSM 376967481, eave 11.7 m = 4 storeys): tall glazed ground floor between grey stone
//      pilasters, the long dark-green fascia (CA logo, "Crédito Agrícola", "Sotavento Algarvio"); three floors of
//      deep white full-width balconies with thin dark railings, terracotta planter boxes hung outside, brown
//      roller-shutter boxes over the openings.
//    * Livraria Lusíadas block (376967482, 14.3 m = 5 storeys): the same balcony bands, wrapping round the corner
//      into the side street; stone-clad glazed ground floor under a navy fascia.
//    * the east neighbour (376967480, 9 m = 3 storeys): blue-and-white checked tiles at the base, a dark wooden door
//      under a grille, two balconies with cobalt-blue slab edges and white railings, a blue band at the top.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, stoneMat, textTex } from './civicKit';

export const PHOTO_FRONT_BUILDINGS = new Set([376967481, 376967482, 376967480]);
const PARAPET = 0.6;   // buildings.ts PARAPET

const inPoly = ([x, y]: P, poly: P[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

interface Ctx { cb: CB; world: World; others: P[][] }
interface Bld { pts: P[]; g: number; h: number; edge: (i: number) => { F: Fr; L: number; shared: boolean } }

function bld(c: Ctx, id: number, h: number): Bld | null {
  const b = c.world.buildings.find((x) => x.id === id); if (!b) return null;
  const n = b.pts.length / 2, pts: P[] = [];
  for (let i = 0; i < n; i++) pts.push([b.pts[i * 2], b.pts[i * 2 + 1]]);
  let g = Infinity; for (const q of pts) g = Math.min(g, c.cb.terrain.heightAt(q[0], q[1]));
  if (g < -0.5) g = Math.max(g, -0.5);
  const edge = (i: number) => {
    const a = pts[i], d = pts[(i + 1) % n], L = Math.hypot(d[0] - a[0], d[1] - a[1]);
    let F = Fr.on(a, d); if (inPoly(F.W(L / 2, 0.3), pts)) F = Fr.on(d, a);
    const m = F.W(L / 2, 0.8), shared = c.others.some((o) => o !== pts && inPoly(m, o));
    return { F, L, shared };
  };
  return { pts, g, h, edge };
}

/** The volume, a parapet with its coping, a flat roof; the open walls that aren't the photographed front get plain
 *  windows per floor (party walls stay bare). */
function shell(c: Ctx, B: Bld, fronts: number[], floorH: number[], flat: boolean) {
  const { cb } = c, wall = plasterMat('#f3f2ee'), coping = plasterMat('#e8e6e0');
  const top = B.g + B.h + (flat ? PARAPET : 0);   // flat roofs: buildings.ts lays the roof at the eave, the parapet is ours
  cb.mass(wall, B.pts, B.g - 0.6, top);
  const glass = glassMat(), frame = paintMat('#d9dbdc', 0.4, 0.3), shutter = paintMat('#6a4a35', 0.7, 0.05);
  for (let i = 0; i < B.pts.length; i++) {
    const { F, L, shared } = B.edge(i);
    if (L < 0.8) continue;
    if (flat) cb.box(coping, F, -0.02, L + 0.02, -0.02, 0.06, top - 0.08, top + 0.05);
    else cb.box(coping, F, -0.02, L + 0.02, 0, 0.1, top - 0.3, top - 0.05);   // the eave band under the tiles
    if (shared || fronts.includes(i) || L < 2.6) continue;
    const bays = Math.max(1, Math.floor((L - 0.8) / 3));
    for (const y0 of floorH) for (let k = 0; k < bays; k++) {
      const s = (L * (k + 0.5)) / bays;
      cb.win(F, s, B.g + y0 + 0.9, 1.1, 1.25, { frame, glass, cols: 2, rows: 1, sill: coping });
      cb.box(shutter, F, s - 0.6, s + 0.6, 0, 0.08, B.g + y0 + 2.18, B.g + y0 + 2.38);
    }
  }
}

/** Deep balcony bands (the Teófilo Braga block): slab, thin dark railing, planter boxes hung outside, and the
 *  openings behind with their roller-shutter boxes. `y`: slab tops above the ground. */
function balconies(cb: CB, F: Fr, L: number, g: number, ys: number[], seed: number, depth = 1.25) {
  const slab = plasterMat('#f4f4f1'), rail = paintMat('#2a2d30', 0.45, 0.6), pot = paintMat('#9a4e2e', 0.85, 0);
  const glass = glassMat('#24303a'), frame = paintMat('#c9ccce', 0.35, 0.5), shutter = paintMat('#6a4a35', 0.7, 0.05);
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (const y of ys) {
    const Y = g + y;
    cb.box(slab, F, -0.05, L + 0.05, 0, depth, Y - 0.2, Y);
    cb.solid(F, 0, L, 0, depth, Y - 0.2, Y);
    // railing: posts, top rail and two thin bars along the front, returns at the ends
    for (let s = 0.05; s <= L; s += Math.max(1, L / Math.round(L / 1.3))) cb.box(rail, F, s - 0.025, s + 0.025, depth - 0.07, depth - 0.02, Y, Y + 1.05);
    for (const [y0, y1] of [[1.0, 1.06], [0.62, 0.65], [0.32, 0.35]]) cb.box(rail, F, 0, L, depth - 0.07, depth - 0.02, Y + y0, Y + y1);
    for (const s of [0.03, L - 0.03]) { cb.box(rail, F, s - 0.025, s + 0.025, 0, depth, Y + 1.0, Y + 1.06); cb.box(rail, F, s - 0.02, s + 0.02, 0, depth, Y + 0.62, Y + 0.65); }
    // planter boxes on the outside of the rail
    const n = Math.max(2, Math.round(L / 2.6));
    for (let k = 0; k < n; k++) {
      if (rnd() < 0.2) continue;
      const s = (L * (k + 0.5)) / n + (rnd() - 0.5) * 0.4;
      cb.box(pot, F, s - 0.42, s + 0.42, depth - 0.02, depth + 0.26, Y + 0.72, Y + 1.0);
    }
    // behind: a sliding door and a window per ~4 m, shutter box over each
    const bays = Math.max(1, Math.round(L / 4));
    for (let k = 0; k < bays; k++) {
      const s = (L * (k + 0.5)) / bays, dw = Math.min(2.2, L / bays - 1.2);
      cb.win(F, s - 0.55, Y + 0.02, dw, 2.15, { frame, glass, cols: 2, rows: 1, ft: 0.06 });
      cb.box(shutter, F, s - 0.55 - dw / 2 - 0.05, s - 0.55 + dw / 2 + 0.05, 0, 0.12, Y + 2.2, Y + 2.42);
      if (L / bays > 3.2) { cb.win(F, s + dw / 2 + 0.3, Y + 0.9, 0.8, 1.25, { frame, glass, cols: 1, rows: 1, ft: 0.05 }); cb.box(shutter, F, s + dw / 2 - 0.15, s + dw / 2 + 0.75, 0, 0.1, Y + 2.2, Y + 2.38); }
    }
  }
}

/** A lettered fascia board (texture drawn here), its face on the street. */
function fascia(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, bg: string, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  cb.box(paintMat(bg, 0.55, 0.05), F, s0, s1, 0, 0.18, y0, y1);
  const W = 2048, H = Math.round((W * (y1 - y0)) / (s1 - s0));
  const tex = textTex(W, Math.max(64, H), (x) => { x.fillStyle = bg; x.fillRect(0, 0, W, Math.max(64, H)); draw(x, W, Math.max(64, H)); });
  cb.plane(tex, F, (s0 + s1) / 2, 0.185, (y0 + y1) / 2, s1 - s0, y1 - y0);
}

/** Glazed ground floor between grey stone pilasters (the bank and the bookshop). */
function stoneFront(cb: CB, F: Fr, L: number, g: number, top: number, piers: number[], door: number) {
  const stone = stoneMat('#b3afa6', true), frame = paintMat('#2b2f33', 0.4, 0.5), glass = glassMat('#1c262d');
  cb.box(paintMat('#3a3d40', 0.6, 0.1), F, 0, L, -0.02, 0.01, g, g + top);   // dark interior behind the glass
  const edges = [0, ...piers, L];
  for (const p of piers) cb.box(stone, F, p - 0.22, p + 0.22, 0, 0.12, g - 0.2, g + top);
  cb.box(stone, F, -0.05, 0.4, 0, 0.12, g - 0.2, g + top); cb.box(stone, F, L - 0.4, L + 0.05, 0, 0.12, g - 0.2, g + top);
  for (let i = 0; i + 1 < edges.length; i++) {
    const a = Math.max(edges[i] + (i ? 0.22 : 0.4), 0), b = edges[i + 1] - (i + 1 < edges.length - 1 ? 0.22 : 0.4), w = b - a;
    if (w < 0.6) continue;
    const isDoor = i === door;
    cb.box(stone, F, a, b, 0, 0.1, g - 0.2, g + (isDoor ? 0.02 : 0.35));
    cb.win(F, (a + b) / 2, g + (isDoor ? 0.03 : 0.35), w, top - (isDoor ? 0.13 : 0.45), { frame, glass, cols: isDoor ? 2 : Math.max(1, Math.round(w / 1.6)), rows: 1, ft: 0.07 });
    if (isDoor) cb.box(paintMat('#c9ced2', 0.3, 0.9), F, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, 0.07, 0.1, g + 0.95, g + 1.4);
  }
}

export function buildPhotoFronts(world: World, terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'photo-fronts';
  const cb = new CB(terrain, phys);
  const others = world.buildings.map((b) => { const p: P[] = []; for (let i = 0; i < b.pts.length; i += 2) p.push([b.pts[i], b.pts[i + 1]]); return p; });
  const c: Ctx = { cb, world, others };
  for (const [name, f] of [['credito-agricola', creditoAgricola], ['livraria-lusiadas', livraria], ['teofilo-113', teofilo113]] as [string, (c: Ctx) => void][]) {
    try { f(c); } catch (e) { console.error(`photo front ${name} failed`, e); }
  }
  g.add(cb.build('photo-fronts'));
  return g;
}

// ================================================================ Crédito Agrícola (Rua Dr. Teófilo Braga)
function creditoAgricola(c: Ctx) {
  const B = bld(c, 376967481, 11.7); if (!B) return;
  const FRONT = 7;   // the wall on Rua Dr. Teófilo Braga (faces south)
  shell(c, B, [FRONT], [3.6, 6.3, 9.0], false);
  const { F, L } = B.edge(FRONT), cb = c.cb, g = B.g;
  stoneFront(cb, F, L, g, 3.0, [L * 0.56], 1);
  fascia(cb, F, -0.05, L + 0.05, g + 3.0, g + 3.62, '#1e5b3b', (x, W, H) => {
    // the CA mark: two leaves over "CA", then the name, "Sotavento Algarvio" small at the right end
    x.fillStyle = '#ffffff'; x.save(); x.translate(H * 0.55, H * 0.5);
    x.rotate(-0.6); x.beginPath(); x.ellipse(-H * 0.12, -H * 0.16, H * 0.1, H * 0.2, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#9fd36a'; x.beginPath(); x.ellipse(H * 0.08, -H * 0.2, H * 0.08, H * 0.17, 0.5, 0, Math.PI * 2); x.fill(); x.restore();
    x.fillStyle = '#ffffff'; x.textBaseline = 'middle';
    x.font = `italic bold ${Math.round(H * 0.62)}px Georgia, "Times New Roman", serif`; x.fillText('CA', H * 0.62, H * 0.54);
    x.font = `italic ${Math.round(H * 0.46)}px Georgia, "Times New Roman", serif`; x.fillText('Crédito Agrícola', H * 1.75, H * 0.56);
    x.font = `${Math.round(H * 0.26)}px Arial, sans-serif`; x.textAlign = 'right'; x.fillText('Sotavento Algarvio', W - H * 1.4, H * 0.56);
  });
  // the little blade sign by the door (ATM / bank symbol)
  const Fb = F.sub(L - 0.25, 0.35, 1);
  cb.box(paintMat('#1e5b3b', 0.5, 0.1), Fb, -0.25, 0.25, -0.04, 0.04, g + 3.0, g + 3.55);
  balconies(cb, F, L, g, [3.6, 6.3, 9.0], 481);
}

// ================================================================ Livraria Lusíadas block (corner)
function livraria(c: Ctx) {
  const B = bld(c, 376967482, 14.3); if (!B) return;
  const FRONT = 0, SIDE = 1;   // Teófilo Braga (south), the side street (west)
  const ys = [3.6, 6.3, 9.0, 11.7];
  shell(c, B, [FRONT, SIDE], ys, false);
  const cb = c.cb, g = B.g;
  {
    const { F, L } = B.edge(FRONT);
    stoneFront(cb, F, L, g, 3.0, [L * 0.34, L * 0.68], 2);
    fascia(cb, F, -0.05, L + 0.05, g + 3.0, g + 3.62, '#1d3a78', (x, W, H) => {
      x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.textAlign = 'center';
      x.font = `bold ${Math.round(H * 0.5)}px Georgia, "Times New Roman", serif`; x.fillText('LIVRARIA LUSÍADAS', W / 2, H * 0.55);
    });
    balconies(cb, F, L, g, ys, 482);
  }
  {
    const { F, L } = B.edge(SIDE);
    // side street: white wall on a stone base, one shop window near the corner, the balconies wrap round
    const stone = stoneMat('#b3afa6', true);
    cb.box(stone, F, 0, L, 0, 0.08, g - 0.2, g + 0.9);
    cb.win(F, L - 2.2, g + 0.9, 2.6, 2.0, { frame: paintMat('#2b2f33', 0.4, 0.5), glass: glassMat('#1c262d'), cols: 2, rows: 1, ft: 0.07 });
    balconies(cb, F, L, g, ys, 4821, 1.0);
  }
}

// ================================================================ the east neighbour, blue trim (Teófilo Braga 113)
function teofilo113(c: Ctx) {
  const B = bld(c, 376967480, 9.0); if (!B) return;
  const FRONT = 0;
  shell(c, B, [FRONT], [3.2, 6.1], true);
  const { F, L } = B.edge(FRONT), cb = c.cb, g = B.g;
  const blue = paintMat('#1f4ea3', 0.6, 0.05), white = paintMat('#f3f3f0', 0.5, 0.1);
  // blue-and-white checked tiles up to 1.1 m
  const chk = textTex(256, 256, (x) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#f4f4f2' : '#1f3f8f'; x.fillRect(i * 32, j * 32, 32, 32); } });
  chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(Math.round(L / 0.3), 4);
  cb.plane(new THREE.MeshStandardMaterial({ map: chk, roughness: 0.35 }), F, L / 2, 0.02, g + 0.55, L, 1.1);
  // door: dark wood double leaf under a grilled fanlight; the window with its grille
  const wood = paintMat('#4a2f1f', 0.7, 0.05), grille = paintMat('#1c1d1f', 0.5, 0.6);
  const ds = L * 0.32;
  cb.box(paintMat('#e6e3da', 0.6, 0), F, ds - 0.8, ds + 0.8, 0, 0.06, g, g + 2.95);
  cb.box(wood, F, ds - 0.65, ds + 0.65, 0.06, 0.1, g, g + 2.3);
  cb.box(grille, F, ds - 0.65, ds + 0.65, 0.06, 0.09, g + 2.35, g + 2.85);
  for (let k = -2; k <= 2; k++) cb.box(grille, F, ds + k * 0.24 - 0.015, ds + k * 0.24 + 0.015, 0.09, 0.12, g + 2.35, g + 2.85);
  const ws = L * 0.76;
  cb.win(F, ws, g + 1.2, 1.0, 1.4, { frame: white, glass: glassMat(), cols: 2, rows: 1, sill: white });
  for (let k = -2; k <= 2; k++) cb.box(grille, F, ws + k * 0.2 - 0.012, ws + k * 0.2 + 0.012, 0.08, 0.1, g + 1.2, g + 2.6);
  // two balconies: slab with a cobalt-blue edge, white tubular railing, a door and a window behind
  for (const y of [3.2, 6.1]) {
    const Y = g + y;
    cb.box(white, F, 0.1, L - 0.1, 0, 0.9, Y - 0.18, Y);
    cb.box(blue, F, 0.08, L - 0.08, 0.86, 0.94, Y - 0.26, Y);
    cb.solid(F, 0.1, L - 0.1, 0, 0.9, Y - 0.18, Y);
    for (let s = 0.15; s <= L - 0.1; s += (L - 0.3) / Math.round((L - 0.3) / 0.12)) cb.box(white, F, s - 0.012, s + 0.012, 0.82, 0.85, Y, Y + 1.0);
    cb.box(white, F, 0.1, L - 0.1, 0.8, 0.87, Y + 0.97, Y + 1.03);
    cb.win(F, L * 0.35, Y + 0.02, 1.3, 2.15, { frame: white, glass: glassMat(), cols: 2, rows: 1, ft: 0.06 });
    cb.win(F, L * 0.78, Y + 0.9, 0.9, 1.25, { frame: white, glass: glassMat(), cols: 2, rows: 1, ft: 0.05 });
  }
  cb.box(blue, F, -0.03, L + 0.03, 0, 0.1, g + 8.55, g + 8.95);   // the blue band at the top
}

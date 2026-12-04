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
//  - Continente Bom Dia, Av. Ministro Duarte Pacheco (OSM 686624617, eave 8.1 m; Diogo's Street View May 2026 and
//    photos 2018-25): light-grey box; the east front onto the car park: glass shopfront under a deep white canopy on
//    grey columns, a band of horizontal wood slats over it with the red "CONTINENTE" letters and the orange script
//    "bom dia", a red-paved walkway with white bollards; the café at the north end (wood-slat box with the red C,
//    terrace behind grey laser-cut screens and white hedge planters); grey side walls with a dark band and vents;
//    a row of grey fabric shade umbrellas over the car park.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, stoneMat, textTex } from './civicKit';

export const PHOTO_FRONT_BUILDINGS = new Set([376967481, 376967482, 376967480, 686624617]);
/** Machine-detected footprints replaced here: -267 = the flat 'carport' slab over the Continente car park (the real
 *  thing is a row of fabric shade umbrellas, drawn in continente()). -360 = a flat 3-storey block in the courtyard
 *  between the pink block and the car park, ~(-277, 145): not there in real life (Diogo, 4 Dec). */
export const PHOTO_DROPPED_EXTRAS = [-267, -360];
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
function shell(c: Ctx, B: Bld, fronts: number[], floorH: number[], flat: boolean, wallC = '#f3f2ee') {
  const { cb } = c, wall = plasterMat(wallC), coping = plasterMat('#e8e6e0');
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
  for (const [name, f] of [['credito-agricola', creditoAgricola], ['livraria-lusiadas', livraria], ['teofilo-113', teofilo113], ['continente', continente]] as [string, (c: Ctx) => void][]) {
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

// ================================================================ Continente Bom Dia (Av. Ministro Duarte Pacheco)
function continente(c: Ctx) {
  const B = bld(c, 686624617, 8.1); if (!B) return;
  const FRONT = 0;   // the east face onto the car park
  shell(c, B, [FRONT], [], true, '#e4e5e3');
  const cb = c.cb, g = B.g, { F, L } = B.edge(FRONT);
  // which end of the front is north (the café end)
  const north = F.W(0, 0)[1] < F.W(L, 0)[1] ? 0 : 1;
  const sAt = (fromNorth: number) => (north === 0 ? fromNorth : L - fromNorth);
  const span = (n0: number, n1: number): [number, number] => { const a = sAt(n0), b = sAt(n1); return [Math.min(a, b), Math.max(a, b)]; };
  const white = paintMat('#f4f4f2', 0.6, 0.02), grey = paintMat('#8e9294', 0.6, 0.1), dark = paintMat('#4a4e52', 0.6, 0.1);
  const slat = paintMat('#a9784c', 0.7, 0), slatDark = paintMat('#6f4a2c', 0.8, 0);
  const red = paintMat('#b8372f', 0.85, 0), bollard = paintMat('#f2f2f0', 0.5, 0.05);
  // the shopfront panes: glass printed with a bright store inside (shelves, lights), black frames
  const inside = textTex(1024, 256, (x) => {
    x.fillStyle = '#e9ebea'; x.fillRect(0, 0, 1024, 256);
    x.fillStyle = '#fbfbf6'; for (let i = 0; i < 8; i++) x.fillRect(i * 128 + 20, 22, 90, 8);
    const cols = ['#d84a3a', '#f2b632', '#3f8e4d', '#3a6fb0', '#e9e4d6', '#c0392b', '#8a5a3c'];
    for (let i = 0; i < 9; i++) {
      const X = i * 116 + 10; x.fillStyle = '#c9ccce'; x.fillRect(X, 70, 96, 150);
      for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) { x.fillStyle = cols[(i * 3 + r * 5 + k) % cols.length]; x.fillRect(X + 4 + k * 11.5, 76 + r * 29, 9, 22); }
    }
    x.fillStyle = '#b8bcbd'; x.fillRect(0, 222, 1024, 34);
    x.fillStyle = 'rgba(30,45,55,0.28)'; x.fillRect(0, 0, 1024, 256);
  });
  inside.wrapS = THREE.RepeatWrapping;
  const glassIn = new THREE.MeshStandardMaterial({ map: inside, roughness: 0.12, metalness: 0.25, emissive: '#ffffff', emissiveMap: inside, emissiveIntensity: 0.12 });
  const frame = paintMat('#2d3033', 0.4, 0.5);
  const [c0, c1] = span(10, L - 0.6);           // main shopfront (south of the café)
  { const m = cb.plane(glassIn, F, (c0 + c1) / 2, 0.03, g + 1.75, c1 - c0, 3.5); (m.material as THREE.MeshStandardMaterial).map!.repeat.set((c1 - c0) / 9, 1); }
  for (let s = c0; s <= c1 + 0.01; s += (c1 - c0) / Math.round((c1 - c0) / 2.2)) cb.box(frame, F, s - 0.04, s + 0.04, 0, 0.08, g, g + 3.5);
  cb.box(frame, F, c0, c1, 0, 0.08, g + 2.55, g + 2.63);
  // canopy on grey columns, its white fascia and grey underside; the slatted band over it with the letters
  cb.box(white, F, -0.3, L + 0.3, 0, 2.7, g + 3.75, g + 4.1);
  cb.box(grey, F, -0.3, L + 0.3, 0.02, 2.68, g + 3.72, g + 3.75);
  for (let s = 3.2; s < L - 1; s += 6.4) { cb.box(grey, F, s - 0.22, s + 0.22, 2.2, 2.64, g, g + 3.72); cb.solid(F, s - 0.22, s + 0.22, 2.2, 2.64, g, g + 3.72); }
  cb.box(dark, F, -0.05, L + 0.05, 0, 0.12, g + 3.6, g + 4.2);
  for (let y = 4.25; y < 7.45; y += 0.2) cb.box(slat, F, -0.1, L + 0.1, 0.12, 0.3, g + y, g + y + 0.13);
  cb.box(slatDark, F, -0.1, L + 0.1, 0.0, 0.12, g + 4.2, g + 7.5);
  cb.box(white, F, -0.15, L + 0.15, 0, 0.34, g + 7.5, g + 7.7);
  for (const s of [-0.15, L + 0.05]) cb.box(slat, F, s, s + 0.1, 0, 0.3, g + 4.2, g + 7.5);   // the band's end returns
  // the letters: stacked cut-outs standing off the slats
  const word = (text: string, font: string, colour: string, w: number, h: number, s: number, y: number) => {
    const tex = textTex(2048, 256, (x) => { x.clearRect(0, 0, 2048, 256); x.fillStyle = colour; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 1024, 134); });
    const face = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, emissive: colour, emissiveMap: tex, emissiveIntensity: 0.25, roughness: 0.4 });
    const side = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, color: '#7a1f2a', roughness: 0.5 });
    for (let k = 0; k < 6; k++) cb.plane(k === 0 ? face : side, F, s, 0.42 - k * 0.018, y, w, h);
  };
  const sc = sAt(L * 0.47);
  word('CONTINENTE', '900 200px "Arial Black", Arial, sans-serif', '#d9304a', 13, 1.6, sc, g + 6.55);
  word('bom dia', 'italic 700 190px "Segoe Script", "Brush Script MT", Georgia, serif', '#ee8a3a', 8, 1.0, sc + (north === 0 ? 2.6 : -2.6), g + 5.0);
  // red walkway along the front, white bollards at its kerb
  cb.box(red, F, -1, L + 1, 0, 4.6, g - 0.3, g + 0.04);
  for (let s = 0.6; s < L; s += 2.1) cb.cyl(bollard, F, s, 4.35, 0.09, 0.09, g, g + 0.85, 10);

  // ---- the café at the north end: wood-slat box with the red C, glass, its terrace behind screens and hedges ----
  {
    const [k0, k1] = span(0.2, 9.5);
    const cafeH = 6.4, dep = 3.2;
    cb.box(white, F, k0, k1, 0, dep, g + 3.6, g + 4.15);
    for (let y = 4.25; y < cafeH - 0.1; y += 0.2) cb.box(slat, F, k0 - 0.05, k1 + 0.05, dep - 0.2, dep, g + y, g + y + 0.13);
    cb.box(slatDark, F, k0, k1, 0, dep - 0.2, g + 4.15, g + cafeH);
    cb.box(white, F, k0 - 0.1, k1 + 0.1, 0, dep + 0.1, g + cafeH, g + cafeH + 0.18);
    // its side to the north street: slats too
    const nEnd = north === 0 ? k0 : k1, side = north === 0 ? -1 : 1;
    for (let y = 4.25; y < cafeH - 0.1; y += 0.2) cb.box(slat, F, nEnd + side * 0.02 - 0.05, nEnd + side * 0.02 + 0.05, 0, dep, g + y, g + y + 0.13);
    const logo = textTex(256, 256, (x) => {
      x.clearRect(0, 0, 256, 256); x.strokeStyle = '#d32b32'; x.lineWidth = 16; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke();
      x.lineWidth = 30; x.beginPath(); x.arc(128, 128, 62, 0.75, Math.PI * 2 - 0.75); x.stroke();
      x.fillStyle = '#d32b32'; x.beginPath(); x.arc(128, 128, 20, 0, 7); x.fill();
    });
    const lm = new THREE.MeshStandardMaterial({ map: logo, transparent: true, alphaTest: 0.4, roughness: 0.5 });
    cb.plane(lm, F, (k0 + k1) / 2, dep + 0.02, g + 5.3, 1.7, 1.7);
    cb.plane(lm, F.sub(nEnd + side * 0.1, dep / 2, side > 0 ? 3 : 1), 0, 0, g + 5.3, 1.7, 1.7);
    // glass under it, the terrace in front: grey laser-cut screens and white planters with clipped hedges
    cb.plane(glassIn, F, (k0 + k1) / 2, 0.03, g + 1.75, k1 - k0, 3.5);
    const screen = textTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = '#7d8286'; x.lineWidth = 7; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 12, 0, 7); x.stroke(); } x.strokeRect(2, 2, 124, 124); });
    screen.wrapS = THREE.RepeatWrapping;
    const pot = paintMat('#f3f3f1', 0.5, 0.05), hedge = new THREE.MeshStandardMaterial({ color: '#3f6a2c', roughness: 1 });
    for (let s = k0 + 0.6; s < k1 - 0.5; s += 1.6) {
      cb.box(pot, F, s - 0.45, s + 0.45, 3.4, 3.9, g, g + 0.7); cb.box(hedge, F, s - 0.42, s + 0.42, 3.42, 3.88, g + 0.7, g + 1.45);
      cb.solid(F, s - 0.45, s + 0.45, 3.4, 3.9, g, g + 1.45);
      const sm = new THREE.MeshStandardMaterial({ map: screen.clone(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      sm.map!.repeat.set(1, 1); sm.map!.needsUpdate = true;
      if (s + 1.2 < k1) cb.plane(sm, F, s + 0.8, 3.65, g + 0.6, 0.7, 1.2);
    }
    // two terrace tables
    for (const s of [k0 + 2.6, k0 + 6.2]) { cb.cyl(dark, F, s, 1.8, 0.03, 0.03, g, g + 0.74, 8); cb.box(paintMat('#e8e6e0', 0.4, 0.05), F, s - 0.4, s + 0.4, 1.4, 2.2, g + 0.74, g + 0.78); }
  }

  // ---- the side and back walls: a dark band at the canopy line, louvred vents, a service door ----
  for (let i = 0; i < B.pts.length; i++) {
    if (i === FRONT) continue;
    const e = B.edge(i); if (e.L < 3) continue;
    cb.box(dark, e.F, -0.05, e.L + 0.05, 0, 0.06, g + 3.6, g + 4.2);
    for (let s = 6; s < e.L - 4; s += 9) { cb.box(grey, e.F, s - 0.9, s + 0.9, 0, 0.05, g + 2.2, g + 2.7); for (let y = 2.25; y < 2.7; y += 0.1) cb.box(dark, e.F, s - 0.85, s + 0.85, 0.05, 0.07, g + y, g + y + 0.03); }
  }

  // ---- the car park: a row of grey fabric shade umbrellas on steel posts, on the ML footprint -267's strip ----
  {
    const fabric = new THREE.MeshStandardMaterial({ color: '#cfcfca', roughness: 0.9, side: THREE.DoubleSide });
    const post = paintMat('#9ea3a6', 0.4, 0.6);
    const strip: P[] = [[-155.7, 554.5], [-143.6, 606.3], [-152.9, 608.4], [-164.9, 556.6]];
    const fo = (p: P) => { const dx = p[0] - F.ox, dz = p[1] - F.oz; return [dx * F.tx + dz * F.tz, dx * F.nx + dz * F.nz]; };
    const q = strip.map(fo), s0 = Math.min(...q.map((v) => v[0])), s1 = Math.max(...q.map((v) => v[0]));
    const o = q.reduce((t, v) => t + v[1], 0) / 4, dep = 9.4;
    const n = Math.round((s1 - s0) / 7.4), w = (s1 - s0) / n;
    const cone = new THREE.ConeGeometry(1, 1.1, 4, 1, true).rotateY(Math.PI / 4);
    for (let k = 0; k < n; k++) {
      const s = s0 + w * (k + 0.5), [x, z] = F.W(s, o), gy = cb.terrain.heightAt(x, z);
      cb.cyl(post, F, s, o, 0.11, 0.11, gy, gy + 4.45, 10);
      cb.solid(F, s - 0.11, s + 0.11, o - 0.11, o + 0.11, gy, gy + 4.45);
      cb.geo(fabric, cone, F, s, o, gy + 3.85, 0, (w / 2 - 0.15) / 0.7071, 1, (dep / 2) / 0.7071);
      for (const so of [-1, 1]) cb.box(post, F, s - 0.05, s + 0.05, o + so * 2.2 - 0.05, o + so * 2.2 + 0.05, gy + 3.9, gy + 4.0);
    }
  }
}

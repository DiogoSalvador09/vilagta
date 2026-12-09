// Rua Almirante Cândido dos Reis 131 / 156, Rua Dr. José Guimarães 15 / 20 and Rua da Princesa 17 / 22 / 113, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Cândido 131 (OSM 281331111), east front (s from the south): white under a tiled roof with two dormers, grey plinth:
//    the brown door in a grey frame, the window with its roller shutter.
//  - Cândido 156 (281794259), west front (s from the north): white over a slate plinth under a scalloped eave: a window,
//    the wooden glazed door "156" in a wide grey frame.
//  - José Guimarães 20 (281331094), west front: the green door over a grey plinth, a stone cornice.
//  - José Guimarães 15 (281278060), sand-coloured render over a grey plinth: two windows with roller shutters in grey
//    frames on the south front; the grille double door "21" and a roller window on the east front (seen from Nº 17).
//  - Princesa 17 (285240710), east front (s from the south): pale blue under a white balustrade, a blue-grey plinth: a
//    window with its roller shutter, the grille door, a window with its roller shutter.
//  - Princesa 22 (285240716), west front (s from the north): white over a slate plinth: the aluminium glass double door
//    in a grey frame, the brown door in a stone frame.
//  - Princesa 113 (287033941), east front (s from the south): white under a scalloped tiled eave, ochre corners and an
//    ochre base: the brown door "113" under an azulejo of a saint, the window between brown louvred shutters.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const tiles = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  const dormer = (F: Fr, g: number, s: number, y: number) => {
    cb.box(mats.plaster('#f2f1ec'), F, s - 0.6, s + 0.6, -1.5, -0.5, g + y, g + y + 1.3);
    cb.box(paintMat('#6a3a22', 0.6, 0), F, s - 0.3, s + 0.3, -0.52, -0.48, g + y + 0.25, g + y + 1.05);
    const sh = new THREE.Shape([new THREE.Vector2(-0.75, 0), new THREE.Vector2(0.75, 0), new THREE.Vector2(0, 0.55)]);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b8664a', roughness: 0.85, side: THREE.DoubleSide }), new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), F, s, -1.65, g + y + 1.3);
  };
  // ---- Cândido 131 (east front, s from the south) ----
  const h131 = house(cb, {
    a: [-137.8, -150.6], b: [-139.7, -157.2], ring: [[-137.8, -150.6], [-139.7, -157.2], [-142.4, -156.4], [-140.6, -149.9], [-139.6, -150.2]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: gr }, roof: false,
    openings: [
      { kind: 'door', s: 1.8, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'bars', frame: grey },
      { kind: 'win', s: 4.0, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  rangeRoof(cb, h131.F, h131.L, 4.2, h131.g + 3.3, 1.5, 0.3, '#b8664a');
  dormer(h131.F, h131.g, 2.0, 3.4); dormer(h131.F, h131.g, 4.6, 3.4);
  // ---- Cândido 156 (west front, s from the north) ----
  const h156 = house(cb, {
    a: [-134.2, -164.8], b: [-132.8, -159.4], ring: [[-134.2, -164.8], [-132.8, -159.4], [-125.5, -161.4], [-127.0, -166.7]],
    eave: 3.3, wall: W, plinth: { y: 0.8, c: '#3f4448' }, roof: false,
    openings: [
      { kind: 'win', s: 0.8, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 2.8, w: 0.85, y0: 0.05, h: 2.35, col: '#8a5a2a', fill: 'glass', cols: 1, rows: 1, frame: { c: gr, w: 0.3 } },
    ],
  });
  tiles(h156.F, h156.g, h156.L, 3.3);
  // ---- José Guimarães 20 (west front, s from the north) ----
  house(cb, {
    a: [-157.6, -138.6], b: [-156.9, -135.9], ring: [[-157.6, -138.6], [-156.9, -135.9], [-148.2, -138.1], [-148.9, -141.0], [-151.3, -140.3]],
    eave: 4.0, wall: W, plinth: { y: 0.6, c: gr }, cornice: '#d8d6cf',
    openings: [{ kind: 'door', s: 1.6, w: 0.75, y0: 0.05, h: 2.35, col: '#1f5a3e', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } }],
  });
  // ---- José Guimarães 15 (south front, s from the west; east front, s from the south) ----
  const ring15: [number, number][] = [[-175.0, -112.6], [-161.2, -116.5], [-163.5, -125.1], [-170.8, -123.2], [-177.3, -121.4], [-177.3, -121.2]];
  const sand = mats.plaster('#e8cfa0');
  const s15 = house(cb, {
    a: ring15[0], b: ring15[1], ring: ring15, mass: false, roof: false,
    eave: 3.6, parapet: 4.2, wall: sand, plinth: { y: 0.6, c: '#b9b2a2' }, cornice: '#efe2c4',
    openings: [9.6, 12.2].map((s) => ({ kind: 'win' as const, s, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', frame: grey, shutter: 0.95 })),
  });
  house(cb, {
    a: [-161.2, -116.5], b: [-163.5, -125.1], ring: ring15, mass: false, roof: false,
    eave: 3.6, parapet: 4.2, wall: sand, plinth: { y: 0.6, c: '#b9b2a2' }, cornice: '#efe2c4',
    openings: [
      { kind: 'door2', s: 5.2, w: 1.1, y0: 0.05, h: 2.4, col: '#d9dcda', fill: 'bars', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 7.4, w: 0.85, y0: 1.0, h: 1.15, col: '#efefea', frame: grey, shutter: 0.95 },
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring15, 0.3), s15.g - 0.5, s15.g + 3.6);
  // ---- Princesa 17 (east front, s from the south) ----
  const h17 = house(cb, {
    a: [115.7, 179.1], b: [113.5, 170.7], ring: [[115.7, 179.1], [113.5, 170.7], [105.2, 172.9], [105.7, 172.7], [106.4, 175.3], [106.7, 175.2], [108.3, 181.1], [109.4, 180.8]],
    eave: 3.4, parapet: 3.9, wall: mats.plaster('#a9c4e0'), plinth: { y: 0.5, c: '#7d8fa3' },
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 4.3, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'bars', frame: wf },
      { kind: 'win', s: 7.4, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  for (let s = 0.3; s < h17.L - 0.2; s += 0.3) cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.45, 8), h17.F, s, 0.0, h17.g + 3.65);
  // ---- Princesa 22 (west front, s from the north) ----
  house(cb, {
    a: [120.5, 164.0], b: [122.1, 170.0], ring: [[120.5, 164.0], [122.1, 170.0], [130.7, 167.9], [129.5, 163.2], [125.1, 164.4], [124.8, 162.9]],
    eave: 4.0, wall: W, plinth: { y: 0.6, c: '#5c6670' },
    openings: [
      { kind: 'door2', s: 2.0, w: 1.6, y0: 0.05, h: 2.6, col: '#d9dcda', fill: 'glass', cols: 2, rows: 2, frame: { c: gr, w: 0.26 } },
      { kind: 'door', s: 5.2, w: 0.7, y0: 0.05, h: 2.3, col: '#7a3a22', fill: 'panels', frame: stone },
    ],
  });
  // ---- Princesa 113 (east front, s from the south) ----
  const ochre = '#e8c96a';
  const h113 = house(cb, {
    a: [11.5, -206.7], b: [10.6, -210.1], ring: [[11.5, -206.7], [10.6, -210.1], [9.3, -209.8], [9.0, -211.0], [10.3, -211.3], [10.2, -211.7], [6.1, -210.6], [6.4, -209.1], [0.8, -207.6], [1.6, -204.2], [2.9, -204.6]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: ochre }, roof: false,
    bands: [{ y0: 0, y1: 3.3, c: ochre, s0: 0, s1: 0.25 }, { y0: 0, y1: 3.3, c: ochre, s0: 3.27, s1: 3.52 }, { y0: 3.05, y1: 3.3, c: ochre, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'bars', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 2.7, w: 0.7, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
    ],
  });
  tiles(h113.F, h113.g, h113.L, 3.3);
  cb.plane(textTex(48, 64, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 48, 64); x.fillStyle = '#2f5a9a'; x.lineWidth = 3; x.strokeStyle = '#2f5a9a'; x.strokeRect(4, 4, 40, 56); x.fillStyle = '#9a6a3a'; x.beginPath(); x.ellipse(24, 28, 10, 16, 0, 0, 7); x.fill(); x.fillStyle = '#e8c96a'; x.beginPath(); x.arc(24, 14, 6, 0, 7); x.fill(); }), h113.F, 1.2, 0.02, h113.g + 2.75, 0.32, 0.42);
}

const mod: RefModule = { name: 'candido-131-princesa-17-22', ids: [281331111, 281794259, 281331094, 281278060, 285240710, 285240716, 287033941], build };
export default mod;

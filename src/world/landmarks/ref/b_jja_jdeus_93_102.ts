// South of the Junta de Freguesia: Rua Jacinto José de Andrade's west side nº 99 down to the Combatentes corner, and
// Rua João de Deus's east side nº 102 down to nº 96, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them.
//  - Jacinto 99 (OSM 377478580): green with white bands (base, lintel line, top), a white louvred window, the white
//    grille door at its north end.
//  - Jacinto 97 (377478581): weathered white, yellow surrounds; the louvred window, the white grille door; the ornate
//    parapet with two diamond-lattice panels over a moulded cornice.
//  - Jacinto 95 (377478583): cream rectangular tiles over a dark grey stone plinth; the window with its roller shutter,
//    the brown door with its ornate glazed grille.
//  - Jacinto 93 (377478585, the Combatentes corner, as of 2026; the 2019 shopfront is gone): yellow to 2.4 m, white above;
//    at the north end the recessed white door, the orange tile pier with its roundel, a yellow balcony box above.
//  - João de Deus 102 (377478572): cream, three storeys; the beige sectional garage door in a white frame; brown
//    shuttered windows upstairs.
//  - João de Deus 100 (377478573): white single storey; the window with its roller shutter, a small barred window.
//  - João de Deus 98 (377478574): pale green single storey; the white-framed window, the brown grille door "108".
//  - João de Deus 96 (377478575): white single storey under a tiled roof; a white casement window, the red door.
import * as THREE from 'three';
import { type P, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

// Jacinto (fronts east, s from the south end north) and João de Deus (fronts west, s from the north end south)
const J99: [P, P] = [[-147.7, 183.4], [-149.1, 178.3]];
const J97: [P, P] = [[-147.7, 188.7], [-149.1, 183.8]];
const J95: [P, P] = [[-145.9, 193.9], [-147.2, 188.5]];
const J93: [P, P] = [[-142.3, 204.0], [-145.0, 193.7]];
const D102: [P, P] = [[-176.4, 179.1], [-174.6, 185.6]];
const D100: [P, P] = [[-174.6, 185.6], [-173.4, 190.0]];
const D98: [P, P] = [[-173.4, 190.0], [-172.0, 195.0]];
const D96: [P, P] = [[-172.0, 195.0], [-170.6, 200.7]];

function build(cb: CB) {
  const white = mats.plaster('#f6f5f1'), yel = '#e5c264';
  // ---- Jacinto 99 ----
  const h99 = house(cb, {
    a: J99[0], b: J99[1], ring: [J99[0], J99[1], [-156.2, 180.2], [-159.7, 181.1], [-158.4, 186.2], [-157.5, 186.0]],
    eave: 3.5, parapet: 4.1, wall: mats.plaster('#58ad6c'), plinth: { y: 0.55, c: '#f1f0ea' },
    bands: [{ y0: 0.95, y1: 1.06, c: '#f1f0ea' }, { y0: 2.32, y1: 2.45, c: '#f1f0ea' }, { y0: 3.3, y1: 3.5, c: '#f1f0ea' }],
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 1.06, h: 1.24, col: '#f2f1ec', fill: 'louvres', frame: { c: '#f1f0ea', w: 0.1 } },
      { kind: 'door', s: 3.75, w: 1.0, y0: 0.05, h: 2.3, col: '#e7e7e3', fill: 'glass', cols: 3, rows: 5, frame: { c: '#f1f0ea', w: 0.1 } },
    ],
  });
  // the two little black wall lights over the window and the door, the meter boxes between them
  for (const s0 of [0.9, 3.6]) cb.box(paintMat('#26272a', 0.5, 0.3), h99.F, s0 - 0.1, s0 + 0.1, -0.01, 0.07, h99.g + 2.62, h99.g + 2.74);
  cb.box(paintMat('#f2f1ec', 0.6, 0), h99.F, 2.5, 2.85, -0.01, 0.08, h99.g + 2.55, h99.g + 2.95);
  cb.box(paintMat('#f2f1ec', 0.6, 0), h99.F, 2.65, 2.95, -0.01, 0.06, h99.g + 1.45, h99.g + 1.8);
  // ---- Jacinto 97 ----
  const h97 = house(cb, {
    a: J97[0], b: J97[1], ring: [J97[0], J97[1], [-157.5, 186.0], [-156.2, 191.0], [-153.7, 190.3]],
    eave: 3.7, parapet: 4.6, wall: mats.weathered('#f3f1ea'), wallUV: 2.5, plinth: { y: 0.5, c: '#dad6cc' },
    bands: [{ y0: 3.55, y1: 3.75, c: '#ecebe4', p: 0.08 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 0.95, h: 1.3, col: '#f2f1ec', fill: 'louvres', frame: { c: yel, w: 0.12, sill: true } },
      { kind: 'door', s: 4.45, w: 0.85, y0: 0.05, h: 2.2, col: '#ecebe6', fill: 'glass', cols: 3, rows: 5, frame: { c: yel, w: 0.12 } },
    ],
  });
  // the blanked-up opening between them, still in its yellow surround
  for (const [s0, s1, y0, y1] of [[2.3, 2.42, 0.95, 2.25], [3.28, 3.4, 0.95, 2.25], [2.3, 3.4, 2.13, 2.25], [2.3, 3.4, 0.95, 1.07]]) cb.box(paintMat(yel, 0.7, 0), h97.F, s0, s1, -0.01, 0.03, h97.g + y0, h97.g + y1);
  const lattice = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, map: textTex(128, 64, (x) => {
    x.clearRect(0, 0, 128, 64); x.strokeStyle = '#f2f1eb'; x.lineWidth = 6;
    for (let k = -4; k < 10; k++) { x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16 + 32, 64); x.stroke(); x.beginPath(); x.moveTo(k * 16, 64); x.lineTo(k * 16 + 32, 0); x.stroke(); }
    x.strokeRect(3, 3, 122, 58);
  }) });
  for (const s of [1.5, 3.6]) { cb.box(paintMat('#3c3a36', 0.9, 0), h97.F, s - 0.55, s + 0.55, -0.22, -0.21, h97.g + 3.9, h97.g + 4.4); cb.plane(lattice, h97.F, s, -0.17, h97.g + 4.15, 1.1, 0.5, { transparent: true }); }
  // ---- Jacinto 95 ----
  house(cb, {
    a: J95[0], b: J95[1], ring: [J95[0], J95[1], [-153.7, 190.3], [-153.0, 193.4], [-151.2, 193.0], [-150.7, 195.1]],
    eave: 6.3, wall: white, base: { y: 3.0, m: mats.tiles('#efe2c2', 0.3), uv: 0.3 }, plinth: { y: 0.6, c: '#4e5458', stone: true },
    bands: [{ y0: 3.0, y1: 3.1, c: '#9a6a44' }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.0, y0: 1.0, h: 1.2, col: '#eeeee9', frame: { c: '#e9e4d6', w: 0.08, sill: true }, shutter: 0.85 },
      { kind: 'door2', s: 4.4, w: 1.0, y0: 0.05, h: 2.35, col: '#6a4228', fill: 'iron', frame: { c: '#e9e4d6', w: 0.08 } },
    ],
    cornice: '#f1f0ea',
  });
  // ---- Jacinto 93: the Combatentes corner (2026: yellow to 2.4 m, white above; s from the corner north) ----
  const ring93: P[] = [J93[0], J93[1], [-150.7, 195.1], [-149.9, 198.2], [-152.1, 198.8], [-150.2, 206.2]];
  const Y93 = mats.plaster('#f0bd45'), tileO = mats.tiles('#d98a4a', 0.12);
  const h93 = house(cb, {
    a: J93[0], b: J93[1], ring: ring93, mass: false, eave: 9.1, wall: white, base: { y: 2.4, m: Y93 },
    bands: [{ y0: 8.5, y1: 9.1, c: '#f0bd45' }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 2.5, h: 1.3, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.95 },
      { kind: 'win', s: 6.7, w: 0.55, y0: 1.05, h: 0.9, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.06 }, shutter: 0.6 },
      { kind: 'door', s: 9.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f1f1ed', fill: 'louvres', frame: { c: '#f1f0ea', w: 0.1 } },
      { kind: 'french', s: 9.2, w: 0.9, y0: 3.0, h: 2.1, col: '#eeeee9', frame: 'none', shutter: 0.75 },
      { kind: 'win', s: 1.0, w: 0.9, y0: 6.6, h: 1.3, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.5 },
      { kind: 'win', s: 9.2, w: 1.0, y0: 6.1, h: 1.3, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.8 },
    ],
    balconies: [{ s0: 7.4, s1: 10.6, y: 2.75, d: 0.85, solid: 1.0, front: '#f0bd45', rail: '#2f4f3e' }],
  });
  const g93 = h93.g;
  cb.box(white, h93.F, 6.05, 7.35, -0.01, 0.06, g93 - 0.1, g93 + 2.55);                    // the white panel round the little window
  cb.box(tileO, h93.F, 7.4, 8.5, -0.01, 0.08, g93 - 0.1, g93 + 2.7);                       // the orange tile pier with its roundel
  cb.plane(textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#f7f6f2'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); }), h93.F, 7.95, 0.085, g93 + 1.75, 0.75, 0.75, { transparent: true });
  cb.box(tileO, h93.F, 0.25, 1.75, -0.01, 0.08, g93 + 4.05, g93 + 6.35);                    // orange tiles up the corner
  // its Combatentes face (2026): yellow to 2.4 m, white above, the yellow first-floor box over the pavement
  const c93 = house(cb, {
    a: ring93[5], b: J93[0], ring: ring93, mass: false, roof: false, eave: 9.1, wall: white, base: { y: 2.4, m: Y93 },
    bands: [{ y0: 8.5, y1: 9.1, c: '#f0bd45' }],
    openings: [{ kind: 'win', s: 6.8, w: 1.0, y0: 6.1, h: 1.3, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.6 }],
  });
  cb.box(Y93, c93.F, 0, c93.L - 1.7, 0, 0.75, g93 + 3.6, g93 + 4.7);
  cb.box(white, c93.F, 0, c93.L - 1.7, 0, 0.75, g93 + 3.55, g93 + 3.6);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [h93.F.W(0.3, -0.3), h93.F.W(h93.L, -0.3), ...ring93.slice(2, 5), c93.F.W(0, -0.3)], g93 - 0.5, g93 + 9.1);
  // ---- João de Deus 102 ----
  house(cb, {
    a: D102[0], b: D102[1], ring: [D102[0], D102[1], [-163.9, 182.8], [-162.4, 182.5], [-163.8, 177.8], [-165.3, 178.3], [-165.8, 176.4], [-166.9, 176.7]],
    eave: 9.6, wall: mats.plaster('#f4ecd2'), plinth: { y: 0.35, c: '#e2dccb' }, cornice: '#f1f0ea',
    openings: [
      { kind: 'win', s: 4.45, w: 2.6, y0: 0.05, h: 2.3, col: '#d9cfb4', frame: { c: '#f3f2ee', w: 0.22 }, shutter: 1.0, fill: 'alu', cols: 1, rows: 1 },
      ...[3.3, 6.3].flatMap((fy) => [
        { kind: 'french' as const, s: 1.1, w: 0.95, y0: fy, h: 2.1, col: '#6d4428', fill: 'louvres' as const, frame: 'none' as const },
        { kind: 'french' as const, s: 4.4, w: 1.6, y0: fy, h: 2.1, col: '#6d4428', fill: 'glass' as const, cols: 2, rows: 1, frame: 'none' as const },
      ]),
    ],
    balconies: [3.3, 6.3].map((fy) => ({ s0: 3.3, s1: 5.6, y: fy, d: 0.7, glass: true, edge: '#efeee9' })),
  });
  // ---- João de Deus 100 ----
  house(cb, {
    a: D100[0], b: D100[1], ring: [D100[0], D100[1], [-162.6, 187.4], [-163.9, 182.8]],
    eave: 3.3, parapet: 3.8, wall: white, plinth: { y: 0.35, c: '#e2dfd5' },
    openings: [
      { kind: 'win', s: 2.3, w: 1.0, y0: 1.0, h: 1.2, col: '#eeeee9', frame: { c: '#ecebe5', w: 0.08, sill: true }, shutter: 0.9 },
      { kind: 'win', s: 3.9, w: 0.5, y0: 1.1, h: 0.9, col: '#eeeee9', fill: 'iron', frame: { c: '#ecebe5', w: 0.06 } },
    ],
  });
  // ---- João de Deus 98 ----
  const h98 = house(cb, {
    a: D98[0], b: D98[1], ring: [D98[0], D98[1], [-161.3, 192.3], [-162.6, 187.4]],
    eave: 3.4, parapet: 3.95, wall: mats.plaster('#dfe8bd'), plinth: { y: 0.4, c: '#d9d6cc' },
    openings: [
      { kind: 'win', s: 1.1, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f1ec', w: 0.1, sill: true }, shutter: 0.95 },
      { kind: 'door', s: 3.85, w: 0.95, y0: 0.05, h: 2.3, col: '#6b4b30', fill: 'glass', cols: 3, rows: 6, frame: { c: '#f2f1ec', w: 0.1 } },
    ],
  });
  for (let s0 = 1.0; s0 < 3.4; s0 += 0.24) cb.box(paintMat('#e8ecd2', 0.7, 0), h98.F, s0, s0 + 0.13, -0.01, 0.05, h98.g + 3.55, h98.g + 3.72);
  // ---- João de Deus 96: white under a tiled roof ----
  const h96 = house(cb, {
    a: D96[0], b: D96[1], ring: [D96[0], D96[1], [-159.8, 197.8], [-161.3, 192.3]],
    eave: 3.4, wall: white, plinth: { y: 0.4, c: '#dcd8ce' }, roof: false,
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#f1f0eb', frame: { c: '#e8e4da', w: 0.1, sill: true }, cols: 2, rows: 3 },
      { kind: 'door', s: 4.65, w: 0.75, y0: 0.05, h: 2.15, col: '#b2332a', fill: 'panels', frame: { c: '#e8e4da', w: 0.1 } },
    ],
  });
  rangeRoof(cb, h96.F, h96.L, 10.2, h96.g + 3.4, 1.4, 0.35, '#a8735a');
}

const mod: RefModule = {
  name: 'jja-jdeus-93-102',
  ids: [377478580, 377478581, 377478583, 377478585, 377478572, 377478573, 377478574, 377478575],
  build,
};
export default mod;

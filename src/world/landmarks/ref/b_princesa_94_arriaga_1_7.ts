// The south end of Rua da Princesa and the start of Rua Doutor Manuel d'Arriaga, with José Barão 44, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Manuel d'Arriaga 1 / Princesa 96 (OSM 286066326 with the sliver 287027073), west front on Princesa (s from the
//    north): the old single storey peeling to ochre, stone corner pilasters, a deep moulded frieze under the cornice,
//    two tall chimneys; the brown double door and the brown door under its grilled transom.
//  - Princesa 95 (286401636), east front (s from the south): white under a tiled eave, grey plinth and surrounds: the
//    brown louvred window, the glazed wooden door "95", the wooden casement.
//  - Manuel d'Arriaga 3 (286401635), east front: the big wooden casement in a wide grey frame, a lantern, a small window.
//  - Manuel d'Arriaga 5 (286402185), north front (s from the east): wooden casements in grey frames under a tiled eave.
//  - José Barão 44 (286402184 with the sliver 374252315, Manuel d'Arriaga 7): on Manuel d'Arriaga the wooden door and
//    the casement in grey frames; on José Barão the small window, the glazed door and the wide curtained window.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), grey = { c: '#9a9c94', w: 0.24 }, wood = '#8b5a34', stone = { c: '#d7cfbc', w: 0.16, stone: true };
  const plinth = { y: 0.5, c: '#9a9e9f' };
  // ---- Manuel d'Arriaga 1 / Princesa 96: the old peeling house ----
  const peel = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = '#efece3'; x.fillRect(0, 0, 256, 256); let sd = 23; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) { x.fillStyle = ['rgba(214,170,110,0.2)', 'rgba(190,150,100,0.16)', 'rgba(160,150,135,0.12)'][i % 3]; x.beginPath(); x.ellipse(r() * 256, r() * 256, 3 + r() * 12, 2 + r() * 8, r() * 3, 0, 7); x.fill(); }
  })) });
  cb.b.setUV(peel, 3);
  const h1 = house(cb, {
    a: [33.3, -156.0], b: [35.8, -146.0], ring: [[33.3, -156.0], [35.8, -146.0], [39.6, -147.0], [40.5, -143.7], [36.7, -142.7], [37.1, -141.1], [47.4, -143.7], [43.5, -158.6]],
    eave: 3.6, parapet: 4.2, wall: peel, plinth: { y: 0.4, c: '#cfc3a8' }, cornice: '#e6dccb',
    bands: [{ y0: 0, y1: 4.2, c: '#d7cfbc', s0: 1.4, s1: 1.8 }, { y0: 0, y1: 4.2, c: '#d7cfbc', s0: 9.9, s1: 10.3 }],
    openings: [
      { kind: 'door2', s: 3.3, w: 1.0, y0: 0.05, h: 2.45, col: '#9a5a34', fill: 'panels', frame: stone },
      { kind: 'door', s: 6.2, w: 0.85, y0: 0.05, h: 2.6, col: '#a8603a', fill: 'panels', frame: stone },
    ],
  });
  for (let s = 1.9; s < h1.L - 0.3; s += 0.24) cb.box(paintMat('#e6dccb', 0.8, 0), h1.F, s, s + 0.15, -0.01, 0.07, h1.g + 3.1, h1.g + 3.45);
  cb.box(paintMat('#2f2b28', 0.6, 0.3), h1.F, 5.82, 6.58, -0.2, -0.19, h1.g + 2.35, h1.g + 2.62);
  for (const s of [4.0, 6.8]) { cb.box(mats.stone('#e2d9c6'), h1.F, s - 0.35, s + 0.35, -1.8, -1.1, h1.g + 4.2, h1.g + 5.6); cb.box(mats.stone('#e2d9c6'), h1.F, s - 0.42, s + 0.42, -1.87, -1.03, h1.g + 5.6, h1.g + 5.75); }
  // ---- Princesa 95 (east front, s from the south) ----
  const h95 = house(cb, {
    a: [27.4, -146.3], b: [26.0, -151.7], ring: [[27.4, -146.3], [26.0, -151.7], [20.7, -150.3], [21.4, -147.7], [19.7, -147.3], [18.3, -147.0], [19.0, -144.2], [20.4, -144.6]],
    eave: 3.4, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 0.9, w: 0.7, y0: 1.0, h: 1.2, col: '#5a3826', fill: 'louvres', frame: grey },
      { kind: 'door', s: 2.5, w: 0.8, y0: 0.05, h: 2.35, col: wood, fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 4.4, w: 1.2, y0: 0.95, h: 1.3, col: wood, cols: 2, rows: 1, frame: grey },
    ],
  });
  rangeRoof(cb, h95.F, h95.L, 7.0, h95.g + 3.4, 1.4, 0.35, '#8f5a44');
  // ---- Manuel d'Arriaga 3 (east front, s from the south) ----
  const h3 = house(cb, {
    a: [25.7, -151.7], b: [24.3, -157.1], ring: [[25.7, -151.7], [24.3, -157.1], [19.4, -155.8], [20.7, -150.3]],
    eave: 3.5, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 0.95, h: 1.4, col: wood, cols: 2, rows: 1, frame: { c: '#a9a497', w: 0.3 } },
      { kind: 'win', s: 4.4, w: 0.55, y0: 1.0, h: 1.2, col: wood, cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.38, 0.24), h3.F, 3.3, 0.45, h3.g + 3.0);
  rangeRoof(cb, h3.F, h3.L, 5.2, h3.g + 3.5, 1.4, 0.35, '#8f5a44');
  // ---- Manuel d'Arriaga 5 (north front, s from the east) ----
  const h5 = house(cb, {
    a: [19.4, -155.8], b: [11.4, -153.8], ring: [[19.4, -155.8], [11.4, -153.8], [12.8, -147.9], [17.3, -149.0], [19.1, -149.5], [19.7, -147.3], [21.4, -147.7], [20.7, -150.3]],
    eave: 3.3, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 1.8, w: 0.9, y0: 1.0, h: 1.25, col: wood, cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 3.8, w: 0.8, y0: 0.05, h: 2.3, col: wood, fill: 'panels', frame: grey },
      { kind: 'win', s: 5.8, w: 0.9, y0: 1.0, h: 1.25, col: wood, cols: 2, rows: 2, frame: grey },
    ],
  });
  rangeRoof(cb, h5.F, h5.L, 6.0, h5.g + 3.3, 1.4, 0.35, '#8f5a44');
  // ---- José Barão 44 / Manuel d'Arriaga 7: north front (s from the east), west front (s from the north) ----
  const ring44: [number, number][] = [[11.4, -153.8], [2.9, -151.7], [4.4, -145.8], [12.8, -147.9]];
  const n44 = house(cb, {
    a: ring44[0], b: ring44[1], ring: ring44, mass: false, roof: false, eave: 3.3, wall: W, plinth: { y: 0.5, c: '#a9adae' },
    openings: [
      { kind: 'door', s: 3.6, w: 0.75, y0: 0.05, h: 2.3, col: wood, fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 6.0, w: 1.0, y0: 1.0, h: 1.3, col: wood, cols: 2, rows: 1, frame: grey },
    ],
  });
  const w44 = house(cb, {
    a: ring44[1], b: ring44[2], ring: ring44, mass: false, roof: false, eave: 3.3, wall: W, plinth: { y: 0.5, c: '#a9adae' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.55, y0: 1.0, h: 1.2, col: wood, cols: 1, rows: 2, frame: grey },
      { kind: 'door', s: 2.4, w: 0.8, y0: 0.05, h: 2.35, col: wood, fill: 'glass', cols: 2, rows: 4, frame: grey },
      { kind: 'win', s: 4.6, w: 1.5, y0: 0.9, h: 1.3, col: '#efefea', cols: 1, rows: 1, frame: { c: '#a9a497', w: 0.24 } },
    ],
  });
  cb.plane(paintMat('#f5f3ee', 0.9, 0), w44.F, 4.6, -0.155, w44.g + 1.55, 1.4, 1.2);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [n44.F.W(0, -0.3), n44.F.W(n44.L - 0.3, -0.3), w44.F.W(0.3, -0.3), w44.F.W(w44.L, -0.3), ring44[3]], n44.g - 0.5, n44.g + 3.3);
  rangeRoof(cb, n44.F, n44.L, 6.0, n44.g + 3.3, 1.4, 0.35, '#c06a4a');
  void ({} as Fr);
}

const mod: RefModule = { name: 'princesa-94-arriaga-1-7', ids: [286066326, 287027073, 286401636, 286401635, 286402185, 286402184, 374252315], build };
export default mod;

// Rua Almirante Cândido dos Reis 129 / 152 / 154, Rua Dr. José Guimarães 18, Rua Eça de Queirós 31 and Rua Dr. Sousa
// Martins 131, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show.
//  - Cândido 152 (OSM 281794257), west front (s from the north): white over a navy plinth, navy frames, a scalloped
//    tiled eave: the window with red casements, the red double door "152" with scrolled glazing.
//  - Cândido 154 (281794258): white over a dado of green tiles, a crenellated parapet with green tile panels: a window,
//    the grille door.
//  - Cândido 129 (281331112), east front (s from the south): white, two storeys, grey panels on the parapet, stone
//    frames, a lantern: the white door, two windows, the aluminium door "129"; windows upstairs.
//  - José Guimarães 18 (281331093), west front (s from the north): white over a grey plinth under a scalloped eave: the
//    green-framed window in a stone surround, the white sectional garage door.
//  - Eça de Queirós 31 (278250145), west front (s from the north): white over a beige dado: the window behind a grille;
//    a balcony upstairs with a slate-blue edge and a railing of horizontal bars.
//  - Sousa Martins 131 (281803676), east front (s from the south): pale cream with orange frames and an orange cornice:
//    the window with its roller shutter, the white door.
import * as THREE from 'three';
import { type Fr, paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- Cândido 152 and 154 (west fronts, s from the north) ----
  const navy = '#2d3d6b', nf = { c: navy, w: 0.24 };
  const h152 = house(cb, {
    a: [-131.5, -154.9], b: [-130.2, -150.4], ring: [[-131.5, -154.9], [-130.2, -150.4], [-123.1, -152.3], [-124.3, -156.7]],
    eave: 3.3, wall: W, plinth: { y: 0.9, c: navy }, roof: false,
    openings: [
      { kind: 'win', s: 1.2, w: 0.75, y0: 1.0, h: 1.2, col: '#a8202a', cols: 2, rows: 2, frame: nf },
      { kind: 'door2', s: 3.2, w: 1.0, y0: 0.05, h: 2.4, col: '#a8202a', fill: 'bars', frame: nf },
    ],
  });
  eave(h152.F, h152.g, h152.L, 3.3);
  const gtile = tilesAt('#4f8a5a', 0.15);
  const h154 = house(cb, {
    a: [-131.9, -159.7], b: [-130.6, -155.2], ring: [[-131.9, -159.7], [-130.6, -155.2], [-124.3, -156.7], [-125.5, -161.4]],
    eave: 3.6, parapet: 4.4, wall: W, base: { y: 0.9, m: gtile, uv: 0.15 }, plinth: { y: 0.1, c: '#3a5a42' },
    openings: [
      { kind: 'win', s: 1.2, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 3.6, w: 0.75, y0: 0.05, h: 2.3, col: '#2f5a4a', fill: 'bars', frame: wf },
    ],
  });
  cb.b.setUV(gtile, 0.15);
  for (let s = 0.2; s < h154.L - 0.3; s += 0.9) cb.box(W, h154.F, s, s + 0.45, -0.1, 0.02, h154.g + 4.4, h154.g + 4.75);
  for (const s of [1.0, 3.0]) cb.box(gtile, h154.F, s, s + 0.7, -0.01, 0.02, h154.g + 3.75, h154.g + 4.3);
  // ---- Cândido 129 (east front, s from the south) ----
  const h129 = house(cb, {
    a: [-135.9, -143.8], b: [-137.8, -150.6], ring: [[-135.9, -143.8], [-137.8, -150.6], [-139.6, -150.2], [-138.8, -147.1], [-141.2, -146.5], [-139.6, -140.5], [-139.5, -140.3], [-135.3, -141.5], [-135.5, -142.4], [-137.3, -141.9], [-137.7, -143.4]],
    eave: 7.2, wall: W, plinth: { y: 0.6, c: '#e2ddd0', stone: true },
    openings: [
      { kind: 'door', s: 0.7, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: stone },
      { kind: 'win', s: 2.2, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: stone, shutter: 0.5 },
      { kind: 'win', s: 3.9, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: stone, shutter: 0.5 },
      { kind: 'door', s: 6.0, w: 0.95, y0: 0.05, h: 2.45, col: '#d9dcda', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 2.2, w: 0.9, y0: 4.2, h: 1.2, col: '#efefea', frame: stone, shutter: 0.9 },
      { kind: 'win', s: 3.9, w: 0.9, y0: 4.2, h: 1.2, col: '#efefea', frame: stone, shutter: 0.95 },
    ],
  });
  for (const s0 of [0.4, 2.8]) cb.box(paintMat(gr, 0.7, 0), h129.F, s0, s0 + 0.9, -0.01, 0.02, h129.g + 6.2, h129.g + 6.9);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.38, 0.22), h129.F, 5.1, 0.45, h129.g + 3.1);
  // ---- José Guimarães 18 (west front, s from the north) ----
  const h18 = house(cb, {
    a: [-156.9, -135.9], b: [-154.8, -128.0], ring: [[-156.9, -135.9], [-154.8, -128.0], [-148.0, -129.8], [-148.8, -133.0], [-145.2, -134.0], [-146.4, -138.6], [-148.2, -138.1]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 3.3, w: 0.85, y0: 1.0, h: 1.25, col: '#2f5a42', cols: 2, rows: 1, frame: { c: '#d8d6cf', w: 0.24, stone: true, sill: true } },
      { kind: 'door2', s: 6.6, w: 2.4, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'louvres', frame: { c: '#3a3c3e', w: 0.05 } },
    ],
  });
  eave(h18.F, h18.g, h18.L, 3.3);
  // ---- Eça de Queirós 31 (west front, s from the north) ----
  const h31 = house(cb, {
    a: [-183.1, -101.5], b: [-181.2, -95.0], ring: [[-183.1, -101.5], [-181.2, -95.0], [-168.7, -98.7], [-170.3, -105.0]],
    eave: 6.4, wall: W, base: { y: 1.4, m: mats.plaster('#c9bfa6') }, plinth: { y: 0.1, c: '#b8ad94' },
    openings: [
      { kind: 'win', s: 3.0, w: 1.1, y0: 1.0, h: 1.0, col: '#efefea', fill: 'bars', frame: wf },
      { kind: 'french', s: 3.0, w: 1.4, y0: 3.4, h: 2.1, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  cb.box(paintMat('#5a6878', 0.6, 0), h31.F, 0.4, 4.6, 0, 1.0, h31.g + 3.1, h31.g + 3.35);
  cb.box(paintMat('#5a6878', 0.6, 0), h31.F, 0.4, 0.55, 0.85, 1.0, h31.g + 3.35, h31.g + 4.4);
  cb.box(paintMat('#5a6878', 0.6, 0), h31.F, 4.45, 4.6, 0.85, 1.0, h31.g + 3.35, h31.g + 4.4);
  for (const y of [3.6, 3.85, 4.1, 4.35]) cb.box(paintMat('#2f6a4a', 0.5, 0.3), h31.F, 0.55, 4.45, 0.9, 0.95, h31.g + y, h31.g + y + 0.04);
  // ---- Sousa Martins 131 (east front, s from the south) ----
  const orange = '#e8a35a', of = { c: orange, w: 0.18 };
  house(cb, {
    a: [-110.0, -165.4], b: [-111.1, -169.5], ring: [[-110.0, -165.4], [-111.1, -169.5], [-119.3, -167.3], [-125.1, -165.7], [-124.5, -163.6], [-123.6, -163.9], [-122.9, -161.7], [-116.6, -163.5]],
    eave: 3.2, parapet: 3.5, wall: mats.plaster('#f3ead8'), plinth: { y: 0.3, c: '#e2d8c4' }, cornice: orange,
    openings: [
      { kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.15, col: '#efefea', frame: of, shutter: 0.95 },
      { kind: 'door', s: 3.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: of },
    ],
  });
}

const mod: RefModule = { name: 'candido-152-guimaraes-18', ids: [281794257, 281794258, 281331112, 281331093, 278250145, 281803676], build };
export default mod;

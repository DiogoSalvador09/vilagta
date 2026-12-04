// Rua 25 de Abril 4 - 12, Rua 1º de Maio 1, Rua Jornal do Algarve 22 and Rua Dr. Sousa Martins 6, from Diogo's photos
// (Street View 2024-09 / 2026-05), on the align.json fronts. All street fronts face south (s from the west).
//  - 25 de Abril 12 (OSM 285211342): white single storey under a tiled roof, grey plinth, wide grey frames: a small
//    window, a door, a window, the grille door, a roller window, a wide roller window.
//  - 25 de Abril 10 (285211344): white, two storeys, stone frames: windows on both floors, the dark green door and the
//    wooden door side by side under transoms, a yellow pilaster at the east end.
//    (The small pieces OSM draws in the two recesses, 287860083 and 287860082, are built flat into these fronts.)
//  - 25 de Abril 4 / 6 (285211345): white, two storeys, stone frames over a stone plinth: two windows, the pair of brown
//    doors in a recessed entrance, then a bay clad in grey marble.
//  - 1º de Maio 1 (285207451): white with a blue base and a blue band, blue crests on the parapet: two windows in blue
//    frames, a lantern on the corner.
//  - Jornal do Algarve 22 (285240706): a long white wall over an ochre base under a scalloped tiled eave: tall arched
//    windows in ochre frames, closed by red-brown wooden shutters.
//  - Sousa Martins 6 (285207434): white under a hipped tiled roof, grey plinth, wide grey frames: two windows, the door.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.28 }, stone = { c: '#d8d6cf', w: 0.14, stone: true };
  const scal = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- 25 de Abril 12 ----
  const h12 = house(cb, {
    a: [46.0, 216.3], b: [57.5, 213.2], ring: [[46.0, 216.3], [57.5, 213.2], [56.2, 207.9], [49.7, 209.7], [44.7, 211.1]],
    eave: 3.0, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.2, w: 0.5, y0: 1.0, h: 0.8, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 2.0, w: 0.7, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 3.9, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.8 },
      { kind: 'door', s: 5.3, w: 0.75, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: grey },
      { kind: 'win', s: 7.0, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.95 },
      { kind: 'win', s: 9.6, w: 1.4, y0: 1.0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.95 },
    ],
  });
  rangeRoof(cb, h12.F, h12.L, 5.6, h12.g + 3.0, 1.5, 0.3, '#b5654a');
  // ---- 25 de Abril 10 ----
  const up10: Opening[] = [1.6, 3.8, 5.6].flatMap((s) => [1.0, 4.0].map((y0): Opening => ({ kind: 'win', s, w: 0.9, y0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } })));
  const h10 = house(cb, {
    a: [61.1, 212.2], b: [70.4, 209.8], ring: [[61.1, 212.2], [62.4, 211.8], [61.8, 209.5], [64.0, 209.0], [64.6, 211.3], [70.4, 209.8], [67.9, 200.3], [58.8, 202.7]],
    eave: 6.7, wall: W, plinth: { y: 0.4, c: '#d6d0c2', stone: true },
    bands: [{ y0: 0, y1: 6.7, c: '#e8c04a', s0: 9.3, s1: 9.6 }],
    openings: [
      ...up10,
      { kind: 'door', s: 7.3, w: 0.8, y0: 0.05, h: 2.4, col: '#1f3a2e', fill: 'iron', frame: stone },
      { kind: 'door', s: 8.3, w: 0.8, y0: 0.05, h: 2.4, col: '#a8844a', fill: 'panels', frame: stone },
      { kind: 'win', s: 7.8, w: 1.8, y0: 2.55, h: 0.35, col: '#efefea', cols: 4, rows: 1, frame: stone },
      { kind: 'win', s: 7.8, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.9 },
    ],
  });
  void h10;
  // ---- 25 de Abril 4 / 6 ----
  const h4 = house(cb, {
    a: [70.4, 209.8], b: [78.7, 207.6], ring: [[70.4, 209.8], [71.4, 209.6], [70.9, 207.3], [73.0, 206.7], [73.6, 209.0], [78.7, 207.6], [76.8, 200.9], [76.1, 198.1], [67.9, 200.3]],
    eave: 6.8, wall: W, plinth: { y: 0.6, c: '#d6d0c2', stone: true },
    openings: [
      ...[1.0, 2.6].flatMap((s) => [1.0, 4.0].map((y0): Opening => ({ kind: 'win', s, w: 0.8, y0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.9 }))),
      { kind: 'door2', s: 4.4, w: 1.6, y0: 0.05, h: 2.45, col: '#5a2e20', fill: 'panels', frame: stone },
      { kind: 'win', s: 4.4, w: 1.6, y0: 2.6, h: 0.35, col: '#efefea', cols: 3, rows: 1, frame: stone },
      { kind: 'win', s: 4.4, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.9 },
    ],
  });
  cb.box(mats.stone('#c4c8ca'), h4.F, 5.6, h4.L, -0.01, 0.04, h4.g, h4.g + 6.8);
  // ---- 1º de Maio 1 ----
  const blue = '#3f7fbf', bf = { c: blue, w: 0.16 };
  const h1 = house(cb, {
    a: [19.9, 223.2], b: [26.2, 221.4], ring: [[19.9, 223.2], [26.2, 221.4], [23.6, 211.3], [17.3, 213.1]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 1.0, c: blue }, cornice: '#ecebe6',
    bands: [{ y0: 3.0, y1: 3.15, c: blue, p: 0.03 }],
    openings: [1.6, 4.8].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 1.2, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...bf, sill: true } })),
  });
  for (const s of [1.6, 4.8]) cb.box(paintMat(blue, 0.6, 0), h1.F, s - 0.15, s + 0.15, -0.01, 0.06, h1.g + 3.4, h1.g + 3.7);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.4, 0.24), h1.F, h1.L - 0.3, 0.45, h1.g + 2.9);
  // ---- Jornal do Algarve 22 ----
  const och = '#e2a84a';
  const wins: Opening[] = [];
  for (let s = 2.4; s < 21.0; s += 2.6) wins.push({ kind: 'win', s, w: 0.9, y0: 0.9, h: 1.9, col: '#8a3a2a', fill: 'panels', frame: { c: och, w: 0.16 }, arch: 0.3 });
  const h22 = house(cb, {
    a: [98.0, 202.4], b: [120.4, 196.5], ring: [[98.0, 202.4], [120.4, 196.5], [119.7, 193.8], [115.8, 194.8], [114.5, 189.7], [118.4, 188.6], [117.7, 186.2], [111.4, 187.8], [106.2, 189.2], [95.3, 192.1]],
    eave: 4.2, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 1.0, c: och }, roof: false, openings: wins,
  });
  scal(h22.F, h22.g, h22.L, 4.2);
  // ---- Sousa Martins 6 ----
  const h6 = house(cb, {
    a: [3.2, 223.9], b: [10.6, 221.8], ring: [[3.2, 223.9], [10.6, 221.8], [11.7, 221.5], [11.2, 219.6], [9.4, 220.1], [8.1, 215.7], [1.4, 217.5], [2.5, 221.6], [4.9, 220.9], [5.5, 222.7], [3.0, 223.4]],
    eave: 3.2, wall: W, plinth: { y: 0.4, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.8, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: grey },
      { kind: 'win', s: 4.0, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 6.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: grey },
    ],
  });
  rangeRoof(cb, h6.F, h6.L, 6.0, h6.g + 3.2, 1.8, 0.3, '#b5654a');
}

const mod: RefModule = { name: '25abril-2-12-jornal-22', ids: [285211342, 285211344, 287860083, 285211345, 287860082, 285207451, 285240706, 285207434], build };
export default mod;

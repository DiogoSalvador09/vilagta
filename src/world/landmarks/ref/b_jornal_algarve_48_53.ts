// Rua Jornal do Algarve 48 - 53, from Diogo's photos (Street View 2026-05 for the shop, 2024-09 elsewhere: the newest
// views of these fronts), on the align.json fronts. Openings in the order the photos show them.
//  - 53 (OSM 283109811, east front, s from the south): white, two storeys, wide dark-grey surrounds and a grey band:
//    the burgundy double door "53", the burgundy window, the burgundy door, a lantern; burgundy windows upstairs.
//  - 51 (283109812): cream tiles, ochre surrounds and pilasters: the green double door with its lattice glass, the
//    green-framed window; flat green grilles on the windows upstairs.
//  - 49 (283109813): pink, stone pilasters: the arched burgundy door with its lattice glass; a carved stone balcony.
//  - 52 (285876321): on its north front the china shop: the open shop door, the window full of plates and bowls in its
//    stone frame, a grey band and plinth; on Jornal do Algarve the carved brown double door and the window behind its
//    white grille, grey surrounds, grilled windows upstairs.
//  - 48 (285865512): the low house under its tiled roof, a window in a grey frame.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#6f7476', grey = { c: gr, w: 0.26 }, bur = '#7a1f22';
  // ---- 53 ----
  const h53 = house(cb, {
    a: [64.0, 105.3], b: [61.1, 94.5], ring: [[64.0, 105.3], [61.1, 94.5], [57.0, 95.6], [58.2, 99.8], [55.4, 100.6], [55.7, 102.1], [58.7, 101.4], [60.0, 106.4], [61.0, 106.1]],
    eave: 6.6, wall: W, plinth: { y: 0.5, c: gr }, bands: [{ y0: 2.9, y1: 3.25, c: '#a7abac', p: 0.02 }],
    openings: [
      { kind: 'door2', s: 3.3, w: 1.1, y0: 0.05, h: 2.45, col: bur, fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 5.4, w: 0.9, y0: 0.95, h: 1.3, col: bur, cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 6.9, w: 0.75, y0: 0.05, h: 2.3, col: bur, fill: 'glass', cols: 2, rows: 3, frame: grey },
      ...[1.2, 3.3, 5.4, 6.9, 9.2].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 4.0, h: 1.3, col: bur, cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.12, sill: true } })),
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h53.F, 6.2, 0.4, h53.g + 3.3);
  // ---- 51: cream tiles, ochre surrounds ----
  const ochre = { c: '#d9a63a', w: 0.2 }, grn = '#1f4d38';
  const h51 = house(cb, {
    a: [64.7, 110.0], b: [63.5, 105.4], ring: [[64.7, 110.0], [63.5, 105.4], [61.0, 106.1], [62.2, 110.7]],
    eave: 6.5, wall: mats.tiles('#efe7d4', 0.25), wallUV: 0.25, plinth: { y: 0.4, c: '#d9a63a' },
    bands: [{ y0: 0, y1: 6.5, c: '#d9a63a', s0: 0, s1: 0.25 }, { y0: 0, y1: 6.5, c: '#d9a63a', s0: 4.5, s1: 4.75 }],
    openings: [
      { kind: 'door2', s: 1.4, w: 1.15, y0: 0.05, h: 2.5, col: grn, fill: 'iron', frame: ochre },
      { kind: 'win', s: 3.5, w: 0.85, y0: 0.9, h: 1.45, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...ochre, sill: true } },
      { kind: 'french', s: 1.4, w: 0.9, y0: 3.6, h: 1.9, col: '#f2f2ee', cols: 2, rows: 3, frame: ochre },
      { kind: 'french', s: 3.5, w: 0.9, y0: 3.6, h: 1.9, col: '#f2f2ee', cols: 2, rows: 3, frame: ochre },
    ],
  });
  for (const s of [1.4, 3.5]) for (let x = s - 0.42; x <= s + 0.43; x += 0.09) cb.box(paintMat(grn, 0.5, 0.3), h51.F, x - 0.008, x + 0.008, 0.03, 0.05, h51.g + 3.6, h51.g + 4.6);
  // ---- 49: pink, the arched burgundy door ----
  const h49 = house(cb, {
    a: [66.4, 115.4], b: [64.9, 109.9], ring: [[66.4, 115.4], [64.9, 109.9], [62.2, 110.7], [56.7, 112.2], [58.1, 117.7], [61.5, 116.7]],
    eave: 6.6, wall: mats.plaster('#e5b7ae'), plinth: { y: 0.4, c: '#d7cfbc', stone: true },
    bands: [{ y0: 0, y1: 6.6, c: '#ddd3be', s0: 5.4, s1: 5.7 }],
    openings: [
      { kind: 'door2', s: 3.4, w: 1.1, y0: 0.05, h: 2.8, col: bur, fill: 'iron', frame: { c: '#ddd3be', w: 0.18, stone: true }, arch: 0.55 },
      { kind: 'win', s: 1.3, w: 0.8, y0: 1.0, h: 1.3, col: '#f2f2ee', cols: 2, rows: 2, frame: { c: '#ddd3be', w: 0.14, stone: true, sill: true } },
      { kind: 'french', s: 3.4, w: 1.0, y0: 3.7, h: 2.0, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#ddd3be', w: 0.14, stone: true } },
    ],
  });
  const lace = textTex(128, 64, (x) => { x.clearRect(0, 0, 128, 64); x.strokeStyle = '#efe9dc'; x.lineWidth = 5; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(8 + i * 16, 32, 7, 0, 7); x.stroke(); } x.fillStyle = '#efe9dc'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 58, 128, 6); });
  cb.box(mats.stone('#ece5d6'), h49.F, 2.5, 4.3, 0, 0.6, h49.g + 3.5, h49.g + 3.7);
  cb.plane(new THREE.MeshStandardMaterial({ map: lace, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), h49.F, 3.4, 0.6, h49.g + 4.15, 1.8, 0.9, { transparent: true });
  // ---- 52: the china shop (north front, s from the east) and its Jornal do Algarve side (s from the north) ----
  const ring52: [number, number][] = [[69.4, 96.9], [82.8, 93.3], [84.0, 98.0], [70.6, 101.4]];
  const n52 = house(cb, {
    a: ring52[1], b: ring52[0], ring: ring52, mass: false, eave: 6.6, wall: W, plinth: { y: 0.45, c: gr }, bands: [{ y0: 2.85, y1: 3.1, c: gr, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.3, w: 1.0, y0: 0.05, h: 2.4, col: '#3a3836', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ddd3be', w: 0.14, stone: true } },
      { kind: 'win', s: 4.0, w: 2.3, y0: 0.5, h: 1.75, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ddd3be', w: 0.16, stone: true } },
      ...[1.3, 4.0, 8.0, 11.5].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 4.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: grey })),
    ],
  });
  cb.plane(textTex(256, 128, (x) => {
    x.fillStyle = '#f1efea'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ffffff'; for (const y of [42, 86]) x.fillRect(0, y, 256, 3);
    for (let i = 0; i < 18; i++) { x.fillStyle = ['#c98f4c', '#9fb7cf', '#e8e4dc', '#6f8fb8', '#d8b483'][i % 5]; x.beginPath(); x.ellipse(16 + (i % 9) * 28, 22 + Math.floor(i / 9) * 44, 11, 9, 0, 0, 7); x.fill(); }
    for (let i = 0; i < 9; i++) { x.fillStyle = '#eef2f6'; x.beginPath(); x.ellipse(16 + i * 28, 108, 12, 10, 0, 0, 7); x.fill(); }
  }), n52.F, 4.0, -0.155, n52.g + 1.38, 2.2, 1.65);
  const w52 = house(cb, {
    a: ring52[0], b: ring52[3], ring: ring52, mass: false, roof: false, eave: 6.6, wall: W, plinth: { y: 0.45, c: gr }, bands: [{ y0: 2.85, y1: 3.1, c: gr, p: 0.03 }],
    openings: [
      { kind: 'door2', s: 1.1, w: 1.1, y0: 0.05, h: 2.45, col: '#6b4024', fill: 'panels', frame: grey },
      { kind: 'win', s: 3.3, w: 0.9, y0: 0.9, h: 1.3, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 3, frame: grey },
      { kind: 'win', s: 1.1, w: 0.8, y0: 4.0, h: 1.3, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 3, frame: grey },
      { kind: 'win', s: 3.3, w: 0.8, y0: 4.0, h: 1.3, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 3, frame: grey },
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), [n52.F.W(0, -0.3), n52.F.W(n52.L - 0.3, -0.3), w52.F.W(0.3, -0.3), w52.F.W(w52.L, -0.3), ring52[2]], n52.g - 0.5, n52.g + 6.6);
  // ---- 48: the low house under its tiled roof (west front, s from the north) ----
  const h48 = house(cb, {
    a: [71.4, 101.1], b: [72.6, 106.3], ring: [[71.4, 101.1], [72.6, 106.3], [80.0, 104.5], [85.4, 103.2], [84.5, 100.2], [84.0, 98.0]],
    eave: 3.5, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [{ kind: 'win', s: 1.4, w: 0.85, y0: 1.0, h: 1.3, col: '#f2f2ee', cols: 2, rows: 2, frame: grey }],
  });
  rangeRoof(cb, h48.F, h48.L, 8.0, h48.g + 3.5, 1.5, 0.35, '#b5654a');
}

const mod: RefModule = { name: 'jornal-algarve-48-53', ids: [283109811, 283109812, 283109813, 285876321, 285865512], build };
export default mod;

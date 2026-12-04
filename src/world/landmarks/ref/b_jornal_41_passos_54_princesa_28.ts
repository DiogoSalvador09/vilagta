// Rua Jornal do Algarve 41, Rua Doutor António Passos 54 and Rua da Princesa 28, from Diogo's photos (Street View
// 2024-09 / 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Jornal do Algarve 41 (OSM 283105236), east front (s from the south): pale grey-white under a tiled roof, wide dark
//    grey frames and plinth: a window, the white door, the red door, a window.
//  - Its neighbour to the south (283105235), seen in the same photo: cream, two storeys: the window with its roller
//    shutter in a wide grey stone frame near the north end, a window upstairs.
//  - António Passos 54 (288484405), south front (s from the west): white over grey marble: the shop window with a blue
//    wave strip along its foot, the glazed aluminium door; a balcony fronted with wooden slats, windows above.
//  - Princesa 28 (285870782), south front (s from the west): white, two storeys, a thin ledge between the floors: the
//    windows at the west end, the wooden double door and the window with its roller shutter at the east end.
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Jornal do Algarve 41 and its cream neighbour (east fronts, s from the south) ----
  const dg = { c: '#6a6f73', w: 0.2 };
  const h41 = house(cb, {
    a: [71.6, 135.6], b: [70.1, 129.9], ring: [[71.6, 135.6], [70.1, 129.9], [67.7, 130.5], [68.6, 134.0], [64.5, 135.0], [65.1, 137.3], [66.7, 136.9]],
    eave: 3.3, wall: mats.plaster('#dcdedc'), plinth: { y: 0.45, c: '#6a6f73' }, roof: false,
    openings: [
      { kind: 'win', s: 1.0, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 3, frame: dg },
      { kind: 'door', s: 2.6, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: dg },
      { kind: 'door', s: 4.1, w: 0.75, y0: 0.05, h: 2.3, col: '#9a2a22', fill: 'panels', frame: dg },
      { kind: 'win', s: 5.2, w: 0.55, y0: 1.0, h: 1.2, col: '#efefea', cols: 1, rows: 3, frame: dg },
    ],
  });
  rangeRoof(cb, h41.F, h41.L, 5.0, h41.g + 3.3, 1.4, 0.35, '#9a5a44');
  house(cb, {
    a: [73.7, 142.2], b: [71.9, 135.5], ring: [[73.7, 142.2], [71.9, 135.5], [66.7, 136.9], [67.4, 139.4], [63.2, 140.6], [62.5, 138.0], [60.6, 138.5], [54.5, 140.1], [57.2, 150.3], [75.7, 145.2], [75.4, 144.0], [73.2, 144.6], [72.6, 142.5]],
    eave: 6.6, wall: mats.plaster('#ece2c4'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 5.4, w: 0.95, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#b9bab4', w: 0.28, stone: true }, shutter: 0.95 },
      { kind: 'win', s: 2.6, w: 0.9, y0: 4.2, h: 1.2, col: '#efefea', frame: { c: '#b9bab4', w: 0.2, stone: true }, shutter: 0.5 },
    ],
  });
  // ---- António Passos 54 ----
  const h54 = house(cb, {
    a: [-114.1, 131.9], b: [-109.7, 130.7], ring: [[-114.1, 131.9], [-109.7, 130.7], [-111.7, 123.6], [-120.0, 125.9], [-118.9, 130.0], [-114.9, 129.0]],
    eave: 9.0, wall: W, plinth: { y: 0.5, c: '#5f6467', stone: true },
    openings: [
      { kind: 'win', s: 1.75, w: 2.9, y0: 0.5, h: 2.0, col: '#efefea', cols: 4, rows: 2, frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'door', s: 3.75, w: 0.8, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 1, frame: { c: '#c9ccce', w: 0.1 } },
      { kind: 'french', s: 2.9, w: 1.1, y0: 3.3, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 },
      { kind: 'win', s: 2.9, w: 1.0, y0: 6.4, h: 1.3, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.4, s1: 4.4, y: 3.2, d: 0.8, rail: '#2c2f31', edge: '#ecebe6' }],
  });
  cb.plane(textTex(256, 32, (x) => { x.fillStyle = '#2f6fbf'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#7fb3e6'; x.beginPath(); x.moveTo(0, 20); for (let i = 0; i <= 256; i += 8) x.lineTo(i, 16 + Math.sin(i / 20) * 8); x.lineTo(256, 0); x.lineTo(0, 0); x.fill(); }), h54.F, 1.75, -0.16, h54.g + 0.72, 2.8, 0.42);
  // the balcony's wooden slats
  for (let s = 0.5; s < 4.35; s += 0.12) cb.box(paintMat('#8a5a34', 0.8, 0), h54.F, s, s + 0.08, 0.72, 0.76, h54.g + 3.4, h54.g + 4.15);
  // ---- Princesa 28 ----
  house(cb, {
    a: [112.1, 134.5], b: [127.3, 130.5], ring: [[112.1, 134.5], [127.3, 130.5], [125.2, 122.7], [123.4, 123.1], [122.3, 118.7], [120.8, 119.1], [108.9, 122.1]],
    eave: 6.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, bands: [{ y0: 3.15, y1: 3.25, c: '#ecebe6', p: 0.06 }],
    openings: [
      { kind: 'win', s: 1.9, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 3.9, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door2', s: 7.9, w: 1.0, y0: 0.05, h: 2.4, col: '#6a3a22', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12, stone: true } },
      { kind: 'win', s: 12.2, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#d8d6cf', w: 0.12, stone: true }, shutter: 0.95 },
      ...[1.9, 3.9, 7.9, 11.6].map((s) => ({ kind: 'win' as const, s, w: 0.75, y0: 4.0, h: 1.2, col: '#efefea', cols: 1, rows: 2, frame: wf })),
    ],
  });
}

const mod: RefModule = { name: 'jornal-41-passos-54-princesa-28', ids: [283105236, 283105235, 288484405, 285870782], build };
export default mod;

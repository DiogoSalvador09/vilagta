// Rua da Princesa, west side, nº 83 - 93 (east fronts, s from the south), nº 92 opposite, and José Barão 30 / 34, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - 83 (OSM 286401633): white, two storeys, grey marble plinth: the green lobby doors, the brown door with its glass
//    slits, a narrow brown window, a brown window; a balcony with a black rail upstairs.
//  - 85 (286401634): the white door with its glass strips in a white bay, then pale yellow over grey marble: the window
//    with its roller shutter.
//  - 89 (286401639): white under a tiled roof, wide grey surrounds: the Zurich plaque, the brown double door, the window.
//  - 91 (286401638) and 93 (286401637): white under one tiled roof: the brown double door "91" and the big brown
//    casement in wide grey frames; the dark door "93" and the brown louvred window in stone frames.
//  - 92 (287027071): the old peeling house with a moulded frieze, its brown plank door.
//  - José Barão 30 (286401642) and 34 (286402180): white under tiled eaves: grey glazed doors, a window with its roller
//    shutter; the white glazed door and the window with one louvred shutter, a lantern.
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, stone = { c: '#d9d2c1', w: 0.13, stone: true }, br = '#6a3f24';
  const marble = { y: 0.6, c: '#9aa0a3', stone: true };
  // ---- 83 ----
  house(cb, {
    a: [34.9, -120.3], b: [33.6, -125.6], ring: [[34.9, -120.3], [33.6, -125.6], [28.8, -124.5], [29.5, -121.8], [25.5, -120.8], [26.0, -118.7], [28.0, -119.2], [28.2, -118.6], [30.2, -119.1]],
    eave: 6.4, wall: W, plinth: marble,
    openings: [
      { kind: 'door2', s: 0.75, w: 1.1, y0: 0.05, h: 2.5, col: '#2c6a48', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 2.9, w: 0.8, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: stone },
      { kind: 'win', s: 3.75, w: 0.45, y0: 0.9, h: 1.2, col: br, cols: 1, rows: 2, frame: stone },
      { kind: 'win', s: 4.8, w: 0.85, y0: 1.0, h: 1.0, col: br, cols: 2, rows: 1, frame: stone },
      { kind: 'win', s: 1.0, w: 0.8, y0: 3.8, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.4 },
      { kind: 'french', s: 3.4, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.4 },
    ],
    balconies: [{ s0: 1.9, s1: 5.4, y: 3.3, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- 85 ----
  const h85 = house(cb, {
    a: [33.6, -125.6], b: [32.1, -131.2], ring: [[33.6, -125.6], [32.1, -131.2], [24.9, -129.4], [22.8, -128.9], [23.1, -127.4], [24.2, -123.3], [28.8, -124.5]],
    eave: 3.4, parapet: 3.7, wall: mats.plaster('#eed28f'), plinth: marble,
    bands: [{ y0: 2.85, y1: 2.97, c: '#e2c47c', p: 0.04 }],
    openings: [
      { kind: 'door', s: 0.6, w: 0.75, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 3.4, w: 1.3, y0: 0.95, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08, sill: true }, shutter: 0.55 },
    ],
  });
  cb.box(W, h85.F, -0.01, 1.2, -0.01, 0.02, h85.g + 0.6, h85.g + 3.7);
  for (const y of [0.9, 1.3, 1.7]) cb.box(paintMat('#2f3a42', 0.15, 0.4), h85.F, 0.5, 0.7, -0.2, -0.19, h85.g + y, h85.g + y + 0.25);
  // ---- 89 ----
  const h89 = house(cb, {
    a: [32.1, -131.2], b: [30.8, -136.4], ring: [[32.1, -131.2], [30.8, -136.4], [23.6, -134.6], [24.2, -132.3], [24.9, -129.4]],
    eave: 3.4, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [
      { kind: 'door2', s: 2.3, w: 1.0, y0: 0.05, h: 2.35, col: '#3d2a1f', fill: 'panels', frame: grey },
      { kind: 'win', s: 4.4, w: 0.75, y0: 0.95, h: 1.25, col: '#efefea', cols: 1, rows: 1, frame: grey },
    ],
  });
  cb.plane(textTex(128, 96, (x) => { x.fillStyle = 'rgba(240,244,248,0.95)'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#1d4ea0'; x.beginPath(); x.arc(64, 22, 14, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.fillText('Z', 59, 28); x.fillStyle = '#1d4ea0'; x.font = 'bold 15px sans-serif'; x.fillText('ZURICH', 34, 58); x.font = '9px sans-serif'; x.fillText('Agente de Seguros', 26, 74); }), h89.F, 0.9, 0.02, h89.g + 2.0, 0.6, 0.45);
  rangeRoof(cb, h89.F, h89.L, 7.2, h89.g + 3.4, 1.4, 0.35, '#8f5a44');
  // ---- 91 and 93 ----
  const h91 = house(cb, {
    a: [29.9, -136.2], b: [28.6, -141.5], ring: [[29.9, -136.2], [28.6, -141.5], [22.2, -139.8], [23.0, -137.0], [20.4, -136.4], [21.0, -133.9], [23.6, -134.6]],
    eave: 3.5, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [
      { kind: 'door2', s: 1.6, w: 1.0, y0: 0.05, h: 2.4, col: '#8b5a34', fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 4.0, w: 1.5, y0: 0.85, h: 1.45, col: '#8b5a34', cols: 2, rows: 1, frame: { c: gr, w: 0.32 } },
    ],
  });
  rangeRoof(cb, h91.F, h91.L, 7.0, h91.g + 3.5, 1.5, 0.35, '#8f5a44');
  const h93 = house(cb, {
    a: [29.5, -141.7], b: [28.3, -146.5], ring: [[29.5, -141.7], [28.3, -146.5], [20.4, -144.6], [21.6, -139.7], [22.2, -139.8]],
    eave: 3.4, wall: W, plinth: { y: 0.45, c: '#d4d1c8' }, roof: false,
    openings: [
      { kind: 'door', s: 1.4, w: 0.75, y0: 0.05, h: 2.3, col: '#3a2a20', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.3, w: 0.7, y0: 0.95, h: 1.2, col: '#5a3826', fill: 'louvres', frame: stone },
    ],
  });
  cb.box(paintMat('#efefea', 0.6, 0), h93.F, 2.15, 2.5, -0.01, 0.07, h93.g + 1.2, h93.g + 1.45);
  rangeRoof(cb, h93.F, h93.L, 7.5, h93.g + 3.4, 1.5, 0.35, '#8f5a44');
  // ---- 92: the old peeling house opposite (west front, s from the north) ----
  const h92 = house(cb, {
    a: [35.8, -146.0], b: [36.7, -142.7], ring: [[35.8, -146.0], [36.7, -142.7], [40.5, -143.7], [39.6, -147.0]],
    eave: 3.4, parapet: 4.0, wall: mats.weathered('#eadcbf'), wallUV: 2.5, plinth: { y: 0.4, c: '#cfc3a8' },
    openings: [{ kind: 'door', s: 1.7, w: 0.85, y0: 0.05, h: 2.2, col: '#9a5a34', fill: 'panels', frame: stone }],
  });
  for (let s = 0.1; s < h92.L - 0.1; s += 0.22) cb.box(paintMat('#e6dccb', 0.8, 0), h92.F, s, s + 0.14, -0.01, 0.06, h92.g + 3.45, h92.g + 3.7);
  // ---- José Barão 30 and 34 (west fronts, s from the north) ----
  const h30 = house(cb, {
    a: [10.7, -120.8], b: [12.2, -115.2], ring: [[10.7, -120.8], [12.2, -115.2], [19.7, -117.1], [17.2, -127.1], [9.6, -125.2], [10.1, -123.5], [12.6, -124.1], [13.3, -121.5]],
    eave: 3.6, wall: W, plinth: { y: 0.35, c: '#d6d4cd' }, roof: false,
    openings: [
      { kind: 'door', s: 0.9, w: 0.7, y0: 0.05, h: 2.3, col: '#b9bdbe', fill: 'glass', cols: 2, rows: 4, frame: stone },
      { kind: 'win', s: 2.5, w: 0.85, y0: 0.95, h: 1.2, col: '#efefea', frame: stone, shutter: 0.9 },
      { kind: 'door2', s: 4.6, w: 1.0, y0: 0.05, h: 2.5, col: '#b9bdbe', fill: 'glass', cols: 2, rows: 4, frame: stone },
    ],
  });
  rangeRoof(cb, h30.F, h30.L, 7.0, h30.g + 3.6, 1.4, 0.35, '#b5654a');
  const h34 = house(cb, {
    a: [8.3, -130.3], b: [9.6, -125.2], ring: [[8.3, -130.3], [9.6, -125.2], [17.2, -127.1], [20.4, -127.9], [20.7, -126.8], [23.1, -127.4], [22.8, -128.9], [24.9, -129.4], [24.2, -132.3], [21.7, -131.6], [21.2, -133.5], [17.8, -132.7]],
    eave: 3.4, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.3, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 3.7, w: 1.0, y0: 0.9, h: 1.35, col: '#efefea', cols: 2, rows: 2, frame: stone },
    ],
  });
  for (let y = 0.95; y < 2.2; y += 0.07) cb.box(paintMat('#8f8f88', 0.6, 0), h34.F, 3.72, 4.15, 0.01, 0.03, h34.g + y, h34.g + y + 0.035);
  rangeRoof(cb, h34.F, h34.L, 7.0, h34.g + 3.4, 1.4, 0.35, '#c06a4a');
}

const mod: RefModule = { name: 'princesa-83-93', ids: [286401633, 286401634, 286401639, 286401638, 286401637, 287027071, 286401642, 286402180], build };
export default mod;

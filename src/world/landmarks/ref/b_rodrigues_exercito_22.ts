// Rua Doutor Manuel d'Arriaga 35 (the "Rodrigues" grocer) / 35-A and prédio w376995284, Rua do Exército 22 and
// prédios w376080718 / 733 / 734 / w376222521, Rua Jacinto José de Andrade 58, Rua Dr. António Passos 6, Rua Dom Pedro
// V 10 / 1-A and the Cândido dos Reis prédio w376217308, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them.
//  - Arriaga 35 (376995191): west front (s from the north): the grocer's grilled window and open door under a white
//    awning "Mini-Mercado NOVO Rodrigues", then white over marble with glazed doors; north front (s from the east): a grille door, a
//    white door.
//  - Arriaga 35-A (376995204), north front (s from the east): white over marble: a roller window, the grille door.
//  - w376995284, east front (s from the south): pink with a yellow pilaster over a stone plinth: the arched iron door,
//    the arched casement, both in stone frames.
//  - Jacinto 58 (377307027), west front (s from the north): white over grey: the brown wood door, a grey louvred window;
//    a glass balcony on a grey slab above.
//  - w376080718, east front (s from the south): white under a moulded cornice: a roller window, the white door.
//  - w376080733, west front (s from the north): white over a grey stone dado: the white glazed door, a louvred window.
//  - w376080734, west front (s from the north): white with grey stone surrounds and band: the arched window, the
//    arched brown door behind a grille, a small azulejo saint.
//  - Exército 22 (376217311), south front (s from the west): a grey ground floor under a dark green band: roller
//    windows, the white diamond-pattern doors; white above with green-railed balconies.
//  - w376222521, east front (s from the south): cream: roller windows, the glazed door in a grey frame.
//  - António Passos 6 (289703539), west front (s from the north): white with a blue band and blue-tiled dado: a roller
//    window, a low strip window, the white door; a projecting slab.
//  - Dom Pedro V 10 (289698533), south front (s from the west): white with a pale pink panel and a yellow panel round a
//    strip window, a roller window; a red-railed balcony above.
//  - Dom Pedro V 1-A (292040873), east front: cream over grey marble: the aluminium glazed door "1A"; balconies above.
//  - w376217308, west front (s from the north): white over grey under a yellow band: roller windows in grey frames.
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const mar = { y: 0.9, c: '#a9adb0', stone: true };
  // ---- Arriaga 35 (west and north fronts) ----
  const r191: P[] = [[-313.9, -49.8], [-317.6, -64.0], [-316.3, -64.3], [-315.5, -61.5], [-313.0, -62.1], [-313.7, -65.0], [-304.7, -67.4], [-303.9, -64.2], [-300.9, -65.0], [-301.7, -68.1], [-300.4, -68.4], [-297.1, -56.3], [-297.0, -55.9], [-304.0, -54.0], [-303.5, -52.4]];
  const w35 = house(cb, {
    a: [-317.6, -64.0], b: [-313.9, -49.8], ring: r191, mass: false, eave: 11.6, wall: W, plinth: mar,
    openings: [
      { kind: 'win', s: 3.6, w: 2.0, y0: 0.5, h: 2.0, col: '#8e9ca6', fill: 'iron', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'door', s: 5.6, w: 1.2, y0: 0.05, h: 2.5, col: '#2c2a28', fill: 'panels', frame: wf },
      ...[9.6, 11.2].map((s): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 1, rows: 3, frame: wf })),
      ...[1.6, 4.6, 7.6, 10.6, 13.4].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f2ee', 0.8, 0), w35.F, 2.4, 7.0, 0, 1.4, w35.g + 2.7, w35.g + 2.85);
  cb.plane(textTex(256, 32, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#3a3c3e'; x.font = 'italic 13px serif'; x.fillText('Mini-Mercado', 4, 22); x.font = 'bold 18px serif'; x.fillText('NOVO', 96, 23); x.fillText('Rodrigues', 158, 23); }), w35.F, 4.7, 1.42, w35.g + 2.55, 4.4, 0.45);
  for (const [i, c] of ['#d84a2a', '#e8a030', '#5a9a3a', '#c83a2a'].entries()) cb.box(paintMat(c, 0.8, 0), w35.F, 3.2 + i * 0.6, 3.7 + i * 0.6, 0.2, 0.7, w35.g, w35.g + 0.6);
  const n35 = house(cb, {
    a: [-304.7, -67.4], b: [-313.7, -65.0], ring: r191, mass: false, eave: 11.6, wall: W, plinth: mar,
    openings: [
      { kind: 'door', s: 1.0, w: 0.9, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'iron', frame: wf },
      { kind: 'door', s: 2.6, w: 0.85, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[5.0, 7.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[1.8, 5.0, 7.6].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r191, 0.3), n35.g - 0.5, n35.g + 11.6);
  // ---- Arriaga 35-A (north front, s from the east) ----
  house(cb, {
    a: [-301.7, -68.1], b: [-304.7, -67.4], ring: [[-301.7, -68.1], [-304.7, -67.4], [-303.9, -64.2], [-300.9, -65.0]],
    eave: 11.6, wall: W, plinth: mar,
    openings: [
      { kind: 'win', s: 1.0, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 2.5, w: 0.8, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'iron', frame: wf },
      ...[3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s: 1.5, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- w376995284 (east front, s from the south) ----
  const sf = { c: '#e2d8c4', w: 0.18, stone: true };
  house(cb, {
    a: [-282.9, -102.5], b: [-284.3, -107.8], ring: [[-282.9, -102.5], [-284.3, -107.8], [-291.4, -105.9], [-299.8, -103.8], [-298.8, -99.9], [-297.0, -100.4], [-296.6, -98.9], [-293.2, -99.8]],
    eave: 3.8, parapet: 4.2, wall: mats.weathered('#ecc8b8'), wallUV: 2.5, plinth: { y: 0.6, c: '#d8ccb0', stone: true }, cornice: '#ecdcc0',
    bands: [{ y0: 0, y1: 4.2, c: '#e8c040', s0: 0, s1: 0.25 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.6, col: '#2c2a28', fill: 'iron', frame: sf, arch: 0.4 },
      { kind: 'win', s: 3.6, w: 0.9, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: sf, arch: 0.4 },
    ],
  });
  // ---- Jacinto 58 (west front, s from the north) ----
  const h58 = house(cb, {
    a: [-110.4, 290.0], b: [-108.9, 295.9], ring: [[-110.4, 290.0], [-108.9, 295.9], [-98.6, 293.2], [-97.8, 293.0], [-99.4, 287.2]],
    eave: 10.0, wall: W, plinth: { y: 0.4, c: '#5c6164' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.4, col: '#7a5a3a', fill: 'panels', frame: { c: '#7a5a3a', w: 0.04 } },
      { kind: 'win', s: 3.6, w: 1.8, y0: 1.0, h: 1.3, col: '#8a8e92', fill: 'louvres', frame: { c: '#5c6164', w: 0.05 } },
      { kind: 'french', s: 3.0, w: 2.6, y0: 3.6, h: 2.1, col: '#8a8e92', fill: 'louvres', frame: { c: '#5c6164', w: 0.05 } },
      { kind: 'win', s: 3.0, w: 2.0, y0: 6.8, h: 1.4, col: '#efefea', frame: wf },
    ],
    balconies: [{ s0: 0.6, s1: 5.2, y: 3.3, d: 0.9, rail: '#c9d8e0', edge: '#5c6164', glass: true }],
  });
  void h58;
  // ---- w376080718 (east front, s from the south) ----
  house(cb, {
    a: [-221.7, -211.6], b: [-222.9, -216.5], ring: [[-221.7, -211.6], [-222.9, -216.5], [-232.7, -213.9], [-231.5, -209.1], [-227.2, -210.3]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  // ---- w376080733 and w376080734 (west fronts, s from the north) ----
  house(cb, {
    a: [-244.0, -200.2], b: [-242.7, -195.5], ring: [[-244.0, -200.2], [-242.7, -195.5], [-235.1, -197.5], [-236.4, -202.2], [-236.8, -202.1]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.8, c: '#8a8e92', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.0, w: 0.8, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  const gs = { c: '#9a9ea0', w: 0.2, stone: true };
  const h734 = house(cb, {
    a: [-245.4, -205.3], b: [-244.0, -200.2], ring: [[-245.4, -205.3], [-244.0, -200.2], [-236.8, -202.1], [-237.1, -202.8], [-236.4, -203.0], [-237.5, -207.4]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.8, c: '#9a9ea0', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 2.9, y1: 3.05, c: '#9a9ea0', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.3, y0: 0.9, h: 1.6, col: '#5a3a22', cols: 2, rows: 3, frame: gs, arch: 0.3 },
      { kind: 'door', s: 3.4, w: 1.0, y0: 0.05, h: 2.6, col: '#4a2e20', fill: 'iron', frame: gs, arch: 0.35 },
    ],
  });
  cb.plane(textTex(24, 32, (x) => { x.fillStyle = '#f2eee4'; x.fillRect(0, 0, 24, 32); x.strokeStyle = '#2f5a9a'; x.strokeRect(1, 1, 22, 30); x.fillStyle = '#c8a050'; x.beginPath(); x.ellipse(12, 16, 6, 10, 0, 0, 7); x.fill(); }), h734.F, 4.6, 0.02, h734.g + 2.3, 0.3, 0.4);
  // ---- Exército 22 (south front, s from the west) ----
  const o22: Opening[] = [{ kind: 'door2', s: 11.5, w: 1.6, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12 } }];
  for (const s of [2.0, 5.0, 8.2, 14.4, 16.8, 19.6, 21.8]) o22.push({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 });
  for (let s = 2.0; s < 22.5; s += 2.9) for (const y0 of [3.8, 6.6, 9.4]) o22.push({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  const h22 = house(cb, {
    a: [-187.6, -243.2], b: [-165.3, -249.2], ring: [[-187.6, -243.2], [-165.3, -249.2], [-169.6, -265.2], [-191.9, -259.6]],
    eave: 12.6, wall: W, base: { y: 2.9, m: mats.plaster('#a9adb0') }, plinth: { y: 0.3, c: '#7d858a' }, openings: o22,
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 0.4, s1: 22.7, y, d: 0.9, rail: '#3a6a4a', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#3a6a4a', 0.7, 0), h22.F, 0, h22.L, -0.01, 0.04, h22.g + 2.9, h22.g + 3.1);
  // ---- w376222521 (east front, s from the south) ----
  house(cb, {
    a: [-244.3, -172.0], b: [-247.6, -183.6], ring: [[-244.3, -172.0], [-247.6, -183.6], [-260.7, -180.1], [-260.4, -179.1], [-261.6, -178.8], [-259.9, -172.9], [-264.9, -171.5], [-263.5, -166.8], [-258.4, -168.2], [-254.2, -169.3]],
    eave: 11.8, wall: mats.plaster('#f2ead4'), plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      ...[1.5, 4.0, 8.6, 11.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 6.4, w: 0.9, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'glass', cols: 1, rows: 3, frame: { c: '#9a9ea0', w: 0.14 } },
      ...[1.5, 4.0, 6.4, 8.6, 11.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- António Passos 6 (west front, s from the north) ----
  const bl = '#2a6aa8';
  const h6 = house(cb, {
    a: [-71.6, 303.5], b: [-68.9, 313.5], ring: [[-71.6, 303.5], [-68.9, 313.5], [-58.7, 310.9], [-57.6, 310.7], [-58.6, 306.4], [-61.9, 307.2], [-62.4, 305.3], [-58.9, 304.4], [-59.8, 300.5], [-60.5, 300.6]],
    eave: 7.0, wall: W, base: { y: 1.0, m: mats.tiles('#5a8ac8', 0.3) }, plinth: { y: 0.05, c: bl },
    bands: [{ y0: 3.4, y1: 4.2, c: bl, s0: 0, s1: 7.0 }],
    openings: [
      { kind: 'win', s: 0.7, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 3.4, w: 2.0, y0: 1.4, h: 0.5, col: '#efefea', cols: 3, rows: 1, frame: wf },
      { kind: 'door', s: 7.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: { c: '#ecebe6', w: 0.2 } },
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.6, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h6.F, 6.4, h6.L, 0, 0.9, h6.g + 3.0, h6.g + 3.25);
  // ---- Dom Pedro V 10 (south front, s from the west) ----
  house(cb, {
    a: [-34.9, 317.3], b: [-25.0, 314.8], ring: [[-34.9, 317.3], [-25.0, 314.8], [-26.4, 309.6], [-28.4, 310.1], [-27.8, 312.3], [-31.1, 313.1], [-32.2, 308.9], [-36.9, 310.1]],
    eave: 7.0, wall: W, plinth: { y: 0.5, c: '#ecc8b8' },
    bands: [{ y0: 0.5, y1: 2.0, c: '#f0d4c4', s0: 3.0, s1: 6.6 }, { y0: 2.0, y1: 3.0, c: '#f0d070', s0: 3.0, s1: 6.6 }],
    openings: [
      { kind: 'win', s: 4.8, w: 2.2, y0: 2.2, h: 0.5, col: '#efefea', cols: 3, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
      { kind: 'win', s: 8.4, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[2.0, 5.0, 8.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 7.4, s1: 9.6, y: 3.8, d: 0.6, rail: '#a83a2a', edge: '#ecebe6' }],
  });
  // ---- Dom Pedro V 1-A (east front) ----
  house(cb, {
    a: [-44.7, 311.8], b: [-45.5, 308.9], ring: [[-44.7, 311.8], [-45.5, 308.9], [-48.3, 309.6], [-47.5, 312.6]],
    eave: 11.8, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.6, c: '#a9adb0', stone: true },
    openings: [
      { kind: 'door', s: 1.6, w: 1.0, y0: 0.05, h: 2.5, col: '#d8dcde', fill: 'glass', cols: 1, rows: 2, frame: { c: '#c9ccce', w: 0.08 } },
      ...[3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s: 1.5, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 0.2, s1: 2.9, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- w376217308 (west front, s from the north) ----
  const gy = { c: '#9a9ea0', w: 0.2 };
  house(cb, {
    a: [-163.6, -273.2], b: [-161.7, -266.0], ring: [[-163.6, -273.2], [-161.7, -266.0], [-151.8, -268.4], [-153.0, -272.9], [-151.4, -273.3], [-152.1, -276.0], [-153.0, -275.8]],
    eave: 3.8, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true }, cornice: '#e8c040',
    openings: [1.4, 4.0, 6.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: gy, shutter: 0.9 })),
  });
}

const mod: RefModule = {
  name: 'rodrigues-exercito-22',
  ids: [376995191, 376995204, 376995284, 377307027, 376080718, 376080733, 376080734, 376217311, 376222521, 289703539, 289698533, 292040873, 376217308],
  build,
};
export default mod;

// The green-tiled houses on Rua Conselheiro Frederico Ramirez (OSM w376995228 / w376995230) and their Arriaga
// neighbours w376995232 / w376995236 / w376995294, Rua Almirante Cândido dos Reis 153 (the portico block), the Teófilo
// Braga block w376977559, the Exército prédios w376222513 / w376217301 / w376222524, Rua Jacinto José de Andrade 69, Rua
// Dr. António Passos 15 and the Dom Pedro V prédio w289703532, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - w376995228 / w376995230, east fronts (s from the south): small green azulejos over a stone plinth, under a cornice
//    and a pierced cream balustrade: roller windows in arched cream stone frames over ornate balustrade panels, the
//    green double door in an arched frame.
//  - w376995232, east front (s from the south): white: the brown door "21", a brown louvred window; a balcony slab with
//    a planter above.
//  - w376995236, east front (s from the south): white with grey pilasters and dado under a pierced parapet: windows and
//    the glazed door.
//  - w376995294, west front (s from the north): white: the green garage double door, the green door; a yellow-edged
//    balcony slab above.
//  - Cândido 153 (376217313), west front (s from the north): yellow ground floor over grey stone, windows behind iron
//    grilles, under a white concrete portico on columns; white floors above.
//  - The Teófilo Braga block (376977559), west front (s from the north): speckled grey render with pinkish stone panels:
//    roller windows, the green door; windows above.
//  - w376222513, west front (s from the north): pale yellow over grey: roller windows and the grille door under dark
//    green lintel panels.
//  - w376217301, east front (s from the south): cream: the grey door, a roller window; a railed balcony slab above.
//  - w376222524, east front (s from the south): cream with tan panels: the entrance, roller windows; grey-railed
//    balconies.
//  - Jacinto 69 (377303037), east front (s from the south): white with a yellow pilaster and salmon frames and dado:
//    windows, the white door.
//  - António Passos 15 (377307034), east front (s from the south): cream over a pale pink dado under a pierced parapet:
//    roller windows round the white glazed door.
//  - w289703532, east front (s from the south): white and peach: a green iron gate, a roller window in a peach frame.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the green-tiled houses (east fronts, s from the south) ----
  const gTile = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(16, 16, (x) => { x.fillStyle = '#6a8a6a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#4a6a52'; x.fillRect(0, 0, 7, 7); x.fillRect(8, 8, 7, 7); x.fillStyle = '#8aa88a'; x.fillRect(8, 0, 7, 7); })) });
  cb.b.setUV(gTile, 0.15);
  const cs = { c: '#e8dcc0', w: 0.24, stone: true };
  const balPanel = textTex(32, 16, (x) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#b8a888'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(4 + i * 8, 8, 3.5, 0, 7); x.stroke(); } });
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#ece4d0'; x.fillRect(0, 0, 16, 16); x.clearRect(2, 3, 5, 10); x.clearRect(9, 3, 5, 10); })) });
  cb.b.setUV(pierce, 0.25);
  const greenHouse = (a: [number, number], b: [number, number], ring: [number, number][], wins: number[], door: number | null) => {
    const h = house(cb, {
      a, b, ring, eave: 4.4, wall: gTile, wallUV: 0.15, plinth: { y: 0.7, c: '#e2d6bc', stone: true }, cornice: '#e8dcc0',
      openings: [
        ...wins.map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.4, h: 1.4, col: '#efefea', frame: cs, shutter: 0.95, arch: 0.25 })),
        ...(door === null ? [] : [{ kind: 'door2', s: door, w: 1.1, y0: 0.05, h: 2.7, col: '#2f6a4a', fill: 'glass', cols: 2, rows: 3, frame: cs, arch: 0.35 } as Opening]),
      ],
    });
    for (const s of wins) cb.plane(balPanel, h.F, s, 0.06, h.g + 1.05, 1.1, 0.6);
    cb.box(pierce, h.F, 0, h.L, 0, 0.15, h.g + 4.5, h.g + 5.2);
    cb.box(paintMat('#e8dcc0', 0.8, 0), h.F, 0, h.L, 0, 0.2, h.g + 5.2, h.g + 5.32);
    return h;
  };
  greenHouse([-316.1, -20.6], [-318.6, -30.6], [[-316.1, -20.6], [-318.6, -30.6], [-332.1, -26.9], [-333.0, -26.6], [-332.7, -25.8], [-330.2, -16.8], [-328.8, -17.2]], [1.6, 4.2, 9.2], 6.8);
  greenHouse([-318.6, -30.6], [-319.7, -34.8], [[-318.6, -30.6], [-319.7, -34.8], [-331.3, -31.7], [-333.2, -31.1], [-332.1, -26.9]], [1.2, 3.2], null);
  // ---- w376995232 (east front, s from the south) ----
  const h232 = house(cb, {
    a: [-319.7, -34.8], b: [-321.2, -40.4], ring: [[-319.7, -34.8], [-321.2, -40.4], [-332.8, -37.4], [-331.3, -31.7]],
    eave: 7.6, wall: W, plinth: { y: 0.4, c: '#d8d4ca' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.4, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.0, w: 1.2, y0: 1.0, h: 1.2, col: '#6a3e24', fill: 'louvres', frame: wf },
      ...[1.4, 4.2].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.0, col: '#6a3e24', fill: 'louvres', frame: wf })),
    ],
    balconies: [{ s0: 0.2, s1: 5.6, y: 3.4, d: 1.1, rail: '#3a2418', edge: '#f2f2ee', front: '#f6f6f2', solid: 0.5 }],
  });
  cb.box(paintMat('#e8c060', 0.8, 0), h232.F, 3.4, 4.6, 1.0, 1.3, h232.g + 3.9, h232.g + 4.2);
  // ---- w376995236 (east front, s from the south) ----
  const gy = '#9a9ea0';
  const h236 = house(cb, {
    a: [-322.6, -46.1], b: [-324.2, -52.0], ring: [[-322.6, -46.1], [-324.2, -52.0], [-330.8, -50.3], [-329.3, -44.4]],
    eave: 3.8, parapet: 4.4, wall: W, plinth: { y: 0.6, c: gy }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.4, c: gy, s0: 0, s1: 0.3 }, { y0: 0, y1: 4.4, c: gy, s0: 5.8, s1: 6.1 }],
    openings: [
      { kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 5.0, w: 0.7, y0: 1.0, h: 1.2, col: '#6a4a30', fill: 'louvres', frame: wf },
    ],
  });
  cb.box(pierce, h236.F, 0.6, 5.6, 0, 0.12, h236.g + 3.9, h236.g + 4.3);
  // ---- w376995294 (west front, s from the north) ----
  const h294 = house(cb, {
    a: [-324.5, -86.7], b: [-322.9, -79.6], ring: [[-324.5, -86.7], [-322.9, -79.6], [-313.7, -82.0], [-315.6, -88.9], [-319.4, -88.0]],
    eave: 7.0, wall: W, plinth: { y: 0.4, c: '#d8d4ca' },
    openings: [
      { kind: 'door2', s: 2.6, w: 3.2, y0: 0.05, h: 2.8, col: '#2f5a42', fill: 'panels', frame: { c: '#f2f2ee', w: 0.2 } },
      { kind: 'door', s: 5.8, w: 0.8, y0: 0.05, h: 2.4, col: '#2f5a42', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f2f2ee', w: 0.2 } },
      ...[1.6, 4.0, 6.2].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 4.6, y: 3.4, d: 1.0, rail: '#2f6a4a', edge: '#e8c040' }, { s0: 5.4, s1: 7.0, y: 3.4, d: 0.6, rail: '#2f6a4a', edge: '#e8c040' }],
  });
  void h294;
  // ---- Cândido 153, the portico block (west front, s from the north) ----
  const o153: Opening[] = [];
  for (let s = 2.0; s < 22; s += 2.8) {
    o153.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', fill: 'iron', frame: wf });
    for (const y0 of [4.8, 7.6, 10.4, 13.2]) o153.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  }
  const h153 = house(cb, {
    a: [-197.5, -281.2], b: [-191.9, -259.6], ring: [[-197.5, -281.2], [-191.9, -259.6], [-169.6, -265.2], [-175.2, -286.9]],
    eave: 15.0, wall: W, base: { y: 3.2, m: mats.plaster('#f0d890') }, plinth: { y: 1.0, c: '#a9adb0', stone: true }, openings: o153,
  });
  const conc = paintMat('#f4f4f0', 0.8, 0);
  cb.box(conc, h153.F, 10.0, 22.0, 0, 3.6, h153.g + 3.6, h153.g + 4.0);
  cb.solid(h153.F, 10.0, 22.0, 0, 3.6, h153.g + 3.6, h153.g + 4.0);
  for (const s of [10.2, 15.4, 21.6]) { cb.box(conc, h153.F, s - 0.2, s + 0.2, 3.2, 3.6, h153.g, h153.g + 3.6); cb.solid(h153.F, s - 0.2, s + 0.2, 3.2, 3.6, h153.g, h153.g + 3.6); }
  // ---- the Teófilo Braga block (west front, s from the north) ----
  const speck = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#a8aca4'; x.fillRect(0, 0, 32, 32); for (let i = 0; i < 120; i++) { x.fillStyle = ['#8a8e86', '#c4c6c0', '#9aa096'][i % 3]; x.fillRect(Math.random() * 32, Math.random() * 32, 1.5, 1.5); } })) });
  cb.b.setUV(speck, 1.0);
  const o559: Opening[] = [{ kind: 'door', s: 10.2, w: 0.9, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'glass', cols: 1, rows: 3, frame: wf }];
  for (const s of [2.0, 4.8, 7.6, 12.4, 15.2, 18.0]) o559.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.95 });
  for (let s = 2.0; s < 19; s += 2.8) for (const y0 of [3.8, 6.6]) o559.push({ kind: 'win', s, w: 1.4, y0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.9 });
  const h559 = house(cb, {
    a: [-337.0, 12.5], b: [-332.2, 31.0], ring: [[-337.0, 12.5], [-332.2, 31.0], [-322.2, 28.5], [-326.7, 9.9]],
    eave: 10.4, wall: speck, wallUV: 1.0, plinth: { y: 0.6, c: '#d8c8b8', stone: true }, openings: o559,
  });
  for (let s = 3.4; s < 19; s += 2.8) for (const y of [0.8, 3.6, 6.4]) cb.box(paintMat('#d8c8b8', 0.7, 0), h559.F, s - 0.6, s + 0.6, -0.01, 0.02, h559.g + y, h559.g + y + 2.0);
  // ---- w376222513 (west front, s from the north) ----
  const dg = '#2f7a4a';
  house(cb, {
    a: [-289.2, -169.7], b: [-286.8, -160.5], ring: [[-289.2, -169.7], [-286.8, -160.5], [-276.8, -163.3], [-275.9, -163.5], [-278.5, -172.6]],
    eave: 3.6, wall: mats.plaster('#f2ecc8'), plinth: { y: 0.6, c: '#6a7076' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.8, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 4.2, w: 0.8, y0: 0.05, h: 2.1, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.6, w: 1.1, y0: 0.8, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
    bands: [1.6, 4.2, 6.6].map((s) => ({ y0: 2.15, y1: 2.8, c: dg, s0: s - 0.7, s1: s + 0.7 })),
  });
  // ---- w376217301 (east front, s from the south) ----
  house(cb, {
    a: [-144.2, -291.0], b: [-145.3, -295.4], ring: [[-144.2, -291.0], [-145.3, -295.4], [-153.4, -293.4], [-152.4, -289.0]],
    eave: 10.0, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.3, col: '#9a9ea0', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.0, w: 1.2, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[1.4, 3.2].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4].map((y) => ({ s0: 0.2, s1: 4.3, y, d: 1.0, rail: '#5a5c5e', edge: '#f2f2ee', front: '#f2e8d0', solid: 0.4 })),
  });
  // ---- w376222524 (east front, s from the south) ----
  const tan = '#c8a880';
  house(cb, {
    a: [-252.3, -200.9], b: [-253.8, -206.4], ring: [[-252.3, -200.9], [-253.8, -206.4], [-264.4, -203.6], [-262.9, -198.0], [-260.0, -198.8]],
    eave: 12.2, wall: mats.plaster('#f2ead4'), plinth: { y: 0.5, c: '#c9b890' },
    bands: [{ y0: 0.5, y1: 12.2, c: tan, s0: 2.6, s1: 2.9 }, { y0: 0.5, y1: 12.2, c: tan, s0: 4.6, s1: 4.9 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.7, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[1.6, 3.8].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 0.4, s1: 5.4, y, d: 0.9, rail: '#7d8386', edge: '#ecebe6' })),
  });
  // ---- Jacinto 69 (east front, s from the south) ----
  const sal = '#e8a07a';
  house(cb, {
    a: [-114.9, 306.3], b: [-116.7, 300.1], ring: [[-114.9, 306.3], [-116.7, 300.1], [-127.4, 303.0], [-129.4, 303.5], [-127.8, 309.0], [-127.3, 308.8], [-122.1, 308.0]],
    eave: 7.4, wall: W, plinth: { y: 0.6, c: sal },
    bands: [{ y0: 0, y1: 7.4, c: '#e8c040', s0: 0, s1: 0.35 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: sal, w: 0.22 }, shutter: 0.95 },
      { kind: 'win', s: 4.2, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: { c: sal, w: 0.22 } },
      { kind: 'door', s: 5.9, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.0, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.2, h: 1.2, col: '#efefea', frame: { c: sal, w: 0.2 }, shutter: 0.6 })),
    ],
  });
  // ---- António Passos 15 (east front, s from the south) ----
  const h15 = house(cb, {
    a: [-74.4, 321.0], b: [-76.0, 314.9], ring: [[-74.4, 321.0], [-76.0, 314.9], [-89.7, 318.0], [-88.0, 324.3]],
    eave: 3.6, parapet: 4.2, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.9, c: '#ecd0c4' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'win', s: 5.2, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.box(pierce, h15.F, 0.3, 6.0, 0, 0.12, h15.g + 3.75, h15.g + 4.15);
  // ---- w289703532 (east front, s from the south) ----
  const pch = '#f0b894';
  house(cb, {
    a: [-7.4, 333.1], b: [-10.8, 320.5], ring: [[-7.4, 333.1], [-10.8, 320.5], [-33.3, 326.5], [-30.0, 338.9], [-15.3, 335.1]],
    eave: 8.0, wall: W, plinth: { y: 0.6, c: '#d8d4ca', stone: true },
    bands: [{ y0: 3.4, y1: 8.0, c: pch, s0: 5.0, s1: 13.0 }, { y0: 0.6, y1: 3.4, c: pch, s0: 7.0, s1: 9.8 }],
    openings: [
      { kind: 'door2', s: 2.4, w: 2.2, y0: 0.05, h: 2.0, col: '#2f6a4a', fill: 'iron', frame: { c: '#2f6a4a', w: 0.06 } },
      { kind: 'win', s: 8.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 11.2, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[2.4, 6.6, 10.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 4.6, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
}

const mod: RefModule = {
  name: 'green-tiles-ramirez-portico',
  ids: [376995228, 376995230, 376995232, 376995236, 376995294, 376217313, 376977559, 376222513, 376217301, 376222524, 377303037, 377307034, 289703532],
  build,
};
export default mod;

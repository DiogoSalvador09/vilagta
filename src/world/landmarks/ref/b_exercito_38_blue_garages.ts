// Rua do Exército 38 (blue garages) and prédios w376222506 / w376998972, the Arriaga prédios w376064946 / w376064968 /
// w376064969, the Teófilo Braga prédio w376977578, Rua João de Deus 15 / 50 and prédio w377302990, Rua Jacinto José de
// Andrade 47 and Rua Almirante Cândido dos Reis 3, from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - Exército 38 (376254785), south front (s from the west): white with stone pilasters: the blue door, two blue garage
//    doors under transom lights; small windows above.
//  - w376222506, west front (s from the north): cream over crazy-paving stone: the white door "62", a white louvred
//    window; the railed balcony above.
//  - w376998972, east front (s from the south): cream with grey pilasters over grey: casements, the entrance in a grey
//    frame; green-railed balconies above.
//  - w376064946, east front (s from the south): white over an arcade of round arches; green X-railed balconies above.
//  - w376064968, east front (s from the south): white under a parapet with round holes: the white garage door "17", a
//    casement in a stone frame. w376064969, east front (s from the south): green pebble-dash: the brown double door, a
//    white casement.
//  - w376977578, north front (s from the east): grey granite cladding: shop windows either side of the brown glazed door
//    under a white overhang; white floors above.
//  - João de Deus 15 (377271869), east front (s from the south): big cream stone tiles below with a blue azulejo panel
//    over the entrance, roller windows; pink side panels and white floors above.
//  - w377302989, south front (s from the west): white over a cream stone dado with small vents: a tall window in a stone
//    frame with an iron guard, a small window, the dark green door.
//  - Jacinto 47 (377271856), east front (s from the south): white with grey frames over grey marble: a roller window, the
//    white door "53"; pink with a green-railed balcony above.
//  - João de Deus 50 (377271862), west front (s from the north): white with grey bands and pilasters over grey marble: a
//    roller window, the grey glazed door "56", a roller window.
//  - Cândido dos Reis 3 (717516790), north front (s from the east): cream: roller windows, the white grille door behind a
//    low gate; white-railed balconies above.
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';
import * as THREE from 'three';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  // ---- Exército 38 (south front, s from the west) ----
  const bl = '#2a4aa8';
  house(cb, {
    a: [-336.6, -201.1], b: [-327.5, -203.5], ring: [[-336.6, -201.1], [-327.5, -203.5], [-328.5, -207.6], [-329.1, -210.0], [-330.0, -213.4], [-335.3, -212.0], [-339.2, -211.0], [-338.1, -206.8]],
    eave: 9.6, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    bands: [0.0, 1.5, 4.95, 8.7].map((s) => ({ y0: 0, y1: 3.2, c: '#e2dccf', s0: s, s1: s + 0.4 })),
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.4, col: '#1f3a6a', fill: 'panels', frame: wf },
      ...[3.2, 6.8].flatMap((s): Opening[] => [
        { kind: 'door2', s, w: 2.6, y0: 0.05, h: 2.3, col: bl, fill: 'panels', frame: { c: '#e2dccf', w: 0.1 } },
        { kind: 'win', s, w: 2.6, y0: 2.45, h: 0.45, col: '#c9d0d4', cols: 3, rows: 1, frame: wf },
      ]),
      ...[1.6, 4.6, 7.6].flatMap((s) => [4.2, 7.0].map((y0): Opening => ({ kind: 'win', s, w: 0.9, y0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
  });
  // ---- w376222506 (west front, s from the north) ----
  const crazy = new THREE.MeshStandardMaterial({ roughness: 0.85, map: (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a89a86'; x.lineWidth = 1.5; for (let i = 0; i < 14; i++) { x.beginPath(); const cx = (i * 23) % 64, cy = (i * 37) % 64; x.moveTo(cx, cy); x.lineTo(cx + 14, cy + 4); x.lineTo(cx + 10, cy + 16); x.lineTo(cx - 3, cy + 12); x.closePath(); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  house(cb, {
    a: [-309.6, -249.4], b: [-308.5, -245.3], ring: [[-309.6, -249.4], [-308.5, -245.3], [-297.0, -248.2], [-298.0, -252.2], [-302.7, -251.1]],
    eave: 7.0, wall: mats.plaster('#f2e6cc'), base: { y: 0.9, m: crazy, uv: 0.8 }, plinth: { y: 0.05, c: '#a89a86' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: { c: '#d8d0bc', w: 0.2 } },
      { kind: 'win', s: 3.2, w: 1.3, y0: 1.1, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#f2f2ee', w: 0.08 } },
      { kind: 'french', s: 2.2, w: 1.4, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0, s1: 4.2, y: 3.2, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // ---- w376998972 (east front, s from the south) ----
  const gr = '#2f6a4a';
  house(cb, {
    a: [-350.3, -153.9], b: [-353.7, -167.4], ring: [[-350.3, -153.9], [-353.7, -167.4], [-365.8, -164.2], [-362.3, -150.7]],
    eave: 13.0, wall: mats.plaster('#f2e2b4'), plinth: { y: 0.7, c: '#8a8e92', stone: true },
    bands: [3.4, 6.0, 8.6, 11.2].map((s) => ({ y0: 0, y1: 13.0, c: '#9a9ea0', s0: s, s1: s + 0.25 })),
    openings: [
      ...[1.8, 4.6, 9.8, 12.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: wf })),
      { kind: 'door', s: 7.3, w: 1.0, y0: 0.4, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#6a6e72', w: 0.25 } },
      ...[1.8, 4.6, 7.3, 9.8, 12.4].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.6, 6.4, 9.2].flatMap((y) => [[0.6, 3.3], [8.7, 11.1]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: gr, edge: '#f2e2b4' }))),
  });
  // ---- w376064946 (east front, s from the south): the arcade ----
  const h946 = house(cb, {
    a: [-372.8, -86.8], b: [-376.3, -99.8], ring: [[-372.8, -86.8], [-376.3, -99.8], [-388.2, -96.9], [-389.1, -96.6], [-385.5, -83.3]],
    eave: 12.6, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      ...[2.0, 5.4, 8.8, 12.0].map((s): Opening => ({ kind: 'door', s, w: 2.8, y0: 0.05, h: 2.4, col: '#2e3032', fill: 'panels', frame: 'none', arch: 0.6 })),
      ...[2.0, 5.4, 8.8, 12.0].flatMap((s) => [3.8, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.6, 6.6, 9.4].flatMap((y) => [2.0, 5.4, 8.8, 12.0].map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.8, rail: '#2f5a4a', edge: '#ecebe6' }))),
  });
  for (const y of [3.6, 6.6, 9.4]) for (const s of [2.0, 5.4, 8.8, 12.0]) for (const k of [0, 1]) { const x = new THREE.BoxGeometry(2.6, 0.05, 0.05); x.rotateZ(k ? 0.34 : -0.34); cb.geo(paintMat('#2f5a4a', 0.6, 0), x, h946.F, s, 0.82, h946.g + y + 0.55); }
  // ---- w376064968 / w376064969 (east fronts, s from the south) ----
  const h968 = house(cb, {
    a: [-385.9, 1.3], b: [-387.3, -3.7], ring: [[-385.9, 1.3], [-387.3, -3.7], [-393.5, -2.2], [-400.3, -0.4], [-399.1, 4.7]],
    eave: 3.6, parapet: 4.4, wall: W, plinth: { y: 0.4, c: '#e2dccf', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'door2', s: 1.5, w: 2.4, y0: 0.05, h: 2.6, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.0, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: sf },
    ],
  });
  for (let s = 0.4; s < h968.L - 0.2; s += 0.5) cb.geo(paintMat('#3a3c3e', 0.8, 0), new THREE.CircleGeometry(0.06, 10), h968.F, s, -0.17, h968.g + 4.05);
  house(cb, {
    a: [-387.3, -3.7], b: [-388.8, -9.4], ring: [[-387.3, -3.7], [-388.8, -9.4], [-394.9, -7.8], [-393.5, -2.2]],
    eave: 4.2, wall: mats.weathered('#b0c098'), wallUV: 2, plinth: { y: 0.3, c: '#8a9478' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door2', s: 1.8, w: 1.2, y0: 0.05, h: 2.3, col: '#6a4228', fill: 'panels', frame: { c: '#e8e4dc', w: 0.14 } },
      { kind: 'win', s: 4.4, w: 1.2, y0: 0.9, h: 1.4, col: '#e8e4dc', cols: 2, rows: 3, frame: { c: '#e8e4dc', w: 0.14 } },
    ],
  });
  // ---- w376977578 (north front, s from the east) ----
  const h578 = house(cb, {
    a: [-380.7, 17.6], b: [-393.3, 20.5], ring: [[-380.7, 17.6], [-393.3, 20.5], [-392.3, 24.3], [-392.0, 25.7], [-391.2, 25.5], [-379.5, 22.7]],
    eave: 12.8, wall: W, base: { y: 3.0, m: mats.tiles('#8a8a8c', 0.5) }, plinth: { y: 0.05, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 3.6, w: 2.0, y0: 0.4, h: 2.3, col: '#5a6a9a', cols: 1, rows: 1, frame: dk },
      { kind: 'door2', s: 6.4, w: 1.6, y0: 0.05, h: 2.6, col: '#4a2e20', fill: 'glass', cols: 2, rows: 3, frame: { c: '#3a2418', w: 0.08 } },
      { kind: 'win', s: 9.2, w: 2.2, y0: 0.4, h: 2.3, col: '#e8eaea', cols: 1, rows: 1, frame: dk },
      ...[2.0, 5.2, 8.4, 11.4].flatMap((s) => [4.0, 6.9, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h578.F, 0, h578.L, 0, 1.0, h578.g + 3.0, h578.g + 3.3);
  // ---- João de Deus 15 (east front, s from the south) ----
  const h15 = house(cb, {
    a: [-134.1, 368.6], b: [-138.0, 353.5], ring: [[-134.1, 368.6], [-138.0, 353.5], [-149.3, 356.4], [-146.1, 368.5], [-145.2, 368.4], [-144.5, 371.2]],
    eave: 15.4, wall: W, base: { y: 3.0, m: mats.tiles('#ece0c8', 0.9) }, plinth: { y: 0.05, c: '#c8bca4' },
    bands: [{ y0: 3.0, y1: 15.4, c: '#f0b8a0', s0: 0, s1: 3.0 }, { y0: 3.0, y1: 15.4, c: '#f0b8a0', s0: 12.6, s1: 15.6 }],
    openings: [
      ...[3.6, 6.6, 11.6, 13.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 })),
      { kind: 'door', s: 9.2, w: 0.9, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: '#2f6a4a', w: 0.08 } },
      ...[1.6, 4.6, 7.6, 10.6, 13.8].flatMap((s) => [3.9, 6.8, 9.7, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  const az = mats.azulejo('#2f4f9f', '#8fa8d8');
  cb.b.setUV(az, 0.3);
  cb.box(az, h15.F, 8.4, 10.0, 0, 0.03, h15.g + 2.75, h15.g + 3.25);
  // ---- w377302989 (south front, s from the west; w377302990 behind it is a plain volume) ----
  const r2990: P[] = [[-186.1, 350.8], [-171.6, 347.1], [-171.6, 346.9], [-172.0, 345.3], [-175.6, 346.2], [-176.6, 342.6], [-187.4, 345.4]];
  cb.mass(paintMat('#f4f2ec', 0.9, 0), insetRing(r2990, 0.2), cb.ground(r2990[0]) - 0.5, cb.ground(r2990[0]) + 3.2);
  const h990 = house(cb, {
    a: [-184.7, 356.2], b: [-170.1, 352.6], ring: [[-184.7, 356.2], [-170.1, 352.6], [-171.6, 347.1], [-186.1, 350.8]],
    eave: 5.0, wall: W, plinth: { y: 0.6, c: '#e8dcc0', stone: true },
    openings: [
      { kind: 'win', s: 5.2, w: 1.5, y0: 0.8, h: 1.9, col: '#efefea', cols: 2, rows: 3, frame: sf },
      { kind: 'win', s: 8.4, w: 0.6, y0: 2.2, h: 0.8, col: '#efefea', frame: sf },
      { kind: 'door', s: 11.0, w: 0.85, y0: 0.05, h: 2.3, col: '#1f4a3a', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.0, 7.0, 9.8].map((s): Opening => ({ kind: 'win', s, w: 0.4, y0: 0.15, h: 0.3, col: '#3a3c3e', fill: 'iron', frame: wf })),
    ],
  });
  cb.box(paintMat('#1d1e20', 0.5, 0.3), h990.F, 4.5, 5.9, 0.04, 0.07, h990.g + 0.8, h990.g + 1.4);
  // ---- Jacinto 47 (east front, s from the south) ----
  const gf2 = { c: '#7a7e82', w: 0.25 };
  house(cb, {
    a: [-94.0, 382.3], b: [-96.1, 374.7], ring: [[-94.0, 382.3], [-96.1, 374.7], [-106.0, 377.1], [-104.1, 384.7]],
    eave: 7.2, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    bands: [{ y0: 3.0, y1: 7.2, c: '#f0b8a8', s0: 0.6, s1: 4.2 }],
    openings: [
      { kind: 'win', s: 2.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: gf2, shutter: 0.9 },
      { kind: 'door', s: 5.2, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: gf2 },
      { kind: 'win', s: 7.2, w: 0.6, y0: 1.2, h: 0.9, col: '#efefea', frame: wf },
      { kind: 'french', s: 2.4, w: 1.3, y0: 3.7, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.8, s1: 4.0, y: 3.5, d: 0.8, rail: '#2f6a4a', edge: '#ecebe6' }],
  });
  // ---- João de Deus 50 (west front, s from the north) ----
  house(cb, {
    a: [-123.2, 374.2], b: [-121.3, 380.9], ring: [[-123.2, 374.2], [-121.3, 380.9], [-111.1, 378.4], [-112.1, 374.8], [-113.7, 375.2], [-114.5, 372.0]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.7, c: '#8a8e92', stone: true }, cornice: '#9a9ea0',
    bands: [{ y0: 3.0, y1: 3.8, c: '#9a9ea0' }, { y0: 0, y1: 3.0, c: '#9a9ea0', s0: 2.3, s1: 4.3 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.3 },
      { kind: 'door', s: 3.3, w: 0.85, y0: 0.05, h: 2.4, col: '#9aa0a4', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 5.6, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.3 },
    ],
  });
  // ---- Cândido dos Reis 3 (north front, s from the east) ----
  const h3 = house(cb, {
    a: [32.8, 383.0], b: [14.7, 387.9], ring: [[32.8, 383.0], [14.7, 387.9], [18.5, 401.7], [36.6, 396.8]],
    eave: 15.4, wall: mats.plaster('#f0e0b8'), base: { y: 3.0, m: W }, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      ...[2.4, 5.8, 9.2, 10.6, 16.8].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 13.8, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[2.0, 5.4, 8.8, 12.2, 15.6].flatMap((s) => [3.8, 6.7, 9.6, 12.5].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.6, 6.5, 9.4, 12.3].map((y) => ({ s0: 0.6, s1: 17.6, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#f2f2ee', 0.6, 0.1), h3.F, 13.0, 14.6, 0.9, 1.0, h3.g, h3.g + 1.0);
}

const mod: RefModule = {
  name: 'exercito-38-blue-garages',
  ids: [376254785, 376222506, 376998972, 376064946, 376064968, 376064969, 376977578, 377271869, 377302990, 377302989, 377271856, 377271862, 717516790],
  build,
};
export default mod;

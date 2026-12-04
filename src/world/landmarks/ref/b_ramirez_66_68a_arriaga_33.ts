// Rua Conselheiro Frederico Ramirez 66 / 68-A, Rua Doutor Manuel d'Arriaga 33 and prédios w376995278 / w376222536,
// Rua do Exército 6 and prédios w376080714 / w376080721 / w376222538, Rua Dom Pedro V 14-A, Rua Dr. António Passos 27,
// Rua Jacinto José de Andrade 62 and Avenida da República 53, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Ramirez 66 (376995185): the Casa Li shop windows under its white awning and a pink balcony band (south front, s
//    from the west); grey granite with a roller-shuttered shop window and the glazed entrance on its west wing.
//  - Ramirez 68-A (376995201), south front: the "Inst. de Beleza" salon's glass door in granite under a white awning.
//  - Arriaga 33 (376995202), north front (s from the east): two brown roller garage doors between marble piers, the
//    glazed door "33"; a yellow solid balcony, a porthole and a railed window above.
//  - w376995278, east front (s from the south): cream: grey roller windows; upstairs windows with green bar guards in
//    projecting frames.
//  - w376222536, west front (s from the north): a cream Art Deco single storey under a stepped grooved parapet: the
//    white grille door, a casement.
//  - w376080714, west front (s from the north): white with cream strips: roller windows round the brown glazed double
//    door in a stepped marble surround; a projecting cream band, a black-railed balcony.
//  - Exército 6 (376092904), east front (s from the south): cream over grey: windows behind brown louvres under a
//    projecting slab.
//  - w376222538: a building site: a bare concrete frame behind green mesh.
//  - w376080721, east front (s from the south): white single storey: the open door, a brown louvred window.
//  - Dom Pedro V 14-A (292040870): a piece in Dom Pedro V 14's front (its door is drawn there); its mass here.
//  - António Passos 27 (377307038), east front (s from the south): white over marble: the white garage double door,
//    the white grille door; a grey balcony band with a black rail.
//  - Jacinto 62 (377307025), west front (s from the north): cream over a red-brown plinth under a tiled eave: the dark
//    grey door, a roller window.
//  - República 53 (285870785), south front: a weathered wall covered in faded bubble-letter graffiti.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22';
  const gran = paintMat('#7d7a78', 0.4, 0.1);
  // ---- Ramirez 66 (south front of the Casa Li shop; the west wing) ----
  const r185: P[] = [[-296.6, -24.1], [-297.2, -23.9], [-298.4, -28.9], [-297.1, -29.2], [-298.4, -34.2], [-309.1, -31.5], [-309.6, -33.5], [-296.2, -36.8], [-295.5, -37.0], [-294.9, -34.4], [-290.3, -35.6], [-289.8, -33.8], [-285.4, -16.9], [-290.8, -15.5], [-291.7, -18.9], [-294.4, -18.2], [-293.5, -14.8], [-294.1, -14.6]];
  const s66 = house(cb, {
    a: [-290.8, -15.5], b: [-285.4, -16.9], ring: r185, mass: false, eave: 15.0, wall: W, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 2.7, w: 4.6, y0: 0.2, h: 2.4, col: '#8e9ca6', cols: 3, rows: 1, frame: { c: '#2c2e30', w: 0.05 } },
      ...[1.4, 4.2].flatMap((s) => [3.8, 6.6, 9.4, 12.2].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f2ee', 0.8, 0), s66.F, 0, s66.L, 0, 1.2, s66.g + 2.7, s66.g + 2.85);
  cb.box(paintMat('#d8888a', 0.8, 0), s66.F, 0, s66.L, 0, 1.0, s66.g + 3.2, s66.g + 4.2);
  const w66 = house(cb, {
    a: [-309.1, -31.5], b: [-298.4, -34.2], ring: r185, mass: false, eave: 15.0, wall: W, base: { y: 3.0, m: mats.tiles('#7d7a78', 0.6) }, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 2.2, w: 2.8, y0: 0.4, h: 2.2, col: '#e8eaea', fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } },
      { kind: 'door', s: 5.4, w: 1.0, y0: 0.05, h: 2.6, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 3, frame: { c: '#1d1e20', w: 0.05 } },
      ...[2.0, 5.0, 8.0].flatMap((s) => [3.8, 6.6, 9.4, 12.2].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r185, 0.3), w66.g - 0.5, w66.g + 15.0);
  // ---- Ramirez 68-A (south front) ----
  const h68 = house(cb, {
    a: [-297.2, -13.9], b: [-294.8, -14.5], ring: [[-297.2, -13.9], [-294.8, -14.5], [-295.7, -17.8], [-298.2, -17.2]],
    eave: 11.0, wall: W, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'door', s: 1.25, w: 1.1, y0: 0.05, h: 2.5, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.06 } },
      ...[3.8, 6.6].map((y0): Opening => ({ kind: 'win', s: 1.25, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(gran, h68.F, 0, 0.5, -0.02, 0.06, h68.g, h68.g + 2.9);
  cb.box(gran, h68.F, 2.0, h68.L, -0.02, 0.06, h68.g, h68.g + 2.9);
  cb.box(paintMat('#f4f2ee', 0.8, 0), h68.F, 0, h68.L, 0, 1.2, h68.g + 2.7, h68.g + 2.85);
  cb.plane(textTex(128, 24, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 128, 24); x.fillStyle = '#2c2e30'; x.font = 'bold 14px serif'; x.fillText('INST. DE BELEZA', 6, 17); }), h68.F, 1.25, 1.22, h68.g + 2.55, 2.4, 0.42);
  cb.box(paintMat('#1f2a4a', 0.6, 0.2), h68.F, 0, h68.L, 0, 1.0, h68.g + 3.2, h68.g + 3.3);
  // ---- Arriaga 33 (north front, s from the east) ----
  const h33 = house(cb, {
    a: [-286.2, -72.2], b: [-296.1, -69.6], ring: [[-286.2, -72.2], [-296.1, -69.6], [-295.2, -66.3], [-298.4, -65.5], [-299.3, -68.7], [-300.4, -68.4], [-297.1, -56.3], [-290.0, -58.1], [-289.7, -56.8], [-283.7, -58.3], [-283.8, -59.0], [-282.7, -59.3], [-284.6, -66.4]],
    eave: 11.0, wall: W, plinth: { y: 0.1, c: '#8a8e92' },
    openings: [
      ...[2.4, 5.6].map((s): Opening => ({ kind: 'door2', s, w: 2.4, y0: 0.05, h: 2.6, col: '#8a5a2a', fill: 'louvres', frame: { c: '#6a7076', w: 0.06 } })),
      { kind: 'door', s: 8.4, w: 0.9, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 2, rows: 4, frame: { c: '#9a9ea0', w: 0.16 } },
      { kind: 'win', s: 1.6, w: 1.2, y0: 3.8, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'french', s: 5.5, w: 1.1, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 },
      ...[1.6, 5.5].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 6.8, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0.8, s1: 2.6, y: 3.6, d: 0.5, rail: '#6a3e24', edge: '#ecebe6' }, { s0: 4.4, s1: 6.6, y: 3.3, d: 0.9, rail: '#e0a840', edge: '#e0a840', front: '#e0a840', solid: 1.0 }],
  });
  for (const s of [0.9, 4.0, 7.2]) cb.box(paintMat('#a9adb0', 0.5, 0.1), h33.F, s - 0.2, s + 0.2, -0.02, 0.06, h33.g, h33.g + 2.8);
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.4, 0.08, 6, 20), h33.F, 8.4, 0.03, h33.g + 4.4);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#c9d8e0', roughness: 0.2, metalness: 0.2 }), new THREE.CircleGeometry(0.36, 20), h33.F, 8.4, 0.0, h33.g + 4.4);
  // ---- w376995278 (east front, s from the south) ----
  const h278 = house(cb, {
    a: [-278.8, -86.8], b: [-281.7, -98.1], ring: [[-278.8, -86.8], [-281.7, -98.1], [-290.9, -95.6], [-290.6, -94.5], [-287.5, -82.2], [-280.3, -84.0], [-279.5, -84.7], [-279.1, -85.4]],
    eave: 7.0, wall: mats.plaster('#f2e8cc'), plinth: { y: 0.4, c: '#d8ccb0' },
    openings: [
      ...[1.4, 3.5, 7.0, 9.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.0, col: '#6a6e72', fill: 'louvres', frame: wf })),
      ...[1.4, 3.6, 7.0, 9.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 4.0, h: 1.2, col: '#efefea', fill: 'iron', frame: { c: '#e8d8a8', w: 0.3 } })),
    ],
  });
  for (const s of [1.4, 3.6, 7.0, 9.6]) cb.box(paintMat('#e8d8a8', 0.8, 0), h278.F, s - 0.95, s + 0.95, 0, 0.25, h278.g + 3.55, h278.g + 3.7);
  // ---- w376222536 (west front, s from the north) ----
  const h536 = house(cb, {
    a: [-279.4, -128.8], b: [-277.0, -120.2], ring: [[-279.4, -128.8], [-277.0, -120.2], [-263.2, -123.5], [-262.6, -123.7], [-264.8, -132.5], [-268.2, -131.6]],
    eave: 3.8, parapet: 4.3, wall: mats.plaster('#f2e8cc'), plinth: { y: 0.4, c: '#d8ccb0' }, cornice: '#ece2c8',
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 4.5, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.8, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  const dm = paintMat('#f2e8cc', 0.85, 0);
  cb.box(dm, h536.F, 3.0, 6.0, 0, 0.12, h536.g + 4.3, h536.g + 4.9);
  for (const s of [4.2, 4.5, 4.8]) cb.box(paintMat('#d8ccb0', 0.8, 0), h536.F, s - 0.04, s + 0.04, 0, 0.14, h536.g + 4.35, h536.g + 4.8);
  // ---- w376080714 (west front, s from the north) ----
  const mar = { c: '#d8d4ca', w: 0.4, stone: true };
  const o714: Opening[] = [
    { kind: 'win', s: 4.8, w: 1.6, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    { kind: 'door2', s: 7.0, w: 1.2, y0: 0.05, h: 2.5, col: '#3a2418', fill: 'glass', cols: 2, rows: 3, frame: mar },
    { kind: 'win', s: 9.2, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.9 },
    ...[1.8, 12.0, 15.0].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (const s of [1.8, 4.8, 9.2, 12.0, 15.0]) for (const y0 of [4.0, 6.8, 9.6]) o714.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h714 = house(cb, {
    a: [-213.9, -216.6], b: [-209.5, -200.1], ring: [[-213.9, -216.6], [-209.5, -200.1], [-196.2, -203.5], [-200.7, -220.2], [-202.1, -219.9], [-206.7, -218.6]],
    eave: 12.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 12, c: '#ecdcb0', s0: 3.6, s1: 3.9 }, { y0: 0, y1: 12, c: '#ecdcb0', s0: 10.2, s1: 10.5 }],
    openings: o714,
    balconies: [3.5, 6.3, 9.1].map((y) => ({ s0: 8.4, s1: 10.0, y, d: 0.7, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#efe2c0', 0.9, 0), h714.F, 0, 8.2, 0, 0.6, h714.g + 3.0, h714.g + 3.6);
  // ---- Exército 6 (east front, s from the south) ----
  const h6 = house(cb, {
    a: [-12.1, -291.4], b: [-15.2, -303.5], ring: [[-12.1, -291.4], [-15.2, -303.5], [-24.8, -300.8], [-24.1, -298.1], [-25.2, -297.8], [-22.7, -288.6]],
    eave: 11.6, wall: mats.plaster('#f2e8d4'), plinth: { y: 0.8, c: '#a9adb0' },
    openings: [
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: wf })),
      { kind: 'door', s: 8.6, w: 0.85, y0: 0.05, h: 2.4, col: brown, fill: 'panels', frame: wf },
      { kind: 'win', s: 11.0, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.0, 5.6, 8.6, 11.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h6.F, 0, 3.4, 0, 0.9, h6.g + 3.0, h6.g + 3.3);
  // ---- w376222538: building site (north front, s from the east) ----
  const h538 = house(cb, {
    a: [-259.6, -144.0], b: [-270.7, -141.2], ring: [[-259.6, -144.0], [-270.7, -141.2], [-268.2, -131.6], [-264.8, -132.5], [-257.2, -134.3]],
    eave: 7.0, wall: mats.weathered('#9a9690'), wallUV: 3, plinth: { y: 0.1, c: '#8a8680' }, roof: false,
    openings: [2.6, 6.0, 9.2].flatMap((s) => [0.4, 3.6].map((y0): Opening => ({ kind: 'win', s, w: 2.6, y0, h: 2.8, col: '#2c2e30', fill: 'panels', frame: 'none' }))),
  });
  const conc = paintMat('#b8b6b0', 0.95, 0);
  for (const y of [3.3, 7.0]) cb.box(conc, h538.F, 0, h538.L, -0.05, 0.3, h538.g + y - 0.3, h538.g + y);
  const mesh = new THREE.MeshStandardMaterial({ color: '#3a8a6a', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(mesh, h538.F, 0, h538.L, 1.2, 1.24, h538.g, h538.g + 2.0);
  cb.solid(h538.F, 0, h538.L, 1.15, 1.3, h538.g, h538.g + 2.0);
  // ---- w376080721 (east front, s from the south) ----
  house(cb, {
    a: [-217.8, -196.9], b: [-219.1, -202.1], ring: [[-217.8, -196.9], [-219.1, -202.1], [-226.7, -200.1], [-225.3, -194.9]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.3, col: '#2c2e30', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.8, w: 1.0, y0: 1.0, h: 1.2, col: '#6a3e24', fill: 'louvres', frame: wf },
    ],
  });
  // ---- Dom Pedro V 14-A: a piece in Dom Pedro V 14's front (its door is drawn there) ----
  const r870: P[] = [[-37.4, 292.9], [-36.7, 295.6], [-40.5, 296.5], [-41.2, 293.8]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r870, 0.3), cb.ground(r870[0]) - 0.5, cb.ground(r870[0]) + 9.4);
  // ---- António Passos 27 (east front, s from the south) ----
  house(cb, {
    a: [-84.5, 283.5], b: [-86.0, 277.6], ring: [[-84.5, 283.5], [-86.0, 277.6], [-98.7, 280.7], [-97.2, 286.6]],
    eave: 6.8, wall: W, plinth: { y: 0.7, c: '#7d858a', stone: true },
    openings: [
      { kind: 'door2', s: 1.8, w: 1.8, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'door', s: 4.2, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[1.6, 4.2].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0.1, s1: 6.0, y: 3.2, d: 0.8, rail: '#1d1e20', edge: '#7d8386', front: '#7d8386', solid: 0.3 }],
  });
  // ---- Jacinto 62 (west front, s from the north) ----
  const h62 = house(cb, {
    a: [-114.0, 276.3], b: [-111.9, 284.2], ring: [[-114.0, 276.3], [-111.9, 284.2], [-98.7, 280.7], [-100.7, 273.1]],
    eave: 3.4, wall: mats.plaster('#f2e6c8'), plinth: { y: 0.6, c: '#9a4a32' },
    openings: [
      { kind: 'door', s: 2.4, w: 0.8, y0: 0.05, h: 2.3, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  cb.box(paintMat('#b5654a', 0.8, 0), h62.F, 0, h62.L, 0, 0.35, h62.g + 3.4, h62.g + 3.6);
  // ---- República 53 (south front, s from the west) ----
  const h53 = house(cb, {
    a: [159.4, 266.3], b: [170.1, 263.4], ring: [[159.4, 266.3], [170.1, 263.4], [164.3, 242.2], [153.6, 244.5], [153.8, 245.5]],
    eave: 3.6, wall: mats.weathered('#e2ded4'), wallUV: 3, plinth: { y: 0.3, c: '#b9b6ae' }, cornice: '#c9c4b8', openings: [],
  });
  const bubble = textTex(256, 64, (x) => { x.clearRect(0, 0, 256, 64); x.strokeStyle = '#7a8a8a'; x.lineWidth = 3; x.globalAlpha = 0.7; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(20 + i * 34, 34 + (i % 2) * 6, 16, 22, 0.2 * i, 0, 7); x.stroke(); } x.fillStyle = '#e0a070'; x.globalAlpha = 0.35; x.beginPath(); x.ellipse(40, 40, 30, 18, 0, 0, 7); x.fill(); x.globalAlpha = 1; });
  cb.plane(bubble, h53.F, 5.5, 0.02, h53.g + 1.4, 10.0, 2.4, { transparent: true });
}

const mod: RefModule = {
  name: 'ramirez-66-68a-arriaga-33',
  ids: [376995185, 376995201, 376995202, 376995278, 376222536, 376080714, 376092904, 376222538, 376080721, 292040870, 377307038, 377307025, 285870785],
  build,
};
export default mod;

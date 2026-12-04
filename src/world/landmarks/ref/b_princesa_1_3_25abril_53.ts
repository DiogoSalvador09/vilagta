// Rua da Princesa 1 / 3 / 10, Rua 25 de Abril 53 / 53-A, Rua Almirante Cândido dos Reis 5, Rua Dom Pedro V 9, Rua
// Jornal do Algarve 19-A, Avenida da República 227, Rua Dr. António Passos 14, Rua Dr. José Guimarães 33 and prédios on
// Exército and Arriaga, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in photo order.
//  - Princesa 1 / 3 (285878895 with 285878916 in its front), east front (s from the south): a modern block: a
//    wood-look band at the foot and between the floors, big windows behind dark grey roller shutters, the entrance with
//    its name plate.
//  - Princesa 10 (285879832), west front (s from the north): a derelict wall, peeling: a boarded door, a boarded window,
//    tags on the bare wall beside them.
//  - 25 de Abril 53 (377307024 with 53-A 377307040 in its front), north front (s from the east): white with dark grey
//    glossy tiles: a roller window, the recessed entrance with a grey gate, the big black-framed window behind a glass
//    rail, the door 53-A; tiled panels and glass balconies above.
//  - Cândido 5 (289698524), east front (s from the south): cream, three storeys over marble: roller windows, the
//    glazed door; long white-railed balconies.
//  - Dom Pedro V 9 (289703551), east front (s from the south): white over marble: a roller window, the brown door with
//    a wrought grille light.
//  - Jornal 19-A (293322040), east front: a low white wall with meter boxes and a green iron gate.
//  - República 227 (286087801): a derelict single storey, faded red, peeling. North front (s from the east): a sprayed
//    mural, a small door. East front (s from the south): a door, a window.
//  - António Passos 14 (289703544), west front (s from the north): white over a grey plinth under a panelled cornice: a
//    louvred window, the grey glazed door, a window.
//  - w376080727, west front (s from the north): white over grey marble, a blue band: a roller window, the white door
//    "28".
//  - José Guimarães 33 (376080710), east front (s from the south): white ground floor over marble, peach and white
//    above: the gridded white door, roller windows; balconies.
//  - w376222534, west front (s from the north): bright green tiles under a balustraded parapet with pierced panels:
//    brown louvred windows and brown doors.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Princesa 1 / 3 (east front, s from the south) ----
  const woodClad = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(64, 16, (x) => { x.fillStyle = '#9a6e50'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#a67a5a'; x.fillRect(0, 0, 64, 7); x.fillStyle = '#7a5038'; x.fillRect(0, 7, 64, 1); x.fillRect(0, 15, 64, 1); x.fillRect(40, 0, 1, 7); x.fillRect(12, 8, 1, 7); })) });
  cb.b.setUV(woodClad, 0.35);
  const dk = '#4a4e52';
  const o1: Opening[] = [{ kind: 'door', s: 10.8, w: 1.1, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#1d1e20', w: 0.06 } }];
  for (let s = 2.0; s < 25.5; s += 3.2) {
    if (Math.abs(s - 10.8) > 1.6) o1.push({ kind: 'win', s, w: 2.6, y0: 0.9, h: 1.8, col: dk, fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } });
    for (const y0 of [4.2, 7.4]) o1.push({ kind: 'win', s, w: 2.6, y0, h: 1.8, col: dk, fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } });
  }
  const h1 = house(cb, {
    a: [140.7, 270.5], b: [133.8, 245.2],
    ring: [[140.7, 270.5], [133.8, 245.2], [125.7, 247.4], [124.4, 247.8], [124.5, 248.3], [126.9, 257.2], [131.2, 272.9]],
    eave: 10.2, wall: mats.plaster('#5c6064'), plinth: { y: 0.05, c: '#3a3c3e' }, openings: o1,
  });
  for (const [y0, y1] of [[0, 0.8], [3.0, 4.0], [6.2, 7.2]]) cb.box(woodClad, h1.F, 0, h1.L, -0.01, 0.05, h1.g + y0, h1.g + y1);
  cb.plane(textTex(96, 32, (x) => { x.fillStyle = '#3a3c3e'; x.fillRect(0, 0, 96, 32); x.fillStyle = '#e8e6e0'; x.fillRect(10, 12, 60, 4); }), h1.F, 9.6, 0.06, h1.g + 2.0, 0.9, 0.3);
  // ---- Princesa 10 (west front, s from the north) ----
  const h10 = house(cb, {
    a: [142.2, 241.8], b: [143.9, 248.0], ring: [[142.2, 241.8], [143.9, 248.0], [153.8, 245.5], [153.6, 244.5], [152.2, 239.3]],
    eave: 3.4, wall: mats.weathered('#e6e2d8'), wallUV: 3, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#c9c4b8',
    openings: [
      { kind: 'door', s: 1.6, w: 1.0, y0: 0.05, h: 2.3, col: '#d8d2c4', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 4.4, w: 1.0, y0: 0.9, h: 1.2, col: '#d8d2c4', fill: 'panels', frame: 'none' },
    ],
  });
  const tag = (t: string, c: string, w: number, h: number) => textTex(Math.round(w * 64), Math.round(h * 64), (x) => { x.clearRect(0, 0, w * 64, h * 64); x.strokeStyle = c; x.lineWidth = 2.5; x.font = `bold ${Math.round(h * 44)}px sans-serif`; x.strokeText(t, 4, h * 48); });
  cb.plane(tag('ROK', '#3a3c3e', 0.9, 0.5), h10.F, 2.9, 0.02, h10.g + 1.4, 0.9, 0.5, { transparent: true });
  cb.plane(tag('eS', '#c86a8a', 1.0, 0.6), h10.F, 5.7, 0.02, h10.g + 1.0, 1.0, 0.6, { transparent: true });
  // ---- 25 de Abril 53 (north front, s from the east) ----
  const glossy = mats.tiles('#4a5058', 0.25);
  const h53 = house(cb, {
    a: [-91.2, 261.6], b: [-102.9, 264.5],
    ring: [[-91.2, 261.6], [-102.9, 264.5], [-100.7, 273.1], [-89.0, 270.2]],
    eave: 14.6, wall: W, plinth: { y: 0.1, c: '#9a9ea0' },
    openings: [
      { kind: 'win', s: 5.0, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 8.0, w: 1.2, y0: 0.05, h: 2.4, col: '#6a6e72', fill: 'iron', frame: { c: '#f6f6f2', w: 0.3 } },
      { kind: 'win', s: 9.9, w: 2.0, y0: 0.6, h: 1.8, col: '#2c2e30', cols: 2, rows: 1, frame: { c: '#1d1e20', w: 0.06 } },
      { kind: 'door', s: 11.6, w: 0.8, y0: 0.05, h: 2.4, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.0, 5.0, 8.4, 10.6].flatMap((s) => [3.8, 6.6, 9.4, 12.2].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.4, col: '#3a4048', frame: wf, shutter: 0.3 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 9.4, s1: 11.8, y, d: 0.8, rail: '#c9d8e0', edge: '#ecebe6', glass: true })),
  });
  cb.b.setUV(glossy, 0.25);
  cb.box(glossy, h53.F, 0, 3.6, -0.01, 0.03, h53.g + 0.1, h53.g + 2.0);
  cb.box(glossy, h53.F, 6.4, 7.2, -0.01, 0.03, h53.g + 0.1, h53.g + 14.6);
  cb.box(glossy, h53.F, 11.0, 12.1, -0.01, 0.03, h53.g + 2.6, h53.g + 14.6);
  cb.box(paintMat('#c9d8e0', 0.1, 0.2), h53.F, 8.9, 10.9, 0.05, 0.08, h53.g + 0.6, h53.g + 1.6);
  const r40: P[] = [[-102.0, 264.3], [-101.5, 266.4], [-99.0, 265.7], [-99.5, 263.7]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r40.slice().reverse(), 0.3), h53.g - 0.5, h53.g + 14.4);
  // ---- Cândido 5 (east front, s from the south) ----
  house(cb, {
    a: [-19.4, 287.2], b: [-22.7, 275.0], ring: [[-19.4, 287.2], [-22.7, 275.0], [-29.3, 276.7], [-32.7, 277.6], [-34.2, 278.0], [-31.1, 290.3], [-27.8, 289.5]],
    eave: 11.2, wall: mats.plaster('#f2e6cc'), plinth: { y: 0.8, c: '#a9adb0', stone: true },
    openings: [
      ...[1.8, 4.0, 8.6, 11.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 6.3, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[1.8, 4.2, 6.6, 9.0, 11.2].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.6].map((y) => ({ s0: 0.3, s1: 12.3, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- Dom Pedro V 9 (east front, s from the south) ----
  house(cb, {
    a: [-53.7, 278.8], b: [-55.2, 273.1], ring: [[-53.7, 278.8], [-55.2, 273.1], [-62.3, 274.9], [-60.8, 280.6]],
    eave: 3.8, parapet: 4.1, wall: mats.weathered('#f2f0ea'), wallUV: 2.5, plinth: { y: 0.8, c: '#d8d4ca', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 2.5, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 4.8, w: 0.75, y0: 0.05, h: 2.3, col: '#4a2418', fill: 'iron', frame: wf },
    ],
  });
  // ---- Jornal 19-A (east front) ----
  const h19a = house(cb, {
    a: [106.2, 264.3], b: [105.5, 261.9], ring: [[106.2, 264.3], [105.5, 261.9], [101.7, 262.9], [102.3, 265.4]],
    eave: 2.3, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [{ kind: 'door', s: 1.4, w: 1.0, y0: 0.05, h: 2.0, col: '#2f6a4a', fill: 'iron', frame: { c: '#2f6a4a', w: 0.05 } }],
  });
  cb.box(paintMat('#ecebe6', 0.7, 0), h19a.F, 0.2, 0.7, 0, 0.12, h19a.g + 0.9, h19a.g + 1.5);
  // ---- República 227 (north front, s from the east; east front, s from the south) ----
  const r227: P[] = [[14.6, -281.5], [15.2, -279.5], [12.1, -278.6], [10.8, -283.6], [14.4, -284.5], [13.4, -288.4], [21.0, -290.4], [22.9, -283.7]];
  const red = mats.weathered('#d89a90');
  const n227 = house(cb, {
    a: [21.0, -290.4], b: [13.4, -288.4], ring: r227, mass: false, eave: 3.3, wall: red, wallUV: 2.5, plinth: { y: 0.3, c: '#b8a8a0' },
    openings: [{ kind: 'door', s: 6.6, w: 0.8, y0: 0.05, h: 2.1, col: '#6a4a3a', fill: 'panels', frame: 'none' }],
  });
  cb.plane(textTex(128, 48, (x) => { x.clearRect(0, 0, 128, 48); x.globalAlpha = 0.8; x.fillStyle = '#6aa86a'; x.beginPath(); x.ellipse(40, 26, 36, 16, 0, 0, 7); x.fill(); x.fillStyle = '#e8c860'; x.beginPath(); x.ellipse(84, 22, 30, 14, 0.3, 0, 7); x.fill(); x.globalAlpha = 1; }), n227.F, 3.4, 0.02, n227.g + 1.4, 3.6, 1.4, { transparent: true });
  house(cb, {
    a: [22.9, -283.7], b: [21.0, -290.4], ring: r227, mass: false, eave: 3.3, wall: red, wallUV: 2.5, plinth: { y: 0.3, c: '#b8a8a0' },
    openings: [
      { kind: 'door', s: 2.0, w: 0.8, y0: 0.05, h: 2.2, col: '#c89a6a', fill: 'panels', frame: { c: '#e8dcc4', w: 0.14 } },
      { kind: 'win', s: 4.6, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#e8dcc4', w: 0.14 } },
    ],
  });
  cb.mass(paintMat('#d89a90', 0.9, 0), insetRing(r227, 0.3), n227.g - 0.5, n227.g + 3.3);
  // ---- António Passos 14 (west front, s from the north) ----
  const h14 = house(cb, {
    a: [-79.4, 273.4], b: [-78.0, 279.0], ring: [[-79.4, 273.4], [-78.0, 279.0], [-71.4, 277.3], [-72.8, 271.7]],
    eave: 3.8, parapet: 4.4, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.3, col: '#9a9ea0', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.9, w: 0.6, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  for (const [s0, s1] of [[0.4, 2.6], [3.0, 5.4]]) {
    const pm = paintMat('#8a9094', 0.8, 0);
    cb.box(pm, h14.F, s0, s1, 0, 0.06, h14.g + 3.95, h14.g + 4.02);
    cb.box(pm, h14.F, s0, s1, 0, 0.06, h14.g + 4.28, h14.g + 4.35);
  }
  // ---- w376080727 (west front, s from the north) ----
  house(cb, {
    a: [-235.9, -170.4], b: [-234.5, -165.5], ring: [[-235.9, -170.4], [-234.5, -165.5], [-224.1, -168.2], [-224.8, -170.8], [-223.5, -171.2], [-224.1, -173.6], [-228.1, -172.5]],
    eave: 3.8, parapet: 4.4, wall: W, plinth: { y: 0.7, c: '#7d858a', stone: true },
    bands: [{ y0: 2.9, y1: 3.1, c: '#6a9ad8', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  // ---- José Guimarães 33 (east front, s from the south) ----
  house(cb, {
    a: [-185.8, -206.4], b: [-189.1, -218.5], ring: [[-185.8, -206.4], [-189.1, -218.5], [-197.3, -216.3], [-194.1, -204.2]],
    eave: 11.4, wall: W, base: { y: 3.0, m: W }, plinth: { y: 0.6, c: '#e2dccf', stone: true },
    bands: [{ y0: 3.0, y1: 11.4, c: '#f0c8b0', s0: 0, s1: 5.4 }],
    openings: [
      { kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 3, rows: 5, frame: wf },
      ...[4.0, 7.4, 10.4].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      ...[3.6, 7.0, 10.4].flatMap((s) => [3.8, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 }))),
    ],
    balconies: [3.6, 6.6].map((y) => ({ s0: 9.4, s1: 11.6, y, d: 0.8, rail: '#7d8386', edge: '#ecebe6' })),
  });
  // ---- w376222534 (west front, s from the north) ----
  const greenT = mats.tiles('#5ad86a', 0.2);
  const h534 = house(cb, {
    a: [-273.9, -107.6], b: [-271.7, -99.1], ring: [[-273.9, -107.6], [-271.7, -99.1], [-262.9, -101.4], [-259.1, -102.4], [-261.3, -110.8]],
    eave: 3.4, parapet: 3.6, wall: W, base: { y: 2.1, m: greenT, uv: 0.2 }, plinth: { y: 0.05, c: '#3a8a4a' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 0.9, h: 1.2, col: '#6a4a30', fill: 'louvres', frame: wf },
      { kind: 'door', s: 2.9, w: 0.8, y0: 0.05, h: 2.4, col: '#6a4a30', fill: 'glass', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 5.0, w: 1.2, y0: 0.9, h: 1.2, col: '#6a4a30', fill: 'louvres', frame: wf },
      { kind: 'door', s: 7.4, w: 0.75, y0: 0.05, h: 2.4, col: '#6a4a30', fill: 'panels', frame: wf },
    ],
  });
  cb.b.setUV(greenT, 0.2);
  const pm = paintMat('#f4f2ec', 0.8, 0);
  for (let s = 0.4; s < h534.L - 0.2; s += 0.35) cb.box(pm, h534.F, s - 0.06, s + 0.06, -0.05, 0.05, h534.g + 3.6, h534.g + 4.2);
  cb.box(pm, h534.F, 0, h534.L, -0.08, 0.08, h534.g + 4.2, h534.g + 4.35);
}

const mod: RefModule = {
  name: 'princesa-1-3-25abril-53',
  ids: [285878895, 285878916, 285879832, 377307024, 377307040, 289698524, 289703551, 293322040, 286087801, 289703544, 376080727, 376080710, 376222534],
  build,
};
export default mod;

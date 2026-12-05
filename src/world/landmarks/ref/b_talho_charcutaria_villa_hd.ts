// The "Talho e Charcutaria" shop (OSM 376995203, Comércicarnes), the white villa on Rua General Humberto Delgado
// (w1537677042), Rua do Exército 19 / 21 and prédios w376092905 / w376222517, Rua Almirante Cândido dos Reis prédios
// w376217310 / w285193131, Rua Dr. António Passos 8, Rua Jacinto José de Andrade 60, Rua Dom Pedro V 3-A and the Arriaga
// prédios w376995283 / w376995190, from Diogo's photos (Street View 2026-05), on the align.json fronts.
//  - Talho e Charcutaria, north front (s from the east): a green-framed glass shop front with the meat display under
//    its green sign; windows above.
//  - The villa (1537677042), east front (s from the south): white, two storeys: blue-framed windows and the blue door
//    up tiled steps; a pierced white balustrade on the balcony, an urn on the corner; a garden wall with blue railings
//    and gate in front.
//  - Exército 19 (377002127), north front, and 21 (376080713), west front: derelict walls, bricked-up openings and an
//    open doorway in stone frames, peeling to the brick.
//  - w376092905, west front (s from the north): white stucco under a projecting slab: windows, the dark iron door, a
//    brown louvred window.
//  - w376222517, south front (s from the west): brown brick tiles below: a green door, the grey double door, the white
//    grille door under a transom; an orange band and a balcony with pierced white panels above.
//  - w376217310, west front (s from the north): cream over a grey dado with a grey band: the grey iron door, a roller
//    window in a grey frame.
//  - w285193131, south front (s from the west): white over a pale green dado, gridded casements, the entrance; green
//    iron balconies above (as Cândido 12).
//  - António Passos 8 (289703541), west front: a derelict ochre wall: the wood plank door under an arched stone frame.
//  - Jacinto 60 (377307026), west front (s from the north): grey checker tiles under a white cornice: the white door, a
//    window.
//  - Dom Pedro V 3-A (292040872), east front: white: the glazed door; windows above.
//  - w376995283, east front (s from the south): cream: the wide white sectional garage door.
//  - w376995190, west front (s from the north): white: the wide galvanised folding door, the green door in a green bay.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Talho e Charcutaria (north front, s from the east) ----
  const lg = '#8ad040';
  const ht = house(cb, {
    a: [-296.1, -69.6], b: [-299.3, -68.7], ring: [[-296.1, -69.6], [-299.3, -68.7], [-298.4, -65.5], [-295.2, -66.3]],
    eave: 11.4, wall: W, plinth: { y: 0.1, c: '#8a8e92' },
    openings: [
      { kind: 'win', s: 1.7, w: 2.6, y0: 0.2, h: 2.4, col: '#9aa8a0', cols: 2, rows: 1, frame: { c: lg, w: 0.12 } },
      ...[3.8, 6.6, 9.2].map((y0): Opening => ({ kind: 'win', s: 1.7, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.plane(textTex(512, 112, (x) => {
    x.fillStyle = '#101510'; x.fillRect(0, 0, 512, 112); x.strokeStyle = '#3a4a3a'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 108);
    x.fillStyle = lg; x.font = 'bold italic 34px Georgia, serif'; x.fillText('cm', 12, 62); x.fillText('cm', 452, 62);
    x.font = 'bold 44px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Talho e Charcutaria', 256, 58);
    x.font = '20px Arial, sans-serif'; x.fillText('tel: 281 542 476 • comercicarnes@gmail.com', 256, 92);
  }), ht.F, 1.65, 0.08, ht.g + 2.95, 3.3, 0.72);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#5fb52e'; x.beginPath(); x.ellipse(64, 32, 62, 30, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('comérci', 64, 30); x.fillText('carnes', 64, 48); }), ht.F, 1.65, 0.1, ht.g + 3.6, 0.9, 0.45, { transparent: true });
  cb.plane(textTex(32, 48, (x) => { x.fillStyle = '#e8eaea'; x.fillRect(0, 0, 32, 48); x.fillStyle = '#c03a2a'; for (let i = 0; i < 6; i++) x.fillRect(4 + (i % 2) * 14, 4 + Math.floor(i / 2) * 14, 11, 11); }), ht.F, 2.6, 0.03, ht.g + 1.4, 0.5, 0.8);
  // ---- the white villa on Humberto Delgado (east front, s from the south) ----
  const blu = '#1f3a9a', bf = { c: blu, w: 0.1 };
  const hv = house(cb, {
    a: [-251.7, 160.5], b: [-254.5, 148.2], ring: [[-251.7, 160.5], [-254.5, 148.2], [-267.8, 151.2], [-265.0, 163.5]],
    eave: 7.6, parapet: 8.3, wall: W, plinth: { y: 0.6, c: '#e2ddd2', stone: true }, cornice: '#f2f2ee',
    openings: [
      ...[2.0, 4.2, 9.6, 11.4].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.2, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: bf })),
      { kind: 'door2', s: 7.0, w: 1.2, y0: 0.6, h: 2.4, col: blu, fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.16 } },
      ...[2.0, 4.2, 7.0, 9.6, 11.4].map((s): Opening => ({ kind: 'french', s, w: 0.9, y0: 4.4, h: 2.2, col: '#efefea', cols: 2, rows: 3, frame: bf })),
    ],
  });
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 10, 4); x.clearRect(3, 9, 4, 4); x.clearRect(9, 9, 4, 4); })) });
  cb.b.setUV(pierce, 0.3);
  cb.box(paintMat('#f2f2ee', 0.8, 0), hv.F, 0.6, 8.0, 0, 1.0, hv.g + 4.0, hv.g + 4.25);
  cb.box(pierce, hv.F, 0.6, 8.0, 0.94, 1.0, hv.g + 4.25, hv.g + 5.15);
  cb.solid(hv.F, 0.6, 8.0, 0, 1.0, hv.g + 4.0, hv.g + 4.25);
  cb.geo(paintMat('#f2f2ee', 0.6, 0), new THREE.SphereGeometry(0.3, 10, 8), hv.F, 8.6, 0.2, hv.g + 8.7);
  for (let i = 0; i < 3; i++) cb.box(paintMat('#e8e4da', 0.6, 0), hv.F, 6.4, 7.6, 0.2 + i * 0.3, 0.5 + i * 0.3, hv.g + 0.6 - i * 0.2, hv.g + 0.8 - i * 0.2);
  // garden wall with blue railings in front
  const rail = paintMat(blu, 0.5, 0.5);
  cb.box(paintMat('#f4f4f0', 0.9, 0), hv.F, -0.2, hv.L + 0.2, 2.0, 2.3, hv.g, hv.g + 0.9);
  cb.solid(hv.F, -0.2, hv.L + 0.2, 2.0, 2.3, hv.g, hv.g + 1.9);
  for (let s = 0.0; s < hv.L + 0.1; s += 0.14) cb.box(rail, hv.F, s - 0.015, s + 0.015, 2.13, 2.17, hv.g + 0.9, hv.g + 1.95);
  cb.box(rail, hv.F, -0.2, hv.L + 0.2, 2.11, 2.19, hv.g + 1.9, hv.g + 1.96);
  cb.box(rail, hv.F, 5.8, 8.2, 2.12, 2.18, hv.g, hv.g + 1.9);
  // ---- Exército 19 (north front, s from the east) and 21 (west front, s from the north) ----
  const peel = mats.weathered('#ecebe6');
  house(cb, {
    a: [-204.3, -228.3], b: [-209.0, -227.1], ring: [[-204.3, -228.3], [-209.0, -227.1], [-206.7, -218.6], [-202.1, -219.9]],
    eave: 3.4, wall: peel, wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [0.9, 3.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.4, h: 1.8, col: '#b8583a', fill: 'panels', frame: { c: '#d8b880', w: 0.16, stone: true } })),
  });
  house(cb, {
    a: [-216.2, -225.1], b: [-213.9, -216.6], ring: [[-216.2, -225.1], [-213.9, -216.6], [-206.7, -218.6], [-209.0, -227.1]],
    eave: 3.4, wall: peel, wallUV: 2.5, plinth: { y: 0.3, c: '#b8a890' },
    openings: [{ kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#2c2826', fill: 'panels', frame: { c: '#d8d0bc', w: 0.2, stone: true } }],
  });
  // ---- w376092905 (west front, s from the north) ----
  const stucco = mats.weathered('#f2f2ee');
  const h905 = house(cb, {
    a: [-71.7, -303.0], b: [-68.1, -288.4], ring: [[-71.7, -303.0], [-68.1, -288.4], [-57.4, -291.3], [-61.1, -305.8]],
    eave: 12.0, wall: stucco, wallUV: 1.5, plinth: { y: 0.4, c: '#d8d6cf' },
    openings: [
      ...[2.4, 5.0, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 8.0, w: 0.9, y0: 0.05, h: 2.4, col: '#1d1e20', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12 } },
      { kind: 'win', s: 10.6, w: 1.2, y0: 1.0, h: 1.0, col: '#4a3a2a', fill: 'louvres', frame: wf },
      ...[2.4, 5.6, 8.6, 11.6].flatMap((s) => [4.0, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h905.F, 0, h905.L, 0, 0.9, h905.g + 3.0, h905.g + 3.3);
  // ---- w376222517 (south front, s from the west) ----
  const brickT = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#a8583a'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#8a4428'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brickT, 0.3);
  const h517 = house(cb, {
    a: [-259.1, -152.1], b: [-250.3, -154.5], ring: [[-259.1, -152.1], [-250.3, -154.5], [-251.3, -158.5], [-252.2, -161.7], [-254.2, -169.3], [-258.4, -168.2], [-257.3, -164.1], [-262.0, -162.8]],
    eave: 7.6, wall: mats.plaster('#f2e8cc'), base: { y: 3.0, m: brickT, uv: 0.3 }, plinth: { y: 0.1, c: '#6a4a3a' },
    openings: [
      { kind: 'door', s: 0.6, w: 0.75, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'panels', frame: wf },
      { kind: 'door2', s: 2.6, w: 2.0, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 4.8, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 4.8, w: 0.8, y0: 2.4, h: 0.45, col: '#efefea', frame: wf },
      ...[2.0, 5.0, 7.8].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#c87a4a', 0.8, 0), h517.F, 0, 6.4, 0, 0.9, h517.g + 3.0, h517.g + 3.3);
  cb.box(pierce, h517.F, 0.8, 6.0, 0.84, 0.9, h517.g + 3.3, h517.g + 4.2);
  cb.solid(h517.F, 0, 6.4, 0, 0.9, h517.g + 3.0, h517.g + 3.3);
  // ---- w376217310 (west front, s from the north) ----
  const gy = '#7d858a';
  house(cb, {
    a: [-160.7, -262.3], b: [-159.1, -256.5], ring: [[-160.7, -262.3], [-159.1, -256.5], [-150.3, -258.7], [-150.9, -260.8], [-150.6, -261.1], [-150.3, -261.5], [-150.1, -261.9], [-150.9, -264.7]],
    eave: 6.6, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.6, c: gy }, bands: [{ y0: 3.0, y1: 3.2, c: gy, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.4, col: '#7d8386', fill: 'iron', frame: { c: gy, w: 0.1 } },
      { kind: 'win', s: 3.8, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: gy, w: 0.2 }, shutter: 0.9 },
      ...[1.4, 3.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- w285193131 (south front, s from the west) ----
  const o131: Opening[] = [{ kind: 'door', s: 8.2, w: 1.0, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf }];
  for (const s of [2.0, 5.2, 11.2, 14.4, 17.6, 20.4]) {
    o131.push({ kind: 'win', s, w: 1.6, y0: 0.9, h: 1.4, col: '#efefea', cols: 3, rows: 2, frame: wf });
    for (const y0 of [3.6, 6.6]) o131.push({ kind: 'french', s, w: 1.2, y0, h: 2.2, col: '#efefea', cols: 2, rows: 3, frame: wf });
  }
  house(cb, {
    a: [-5.2, 310.4], b: [16.0, 304.4], ring: [[-5.2, 310.4], [16.0, 304.4], [14.4, 298.8], [11.0, 299.8], [-6.7, 304.7]],
    eave: 10.4, wall: mats.plaster('#f2ead4'), base: { y: 3.0, m: W }, plinth: { y: 0.8, c: '#e2e8b8' }, openings: o131,
    balconies: [2.0, 5.2, 11.2, 14.4, 17.6, 20.4].flatMap((s) => [3.5, 6.5].map((y) => ({ s0: s - 0.8, s1: s + 0.8, y, d: 0.5, rail: '#2f6a4a', edge: '#ecebe6' }))),
  });
  // ---- António Passos 8 (west front, s from the north) ----
  house(cb, {
    a: [-74.1, 293.9], b: [-71.6, 303.5], ring: [[-74.1, 293.9], [-71.6, 303.5], [-60.5, 300.6], [-62.3, 293.6], [-66.1, 294.7], [-66.8, 292.0]],
    eave: 3.0, wall: mats.weathered('#d8c8a8'), wallUV: 2.5, plinth: { y: 0.5, c: '#a8a49a' },
    openings: [{ kind: 'door', s: 3.8, w: 1.0, y0: 0.05, h: 2.4, col: '#8a6a4a', fill: 'panels', frame: { c: '#e2dccc', w: 0.18, stone: true }, arch: 0.4 }],
  });
  // ---- Jacinto 60 (west front, s from the north) ----
  const check = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(16, 16, (x) => { x.fillStyle = '#d8d8d6'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#4a4c50'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); x.fillStyle = '#8a8c90'; x.fillRect(8, 0, 8, 8); })) });
  cb.b.setUV(check, 0.25);
  house(cb, {
    a: [-111.9, 284.2], b: [-110.4, 290.0], ring: [[-111.9, 284.2], [-110.4, 290.0], [-99.4, 287.2], [-97.2, 286.6], [-98.7, 280.7]],
    eave: 3.6, parapet: 3.9, wall: check, wallUV: 0.25, plinth: { y: 0.3, c: '#9a4a32' }, cornice: '#f2f2ee',
    openings: [
      { kind: 'door', s: 2.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.6, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  // ---- Dom Pedro V 3-A (east front) ----
  house(cb, {
    a: [-47.4, 301.7], b: [-48.2, 298.9], ring: [[-47.4, 301.7], [-48.2, 298.9], [-51.2, 299.7], [-50.5, 302.5]],
    eave: 10.0, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 1.45, w: 0.8, y0: 0.05, h: 2.3, col: '#e8eaea', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[3.8, 6.6].map((y0): Opening => ({ kind: 'win', s: 1.45, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- w376995283 (east front, s from the south) ----
  house(cb, {
    a: [-281.7, -98.1], b: [-282.9, -102.5], ring: [[-281.7, -98.1], [-282.9, -102.5], [-293.2, -99.8], [-292.1, -95.3], [-290.9, -95.6]],
    eave: 3.6, wall: mats.plaster('#f2e8cc'), plinth: { y: 0.4, c: '#d8ccb0' },
    openings: [{ kind: 'door2', s: 2.4, w: 3.4, y0: 0.05, h: 2.6, col: '#f2f0e8', fill: 'panels', frame: { c: '#3a3c3e', w: 0.06 } }],
  });
  // ---- w376995190 (west front, s from the north) ----
  house(cb, {
    a: [-313.9, -49.8], b: [-312.3, -43.6], ring: [[-313.9, -49.8], [-312.3, -43.6], [-299.0, -47.0], [-298.1, -47.2], [-298.4, -48.3], [-289.7, -50.4], [-291.0, -55.6], [-303.5, -52.4]],
    eave: 7.0, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    bands: [{ y0: 0, y1: 3.0, c: '#3aa85a', s0: 5.0, s1: 6.4 }],
    openings: [
      { kind: 'door2', s: 2.4, w: 3.4, y0: 0.05, h: 2.8, col: '#a8adb2', fill: 'panels', frame: { c: '#8a8e92', w: 0.06 } },
      { kind: 'door', s: 5.7, w: 0.85, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'glass', cols: 1, rows: 2, frame: { c: '#2f6a4a', w: 0.08 } },
      ...[2.4, 5.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
}

const mod: RefModule = {
  name: 'talho-charcutaria-villa-hd',
  ids: [376995203, 1537677042, 377002127, 376080713, 376092905, 376222517, 376217310, 285193131, 289703541, 377307026, 292040872, 376995283, 376995190],
  build,
};
export default mod;

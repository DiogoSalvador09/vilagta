// Rua José Barão 62, Rua de Ayamonte 1 / 3, Rua da Princesa 15 / 20 / 117, Rua Dr. José Guimarães 17 / 22, Rua
// Almirante Cândido dos Reis 158 and Rua Dr. Sousa Martins 135, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - José Barão 62 (OSM 287033930), pale green over grey marble, green frames: two windows and the white door on José
//    Barão (west front, s from the north); the white door and a window on Ayamonte (north front, s from the east),
//    a lantern on the corner; windows upstairs.
//  - Ayamonte 3 (374256601), north front (s from the east): white over pink marble: the window under its roller
//    shutter; a projecting slab upstairs.
//  - Princesa 117 / Ayamonte 1 (287033940): white over pink marble: the dark wooden door and a roller window on
//    Princesa (east front, s from the south); three roller windows on Ayamonte (north front, s from the east); windows
//    and a balconette upstairs.
//  - Princesa 20 (285878914), west front: a white garden wall under a curved gable: the big brown double door in a
//    stone frame.
//  - Princesa 15 (285240709), east front (s from the south): peeling ochre render round a brown door, then white: the
//    green double doors in a stone frame.
//  - José Guimarães 17 (281278059), east front (s from the south): white: the door and a window.
//  - José Guimarães 22 (281331096), west front (s from the north): white with beige panels and a brown tile dado,
//    azulejo panels high up: the grille door "22", the roller window, the brown door under a transom.
//  - Cândido 158 (281794260), west front (s from the north): white over a slate plinth under a scalloped eave: a door
//    in a pale-blue frame, the wooden window in a wide grey frame.
//  - Sousa Martins 135 (281803673), north front (s from the east): white over a grey plinth: a blind window outlined in
//    grey, a window in a grey frame.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const tilesEave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- José Barão 62 ----
  const ring62: [number, number][] = [[-10.7, -201.2], [-13.7, -211.6], [-9.9, -212.7], [-9.5, -211.3], [-8.1, -211.6], [-8.5, -213.0], [-5.6, -213.8], [-5.2, -212.3], [-3.9, -212.6], [-4.3, -214.2], [-3.1, -214.5], [-2.2, -210.9], [-6.0, -209.9], [-5.4, -207.6], [-4.1, -202.9]];
  const green = mats.plaster('#c8d8a0'), gfr = { c: '#2f6a4a', w: 0.08 }, mar = { y: 0.9, c: '#7d858a', stone: true };
  const w62 = house(cb, {
    a: [-13.7, -211.6], b: [-10.7, -201.2], ring: ring62, mass: false, roof: false, eave: 6.8, wall: green, plinth: mar,
    openings: [
      { kind: 'win', s: 5.3, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gfr },
      { kind: 'win', s: 7.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gfr },
      { kind: 'door', s: 9.0, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'panels', frame: gfr },
      ...[5.3, 7.2, 9.0].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gfr })),
    ],
  });
  const n62 = house(cb, {
    a: [-3.1, -214.5], b: [-13.7, -211.6], ring: ring62, mass: false, roof: false, eave: 6.8, wall: green, plinth: mar,
    openings: [
      { kind: 'door', s: 7.0, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'panels', frame: gfr },
      { kind: 'win', s: 8.8, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gfr },
      ...[3.0, 5.4, 8.8].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gfr })),
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.4, 0.24), n62.F, n62.L - 0.4, 0.45, n62.g + 3.0);
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring62, 0.3), w62.g - 0.5, w62.g + 6.8);
  // ---- Ayamonte 3 (north front, s from the east) ----
  const pink = { y: 0.9, c: '#d9b8a8', stone: true };
  const h3 = house(cb, {
    a: [0.1, -215.3], b: [-3.1, -214.5], ring: [[0.1, -215.3], [-3.1, -214.5], [-2.2, -210.9], [-1.6, -208.7], [3.2, -209.9], [2.5, -212.5], [0.9, -212.1]],
    eave: 7.0, wall: W, plinth: pink,
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.2, col: '#6a3a22', cols: 2, rows: 1, frame: { c: '#d8c8b8', w: 0.12 }, shutter: 0.5 },
      { kind: 'win', s: 1.4, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.box(mats.plaster('#f2f1ec'), h3.F, 0, h3.L, 0, 0.9, h3.g + 3.1, h3.g + 3.4);
  // ---- Princesa 117 / Ayamonte 1 ----
  const ring117: [number, number][] = [[0.1, -215.3], [2.1, -215.9], [2.5, -214.3], [3.7, -214.7], [3.4, -216.2], [8.6, -217.6], [10.2, -211.7], [6.1, -210.6], [3.2, -209.9], [2.5, -212.5], [0.9, -212.1]];
  const e117 = house(cb, {
    a: [10.2, -211.7], b: [8.6, -217.6], ring: ring117, mass: false, roof: false, eave: 8.2, wall: W, plinth: pink,
    openings: [
      { kind: 'door', s: 1.6, w: 0.8, y0: 0.05, h: 2.35, col: '#3a2a22', fill: 'panels', frame: { c: '#d8c8b8', w: 0.12 } },
      { kind: 'win', s: 4.3, w: 1.1, y0: 1.0, h: 1.2, col: '#6a3a22', cols: 2, rows: 1, frame: { c: '#d8c8b8', w: 0.12 }, shutter: 0.5 },
      { kind: 'french', s: 1.6, w: 0.8, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'win', s: 4.3, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
    balconies: [{ s0: 1.0, s1: 2.2, y: 3.35, d: 0.4, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  house(cb, {
    a: [8.6, -217.6], b: [0.1, -215.3], ring: ring117, mass: false, roof: false, eave: 8.2, wall: W, plinth: pink,
    openings: [
      ...[4.0, 5.5, 7.6].map((s): Opening => ({ kind: 'win', s, w: s === 4.0 ? 0.7 : 1.0, y0: 1.0, h: 1.2, col: '#6a3a22', cols: 2, rows: 1, frame: { c: '#d8c8b8', w: 0.12 }, shutter: 0.5 })),
      ...[1.5, 4.3, 5.6].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring117, 0.3), e117.g - 0.5, e117.g + 8.2);
  // ---- Princesa 20 (west front, s from the north) ----
  const h20 = house(cb, {
    a: [122.8, 172.7], b: [123.7, 175.9], ring: [[122.8, 172.7], [123.7, 175.9], [127.5, 174.9], [126.6, 171.7]],
    eave: 3.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [{ kind: 'door2', s: 2.0, w: 1.1, y0: 0.05, h: 2.6, col: '#6a4a32', fill: 'panels', frame: stone }],
  });
  const gab = new THREE.Shape(); gab.moveTo(0, 0); gab.lineTo(2.6, 0); gab.quadraticCurveTo(2.4, 0.5, 1.9, 0.8); gab.quadraticCurveTo(1.3, 1.2, 0.7, 0.8); gab.quadraticCurveTo(0.2, 0.5, 0, 0);
  cb.geo(W, new THREE.ExtrudeGeometry(gab, { depth: 0.25, bevelEnabled: false }), h20.F, 0.7, -0.25, h20.g + 3.0);
  // ---- Princesa 15 (east front, s from the south) ----
  const h15 = house(cb, {
    a: [117.7, 186.2], b: [115.7, 179.1], ring: [[117.7, 186.2], [115.7, 179.1], [109.4, 180.8], [111.4, 187.8]],
    eave: 3.4, wall: W, plinth: { y: 0.5, c: '#e2d6b8', stone: true },
    openings: [
      { kind: 'door2', s: 0.9, w: 1.0, y0: 0.05, h: 2.4, col: '#7a3a22', fill: 'panels', frame: { c: '#e2b14a', w: 0.14 } },
      { kind: 'door2', s: 4.2, w: 1.2, y0: 0.05, h: 2.3, col: '#1f5a3e', fill: 'panels', frame: stone },
    ],
  });
  cb.box(mats.weathered('#e8d6a8'), h15.F, 0, 2.6, -0.005, 0.01, h15.g + 0.5, h15.g + 3.4);
  // ---- José Guimarães 17 (east front, s from the south) ----
  house(cb, {
    a: [-163.5, -125.1], b: [-164.7, -129.4], ring: [[-163.5, -125.1], [-164.7, -129.4], [-171.9, -127.5], [-170.8, -123.2]],
    eave: 3.6, parapet: 4.1, wall: W, plinth: { y: 0.5, c: gr }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.9, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  // ---- José Guimarães 22 (west front, s from the north) ----
  const beige = '#e6d2a8';
  const dado = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#6a3a2a'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#8a5a4a'; x.strokeRect(0.5, 0.5, 15, 15); x.strokeRect(16.5, 16.5, 15, 15); x.strokeRect(16.5, 0.5, 15, 15); x.strokeRect(0.5, 16.5, 15, 15); })) });
  const h22 = house(cb, {
    a: [-159.4, -144.9], b: [-157.6, -138.6], ring: [[-159.4, -144.9], [-157.6, -138.6], [-151.3, -140.3], [-152.9, -146.1], [-154.8, -145.6], [-155.0, -146.2], [-155.9, -145.9]],
    eave: 5.6, wall: W, base: { y: 0.8, m: dado, uv: 0.4 }, plinth: { y: 0.05, c: '#4a2a20' },
    bands: [{ y0: 2.6, y1: 5.4, c: beige, s0: 0.8, s1: 2.3 }, { y0: 0.8, y1: 5.4, c: beige, s0: 2.6, s1: 4.0 }, { y0: 0.8, y1: 5.6, c: beige, s0: 4.6, s1: 4.75 }],
    openings: [
      { kind: 'door', s: 1.6, w: 0.8, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'iron', frame: stone },
      { kind: 'win', s: 3.3, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: stone, shutter: 0.95 },
      { kind: 'door2', s: 5.6, w: 0.9, y0: 0.05, h: 2.35, col: '#7a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.6, w: 0.9, y0: 2.5, h: 0.35, col: '#efefea', cols: 2, rows: 1, frame: wf },
    ],
  });
  cb.b.setUV(dado, 0.4);
  const azul = textTex(128, 32, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 128, 32); for (let i = 0; i < 8; i++) { x.strokeStyle = '#2f6a5a'; x.lineWidth = 3; x.beginPath(); x.arc(8 + i * 16, 16, 6, 0, 7); x.stroke(); x.fillStyle = '#c99a3c'; x.fillRect(6 + i * 16, 14, 4, 4); } });
  for (const s of [1.5, 3.3]) cb.plane(azul, h22.F, s, 0.02, h22.g + 4.9, 1.2, 0.3);
  // ---- Cândido 158 (west front, s from the north) ----
  const h158 = house(cb, {
    a: [-135.0, -167.7], b: [-134.2, -164.8], ring: [[-135.0, -167.7], [-134.2, -164.8], [-127.0, -166.7], [-124.7, -167.3], [-125.5, -170.2], [-129.1, -169.3]],
    eave: 3.3, wall: W, plinth: { y: 0.8, c: '#3f4448' }, roof: false,
    openings: [
      { kind: 'door', s: 0.55, w: 0.6, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: { c: '#8fb8e0', w: 0.12 } },
      { kind: 'win', s: 1.95, w: 0.8, y0: 1.0, h: 1.2, col: '#9a5a2a', cols: 2, rows: 2, frame: grey },
    ],
  });
  tilesEave(h158.F, h158.g, h158.L, 3.3);
  // ---- Sousa Martins 135 (north front, s from the east) ----
  const h135 = house(cb, {
    a: [-115.0, -183.5], b: [-127.0, -180.3], ring: [[-115.0, -183.5], [-127.0, -180.3], [-124.2, -170.2], [-120.4, -171.3], [-119.7, -171.4], [-121.6, -178.1], [-118.2, -179.0], [-116.5, -172.3], [-112.2, -173.5]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: gr },
    openings: [{ kind: 'win', s: 6.3, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: grey }],
  });
  for (const [s0, s1, y0, y1] of [[2.6, 2.82, 0.9, 2.3], [4.98, 5.2, 0.9, 2.3], [2.6, 5.2, 0.9, 1.12], [2.6, 5.2, 2.08, 2.3]]) cb.box(paintMat(gr, 0.7, 0), h135.F, s0, s1, -0.01, 0.03, h135.g + y0, h135.g + y1);
}

const mod: RefModule = { name: 'josebarao-62-princesa-117', ids: [287033930, 374256601, 287033940, 285878914, 285240709, 281278059, 281331096, 281794260, 281803673], build };
export default mod;

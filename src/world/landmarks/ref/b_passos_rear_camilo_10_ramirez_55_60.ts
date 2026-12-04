// The houses behind Rua Doutor António Passos (OSM prédios w377497691 / 692 / 693, Nº 24), Rua Camilo Castelo Branco 10,
// Rua Conselheiro Frederico Ramirez 55 / 60 and Rua Almirante Cândido dos Reis 137, from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - w377497691, east front (s from the south): white single storey: two windows, the white grille door.
//  - w377497692: white: the brown grille door, a window in a brown frame.
//  - w377497693: ochre render peeling and daubed with graffiti, a stepped parapet: the old wooden door, a boarded window.
//  - António Passos 24 (289693851), west front (s from the north): cream over pink marble: a white door, the window
//    behind white louvres, the grey door with a curved light in a stepped white frame.
//  - Camilo Castelo Branco 10 (373901306), west front (s from the north): a three-storey block: white-railed balconies,
//    a column of ochre concrete lattice, white slatted screens on the ground floor.
//  - Ramirez 55 (373901316), north front (s from the east): orange balcony fronts and lattice blocks over a glazed ground
//    floor, the white double door, a white bay with a barred window.
//  - Ramirez 60 (376978699), south front (s from the west): ochre with cream window surrounds over a dado of white brick
//    tiles under a slab: the glass entrance, roller windows.
//  - Cândido 137 (281803683), east front (s from the south): cream, two storeys: windows behind brown louvres, the
//    brown double door, an iron balcony. (The azulejo front beside it in the photo is Ayamonte 20's east side.)
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- w377497691 / 692 / 693 (east fronts, s from the south) ----
  house(cb, {
    a: [-104.7, 213.6], b: [-106.0, 208.6], ring: [[-104.7, 213.6], [-106.0, 208.6], [-118.5, 211.9], [-117.2, 216.8], [-111.8, 215.4]],
    eave: 3.4, parapet: 3.8, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.6, y0: 1.0, h: 1.1, col: '#5a3a2a', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 2.6, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#d8d6cf', w: 0.14, stone: true } },
      { kind: 'door', s: 4.2, w: 0.75, y0: 0.05, h: 2.3, col: '#d9dcda', fill: 'iron', frame: { c: '#d8d6cf', w: 0.14, stone: true } },
    ],
  });
  house(cb, {
    a: [-103.3, 218.5], b: [-104.7, 213.6], ring: [[-103.3, 218.5], [-104.7, 213.6], [-111.8, 215.4], [-110.4, 220.4]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.6, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.4, w: 0.8, y0: 1.0, h: 1.2, col: '#4a2e20', cols: 2, rows: 2, frame: wf },
    ],
  });
  const graff = textTex(256, 128, (x) => { x.fillStyle = '#d9a85a'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#b06a3a'; x.globalAlpha = 0.5; for (let i = 0; i < 30; i++) x.fillRect((i * 37) % 256, 70 + (i * 13) % 58, 18, 8); x.globalAlpha = 1; x.strokeStyle = '#3ab0c0'; x.lineWidth = 5; x.beginPath(); x.moveTo(30, 60); x.bezierCurveTo(50, 30, 70, 90, 90, 50); x.moveTo(170, 50); x.bezierCurveTo(190, 20, 210, 80, 230, 40); x.stroke(); });
  const old = new THREE.MeshStandardMaterial({ roughness: 0.95, map: graff });
  const h693 = house(cb, {
    a: [-102.0, 223.2], b: [-103.3, 218.5], ring: [[-102.0, 223.2], [-103.3, 218.5], [-110.4, 220.4], [-109.3, 225.1], [-107.7, 224.6]],
    eave: 3.3, parapet: 4.0, wall: old, plinth: { y: 0.6, c: '#9aa0a3' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.2, col: '#7a5a3a', fill: 'panels', frame: { c: '#e2d6b8', w: 0.1 } },
      { kind: 'win', s: 2.6, w: 1.0, y0: 0.9, h: 1.2, col: '#9a948a', fill: 'panels', frame: { c: '#e2d6b8', w: 0.12 } },
    ],
  });
  for (const y of [3.5, 3.7]) cb.box(paintMat('#a9adb0', 0.7, 0), h693.F, 0.6, h693.L - 0.6, -0.01, 0.03, h693.g + y, h693.g + y + 0.06);
  // ---- António Passos 24 (west front, s from the north) ----
  house(cb, {
    a: [-91.4, 229.0], b: [-89.8, 234.8], ring: [[-91.4, 229.0], [-89.8, 234.8], [-83.5, 233.1], [-80.4, 232.3], [-81.8, 227.2], [-84.1, 227.9], [-84.3, 227.0]],
    eave: 3.3, parapet: 3.6, wall: mats.plaster('#efe2c0'), plinth: { y: 0.6, c: '#e2c4b8', stone: true },
    openings: [
      { kind: 'door', s: 0.6, w: 0.7, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 2.8, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.9, w: 1.1, y0: 0.05, h: 2.5, col: '#5c6670', fill: 'panels', frame: { c: '#f3f2ee', w: 0.3 } },
    ],
  });
  // ---- Camilo Castelo Branco 10 (west front, s from the north) ----
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9a050'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#efd890'; x.fillRect(3, 3, 11, 11); x.fillRect(18, 18, 11, 11); x.fillStyle = '#3a3428'; x.fillRect(18, 3, 11, 11); x.fillRect(3, 18, 11, 11); })) });
  cb.b.setUV(lattice, 0.35);
  const h10 = house(cb, {
    a: [-249.5, -7.7], b: [-246.5, 4.1], ring: [[-249.5, -7.7], [-246.5, 4.1], [-233.6, 0.6], [-236.7, -11.2], [-243.2, -9.5]],
    eave: 9.6, wall: W, plinth: { y: 0.6, c: '#d6d0c2', stone: true },
    openings: [2.0, 4.0, 9.6, 11.0].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    balconies: [3.3, 6.1].flatMap((y) => [{ s0: 0.3, s1: 5.9, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' }, { s0: 8.4, s1: 11.9, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' }]),
  });
  cb.box(lattice, h10.F, 6.0, 8.3, -0.02, 0.15, h10.g + 0.6, h10.g + 9.6);
  for (const [s0, s1] of [[0.5, 5.5], [8.5, 11.7]] as const) for (let y = 0.8; y < 2.8; y += 0.18) cb.box(paintMat('#f3f2ee', 0.7, 0), h10.F, s0, s1, 0.02, 0.06, h10.g + y, h10.g + y + 0.06);
  // ---- Ramirez 55 (north front, s from the east) ----
  const orange = '#e8a04a';
  const h55 = house(cb, {
    a: [-234.4, -23.3], b: [-252.4, -18.3], ring: [[-234.4, -23.3], [-252.4, -18.3], [-249.5, -7.7], [-243.2, -9.5], [-231.5, -12.6]],
    eave: 8.8, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true },
    openings: [
      ...[2.0, 11.5, 15.0, 17.2].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'win', s: 5.6, w: 2.6, y0: 0.6, h: 1.9, col: '#cfe0d8', cols: 3, rows: 2, frame: wf },
      { kind: 'door2', s: 7.7, w: 1.0, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'win', s: 9.7, w: 1.2, y0: 1.2, h: 0.8, col: '#efefea', fill: 'iron', frame: wf },
      ...[2.0, 5.6, 9.7, 13.0, 16.5].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const y of [3.0, 5.8]) { cb.box(mats.plaster(orange), h55.F, 3.7, 7.5, 0, 0.9, h55.g + y, h55.g + y + 1.0); cb.box(lattice, h55.F, 3.7, 4.3, 0.85, 0.95, h55.g + y + 0.1, h55.g + y + 0.9); }
  // ---- Ramirez 60 (south front, s from the west) ----
  const brickT = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#f0eee8'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#cfccc4'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brickT, 0.4);
  const h60 = house(cb, {
    a: [-244.7, -29.2], b: [-235.0, -31.8], ring: [[-244.7, -29.2], [-235.0, -31.8], [-236.8, -38.7], [-237.2, -40.4], [-237.8, -40.2], [-243.8, -38.7], [-244.4, -38.5], [-244.0, -37.0], [-249.9, -35.5], [-250.1, -35.9], [-250.9, -35.7], [-250.0, -32.1], [-245.8, -33.2]],
    eave: 11.6, wall: mats.plaster('#e8c070'), base: { y: 0.8, m: brickT, uv: 0.4 }, plinth: { y: 0.05, c: '#cfccc4' },
    openings: [
      { kind: 'door', s: 4.0, w: 1.0, y0: 0.4, h: 2.3, col: '#d9dcda', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[5.9, 8.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#efe6cc', w: 0.3 }, shutter: 0.95 })),
      ...[1.8, 5.9, 8.4].flatMap((s) => [3.9, 6.7, 9.5].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: { c: '#efe6cc', w: 0.25 }, shutter: 0.6 }))),
    ],
  });
  cb.box(mats.plaster('#f3f2ee'), h60.F, 0, h60.L, 0, 1.2, h60.g + 3.0, h60.g + 3.3);
  // ---- Cândido 137 (east front, s from the south) ----
  house(cb, {
    a: [-148.7, -189.7], b: [-150.3, -195.4], ring: [[-148.7, -189.7], [-149.4, -192.3], [-152.0, -191.6], [-152.6, -194.0], [-150.1, -194.8], [-150.3, -195.4], [-158.2, -193.2], [-160.6, -192.6], [-160.4, -192.0], [-159.0, -186.8], [-157.6, -187.2]],
    eave: 7.0, wall: mats.plaster('#efe2c0'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.0, w: 0.9, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'door2', s: 4.7, w: 1.1, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.6, h: 2.0, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.4, w: 0.9, y0: 4.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.8, w: 0.9, y0: 4.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.9, s1: 2.4, y: 3.5, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: 'passos-rear-camilo-10-ramirez-55-60', ids: [377497691, 377497692, 377497693, 289693851, 373901306, 373901316, 376978699, 281803683, 281812435], build };
export default mod;

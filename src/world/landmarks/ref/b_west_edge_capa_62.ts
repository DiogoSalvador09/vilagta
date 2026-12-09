// More prédios on the west and south edges (Ramirez w376978700 / w376236588, Manuel d'Arriaga w376222528, Infante
// w376083409, Exército w287038459, António Capa w282030011 / w282030012), Rua Almirante Cândido dos Reis 170-A and Rua
// António Capa 62, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in photo order.
//  - w376978700, south front (s from the west): ochre with cream window surrounds over white brick tiles (like Ramirez
//    60): roller windows, the white gridded aluminium door.
//  - w376236588, west front (s from the north): a white single storey under a scalloped ornament: the blue-grey door,
//    a roller window.
//  - w376222528, south front (s from the west): weathered white with grey pilasters and a grey band, a stepped parapet:
//    the brown glazed door, a roller window, a brown door.
//  - w376083409, west front (s from the north): peach with terracotta panels under the windows: roller windows, a door;
//    balcony slabs above.
//  - w287038459, west front (s from the north): red-brown patterned azulejos over marble under a brown band: the window
//    behind white louvres, the grey grille door under an azulejo picture.
//  - Cândido 170-A (281810261), west front (s from the north): a peeling garden wall: a small window, a boarded brown
//    double door.
//  - w282030012, west front (s from the north): white with cobalt frames and strip: the grille door, a window.
//  - w282030011: white with a blue edge: the grey plank door.
//  - António Capa 62 (287073112), west front (s from the north): orange-brown tiles on the ground floor: the glazed
//    door, roller windows; a balcony slab with a glass rail upstairs.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const brickT = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#f0eee8'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#cfccc4'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brickT, 0.4);
  // ---- w376978700 (south front, s from the west) ----
  house(cb, {
    a: [-253.8, -26.9], b: [-244.7, -29.2], ring: [[-253.8, -26.9], [-244.7, -29.2], [-245.8, -33.2], [-250.0, -32.1], [-250.9, -35.7], [-255.9, -34.5]],
    eave: 11.4, wall: mats.plaster('#e8c070'), base: { y: 0.8, m: brickT, uv: 0.4 }, plinth: { y: 0.05, c: '#cfccc4' },
    openings: [
      ...[4.6, 7.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#efe6cc', w: 0.3 }, shutter: 0.95 })),
      { kind: 'door', s: 9.0, w: 0.75, y0: 0.4, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: wf },
      ...[1.8, 4.6, 7.4].flatMap((s) => [3.9, 6.7, 9.5].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: { c: '#efe6cc', w: 0.25 }, shutter: 0.6 }))),
    ],
  });
  // ---- w376236588 (west front, s from the north) ----
  const h588 = house(cb, {
    a: [-259.2, -46.5], b: [-257.9, -41.8], ring: [[-259.2, -46.5], [-257.9, -41.8], [-246.4, -44.7], [-244.7, -45.1], [-245.5, -48.2], [-248.5, -47.4], [-249.0, -49.1]],
    eave: 3.6, parapet: 4.3, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.3, col: '#7d8fa3', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.2, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  for (let s = 0.3; s < h588.L - 0.2; s += 0.3) cb.geo(paintMat('#e8e6e0', 0.7, 0), new THREE.CylinderGeometry(0.13, 0.13, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), h588.F, s, 0.04, h588.g + 4.05);
  // ---- w376222528 (south front, s from the west) ----
  house(cb, {
    a: [-233.5, -97.5], b: [-225.3, -99.6], ring: [[-233.5, -97.5], [-225.3, -99.6], [-227.7, -109.1], [-238.9, -106.1], [-238.1, -102.9], [-235.1, -103.7]],
    eave: 3.8, parapet: 4.6, wall: mats.weathered('#eeece4'), wallUV: 2.5, plinth: { y: 0.6, c: '#a9adb0' },
    bands: [{ y0: 0, y1: 4.6, c: '#a9adb0', s0: 0, s1: 0.4 }, { y0: 0, y1: 4.6, c: '#a9adb0', s0: 4.2, s1: 4.5 }, { y0: 2.7, y1: 2.85, c: '#a9adb0', p: 0.03 }],
    openings: [
      { kind: 'door', s: 2.5, w: 0.9, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'glass', cols: 2, rows: 3, frame: { c: '#a9adb0', w: 0.16 } },
      { kind: 'win', s: 5.4, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#a9adb0', w: 0.12 }, shutter: 0.95 },
      { kind: 'door', s: 6.9, w: 0.75, y0: 0.05, h: 2.3, col: '#5a3a22', fill: 'iron', frame: { c: '#a9adb0', w: 0.12 } },
    ],
  });
  // ---- w376083409 (west front, s from the north) ----
  const g409: Opening[] = [], u409: Opening[] = [];
  for (let s = 1.6; s < 21; s += 3.0) { g409.push({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 }); for (const y0 of [3.8, 6.6]) u409.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); }
  const h409 = house(cb, {
    a: [-228.6, -142.2], b: [-223.0, -121.7], ring: [[-228.6, -142.2], [-223.0, -121.7], [-214.6, -124.0], [-213.0, -124.4], [-218.6, -144.8]],
    eave: 9.6, wall: mats.plaster('#f0dcb8'), plinth: { y: 0.2, c: '#c9a888' },
    openings: [...g409.filter((o) => Math.abs(o.s - 19.6) > 0.1), { kind: 'door', s: 19.8, w: 0.85, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: wf }, ...u409],
  });
  for (let s = 1.6; s < 18; s += 3.0) cb.box(mats.plaster('#c87a5a'), h409.F, s - 0.75, s + 0.75, -0.005, 0.01, h409.g + 0.2, h409.g + 1.15);
  for (const y of [3.0, 5.8]) cb.box(paintMat('#f0dcb8', 0.8, 0), h409.F, 0.4, h409.L - 0.4, 0, 0.8, h409.g + y, h409.g + y + 0.2);
  // ---- w287038459 (west front, s from the north) ----
  const azul = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#f0e8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#9a6a5a'; x.lineWidth = 1.5; x.strokeRect(4, 4, 24, 24); x.beginPath(); x.moveTo(16, 4); x.lineTo(28, 16); x.lineTo(16, 28); x.lineTo(4, 16); x.closePath(); x.stroke(); })) });
  const h459 = house(cb, {
    a: [-24.8, -253.4], b: [-23.7, -249.1], ring: [[-24.8, -253.4], [-23.7, -249.1], [-13.8, -251.9], [-9.8, -253.0], [-11.1, -257.3], [-16.0, -255.9]],
    eave: 3.8, parapet: 4.2, wall: azul, wallUV: 0.3, plinth: { y: 0.7, c: '#7d858a', stone: true }, cornice: '#a8582e',
    openings: [
      { kind: 'win', s: 1.5, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.35, col: '#c9ccce', fill: 'iron', frame: { c: '#d8d6cf', w: 0.1 } },
    ],
  });
  cb.plane(textTex(32, 48, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 32, 48); x.strokeStyle = '#2f5a9a'; x.lineWidth = 2; x.strokeRect(2, 2, 28, 44); x.fillStyle = '#9a6a3a'; x.beginPath(); x.ellipse(16, 26, 7, 12, 0, 0, 7); x.fill(); }), h459.F, 3.4, 0.02, h459.g + 2.75, 0.3, 0.42);
  // ---- Cândido 170-A (west front, s from the north) ----
  house(cb, {
    a: [-147.3, -215.6], b: [-145.6, -209.6], ring: [[-147.3, -215.6], [-145.6, -209.6], [-137.1, -212.0], [-138.6, -217.2], [-138.8, -218.0], [-142.3, -217.0]],
    eave: 3.0, wall: mats.weathered('#e8e6e0'), wallUV: 2.5, plinth: { y: 0.3, c: '#b9b6ae' },
    openings: [
      { kind: 'win', s: 0.8, w: 0.5, y0: 1.0, h: 0.8, col: '#efefea', frame: { c: gr, w: 0.08 } },
      { kind: 'door2', s: 4.0, w: 1.2, y0: 0.05, h: 2.1, col: '#8a4a2a', fill: 'panels', frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
  // ---- w282030012 and w282030011 (west fronts, s from the north) ----
  const cob = '#2a5fae', cf = { c: cob, w: 0.16 };
  house(cb, {
    a: [-119.7, -233.5], b: [-118.3, -228.0], ring: [[-119.7, -233.5], [-118.3, -228.0], [-111.8, -229.6], [-111.0, -229.8], [-112.4, -235.4]],
    eave: 3.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, bands: [{ y0: 0, y1: 3.4, c: cob, s0: 5.4, s1: 5.6 }],
    openings: [
      { kind: 'door', s: 2.5, w: 0.75, y0: 0.05, h: 2.3, col: '#2c2e30', fill: 'iron', frame: cf },
      { kind: 'win', s: 4.0, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: cf },
    ],
  });
  house(cb, {
    a: [-118.3, -228.0], b: [-117.5, -225.1], ring: [[-118.3, -228.0], [-117.5, -225.1], [-111.0, -226.7], [-111.8, -229.6]],
    eave: 3.8, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, bands: [{ y0: 0, y1: 3.8, c: cob, s0: 0, s1: 0.2 }],
    openings: [{ kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.4, col: '#5c6164', fill: 'panels', frame: wf }],
  });
  // ---- António Capa 62 (west front, s from the north) ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c8783c'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#a85a2a'; x.fillRect(0, 0, 15, 15); x.fillRect(16, 16, 16, 16); })) });
  house(cb, {
    a: [-92.3, -245.1], b: [-90.4, -238.7], ring: [[-92.3, -245.1], [-90.4, -238.7], [-82.0, -241.0], [-80.2, -241.5], [-81.3, -245.4], [-79.0, -246.1], [-79.7, -248.5]],
    eave: 6.6, wall: mats.plaster('#efe6cc'), base: { y: 3.0, m: tiles, uv: 0.3 }, plinth: { y: 0.4, c: '#5f6467', stone: true },
    openings: [
      { kind: 'door', s: 1.8, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[3.4, 4.9].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 })),
      ...[2.0, 4.6].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.4, s1: 6.4, y: 3.1, d: 1.0, rail: '#c9d8e0', edge: '#e6d8b8', glass: true }],
  });
  cb.b.setUV(tiles, 0.3);
  void stone;
}

const mod: RefModule = { name: 'west-edge-capa-62', ids: [376978700, 376236588, 376222528, 376083409, 287038459, 281810261, 282030012, 282030011, 287073112], build };
export default mod;

// Rua Conselheiro Frederico Ramirez 49 / 52 and the houses and block west of it (OSM prédios w376083420, w376083418,
// w376083416), from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show.
//  - Ramirez 52 (OSM 376083421), south front (s from the west): pale yellow over a lilac plinth, a lilac corner
//    pilaster: the window with its roller shutter, the white door.
//  - The house west of it (376083420), west front (s from the north): pale yellow over a lilac plinth: a roller window,
//    a white casement window, a roller window.
//  - The next house (376083418), west front (s from the north): pale yellow over dark marble: the aluminium door with
//    its grid of panes, the window with its roller shutter; past a pilaster, the white door "12".
//  - The tall block (376083416), west fronts: clad in large beige tiles: windows with roller shutters, floor on floor.
//  - Ramirez 49 (373901320), north front (s from the east): a three-storey block, white with cream bands and pale-blue
//    trims: roller windows, light-blue balcony boxes with a dotted pattern, a strip of mosaic art up the stair, the blue
//    grille door "49" in a pale-blue frame.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), yel = mats.plaster('#efe0a4'), lilac = '#e4c0cc', wf = { c: '#ecebe6', w: 0.08 }, gf = { c: '#9aa0a3', w: 0.1 };
  // ---- Ramirez 52 (south front, s from the west) ----
  house(cb, {
    a: [-201.0, -41.2], b: [-195.7, -42.7], ring: [[-201.0, -41.2], [-195.7, -42.7], [-197.0, -47.8], [-202.4, -46.3]],
    eave: 3.6, wall: yel, plinth: { y: 0.6, c: lilac }, cornice: '#f3efe2',
    bands: [{ y0: 0, y1: 3.6, c: lilac, s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 1.8, w: 0.9, y0: 1.0, h: 1.15, col: '#efefea', frame: gf, shutter: 0.95 },
      { kind: 'door', s: 3.8, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  // ---- 376083420 (west front, s from the north) ----
  house(cb, {
    a: [-204.2, -53.6], b: [-202.4, -46.3], ring: [[-204.2, -53.6], [-202.4, -46.3], [-197.0, -47.8], [-199.0, -54.9]],
    eave: 3.6, wall: yel, plinth: { y: 0.6, c: lilac }, cornice: '#f3efe2',
    openings: [
      { kind: 'win', s: 2.6, w: 0.85, y0: 1.0, h: 1.15, col: '#efefea', frame: gf, shutter: 0.95 },
      { kind: 'win', s: 4.9, w: 1.0, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 1, frame: gf },
      { kind: 'win', s: 6.9, w: 0.85, y0: 1.0, h: 1.15, col: '#efefea', frame: gf, shutter: 0.95 },
    ],
  });
  // ---- 376083418 (west front, s from the north) ----
  house(cb, {
    a: [-206.3, -61.2], b: [-204.2, -53.6], ring: [[-206.3, -61.2], [-204.2, -53.6], [-199.0, -54.9], [-197.0, -55.4], [-197.9, -58.5], [-193.8, -59.6], [-195.0, -64.0]],
    eave: 3.6, wall: yel, plinth: { y: 0.9, c: '#4f5457', stone: true }, cornice: '#f3efe2',
    bands: [{ y0: 0, y1: 3.6, c: '#efe0a4', s0: 6.4, s1: 6.7, p: 0.06 }],
    openings: [
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.35, col: '#c9ccce', fill: 'glass', cols: 2, rows: 4, frame: { c: '#5c6164', w: 0.1 } },
      { kind: 'win', s: 4.7, w: 1.1, y0: 1.0, h: 1.15, col: '#efefea', frame: { c: '#5c6164', w: 0.1 }, shutter: 0.95 },
      { kind: 'door', s: 7.3, w: 0.75, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: wf },
    ],
  });
  // ---- the tall tiled block (west fronts, s from the north) ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#e6dccb'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d4c8b4'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, 63, 31); x.strokeRect(0.5, 32.5, 63, 31); x.strokeRect(32.5, 0.5, 0, 63); })) });
  cb.b.setUV(tiles, 1.2);
  const ring416: [number, number][] = [[-214.6, -92.1], [-209.7, -74.1], [-206.3, -61.2], [-195.0, -64.0], [-196.9, -70.9], [-194.5, -71.4], [-193.5, -67.8], [-190.2, -68.6], [-187.5, -69.3], [-188.8, -73.5], [-184.4, -74.8], [-190.9, -98.6]];
  const fl = (L: number): Opening[] => { const o: Opening[] = []; for (let s = 1.6; s < L - 0.8; s += 3.0) for (const y0 of [1.0, 4.0, 7.0, 10.0, 13.0]) o.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: { c: '#2f3a34', w: 0.05, sill: true }, shutter: 0.9 }); return o; };
  const w1 = house(cb, { a: ring416[0], b: ring416[1], ring: ring416, mass: false, roof: false, eave: 15.0, wall: tiles, wallUV: 1.2, plinth: { y: 0.3, c: '#cfc5b2' }, openings: fl(Math.hypot(4.9, 18.0)) });
  house(cb, { a: ring416[1], b: ring416[2], ring: ring416, mass: false, roof: false, eave: 15.0, wall: tiles, wallUV: 1.2, plinth: { y: 0.3, c: '#cfc5b2' }, openings: fl(Math.hypot(3.4, 12.9)) });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring416, 0.3), w1.g - 0.5, w1.g + 15.0);
  // ---- Ramirez 49 (north front, s from the east) ----
  const pb = '#a8c8e0', pbf = { c: pb, w: 0.18 };
  const ups: Opening[] = [];
  for (const s of [1.6, 4.2, 6.8, 13.0]) for (const y0 of [3.8, 6.8]) ups.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 });
  for (const y0 of [3.4, 6.4]) ups.push({ kind: 'french', s: 8.6, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 });
  const h49 = house(cb, {
    a: [-206.8, -30.6], b: [-220.2, -27.0], ring: [[-206.8, -30.6], [-220.2, -27.0], [-217.5, -16.5], [-216.3, -16.8], [-204.0, -20.0]],
    eave: 9.4, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true },
    bands: [{ y0: 2.9, y1: 3.3, c: '#e6d2a8', p: 0.03 }, { y0: 5.9, y1: 6.3, c: '#e6d2a8', p: 0.03 }],
    openings: [
      ...[1.6, 4.2, 6.8, 8.6, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 11.0, w: 0.9, y0: 0.05, h: 2.4, col: '#2a5fae', fill: 'iron', frame: pbf },
      ...ups,
    ],
  });
  cb.box(paintMat(pb, 0.7, 0), h49.F, 10.4, 11.6, 0, 0.3, h49.g + 2.55, h49.g + 2.8);
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#e9e4da', '#c9dbe8', '#e8b46a', '#a9c4a0', '#d9d4ca'][(i * 7 + j * 5) % 5]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  cb.b.setUV(mosaic, 0.3);
  cb.box(mosaic, h49.F, 10.6, 11.4, -0.01, 0.03, h49.g + 3.0, h49.g + 9.2);
  for (const s of [8.6, 13.0]) for (const y of [3.2, 6.2]) {
    cb.box(paintMat(pb, 0.6, 0), h49.F, s - 0.8, s + 0.8, 0.0, 0.8, h49.g + y, h49.g + y + 1.0);
    for (let k = 0; k < 8; k++) cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8).rotateX(Math.PI / 2), h49.F, s - 0.6 + (k % 4) * 0.4, 0.81, h49.g + y + 0.3 + Math.floor(k / 4) * 0.4);
  }
}

const mod: RefModule = { name: 'ramirez-49-52-west', ids: [376083421, 376083420, 376083418, 376083416, 373901320], build };
export default mod;

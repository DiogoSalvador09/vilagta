// Rua João de Deus, west side, nº 51 down to nº 41, from Diogo's photos (Street View 2026-05), on the align.json
// fronts (east fronts, s from the south end). Openings in the order the photos show them.
//  - 51 (OSM 377478604): white, blue outline frames: the white door, the wide window with its roller shutter; a blue
//    band under the parapet, a glass rail on the roof terrace, a grey plinth.
//  - 49 (377478605): cream under a tiled roof, brown surrounds: the window behind its white grille, the white louvred window.
//  - 47 (377478606): red-and-white diamond tiles over a dark stone plinth, a red band at the top: the window with its
//    roller shutter, the brown door.
//  - 45 (377478607): pink under a tiled roof (a bare patch of render by its south corner): the white casement, the
//    white grille door under its glazed light.
//  - 43 (377478608): white, yellow surrounds, yellow base and coping: the white louvred window, the white door.
//  - 41 (377478609): two storeys, grey-veined marble on the ground floor: the dark roller garage door, the white door;
//    a grey balcony slab with a white bar rail, grey roller shutters upstairs.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), blue = '#2c5fb0', yel = '#e9b53f', brown = '#6a3f2c';
  // ---- 51 ----
  const h51 = house(cb, {
    a: [-168.9, 241.3], b: [-170.3, 235.4], ring: [[-168.9, 241.3], [-170.3, 235.4], [-182.3, 238.5], [-180.9, 244.3], [-178.8, 243.8]],
    eave: 3.6, parapet: 4.4, wall: W, plinth: { y: 0.55, c: '#cfd1ce', stone: true },
    bands: [{ y0: 3.2, y1: 3.5, c: blue }],
    openings: [
      { kind: 'door', s: 0.85, w: 0.85, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'panels', frame: { c: blue, w: 0.1 } },
      { kind: 'win', s: 3.0, w: 1.8, y0: 0.85, h: 1.35, col: '#efefea', frame: { c: blue, w: 0.12 }, shutter: 1.0, fill: 'alu' },
    ],
  });
  const gl = new THREE.MeshStandardMaterial({ color: '#cfe3e6', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  cb.box(gl, h51.F, 0.2, h51.L - 0.2, -0.3, -0.28, h51.g + 4.4, h51.g + 5.3);
  // ---- 49 ----
  const h49 = house(cb, {
    a: [-167.6, 245.9], b: [-168.9, 241.3], ring: [[-167.6, 245.9], [-168.9, 241.3], [-178.8, 243.8], [-177.6, 248.5]],
    eave: 3.1, wall: mats.plaster('#efdcab'), plinth: { y: 0.4, c: '#d8c79c' }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 0.95, y0: 0.95, h: 1.2, col: '#f1f1ed', fill: 'glass', cols: 3, rows: 4, frame: { c: brown, w: 0.18 } },
      { kind: 'win', s: 3.7, w: 0.95, y0: 0.95, h: 1.2, col: '#f1f1ed', fill: 'louvres', frame: { c: brown, w: 0.18 } },
    ],
  });
  rangeRoof(cb, h49.F, h49.L, 10.0, h49.g + 3.1, 1.6, 0.35, '#b3664b');
  // ---- 47: the diamond tiles ----
  const diamond = new THREE.MeshStandardMaterial({ roughness: 0.25, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = '#f3ede4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#c4532f'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(32, 2); x.lineTo(62, 32); x.lineTo(32, 62); x.lineTo(2, 32); x.closePath(); x.stroke();
    x.fillStyle = '#e08a3c'; x.beginPath(); x.arc(32, 32, 6, 0, 7); x.fill();
  })) });
  house(cb, {
    a: [-166.2, 251.5], b: [-167.6, 245.9], ring: [[-166.2, 251.5], [-167.6, 245.9], [-177.6, 248.5], [-176.2, 253.9], [-172.3, 253.0]],
    eave: 3.4, parapet: 3.6, wall: diamond, wallUV: 0.3, plinth: { y: 0.6, c: '#4d5256', stone: true },
    bands: [{ y0: 3.25, y1: 3.45, c: '#b3402b' }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f3ede4', w: 0.08, sill: true }, shutter: 0.95 },
      { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.25, col: '#5e3624', fill: 'iron', frame: { c: '#f3ede4', w: 0.08 } },
    ],
  });
  // ---- 45: pink under a tiled roof ----
  const h45 = house(cb, {
    a: [-164.9, 256.3], b: [-166.2, 251.5], ring: [[-164.9, 256.3], [-166.2, 251.5], [-172.3, 253.0], [-171.1, 257.9], [-169.7, 257.5]],
    eave: 3.3, wall: mats.weathered('#efcfc4'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9b6ad' }, roof: false,
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 0.95, h: 1.3, col: '#f1f0ec', cols: 2, rows: 2, frame: { c: '#f2ede6', w: 0.12, sill: true } },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.5, col: '#e9e9e6', fill: 'glass', cols: 2, rows: 5, frame: { c: '#f2ede6', w: 0.12 } },
    ],
  });
  cb.box(paintMat('#9a8f86', 0.95, 0), h45.F, 0.05, 0.6, -0.01, 0.02, h45.g + 1.9, h45.g + 2.8);      // the bare patch
  rangeRoof(cb, h45.F, h45.L, 6.2, h45.g + 3.3, 1.4, 0.35, '#b3664b');
  // ---- 43: white with yellow surrounds ----
  house(cb, {
    a: [-163.6, 261.4], b: [-164.9, 256.3], ring: [[-163.6, 261.4], [-164.9, 256.3], [-169.7, 257.5], [-168.4, 262.6]],
    eave: 3.0, parapet: 3.6, wall: W, plinth: { y: 0.45, c: yel },
    bands: [{ y0: 3.45, y1: 3.6, c: yel, p: 0.06 }],
    openings: [
      { kind: 'win', s: 1.4, w: 0.85, y0: 0.95, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: yel, w: 0.13, sill: true } },
      { kind: 'door', s: 3.5, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: { c: yel, w: 0.13 } },
    ],
  });
  // ---- 41: marble and a grey balcony ----
  const marble = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(128, 128, (x) => {
    x.fillStyle = '#e9ebea'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(120,126,130,0.3)'; x.lineWidth = 2;
    for (let i = 0; i < 9; i++) { x.beginPath(); let px = (i * 41) % 128, py = 0; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += ((i * 13 + k * 7) % 30) - 15; py += 22; x.lineTo(px, py); } x.stroke(); }
  })) });
  const h41 = house(cb, {
    a: [-162.2, 266.7], b: [-163.6, 261.4], ring: [[-162.2, 266.7], [-163.6, 261.4], [-168.4, 262.6], [-173.4, 263.9], [-172.1, 269.2], [-169.7, 268.6]],
    eave: 6.3, parapet: 6.8, wall: W, base: { y: 2.95, m: marble, uv: 1.2 },
    openings: [
      { kind: 'win', s: 1.75, w: 2.55, y0: 0.05, h: 2.3, col: '#3c4442', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      { kind: 'door', s: 4.35, w: 0.9, y0: 0.05, h: 2.25, col: '#f3f3ef', fill: 'panels', frame: 'none' },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.85 },
      { kind: 'french', s: 4.2, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.85 },
    ],
    balconies: [{ s0: 0, s1: 5.47, y: 3.1, d: 1.1, rail: '#f2f2ee', edge: '#8e9396' }],
  });
  cb.box(paintMat('#2b2d2f', 0.3, 0.2), h41.F, 4.33, 4.37, 0.0, 0.02, h41.g + 0.6, h41.g + 1.9);     // the door's glass slit
  // the dark grey sectional garage door, its little window strip
  const gd = textTex(32, 64, (x) => { x.fillStyle = '#3a403f'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#2b302f'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 8 + 6, 32, 2); });
  cb.plane(new THREE.MeshStandardMaterial({ map: gd, roughness: 0.5, metalness: 0.3 }), h41.F, 1.75, -0.1, h41.g + 1.2, 2.55, 2.3);
  for (let k = 0; k < 4; k++) cb.box(paintMat('#1d2224', 0.2, 0.3), h41.F, 0.8 + k * 0.6, 1.1 + k * 0.6, -0.1, -0.09, h41.g + 2.0, h41.g + 2.15);
}

const mod: RefModule = {
  name: 'jdeus-west-41-51',
  ids: [377478604, 377478605, 377478606, 377478607, 377478608, 377478609],
  build,
};
export default mod;

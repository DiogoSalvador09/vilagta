// Rua 25 de Abril 35 - 41 (odd side), Rua Dr. Sousa Martins 5, Rua Jornal do Algarve 20 and Rua da Princesa 11, from
// Diogo's photos (Street View 2024-09 / 2026-05), on the align.json fronts. The 25 de Abril fronts face north (s from
// the east). Openings in the order the photos show them.
//  - 25 de Abril 35 / 37 (OSM 287860110, 287860112): cream under a cornice with a frieze of grey panels, wide grey
//    frames: a window, the tall dark green double door with scrolled glazing under an arched head, a window.
//  - 37-A (287860114): weathered grey-white: the green door.
//  - 39 / 41 (287860115, 285193140): pale yellow with grey pilasters and a stepped grey-panelled parapet, grey frames:
//    the white door, roller windows, grille doors.
//  - Sousa Martins 5 (285193128), north front (s from the east): beige stone tiles on the ground floor under a beige
//    slab: aluminium windows; white floors above.
//  - Jornal do Algarve 20 (285878902), north front (s from the east): white over a cobalt tile dado, a cobalt tile panel
//    between windows in stone frames; windows above.
//  - Princesa 11 (285878903), east front (s from the south): white, two storeys, cobalt bands at the floor line and the
//    eaves, stone frames: windows behind white louvres, the dark green door; windows upstairs.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.28 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#e2d8c0', w: 0.16, stone: true };
  // ---- 25 de Abril 35 / 37 (north front, s from the east) ----
  const r37: [number, number][] = [[18.5, 232.2], [9.6, 234.7], [13.1, 247.4], [17.7, 246.1], [17.0, 243.4], [21.2, 242.2]];
  const h37 = house(cb, {
    a: [18.5, 232.2], b: [9.6, 234.7], ring: r37, eave: 4.0, parapet: 4.8, wall: mats.plaster('#efe6cc'), plinth: { y: 0.3, c: '#e2dccb' }, cornice: '#f3f0e8',
    openings: [
      { kind: 'win', s: 2.5, w: 0.85, y0: 0.9, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: grey },
      { kind: 'door2', s: 4.4, w: 1.2, y0: 0.05, h: 2.9, col: '#1f2e28', fill: 'iron', frame: grey, arch: 0.25 },
      { kind: 'win', s: 6.8, w: 0.85, y0: 0.9, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: grey },
    ],
  });
  for (let s = 0.6; s < h37.L - 0.6; s += 1.6) cb.box(paintMat(gr, 0.7, 0), h37.F, s, s + 0.9, -0.01, 0.03, h37.g + 4.15, h37.g + 4.5);
  house(cb, {
    a: [20.4, 231.7], b: [18.5, 232.2], ring: [[20.4, 231.7], [18.5, 232.2], [21.2, 242.2], [17.0, 243.4], [17.7, 246.1], [24.0, 244.3]],
    eave: 4.0, parapet: 4.8, wall: mats.plaster('#efe6cc'), plinth: { y: 0.3, c: '#e2dccb' }, cornice: '#f3f0e8', openings: [],
  });
  // ---- 37-A ----
  house(cb, {
    a: [9.6, 234.7], b: [6.2, 235.7], ring: [[9.6, 234.7], [6.2, 235.7], [9.9, 248.4], [13.1, 247.4]],
    eave: 3.2, parapet: 3.5, wall: mats.weathered('#e6e4de'), wallUV: 2.5, plinth: { y: 0.3, c: '#c9c6be' },
    openings: [{ kind: 'door', s: 2.6, w: 0.8, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'panels', frame: { c: '#c9c6be', w: 0.08 } }],
  });
  // ---- 39 / 41 (north front, s from the east) ----
  const r41: [number, number][] = [[-12.6, 240.7], [-11.5, 244.7], [-21.8, 247.4], [-21.9, 246.8], [-19.7, 246.2], [-20.5, 243.6], [-22.7, 244.2], [-22.9, 243.4]];
  const yel = mats.plaster('#e8cc70');
  const h41 = house(cb, {
    a: [-12.6, 240.7], b: [-22.9, 243.4], ring: r41, mass: false, roof: false, eave: 3.4, parapet: 4.3, wall: yel, plinth: { y: 0.2, c: '#c9ae58' }, cornice: '#c4c8ca',
    bands: [{ y0: 0, y1: 4.3, c: '#c4c8ca', s0: 2.0, s1: 2.35 }, { y0: 0, y1: 4.3, c: '#c4c8ca', s0: 10.3, s1: 10.65 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: grey },
      ...[3.5, 5.2, 7.2, 9.4].map((s): Opening => ({ kind: 'win', s, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.95 })),
      { kind: 'door', s: 6.2, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: grey },
    ],
  });
  for (const [s0, s1] of [[2.6, 4.6], [5.0, 7.0], [7.5, 9.8]] as const) { cb.box(paintMat('#c4c8ca', 0.7, 0), h41.F, s0, s1, -0.01, 0.04, h41.g + 3.55, h41.g + 3.65); cb.box(paintMat('#c4c8ca', 0.7, 0), h41.F, s0, s1, -0.01, 0.04, h41.g + 4.05, h41.g + 4.15); }
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing([[-12.6, 240.7], [-11.5, 244.7], [-21.8, 247.4], [-22.9, 243.4]], 0.3), h41.g - 0.5, h41.g + 3.4);
  // ---- Sousa Martins 5 (north front, s from the east) ----
  const stoneTiles = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#cfc2a8'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#bcae92'; x.strokeRect(0.5, 0.5, 63, 31); x.strokeRect(0.5, 32.5, 63, 31); x.strokeRect(32.5, 0.5, 0, 63); })) });
  cb.b.setUV(stoneTiles, 1.0);
  const ups5: Opening[] = [];
  for (const y0 of [3.9, 6.7, 9.5]) for (const s of [2.2, 5.0, 8.0, 10.4]) ups5.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h5 = house(cb, {
    a: [-1.3, 237.8], b: [-12.6, 240.7], ring: [[-1.3, 237.8], [-12.6, 240.7], [-11.5, 244.7], [-10.7, 247.7], [-10.2, 249.6], [-8.1, 249.0], [1.1, 246.6]],
    eave: 12.3, wall: W, base: { y: 3.0, m: stoneTiles, uv: 1.0 }, plinth: { y: 0.05, c: '#a89a80' },
    openings: [...[2.2, 4.4, 6.0, 8.0, 10.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.1, col: '#e9ecee', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.06 } })), ...ups5],
  });
  cb.box(mats.plaster('#e6dcc4'), h5.F, 0, h5.L, 0, 0.6, h5.g + 2.8, h5.g + 3.1);
  // ---- Jornal do Algarve 20 (north front, s from the east) ----
  const cobalt = new THREE.MeshStandardMaterial({ roughness: 0.25, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#2a5fc0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#e8eef8'; x.strokeRect(0.5, 0.5, 31, 31); })) });
  cb.b.setUV(cobalt, 0.3);
  const h20 = house(cb, {
    a: [112.6, 207.1], b: [100.9, 210.0], ring: [[112.6, 207.1], [100.9, 210.0], [103.6, 220.3], [110.4, 218.6], [111.1, 218.4], [110.4, 215.5], [114.4, 214.6], [114.6, 215.1]],
    eave: 7.0, wall: W, base: { y: 0.9, m: cobalt, uv: 0.3 }, plinth: { y: 0.05, c: '#1f4aa0' },
    openings: [
      ...[1.6, 3.6, 5.6, 8.0, 10.2].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.0, col: '#efefea', cols: 2, rows: 1, frame: stone })),
      ...[1.6, 3.6, 5.6, 8.0, 10.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: { c: '#2a5fc0', w: 0.12 } })),
    ],
  });
  cb.box(cobalt, h20.F, 4.3, 4.95, -0.01, 0.02, h20.g + 0.9, h20.g + 2.6);
  cb.box(cobalt, h20.F, 6.3, 7.3, -0.01, 0.02, h20.g + 0.9, h20.g + 2.6);
  // ---- Princesa 11 (east front, s from the south) ----
  const blue = '#2a5fc0';
  house(cb, {
    a: [126.0, 216.7], b: [122.7, 204.5], ring: [[126.0, 216.7], [122.7, 204.5], [116.4, 206.1], [117.1, 208.7], [114.7, 209.3], [114.0, 206.7], [112.6, 207.1], [114.6, 215.1], [120.3, 213.6], [121.4, 217.9]],
    eave: 7.2, wall: W, plinth: { y: 0.4, c: '#e2dfd8' }, cornice: blue, bands: [{ y0: 3.2, y1: 3.4, c: blue, p: 0.03 }],
    openings: [
      ...[1.6, 4.0, 6.8, 7.9, 10.0, 11.5].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: stone })),
      { kind: 'door', s: 5.4, w: 0.8, y0: 0.05, h: 2.35, col: '#1f3a2e', fill: 'panels', frame: stone },
      ...[1.6, 4.0, 5.6, 7.6, 10.0, 11.5].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 4.2, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: { c: blue, w: 0.12 } })),
    ],
  });
}

const mod: RefModule = { name: '25abril-35-41-jornal-20', ids: [287860110, 287860112, 287860114, 287860115, 285193140, 285193128, 285878902, 285878903, 291739062], build };
export default mod;

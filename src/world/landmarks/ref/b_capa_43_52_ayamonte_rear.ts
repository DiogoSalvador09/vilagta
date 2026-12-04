// Rua António Capa 43 / 50 / 52, Rua de Ayamonte 4 and the houses behind the north side of Ayamonte (OSM prédios
// w287038463, w287049138, w282030000, w294804082), from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - António Capa 43 (282030003), east front (s from the south): white under a hipped tiled roof, an ochre base and
//    cornice: two windows in ochre frames, the carved wooden door "43".
//  - António Capa 50 (294799102), west front (s from the north): white, two storeys, pink trims upstairs: windows, the
//    white door with an arched light, a roller window; a balcony upstairs.
//  - António Capa 52 (294799101), west front (s from the north): white over a dark marble plinth under a blue band: the
//    white door with a fanlight, a roller window.
//  - Ayamonte prédio w287038463, south front (s from the west): salmon pink, two storeys, stone frames: windows, a
//    window under a little stone cornice, the white door; a baluster balcony and a balconette upstairs.
//  - Ayamonte 4 (287049134): salmon pink with porthole windows.
//  - Ayamonte prédio w287049138, west front (s from the north): white over marble, cream above: the white door "22"
//    with a fanlight in a green frame, two windows with roller shutters behind white louvred shutters in green frames.
//  - Ayamonte prédio w282030000, south front (s from the west): a long plain white wall over an ochre base, a white door
//    in an ochre frame at the east end.
//  - Ayamonte prédio w294804082, east front (s from the south): white over a light-blue base, light-blue frames: a
//    roller window, the grille door; then a white bay with a grey panel, a louvred window and a white door.
import * as THREE from 'three';
import { paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.14, stone: true };
  // ---- António Capa 43 (east front, s from the south) ----
  const och = '#e8b45a', of = { c: och, w: 0.18 };
  const h43 = house(cb, {
    a: [-88.1, -199.7], b: [-90.8, -208.9], ring: [[-88.1, -199.7], [-90.8, -208.9], [-97.3, -207.2], [-96.6, -205.1], [-94.7, -197.8]],
    eave: 3.0, wall: W, plinth: { y: 0.5, c: och }, cornice: och, roof: false,
    openings: [
      { kind: 'win', s: 2.6, w: 0.85, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: of },
      { kind: 'win', s: 4.5, w: 0.85, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: of },
      { kind: 'door', s: 6.0, w: 0.8, y0: 0.05, h: 2.3, col: '#5a2e20', fill: 'iron', frame: wf },
    ],
  });
  rangeRoof(cb, h43.F, h43.L, 6.5, h43.g + 3.0, 1.8, 0.35, '#b5654a');
  // ---- António Capa 50 (west front, s from the north) ----
  house(cb, {
    a: [-82.9, -212.5], b: [-81.4, -207.3], ring: [[-82.9, -212.5], [-81.4, -207.3], [-69.5, -210.6], [-71.0, -215.7]],
    eave: 6.4, wall: W, plinth: { y: 0.4, c: '#d6d0c2' }, bands: [{ y0: 3.1, y1: 6.4, c: '#efd0c6', s0: 0, s1: 1.2 }],
    openings: [
      { kind: 'win', s: 0.8, w: 0.6, y0: 1.0, h: 1.2, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.0, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.6, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 1.4, w: 0.8, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'french', s: 3.4, w: 0.9, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 2.4, s1: 4.4, y: 3.3, d: 0.8, rail: '#1d1e20', edge: '#ecebe6', front: '#ecebe6', solid: 0.4 }],
  });
  // ---- António Capa 52 (west front, s from the north) ----
  house(cb, {
    a: [-84.5, -218.0], b: [-82.9, -212.5], ring: [[-84.5, -218.0], [-82.9, -212.5], [-75.2, -214.6], [-75.9, -216.9], [-74.6, -217.3], [-75.5, -220.4]],
    eave: 3.4, parapet: 3.8, wall: W, plinth: { y: 0.6, c: '#3f4448', stone: true }, cornice: '#2a5fae',
    openings: [
      { kind: 'door', s: 1.6, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#2f6a4a', w: 0.06 }, arch: 0.2 },
      { kind: 'win', s: 3.3, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  // ---- Ayamonte prédio w287038463 and Ayamonte 4 (south fronts, s from the west) ----
  const salmon = mats.plaster('#e8a090');
  const h463 = house(cb, {
    a: [-15.9, -219.3], b: [-4.2, -222.4], ring: [[-15.9, -219.3], [-4.2, -222.4], [-6.4, -230.3], [-10.5, -229.1], [-17.9, -227.1]],
    eave: 6.6, wall: salmon, plinth: { y: 0.4, c: '#e6dccb', stone: true },
    openings: [
      { kind: 'win', s: 3.3, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.9 },
      { kind: 'win', s: 5.9, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } },
      { kind: 'win', s: 7.8, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.9 },
      { kind: 'door', s: 9.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'french', s: 3.4, w: 0.9, y0: 3.4, h: 2.0, col: '#efefea', frame: stone, shutter: 0.6 },
      { kind: 'win', s: 5.9, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: stone },
      { kind: 'french', s: 7.8, w: 0.8, y0: 3.4, h: 2.0, col: '#efefea', frame: stone, shutter: 0.6 },
    ],
    balconies: [{ s0: 2.2, s1: 4.6, y: 3.3, d: 0.8, rail: '#f3f2ee', edge: '#ecebe6' }, { s0: 7.2, s1: 8.4, y: 3.3, d: 0.4, rail: '#3a3c3e', edge: '#ecebe6' }],
  });
  cb.box(paintMat('#ecebe6', 0.6, 0), h463.F, 5.3, 6.5, 0, 0.12, h463.g + 2.4, h463.g + 2.6);
  const h4 = house(cb, {
    a: [-4.2, -222.4], b: [-1.6, -223.2], ring: [[-4.2, -222.4], [-1.6, -223.2], [-3.8, -231.0], [-6.4, -230.3]],
    eave: 5.6, wall: salmon, plinth: { y: 0.4, c: '#e6dccb', stone: true }, openings: [],
  });
  for (const y of [1.6, 4.4]) {
    cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.32, 0.07, 6, 20), h4.F, 1.3, 0.02, h4.g + y);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#2c3034', roughness: 0.2, metalness: 0.3 }), new THREE.CircleGeometry(0.3, 20), h4.F, 1.3, 0.0, h4.g + y);
  }
  // ---- Ayamonte prédio w287049138 (west front, s from the north) ----
  const gfr = { c: '#2f6a4a', w: 0.08 };
  house(cb, {
    a: [-51.5, -223.4], b: [-50.1, -218.0], ring: [[-51.5, -223.4], [-50.1, -218.0], [-44.4, -219.6], [-43.9, -218.1], [-43.1, -218.3], [-43.6, -220.4], [-40.6, -221.2], [-41.9, -226.0], [-43.7, -225.6]],
    eave: 8.6, wall: W, base: { y: 3.0, m: W }, plinth: { y: 0.7, c: '#e6e2d8', stone: true },
    bands: [{ y0: 3.0, y1: 8.6, c: '#f0dca8', p: 0.005 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.95, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: gfr, arch: 0.25 },
      ...[3.0, 4.3].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', fill: 'louvres', frame: gfr })),
      ...[1.4, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- Ayamonte prédio w282030000 (south front, s from the west) ----
  house(cb, {
    a: [-109.4, -193.8], b: [-98.0, -196.9], ring: [[-109.4, -193.8], [-98.0, -196.9], [-99.9, -204.2], [-100.5, -206.4], [-102.3, -205.9], [-104.8, -205.2], [-111.9, -203.3]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: och },
    openings: [{ kind: 'door', s: 10.8, w: 0.75, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: of }],
  });
  // ---- Ayamonte prédio w294804082 (east front, s from the south) ----
  const lb = '#7fb0d0', lbf = { c: lb, w: 0.16 };
  house(cb, {
    a: [-58.1, -219.3], b: [-59.3, -224.4], ring: [[-58.1, -219.3], [-59.3, -224.4], [-69.4, -221.9], [-67.9, -216.8]],
    eave: 3.4, wall: W, plinth: { y: 0.6, c: lb }, bands: [{ y0: 0.6, y1: 3.4, c: '#9aa0a3', s0: 3.7, s1: 3.9 }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: lbf, shutter: 0.95 },
      { kind: 'door', s: 2.4, w: 0.75, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: lbf },
      { kind: 'win', s: 3.2, w: 0.6, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.5, w: 0.7, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf, arch: 0.15 },
    ],
  });
}

const mod: RefModule = { name: 'capa-43-52-ayamonte-rear', ids: [282030003, 294799102, 294799101, 287038463, 287049134, 287049138, 282030000, 294804082], build };
export default mod;

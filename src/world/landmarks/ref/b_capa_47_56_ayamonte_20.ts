// Rua António Capa 47 / 56, Rua de Ayamonte 20, Rua Almirante Cândido dos Reis 168 and four houses behind them (OSM
// prédios w294804080, w287038461, w281810272, w282030007), from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them.
//  - António Capa 47 (282030015), east front: a building site: a bare concrete frame with brick infill behind a wire
//    fence.
//  - António Capa 56 (294799099), west front (s from the north): white over a brown base, ochre frames: the brown grille
//    door, a boarded window.
//  - w294804080, east front (s from the south): pale blue: the window behind white louvres, the white grille door.
//  - w287038461, west front (s from the north): a white four-storey block, a grey ground-floor panel: roller windows, the
//    white door "68" in a recess; a balcony of glass panels upstairs.
//  - Ayamonte 20 (281803680), south front (s from the west): bright blue over dark marble under a wide frieze of green
//    patterned azulejos: roller windows, the grille door. Its east front is clad in blue-on-cream azulejos.
//  - w281810272, east front (s from the south): pale cream with yellow pilasters and frames: the brown door, windows
//    behind brown louvres; shuttered windows upstairs.
//  - Cândido 168 (281810262), west front (s from the north): white under a tiled roof: windows, a roller window, the
//    grille door.
//  - w282030007, west front (s from the north): green patterned azulejos over dark marble: the roller window under a
//    concrete balcony slab.
import * as THREE from 'three';
import { Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const greenAz = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#e8efe4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#3f8a5a'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.arc(32, 0, 10, 0, 7); x.fill(); x.beginPath(); x.arc(0, 32, 10, 0, 7); x.arc(32, 32, 10, 0, 7); x.fill(); x.beginPath(); x.arc(16, 16, 7, 0, 7); x.fill(); })) });
  cb.b.setUV(greenAz, 0.3);
  // ---- António Capa 47: the building site (east front, s from the south) ----
  const Fs = Fr.on([-93.2, -217.6], [-95.1, -224.7]), gs = cb.ground([-94.1, -221.1]), Ls = Math.hypot(1.9, 7.1);
  const conc = paintMat('#b9b6ae', 0.9, 0), brick = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#b0603a'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#8a4a2e'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brick, 0.5);
  for (const s of [0.15, Ls / 2, Ls - 0.15]) for (const d of [-0.15, -6.5]) cb.box(conc, Fs, s - 0.15, s + 0.15, d - 0.15, d + 0.15, gs, gs + 6.3);
  for (const y of [3.0, 6.0]) cb.box(conc, Fs, 0, Ls, -6.8, 0, gs + y, gs + y + 0.25);
  cb.box(brick, Fs, 0, 1.6, -0.3, -0.1, gs, gs + 3.0);
  cb.box(brick, Fs, 0.3, Ls - 0.3, -6.6, -6.4, gs, gs + 6.0);
  cb.solid(Fs, 0, Ls, -6.8, 0, gs, gs + 6.3);
  const net = new THREE.MeshStandardMaterial({ color: '#8f9396', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, metalness: 0.4, roughness: 0.6 });
  cb.panel(net, Fs, 0, Ls, gs, gs + 1.9);
  // ---- António Capa 56 (west front, s from the north) ----
  const och = { c: '#e8b45a', w: 0.16 };
  house(cb, {
    a: [-86.5, -228.2], b: [-85.0, -223.1], ring: [[-86.5, -228.2], [-85.0, -223.1], [-77.4, -225.3], [-78.9, -230.3]],
    eave: 3.2, parapet: 3.6, wall: W, plinth: { y: 0.6, c: '#8a5a3a' }, cornice: '#e8b45a',
    openings: [
      { kind: 'door', s: 1.8, w: 0.85, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'iron', frame: och },
      { kind: 'win', s: 3.6, w: 0.85, y0: 1.0, h: 1.2, col: '#f3f2ee', fill: 'panels', frame: och },
    ],
  });
  // ---- w294804080 (east front, s from the south) ----
  house(cb, {
    a: [-60.7, -229.8], b: [-62.1, -235.2], ring: [[-60.7, -229.8], [-62.1, -235.2], [-69.3, -233.4], [-71.5, -232.8], [-70.6, -229.9], [-66.9, -230.8], [-66.3, -228.3]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#7fb0c8'), plinth: { y: 0.3, c: '#5f8aa0' },
    openings: [
      { kind: 'win', s: 1.3, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#f3f2ee', w: 0.12 } },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'iron', frame: { c: '#f3f2ee', w: 0.12 } },
    ],
  });
  // ---- w287038461 (west front, s from the north) ----
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) for (const s of [6.5, 8.0, 9.6]) ups.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h461 = house(cb, {
    a: [-22.0, -243.0], b: [-19.4, -232.7], ring: [[-22.0, -243.0], [-19.4, -232.7], [-12.0, -234.7], [-5.2, -236.5], [-6.7, -241.4], [-8.1, -241.0], [-8.4, -241.7], [-10.9, -241.1], [-11.6, -243.4], [-7.6, -244.5], [-8.3, -246.8], [-12.2, -245.7]],
    eave: 12.2, wall: W, plinth: { y: 0.8, c: '#5f6467' },
    bands: [{ y0: 0.8, y1: 2.9, c: '#c4c8ca', s0: 5.5, s1: 8.8 }],
    openings: [
      { kind: 'win', s: 6.5, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 8.0, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 9.6, w: 0.85, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: '#c4c8ca', w: 0.25 } },
      ...ups,
    ],
    balconies: [{ s0: 5.8, s1: 8.8, y: 3.4, d: 0.8, rail: '#c9d8e0', edge: '#ecebe6', glass: true }],
  });
  void h461;
  // ---- Ayamonte 20 (south front, s from the west) ----
  const r20: [number, number][] = [[-157.7, -180.6], [-146.9, -183.6], [-148.7, -189.7], [-157.6, -187.2], [-159.0, -186.8], [-159.4, -186.7]];
  const h20 = house(cb, {
    a: r20[0], b: r20[1], ring: r20, mass: false, roof: false,
    eave: 4.2, wall: mats.plaster('#2f7ae0'), plinth: { y: 0.8, c: '#3f4448', stone: true }, cornice: '#2f6a4a',
    openings: [
      ...[2.4, 3.6, 5.0, 8.2].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 })),
      { kind: 'door', s: 6.6, w: 0.7, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'iron', frame: wf },
    ],
  });
  cb.box(greenAz, h20.F, 0, h20.L, -0.01, 0.03, h20.g + 2.7, h20.g + 3.9);
  cb.box(paintMat('#2f6a4a', 0.6, 0), h20.F, 0, h20.L, -0.01, 0.06, h20.g + 2.6, h20.g + 2.7);
  // its east front (s from the south), seen from Cândido dos Reis: blue-on-cream patterned azulejos under the green
  // cornice, a green strip, roller windows
  const az20 = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#efe6c4'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#2f4a9a'; x.lineWidth = 3; x.beginPath(); x.ellipse(16, 16, 10, 7, 0, 0, 7); x.stroke(); x.fillStyle = '#c99a3c'; x.fillRect(14, 14, 4, 4); })) });
  house(cb, {
    a: [-146.9, -183.6], b: [-148.7, -189.7], ring: r20, mass: false, roof: false, eave: 4.2, wall: az20, wallUV: 0.3, plinth: { y: 0.8, c: '#3f4448', stone: true }, cornice: '#2f6a4a',
    bands: [{ y0: 0.8, y1: 4.2, c: '#2f6a4a', s0: 3.1, s1: 3.25 }],
    openings: [1.8, 4.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 })),
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(r20, 0.3), h20.g - 0.5, h20.g + 4.2);
  // ---- w281810272 (east front, s from the south) ----
  const yel = '#e8c04a', yf = { c: yel, w: 0.14 };
  house(cb, {
    a: [-120.0, -205.3], b: [-121.5, -210.6], ring: [[-120.0, -205.3], [-121.5, -210.6], [-127.9, -208.8], [-127.3, -206.9], [-130.0, -206.1], [-129.0, -202.7], [-128.1, -203.0]],
    eave: 8.6, wall: mats.plaster('#f3efe2'), plinth: { y: 0.4, c: '#d6cdb4' },
    bands: [{ y0: 0, y1: 8.6, c: yel, s0: 0.05, s1: 0.25 }, { y0: 0, y1: 8.6, c: yel, s0: 2.9, s1: 3.1 }],
    openings: [
      { kind: 'door', s: 0.9, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: yf },
      ...[2.1, 3.9].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: yf })),
      ...[2.1, 3.9].flatMap((s) => [3.8, 6.4].map((y0): Opening => ({ kind: 'win', s, w: 0.75, y0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: yf }))),
    ],
  });
  // ---- Cândido 168 (west front, s from the north) ----
  const h168 = house(cb, {
    a: [-144.2, -204.6], b: [-141.4, -194.6], ring: [[-144.2, -204.6], [-141.4, -194.6], [-134.4, -196.6], [-133.5, -196.8], [-136.1, -206.6], [-136.2, -206.8]],
    eave: 3.3, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, roof: false,
    openings: [
      ...[1.5, 3.0].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: wf })),
      { kind: 'win', s: 6.3, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 7.8, w: 0.75, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'iron', frame: wf },
    ],
  });
  rangeRoof(cb, h168.F, h168.L, 7.0, h168.g + 3.3, 1.6, 0.3, '#9a5a44');
  // ---- w282030007 (west front, s from the north) ----
  const h007 = house(cb, {
    a: [-115.9, -219.1], b: [-114.7, -214.2], ring: [[-115.9, -219.1], [-114.7, -214.2], [-107.7, -215.8], [-106.6, -216.2], [-107.9, -221.2]],
    eave: 8.6, wall: W, base: { y: 3.0, m: greenAz, uv: 0.3 }, plinth: { y: 0.6, c: '#3f4448', stone: true },
    openings: [
      { kind: 'win', s: 2.2, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'french', s: 2.2, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'win', s: 2.2, w: 1.0, y0: 6.6, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  cb.box(paintMat('#b9b6ae', 0.9, 0), h007.F, 1.0, 3.4, 0, 1.0, h007.g + 3.1, h007.g + 3.8);
}

const mod: RefModule = { name: 'capa-47-56-ayamonte-20', ids: [282030015, 294799099, 294804080, 287038461, 281803680, 281810272, 281810262, 282030007], build };
export default mod;

// Rua António Capa 33 - 38, Rua Doutor Manuel d'Arriaga 20 / 22, Rua Almirante Cândido dos Reis 146 and Rua Dr. Sousa
// Martins 104, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show.
//  - António Capa 33 (OSM 282021001): white under a scalloped eave over a grey plinth: the red plank door in a wide
//    dark-grey frame.
//  - Manuel d'Arriaga 20 (282020999): white over a grey plinth: the green double door and the green-framed window, both
//    under arched grey surrounds.
//  - António Capa 36 (282035195): white, panels of glossy green tiles between the openings, grey frames, a blue-grey tile
//    plinth, a slotted parapet: windows behind white louvres, the white door with its azulejo plaque.
//  - António Capa 38 (294796877): the blue glazed double door under two little oval lights; balconettes upstairs.
//  - Manuel d'Arriaga 22 (281794253): grey-green render with white strips round the windows and ochre panels under them,
//    a cream marble plinth, a projecting slab with an orange edge; roller shutters.
//  - António Capa 35 (282021002): small blue-and-white mosaic tiles over a dark marble plinth: a wooden window, a window
//    with its roller shutter.
//  - Cândido dos Reis 146 (281794252): white, a dark band under the parapet and a dark plinth: the window in a wide dark frame.
//  - Sousa Martins 104 (282020994): grey-blue mosaic tiles on the ground floor over dark marble: windows with roller
//    shutters, the gold aluminium double door; white-railed balconies upstairs.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mosaicMat = (cols: string[]) => new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = cols[(i * 7 + j * 3) % cols.length]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', dk = { c: '#5c6164', w: 0.24 };
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- António Capa 33 (east front, s from the south) ----
  const h33 = house(cb, {
    a: [-73.0, -145.1], b: [-74.1, -149.1], ring: [[-73.0, -145.1], [-74.1, -149.1], [-80.0, -147.5], [-82.8, -146.6], [-81.8, -142.6]],
    eave: 2.8, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [{ kind: 'door', s: 2.4, w: 0.9, y0: 0.05, h: 2.2, col: '#c4522e', fill: 'panels', frame: dk }],
  });
  eave(h33.F, h33.g, h33.L, 2.8);
  // ---- Manuel d'Arriaga 20 (south front, s from the west) ----
  const arch = { c: '#8f9496', w: 0.22 };
  house(cb, {
    a: [-93.3, -134.0], b: [-80.4, -137.7], ring: [[-93.3, -134.0], [-80.4, -137.7], [-81.8, -142.6], [-82.8, -146.6], [-84.3, -146.3], [-84.9, -148.4], [-90.9, -146.8], [-96.5, -145.2]],
    eave: 4.4, parapet: 4.9, wall: W, plinth: { y: 0.6, c: gr },
    openings: [
      { kind: 'door2', s: 6.8, w: 1.05, y0: 0.05, h: 2.7, col: '#1f4d38', fill: 'iron', frame: arch, arch: 0.35 },
      { kind: 'win', s: 8.9, w: 0.9, y0: 0.95, h: 1.55, col: '#efefea', cols: 2, rows: 3, frame: arch, arch: 0.25 },
    ],
  });
  // ---- António Capa 36 (west front, s from the north) ----
  const green = mats.tiles('#1f7a48', 0.12);
  const h36 = house(cb, {
    a: [-68.9, -163.6], b: [-66.1, -153.5], ring: [[-68.9, -163.6], [-66.1, -153.5], [-60.5, -155.0], [-55.7, -156.4], [-57.6, -162.9], [-54.0, -163.9], [-53.7, -162.6], [-51.0, -163.2], [-52.4, -168.0], [-53.8, -167.7], [-56.1, -167.1]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.9, c: '#9fb0bf', stone: true },
    openings: [
      { kind: 'win', s: 3.0, w: 1.2, y0: 1.05, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: gr, w: 0.1 } },
      { kind: 'door', s: 5.8, w: 0.85, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'panels', frame: { c: gr, w: 0.1 } },
      { kind: 'win', s: 8.3, w: 1.2, y0: 1.05, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: gr, w: 0.1 } },
    ],
  });
  cb.b.setUV(green, 0.12);
  for (const [s0, s1] of [[3.8, 5.2], [6.4, 7.5], [9.1, 10.3]] as const) cb.box(green, h36.F, s0, s1, -0.01, 0.03, h36.g + 1.0, h36.g + 2.3);
  for (let s = 0.8; s < h36.L - 0.5; s += 1.4) cb.box(paintMat('#3a3a38', 0.9, 0), h36.F, s, s + 0.5, -0.2, -0.19, h36.g + 3.75, h36.g + 3.95);
  cb.plane(textTex(48, 64, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 48, 64); x.fillStyle = '#2f5a9a'; x.fillRect(6, 6, 36, 40); x.fillStyle = '#c99a3c'; x.beginPath(); x.arc(24, 26, 10, 0, 7); x.fill(); }), h36.F, 5.8, 0.02, h36.g + 2.7, 0.3, 0.4);
  // ---- António Capa 38 ----
  const h38 = house(cb, {
    a: [-69.9, -167.2], b: [-69.2, -164.5], ring: [[-69.9, -167.2], [-69.2, -164.5], [-65.4, -165.5], [-66.2, -168.3]],
    eave: 9.3, wall: W, plinth: { y: 1.0, c: '#d6d0c2', stone: true },
    openings: [
      { kind: 'door2', s: 1.4, w: 0.95, y0: 0.05, h: 2.4, col: '#2f5fb0', fill: 'glass', cols: 2, rows: 4, frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'french', s: 1.4, w: 0.9, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'french', s: 1.4, w: 0.9, y0: 6.4, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.1 } },
    ],
    balconies: [{ s0: 0.8, s1: 2.0, y: 3.6, d: 0.35, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  for (const ds of [-0.25, 0.25]) cb.geo(paintMat('#2f3a42', 0.15, 0.4), new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16).rotateX(Math.PI / 2).scale(1.3, 1, 1), h38.F, 1.4 + ds, -0.05, h38.g + 2.7);
  // ---- Manuel d'Arriaga 22 (south front, s from the west) ----
  const h22 = house(cb, {
    a: [-112.6, -129.1], b: [-101.2, -132.2], ring: [[-112.6, -129.1], [-101.2, -132.2], [-103.8, -141.8], [-111.1, -139.9], [-110.2, -136.4], [-114.2, -135.3]],
    eave: 12.4, wall: W, base: { y: 2.9, m: mats.plaster('#9fa79f') }, plinth: { y: 0.8, c: '#e6dfd0', stone: true },
    openings: [
      ...[2.2, 4.6, 6.9, 9.3].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.3, h: 1.25, col: '#efefea', frame: { c: '#f3f2ee', w: 0.12 }, shutter: 0.9 })),
      ...[3.7, 6.6, 9.5].flatMap((y0) => [2.2, 4.6, 6.9, 9.3].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#f3f2ee', w: 0.1 }, shutter: 0.5 }))),
    ],
  });
  for (const s of [2.2, 4.6, 6.9, 9.3]) { cb.box(mats.plaster('#f6f6f2'), h22.F, s - 0.65, s + 0.65, -0.005, 0.01, h22.g + 0.8, h22.g + 2.9); cb.box(mats.plaster('#e5ad62'), h22.F, s - 0.6, s + 0.6, 0.01, 0.015, h22.g + 0.8, h22.g + 1.25); }
  cb.box(paintMat('#d9d8d3', 0.7, 0), h22.F, 0, h22.L, 0, 0.9, h22.g + 2.95, h22.g + 3.2);
  cb.box(paintMat('#e08a3c', 0.7, 0), h22.F, 0, h22.L, 0.9, 0.93, h22.g + 3.12, h22.g + 3.2);
  // ---- António Capa 35 (east front, s from the south) ----
  house(cb, {
    a: [-74.1, -149.1], b: [-77.9, -163.2], ring: [[-74.1, -149.1], [-77.9, -163.2], [-83.9, -161.4], [-80.0, -147.5]],
    eave: 9.9, wall: W, base: { y: 3.0, m: mosaicMat(['#c9d6e3', '#e9eef2', '#a9bdd2', '#dfe7ee']), uv: 0.3 }, plinth: { y: 0.6, c: '#4f5457', stone: true },
    openings: [
      { kind: 'win', s: 7.0, w: 1.1, y0: 1.0, h: 1.0, col: '#7a4a2a', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 9.4, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.9 },
      ...[3.6, 6.5].flatMap((y0) => [4.0, 7.0, 10.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.5 }))),
    ],
  });
  // ---- Cândido dos Reis 146 (south front, s from the west) ----
  house(cb, {
    a: [-122.9, -126.3], b: [-112.6, -129.1], ring: [[-122.9, -126.3], [-112.6, -129.1], [-114.2, -135.3], [-110.2, -136.4], [-111.1, -139.9], [-112.6, -139.5], [-117.4, -138.3], [-125.5, -136.1]],
    eave: 3.6, wall: W, plinth: { y: 0.45, c: '#4f5457' }, bands: [{ y0: 3.35, y1: 3.6, c: '#4f5457', p: 0.04 }],
    openings: [{ kind: 'win', s: 6.3, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', cols: 2, rows: 3, frame: dk }],
  });
  // ---- Sousa Martins 104 (west front, s from the north) ----
  house(cb, {
    a: [-100.0, -157.5], b: [-96.5, -145.2], ring: [[-100.0, -157.5], [-96.5, -145.2], [-90.9, -146.8], [-91.6, -149.4], [-86.9, -150.8], [-89.5, -160.4]],
    eave: 9.2, wall: W, base: { y: 2.9, m: mosaicMat(['#8e9aa3', '#a7b2ba', '#7d8a93', '#b9c2c8']), uv: 0.3 }, plinth: { y: 0.6, c: '#4f5457', stone: true },
    openings: [
      { kind: 'win', s: 3.6, w: 0.6, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#ecebe6', w: 0.06 }, shutter: 0.8 },
      { kind: 'win', s: 5.8, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#ecebe6', w: 0.06 }, shutter: 0.9 },
      { kind: 'win', s: 8.0, w: 1.3, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#ecebe6', w: 0.06 }, shutter: 0.9 },
      { kind: 'door2', s: 10.6, w: 1.3, y0: 0.05, h: 2.5, col: '#c8b27a', fill: 'glass', cols: 2, rows: 2, frame: { c: '#c8b27a', w: 0.08 } },
      ...[3.4, 6.2].flatMap((y0) => [3.6, 6.6, 9.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: 'none', shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.2].map((y) => ({ s0: 2.0, s1: 11.0, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
}

const mod: RefModule = { name: 'antoniocapa-33-38', ids: [282021001, 282020999, 282035195, 294796877, 281794253, 282021002, 281794252, 282020994], build };
export default mod;

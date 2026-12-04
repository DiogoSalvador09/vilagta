// Rua 25 de Abril 43, Rua Jornal do Algarve 18, Rua da Princesa 9, Rua Dom Pedro V 17, Rua Doutor António Passos 22 and
// the prédio w377497694, and two Ramirez prédios (w376236580, w376236589), from Diogo's photos (Street View 2024-09 /
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - 25 de Abril 43 (289698509), east front (s from the south): cream single storey over a pink plinth, pink-edged
//    pilasters: roller windows either side of the carved brown double door with iron grilles.
//  - Jornal do Algarve 18 (285878901), west front (s from the north): white, two storeys, cobalt tile dado and panels,
//    windows in stone frames.
//  - Princesa 9 (285878907), east front (s from the south): a pink bay with a white door, then white over a cobalt base
//    with a cobalt corner strip: the dark double door behind an iron grille, the louvred window; a balcony with a solid
//    cobalt front upstairs.
//  - Dom Pedro V 17 (289693845), south front (s from the west): yellow, two storeys: tall dark roller windows.
//  - António Passos 22 (289693850), west front (s from the north): cream with a pink strip: the dark grey glass door with
//    a curved light, a roller window; a window upstairs.
//  - w377497694, east front (s from the south): white single storey under a cornice: the brown plank door in a stone frame.
//  - w376236580 (Ramirez), north front (s from the east): cream below, white above with a zigzag ornament on the balcony
//    band: a white window, the brown door in a white stone frame.
//  - w376236589 (Ramirez), south front (s from the west): cream: a wide roller window, the aluminium glazed door in a grey
//    marble frame; windows above.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#e2d8c0', w: 0.16, stone: true };
  const cobalt = new THREE.MeshStandardMaterial({ roughness: 0.25, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#2a5fc0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#e8eef8'; x.strokeRect(0.5, 0.5, 31, 31); })) });
  cb.b.setUV(cobalt, 0.3);
  // ---- 25 de Abril 43 (east front, s from the south) ----
  house(cb, {
    a: [-28.3, 254.2], b: [-30.7, 245.3], ring: [[-28.3, 254.2], [-30.7, 245.3], [-32.8, 245.8], [-32.3, 248.2], [-34.9, 248.8], [-35.5, 246.5], [-37.5, 247.0], [-35.2, 255.9]],
    eave: 3.6, parapet: 4.1, wall: mats.plaster('#efe6d0'), plinth: { y: 0.6, c: '#e8c4c0' }, cornice: '#f3efe2',
    bands: [{ y0: 0, y1: 4.1, c: '#f0d8d0', s0: 0, s1: 0.3 }, { y0: 0, y1: 4.1, c: '#f0d8d0', s0: 8.9, s1: 9.2 }],
    openings: [
      { kind: 'win', s: 2.5, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door2', s: 5.0, w: 1.1, y0: 0.05, h: 2.4, col: '#5a2e20', fill: 'iron', frame: wf },
      { kind: 'win', s: 7.3, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  // ---- Jornal do Algarve 18 (west front, s from the north) ----
  const h18 = house(cb, {
    a: [103.6, 220.3], b: [106.7, 232.2], ring: [[103.6, 220.3], [106.7, 232.2], [111.7, 230.9], [114.0, 230.2], [115.0, 230.0], [114.2, 227.0], [112.7, 227.4], [110.4, 218.6]],
    eave: 6.8, wall: W, base: { y: 0.9, m: cobalt, uv: 0.3 }, plinth: { y: 0.05, c: '#1f4aa0' },
    openings: [4.0, 6.5, 9.5, 11.3].flatMap((s) => [1.0, 4.0].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: stone }))),
  });
  for (const [s0, s1] of [[7.4, 8.6], [1.0, 2.6]] as const) cb.box(cobalt, h18.F, s0, s1, -0.01, 0.02, h18.g + 0.9, h18.g + 6.4);
  // ---- Princesa 9 (east front, s from the south) ----
  const blue = '#2a5fc0';
  const h9 = house(cb, {
    a: [128.5, 226.0], b: [126.0, 216.7], ring: [[128.5, 226.0], [126.0, 216.7], [121.4, 217.9], [114.3, 219.6], [116.7, 229.1]],
    eave: 6.8, wall: W, plinth: { y: 0.6, c: blue }, cornice: blue,
    bands: [{ y0: 0, y1: 6.8, c: blue, s0: 3.5, s1: 3.75 }],
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf, arch: 0.15 },
      { kind: 'door2', s: 5.0, w: 1.2, y0: 0.05, h: 2.5, col: '#2c2a28', fill: 'iron', frame: stone },
      { kind: 'win', s: 6.8, w: 0.85, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: stone },
      { kind: 'french', s: 5.0, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
      { kind: 'win', s: 7.6, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: stone },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 4.0, s1: 6.2, y: 3.3, d: 0.9, rail: '#f2f2ee', edge: blue, front: blue, solid: 0.9 }, { s0: 0.3, s1: 3.3, y: 3.3, d: 0.9, rail: '#9aa0a3', edge: '#ecebe6' }],
  });
  cb.box(mats.plaster('#f0d4c8'), h9.F, 0, 3.5, -0.005, 0.01, h9.g + 0.6, h9.g + 6.8);
  // ---- Dom Pedro V 17 (south front, s from the west) ----
  house(cb, {
    a: [-69.4, 247.6], b: [-63.1, 245.9], ring: [[-69.4, 247.6], [-63.1, 245.9], [-64.7, 240.1], [-69.1, 241.3], [-68.3, 244.4], [-70.1, 244.8]],
    eave: 6.8, wall: mats.plaster('#e8c860'), plinth: { y: 0.2, c: '#c9a840' },
    openings: [1.4, 3.2, 5.0].flatMap((s) => [0.9, 3.8].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.7, col: '#4a4f52', fill: 'louvres', frame: { c: '#ecebe6', w: 0.04 } }))),
  });
  // ---- António Passos 22 (west front, s from the north) ----
  house(cb, {
    a: [-89.8, 234.8], b: [-88.3, 240.4], ring: [[-89.8, 234.8], [-88.3, 240.4], [-82.1, 238.7], [-83.5, 233.1]],
    eave: 6.4, wall: mats.plaster('#efe2c4'), plinth: { y: 0.4, c: '#e2c4b8', stone: true },
    bands: [{ y0: 0, y1: 6.4, c: '#e8b8b0', s0: 0, s1: 0.4 }],
    openings: [
      { kind: 'door2', s: 1.4, w: 1.3, y0: 0.05, h: 2.5, col: '#5c6670', fill: 'glass', cols: 1, rows: 1, frame: { c: '#f3f2ee', w: 0.12 } },
      { kind: 'win', s: 3.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 2.6, w: 1.0, y0: 3.9, h: 1.3, col: '#4a4f52', frame: wf, shutter: 0.9 },
    ],
  });
  // ---- w377497694 (east front, s from the south) ----
  house(cb, {
    a: [-100.5, 228.6], b: [-102.0, 223.2], ring: [[-100.5, 228.6], [-102.0, 223.2], [-107.7, 224.6], [-106.2, 230.0]],
    eave: 3.3, parapet: 4.0, wall: W, plinth: { y: 0.5, c: '#c9c6be' }, cornice: '#e8e6e0',
    openings: [{ kind: 'door', s: 3.3, w: 0.8, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12, stone: true } }],
  });
  // ---- w376236580 (north front, s from the east) ----
  const h580 = house(cb, {
    a: [-235.3, -86.6], b: [-243.7, -84.5], ring: [[-235.3, -86.6], [-243.7, -84.5], [-241.6, -76.5], [-236.8, -77.6], [-237.2, -79.3], [-233.6, -80.3], [-233.7, -80.8]],
    eave: 6.8, wall: W, base: { y: 3.0, m: mats.plaster('#efe2c0') }, plinth: { y: 0.5, c: '#d6cdb4', stone: true },
    openings: [
      { kind: 'win', s: 5.5, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.16 } },
      { kind: 'door', s: 8.0, w: 0.8, y0: 0.05, h: 2.4, col: '#5a2e20', fill: 'panels', frame: { c: '#f3f2ee', w: 0.2, stone: true } },
      ...[2.5, 5.5].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.2, h: 1.2, col: '#4a2e20', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(mats.plaster('#f6f6f2'), h580.F, 1.5, 8.0, 0, 0.6, h580.g + 3.0, h580.g + 3.8);
  for (let s = 2.0; s < 7.6; s += 0.9) cb.geo(paintMat('#d8d6cf', 0.7, 0), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.3, 0.3), new THREE.Vector2(-0.15, 0.3), new THREE.Vector2(0, 0.08), new THREE.Vector2(0.15, 0.3), new THREE.Vector2(0.3, 0.3), new THREE.Vector2(0, -0.05)])), h580.F, s, 0.62, h580.g + 3.3);
  // ---- w376236589 (south front, s from the west) ----
  house(cb, {
    a: [-255.9, -34.5], b: [-244.0, -37.0], ring: [[-255.9, -34.5], [-244.0, -37.0], [-244.4, -38.5], [-243.8, -38.7], [-244.4, -40.7], [-245.3, -40.4], [-246.4, -44.7], [-257.9, -41.8]],
    eave: 11.4, wall: mats.plaster('#efe2c0'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 9.0, w: 1.6, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 11.0, w: 0.85, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: { c: '#8e9599', w: 0.16, stone: true } },
      ...[2.0, 5.0, 9.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
}

const mod: RefModule = { name: '25abril-43-jornal-18-princesa-9', ids: [289698509, 285878901, 285878907, 289693845, 289693850, 377497694, 376236580, 376236589], build };
export default mod;

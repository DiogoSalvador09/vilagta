// Rua Dr. Sousa Martins 98 and 111 - 115, Rua Almirante Cândido dos Reis 132 / 134 and Rua Conselheiro Frederico
// Ramirez 37 - 41, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos
// show them.
//  - Sousa Martins 111 (OSM 281794238), east front (s from the south): white over a cream stone plinth: the window
//    between open brown louvred shutters, the carved brown door "111".
//  - Sousa Martins 113 (281794239): grey-green plinth and surrounds: the brown glazed door, the brown louvred window;
//    French windows on iron balconettes upstairs.
//  - Sousa Martins 115 (281794240): pink, panels of brown patterned tiles above and below the window: the window with
//    its roller shutter, the aluminium door behind its grille.
//  - Sousa Martins 98 (282061292), west front (s from the north): a row of small windows on the ground floor; a deep
//    solid balcony parapet upstairs with roller-shutter windows behind.
//  - Cândido dos Reis 134 (281794249) and 132 (281794250), west fronts (s from the north): under a scalloped eave the
//    wooden window and the glazed door; the big brown panelled double door, a dark door in a stone frame.
//  - Frederico Ramirez 37 (374057879) and 39 / 41 (374057881), north fronts (s from the east): a long white single
//    storey crowned with rounded white merlons: the hair salon's glass front, a dark door, the window with its poster,
//    the green door, a plaque.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d6ceba', w: 0.15, stone: true }, br = '#5a3826';
  // ---- Sousa Martins 111 ----
  const h111 = house(cb, {
    a: [-90.8, -93.2], b: [-92.1, -98.2], ring: [[-90.8, -93.2], [-92.1, -98.2], [-101.4, -95.7], [-106.8, -94.3], [-107.3, -94.1], [-106.0, -89.2], [-103.0, -90.0], [-95.0, -92.1]],
    eave: 3.9, parapet: 4.4, wall: W, base: { y: 0.9, m: mats.stone('#e4dac3') }, cornice: '#dfe2dc',
    openings: [
      { kind: 'win', s: 1.8, w: 1.0, y0: 1.0, h: 1.3, col: '#5a3826', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 4.2, w: 0.95, y0: 0.05, h: 2.5, col: br, fill: 'iron', frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  for (const e of [-1, 1]) { const s0 = 1.8 + e * 0.5 + (e < 0 ? -0.5 : 0); for (let y = 1.0; y < 2.3; y += 0.07) cb.box(paintMat(br, 0.6, 0), h111.F, s0 + 0.02, s0 + 0.48, 0.03, 0.05, h111.g + y, h111.g + y + 0.035); }
  // ---- Sousa Martins 113 ----
  const gg = { c: '#8e9a8c', w: 0.16 };
  house(cb, {
    a: [-92.1, -98.2], b: [-93.5, -103.5], ring: [[-92.1, -98.2], [-93.5, -103.5], [-100.4, -101.7], [-102.9, -101.0], [-101.4, -95.7]],
    eave: 6.8, wall: W, plinth: { y: 0.6, c: '#8e9a8c' }, bands: [{ y0: 3.1, y1: 3.25, c: '#8e9a8c', p: 0.04 }],
    openings: [
      { kind: 'door', s: 1.5, w: 0.85, y0: 0.05, h: 2.4, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 3.9, w: 0.75, y0: 1.0, h: 1.2, col: br, fill: 'louvres', frame: stone },
      { kind: 'french', s: 1.5, w: 0.85, y0: 3.6, h: 2.0, col: br, cols: 2, rows: 3, frame: gg },
      { kind: 'french', s: 3.9, w: 0.75, y0: 3.6, h: 2.0, col: br, cols: 2, rows: 3, frame: gg },
    ],
    balconies: [{ s0: 1.0, s1: 2.0, y: 3.6, d: 0.3, rail: '#1d1e20', edge: '#d6ceba' }, { s0: 3.45, s1: 4.35, y: 3.6, d: 0.3, rail: '#1d1e20', edge: '#d6ceba' }],
  });
  // ---- Sousa Martins 115: pink with tile panels ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#8a6448'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d8c2a2'; x.lineWidth = 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 11, 0, 7); x.stroke(); } })) });
  cb.b.setUV(tiles, 0.3);
  const h115 = house(cb, {
    a: [-93.5, -103.5], b: [-94.8, -108.3], ring: [[-93.5, -103.5], [-94.8, -108.3], [-101.7, -106.4], [-100.4, -101.7]],
    eave: 6.6, wall: mats.plaster('#e8b7af'), plinth: { y: 0.8, c: '#e6dfd0', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.4, col: '#efefea', frame: { c: '#ecebe6', w: 0.06 }, shutter: 0.9 },
      { kind: 'door', s: 3.8, w: 0.9, y0: 0.05, h: 2.6, col: '#c1c4c5', fill: 'iron', frame: { c: '#c9ccce', w: 0.1 } },
    ],
  });
  for (const [y0, y1] of [[0.8, 1.0], [2.5, 4.2]] as const) cb.box(tiles, h115.F, 0.9, 2.3, -0.01, 0.02, h115.g + y0, h115.g + y1);
  cb.box(tiles, h115.F, 3.2, 4.4, -0.01, 0.02, h115.g + 2.75, h115.g + 4.2);
  // ---- Sousa Martins 98 (west front, s from the north) ----
  const h98 = house(cb, {
    a: [-87.7, -114.7], b: [-85.5, -106.5], ring: [[-87.7, -114.7], [-85.5, -106.5], [-76.9, -108.8], [-79.1, -117.0]],
    eave: 6.6, wall: W, plinth: { y: 0.35, c: '#dcdad3' },
    openings: [
      ...[0.8, 1.9, 3.0, 4.1, 5.2, 6.2].map((s) => ({ kind: 'win' as const, s, w: 0.35, y0: 1.4, h: 0.75, col: '#6b4a32', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.05 } })),
      { kind: 'win', s: 7.6, w: 0.6, y0: 1.2, h: 0.95, col: '#efefea', frame: { c: '#ecebe6', w: 0.05 }, shutter: 0.6 },
      ...[2.0, 4.5, 7.0].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: 3.9, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.6 })),
    ],
  });
  cb.box(W, h98.F, 0, h98.L, 0, 1.0, h98.g + 3.0, h98.g + 3.2);
  cb.box(W, h98.F, 0, h98.L, 0.8, 1.0, h98.g + 3.2, h98.g + 4.1);
  // ---- Cândido dos Reis 134 and 132 (west fronts, s from the north) ----
  const scal = (F: Fr, g: number, L: number, y: number) => {
    cb.box(paintMat('#b5654a', 0.85, 0), F, 0, L, -0.1, 0.35, g + y, g + y + 0.08);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.33, g + y - 0.02);
  };
  const h134 = house(cb, {
    a: [-115.5, -97.2], b: [-114.2, -92.6], ring: [[-115.5, -97.2], [-114.2, -92.6], [-106.9, -94.6], [-108.1, -99.2]],
    eave: 3.2, wall: W, plinth: { y: 0.45, c: '#9a9e9f' },
    openings: [
      { kind: 'win', s: 1.2, w: 0.75, y0: 1.0, h: 1.25, col: '#8b5a34', cols: 2, rows: 2, frame: stone },
      { kind: 'door', s: 3.3, w: 0.85, y0: 0.05, h: 2.35, col: '#c1c4c5', fill: 'glass', cols: 1, rows: 1, frame: stone },
    ],
  });
  scal(h134.F, h134.g, h134.L, 3.2);
  house(cb, {
    a: [-114.2, -92.6], b: [-112.8, -87.2], ring: [[-114.2, -92.6], [-112.8, -87.2], [-105.9, -89.0], [-106.0, -89.2], [-107.3, -94.1], [-106.8, -94.3], [-106.9, -94.6]],
    eave: 4.6, parapet: 5.2, wall: W, plinth: { y: 0.5, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.0, w: 1.15, y0: 0.05, h: 2.5, col: '#9a4a2a', fill: 'panels', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'door', s: 4.5, w: 0.75, y0: 0.05, h: 2.3, col: '#2c2522', fill: 'panels', frame: stone },
    ],
  });
  // ---- Frederico Ramirez 37 and 39 / 41 (north fronts, s from the east): the merlon-crowned single storey ----
  const merlons = (F: Fr, g: number, L: number, y: number) => {
    cb.box(paintMat('#f4f3ef', 0.8, 0), F, 0, L, -0.22, 0.02, g + y, g + y + 0.15);
    for (let s = 0.2; s < L - 0.1; s += 0.38) {
      cb.box(paintMat('#f4f3ef', 0.8, 0), F, s, s + 0.24, -0.2, 0, g + y + 0.15, g + y + 0.55);
      cb.geo(paintMat('#f4f3ef', 0.8, 0), new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), F, s + 0.12, -0.1, g + y + 0.55);
    }
  };
  const h37 = house(cb, {
    a: [-121.7, -54.1], b: [-126.3, -52.8], ring: [[-121.7, -54.1], [-126.3, -52.8], [-123.8, -43.9], [-119.2, -45.2], [-119.9, -47.9]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: '#9a9e9f' },
    openings: [
      { kind: 'win', s: 1.5, w: 1.6, y0: 0.05, h: 2.5, col: '#2c2522', fill: 'glass', cols: 2, rows: 1, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 3.8, w: 0.9, y0: 0.05, h: 2.45, col: '#2c2522', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  merlons(h37.F, h37.g, h37.L, 3.6);
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#f2ecee'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#6b4b7a'; x.font = 'italic 14px serif'; x.fillText('cabeleireiro', 20, 40); x.beginPath(); x.arc(64, 80, 22, 0, 7); x.fill(); }), h37.F, 1.5, -0.15, h37.g + 1.4, 1.5, 1.4);
  const h39 = house(cb, {
    a: [-126.3, -52.8], b: [-134.4, -50.5], ring: [[-126.3, -52.8], [-134.4, -50.5], [-132.6, -45.1], [-131.3, -45.5], [-128.5, -46.2], [-127.9, -43.9], [-124.0, -44.8], [-123.8, -43.9]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: '#9a9e9f' },
    openings: [
      { kind: 'win', s: 1.5, w: 1.0, y0: 0.8, h: 1.4, col: '#2c2522', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 4.6, w: 0.8, y0: 0.05, h: 2.35, col: '#2c5a3c', fill: 'glass', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  merlons(h39.F, h39.g, h39.L, 3.6);
  cb.plane(textTex(96, 128, (x) => { x.fillStyle = '#f4efe8'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#7a5a8a'; x.font = 'italic 12px serif'; x.fillText('Rita Rodrigues', 6, 22); x.fillStyle = '#c9a07a'; x.beginPath(); x.ellipse(48, 80, 26, 36, 0, 0, 7); x.fill(); }), h39.F, 2.8, 0.02, h39.g + 1.5, 0.6, 0.8);
  cb.plane(paintMat('#6b4a32', 0.6, 0), h39.F, 6.0, 0.02, h39.g + 2.1, 0.5, 0.3);
}

const mod: RefModule = { name: 'sousamartins-111-115', ids: [281794238, 281794239, 281794240, 282061292, 281794249, 281794250, 374057879, 374057881, 374057882], build };
export default mod;

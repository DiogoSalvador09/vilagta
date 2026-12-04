// Rua Conselheiro Frederico Ramirez, south side by nº 18 (north fronts, s from the east), from Diogo's photos (Street
// View 2026-05), on the align.json fronts.
//  - "Wells" (OSM 286292923): the narrow two-storey: the carved green door and the green plank door side by side in
//    stone frames, a French window on an iron balcony upstairs.
//  - 18 (286249815): white single storey with a tall decorated parapet: a band of green azulejos under the cornice, a
//    medallion and scrolls on top; the grey door, the window full of property listings, the brown grille double door,
//    all in grey stone frames.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#b7b4aa', w: 0.15, stone: true }, grn = '#24553c';
  const hW = house(cb, {
    a: [29.8, -95.1], b: [26.8, -94.3], ring: [[29.8, -95.1], [26.8, -94.3], [30.9, -78.8], [34.0, -79.6]],
    eave: 5.4, wall: W, plinth: { y: 0.35, c: '#cfcdc6' }, cornice: '#efeee9',
    openings: [
      { kind: 'door', s: 0.75, w: 0.8, y0: 0.05, h: 2.3, col: grn, fill: 'iron', frame: stone, arch: 0.2 },
      { kind: 'door', s: 2.25, w: 0.8, y0: 0.05, h: 2.3, col: grn, fill: 'panels', frame: stone, arch: 0.2 },
      { kind: 'french', s: 1.5, w: 0.9, y0: 3.2, h: 1.9, col: '#efefea', frame: stone },
    ],
  });
  const m = paintMat('#1d1e20', 0.5, 0.45);
  cb.box(mats.stone('#d6d1c4'), hW.F, 0.8, 2.2, 0, 0.5, hW.g + 3.08, hW.g + 3.2);
  cb.box(m, hW.F, 0.8, 2.2, 0.45, 0.48, hW.g + 4.1, hW.g + 4.14);
  for (let s = 0.85; s < 2.2; s += 0.1) cb.box(m, hW.F, s - 0.006, s + 0.006, 0.46, 0.47, hW.g + 3.2, hW.g + 4.1);
  // ---- 18 ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.3, map: textTex(64, 32, (x) => {
    x.fillStyle = '#f1f0ea'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#2b6a49';
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(i * 16 + 8, 16, 6, 0, 7); x.fill(); x.fillRect(i * 16, 14, 16, 4); }
  }) });
  (tiles.map as THREE.Texture).wrapS = THREE.RepeatWrapping; cb.b.setUV(tiles, 0.5);
  const h18 = house(cb, {
    a: [26.8, -94.3], b: [19.3, -92.3], ring: [[26.8, -94.3], [19.3, -92.3], [20.0, -89.2], [22.6, -89.8], [23.3, -87.1], [20.7, -86.4], [22.4, -80.1], [25.0, -80.8], [25.6, -78.6], [22.9, -77.9], [23.2, -76.7], [30.9, -78.8]],
    eave: 3.9, parapet: 4.8, wall: W, plinth: { y: 0.35, c: '#cfcdc6' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.35, col: '#c2c5c6', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.4, w: 1.15, y0: 0.7, h: 1.55, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door2', s: 6.6, w: 1.15, y0: 0.05, h: 2.45, col: '#4a3122', fill: 'glass', cols: 4, rows: 6, frame: stone },
    ],
  });
  const g = h18.g;
  cb.box(tiles, h18.F, -0.02, h18.L + 0.02, -0.01, 0.04, g + 3.15, g + 3.45);
  cb.box(paintMat('#eeede7', 0.7, 0), h18.F, -0.05, h18.L + 0.05, -0.01, 0.14, g + 3.45, g + 3.7);
  cb.geo(mats.stone('#ddd8cc'), new THREE.TorusGeometry(0.2, 0.05, 6, 18), h18.F, 4.2, -0.15, g + 4.35);
  for (const s of [0.4, h18.L - 0.4]) cb.geo(mats.stone('#ddd8cc'), new THREE.TorusGeometry(0.18, 0.06, 6, 14, Math.PI * 1.5), h18.F, s, -0.15, g + 4.9);
  // the property listings in the window
  cb.plane(textTex(128, 192, (x) => {
    x.fillStyle = '#e9ecef'; x.fillRect(0, 0, 128, 192);
    for (let i = 0; i < 6; i++) { const cx = 10 + (i % 2) * 60, cy = 10 + Math.floor(i / 2) * 60; x.fillStyle = '#fbfbfb'; x.fillRect(cx, cy, 50, 50); x.fillStyle = ['#7aa9cf', '#c6a46a', '#8cb38a'][i % 3]; x.fillRect(cx + 4, cy + 4, 42, 26); x.fillStyle = '#2b2f36'; x.fillRect(cx + 4, cy + 36, 30, 3); }
  }), h18.F, 3.4, -0.155, g + 1.47, 1.05, 1.45);
}

const mod: RefModule = { name: 'wells-fr18', ids: [286292923, 286249815], build };
export default mod;

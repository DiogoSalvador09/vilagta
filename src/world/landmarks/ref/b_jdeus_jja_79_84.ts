// The block between Rua João de Deus (east side, nº 84 - 80) and Rua Jacinto José de Andrade (west side, nº 83 - 79),
// from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them;
// faces with no photo left plain. The zigzag notches OSM draws on 81's front are left out (one flat front).
//  - João de Deus 84 (OSM 377478598): grey marble ground floor: the black grille door, the big grey roller garage door,
//    a narrow black grille door; two scrolled iron balconies upstairs.
//  - João de Deus 82 (377478599): grey tiles over the north half, the recessed entrance "82" in a white surround with
//    its tiled lobby, the red gas boxes; the white upper floors with deep horizontal louvre bands.
//  - João de Deus 80 (377478600): white single storey: the green grille door, the window with its roller shutter, the
//    navy double door, the grey door, a small high window.
//  - Jacinto 83 (377478591): black granite to the first floor under a yellow band: the recessed white door with the
//    mailboxes, the gold-framed glass door, the "Apeadeiro dos Números" shop window; scrolled balconies upstairs.
//  - Jacinto 81 (377478590): white marble ground floor, ochre above: "A Fábrica" shop (glass door, the frosted window
//    and its door, brown mosaic piers), the window with its roller shutter; a dark green bar balcony upstairs.
//  - Jacinto 79 (377478589): cream with a green plinth and green outline: the green double door with its scrolled iron,
//    the window with its roller shutter in a green frame.
import * as THREE from 'three';
import { type P, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), marbleG = mats.stone('#c3c8ca'), black = '#1f2224';
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = '#2c2420'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i * 3 + j * 5) % 4 ? '#7d6650' : '#cbb79a'; x.fillRect(i * 8 + 1, j * 8 + 1, (i + j) % 3 ? 6 : 3, 6); }
  })) });
  cb.b.setUV(mosaic, 0.25);
  const scrollBal = (F: Parameters<typeof cb.box>[1], g: number, s0: number, s1: number) => {
    const m = paintMat('#1d1e20', 0.5, 0.45);
    cb.box(paintMat('#efefea', 0.7, 0), F, s0, s1, 0, 0.6, g + 3.15, g + 3.3);
    cb.box(m, F, s0, s1, 0.55, 0.58, g + 4.25, g + 4.3);
    for (let s = s0 + 0.08; s < s1; s += 0.11) cb.box(m, F, s - 0.007, s + 0.007, 0.56, 0.575, g + 3.3, g + 4.25);
    for (let s = s0 + 0.25; s < s1 - 0.2; s += 0.42) { const t = new THREE.TorusGeometry(0.12, 0.012, 4, 12); cb.geo(m, t, F, s, 0.57, g + 3.85); }
  };
  // ---- João de Deus 84 (west front, s from the north) ----
  const h84 = house(cb, {
    a: [-160.3, 239.9], b: [-158.3, 247.2], ring: [[-160.3, 239.9], [-158.3, 247.2], [-145.0, 243.8], [-143.2, 243.4], [-145.1, 235.9], [-154.3, 238.3]],
    eave: 6.6, parapet: 7.1, wall: W, base: { y: 2.75, m: marbleG },
    bands: [{ y0: 2.75, y1: 2.9, c: '#d9a46a' }],
    openings: [
      { kind: 'door', s: 0.9, w: 0.95, y0: 0.05, h: 2.45, col: black, fill: 'glass', cols: 2, rows: 4, frame: 'none' },
      { kind: 'win', s: 3.4, w: 2.8, y0: 0.05, h: 2.4, col: '#c3c6c6', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      { kind: 'door', s: 5.5, w: 0.7, y0: 0.05, h: 2.4, col: black, fill: 'glass', cols: 2, rows: 4, frame: 'none' },
      { kind: 'french', s: 1.3, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
      { kind: 'french', s: 4.4, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
    ],
  });
  scrollBal(h84.F, h84.g, 0.6, 2.0); scrollBal(h84.F, h84.g, 3.7, 5.1);
  // ---- João de Deus 82 ----
  const h82 = house(cb, {
    a: [-158.3, 247.2], b: [-156.5, 254.3], ring: [[-158.3, 247.2], [-156.5, 254.3], [-143.2, 250.9], [-145.0, 243.8]],
    eave: 11.7, wall: W,
    openings: [
      { kind: 'door', s: 5.25, w: 1.3, y0: 0.05, h: 2.5, col: '#e5e6e3', fill: 'glass', cols: 1, rows: 2, frame: { c: '#f2f1ec', w: 0.3 } },
      ...[3.6, 6.5, 9.4].flatMap((y0) => [1.6, 5.25].map((s) => ({ kind: 'win' as const, s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.6 }))),
    ],
  });
  cb.b.setUV(mats.tiles('#73787c', 0.3), 0.3);
  cb.box(mats.tiles('#73787c', 0.3), h82.F, -0.01, 4.3, -0.01, 0.03, h82.g - 0.1, h82.g + 3.2);   // grey tiles over the north half
  for (const [s, y] of [[4.25, 0.4], [4.25, 0.75]] as const) cb.geo(paintMat('#d24a43', 0.5, 0), new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16).rotateX(Math.PI / 2), h82.F, s, 0.04, h82.g + y);
  for (const y0 of [3.4, 6.3, 9.2]) for (let k = 0; k < 5; k++) cb.box(paintMat('#f4f4f0', 0.6, 0), h82.F, 4.5, 6.05, 0, 0.22, h82.g + y0 + 0.1 + k * 0.3, h82.g + y0 + 0.2 + k * 0.3);
  // ---- João de Deus 80 ----
  house(cb, {
    a: [-156.5, 254.3], b: [-154.8, 260.9], ring: [[-156.5, 254.3], [-154.8, 260.9], [-142.2, 257.7], [-138.6, 256.7], [-140.4, 250.2], [-143.2, 250.9]],
    eave: 3.9, parapet: 4.5, wall: W, plinth: { y: 0.35, c: '#dcdad3' },
    openings: [
      { kind: 'door', s: 0.75, w: 0.85, y0: 0.05, h: 2.3, col: '#2c5e3e', fill: 'glass', cols: 2, rows: 5, frame: { c: '#ecebe5', w: 0.1 } },
      { kind: 'win', s: 2.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe5', w: 0.08, sill: true }, shutter: 0.9 },
      { kind: 'door2', s: 3.6, w: 1.2, y0: 0.05, h: 2.2, col: '#3a4a66', fill: 'louvres', frame: 'none' },
      { kind: 'door', s: 5.1, w: 0.85, y0: 0.05, h: 2.25, col: '#8e9396', fill: 'panels', frame: { c: '#ecebe5', w: 0.1 } },
      { kind: 'win', s: 6.0, w: 0.55, y0: 1.5, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: { c: '#ecebe5', w: 0.1 } },
    ],
  });
  // ---- Jacinto 83 (east front, s from the south) ----
  const gold = { c: '#c6a052', w: 0.07 };
  const h83 = house(cb, {
    a: [-132.8, 240.8], b: [-134.7, 233.3], ring: [[-132.8, 240.8], [-134.7, 233.3], [-145.1, 235.9], [-143.2, 243.4]],
    eave: 10.9, wall: W, base: { y: 3.0, m: mats.stone('#2e3236') },
    bands: [{ y0: 3.0, y1: 3.3, c: '#e8b456' }],
    openings: [
      { kind: 'door', s: 1.1, w: 1.2, y0: 0.05, h: 2.6, col: '#f2f1ec', fill: 'panels', frame: { c: '#f2f1ec', w: 0.15 } },
      { kind: 'door', s: 3.0, w: 0.9, y0: 0.05, h: 2.45, col: '#2b2724', fill: 'glass', cols: 1, rows: 2, frame: gold },
      { kind: 'win', s: 5.6, w: 2.6, y0: 0.5, h: 1.95, col: '#c6a052', fill: 'glass', cols: 1, rows: 1, frame: gold },
      ...[3.6, 6.6].flatMap((y0) => [1.5, 4.5, 6.6].map((s) => ({ kind: 'french' as const, s, w: 0.95, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 }))),
    ],
  });
  for (const s of [1.5, 4.5, 6.6]) for (const y of [0, 3.0]) scrollBal(h83.F, h83.g + y + 0.3, s - 0.7, s + 0.7);
  const sign = textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.fillStyle = '#c0392b'; x.font = 'bold 40px sans-serif'; x.fillText('APEADEIRO DOS NÚMEROS', 18, 90);
    x.font = '18px sans-serif'; x.fillText('apeadeirodosnumeros@gmail.com', 110, 120); x.font = 'bold 22px sans-serif'; x.fillText('281 541 695  |  966 789 329', 110, 150);
    x.font = 'bold 20px sans-serif'; x.fillText('CONTABILIDADE', 18, 190); x.fillText('ACESSORIA FISCAL', 18, 214); x.fillText('PROCESSAMENTO DE SALÁRIOS', 18, 238);
  });
  cb.plane(new THREE.MeshStandardMaterial({ map: sign, transparent: true, roughness: 0.5 }), h83.F, 5.6, -0.15, h83.g + 1.45, 2.5, 1.25, { transparent: true });
  for (const [k, y] of [[0, 1.4], [1, 1.65]] as const) cb.box(paintMat('#d8d8d4', 0.5, 0.3), h83.F, 0.55 + k * 0, 0.95, -0.17, -0.14, h83.g + y, h83.g + y + 0.2);
  // ---- Jacinto 81 ----
  const ochre = mats.plaster('#e5b46a');
  const h81 = house(cb, {
    a: [-130.9, 247.6], b: [-132.8, 240.8], ring: [[-130.9, 247.6], [-132.8, 240.8], [-143.2, 243.4], [-145.0, 243.8], [-143.2, 250.9], [-140.4, 250.2]],
    eave: 9.4, wall: ochre, base: { y: 3.1, m: mats.stone('#ece6da') },
    openings: [
      { kind: 'door', s: 0.6, w: 0.8, y0: 0.05, h: 2.35, col: '#d7d8d4', fill: 'glass', cols: 1, rows: 1, frame: { c: '#c9c6bd', w: 0.06 } },
      { kind: 'win', s: 2.2, w: 1.7, y0: 0.6, h: 1.8, col: '#c9c6bd', fill: 'glass', cols: 2, rows: 1, frame: { c: '#c9c6bd', w: 0.06 } },
      { kind: 'door', s: 3.55, w: 0.8, y0: 0.05, h: 2.4, col: '#e9e9e5', fill: 'glass', cols: 1, rows: 1, frame: { c: '#c9c6bd', w: 0.06 } },
      { kind: 'win', s: 5.6, w: 1.2, y0: 0.95, h: 1.2, col: '#efefea', frame: { c: '#f1f0ea', w: 0.06 }, shutter: 0.55 },
      ...[3.6, 6.5].map((y0) => ({ kind: 'french' as const, s: 3.0, w: 1.2, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 })),
    ],
    balconies: [{ s0: 1.4, s1: 4.6, y: 3.6, d: 0.8, rail: '#24463a', edge: '#ece6da' }],
  });
  for (const s of [1.25, 4.2]) cb.box(mosaic, h81.F, s - 0.25, s + 0.25, -0.01, 0.04, h81.g - 0.1, h81.g + 2.9);
  // frosted film over the shop glass, the "A Fábrica" letters over it
  cb.plane(paintMat('#dfe2df', 0.3, 0), h81.F, 2.2, -0.15, h81.g + 1.5, 1.6, 1.7);
  cb.plane(textTex(256, 48, (x) => { x.clearRect(0, 0, 256, 48); x.fillStyle = '#3a3633'; x.font = 'bold 30px serif'; x.fillText('A FÁBRICA', 40, 36); }), h81.F, 2.2, 0.01, h81.g + 2.75, 1.7, 0.32, { transparent: true });
  // ---- Jacinto 79 ----
  const grn = '#1f5a3c';
  const h79 = house(cb, {
    a: [-129.0, 254.2], b: [-130.9, 247.6], ring: [[-129.0, 254.2], [-130.9, 247.6], [-140.4, 250.2], [-138.6, 256.7]],
    eave: 4.0, parapet: 4.6, wall: mats.plaster('#f2ede0'), plinth: { y: 0.6, c: grn },
    bands: [{ y0: 4.25, y1: 4.4, c: grn }, { y0: 0.6, y1: 4.4, c: grn, s0: 0, s1: 0.15 }, { y0: 0.6, y1: 4.4, c: grn, s0: 6.72, s1: 6.87 }],
    openings: [
      { kind: 'door2', s: 1.4, w: 1.3, y0: 0.05, h: 2.65, col: '#1d2a24', fill: 'iron', frame: { c: grn, w: 0.18 } },
      { kind: 'win', s: 3.8, w: 1.0, y0: 1.05, h: 1.25, col: '#efefea', frame: { c: grn, w: 0.15, sill: true }, shutter: 0.95 },
    ] as Opening[],
  });
  void h79; void ({} as P);
}

const mod: RefModule = {
  name: 'jdeus-jja-79-84',
  ids: [377478598, 377478599, 377478600, 377478591, 377478590, 377478589, 377497680, 377497679, 377486872],
  build,
};
export default mod;

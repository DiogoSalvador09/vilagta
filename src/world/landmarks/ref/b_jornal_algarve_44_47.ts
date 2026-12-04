// Rua Jornal do Algarve 44 - 47, from Diogo's photos (Street View 2024-09, the newest views of these fronts), on the
// align.json fronts. Openings in the order the photos show them.
//  - 46 (OSM 285865511, west front, s from the north): white, two storeys, grey surrounds, a grey band: the window,
//    the brown glazed door; windows upstairs.
//  - 44 (285865509): white, green surrounds and pilasters: the green lattice door, the green-framed window, a lantern,
//    the teal double door with its lattice glass under an arched grey surround; French windows on white iron balconies.
//  - 47 (283109814, east front, s from the south): pink with stone pilasters: the arched burgundy door with its
//    scrolled grilles, arched windows; French windows on carved stone balconies upstairs.
//  - 45 (283109815): white under a tiled eave: the burgundy door, the window in a grey frame.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), grey = { c: '#8f9496', w: 0.22 }, grn = { c: '#5f8a6a', w: 0.16 }, bur = '#7a1f22';
  const stone = { c: '#ddd3be', w: 0.16, stone: true };
  const lace = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: textTex(128, 64, (x) => { x.clearRect(0, 0, 128, 64); x.strokeStyle = '#efe9dc'; x.lineWidth = 5; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(8 + i * 16, 32, 7, 0, 7); x.stroke(); } x.fillStyle = '#efe9dc'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 58, 128, 6); }) });
  const stoneBal = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    cb.box(mats.stone('#ece5d6'), F, s0, s1, 0, 0.6, g + y - 0.15, g + y);
    cb.plane(lace, F, (s0 + s1) / 2, 0.6, g + y + 0.45, s1 - s0, 0.9, { transparent: true });
  };
  const ironBal = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    const m = paintMat('#f2f2ee', 0.5, 0.2);
    cb.box(mats.stone('#ece5d6'), F, s0, s1, 0, 0.5, g + y - 0.12, g + y);
    cb.box(m, F, s0, s1, 0.46, 0.5, g + y + 0.9, g + y + 0.95);
    for (let s = s0 + 0.05; s < s1; s += 0.1) cb.box(m, F, s - 0.008, s + 0.008, 0.47, 0.49, g + y, g + y + 0.9);
  };
  // ---- 46 ----
  house(cb, {
    a: [71.8, 106.5], b: [73.3, 112.2], ring: [[71.8, 106.5], [73.3, 112.2], [81.5, 110.1], [80.0, 104.5]],
    eave: 6.5, wall: W, plinth: { y: 0.45, c: '#8f9496' }, bands: [{ y0: 2.9, y1: 3.15, c: '#a7abac', p: 0.03 }], cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: grey },
      { kind: 'door2', s: 3.7, w: 0.95, y0: 0.05, h: 2.35, col: '#5a3a28', fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 1.5, w: 0.85, y0: 4.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: grey },
      { kind: 'win', s: 3.7, w: 0.85, y0: 4.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: grey },
    ],
  });
  // ---- 44 ----
  const ring44: [number, number][] = [[73.3, 112.2], [75.6, 120.8], [83.5, 118.7], [84.1, 121.2], [85.7, 120.8], [92.9, 118.9], [93.7, 118.7], [92.6, 114.2], [92.3, 112.9], [90.9, 113.3], [84.5, 115.0], [83.0, 109.7], [81.5, 110.1]];
  const ups: Opening[] = [0.8, 2.9, 5.3, 7.5].map((s) => ({ kind: 'french', s, w: 0.85, y0: 3.4, h: 2.0, col: '#f2f2ee', cols: 2, rows: 3, frame: grn }));
  const h44 = house(cb, {
    a: ring44[0], b: ring44[1], ring: ring44, eave: 6.6, wall: W, plinth: { y: 0.45, c: '#d6d3cb' }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 6.6, c: '#9fb8a3', s0: 0, s1: 0.2 }, { y0: 0, y1: 6.6, c: '#9fb8a3', s0: 4.1, s1: 4.25 }],
    openings: [
      { kind: 'door', s: 0.8, w: 0.8, y0: 0.05, h: 2.4, col: '#2c6a48', fill: 'iron', frame: grey },
      { kind: 'win', s: 2.9, w: 0.95, y0: 0.9, h: 1.45, col: '#f2f2ee', cols: 2, rows: 3, frame: grn },
      { kind: 'door2', s: 5.3, w: 1.05, y0: 0.05, h: 2.6, col: '#1f5a5a', fill: 'iron', frame: grey, arch: 0.4 },
      { kind: 'win', s: 7.5, w: 0.9, y0: 0.9, h: 1.45, col: '#f2f2ee', cols: 2, rows: 3, frame: grn },
      ...ups,
    ],
  });
  for (const o of ups) ironBal(h44.F, h44.g, o.s - 0.6, o.s + 0.6, 3.4);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h44.F, 4.0, 0.45, h44.g + 2.9);
  // ---- 47 (east front, s from the south) ----
  const h47 = house(cb, {
    a: [68.1, 120.6], b: [66.7, 115.3], ring: [[68.1, 120.6], [66.7, 115.3], [61.5, 116.7], [62.9, 122.1]],
    eave: 7.9, wall: mats.plaster('#e5b7ae'), plinth: { y: 0.4, c: '#ddd3be', stone: true }, cornice: '#ece5d6',
    bands: [{ y0: 0, y1: 7.9, c: '#ddd3be', s0: 0, s1: 0.3 }, { y0: 0, y1: 7.9, c: '#ddd3be', s0: 5.2, s1: 5.5 }],
    openings: [
      { kind: 'door2', s: 1.0, w: 1.0, y0: 0.05, h: 2.8, col: bur, fill: 'iron', frame: stone, arch: 0.5 },
      { kind: 'win', s: 3.2, w: 0.9, y0: 0.9, h: 1.8, col: '#f2f2ee', cols: 2, rows: 3, frame: stone, arch: 0.45 },
      { kind: 'win', s: 4.6, w: 0.7, y0: 0.9, h: 1.8, col: '#f2f2ee', cols: 2, rows: 3, frame: stone, arch: 0.35 },
      ...[1.0, 3.2, 4.6].map((s): Opening => ({ kind: 'french', s, w: 0.85, y0: 4.0, h: 2.1, col: '#f2f2ee', cols: 2, rows: 3, frame: stone })),
    ],
  });
  stoneBal(h47.F, h47.g, 0.3, 1.7, 4.0); stoneBal(h47.F, h47.g, 2.6, 5.1, 4.0);
  // ---- 45 ----
  const h45 = house(cb, {
    a: [68.9, 125.4], b: [67.8, 120.7], ring: [[68.9, 125.4], [67.8, 120.7], [62.9, 122.1], [64.1, 126.7]],
    eave: 3.4, wall: W, plinth: { y: 0.45, c: '#8f9496' }, roof: false,
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.3, col: bur, fill: 'panels', frame: grey },
      { kind: 'win', s: 2.9, w: 0.9, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 2, frame: grey },
    ],
  });
  rangeRoof(cb, h45.F, h45.L, 4.8, h45.g + 3.4, 1.4, 0.35, '#b5654a');
}

const mod: RefModule = { name: 'jornal-algarve-44-47', ids: [285865511, 285865509, 283109814, 283109815], build };
export default mod;

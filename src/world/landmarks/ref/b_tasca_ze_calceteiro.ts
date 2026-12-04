// Rua José Barão 22 - 26, the long white single storey with the Tasca Zé Calceteiro (OSM 286401640, with the slivers
// 286415003 / 004 that OSM cuts into its front), and Frederico Ramirez 12 on its corner (286415002), from Diogo's photos
// (Street View 2026-05), on one flat front along OSM's outer line (west front, s from the north).
//  - white under a scalloped tiled eave, wide grey surrounds, a grey plinth: a brown window, the brown glazed door, the
//    tasca's open door "24" with its tables and chairs outside, the red plank door "22", the red-framed window.
//  - 12 on the corner: the red door, the information board, the blue sign hanging from its bracket.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#959a9c', grey = { c: gr, w: 0.24 }, red = '#b8322b';
  const plinth = { y: 0.5, c: gr };
  const ring: [number, number][] = [[13.4, -110.5], [16.1, -99.6], [18.3, -100.1], [17.8, -102.2], [21.6, -103.1], [22.2, -101.1], [24.1, -101.5], [21.9, -110.0], [21.0, -113.9], [18.3, -113.2], [18.6, -111.8]];
  const h = house(cb, {
    a: ring[0], b: ring[1], ring, eave: 3.4, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 1.0, w: 0.8, y0: 1.0, h: 1.2, col: '#6b4128', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 2.7, w: 0.8, y0: 0.05, h: 2.3, col: '#6b4128', fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'door', s: 5.0, w: 1.0, y0: 0.05, h: 2.45, col: '#2a211c', fill: 'glass', cols: 1, rows: 1, frame: grey },
      { kind: 'door2', s: 8.0, w: 1.15, y0: 0.05, h: 2.55, col: red, fill: 'panels', frame: grey },
      { kind: 'win', s: 10.0, w: 0.9, y0: 0.9, h: 1.35, col: red, cols: 2, rows: 3, frame: grey },
    ],
  });
  rangeRoof(cb, h.F, h.L, 9.5, h.g + 3.4, 1.6, 0.35, '#b5654a');
  // the tasca's open door leaf, its tables and chairs on the pavement
  cb.box(paintMat('#6b4128', 0.6, 0), h.F, 4.45, 4.5, 0.0, 0.9, h.g + 0.05, h.g + 2.45);
  const al = paintMat('#c9ccce', 0.3, 0.7), seat = paintMat('#d8823a', 0.6, 0);
  const table = (F: Fr, g: number, s: number, d: number) => {
    cb.box(al, F, s - 0.35, s + 0.35, d - 0.35, d + 0.35, g + 0.72, g + 0.75);
    cb.box(al, F, s - 0.03, s + 0.03, d - 0.03, d + 0.03, g, g + 0.72);
    for (const e of [-1, 1]) { cb.box(seat, F, s + e * 0.55 - 0.2, s + e * 0.55 + 0.2, d - 0.2, d + 0.2, g + 0.44, g + 0.47); cb.box(seat, F, s + e * 0.75 - 0.02, s + e * 0.75 + 0.02, d - 0.2, d + 0.2, g + 0.47, g + 0.85); }
  };
  table(h.F, h.g, 3.6, 1.0); table(h.F, h.g, 6.4, 1.0);
  // ---- 12 on the corner (south front, s from the west) ----
  const h12 = house(cb, {
    a: [18.3, -100.1], b: [22.2, -101.1], ring: [[18.3, -100.1], [22.2, -101.1], [21.6, -103.1], [17.8, -102.2]],
    eave: 3.6, wall: W, plinth, roof: false, bands: [{ y0: 0, y1: 3.6, c: gr, s0: 3.7, s1: 4.02 }],
    openings: [{ kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.3, col: red, fill: 'panels', frame: { c: '#ecebe6', w: 0.1 } }],
  });
  cb.plane(textTex(64, 96, (x) => { x.fillStyle = '#f3f4f2'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#2b5f9a'; x.fillRect(6, 6, 52, 14); x.fillStyle = '#555'; for (let i = 0; i < 8; i++) x.fillRect(8, 28 + i * 8, 40 - (i % 3) * 8, 2); }), h12.F, 2.4, 0.02, h12.g + 1.5, 0.45, 0.7);
  cb.box(paintMat('#2a2a2a', 0.5, 0.4), h12.F, 3.4, 3.43, 0, 0.6, h12.g + 2.95, h12.g + 2.98);
  cb.plane(textTex(48, 96, (x) => { x.fillStyle = '#2f6db3'; x.fillRect(0, 0, 48, 96); x.fillStyle = '#fff'; x.font = 'bold 9px sans-serif'; x.fillText('TURISMO', 4, 30); x.fillRect(10, 44, 28, 2); }), h12.F.sub(3.4, 0.4, 1), 0, 0, h12.g + 2.55, 0.32, 0.65);
  rangeRoof(cb, h12.F, h12.L, 3.0, h12.g + 3.6, 1.2, 0.35, '#b5654a');
  void THREE;
}

const mod: RefModule = { name: 'tasca-ze-calceteiro', ids: [286401640, 286415003, 286415004, 286415002], build };
export default mod;

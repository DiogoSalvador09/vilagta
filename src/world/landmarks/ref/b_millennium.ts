// The Pombaline range north of the Casa da Alfândega on the river avenue: the Millennium bcp branch (OSM 285870781
// with the slivers 285932706 / 707 / 708 that OSM cuts into its front), from Diogo's photos (Street View 2026-05), on
// one flat front along the outer line (east front, s from the south). Also claims 285932701, a sliver inside the
// Garrafeira's front.
//  - white, two storeys with dormers in the tiled roof, stone quoins; on the ground floor, south to north: the grey
//    roller-shutter door, two windows with posters under a red Millennium band, the white "M", the arched glass
//    entrance, another "M", a window, the cash machine, a window under the second red band; upstairs red-framed
//    French windows on iron balconettes all along.
import * as THREE from 'three';
import { Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f7f6f2'), lime = '#ddd3bc', stone = { c: lime, w: 0.14, stone: true }, red = '#b5302a';
  const ring: [number, number][] = [[93.3, -23.2], [86.7, -46.1], [76.7, -43.5], [78.1, -38.3], [81.2, -39.1], [85.9, -21.3]];
  const ups: Opening[] = [1.5, 4.0, 6.6, 9.0, 11.0, 13.2, 15.4, 17.8, 20.2, 22.4].map((s) => ({ kind: 'french', s, w: 0.95, y0: 3.9, h: 2.0, col: red, cols: 2, rows: 3, frame: stone }));
  const pane = (s: number, w = 1.1): Opening => ({ kind: 'win', s, w, y0: 0.5, h: 2.0, col: '#d9dcdb', fill: 'glass', cols: 1, rows: 1, frame: stone });
  const h = house(cb, {
    a: ring[0], b: ring[1], ring, eave: 8.3, wall: W, plinth: { y: 0.35, c: lime, stone: true }, roof: false, cornice: lime,
    bands: [{ y0: 3.45, y1: 3.6, c: lime, p: 0.06 }, { y0: 0, y1: 8.3, c: lime, s0: 0, s1: 0.45 }, { y0: 0, y1: 8.3, c: lime, s0: 23.35, s1: 23.8 }],
    openings: [
      { kind: 'win', s: 1.5, w: 1.4, y0: 0.05, h: 2.5, col: '#8e9193', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: stone },
      pane(4.0), pane(6.6),
      { kind: 'door2', s: 11.0, w: 2.0, y0: 0.05, h: 2.9, col: '#c9cccd', fill: 'glass', cols: 2, rows: 1, frame: stone, arch: 0.4 },
      pane(15.2), pane(20.0),
      { kind: 'win', s: 17.6, w: 0.8, y0: 0.7, h: 1.4, col: '#c03a35', fill: 'panels', frame: stone },
      ...ups,
    ],
  });
  const g = h.g;
  for (const u of ups) {
    const m = paintMat('#1d1e20', 0.5, 0.45);
    cb.box(mats.stone(lime), h.F, u.s - 0.6, u.s + 0.6, 0, 0.42, g + 3.78, g + 3.9);
    cb.box(m, h.F, u.s - 0.55, u.s + 0.55, 0.38, 0.41, g + 4.8, g + 4.84);
    for (let x = u.s - 0.55; x <= u.s + 0.56; x += 0.1) cb.box(m, h.F, x - 0.006, x + 0.006, 0.39, 0.4, g + 3.9, g + 4.8);
  }
  const band = textTex(512, 48, (x) => { x.fillStyle = '#c8102e'; x.fillRect(0, 0, 512, 48); x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.fillText('Millennium', 200, 30); x.font = '12px sans-serif'; x.fillText('bcp', 340, 40); });
  for (const [s0, s1] of [[0.6, 7.6], [14.0, 22.6]] as const) cb.plane(band, h.F, (s0 + s1) / 2, 0.03, g + 2.95, s1 - s0, 0.4);
  const M = textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#3a3a3a'; x.font = 'bold 48px serif'; x.fillText('M', 10, 50); });
  for (const s of [8.7, 13.2]) cb.plane(M, h.F, s, 0.01, g + 1.6, 0.45, 0.45, { transparent: true });
  const poster = textTex(64, 96, (x) => { x.fillStyle = '#efe6e9'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#b8123a'; x.fillRect(8, 10, 48, 50); x.fillStyle = '#2a4b8a'; x.fillRect(8, 66, 48, 8); });
  for (const s of [4.0, 6.6, 15.2, 20.0]) cb.plane(poster, h.F, s, -0.15, g + 1.5, 0.7, 1.1);
  rangeRoof(cb, h.F, h.L, 9.0, g + 8.3, 2.4, 0.35, '#a8694e');
  // dormers
  for (const [s, w] of [[5.0, 0.9], [11.0, 1.4], [18.5, 0.9]] as const) {
    cb.box(W, h.F, s - w / 2, s + w / 2, -1.7, -0.9, g + 8.5, g + 9.9);
    cb.box(paintMat('#2f3a42', 0.15, 0.4), h.F, s - w / 2 + 0.2, s + w / 2 - 0.2, -0.9, -0.88, g + 8.7, g + 9.7);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#a8694e', roughness: 0.85 }), new THREE.ConeGeometry(w / 2 + 0.2, 0.55, 4, 1).rotateY(Math.PI / 4), h.F, s, -1.3, g + 10.15);
  }
  void Fr;
}

const mod: RefModule = { name: 'millennium', ids: [285870781, 285932706, 285932707, 285932708, 285932701], build };
export default mod;

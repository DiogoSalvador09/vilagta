// Rua Conselheiro Frederico Ramirez 45 / 46 and Rua Combatentes da Grande Guerra 3, from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Ramirez 45 / 47 (OSM 373906052, one outline), north front (s from the east): 45 is white, two storeys, a ledge
//    between them, a plinth of vertical grooves, three windows a floor with roller shutters in stone frames; 47 to the
//    west is mint green, one storey under a planted terrace: the white garage door, the white door, the grille door "47"
//    (the photo from Jacinto José de Andrade shows it).
//  - Ramirez 46 (376083425), south front (s from the west): cream pilasters over grey marble under a projecting slab:
//    the white door with its sidelight and transom, the shop window with a rusted panel below it, a panel of orange-brown
//    tiles round a window behind white louvres.
//  - Combatentes 3 (285240714), north front (s from the east): single storey under a hipped tiled roof, peeling white
//    render over a grey plinth: a small barred window, the wooden door, the window closed by a rusted metal shutter.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d8d6cf', w: 0.12, stone: true }, wf = { c: '#ecebe6', w: 0.08 };
  // ---- Ramirez 45 (white, east) and 47 (mint green, west): one OSM outline, two houses ----
  const ring45: [number, number][] = [[-172.9, -39.5], [-190.6, -34.7], [-189.5, -30.5], [-187.6, -31.0], [-185.3, -22.7], [-183.4, -23.3], [-185.0, -29.2], [-182.7, -29.7], [-181.9, -26.8], [-170.2, -29.9]];
  const split = 8.5, mint = mats.plaster('#a9c9a6');
  const wins: Opening[] = [];
  for (const s of [1.3, 3.9, 6.5]) for (const y0 of [1.0, 4.0]) wins.push({ kind: 'win', s, w: 1.05, y0, h: 1.15, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.95 });
  const h45 = house(cb, {
    a: ring45[0], b: ring45[1], ring: ring45, mass: false, roof: false, eave: 6.4, wall: W, plinth: { y: 0.5, c: '#ecebe6' },
    bands: [{ y0: 3.1, y1: 3.25, c: '#ecebe6', p: 0.06, s0: 0, s1: split }],
    openings: [
      ...wins,
      { kind: 'door2', s: 10.0, w: 1.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'louvres', frame: wf },
      { kind: 'door', s: 14.0, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door', s: 17.4, w: 0.7, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
    ],
  });
  for (let s = 0.2; s < split; s += 0.45) cb.box(paintMat('#d9d8d2', 0.8, 0), h45.F, s, s + 0.03, 0.02, 0.04, h45.g + 0.05, h45.g + 0.5);
  // 47: mint green, one storey, a planted terrace on top; the white wall above stands for the house set back behind it
  cb.box(mint, h45.F, split, h45.L, -0.005, 0.01, h45.g + 0.5, h45.g + 3.2);
  cb.box(paintMat('#d6d0c2', 0.8, 0), h45.F, split, h45.L, -0.005, 0.015, h45.g, h45.g + 0.5);
  cb.box(mint, h45.F, split, h45.L, -0.3, 0.06, h45.g + 3.2, h45.g + 3.7);
  for (let s = split + 0.6; s < h45.L - 0.3; s += 1.0) cb.geo(paintMat('#5d8a3e', 0.9, 0), new THREE.IcosahedronGeometry(0.22, 0), h45.F, s, -0.6, h45.g + 3.9);
  const in45 = insetRing(ring45, 0.3);
  cb.mass(paintMat('#e3ded2', 0.9, 0), in45, h45.g - 0.5, h45.g + 3.4);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [h45.F.W(0.3, -0.3), h45.F.W(split, -0.3), h45.F.W(split, -9.5), h45.F.W(0.3, -9.5)], h45.g + 3.4, h45.g + 6.4);
  // ---- Ramirez 46 ----
  const cream = '#ecdcb0';
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c8682c'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#a84f1e'; x.fillRect(0, 0, 15, 15); x.fillRect(16, 16, 16, 16); x.strokeStyle = '#e9d9c0'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, 31, 31); })) });
  cb.b.setUV(tiles, 0.3);
  const h46 = house(cb, {
    a: [-183.2, -46.1], b: [-177.2, -47.6], ring: [[-183.2, -46.1], [-177.2, -47.6], [-180.2, -59.1], [-186.2, -57.6], [-185.7, -55.9]],
    eave: 9.3, wall: W, plinth: { y: 0.6, c: '#8e9599', stone: true },
    bands: [{ y0: 0, y1: 2.9, c: cream, s0: 1.55, s1: 2.0 }, { y0: 0, y1: 2.9, c: cream, s0: 4.0, s1: 4.3 }],
    openings: [
      { kind: 'door', s: 0.85, w: 1.1, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.0, w: 1.7, y0: 1.2, h: 1.5, col: '#e9ecee', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 5.2, w: 0.8, y0: 1.1, h: 1.4, col: '#f3f3ef', fill: 'louvres', frame: wf },
      ...[4.0, 6.9].flatMap((y0) => [1.6, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#6a2e1a', 0.6, 0.3), h46.F, 2.2, 3.8, -0.1, -0.05, h46.g + 0.6, h46.g + 1.15);
  // the tiles run round the louvred window, never over it
  for (const [s0, s1, y0, y1] of [[4.3, 4.72, 0.6, 2.9], [5.68, h46.L, 0.6, 2.9], [4.72, 5.68, 0.6, 1.02], [4.72, 5.68, 2.58, 2.9]]) cb.box(tiles, h46.F, s0, s1, -0.01, 0.03, h46.g + y0, h46.g + y1);
  cb.box(mats.plaster(cream), h46.F, 0, h46.L, 0, 0.9, h46.g + 2.9, h46.g + 3.2);
  // ---- Combatentes 3 ----
  const h3 = house(cb, {
    a: [128.1, 140.3], b: [114.8, 143.9], ring: [[128.1, 140.3], [114.8, 143.9], [116.4, 149.4], [124.4, 147.3], [129.6, 145.8]],
    eave: 3.2, wall: mats.weathered('#f0eee8'), wallUV: 2.5, plinth: { y: 0.55, c: '#7d8386' }, roof: false,
    openings: [
      { kind: 'win', s: 1.3, w: 0.6, y0: 1.0, h: 1.0, col: '#2c2e30', fill: 'iron', frame: { c: '#7d8386', w: 0.12 } },
      { kind: 'door', s: 6.8, w: 0.9, y0: 0.05, h: 2.3, col: '#7a5a3a', fill: 'iron', frame: { c: '#d8d6cf', w: 0.1 } },
      { kind: 'win', s: 10.3, w: 1.1, y0: 0.95, h: 1.15, col: '#8a3a22', fill: 'panels', frame: { c: '#9aa0a3', w: 0.16 } },
    ],
  });
  rangeRoof(cb, h3.F, h3.L, 5.6, h3.g + 3.2, 1.8, 0.35, '#9a5a44');
}

const mod: RefModule = { name: 'ramirez-45-46-combatentes-3', ids: [373906052, 376083425, 285240714], build };
export default mod;

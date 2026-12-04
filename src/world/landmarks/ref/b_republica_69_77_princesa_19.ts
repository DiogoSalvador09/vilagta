// Avenida da República 69 - 77 (the restaurant block on the river avenue) and Rua da Princesa 19, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - República 69 - 77 (OSM 285240713, with the slivers OSM cuts into its fronts: 285902598 / 602 / 601, 606671039), east front
//    (s from the south): white, two storeys under a balustrade, stone quoins: tall windows in stone frames behind
//    ornate iron balconettes on the first floor; the restaurants' carved arched doors and glazing below. North front
//    (s from the east): the corner quoin, the window with a gilded grille in a dark frame, a lantern, a window above.
//  - Princesa 19 (287691060), east front (s from the south): four storeys, cream with green bands, the ground floor in
//    dark marble: the frosted shop window, the green door, the aluminium glass doors, the barbershop and tattoo shop
//    with its sign; small windows and balconies above, solid green fronts or iron railings.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d8d2c0', w: 0.2, stone: true };
  // ---- República 69 - 77 ----
  const ring: [number, number][] = [[145.0, 164.3], [138.4, 137.6], [132.4, 139.2], [132.9, 141.0], [130.1, 141.8], [129.6, 139.9], [128.1, 140.3], [129.6, 145.8], [131.3, 152.1], [135.7, 150.9], [139.4, 165.7]];
  const ups: Opening[] = [], downs: Opening[] = [];
  for (const s of [1.8, 5.2, 8.6, 12.0, 15.4, 18.8, 22.2, 25.6]) {
    ups.push({ kind: 'french', s, w: 1.0, y0: 4.0, h: 2.2, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...stone, sill: true } });
    downs.push(s === 8.6 || s === 18.8
      ? { kind: 'door2', s, w: 1.2, y0: 0.05, h: 2.8, col: '#6a3a22', fill: 'iron', frame: stone, arch: 0.35 }
      : { kind: 'win', s, w: 1.6, y0: 0.4, h: 2.4, col: '#3a3c3e', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.1 } });
  }
  const e = house(cb, {
    a: ring[0], b: ring[1], ring, eave: 7.6, parapet: 8.6, wall: W, plinth: { y: 0.4, c: '#d8d2c0', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 8.6, c: '#d8d2c0', s0: 27.0, s1: 27.5 }, { y0: 3.4, y1: 3.6, c: '#ecebe6', p: 0.08 }],
    openings: [...downs, ...ups],
    balconies: [1.8, 5.2, 8.6, 12.0, 15.4, 18.8, 22.2, 25.6].map((s) => ({ s0: s - 0.75, s1: s + 0.75, y: 3.95, d: 0.4, rail: '#1d1e20', edge: '#d8d2c0' })),
  });
  for (let s = 0.4; s < e.L - 0.4; s += 0.3) cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.6, 8), e.F, s, 0.0, e.g + 8.0);
  const n = house(cb, {
    a: [138.4, 137.6], b: [128.1, 140.3], ring, mass: false, roof: false, eave: 7.6, parapet: 8.6, wall: W, plinth: { y: 0.4, c: '#d8d2c0', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 8.6, c: '#d8d2c0', s0: 0, s1: 0.5 }, { y0: 3.4, y1: 3.6, c: '#ecebe6', p: 0.08 }],
    openings: [
      { kind: 'win', s: 1.7, w: 0.8, y0: 0.9, h: 1.2, col: '#c99a3c', fill: 'iron', frame: { c: '#3a2a20', w: 0.2 } },
      ...[1.7, 4.8, 7.9].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.2, h: 1.6, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...stone, sill: true } })),
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.4, 0.24), n.F, 1.0, 0.45, n.g + 3.0);
  for (let s = 0.6; s < n.L - 0.3; s += 0.3) cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.6, 8), n.F, s, 0.0, n.g + 8.0);
  // ---- Princesa 19 (east front, s from the south) ----
  const green = '#3f7a4a', gf = { c: '#f3f2ee', w: 0.08 };
  const fl: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) {
    fl.push({ kind: 'french', s: 2.2, w: 1.4, y0, h: 2.0, col: '#efefea', frame: gf, shutter: 0.5 });
    fl.push({ kind: 'win', s: 4.6, w: 0.6, y0: y0 + 0.4, h: 1.0, col: '#efefea', frame: gf, shutter: 0.4 });
    fl.push({ kind: 'win', s: 6.0, w: 0.6, y0: y0 + 0.4, h: 1.0, col: '#efefea', frame: gf, shutter: 0.4 });
    fl.push({ kind: 'french', s: 8.3, w: 1.1, y0, h: 2.0, col: '#efefea', frame: gf, shutter: 0.5 });
  }
  const h19 = house(cb, {
    a: [113.5, 170.7], b: [111.1, 161.5], ring: [[113.5, 170.7], [111.1, 161.5], [108.9, 162.0], [108.3, 159.6], [110.5, 159.1], [110.0, 157.3], [101.6, 159.5], [105.2, 172.9]],
    eave: 12.6, wall: mats.plaster('#efe6cc'), base: { y: 3.0, m: mats.stone('#4a4f52') }, plinth: { y: 0.1, c: '#3a3e40' },
    bands: [3.1, 6.2, 9.0].map((y0) => ({ y0, y1: y0 + 0.3, c: green, p: 0.04 })),
    openings: [
      { kind: 'win', s: 2.0, w: 2.6, y0: 0.4, h: 2.3, col: '#eef0f0', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'door', s: 3.9, w: 0.65, y0: 0.05, h: 2.5, col: green, fill: 'panels', frame: { c: green, w: 0.06 } },
      { kind: 'door2', s: 5.5, w: 1.1, y0: 0.05, h: 2.5, col: '#c9ccce', fill: 'glass', cols: 2, rows: 2, frame: { c: '#c9ccce', w: 0.08 } },
      { kind: 'win', s: 8.0, w: 2.2, y0: 0.4, h: 2.3, col: '#3a3c3e', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      ...fl,
    ],
    balconies: [3.8, 6.6, 9.4].flatMap((y) => [{ s0: 1.3, s1: 3.1, y, d: 0.8, rail: '#1d1e20', edge: green, solid: 0.6, front: green }, { s0: 7.6, s1: 9.0, y, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }]),
  });
  cb.plane(textTex(512, 64, (x) => { x.fillStyle = '#1d1e20'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#f3f2ee'; x.font = 'bold 40px sans-serif'; x.fillText('BARBERSHOP & TATTOO', 14, 46); }), h19.F, 8.0, 0.06, h19.g + 2.85, 2.6, 0.32);
}

const mod: RefModule = { name: 'republica-69-77-princesa-19', ids: [285240713, 285902598, 285902602, 285902601, 285902596, 285902595, 285902593, 606671039, 287691060], build };
export default mod;

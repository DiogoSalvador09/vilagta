// Mediloia (OSM 377482065) on the corner of the west street, and the apartment blocks west of it (377482058 - 061),
// from Diogo's photos (Street View 2026-05; 2023/2024 views only where 2026 is hidden), on the align.json fronts.
//  - Mediloia: the same development as nº 62 - 64: a pink building with blue tile panels, its ground floor of shops in
//    red-framed glass: the arched "Mediloia" shopfront under a blue tile panel with its logo, the "Real Estate" window,
//    the arched entrance passage on pink pillars under a red-gridded glass bay, a big red grid shopfront. On the south
//    face red-framed windows round an arched fan window, two light blue stripes up the front, red bar balconies.
//  - 061: grey-white: the white garage door under a balcony with a cream balustrade.
//  - 060: terracotta base, peach above: two windows with roller shutters, the aluminium door; a curved terracotta balcony.
//  - 059: white ground floor over grey marble, cream above: windows with roller shutters, the garage grille; a balcony
//    with an X-patterned rail.
//  - 058: white ground floor, cream and yellow above: the entrance up its steps, windows with roller shutters, the
//    white garage door; balconies with white rails.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f5f4f0'), pink = mats.plaster('#e9c4bf'), red = '#c0262c', cream = '#efe3c8';
  const redF = { c: red, w: 0.08 }, sh = (s: number, y0: number, w = 1.0): Opening => ({ kind: 'win', s, w, y0, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.6 });
  const blueTile = mats.tiles('#7fb6c9', 0.12), navy = mats.tiles('#22409a', 0.12);
  // ---- Mediloia: east front (s from the south corner) ----
  const ring65: [number, number][] = [[-216.7, 272.4], [-213.3, 285.8], [-230.9, 290.3], [-231.5, 288.2], [-235.9, 289.3], [-235.2, 292.4], [-236.9, 292.8], [-238.8, 285.2], [-236.6, 284.6], [-238.3, 278.1], [-223.5, 274.1]];
  const e = house(cb, {
    a: ring65[1], b: ring65[0], ring: ring65, mass: false, eave: 11.9, wall: pink, base: { y: 3.0, m: W },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.5, y0: 0.05, h: 2.75, col: red, fill: 'glass', cols: 4, rows: 4, frame: { c: cream, w: 0.25 }, arch: 0.55 },
      { kind: 'win', s: 5.0, w: 1.7, y0: 0.3, h: 2.35, col: red, fill: 'glass', cols: 3, rows: 5, frame: redF },
      { kind: 'door', s: 8.4, w: 1.7, y0: 0.05, h: 2.75, col: '#f4f3ef', fill: 'glass', cols: 1, rows: 1, frame: 'none', arch: 0.85 },
      { kind: 'win', s: 11.3, w: 3.0, y0: 0.05, h: 2.85, col: red, fill: 'glass', cols: 5, rows: 6, frame: redF },
      ...[4.8, 7.6].flatMap((y0) => [1.8, 5.0, 11.3].map((s) => sh(s, y0))),
    ],
  });
  const g = e.g;
  // the logo panel over the shop, the Real Estate strip, the entrance's white arch on pink pillars and its glass bay
  cb.box(blueTile, e.F, 0, 3.4, -0.01, 0.06, g + 2.85, g + 4.5);
  const logo = textTex(512, 160, (x) => {
    x.clearRect(0, 0, 512, 160); x.fillStyle = '#e88a2a'; x.beginPath(); x.moveTo(60, 20); x.lineTo(95, 55); x.lineTo(60, 90); x.lineTo(25, 55); x.fill();
    x.fillStyle = '#1f4fa8'; x.beginPath(); x.moveTo(60, 38); x.lineTo(78, 56); x.lineTo(60, 74); x.lineTo(42, 56); x.fill();
    x.font = 'bold 80px serif'; x.fillText('MEDILOIA', 40, 140);
  });
  cb.plane(new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: 0.4 }), e.F, 1.7, 0.08, g + 3.7, 3.1, 0.95, { transparent: true });
  cb.plane(textTex(256, 48, (x) => { x.fillStyle = '#f6f4f0'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#2a3f7a'; x.font = 'bold 26px serif'; x.fillText('Real Estate', 60, 34); x.fillStyle = '#c0262c'; x.fillRect(8, 10, 40, 28); }), e.F, 5.0, 0.03, g + 2.85, 1.8, 0.35);
  cb.plane(paintMat('#dedbd4', 0.9, 0), e.F, 8.4, -0.2, g + 1.3, 1.6, 2.5);
  cb.plane(paintMat(red, 0.5, 0.1), e.F, 8.4, -0.195, g + 1.1, 0.8, 2.1);
  const archBox = new THREE.Shape([[-1.25, 0], [1.25, 0], [1.25, 3.3], [-1.25, 3.3]].map(([a, b]) => new THREE.Vector2(a, b)));
  const hole = new THREE.Path(); hole.moveTo(-0.85, 0); hole.lineTo(0.85, 0); hole.lineTo(0.85, 2.0); hole.absarc(0, 2.0, 0.85, 0, Math.PI, false); hole.lineTo(-0.85, 0); archBox.holes.push(hole);
  cb.geo(paintMat('#f4f3ef', 0.7, 0), new THREE.ExtrudeGeometry(archBox, { depth: 0.55, bevelEnabled: false, curveSegments: 16 }), e.F, 8.4, 0.0, g);
  for (const s of [7.45, 9.35]) { cb.geo(paintMat('#e7a8a6', 0.6, 0), new THREE.CylinderGeometry(0.13, 0.13, 2.9, 14), e.F, s, 0.7, g + 1.45); cb.solid(e.F, s - 0.13, s + 0.13, 0.57, 0.83, g, g + 2.9); }
  cb.box(paintMat('#efeae4', 0.7, 0), e.F, 7.2, 9.6, 0, 0.9, g + 3.3, g + 3.45);
  // the glass bay: pale panes in a red grid, a pink roof slab
  cb.box(paintMat('#b9c7cc', 0.15, 0.3), e.F, 7.25, 9.55, 0.62, 0.64, g + 3.45, g + 4.8);
  const rg = paintMat(red, 0.5, 0.1);
  for (let i = 0; i <= 5; i++) cb.box(rg, e.F, 7.22 + i * 0.46, 7.28 + i * 0.46, 0.6, 0.68, g + 3.45, g + 4.8);
  for (let j = 0; j <= 3; j++) cb.box(rg, e.F, 7.2, 9.6, 0.6, 0.68, g + 3.45 + j * 0.44, g + 3.5 + j * 0.44);
  cb.box(pink, e.F, 7.15, 9.65, 0, 0.75, g + 4.8, g + 5.0);
  cb.box(navy, e.F, 3.4, e.L, -0.01, 0.04, g + 3.0, g + 3.2);
  // ---- its south face (s from the west) ----
  const sF = house(cb, {
    a: ring65[2], b: ring65[1], ring: ring65, mass: false, roof: false, eave: 11.9, wall: W,
    openings: [
      { kind: 'win', s: 10.2, w: 1.3, y0: 0.4, h: 2.1, col: red, fill: 'glass', cols: 2, rows: 3, frame: redF },
      { kind: 'win', s: 11.9, w: 1.4, y0: 0.4, h: 2.4, col: red, fill: 'glass', cols: 2, rows: 3, frame: { c: cream, w: 0.2 }, arch: 0.7 },
      { kind: 'win', s: 13.6, w: 1.3, y0: 0.4, h: 2.1, col: red, fill: 'glass', cols: 2, rows: 3, frame: redF },
      { kind: 'win', s: 15.6, w: 1.6, y0: 0.4, h: 2.1, col: red, fill: 'glass', cols: 2, rows: 3, frame: redF },
      ...[3.4, 6.3, 9.2].flatMap((y0) => [9.5, 14.4].map((s) => ({ kind: 'french' as const, s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.3, 9.2].flatMap((y) => [{ s0: 8.2, s1: 10.9, y, d: 0.6, rail: red, edge: '#f1f0ea' }, { s0: 12.9, s1: 15.9, y, d: 0.6, rail: red, edge: '#f1f0ea' }]),
  });
  for (const s of [11.4, 12.4]) { cb.box(mats.tiles('#9fd0e6', 0.12), sF.F, s - 0.22, s + 0.22, -0.01, 0.05, g + 3.0, g + 11.9); cb.box(navy, sF.F, s - 0.3, s - 0.22, -0.01, 0.05, g + 3.0, g + 11.9); cb.box(navy, sF.F, s + 0.22, s + 0.3, -0.01, 0.05, g + 3.0, g + 11.9); }
  cb.mass(paintMat('#e3ded2', 0.9, 0), [e.F.W(0.3, -0.3), e.F.W(e.L, -0.3), ring65[10], ring65[9], ring65[8], ring65[7], ring65[6], ring65[5], ring65[4], ring65[3], sF.F.W(0, -0.3), sF.F.W(sF.L - 0.3, -0.3)], g - 0.5, g + 11.9);
  cb.mass(paintMat('#cfcac0', 0.95, 0), ring65, g + 11.9, g + 11.93, false);
  // ---- 061 and 060 (north fronts, s from the east) ----
  const h61 = house(cb, {
    a: [-235.1, 245.4], b: [-238.9, 246.4], ring: [[-235.1, 245.4], [-238.9, 246.4], [-235.9, 258.8], [-231.9, 257.8], [-233.2, 253.0]],
    eave: 9.8, wall: mats.plaster('#e6e7e5'), plinth: { y: 0.3, c: '#cfd0ce' },
    openings: [
      { kind: 'win', s: 1.9, w: 2.3, y0: 0.05, h: 2.35, col: '#eeeeea', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      ...[3.4, 6.3].map((y0) => ({ kind: 'french' as const, s: 1.9, w: 1.1, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 })),
    ],
  });
  cb.box(paintMat('#efeee9', 0.7, 0), h61.F, 0.2, 3.7, 0, 0.8, h61.g + 3.25, h61.g + 3.4);
  for (let s = 0.3; s < 3.65; s += 0.19) cb.geo(paintMat('#e8dcbd', 0.6, 0), new THREE.CylinderGeometry(0.05, 0.065, 0.75, 8), h61.F, s, 0.72, h61.g + 3.78);
  cb.box(paintMat('#e8dcbd', 0.6, 0), h61.F, 0.2, 3.7, 0.62, 0.82, h61.g + 4.15, h61.g + 4.25);
  const terr = '#c4693d';
  const h60 = house(cb, {
    a: [-238.9, 246.4], b: [-248.1, 248.7], ring: [[-238.9, 246.4], [-248.1, 248.7], [-245.1, 261.0], [-235.9, 258.8]],
    eave: 11.5, wall: mats.plaster('#f0cfa6'), base: { y: 1.25, m: mats.plaster(terr) },
    openings: [
      sh(1.5, 0.95), sh(4.0, 0.95),
      { kind: 'door', s: 5.2, w: 0.85, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e9e8e3', w: 0.06 } },
      ...[3.9, 6.8, 9.6].flatMap((y0) => [sh(1.5, y0), sh(6.8, y0)]),
      ...[3.3, 6.2].map((y0) => ({ kind: 'french' as const, s: 4.2, w: 1.0, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 })),
    ],
    balconies: [3.3, 6.2].map((y) => ({ s0: 3.3, s1: 5.1, y, d: 0.7, solid: 1.0, front: terr })),
  });
  void h60;
  // ---- 059 and 058 (west fronts, s from the north) ----
  const xRail = (F: Fr, gg: number, s0: number, s1: number, y: number) => {
    cb.box(paintMat('#f1f0ea', 0.7, 0), F, s0, s1, 0, 0.8, gg + y - 0.15, gg + y);
    const m = paintMat('#f2f2ee', 0.5, 0.2);
    for (let s = s0; s < s1 - 0.5; s += 0.6) { cb.geo(m, new THREE.BoxGeometry(0.04, 1.05, 0.03).rotateZ(0.5), F, s + 0.3, 0.78, gg + y + 0.5); cb.geo(m, new THREE.BoxGeometry(0.04, 1.05, 0.03).rotateZ(-0.5), F, s + 0.3, 0.78, gg + y + 0.5); }
    cb.box(m, F, s0, s1, 0.76, 0.8, gg + y + 0.95, gg + y + 1.0);
  };
  const h59 = house(cb, {
    a: [-263.8, 252.7], b: [-260.0, 267.5], ring: [[-263.8, 252.7], [-260.0, 267.5], [-247.0, 264.4], [-247.7, 261.6], [-245.1, 261.0], [-248.1, 248.7]],
    eave: 13.3, wall: mats.plaster('#f3e6c9'), base: { y: 3.0, m: W }, plinth: { y: 0.5, c: '#a9aeb0', stone: true },
    openings: [
      sh(6.7, 1.0, 1.2), sh(8.2, 1.0, 1.2),
      { kind: 'win', s: 10.2, w: 2.2, y0: 0.05, h: 2.4, col: '#e3e3df', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      ...[3.8, 6.6, 9.4].flatMap((y0) => [2.4, 5.2, 6.8, 8.4, 13.0].map((s) => sh(s, y0))),
    ],
  });
  for (const y of [3.3, 6.1, 8.9]) xRail(h59.F, h59.g, 9.3, 11.3, y);
  const h58 = house(cb, {
    a: [-260.0, 267.5], b: [-256.0, 283.2], ring: [[-260.0, 267.5], [-256.0, 283.2], [-243.1, 280.0], [-247.0, 264.4]],
    eave: 13.3, wall: mats.plaster('#e6eaec'), base: { y: 3.0, m: W },
    openings: [
      { kind: 'door', s: 1.8, w: 1.0, y0: 0.6, h: 2.2, col: '#d9dbda', fill: 'glass', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
      sh(4.0, 1.0, 1.2), sh(6.0, 1.0, 1.2), sh(9.0, 1.0, 1.2),
      { kind: 'win', s: 12.6, w: 2.4, y0: 0.05, h: 2.4, col: '#f1f1ed', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      ...[3.8, 6.6, 9.4].flatMap((y0) => [1.8, 4.6, 7.2, 10.0, 13.6].map((s) => sh(s, y0))),
    ],
  });
  cb.box(mats.plaster('#f0c95a'), h58.F, 5.8, 9.2, -0.01, 0.03, h58.g + 3.0, h58.g + 13.3);   // the yellow middle section
  for (const y of [3.3, 6.1, 8.9]) { xRail(h58.F, h58.g, 0.4, 5.6, y); xRail(h58.F, h58.g, 8.8, 11.4, y); }
  // the entrance steps
  for (let k = 0; k < 4; k++) cb.box(mats.stone('#d9d6cf'), h58.F, 1.0, 2.6, 0, 1.2 - k * 0.28, h58.g + k * 0.15, h58.g + (k + 1) * 0.15);
}

const mod: RefModule = {
  name: 'mediloia-block',
  ids: [377482065, 377482061, 377482060, 377482059, 377482058],
  build,
};
export default mod;

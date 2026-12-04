// Rua António Capa, from Diogo's photos (Street View 2026-05), on the align.json fronts.
//  - 18 (OSM 282035231), Café Paraíso: white over a grey plinth: the window in its stone frame, the menu board, the café
//    door under its little awning with the Delta logo; a blue-framed window upstairs.
//  - 24 (282035228): white with wide beige surrounds and a beige plinth, render peeling: the yellow glazed door, the
//    window with its roller shutter, the carved brown door, a casement; small windows upstairs.
//  - 21 / 26 / 28 (282061297): the long old single storey: white over a black plinth, the render peeling; windows with
//    carved stone surrounds under scalloped tile hoods, green plank doors and the big green double door.
//  - 25 (282061296): white over a black plinth: the green door under its glazed transom, the wooden casement, both in
//    stone frames.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d7cfbc', w: 0.16, stone: true }, grn = '#2c5a3c';
  const peel = mats.weathered('#f3f1ea');
  // the scalloped tile hood over a window: a curved stone cornice with a row of half-round tiles
  const hood = (F: Fr, g: number, s: number, w: number, y: number) => {
    cb.box(mats.stone('#d7cfbc'), F, s - w / 2 - 0.35, s + w / 2 + 0.35, 0, 0.18, g + y, g + y + 0.14);
    for (let x = s - w / 2 - 0.3; x < s + w / 2 + 0.3; x += 0.16) cb.geo(paintMat('#b8573c', 0.8, 0), new THREE.CylinderGeometry(0.075, 0.075, 0.3, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), F, x + 0.08, 0.15, g + y + 0.2);
  };
  const diamond = (s: number, y0: number, w = 0.95): Opening => ({ kind: 'win', s, w, y0, h: 1.45, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } });
  // ---- 18: Café Paraíso (south front, s from the west) ----
  const h18 = house(cb, {
    a: [-47.4, -82.6], b: [-39.7, -84.7], ring: [[-47.4, -82.6], [-39.7, -84.7], [-40.4, -87.4], [-42.5, -86.8], [-42.8, -88.1], [-44.1, -87.7], [-44.5, -89.0], [-48.8, -87.9]],
    eave: 6.3, wall: W, plinth: { y: 0.6, c: '#9a9e9f' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.3, y0: 0.7, h: 1.6, col: '#3a3330', fill: 'glass', cols: 1, rows: 1, frame: { ...stone, w: 0.22 } },
      { kind: 'door', s: 4.3, w: 0.9, y0: 0.05, h: 2.4, col: '#2a2522', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 4.3, w: 0.7, y0: 4.0, h: 1.2, col: '#2b5aa0', cols: 2, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#e9dcae'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2b4f8a'; x.fillRect(48, 6, 32, 22); x.fillStyle = '#7a3b1f'; for (let i = 0; i < 10; i++) x.fillRect(12 + (i % 2) * 58, 36 + Math.floor(i / 2) * 17, 44, 3); x.fillStyle = '#c9772e'; x.beginPath(); x.arc(64, 70, 12, 0, 7); x.fill(); }), h18.F, 2.9, 0.02, h18.g + 1.65, 0.95, 0.85);
  cb.box(paintMat('#f3f1ec', 0.7, 0), h18.F, 3.4, 5.4, 0, 0.45, h18.g + 2.6, h18.g + 2.95);
  cb.plane(textTex(256, 64, (x) => { x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#c8202e'; x.beginPath(); x.moveTo(30, 52); x.lineTo(50, 14); x.lineTo(70, 52); x.fill(); x.fillStyle = '#5a5a5a'; x.font = '20px sans-serif'; x.fillText('CAFÉ PARAISO', 96, 42); }), h18.F, 4.4, 0.455, h18.g + 2.78, 2.0, 0.34);
  cb.box(paintMat('#a7abac', 0.7, 0), h18.F, 5.35, 5.65, -0.01, 0.06, h18.g, h18.g + 6.3);
  // ---- 24 (west front, s from the north) ----
  const beige = { c: '#e6d2a6', w: 0.2 };
  house(cb, {
    a: [-52.8, -102.7], b: [-51.5, -97.9], ring: [[-52.8, -102.7], [-51.5, -97.9], [-43.6, -100.0], [-42.1, -100.4], [-43.0, -104.0], [-42.0, -104.3], [-42.3, -105.5], [-45.8, -104.5]],
    eave: 6.6, wall: peel, wallUV: 3, plinth: { y: 0.55, c: '#e3cfa3' },
    openings: [
      { kind: 'door', s: 0.75, w: 0.7, y0: 0.05, h: 2.2, col: '#d9cf72', fill: 'glass', cols: 1, rows: 3, frame: beige },
      { kind: 'win', s: 1.95, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', frame: beige, shutter: 0.9 },
      { kind: 'door', s: 3.2, w: 0.85, y0: 0.05, h: 2.4, col: '#5a3826', fill: 'iron', frame: { ...stone, w: 0.12 }, arch: 0.2 },
      { kind: 'win', s: 4.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } },
      ...[0.8, 2.0, 3.3, 4.4].map((s): Opening => ({ kind: 'win', s, w: 0.65, y0: 4.1, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: beige })),
    ],
  });
  // ---- 21 / 26 / 28: the long old single storey (south front, s from the west) ----
  const ring97: [number, number][] = [[-73.0, -77.7], [-56.0, -82.2], [-58.4, -91.2], [-66.0, -89.1], [-66.7, -91.7], [-68.8, -91.2], [-68.9, -91.7], [-70.3, -91.3], [-70.4, -91.9], [-71.5, -91.6], [-71.2, -90.8], [-71.8, -90.6], [-80.6, -88.3], [-77.5, -76.5], [-75.5, -77.0], [-76.4, -80.4], [-73.9, -81.0]];
  const plinthB = { y: 0.6, c: '#2d2c2a' };
  const h97 = house(cb, {
    a: ring97[0], b: ring97[1], ring: ring97, mass: false, eave: 3.7, parapet: 4.1, wall: peel, wallUV: 3, plinth: plinthB, cornice: '#ece8dd',
    bands: [{ y0: 0, y1: 4.1, c: '#9a9e9f', s0: -0.05, s1: 0.25 }],
    openings: [
      { kind: 'door', s: 0.85, w: 0.85, y0: 0.05, h: 2.35, col: grn, fill: 'panels', frame: stone },
      diamond(3.3, 0.9), diamond(7.5, 0.9),
      { kind: 'door2', s: 10.2, w: 1.6, y0: 0.05, h: 2.7, col: grn, fill: 'panels', frame: stone },
      diamond(13.2, 0.9),
      { kind: 'door', s: 15.8, w: 0.85, y0: 0.05, h: 2.35, col: grn, fill: 'panels', frame: stone },
    ],
  });
  for (const s of [3.3, 7.5, 13.2]) hood(h97.F, h97.g, s, 0.95, 2.6);
  const e97 = house(cb, {
    a: ring97[1], b: ring97[2], ring: ring97, mass: false, roof: false, eave: 3.7, parapet: 4.1, wall: peel, wallUV: 3, plinth: plinthB, cornice: '#ece8dd',
    openings: [diamond(3.0, 0.9), { kind: 'door', s: 6.5, w: 0.85, y0: 0.05, h: 2.35, col: grn, fill: 'panels', frame: stone }],
  });
  hood(e97.F, e97.g, 3.0, 0.95, 2.6);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [h97.F.W(0, -0.3), h97.F.W(h97.L - 0.3, -0.3), e97.F.W(0.3, -0.3), e97.F.W(e97.L, -0.3), ...ring97.slice(3)], h97.g - 0.5, h97.g + 3.7);
  // ---- 25 (east front, s from the south) ----
  house(cb, {
    a: [-59.1, -93.8], b: [-61.5, -102.9], ring: [[-59.1, -93.8], [-61.5, -102.9], [-68.9, -101.0], [-72.0, -100.1], [-70.7, -95.5], [-71.3, -95.4], [-70.4, -91.9], [-70.3, -91.3], [-68.9, -91.7], [-68.8, -91.2], [-66.7, -91.7]],
    eave: 4.6, parapet: 5.0, wall: peel, wallUV: 3, plinth: plinthB,
    openings: [
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.5, col: grn, fill: 'panels', frame: stone },
      { kind: 'win', s: 5.2, w: 1.0, y0: 0.9, h: 1.55, col: '#7a5a3c', cols: 2, rows: 2, frame: { ...stone, sill: true } },
    ],
  });
}

const mod: RefModule = { name: 'antoniocapa-18-28', ids: [282035231, 282035228, 282061297, 282061296], build };
export default mod;

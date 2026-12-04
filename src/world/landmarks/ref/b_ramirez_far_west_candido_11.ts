// The far west of Rua Conselheiro Frederico Ramirez (OSM prédios w376236581, w376236586, w376236587, w376222529), the
// Infante prédio w376222527, the António Passos prédio w377497695 and Nº 18, and Rua Almirante Cândido dos Reis 11, from
// Diogo's photos (Street View 2026-05 / 2024-09), on the align.json fronts. Openings in the order the photos show them.
//  - w376236581, north front (s from the east): cream over a stone dado: roller windows, the brown double door "35" in
//    a stone frame; windows and a small balcony above.
//  - w376236586, west front (s from the north): light green with a green tiled base: the shop's glass front, the green
//    door; a green-railed balcony upstairs.
//  - w376236587: a building site: dark grey cladding and a big white-framed window above, green netting hoarding and a
//    notice board below.
//  - w376222529, south front (s from the west): weathered white with grey pilasters and a grey band under a stepped
//    parapet: the brown double door.
//  - w376222527, east front (s from the south): cream with ochre panels and brown-and-white diamond tiles: the grille
//    door "27", roller windows; a long white-railed balcony over an orange band.
//  - w377497695, east front (s from the south): white under a parapet: the white door under a glass-block light, a white
//    casement window.
//  - António Passos 18 (289693848), south front (s from the west): white under a hipped tiled roof, wide grey frames,
//    roller windows.
//  - Cândido 11 (289698514), east front (s from the south): sage green single storey: the brown double door, the window
//    behind white louvres.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d2c0', w: 0.16, stone: true };
  // ---- w376236581 (north front, s from the east) ----
  house(cb, {
    a: [-243.7, -84.5], b: [-252.9, -82.0], ring: [[-243.7, -84.5], [-252.9, -82.0], [-251.4, -76.3], [-250.1, -71.3], [-249.5, -69.0], [-240.3, -71.3], [-241.6, -76.5]],
    eave: 9.4, wall: mats.plaster('#f0e4c8'), plinth: { y: 0.6, c: '#e2d8c4', stone: true },
    openings: [
      ...[4.8, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: stone, shutter: 0.95 })),
      { kind: 'door2', s: 8.4, w: 1.2, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'glass', cols: 2, rows: 3, frame: stone },
      ...[2.4, 4.8, 6.6].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.2, col: '#efefea', frame: stone, shutter: 0.8 }))),
      { kind: 'french', s: 8.4, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 7.6, s1: 9.2, y: 3.3, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- w376236586 (west front, s from the north) ----
  const greenT = mats.tiles('#6fa86a', 0.15);
  const h586 = house(cb, {
    a: [-262.1, -57.2], b: [-260.5, -51.5], ring: [[-262.1, -57.2], [-260.5, -51.5], [-248.7, -54.6], [-247.7, -54.8], [-249.3, -60.5], [-250.0, -60.4]],
    eave: 12.0, wall: mats.plaster('#dcebd4'), base: { y: 2.9, m: greenT, uv: 0.15 }, plinth: { y: 0.05, c: '#4f7a4a' },
    openings: [
      { kind: 'win', s: 1.5, w: 2.2, y0: 0.2, h: 2.4, col: '#dfe6ea', cols: 1, rows: 2, frame: { c: '#2f6a4a', w: 0.06 } },
      { kind: 'door', s: 3.9, w: 0.85, y0: 0.05, h: 2.35, col: '#1f5a3e', fill: 'panels', frame: wf },
      ...[1.6, 4.2].flatMap((s) => [3.4, 6.2, 9.0].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.3, 6.1, 8.9].map((y) => ({ s0: 0.6, s1: 2.8, y, d: 0.8, rail: '#2f6a4a', edge: '#ecebe6' })),
  });
  cb.b.setUV(greenT, 0.15);
  cb.plane(textTex(256, 64, (x) => { x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#2f6a4a'; x.font = 'bold 26px sans-serif'; x.fillText('Telecomunicações', 12, 42); }), h586.F, 1.5, 0.04, h586.g + 2.75, 2.2, 0.45);
  // ---- w376236587: building site (west front, s from the north) ----
  const h587 = house(cb, {
    a: [-260.5, -51.5], b: [-259.2, -46.5], ring: [[-260.5, -51.5], [-259.2, -46.5], [-249.0, -49.1], [-249.3, -49.1], [-250.6, -54.1]],
    eave: 6.8, wall: W, plinth: { y: 0.1, c: '#c9c6be' },
    openings: [{ kind: 'win', s: 2.6, w: 2.8, y0: 4.0, h: 2.2, col: '#c9d8e0', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.3 } }],
  });
  cb.box(paintMat('#3a3c3e', 0.6, 0.2), h587.F, 0, h587.L, -0.01, 0.04, h587.g + 3.0, h587.g + 3.9);
  const net = new THREE.MeshStandardMaterial({ color: '#2f4a3b', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(net, h587.F, 0, h587.L, 0.6, 0.64, h587.g, h587.g + 2.2);
  cb.solid(h587.F, 0, h587.L, 0.55, 0.7, h587.g, h587.g + 2.2);
  cb.plane(textTex(128, 160, (x) => { x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 128, 160); x.fillStyle = '#1d1e20'; x.font = 'bold 26px sans-serif'; x.fillText('AVISO', 26, 34); x.fillStyle = '#6a6c6e'; for (let i = 0; i < 10; i++) x.fillRect(12, 50 + i * 10, 104, 3); }), h587.F, 3.4, 0.67, h587.g + 1.3, 0.8, 1.0);
  // ---- w376222529 (south front, s from the west) ----
  house(cb, {
    a: [-243.9, -94.9], b: [-233.5, -97.5], ring: [[-243.9, -94.9], [-233.5, -97.5], [-235.1, -103.7], [-238.1, -102.9], [-244.7, -101.3], [-245.5, -101.1]],
    eave: 3.4, parapet: 4.2, wall: mats.weathered('#eeece4'), wallUV: 2.5, plinth: { y: 0.5, c: '#a9adb0' },
    bands: [{ y0: 0, y1: 4.2, c: '#a9adb0', s0: 4.0, s1: 4.35 }, { y0: 0, y1: 4.2, c: '#a9adb0', s0: 10.3, s1: 10.7 }, { y0: 2.7, y1: 2.85, c: '#a9adb0', p: 0.03 }],
    openings: [{ kind: 'door2', s: 7.0, w: 1.1, y0: 0.05, h: 2.4, col: '#5a3a22', fill: 'panels', frame: { c: '#a9adb0', w: 0.12 } }],
  });
  // ---- w376222527 (east front, s from the south) ----
  const diam = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#f0ece4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#8a5a3a'; x.beginPath(); x.moveTo(16, 2); x.lineTo(30, 16); x.lineTo(16, 30); x.lineTo(2, 16); x.fill(); })) });
  cb.b.setUV(diam, 0.25);
  const h527 = house(cb, {
    a: [-227.7, -109.1], b: [-230.2, -118.7], ring: [[-227.7, -109.1], [-230.2, -118.7], [-237.4, -116.8], [-242.7, -115.4], [-240.2, -105.8], [-238.9, -106.1]],
    eave: 6.6, wall: mats.plaster('#f0e6cc'), plinth: { y: 0.8, c: '#f0ece4', stone: true },
    bands: [{ y0: 0.8, y1: 2.9, c: '#e8b848', s0: 3.8, s1: 5.2 }, { y0: 0.8, y1: 2.9, c: '#e8b848', s0: 6.8, s1: 8.4 }],
    openings: [
      { kind: 'door', s: 2.8, w: 0.75, y0: 0.05, h: 2.35, col: '#2c2e30', fill: 'iron', frame: wf },
      ...[4.5, 7.6, 9.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 })),
      ...[2.8, 5.5, 8.4].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 1.0, s1: 9.6, y: 3.3, d: 0.9, rail: '#f2f2ee', edge: '#e8903a' }],
  });
  cb.box(diam, h527.F, 3.3, 3.75, -0.01, 0.02, h527.g + 0.8, h527.g + 2.4);
  cb.box(paintMat('#e8903a', 0.7, 0), h527.F, 0, h527.L, -0.01, 0.04, h527.g + 2.95, h527.g + 3.25);
  // ---- w377497695 (east front, s from the south) ----
  const h695 = house(cb, {
    a: [-99.1, 233.6], b: [-100.5, 228.6], ring: [[-99.1, 233.6], [-100.5, 228.6], [-106.2, 230.0], [-112.3, 231.6], [-114.5, 232.2], [-114.1, 233.6], [-116.3, 234.2], [-114.2, 242.1], [-105.4, 239.9], [-106.6, 235.6]],
    eave: 3.6, parapet: 4.4, wall: W, plinth: { y: 0.2, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.8, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  const gb = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9d8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#eef2f4'; x.lineWidth = 2; x.strokeRect(1, 1, 14, 14); x.strokeRect(17, 1, 14, 14); x.strokeRect(1, 17, 14, 14); x.strokeRect(17, 17, 14, 14); })) });
  cb.b.setUV(gb, 0.4);
  cb.box(gb, h695.F, 0.6, 1.4, -0.01, 0.02, h695.g + 2.4, h695.g + 3.0);
  // ---- António Passos 18 (south front, s from the west) ----
  const h18 = house(cb, {
    a: [-85.1, 251.8], b: [-78.5, 250.0], ring: [[-85.1, 251.8], [-78.5, 250.0], [-80.0, 244.5], [-86.7, 246.3]],
    eave: 3.3, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, roof: false,
    openings: [4.4, 6.0].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: gr, w: 0.26 }, shutter: 0.6 })),
  });
  rangeRoof(cb, h18.F, h18.L, 5.7, h18.g + 3.3, 1.7, 0.3, '#b5654a');
  // ---- Cândido 11 (east front, s from the south) ----
  house(cb, {
    a: [-26.6, 260.4], b: [-28.3, 254.2], ring: [[-26.6, 260.4], [-28.3, 254.2], [-35.2, 255.9], [-38.1, 256.7], [-36.4, 263.0], [-34.0, 262.4]],
    eave: 3.3, parapet: 3.6, wall: mats.plaster('#a8b8a0'), plinth: { y: 0.3, c: '#8a9a82' },
    openings: [
      { kind: 'door2', s: 2.4, w: 1.0, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'win', s: 4.4, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
}

const mod: RefModule = { name: 'ramirez-far-west-candido-11', ids: [376236581, 376236586, 376236587, 376222529, 376222527, 377497695, 289693848, 289698514], build };
export default mod;

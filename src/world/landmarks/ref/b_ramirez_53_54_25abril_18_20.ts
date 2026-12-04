// Rua Conselheiro Frederico Ramirez 53 / 54 / 73, Rua Dr. José Guimarães 21 / 28, Rua 25 de Abril 18 / 20 and Rua da
// Princesa 13, from Diogo's photos (Street View 2024-09 / 2026-05), on the align.json fronts. Openings in photo order.
//  - Ramirez 54 (OSM 376223461), south front (s from the west): a four-storey block with dark-railed balconies; on the
//    ground floor the "Anita" shop window, the brown grille double door "62" between marble pilasters, the jiu-jitsu
//    and pilates studio's printed glass front.
//  - Ramirez 73 (376236573), east front (s from the south): white over a peach base, peach frames: the white door, the
//    window with its roller shutter; a balcony with a green railing upstairs.
//  - Ramirez 53 (373901318), north front (s from the east): a cream three-storey block: roller windows, the turquoise
//    door "53" under a tower of yellow concrete lattice, white-railed balconies upstairs.
//  - José Guimarães 21 (281278064), west front (s from the north): large beige stone tiles, a maroon strip: the shop
//    window, the glass door in a white bay; windows above.
//  - José Guimarães 28 (281331104), west front (s from the north): white over a dark grey plinth, wide grey frames: the
//    green glazed door "28" under a lantern, the window.
//  - 25 de Abril 20 (285193141), south front (s from the west): white with bright green trims and cornice: two windows
//    with roller shutters, a lantern on the corner.
//  - 25 de Abril 18 (285207432), south front (s from the west): white under a hipped tiled roof, grey frames: two windows.
//  - Princesa 13 (285878908), east front (s from the south): white over an ochre base: two tall wooden doors under arched
//    ochre surrounds; windows with brown shutters in the gable above.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.26 }, wf = { c: '#ecebe6', w: 0.08 };
  // ---- Ramirez 54 (south front, s from the west) ----
  const ups54: Opening[] = [];
  for (const y0 of [3.6, 6.4, 9.2]) for (const s of [2.0, 5.3, 8.6]) ups54.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 });
  const h54 = house(cb, {
    a: [-224.1, -34.7], b: [-213.7, -37.6], ring: [[-224.1, -34.7], [-213.7, -37.6], [-216.3, -47.6], [-218.5, -47.0], [-219.1, -49.3], [-225.8, -47.6], [-225.6, -46.5], [-226.9, -46.1]],
    eave: 12.0, wall: W, plinth: { y: 0.1, c: '#c4c8ca' },
    bands: [{ y0: 0, y1: 3.0, c: '#e6e2d8', s0: 4.3, s1: 4.6 }, { y0: 0, y1: 3.0, c: '#e6e2d8', s0: 6.0, s1: 6.3 }],
    openings: [
      { kind: 'win', s: 2.8, w: 2.2, y0: 0.3, h: 2.4, col: '#f3f2ee', cols: 1, rows: 1, frame: wf },
      { kind: 'door2', s: 5.3, w: 1.3, y0: 0.05, h: 2.6, col: '#4a2e20', fill: 'iron', frame: { c: '#4a2e20', w: 0.05 } },
      { kind: 'win', s: 8.3, w: 3.4, y0: 0.2, h: 2.5, col: '#2c2e30', cols: 2, rows: 1, frame: { c: '#5a3a2a', w: 0.08 } },
      ...ups54,
    ],
    balconies: [3.5, 6.3, 9.1].flatMap((y) => [2.0, 5.3, 8.6].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 1.0, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  cb.plane(textTex(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.fillStyle = '#f3f2ee'; x.font = 'bold 54px sans-serif'; x.fillText('JIU-JITSU · PILATES', 14, 80); }), h54.F, 8.3, -0.12, h54.g + 1.4, 3.2, 0.8, { transparent: true });
  cb.plane(textTex(256, 96, (x) => { x.clearRect(0, 0, 256, 96); x.fillStyle = '#4a4c4e'; x.font = '60px serif'; x.fillText('Anita', 40, 66); }), h54.F, 2.8, -0.12, h54.g + 1.6, 1.4, 0.5, { transparent: true });
  // ---- Ramirez 73 (east front, s from the south) ----
  const peach = '#e8b090', pf = { c: peach, w: 0.18 };
  house(cb, {
    a: [-212.3, -51.4], b: [-214.0, -57.5], ring: [[-212.3, -51.4], [-214.0, -57.5], [-230.2, -53.3], [-231.5, -52.9], [-229.9, -46.8], [-227.3, -47.5], [-226.9, -46.1], [-225.6, -46.5], [-225.8, -47.6], [-219.1, -49.3], [-218.5, -47.0], [-216.3, -47.6], [-217.0, -50.1]],
    eave: 9.0, wall: W, plinth: { y: 0.7, c: peach },
    openings: [
      { kind: 'door', s: 2.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: pf },
      { kind: 'win', s: 5.0, w: 1.2, y0: 1.0, h: 1.1, col: '#efefea', frame: pf, shutter: 0.95 },
      ...[2.2, 4.8].flatMap((s) => [3.5, 6.3].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.2].map((y) => ({ s0: 1.0, s1: 6.0, y, d: 0.9, rail: '#2f6a4a', edge: '#ecebe6', front: '#ecebe6', solid: 0.5 })),
  });
  // ---- Ramirez 53 (north front, s from the east) ----
  const h53 = house(cb, {
    a: [-223.8, -26.0], b: [-234.4, -23.3], ring: [[-223.8, -26.0], [-234.4, -23.3], [-231.5, -12.6], [-229.2, -4.2], [-218.8, -7.0], [-221.0, -15.5]],
    eave: 8.8, wall: mats.plaster('#f0e2c0'), plinth: { y: 0.5, c: '#d6cdb4', stone: true },
    openings: [
      { kind: 'win', s: 2.9, w: 1.1, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 4.9, w: 0.85, y0: 0.05, h: 2.3, col: '#5ab0b0', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.0, w: 1.1, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      ...[2.9, 7.0, 9.2].flatMap((s) => [3.5, 6.3].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.2].flatMap((y) => [{ s0: 0.5, s1: 4.0, y, d: 0.9, rail: '#f3f2ee', edge: '#ecebe6' }, { s0: 5.9, s1: 10.4, y, d: 0.9, rail: '#f3f2ee', edge: '#ecebe6' }]),
  });
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.8, map: (() => { const t = textTex(32, 32, (x) => { x.fillStyle = '#c9a050'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#f0d890'; x.fillRect(3, 3, 11, 11); x.fillRect(18, 18, 11, 11); x.fillStyle = '#3a3428'; x.fillRect(18, 3, 11, 11); x.fillRect(3, 18, 11, 11); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(lat, 0.35);
  cb.box(lat, h53.F, 4.4, 5.5, -0.02, 0.15, h53.g + 2.6, h53.g + 8.8);
  // ---- José Guimarães 21 (west front, s from the north) ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.5, map: (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#e6cfb4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d4bca0'; x.strokeRect(0.5, 0.5, 63, 31); x.strokeRect(0.5, 32.5, 63, 31); x.strokeRect(32.5, 0.5, 0, 31); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  const up21: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) for (const s of [1.4, 4.3]) up21.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h21 = house(cb, {
    a: [-192.5, -137.0], b: [-190.8, -130.8], ring: [[-192.5, -137.0], [-190.8, -130.8], [-182.6, -132.9], [-175.3, -134.8], [-166.6, -137.2], [-168.2, -143.2]],
    eave: 12.4, wall: tiles, wallUV: 1.2, plinth: { y: 0.1, c: '#c9b49a' },
    bands: [{ y0: 0, y1: 12.4, c: '#8a3a3a', s0: 2.9, s1: 3.1 }],
    openings: [
      { kind: 'win', s: 1.4, w: 2.4, y0: 0.3, h: 2.4, col: '#2c3034', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'door', s: 4.3, w: 0.9, y0: 0.05, h: 2.4, col: '#d9dcda', fill: 'glass', cols: 1, rows: 1, frame: wf },
      ...up21,
    ],
  });
  cb.box(W, h21.F, 3.3, 5.6, -0.01, 0.02, h21.g, h21.g + 3.0);
  // ---- José Guimarães 28 (west front, s from the north) ----
  const h28 = house(cb, {
    a: [-164.7, -163.9], b: [-163.5, -159.4], ring: [[-164.7, -163.9], [-163.5, -159.4], [-155.2, -161.6], [-156.5, -166.2]],
    eave: 3.7, wall: W, plinth: { y: 0.6, c: '#6a6f73' }, cornice: '#6a6f73',
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.35, col: '#1f4d38', fill: 'glass', cols: 1, rows: 2, frame: grey },
      { kind: 'win', s: 2.9, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: grey },
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.38, 0.22), h28.F, 1.2, 0.45, h28.g + 3.0);
  // ---- 25 de Abril 20 and 18 (south fronts, s from the west) ----
  const green = '#6cc040', gf = { c: green, w: 0.26 };
  const h20 = house(cb, {
    a: [-13.3, 232.6], b: [-3.4, 229.9], ring: [[-13.3, 232.6], [-3.4, 229.9], [-5.1, 223.4], [-7.1, 223.9], [-7.8, 221.4], [-5.7, 220.9], [-6.0, 219.8], [-13.9, 221.9], [-12.8, 225.9], [-14.9, 226.5]],
    eave: 3.4, parapet: 3.7, wall: W, plinth: { y: 0.5, c: green }, cornice: green,
    openings: [4.6, 6.8].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: gf, shutter: 0.95 })),
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.4, 0.24), h20.F, h20.L - 0.4, 0.45, h20.g + 2.9);
  const h18 = house(cb, {
    a: [4.2, 227.5], b: [11.6, 225.5], ring: [[4.2, 227.5], [11.6, 225.5], [10.6, 221.8], [3.2, 223.9]],
    eave: 3.2, wall: W, plinth: { y: 0.4, c: gr }, roof: false,
    openings: [4.4, 6.5].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: grey })),
  });
  rangeRoof(cb, h18.F, h18.L, 3.8, h18.g + 3.2, 1.5, 0.3, '#b5654a');
  // ---- Princesa 13 (east front, s from the south) ----
  const och = '#e2a84a', of = { c: och, w: 0.22 };
  house(cb, {
    a: [119.7, 193.8], b: [118.4, 188.6], ring: [[119.7, 193.8], [118.4, 188.6], [114.5, 189.7], [115.8, 194.8]],
    eave: 7.4, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.6, c: och },
    openings: [
      { kind: 'door2', s: 1.4, w: 1.2, y0: 0.05, h: 2.6, col: '#a85a3a', fill: 'panels', frame: of, arch: 0.3 },
      { kind: 'door2', s: 3.9, w: 1.2, y0: 0.05, h: 2.6, col: '#a85a3a', fill: 'panels', frame: of, arch: 0.3 },
      ...[2.2, 3.4].map((s): Opening => ({ kind: 'win', s, w: 0.5, y0: 4.6, h: 1.0, col: '#5a3a2a', fill: 'louvres', frame: wf })),
    ],
  });
}

const mod: RefModule = { name: 'ramirez-53-54-25abril-18-20', ids: [376223461, 376236573, 373901318, 281278064, 281331104, 285193141, 285207432, 285878908, 376978702, 376978701], build };
export default mod;

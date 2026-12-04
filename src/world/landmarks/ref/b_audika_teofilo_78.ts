// Rua Doutor Teófilo Braga 78 (the Audika hearing centre) / 78-A / 71, Rua do Exército prédios w376217317 /
// w376222510, Rua Dr. José Guimarães 47 and prédios w376217305 / w376217304, Rua Dom Pedro V 8, Avenida da República
// 245, the Arriaga prédio w376995216, Rua Dr. António Passos w377307032 and Rua Jacinto José de Andrade 63-A, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Teófilo Braga 78 (376971700 with 78-A 376971703 in its front), south front (s from the west): white with pink
//    panels: a pink door in a pink frame, the arched entrance, the Audika glass front under its blue sign; a curved pink
//    balcony with salmon rails above.
//  - Teófilo Braga 71 (376971691), east front: a high blank white wall with a white door.
//  - w376217317, east front (s from the south): grey marble below: windows, the glazed entrance, grilled low windows;
//    cream above with green panels over the windows and a grey balcony band.
//  - José Guimarães 47 (376217326), east front (s from the south): white with grey-green pilasters and frames: a
//    grilled window, a roller window, the arched white door under a little gable; white balustraded balconies above.
//  - w376217305, west front (s from the north): white over marble: roller windows with brown mosaic panels.
//  - w376217304, east front (s from the south): white with stone frames: the green door, a casement; a curved iron
//    balcony above.
//  - Dom Pedro V 8 (289703526), west front (s from the north): white: a brown garage door, roller windows in stone
//    frames; a long white-railed balcony.
//  - w376995216, west front (s from the north): white under a parapet with blue chevrons: a white door, the green garage
//    door, a grilled window.
//  - w376222510, west front (s from the north): white with stone frames: a big glazed window, brown louvres, the glazed
//    door under a row of small windows; salmon-railed balconies above.
//  - w377307032, south front (s from the west): white over grey with a yellow pilaster: the white grille double door, a
//    roller window, the green door.
//  - Jacinto 63-A (377307044), east front: the white grille door under a tiled roof.
//  - República 245 (376092898): a piece in the arcade block's east side (its mass here).
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Teófilo Braga 78 / Audika (south front, s from the west) ----
  const pk = '#e8a8a0';
  const h78 = house(cb, {
    a: [-341.7, 61.7], b: [-332.9, 59.5],
    ring: [[-341.7, 61.7], [-332.9, 59.5], [-336.2, 47.9], [-345.9, 50.4], [-345.2, 53.6], [-347.4, 54.1], [-344.1, 57.9], [-342.7, 57.6]],
    eave: 12.8, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    bands: [{ y0: 0.2, y1: 3.0, c: '#f0c8c0', s0: 0, s1: 1.8 }],
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.2, col: '#c86a6a', fill: 'panels', frame: { c: pk, w: 0.16 } },
      { kind: 'door', s: 3.0, w: 1.0, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#f2f2ee', w: 0.25 }, arch: 0.5 },
      { kind: 'win', s: 6.2, w: 4.0, y0: 0.1, h: 2.6, col: '#5a7a9a', cols: 2, rows: 1, frame: { c: '#2c2e30', w: 0.05 } },
      ...[1.6, 4.6, 7.6].flatMap((s) => [4.0, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.6, 9.4].map((y) => ({ s0: 2.2, s1: 6.4, y, d: 1.1, rail: '#c86a5a', edge: pk, front: '#f0c0b0', solid: 0.6 })),
  });
  cb.plane(textTex(256, 48, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#1f4ab8'; x.beginPath(); x.arc(24, 24, 14, 0, 7); x.fill(); x.font = 'bold 26px sans-serif'; x.fillText('Audika', 48, 32); x.font = '13px sans-serif'; x.fillText('Centros Auditivos', 150, 30); }), h78.F, 6.2, 0.04, h78.g + 3.0, 4.0, 0.7);
  const r703: P[] = [[-336.1, 58.1], [-333.8, 57.5], [-333.3, 59.6], [-335.6, 60.2]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r703, 0.3), h78.g - 0.5, h78.g + 12.6);
  // ---- Teófilo Braga 71 (east front, s from the south) ----
  house(cb, {
    a: [-328.0, 83.0], b: [-332.0, 67.1], ring: [[-328.0, 83.0], [-332.0, 67.1], [-341.3, 69.5], [-340.5, 72.6], [-338.0, 71.9], [-334.7, 84.6]],
    eave: 5.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [{ kind: 'door', s: 4.0, w: 0.9, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf }],
  });
  // ---- w376217317 (east front, s from the south) ----
  const marble = mats.tiles('#8a8e92', 0.8);
  const o317: Opening[] = [
    { kind: 'door', s: 7.2, w: 1.0, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f2f2ee', w: 0.2 } },
    ...[9.6, 12.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.2, h: 0.6, col: '#3a3c3e', fill: 'iron', frame: wf })),
    ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 1.6; s < 14; s += 2.8) for (const y0 of [3.8, 6.6, 9.4]) o317.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
  const h317 = house(cb, {
    a: [-229.4, -241.1], b: [-233.2, -254.8], ring: [[-229.4, -241.1], [-233.2, -254.8], [-241.5, -252.5], [-237.8, -238.8]],
    eave: 13.0, wall: mats.plaster('#f2ead4'), base: { y: 2.6, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5c6164' }, openings: o317,
  });
  cb.b.setUV(marble, 0.8);
  for (let s = 1.6; s < 14; s += 2.8) for (const y of [5.3, 8.1, 10.9]) cb.box(paintMat('#2f6a4a', 0.6, 0), h317.F, s - 0.8, s + 0.8, 0, 0.35, h317.g + y - 0.05, h317.g + y + 0.3);
  cb.box(paintMat('#5c6164', 0.7, 0), h317.F, 0, h317.L, 0, 1.0, h317.g + 2.8, h317.g + 3.2);
  // ---- José Guimarães 47 (east front, s from the south) ----
  const gg = '#8ab0a0', gf = { c: gg, w: 0.18 };
  const h47 = house(cb, {
    a: [-201.6, -265.4], b: [-203.6, -272.9], ring: [[-201.6, -265.4], [-203.6, -272.9], [-214.0, -270.3], [-216.0, -269.8], [-214.9, -266.1], [-212.4, -266.7], [-211.3, -262.8]],
    eave: 7.4, parapet: 7.8, wall: W, plinth: { y: 0.6, c: '#d8d4ca', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 7.8, c: gg, s0: 0.1, s1: 0.4 }, { y0: 0, y1: 7.8, c: gg, s0: 5.3, s1: 5.6 }],
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', fill: 'iron', frame: gf },
      { kind: 'win', s: 3.8, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', frame: gf, shutter: 0.9 },
      { kind: 'door', s: 6.6, w: 0.85, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: gf, arch: 0.3 },
      ...[1.6, 3.8].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.1, col: '#efefea', frame: gf, shutter: 0.6 })),
    ],
  });
  const bal = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 16, 3); x.fillRect(0, 13, 16, 3); x.beginPath(); x.ellipse(8, 8, 3, 6, 0, 0, 7); x.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(bal, 0.3);
  for (const s of [1.6, 3.8]) { cb.box(paintMat('#f4f2ec', 0.8, 0), h47.F, s - 0.9, s + 0.9, 0, 0.7, h47.g + 3.6, h47.g + 3.8); cb.box(bal, h47.F, s - 0.9, s + 0.9, 0.62, 0.7, h47.g + 3.8, h47.g + 4.6); }
  const gab = new THREE.Shape([new THREE.Vector2(-0.6, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.45)]);
  cb.geo(paintMat(gg, 0.8, 0), new THREE.ExtrudeGeometry(gab, { depth: 0.08, bevelEnabled: false }), h47.F, 6.6, 0.0, h47.g + 2.75);
  // ---- w376217305 (west front, s from the north) ----
  const mos = mats.tiles('#8a5a3a', 0.12);
  const o305: Opening[] = [];
  for (const s of [1.6, 4.4, 7.4, 9.6]) { o305.push({ kind: 'win', s, w: 1.2, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }); for (const y0 of [4.0, 6.8, 9.6]) o305.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); }
  const h305 = house(cb, {
    a: [-171.7, -304.2], b: [-168.9, -293.7], ring: [[-171.7, -304.2], [-168.9, -293.7], [-157.1, -296.8], [-157.3, -296.8], [-158.0, -299.3], [-156.7, -302.3], [-158.0, -307.8]],
    eave: 13.4, wall: W, plinth: { y: 1.0, c: '#e2dccf', stone: true }, openings: o305,
  });
  cb.b.setUV(mos, 0.12);
  for (const s of [7.4, 9.6]) cb.box(mos, h305.F, s - 0.6, s + 0.6, -0.01, 0.02, h305.g + 0.0, h305.g + 1.15);
  cb.box(mos, h305.F, 5.6, 6.6, -0.01, 0.02, h305.g + 1.0, h305.g + 2.4);
  // ---- w376217304 (east front, s from the south) ----
  const sf = { c: '#e2d8c4', w: 0.18, stone: true };
  house(cb, {
    a: [-147.7, -304.6], b: [-149.1, -310.1], ring: [[-147.7, -304.6], [-149.1, -310.1], [-158.0, -307.8], [-156.7, -302.3]],
    eave: 7.6, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'panels', frame: sf },
      { kind: 'win', s: 3.8, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: sf },
      { kind: 'win', s: 1.4, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: sf },
      { kind: 'french', s: 3.8, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: sf },
    ],
    balconies: [{ s0: 3.0, s1: 4.7, y: 3.5, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- Dom Pedro V 8 (west front, s from the north) ----
  house(cb, {
    a: [-30.0, 338.9], b: [-27.7, 347.5], ring: [[-30.0, 338.9], [-27.7, 347.5], [-13.1, 343.5], [-15.3, 335.1]],
    eave: 9.8, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.0, w: 1.6, y0: 0.05, h: 2.3, col: '#7a4a2a', fill: 'panels', frame: wf },
      ...[3.8, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#e2d8c4', w: 0.2 }, shutter: 0.9 })),
      ...[1.6, 4.2, 6.8].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.6].map((y) => ({ s0: 0.4, s1: 8.4, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- w376995216 (west front, s from the north) ----
  const h216 = house(cb, {
    a: [-348.5, -33.1], b: [-347.0, -27.9], ring: [[-348.5, -33.1], [-347.0, -27.9], [-340.1, -29.7], [-333.5, -31.5], [-334.8, -35.9], [-340.8, -34.4], [-341.0, -35.0]],
    eave: 3.6, parapet: 4.3, wall: mats.weathered('#f2f2ee'), wallUV: 2.5, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door2', s: 3.0, w: 1.9, y0: 0.05, h: 2.4, col: '#8aa890', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.7, w: 0.7, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: wf },
    ],
  });
  cb.plane(textTex(64, 16, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#2a4aa0'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 8, 16); x.lineTo(i * 8 + 4, 16); x.lineTo(i * 8 + 8, 0); x.lineTo(i * 8 + 4, 0); x.fill(); } }), h216.F, 2.7, 0.02, h216.g + 3.95, 2.4, 0.4);
  // ---- w376222510 (west front, s from the north) ----
  const h510 = house(cb, {
    a: [-294.6, -189.9], b: [-293.1, -184.3], ring: [[-294.6, -189.9], [-293.1, -184.3], [-277.9, -188.1], [-279.5, -194.0]],
    eave: 9.2, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 0.3, h: 2.0, col: '#c9d8e0', cols: 1, rows: 2, frame: { c: '#e2d8c4', w: 0.2 } },
      ...[2.5, 3.7].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 0.6, h: 1.5, col: '#5a3a22', fill: 'louvres', frame: { c: '#e2d8c4', w: 0.16 } })),
      { kind: 'door', s: 4.9, w: 0.8, y0: 0.05, h: 2.3, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e2d8c4', w: 0.16 } },
      ...[0.8, 1.6, 2.4].map((s): Opening => ({ kind: 'win', s, w: 0.6, y0: 2.4, h: 0.35, col: '#efefea', frame: wf })),
      ...[1.6, 4.2].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.6].map((y) => ({ s0: 0.4, s1: 5.4, y, d: 0.9, rail: '#d8806a', edge: '#ecebe6' })),
  });
  void h510;
  // ---- w377307032 (south front, s from the west; its other sides are shared walls) ----
  house(cb, {
    a: [-89.3, 332.0], b: [-84.6, 330.9], ring: [[-89.3, 332.0], [-84.6, 330.9], [-86.4, 323.9], [-88.0, 324.3], [-91.1, 325.0]],
    eave: 5.4, wall: W, plinth: { y: 1.4, c: '#9a9ea0', stone: true },
    bands: [{ y0: 0, y1: 5.4, c: '#e8c040', s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'door2', s: 1.2, w: 1.1, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'iron', frame: { c: '#9a9ea0', w: 0.14 } },
      { kind: 'win', s: 2.8, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 4.1, w: 0.75, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'panels', frame: wf },
    ],
  });
  // ---- Jacinto 63-A (east front) ----
  const h63 = house(cb, {
    a: [-109.9, 324.5], b: [-110.4, 322.5], ring: [[-109.9, 324.5], [-110.4, 322.5], [-113.6, 323.3], [-113.1, 325.3]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, roof: false,
    openings: [{ kind: 'door', s: 1.05, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: { c: '#d8d6cf', w: 0.14 } }],
  });
  rangeRoof(cb, h63.F, h63.L, 3.3, h63.g + 3.4, 1.2, 0.3, '#b5654a');
  // ---- República 245: a piece in the arcade block's east side ----
  const r898: P[] = [[6.6, -343.6], [7.3, -341.0], [3.7, -340.0], [3.0, -342.7]];
  cb.mass(paintMat('#f0c070', 0.9, 0), insetRing(r898, 0.3), cb.ground(r898[0]) - 0.5, cb.ground(r898[0]) + 12.0);
}

const mod: RefModule = {
  name: 'audika-teofilo-78',
  ids: [376971700, 376971703, 376971691, 376217317, 376217326, 376217305, 376217304, 289703526, 376995216, 376222510, 377307032, 377307044, 376092898],
  build,
};
export default mod;

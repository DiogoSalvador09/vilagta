// KW Flash Algarve and Clínica São Cristóvão on Arriaga (w376064957 / w376064958), the brown-banded Teófilo Braga prédios
// w376977586 / w376977585, the cream and pink Teófilo Braga blocks w1537677054 / w1537677057, the rest of the arcaded
// João de Deus block (w377271875, with Kaalu's), Rua São Gonçalo de Lagos 15 and prédio w377271846, and the Exército
// prédios w376254822 / w376254793 with Exército 44 / 46, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them.
//  - w376064957, west front (s from the north): dark granite under a white KW FLASH ALGARVE fascia: the glazed door,
//    poster windows, a window with vertical blinds.
//  - Arriaga 62 (376064958), south front (s from the west): dark granite: the frosted clinic window under transom
//    lights, with the clinic's green-cross sign.
//  - w376977586 / w376977585, east fronts (s from the south): white with brown floor bands and brown window surrounds:
//    louvred windows, small windows, the brown door; brown-fronted balconies.
//  - w1537677054, south front (s from the west): cream with red pilaster stripes and a pink arch over the centre bay:
//    windows, the arched entrance; small balconies.
//  - w1537677057, north front (s from the east): pink with a red stripe over stone: roller windows in stone frames, the
//    arched entrance; black-railed balconies above.
//  - w377271875, west front (s from the north): the same pink arcade of round columns over cream tiles: the glazed door
//    under an azulejo panel, Kaalu's shop front; white-railed balconies above.
//  - São Gonçalo de Lagos 15 (717516797), west front (s from the north): white tiles below with roller windows and low
//    vents; cream floors with white-barred balconies above.
//  - w377271846, east front (s from the south): a white single storey under a tile roof: casements with brown shutters in
//    yellow frames either side of the brown door.
//  - w376254822, east front (s from the south): white: a roller window, the glazed door behind a green grille gate, a
//    grey stone shop front; sage balconies with green X rails above.
//  - w376254793, west front (s from the north): white over grey marble: the brown glazed double door under an arched
//    fanlight, arched white french windows; an overhang above.
//  - Exército 44 / 46 (376071565 / 376071564), south front: the white garage door with green grille panels, a window with
//    a green X rail; a sage balcony above.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true }, gran = mats.tiles('#4a4c50', 0.5);
  // ---- KW Flash Algarve (west front, s from the north) ----
  const hk = house(cb, {
    a: [-426.5, -64.7], b: [-424.1, -56.2], ring: [[-426.5, -64.7], [-424.1, -56.2], [-415.4, -58.7], [-411.3, -59.9], [-413.5, -68.2], [-421.3, -66.1]],
    eave: 14.0, wall: mats.plaster('#f2e4c8'), base: { y: 3.0, m: gran }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 1.4, w: 1.0, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 3.0, w: 1.3, y0: 0.3, h: 2.2, col: '#f2f2ee', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 5.4, w: 2.2, y0: 0.4, h: 2.0, col: '#e8e4dc', fill: 'louvres', frame: wf },
      { kind: 'win', s: 7.8, w: 1.4, y0: 0.3, h: 2.2, col: '#f2f2ee', cols: 1, rows: 1, frame: wf },
      ...[2.0, 5.0, 7.6].flatMap((s) => [4.0, 7.0, 9.9, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.plane(textTex(512, 64, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#c8282a'; x.font = 'bold 40px sans-serif'; x.fillText('kw', 16, 46); x.fillStyle = '#3a3c3e'; x.font = 'bold 34px sans-serif'; x.fillText('FLASH ALGARVE', 82, 46); }), hk.F, 3.6, 0.04, hk.g + 2.65, 4.6, 0.55);
  // ---- Arriaga 62 (south front, s from the west) ----
  const h62 = house(cb, {
    a: [-421.4, -46.2], b: [-412.7, -48.7], ring: [[-421.4, -46.2], [-412.7, -48.7], [-415.4, -58.7], [-424.1, -56.2]],
    eave: 13.6, wall: mats.plaster('#f2e4c8'), base: { y: 3.0, m: gran }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [
      { kind: 'win', s: 2.2, w: 2.4, y0: 0.4, h: 2.0, col: '#e8eaea', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 4.6, w: 2.4, y0: 0.4, h: 2.0, col: '#e8e4dc', fill: 'louvres', frame: wf },
      ...[2.2, 4.6].map((s): Opening => ({ kind: 'win', s, w: 2.4, y0: 2.55, h: 0.35, col: '#c9d0d4', frame: wf })),
      { kind: 'door', s: 7.6, w: 1.0, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      ...[2.0, 5.0, 7.6].flatMap((s) => [4.0, 7.0, 9.9].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.plane(textTex(256, 128, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#2f8a4a'; x.font = 'bold 30px sans-serif'; x.fillText('Clínica', 16, 40); x.fillText('São Cristóvão', 16, 76); x.fillRect(200, 30, 12, 44); x.fillRect(184, 46, 44, 12); x.fillStyle = '#2f8a4a'; x.fillRect(0, 92, 256, 36); x.fillStyle = '#ffffff'; x.font = 'bold 26px sans-serif'; x.fillText('FISIOTERAPIA', 16, 120); }), h62.F, 6.6, 0.05, h62.g + 1.9, 1.5, 0.75);
  // ---- w376977586 / w376977585 (east fronts, s from the south): brown bands ----
  const brn = '#7a4430';
  const banded = (a: P, b: P, ring: P[], wins: number[], door?: number) => {
    const ops: Opening[] = [];
    for (const s of wins) for (const y0 of [1.0, 3.9, 6.8]) ops.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: { c: brn, w: 0.22 } });
    if (door !== undefined) ops.push({ kind: 'door', s: door, w: 0.9, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'panels', frame: { c: brn, w: 0.2 } });
    const h = house(cb, { a, b, ring, eave: 10.4, wall: W, plinth: { y: 0.6, c: brn }, openings: ops, bands: [2.9, 5.8, 8.7].map((y) => ({ y0: y, y1: y + 0.35, c: brn, p: 0.04 })) });
    return h;
  };
  banded([-412.1, 43.3], [-414.8, 33.1], [[-412.1, 43.3], [-414.8, 33.1], [-423.5, 35.4], [-422.9, 37.9], [-420.9, 45.6]], [1.6, 4.4, 7.4, 9.6]);
  const h585 = banded([-414.8, 33.1], [-416.7, 25.8], [[-414.8, 33.1], [-416.7, 25.8], [-428.3, 28.9], [-425.8, 38.7], [-422.9, 37.9], [-423.5, 35.4]], [1.4, 5.6], 3.6);
  for (const y of [3.4, 6.3]) for (const s of [1.4, 5.6]) cb.box(paintMat('#f4f4f0', 0.8, 0), h585.F, s - 0.8, s + 0.8, 0, 0.7, h585.g + y, h585.g + y + 0.9);
  // ---- w1537677054 (south front, s from the west) ----
  const red = '#c8484a';
  const o054: Opening[] = [{ kind: 'door', s: 7.5, w: 1.3, y0: 0.05, h: 2.7, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.18 }, arch: 0.6 }];
  for (const s of [1.6, 3.8, 11.2, 13.4]) for (const y0 of [1.0, 3.9, 6.8, 9.7, 12.6]) o054.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  for (const y0 of [3.9, 6.8, 9.7, 12.6]) o054.push({ kind: 'win', s: 7.5, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  const h054 = house(cb, {
    a: [-384.2, 192.3], b: [-369.5, 189.0], ring: [[-384.2, 192.3], [-369.5, 189.0], [-372.8, 174.7], [-387.7, 178.5]],
    eave: 15.2, wall: mats.plaster('#f2dcb0'), plinth: { y: 0.4, c: '#d6d3cb' }, openings: o054,
    bands: [{ y0: 0.4, y1: 15.2, c: '#f0c8b0', s0: 5.4, s1: 9.6 }, ...[0.4, 14.5].map((s) => ({ y0: 0.4, y1: 15.2, c: red, s0: s, s1: s + 0.25 }))],
    balconies: [3.7, 6.6, 9.5, 12.4].flatMap((y) => [3.8, 11.2].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.6, rail: '#2f6a4a', edge: '#ecebe6' }))),
  });
  const ar = new THREE.Shape(); ar.moveTo(-1.8, 0); ar.lineTo(-1.8, 2.0); ar.absarc(0, 2.0, 1.8, Math.PI, 0, true); ar.lineTo(1.8, 0);
  const hl = new THREE.Path(); hl.moveTo(-1.6, 0); hl.lineTo(1.6, 0); hl.lineTo(1.6, 2.0); hl.absarc(0, 2.0, 1.6, 0, Math.PI, false); hl.lineTo(-1.6, 0); ar.holes.push(hl);
  cb.geo(paintMat('#f4f0e6', 0.7, 0), new THREE.ExtrudeGeometry(ar, { depth: 0.08, bevelEnabled: false }), h054.F, 7.5, 0.0, h054.g + 11.6);
  // ---- w1537677057 (north front, s from the east) ----
  const o057: Opening[] = [
    ...[3.4, 7.8].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 1.2, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 })),
    { kind: 'win', s: 3.4, w: 1.4, y0: 0.15, h: 0.5, col: '#3a3c3e', fill: 'iron', frame: wf },
    { kind: 'door', s: 11.4, w: 1.2, y0: 0.05, h: 2.7, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: { c: '#f2f2ee', w: 0.2 }, arch: 0.55 },
    { kind: 'win', s: 14.4, w: 1.3, y0: 1.2, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
  ];
  for (const s of [3.4, 7.8, 11.4, 14.4]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o057.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  house(cb, {
    a: [-383.8, 149.1], b: [-399.2, 153.3], ring: [[-383.8, 149.1], [-399.2, 153.3], [-395.3, 166.6], [-380.9, 162.7]],
    eave: 15.4, wall: mats.plaster('#f0c8c0'), plinth: { y: 0.9, c: '#e2d8c4', stone: true }, openings: o057,
    bands: [{ y0: 0, y1: 15.4, c: '#c84a2a', s0: 0.8, s1: 1.2, mat: mats.tiles('#b8482a', 0.12) }, { y0: 3.1, y1: 3.4, c: '#f2f2ee', p: 0.06 }],
    balconies: [3.7, 6.6, 9.5, 12.4].flatMap((y) => [7.8, 14.4].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 0.7, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- w377271875 (west front, s from the north): the arcade continues ----
  const r875: P[] = [[-179.0, 379.8], [-175.2, 394.7], [-160.3, 391.1], [-163.3, 379.1], [-164.7, 379.4], [-165.5, 376.4]];
  const pk = '#f0c4b4', col = paintMat('#e8b0a0', 0.6, 0);
  const o875: Opening[] = [];
  for (let s = 1.8, i = 0; s < 14.6; s += 3.4, i++) {
    o875.push(i === 1 ? { kind: 'door', s, w: 1.0, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'panels', frame: { c: '#2f5a3a', w: 0.08 } } : i === 3 ? { kind: 'door2', s, w: 1.8, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#2f5a3a', w: 0.08 } }
      : { kind: 'win', s, w: 2.0, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#2f5a3a', w: 0.08 } });
    for (const y0 of [4.2, 7.1, 10.0]) o875.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.5, arch: 0.25 });
  }
  const h875 = house(cb, {
    a: [-179.0, 379.8], b: [-175.2, 394.7], ring: r875,
    eave: 13.6, wall: mats.plaster(pk), base: { y: 3.2, m: mats.tiles('#e8dcc4', 0.6) }, plinth: { y: 0.05, c: '#b8ac98' }, openings: o875,
    balconies: [3.9, 6.8, 9.7].flatMap((y) => [3.5, 10.3].map((s) => ({ s0: s - 1.6, s1: s + 1.6, y, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' }))),
  });
  for (let s = 0.3; s <= h875.L - 0.2; s += 3.4) { cb.geo(col, new THREE.CylinderGeometry(0.24, 0.24, 3.0, 14), h875.F, s, 0.32, h875.g + 1.5); cb.box(paintMat('#d8cbb8', 0.8, 0), h875.F, s - 0.3, s + 0.3, 0.02, 0.62, h875.g, h875.g + 0.3); }
  cb.box(paintMat('#e8b0a0', 0.8, 0), h875.F, 0, h875.L, 0, 0.7, h875.g + 3.0, h875.g + 3.4);
  const az = mats.azulejo('#2f4f9f', '#8fa8d8');
  cb.b.setUV(az, 0.3);
  cb.box(az, h875.F, 4.6, 5.8, 0, 0.03, h875.g + 2.65, h875.g + 3.0);
  cb.plane(textTex(256, 48, (x) => { x.fillStyle = '#2a2c2e'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#f2ead8'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.fillText("KAALU'S", 128, 34); }), h875.F, 12.0, 0.05, h875.g + 2.75, 1.6, 0.32);
  // ---- São Gonçalo de Lagos 15 (west front, s from the north) ----
  const o797: Opening[] = [];
  for (let s = 2.0; s < 19.8; s += 3.2) { o797.push({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }, { kind: 'win', s, w: 0.9, y0: 0.15, h: 0.4, col: '#3a3c3e', fill: 'iron', frame: wf }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o797.push({ kind: 'french', s, w: 1.4, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }); }
  house(cb, {
    a: [-19.9, 412.4], b: [-14.1, 432.2], ring: [[-19.9, 412.4], [-14.1, 432.2], [0.6, 428.1], [-4.9, 408.3]],
    eave: 15.6, wall: mats.plaster('#f2e4c0'), base: { y: 3.0, m: mats.tiles('#eceae4', 0.6) }, plinth: { y: 0.05, c: '#c9c6be' }, openings: o797,
    balconies: [3.6, 6.5, 9.4, 12.3].flatMap((y) => [[0.8, 5.6], [7.2, 12.0], [13.6, 18.4]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }))),
  });
  // ---- w377271846 (east front, s from the south) ----
  const yf = { c: '#e8c050', w: 0.16 };
  const h846 = house(cb, {
    a: [-34.5, 423.4], b: [-36.3, 416.8], ring: [[-34.5, 423.4], [-36.3, 416.8], [-44.4, 418.9], [-42.6, 425.5]],
    eave: 3.2, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: yf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#5a3a22', fill: 'panels', frame: yf },
      { kind: 'win', s: 5.4, w: 0.9, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: yf },
    ],
  });
  for (const s of [1.6, 5.4]) for (const d of [-1, 1]) cb.box(paintMat('#5a3a22', 0.7, 0), h846.F, s + d * 0.75 - 0.25, s + d * 0.75 + 0.25, 0, 0.06, h846.g + 0.9, h846.g + 2.1);
  rangeRoof(cb, h846.F, h846.L, 8.0, h846.g + 3.2, 1.6, 0.35, '#c8703a');
  // ---- w376254822 (east front, s from the south) ----
  const gr = '#2f6a4a';
  const h822 = house(cb, {
    a: [-361.3, -200.6], b: [-363.5, -208.8], ring: [[-361.3, -200.6], [-363.5, -208.8], [-375.1, -205.8], [-373.0, -197.6]],
    eave: 12.6, wall: W, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    bands: [{ y0: 0, y1: 3.0, c: '#8a8e92', s0: 5.6, s1: 8.5, mat: mats.tiles('#7d8288', 0.5) }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'iron', frame: wf },
      { kind: 'win', s: 7.0, w: 2.2, y0: 0.4, h: 2.2, col: '#3a4046', cols: 2, rows: 1, frame: dk },
      ...[2.0, 5.4].flatMap((s) => [3.9, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
  });
  for (const y of [3.6, 6.5, 9.3]) { cb.box(paintMat('#c8d4b0', 0.8, 0), h822.F, 0.8, 6.6, 0, 0.9, h822.g + y, h822.g + y + 0.6); for (const k of [0, 1]) for (let s = 1.6; s < 6.6; s += 1.6) { const x = new THREE.BoxGeometry(1.7, 0.05, 0.05); x.rotateZ(k ? 0.3 : -0.3); cb.geo(paintMat(gr, 0.6, 0), x, h822.F, s, 0.88, h822.g + y + 0.85); } }
  // ---- w376254793 (west front, s from the north) ----
  const h793 = house(cb, {
    a: [-361.0, -236.3], b: [-357.7, -223.1], ring: [[-361.0, -236.3], [-357.7, -223.1], [-348.6, -225.3], [-349.9, -230.0], [-352.4, -238.7]],
    eave: 12.4, wall: W, plinth: { y: 0.9, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door2', s: 3.4, w: 2.0, y0: 0.05, h: 2.6, col: '#6a4228', fill: 'glass', cols: 4, rows: 2, frame: { c: '#f2f2ee', w: 0.14 }, arch: 0.55 },
      ...[6.4, 8.6].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 0.3, h: 2.3, col: '#efefea', cols: 2, rows: 4, frame: { c: '#f2f2ee', w: 0.12 }, arch: 0.45 })),
      ...[2.0, 5.2, 8.4, 11.4].flatMap((s) => [4.2, 7.1, 10.0].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h793.F, 0, h793.L, 0, 1.0, h793.g + 3.2, h793.g + 3.5);
  // ---- Exército 44 / 46: the garage and the X-railed window ----
  const r44: P[] = [[-376.8, -190.3], [-371.0, -191.8], [-371.6, -194.2], [-377.4, -192.7]];
  const h44 = house(cb, {
    a: [-376.8, -190.3], b: [-371.0, -191.8], ring: r44, mass: false,
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door2', s: 1.6, w: 2.6, y0: 0.05, h: 2.6, col: '#f2f2ee', fill: 'iron', frame: wf },
      { kind: 'win', s: 4.4, w: 2.0, y0: 0.6, h: 1.8, col: '#c9d0d4', cols: 3, rows: 2, frame: { c: gr, w: 0.08 } },
    ],
  });
  for (const k of [0, 1]) { const x = new THREE.BoxGeometry(2.0, 0.05, 0.05); x.rotateZ(k ? 0.35 : -0.35); cb.geo(paintMat(gr, 0.6, 0), x, h44.F, 4.4, 0.05, h44.g + 1.0); }
  cb.box(paintMat('#c8d4b0', 0.8, 0), h44.F, 3.2, 5.8, 0, 0.9, h44.g + 3.6, h44.g + 4.2);
  for (const r of [[[-373.5, -193.1], [-371.4, -193.6], [-371.0, -191.8], [-373.0, -191.3]], [[-375.2, -190.7], [-376.8, -190.3], [-377.3, -192.1], [-375.7, -192.6]]] as P[][]) cb.mass(paintMat('#f4f4f0', 0.9, 0), insetRing(r, 0.1), h44.g - 0.5, h44.g + 12.0);
}

const mod: RefModule = {
  name: 'kw-flash-clinica-brown-bands',
  ids: [376064957, 376064958, 376977586, 376977585, 1537677054, 1537677057, 377271875, 717516797, 377271846, 376254822, 376254793, 376071565, 376071564],
  build,
};
export default mod;

// Rua Doutor Teófilo Braga 73 (the La Suisse café and imobueno) / 80 and prédio w376977567, Rua 25 de Abril 69 and
// prédio w1537677047, Rua Dr. José Guimarães 51 and prédio w376217332, Rua D. Pedro V 6, Rua Jacinto José de Andrade 61,
// Rua João de Deus 64 / 29, Rua do Exército 27-A and Rua Doutor Manuel d'Arriaga 41, from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Teófilo Braga 73 (376971690), north front (s from the east): orange stone tiles below: the imobueno shop windows,
//    a grey door, La Suisse's glazed front under a white pergola with a canvas roof; white above with thick yellow floor
//    bands, yellow panels and white-railed balconies.
//  - Teófilo Braga 80 (376971701), south front: yellow: a shop window under a black awning; an iron balcony above.
//  - w376977567, north front (s from the east): white with a yellow band: a louvred window, a casement with open brown
//    shutters, the brown door in a stone frame; white balustraded balconies with brown louvres above.
//  - 25 de Abril 69 (377303000), north front (s from the east): white below with red-framed glazed fronts; pink above
//    with a porthole and balconies.
//  - w1537677047, south front (s from the west): a pink block with white frames: roller windows and small balconies, a
//    centre bay under a tall arch with the arched glazed entrance.
//  - José Guimarães 51 (376217328), east front (s from the south): grey stone cladding below: two roller windows, the
//    dark entrance; white above with a glass balcony and dark-framed windows.
//  - w376217332, west front (s from the north): white over marble: two dark roller garage doors in marble surrounds under
//    a grey slab; windows above.
//  - Dom Pedro V 6 (289703528), west front (s from the north): white: a door, a roller window, a brown-framed window; a
//    white-railed balcony above.
//  - Jacinto 61 (377303033), east front (s from the south): white over grey stone: the brown shop window with blinds, the
//    brown door under a transom.
//  - João de Deus 64 (377303029): west front green tiles below: the white door, a louvred window; a balcony with green
//    shutters above; south front white over grey: green louvred windows.
//  - João de Deus 29 (377303009), east front (s from the south): white with blue frames and corner bands under a
//    pierced-block parapet: a brown louvred window, the brown door.
//  - Arriaga 41 (376995209), west front (s from the north): a white single storey under a hatched parapet: roller
//    windows, a grille door, a white door.
//  - Exército 27-A (377002123): a notch in Exército 27's front (mass only).
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Teófilo Braga 73: La Suisse / imobueno (north front, s from the east) ----
  const yl = '#f0b830', dk = { c: '#2a2c2e', w: 0.07 };
  const o73: Opening[] = [
    { kind: 'win', s: 2.4, w: 3.4, y0: 0.5, h: 2.0, col: '#c9ccce', cols: 3, rows: 1, frame: dk },
    { kind: 'door', s: 5.0, w: 0.9, y0: 0.05, h: 2.5, col: '#9aa0a4', fill: 'panels', frame: dk },
    { kind: 'door2', s: 7.2, w: 1.8, y0: 0.05, h: 2.5, col: '#3a4046', fill: 'glass', cols: 2, rows: 2, frame: dk },
    { kind: 'win', s: 10.6, w: 3.6, y0: 0.4, h: 2.1, col: '#3a4046', cols: 3, rows: 1, frame: dk },
    { kind: 'win', s: 13.8, w: 2.2, y0: 0.4, h: 2.1, col: '#3a4046', cols: 2, rows: 1, frame: dk },
  ];
  for (const s of [1.8, 4.8, 7.8, 10.8, 13.8]) for (const y0 of [3.9, 6.9, 9.9]) o73.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h73 = house(cb, {
    a: [-338.0, 71.9], b: [-353.0, 76.0],
    ring: [[-338.0, 71.9], [-353.0, 76.0], [-349.0, 90.5], [-334.2, 86.7], [-334.7, 84.6]],
    eave: 13.2, wall: W, base: { y: 2.9, m: mats.tiles('#c8783a', 0.5) }, plinth: { y: 0.05, c: '#5c6164' }, openings: o73,
    bands: [3.0, 6.0, 9.0, 12.0].map((y) => ({ y0: y, y1: y + 0.55, c: yl, p: 0.06 })),
    balconies: [3.6, 6.6].map((y) => ({ s0: 0.6, s1: 6.2, y, d: 0.9, rail: '#f2f2ee', edge: yl })),
  });
  for (const s of [3.3, 9.3, 12.3]) for (const y of [3.55, 6.55, 9.55]) cb.box(paintMat(yl, 0.8, 0), h73.F, s - 0.6, s + 0.6, -0.01, 0.03, h73.g + y, h73.g + y + 2.4);
  const sg = (txt: string, sub: string, w: number) => textTex(320, 64, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 320, 64); x.fillStyle = '#d8282a'; x.font = 'bold italic 34px sans-serif'; x.fillText(txt, 12, 38); x.fillStyle = '#2a2c2e'; x.font = '11px sans-serif'; x.fillText(sub, 12, 56); void w; });
  cb.plane(sg('imobueno', 'Imobiliária · Real Estate · Agence Immobilière', 3.4), h73.F, 2.4, 0.18, h73.g + 2.45, 3.0, 0.6);
  cb.plane(textTex(256, 32, (x) => { x.fillStyle = '#2a3a2e'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#e8e2c8'; x.font = 'bold 20px serif'; x.fillText('LA SUISSE', 70, 23); }), h73.F, 9.6, 0.18, h73.g + 2.65, 4.0, 0.4);
  // the pergola: white posts and frame, a canvas roof
  const pw = paintMat('#f2f2ee', 0.6, 0.1), can = paintMat('#e8e0cc', 0.9, 0);
  for (const s of [6.4, 10.4, 14.4]) cb.box(pw, h73.F, s - 0.07, s + 0.07, 3.9, 4.05, h73.g, h73.g + 2.7);
  cb.box(pw, h73.F, 6.3, 14.5, 0, 4.05, h73.g + 2.7, h73.g + 2.82);
  cb.box(can, h73.F, 6.3, 14.5, 0, 4.0, h73.g + 2.82, h73.g + 2.86);
  // ---- Teófilo Braga 80 (south front) ----
  const h80 = house(cb, {
    a: [-347.0, 63.2], b: [-344.3, 62.4], ring: [[-347.0, 63.2], [-344.3, 62.4], [-344.9, 60.0], [-347.7, 60.7]],
    eave: 12.4, wall: mats.plaster('#f0d888'), plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.4, w: 2.2, y0: 0.4, h: 2.2, col: '#c9ccce', cols: 1, rows: 1, frame: dk },
      ...[3.9, 6.9, 9.6].map((y0): Opening => ({ kind: 'french', s: 1.4, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [3.7, 6.7, 9.4].map((y) => ({ s0: 0.6, s1: 2.2, y, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#1d1e20', 0.7, 0), h80.F, 0.2, 2.6, 0, 1.0, h80.g + 2.6, h80.g + 2.9);
  // ---- w376977567 (north front, s from the east) ----
  const h567 = house(cb, {
    a: [-347.0, 7.0], b: [-359.7, 10.2], ring: [[-347.0, 7.0], [-359.7, 10.2], [-358.1, 16.3], [-345.4, 13.1]],
    eave: 7.2, wall: W, plinth: { y: 0.5, c: '#e2dccf', stone: true },
    bands: [{ y0: 3.0, y1: 3.2, c: '#e8c060', p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'win', s: 5.0, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 8.6, w: 0.9, y0: 0.05, h: 2.4, col: '#5a3a22', fill: 'panels', frame: { c: '#e2d8c4', w: 0.2, stone: true } },
      ...[5.0, 10.4].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.6, h: 2.1, col: '#5a3a22', fill: 'louvres', frame: wf })),
    ],
  });
  for (const s of [5.0]) for (const d of [-1, 1]) cb.box(paintMat('#5a3a22', 0.7, 0), h567.F, s + d * 0.85 - 0.3, s + d * 0.85 + 0.3, 0, 0.06, h567.g + 1.0, h567.g + 2.3);
  const balu = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 16, 3); x.fillRect(0, 13, 16, 3); x.beginPath(); x.ellipse(8, 8, 3, 6, 0, 0, 7); x.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(balu, 0.3);
  for (const s of [5.0, 10.4]) { cb.box(paintMat('#f4f2ec', 0.8, 0), h567.F, s - 1.0, s + 1.0, 0, 0.7, h567.g + 3.4, h567.g + 3.6); cb.box(balu, h567.F, s - 1.0, s + 1.0, 0.62, 0.7, h567.g + 3.6, h567.g + 4.5); }
  // ---- 25 de Abril 69 (north front, s from the east) ----
  const rd = { c: '#c8282a', w: 0.09 };
  const h69 = house(cb, {
    a: [-187.5, 286.8], b: [-201.5, 290.5],
    ring: [[-187.5, 286.8], [-201.5, 290.5], [-201.0, 292.2], [-198.1, 291.5], [-197.4, 294.4], [-200.2, 295.2], [-199.8, 297.0], [-187.5, 293.9], [-188.0, 291.8], [-186.2, 291.3]],
    eave: 11.8, wall: mats.plaster('#f0c4b4'), base: { y: 3.0, m: W }, plinth: { y: 0.15, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 2.0, w: 2.6, y0: 0.3, h: 2.4, col: '#b8c0c4', cols: 3, rows: 3, frame: rd },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#d6d3cb', fill: 'panels', frame: wf },
      { kind: 'win', s: 8.6, w: 4.4, y0: 0.2, h: 2.6, col: '#c9d0d4', cols: 3, rows: 3, frame: rd },
      { kind: 'door', s: 12.2, w: 1.1, y0: 0.05, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: rd },
      ...[2.0, 5.6, 9.2, 12.6].flatMap((s) => [3.9, 6.9, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7, 9.4].flatMap((y) => [[1.0, 3.0], [8.2, 10.2]].map(([s0, s1]) => ({ s0, s1, y, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' }))),
  });
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.45, 0.08, 6, 20), h69.F, 5.6, 0.03, h69.g + 4.9);
  // ---- w1537677047 (south front, s from the west) ----
  const o047: Opening[] = [];
  for (const s of [1.6, 4.4, 12.8, 15.6]) for (const y0 of [1.0, 3.9, 6.8, 9.7, 12.6]) o047.push({ kind: y0 > 2 && (s === 4.4 || s === 12.8) ? 'french' : 'win', s, w: 1.1, y0: y0 > 2 && (s === 4.4 || s === 12.8) ? y0 - 0.5 : y0, h: y0 > 2 && (s === 4.4 || s === 12.8) ? 2.0 : 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  for (const y0 of [3.9, 6.8, 9.7, 12.6]) o047.push({ kind: 'win', s: 8.6, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  o047.push({ kind: 'door', s: 8.6, w: 1.4, y0: 0.05, h: 2.8, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.16 }, arch: 0.6 });
  const h047 = house(cb, {
    a: [-277.7, 230.7], b: [-261.0, 226.2], ring: [[-277.7, 230.7], [-261.0, 226.2], [-264.3, 214.7], [-280.7, 219.3]],
    eave: 15.4, wall: mats.plaster('#f0b8a8'), plinth: { y: 0.4, c: '#d6d3cb' }, openings: o047,
    bands: [{ y0: 0.4, y1: 15.4, c: '#e8a090', s0: 6.8, s1: 10.4 }, { y0: 0, y1: 15.4, c: '#f2f2ee', s0: 0, s1: 0.3 }, { y0: 0, y1: 15.4, c: '#f2f2ee', s0: 17.0, s1: 17.3 }],
    balconies: [3.7, 6.6, 9.5, 12.4].flatMap((y) => [4.4, 12.8].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  const arch = new THREE.Shape(); arch.moveTo(-1.6, 0); arch.lineTo(-1.6, 3.0); arch.absarc(0, 3.0, 1.6, Math.PI, 0, true); arch.lineTo(1.6, 0);
  const hole = new THREE.Path(); hole.moveTo(-1.35, 0); hole.lineTo(1.35, 0); hole.lineTo(1.35, 3.0); hole.absarc(0, 3.0, 1.35, 0, Math.PI, false); hole.lineTo(-1.35, 0); arch.holes.push(hole);
  cb.geo(paintMat('#f2f2ee', 0.7, 0), new THREE.ExtrudeGeometry(arch, { depth: 0.08, bevelEnabled: false }), h047.F, 8.6, 0.0, h047.g + 10.4);
  // ---- José Guimarães 51 (east front, s from the south) ----
  const dkf = { c: '#2a2c2e', w: 0.08 };
  const h51 = house(cb, {
    a: [-205.4, -279.6], b: [-207.0, -285.7], ring: [[-205.4, -279.6], [-207.0, -285.7], [-217.3, -283.2], [-215.7, -277.0]],
    eave: 10.4, wall: W, base: { y: 3.0, m: mats.tiles('#b8b4aa', 0.6) }, plinth: { y: 0.05, c: '#8a8e92' },
    openings: [
      ...[1.4, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 0.8, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 })),
      { kind: 'door', s: 5.4, w: 1.0, y0: 0.05, h: 2.7, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dkf },
      ...[1.6, 4.4].flatMap((s) => [3.6, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.8, y0, h: 2.3, col: '#c9d0d4', cols: 2, rows: 1, frame: dkf }))),
    ],
  });
  const gls = new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
  for (const y of [3.3, 6.5]) { cb.box(paintMat('#f2f2ee', 0.8, 0), h51.F, 0, h51.L, 0, 1.0, h51.g + y, h51.g + y + 0.2); cb.box(gls, h51.F, 0, h51.L, 0.95, 1.0, h51.g + y + 0.2, h51.g + y + 1.2); }
  // ---- w376217332 (west front, s from the north) ----
  const mar = { c: '#d8d4cc', w: 0.3, stone: true };
  const h332 = house(cb, {
    a: [-229.6, -273.8], b: [-227.6, -266.6], ring: [[-229.6, -273.8], [-227.6, -266.6], [-218.9, -268.8], [-217.6, -269.1], [-219.6, -276.4]],
    eave: 9.4, wall: W, plinth: { y: 0.4, c: '#d8d4cc', stone: true },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.0, y0: 0.05, h: 2.4, col: '#2a2c2e', fill: 'louvres', frame: mar },
      { kind: 'door2', s: 4.9, w: 2.6, y0: 0.05, h: 2.4, col: '#2a2c2e', fill: 'louvres', frame: mar },
      ...[1.8, 4.9].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#6a6e72', 0.7, 0), h332.F, 0, h332.L, 0, 0.6, h332.g + 2.8, h332.g + 3.1);
  // ---- Dom Pedro V 6 (west front, s from the north) ----
  house(cb, {
    a: [-27.7, 347.5], b: [-25.4, 355.8], ring: [[-27.7, 347.5], [-25.4, 355.8], [-10.8, 352.1], [-13.1, 343.5]],
    eave: 9.8, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 3.4, w: 1.6, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#e2d8c4', w: 0.2 }, shutter: 0.95 },
      { kind: 'win', s: 6.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { c: '#7a4a2a', w: 0.08 }, shutter: 0.35 },
      ...[1.6, 4.4, 7.0].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.6].map((y) => ({ s0: 0.4, s1: 8.2, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- Jacinto 61 (east front, s from the south) ----
  const br = { c: '#5a3a22', w: 0.1 };
  house(cb, {
    a: [-108.1, 330.7], b: [-109.7, 325.1], ring: [[-108.1, 330.7], [-109.7, 325.1], [-120.6, 327.9], [-119.8, 331.0], [-121.4, 331.4], [-120.7, 334.0]],
    eave: 4.2, wall: W, plinth: { y: 0.8, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'win', s: 2.0, w: 2.8, y0: 0.8, h: 1.9, col: '#d8d2c0', fill: 'louvres', frame: br },
      { kind: 'win', s: 2.0, w: 2.8, y0: 2.75, h: 0.4, col: '#c9ccce', cols: 3, rows: 1, frame: br },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.6, col: '#5a3a22', fill: 'panels', frame: br },
      { kind: 'win', s: 4.4, w: 0.9, y0: 2.75, h: 0.4, col: '#c9ccce', frame: br },
    ],
  });
  // ---- João de Deus 64 (west + south fronts) ----
  const r64: P[] = [[-136.6, 325.8], [-135.1, 331.1], [-123.6, 328.0], [-125.1, 322.7], [-128.7, 323.7]];
  const gt = mats.tiles('#2f6a3a', 0.15), gsh = '#2f6a4a';
  const h64 = house(cb, {
    a: [-136.6, 325.8], b: [-135.1, 331.1], ring: r64, mass: false,
    eave: 7.6, wall: W, base: { y: 2.9, m: gt, uv: 0.15 }, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf, arch: 0.25 },
      { kind: 'win', s: 3.2, w: 1.2, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'french', s: 3.2, w: 1.2, y0: 3.6, h: 2.1, col: gsh, fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.2, s1: 5.3, y: 3.3, d: 1.0, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  cb.b.setUV(gt, 0.15);
  house(cb, {
    a: [-135.1, 331.1], b: [-123.6, 328.0], ring: r64, mass: false,
    eave: 7.6, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [2.4, 5.2, 8.2, 10.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.3, col: gsh, fill: 'louvres', frame: wf })),
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r64, 0.3), h64.g - 0.5, h64.g + 7.6);
  // ---- João de Deus 29 (east front, s from the south) ----
  const bl = '#1f4ab8', blf = { c: bl, w: 0.16 };
  const h29 = house(cb, {
    a: [-147.5, 317.3], b: [-149.0, 312.1], ring: [[-147.5, 317.3], [-149.0, 312.1], [-159.2, 314.7], [-157.9, 320.0]],
    eave: 3.3, parapet: 3.9, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: bl,
    bands: [{ y0: 0, y1: 3.3, c: bl, s0: 0, s1: 0.25 }, { y0: 0, y1: 3.3, c: bl, s0: 5.15, s1: 5.4 }],
    openings: [
      { kind: 'win', s: 1.5, w: 1.1, y0: 0.8, h: 1.4, col: '#5a3a22', fill: 'louvres', frame: blf },
      { kind: 'door', s: 3.7, w: 0.95, y0: 0.05, h: 2.4, col: '#6a4228', fill: 'panels', frame: blf },
    ],
  });
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(2, 2, 5, 5); x.clearRect(9, 2, 5, 5); x.clearRect(2, 9, 5, 5); x.clearRect(9, 9, 5, 5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pierce, 0.25);
  for (const s of [1.5, 3.9]) cb.box(pierce, h29.F, s - 0.7, s + 0.7, 0, 0.1, h29.g + 3.35, h29.g + 3.85);
  // ---- Arriaga 41 (west front, s from the north) ----
  const h41 = house(cb, {
    a: [-354.6, -55.7], b: [-351.9, -45.5], ring: [[-354.6, -55.7], [-351.9, -45.5], [-346.9, -46.9], [-347.4, -48.7], [-345.2, -49.3], [-347.4, -57.6]],
    eave: 3.4, parapet: 4.0, wall: W, plinth: { y: 0.5, c: '#e8d4a8', stone: true }, cornice: '#ecebe6',
    openings: [
      ...[1.4, 3.6, 5.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#e8d4a8', w: 0.12 }, shutter: 0.95 })),
      { kind: 'door', s: 7.8, w: 0.85, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'door', s: 9.4, w: 0.8, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  for (let s = 0.8; s < h41.L - 1.0; s += 2.4) for (let k = 0; k < 5; k++) cb.box(paintMat('#d8d6cf', 0.8, 0), h41.F, s + k * 0.16, s + k * 0.16 + 0.07, 0, 0.03, h41.g + 3.5, h41.g + 3.8);
  // ---- Exército 27-A: a notch in Exército 27's front ----
  const r123: P[] = [[-288.4, -204.2], [-284.0, -205.3], [-283.0, -201.9], [-287.5, -200.7]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r123, 0.3), cb.ground(r123[0]) - 0.5, cb.ground(r123[0]) + 11.8);
}

const mod: RefModule = {
  name: 'la-suisse-teofilo-73',
  ids: [376971690, 376971701, 376977567, 377303000, 1537677047, 376217328, 376217332, 289703528, 377303033, 377303029, 377303009, 376995209, 377002123],
  build,
};
export default mod;

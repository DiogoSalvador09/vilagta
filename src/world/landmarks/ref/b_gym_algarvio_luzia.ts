// The GYM (José Guimarães prédio w263269666), Exército 31 with Restaurante O Algarvio (w376998978), Luzia the hairdresser
// (w377303016) and João de Deus 58 / prédio w377303015, 25 de Abril 46-A, the Arriaga prédios w376995268 / w376995264,
// the Exército prédios w376222501 / w376998973, Rua Dr. António Passos 7 and Rua Jacinto José de Andrade 53 / 44, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - The GYM (263269666), south front (s from the west): a grey gabled hall with "GYM" in big white letters: a window,
//    the glazed door under a white awning, the window with hexagon lights; two small windows in the gable.
//  - Exército 31 (376998978), north front (s from the east): pink "39" with brown louvres and a white pergola terrace;
//    the white house with an arched window over a balustrade; Restaurante O Algarvio's glazed front under its awning.
//  - Luzia (377303016), south front (s from the west): beige: the hairdresser's window (AXENIA poster, LL logo) under an awning lettered Luzia Luz Cabeleireiro, the arched door;
//    a bow window with a green lattice panel and a curved green balcony above (the name sign comes from the shop-sign
//    layer).
//  - w377303015, south front (s from the west): white with a pale green band over pink stone: the grey door, a roller
//    window. João de Deus 58 (377307051), west front (s from the north): white with grey corners over grey: the grilled
//    door with a fanlight, a casement.
//  - 25 de Abril 46-A (377497678), south front (s from the west): the shop behind a black folding grille under a pale
//    blue tiled band with a little pediment; a red-railed window and blue tiles above.
//  - w376995268, west front (s from the north): weathered cream: roller windows. w376995264, north front (s from the
//    east): pink with grey stone frames over dark grey: roller windows, the entrance; black-railed balconies above.
//  - w376222501, west front (s from the north): white over grey marble: windows, dark glazed doors with transoms, the
//    beauty salon window; a white overhang with a rail above.
//  - w376998973, south front (s from the west): a mostly blank white wall over a rust-orange tiled dado at its east end:
//    a roller window, a yellow-framed window above.
//  - Passos 7 (377271883), east front (s from the south): brown diamond mosaic under a white-railed parapet: roller
//    windows, the dark grilled door.
//  - Jacinto 53 (377271854), east front (s from the south): grey stone tiles below: the arched brown door, grilled windows
//    in cream frames; cream-framed french windows with grey-green iron balconies above.
//  - Jacinto 44 (377271889), west front (s from the north): white: the white door, the white roller garage door, a grilled
//    roller window under transom lights; windows and a railed balcony above, an orange band at the top.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  // ---- The GYM (south front, s from the west) ----
  const ring666: P[] = [[-163.1, -325.6], [-147.4, -329.3], [-153.1, -349.6], [-168.8, -345.8]];
  const hg = house(cb, {
    a: [-163.1, -325.6], b: [-147.4, -329.3], ring: ring666,
    eave: 4.6, wall: mats.plaster('#cdd0d2'), plinth: { y: 0.3, c: '#9a9ea2' }, roof: '#8a8c8e',   // pale grey (Street View est-gym, 9 Dec 2026)
    openings: [
      { kind: 'win', s: 3.4, w: 2.6, y0: 0.8, h: 1.9, col: '#3a4046', cols: 2, rows: 1, frame: { c: '#e6e6e2', w: 0.1 } },
      { kind: 'door', s: 8.0, w: 1.3, y0: 0.05, h: 2.6, col: '#5a6a72', fill: 'glass', cols: 2, rows: 1, frame: dk },
      { kind: 'win', s: 12.4, w: 3.0, y0: 0.8, h: 2.0, col: '#2a3036', cols: 1, rows: 1, frame: { c: '#e6e6e2', w: 0.1 } },
    ],
  });
  const gab = new THREE.Shape([new THREE.Vector2(-8.05, 0), new THREE.Vector2(8.05, 0), new THREE.Vector2(0, 2.8)]);
  cb.geo(mats.plaster('#cdd0d2'), new THREE.ExtrudeGeometry(gab, { depth: 0.25, bevelEnabled: false }).translate(0, 0, -0.25), hg.F, 8.05, 0, hg.g + 4.6);
  for (const s of [7.4, 8.7]) cb.box(paintMat('#efefea', 0.6, 0), hg.F, s - 0.4, s + 0.4, 0.0, 0.03, hg.g + 5.0, hg.g + 5.7);
  cb.plane(textTex(256, 96, (x) => { x.clearRect(0, 0, 256, 96); x.font = 'bold 88px sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#4a4e52'; x.strokeText('GYM', 128, 84); x.fillStyle = '#ffffff'; x.fillText('GYM', 128, 84); }), hg.F, 8.0, 0.04, hg.g + 3.3, 2.8, 1.05, { transparent: true });
  cb.box(paintMat('#f2f2ee', 0.7, 0), hg.F, 7.0, 9.0, 0, 1.0, hg.g + 2.7, hg.g + 2.85);
  for (const s of [10.6, 11.4, 12.2, 13.0, 13.8]) cb.box(paintMat('#f4f4f4', 0.2, 0.1), hg.F, s - 0.25, s + 0.25, 0.01, 0.03, hg.g + 2.4, hg.g + 2.45);
  // ---- Exército 31 + O Algarvio (north front, s from the east) ----
  const pk = '#f0c8b8', brn = '#6a3a22';
  const h31 = house(cb, {
    a: [-319.3, -197.6], b: [-332.4, -194.0],
    ring: [[-319.3, -197.6], [-332.4, -194.0], [-329.3, -182.6], [-328.6, -180.1], [-323.8, -181.5], [-323.3, -179.6], [-318.3, -180.9], [-320.6, -189.3], [-317.3, -190.2]],
    eave: 6.6, wall: W, plinth: { y: 0.5, c: '#d8c8b8' },
    bands: [{ y0: 0.5, y1: 6.6, c: pk, s0: 0, s1: 5.5 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.4, y0: 0.9, h: 1.3, col: brn, fill: 'louvres', frame: { c: '#f2e0d0', w: 0.14 } },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'panels', frame: { c: '#f2e0d0', w: 0.14 } },
      { kind: 'french', s: 1.6, w: 1.3, y0: 3.6, h: 2.0, col: brn, fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.6, w: 0.9, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e2dccf', w: 0.18 }, arch: 0.3 },
      { kind: 'win', s: 6.8, w: 0.8, y0: 4.0, h: 1.3, col: '#efefea', frame: wf, arch: 0.35 },
      { kind: 'win', s: 11.0, w: 4.2, y0: 0.4, h: 2.2, col: '#3a3028', cols: 3, rows: 1, frame: dk },
      ...[9.6, 12.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0.8, s1: 2.4, y: 3.4, d: 0.4, rail: '#7a4a2a', edge: '#f2e0d0' }],
  });
  const bal = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 16, 3); x.fillRect(0, 13, 16, 3); x.beginPath(); x.ellipse(8, 8, 3, 6, 0, 0, 7); x.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(bal, 0.3);
  cb.box(paintMat('#f4f2ec', 0.8, 0), h31.F, 5.8, 8.2, 0, 0.8, h31.g + 3.2, h31.g + 3.4);
  cb.box(bal, h31.F, 5.8, 8.2, 0.72, 0.8, h31.g + 3.4, h31.g + 4.3);
  for (let s = 3.2; s < 5.4; s += 0.4) cb.box(paintMat('#f2f2ee', 0.6, 0), h31.F, s, s + 0.12, -0.6, 0.1, h31.g + 6.6, h31.g + 6.75);
  cb.box(paintMat('#f2ead8', 0.9, 0), h31.F, 8.8, 13.4, 0, 1.4, h31.g + 2.65, h31.g + 2.75);
  cb.box(paintMat('#f2ead8', 0.9, 0), h31.F, 8.8, 13.4, 1.35, 1.4, h31.g + 2.3, h31.g + 2.7);
  cb.plane(textTex(512, 48, (x) => { x.fillStyle = '#f2ead8'; x.fillRect(0, 0, 512, 48); x.fillStyle = '#3a2a1a'; x.font = 'bold 28px serif'; x.textAlign = 'center'; x.fillText('RESTAURANTE O ALGARVIO', 256, 34); }), h31.F, 11.1, 1.42, h31.g + 2.5, 4.4, 0.36);
  // ---- Luzia (south front, s from the west) ----
  const be = '#ecdcc0', gr = '#2f6a4a';
  const hl = house(cb, {
    a: [-157.9, 349.4], b: [-151.7, 347.9], ring: [[-157.9, 349.4], [-151.7, 347.9], [-153.2, 342.0], [-155.1, 335.1], [-156.5, 335.5], [-161.3, 336.8]],
    eave: 9.6, wall: mats.plaster(be), plinth: { y: 0.5, c: '#d8d0bc', stone: true },
    openings: [
      { kind: 'win', s: 2.0, w: 2.4, y0: 0.4, h: 2.2, col: '#3a3c3e', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'door', s: 4.5, w: 0.9, y0: 0.05, h: 2.6, col: '#d8d0bc', fill: 'panels', frame: { c: '#f2ead8', w: 0.2 }, arch: 0.45 },
      { kind: 'french', s: 4.5, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
      ...[2.2, 4.5].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 6.6, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 3.7, s1: 5.3, y: 3.4, d: 0.5, rail: gr, edge: be }],
  });
  cb.box(paintMat('#e8d8b8', 0.9, 0), hl.F, 0.6, 3.4, 0, 1.0, hl.g + 2.55, hl.g + 2.65);
  cb.box(paintMat('#e8d8b8', 0.9, 0), hl.F, 0.6, 3.4, 0.95, 1.0, hl.g + 2.2, hl.g + 2.6);
  cb.box(mats.plaster('#f2f2ee'), hl.F, 1.0, 3.4, 0, 0.6, hl.g + 3.2, hl.g + 5.4);
  // the awning's valance lettered Luzia Luz Cabeleireiro, the AXENIA poster and the LL logo in the window
  cb.plane(textTex(512, 64, (x) => { x.fillStyle = '#ece0c4'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#4a3a2a'; x.font = 'italic 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Luzia Luz Cabeleireiro', 256, 34); }), hl.F, 2.0, 1.01, hl.g + 2.4, 2.8, 0.38);
  cb.plane(textTex(128, 192, (x) => { const g = x.createLinearGradient(0, 0, 128, 192); g.addColorStop(0, '#6a3a2a'); g.addColorStop(1, '#c9805a'); x.fillStyle = g; x.fillRect(0, 0, 128, 192); x.fillStyle = '#e8b090'; x.beginPath(); x.ellipse(52, 80, 26, 34, 0, 0, 7); x.fill(); x.fillStyle = '#8a3a22'; x.beginPath(); x.ellipse(48, 56, 40, 30, 0, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('AXENIA', 64, 22); x.fillText('AXENIA', 64, 180); }), hl.F, 1.3, 0.06, hl.g + 1.5, 1.0, 1.6);
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 128, 128); x.strokeStyle = '#d8c8a0'; x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#d8c8a0'; x.font = 'italic 52px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LL', 64, 66); }), hl.F, 2.6, 0.06, hl.g + 1.6, 0.7, 0.7, { transparent: true });
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, alphaTest: 0.5, map: textTex(64, 32, (x) => { x.clearRect(0, 0, 64, 32); x.strokeStyle = gr; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.strokeRect(i * 16 + 2, 2, 12, 28); x.beginPath(); x.moveTo(i * 16 + 2, 2); x.lineTo(i * 16 + 14, 30); x.moveTo(i * 16 + 14, 2); x.lineTo(i * 16 + 2, 30); x.stroke(); } }) });
  cb.plane((lat.map as THREE.Texture), hl.F, 2.2, 0.62, hl.g + 3.6, 2.2, 1.1, { transparent: true });
  // ---- w377303015 (south front, s from the west) and João de Deus 58 (west front, s from the north) ----
  house(cb, {
    a: [-151.7, 347.9], b: [-145.6, 346.4], ring: [[-151.7, 347.9], [-145.6, 346.4], [-147.1, 340.4], [-148.7, 340.8], [-153.2, 342.0]],
    eave: 9.0, wall: W, plinth: { y: 0.7, c: '#e2c8bc', stone: true },
    bands: [{ y0: 3.1, y1: 3.35, c: '#a8d8b8', p: 0.05 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.4, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[1.6, 4.4].flatMap((s) => [4.2, 7.0].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  house(cb, {
    a: [-128.8, 352.4], b: [-127.5, 357.4], ring: [[-128.8, 352.4], [-127.5, 357.4], [-116.3, 354.7], [-117.6, 349.6]],
    eave: 4.0, parapet: 4.4, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.4, c: '#a8aaa6', s0: 2.55, s1: 2.85 }, { y0: 0, y1: 4.4, c: '#a8aaa6', s0: 0, s1: 0.2 }],
    openings: [
      { kind: 'door', s: 1.5, w: 0.85, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'iron', frame: { c: '#a8aaa6', w: 0.16 }, arch: 0.3 },
      { kind: 'win', s: 4.0, w: 1.1, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 2, frame: { c: '#a8aaa6', w: 0.16 } },
    ],
  });
  // ---- 25 de Abril 46-A (south front, s from the west) ----
  const h46a = house(cb, {
    a: [-235.5, 291.3], b: [-231.0, 290.1], ring: [[-235.5, 291.3], [-231.0, 290.1], [-231.5, 288.2], [-235.9, 289.3]],
    eave: 9.2, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 2.8, c: '#e8a8b0', s0: 0, s1: 0.3 }, { y0: 0, y1: 2.8, c: '#e8a8b0', s0: 4.35, s1: 4.65 }],
    openings: [
      { kind: 'door2', s: 2.3, w: 3.6, y0: 0.05, h: 2.6, col: '#1d1e20', fill: 'iron', frame: { c: '#1d1e20', w: 0.06 } },
      { kind: 'french', s: 2.9, w: 1.2, y0: 3.8, h: 2.0, col: '#efefea', frame: { c: '#c8282a', w: 0.12 } },
      { kind: 'win', s: 1.0, w: 0.9, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 2.1, s1: 3.7, y: 3.7, d: 0.3, rail: '#c8282a', edge: '#ecebe6' }],
  });
  const az = mats.azulejo('#7ab0d8', '#c8e0f0');
  cb.b.setUV(az, 0.3);
  cb.box(az, h46a.F, 0, h46a.L, 0, 0.3, h46a.g + 2.75, h46a.g + 3.3);
  const ped = new THREE.Shape([new THREE.Vector2(-1.6, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(0, 0.45)]);
  cb.geo(az, new THREE.ExtrudeGeometry(ped, { depth: 0.3, bevelEnabled: false }), h46a.F, 2.3, 0, h46a.g + 3.3);
  // ---- w376995268 (west front, s from the north) ----
  house(cb, {
    a: [-365.3, -98.4], b: [-363.7, -91.6], ring: [[-365.3, -98.4], [-363.7, -91.6], [-356.5, -93.5], [-358.2, -100.3]],
    eave: 6.2, wall: mats.weathered('#efe6d2'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      ...[1.4, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 })),
      { kind: 'door2', s: 5.7, w: 1.4, y0: 0.05, h: 2.3, col: '#ecebe6', fill: 'louvres', frame: wf },
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
  });
  // ---- w376995264 (north front, s from the east) ----
  house(cb, {
    a: [-354.8, -118.1], b: [-369.4, -114.3], ring: [[-354.8, -118.1], [-369.4, -114.3], [-367.4, -106.3], [-352.7, -110.1], [-352.8, -110.6]],
    eave: 13.0, wall: mats.plaster('#e8b8a8'), plinth: { y: 0.8, c: '#4a4e52', stone: true },
    openings: [
      { kind: 'win', s: 2.4, w: 2.0, y0: 1.0, h: 1.5, col: '#efefea', frame: sf, shutter: 0.95 },
      { kind: 'win', s: 5.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: sf, shutter: 0.9 },
      { kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: sf },
      ...[10.0, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 })),
      ...[2.4, 5.6, 9.0, 12.4].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#7a4a2a', fill: 'louvres', frame: wf, arch: 0.3 }))),
    ],
    balconies: [3.6, 6.5, 9.4].map((y) => ({ s0: 0.6, s1: 14.4, y, d: 1.0, rail: '#1d1e20', edge: '#e8b8a8' })),
  });
  // ---- w376222501 (west front, s from the north) ----
  house(cb, {
    a: [-305.4, -233.7], b: [-301.5, -217.9], ring: [[-305.4, -233.7], [-301.5, -217.9], [-293.5, -220.1], [-295.0, -226.4], [-290.9, -227.5], [-293.2, -236.9]],
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    openings: [
      ...[2.0, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[8.5, 11.8].flatMap((s): Opening[] => [{ kind: 'door', s, w: 1.0, y0: 0.05, h: 2.4, col: '#3a2a20', fill: 'glass', cols: 1, rows: 1, frame: wf }, { kind: 'win', s, w: 1.0, y0: 2.5, h: 0.35, col: '#3a3c3e', frame: wf }]),
      { kind: 'win', s: 14.3, w: 2.4, y0: 0.5, h: 2.1, col: '#e8e8e4', cols: 2, rows: 1, frame: dk },
      ...[2.0, 5.4, 8.8, 12.2, 15.0].flatMap((s) => [4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 6.6, s1: 16.3, y: 3.2, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee', front: '#f4f4f0', solid: 0.6 }],
  });
  // ---- w376998973 (south front, s from the west) ----
  house(cb, {
    a: [-355.8, -125.7], b: [-343.8, -128.7], ring: [[-355.8, -125.7], [-343.8, -128.7], [-345.8, -136.3], [-355.2, -134.1], [-354.5, -131.3], [-357.0, -130.6]],
    eave: 12.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 1.4, c: '#c8602a', s0: 7.5, s1: 12.4, mat: mats.tiles('#c8602a', 0.2) }],
    openings: [
      { kind: 'win', s: 10.8, w: 1.0, y0: 1.5, h: 1.0, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 9.0, w: 1.0, y0: 5.6, h: 1.2, col: '#efefea', frame: { c: '#e8c050', w: 0.16 }, shutter: 0.6 },
    ],
  });
  // ---- Passos 7 (east front, s from the south) ----
  const dia = mats.tiles('#8a5a3a', 0.12);
  const h7 = house(cb, {
    a: [-62.1, 367.5], b: [-64.0, 360.0], ring: [[-62.1, 367.5], [-64.0, 360.0], [-74.3, 362.7], [-75.9, 363.2], [-74.7, 367.9], [-74.0, 370.6], [-69.5, 369.4]],
    eave: 3.6, parapet: 4.4, wall: dia, wallUV: 0.12, plinth: { y: 0.4, c: '#d8d0bc' }, cornice: '#f2f2ee',
    openings: [
      ...[2.4, 4.8].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 }, shutter: 0.85 })),
      { kind: 'door', s: 6.9, w: 0.85, y0: 0.05, h: 2.4, col: '#2a2c2e', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } },
    ],
  });
  for (let s = 0.2; s < h7.L; s += 0.35) cb.box(paintMat('#f2f2ee', 0.7, 0), h7.F, s, s + 0.08, -0.2, -0.12, h7.g + 3.65, h7.g + 4.4);
  // ---- Jacinto 53 (east front, s from the south) ----
  const cf = { c: '#e8d8b0', w: 0.16 }, gg = '#5a6a62';
  house(cb, {
    a: [-99.2, 362.6], b: [-101.0, 355.5], ring: [[-99.2, 362.6], [-101.0, 355.5], [-110.9, 358.0], [-109.9, 361.8], [-106.6, 361.0], [-105.8, 364.2]],
    eave: 12.6, wall: W, base: { y: 3.0, m: mats.tiles('#9a9c9e', 0.5) }, plinth: { y: 0.05, c: '#6a6e72' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.9, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'glass', cols: 1, rows: 2, frame: cf, arch: 0.45 },
      ...[3.0, 5.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 0.9, h: 1.3, col: '#efefea', fill: 'iron', frame: cf })),
      ...[2.4, 5.4].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: cf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.4].flatMap((y) => [2.4, 5.4].map((s) => ({ s0: s - 1.2, s1: s + 1.2, y, d: 0.6, rail: gg, edge: '#e8d8b0' }))),
  });
  // ---- Jacinto 44 (west front, s from the north) ----
  house(cb, {
    a: [-89.5, 366.3], b: [-87.4, 374.2], ring: [[-89.5, 366.3], [-87.4, 374.2], [-78.6, 371.9], [-79.3, 369.1], [-74.7, 367.9], [-75.9, 363.2], [-76.1, 362.8], [-80.2, 363.9]],
    eave: 7.2, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 6.6, y1: 7.2, c: '#e87830', s0: 4.0, s1: 7.0 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door2', s: 3.4, w: 2.2, y0: 0.05, h: 2.3, col: '#e8e8e4', fill: 'louvres', frame: { c: '#c9c6be', w: 0.14, stone: true } },
      { kind: 'win', s: 6.0, w: 1.6, y0: 0.9, h: 1.3, col: '#efefea', fill: 'iron', frame: wf, shutter: 0.5 },
      ...[1.2, 3.4, 6.0].map((s): Opening => ({ kind: 'win', s, w: s === 3.4 ? 2.2 : 1.4, y0: 2.5, h: 0.35, col: '#3a3c3e', cols: 3, rows: 1, frame: wf })),
      ...[2.0, 5.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 3.8, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 4.4, s1: 7.0, y: 3.4, d: 0.5, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
}

const mod: RefModule = {
  name: 'gym-algarvio-luzia',
  ids: [263269666, 376998978, 377303016, 377303015, 377307051, 377497678, 376995268, 376995264, 376222501, 376998973, 377271883, 377271854, 377271889, 377002117],
  build,
};
export default mod;

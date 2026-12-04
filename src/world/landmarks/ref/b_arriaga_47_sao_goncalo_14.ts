// Rua Doutor Manuel d'Arriaga 47 / 58-B and prédio w376064970, Rua São Gonçalo de Lagos 14, the Teófilo Braga prédios
// w376977574 / w376977575 / w376977576, the Exército prédios w376240740 / w376998966 / w376998971, Rua Jacinto José de
// Andrade 45 / 38, and the small brick house off Avenida da República (w407500101), from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Arriaga 47 (376064963), east front (s from the south): white over grey marble: the brown glazed door, a shop window
//    with red curtains, a green grilled window; a curved white overhang above. North front (s from the east): green-tinted
//    office windows either side of the brown grilled door; a curved balustraded balcony above.
//  - Arriaga 58-B (376064961), south front: the granite shop's frosted window.
//  - w376064970, east front (s from the south): cream: a roller window in a stone frame; green-railed balconies above.
//  - São Gonçalo de Lagos 14 (377324455), south front (s from the west): grey-blue over crazy paving: a casement with
//    open white louvres, the white grille door beside a tall pierced lattice panel; a brown-railed balcony above.
//  - w376977574 / w376977575 / w376977576: grey wood-look cladding below with roller windows and a dark entrance recess;
//    white above with white-barred balconies.
//  - w376240740, east front (s from the south): derelict peach over a salmon dado: the carved brown door, white casements.
//  - w376998966, west front (s from the north): white over marble: the white door, white louvred windows; a set-back
//    floor with louvres above.
//  - w376998971, east front (s from the south): pink-brown mosaic: two brown doors with arched glass, a brown louvred
//    window; a white slab with an iron scroll rail above.
//  - Jacinto 45 (377271857), east front (s from the south): dark grey cladding round the entrance, then white with a beige
//    panel: big roller windows; a black slatted balcony above.
//  - Jacinto 38 (377324454), south front (s from the west): white over crazy paving: a casement with grey shutters; a
//    balcony and windows above.
//  - w407500101, east front (s from the south): a small red-brick house under a tile hip roof.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true };
  const crazy = new THREE.MeshStandardMaterial({ roughness: 0.85, map: (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a89a86'; x.lineWidth = 1.5; for (let i = 0; i < 14; i++) { x.beginPath(); const cx = (i * 23) % 64, cy = (i * 37) % 64; x.moveTo(cx, cy); x.lineTo(cx + 14, cy + 4); x.lineTo(cx + 10, cy + 16); x.lineTo(cx - 3, cy + 12); x.closePath(); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  // ---- Arriaga 47 (east + north fronts) ----
  const r47: P[] = [[-410.7, -41.0], [-401.8, -43.4], [-401.1, -40.6], [-398.5, -41.3], [-399.3, -44.1], [-397.9, -44.4], [-395.7, -35.7], [-408.5, -32.3]];
  const mar = { y: 2.6, m: mats.tiles('#9a9ea0', 0.6) };
  const h47e = house(cb, {
    a: [-395.7, -35.7], b: [-397.9, -44.4], ring: r47, mass: false,
    eave: 11.6, wall: W, base: mar, plinth: { y: 0.05, c: '#6a6e72' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.95, y0: 0.05, h: 2.4, col: '#6a4228', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 1.6, w: 0.8, y0: 2.7, h: 0.4, col: '#6a4228', frame: wf },
      { kind: 'win', s: 3.9, w: 2.0, y0: 0.4, h: 2.0, col: '#a83a3a', cols: 1, rows: 1, frame: { c: '#5a3424', w: 0.08 } },
      { kind: 'win', s: 6.6, w: 1.2, y0: 0.9, h: 1.4, col: '#2f6a4a', fill: 'iron', frame: wf },
      ...[2.0, 6.0].flatMap((s) => [4.2, 7.1, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h47e.F, 0, h47e.L, 0, 1.2, h47e.g + 3.1, h47e.g + 3.4);
  const h47n = house(cb, {
    a: [-401.8, -43.4], b: [-410.7, -41.0], ring: r47, mass: false,
    eave: 11.6, wall: W, base: mar, plinth: { y: 0.05, c: '#6a6e72' },
    openings: [
      { kind: 'win', s: 2.0, w: 2.2, y0: 0.4, h: 1.9, col: '#8ab89a', cols: 1, rows: 1, frame: dk },
      { kind: 'door', s: 4.6, w: 0.95, y0: 0.05, h: 2.4, col: '#6a4228', fill: 'iron', frame: wf },
      { kind: 'win', s: 7.2, w: 2.4, y0: 0.4, h: 1.9, col: '#8ab89a', cols: 1, rows: 1, frame: dk },
      ...[2.0, 5.0, 8.0].flatMap((s) => [4.2, 7.1, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h47n.F, 0, h47n.L, 0, 1.2, h47n.g + 3.0, h47n.g + 3.3);
  for (let s = 0.3; s < 6.0; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.7, 6), h47n.F, s, 1.05, h47n.g + 3.65);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h47n.F, 0, 6.2, 0.95, 1.2, h47n.g + 4.0, h47n.g + 4.15);
  cb.mass(paintMat('#f4f2ec', 0.9, 0), insetRing(r47, 0.3), h47e.g - 0.5, h47e.g + 11.6);
  // ---- Arriaga 58-B (south front) ----
  house(cb, {
    a: [-401.7, -51.7], b: [-398.9, -52.4], ring: [[-401.7, -51.7], [-398.9, -52.4], [-399.7, -55.6], [-402.5, -54.8]],
    eave: 12.4, wall: mats.plaster('#f2e4c8'), base: { y: 3.0, m: mats.tiles('#4a4c50', 0.5) }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [{ kind: 'win', s: 1.45, w: 2.4, y0: 0.4, h: 2.1, col: '#e8eaea', cols: 1, rows: 1, frame: { c: '#c9ccce', w: 0.06 } }],
  });
  // ---- w376064970 (east front, s from the south) ----
  house(cb, {
    a: [-388.8, -9.4], b: [-390.9, -17.9],
    ring: [[-388.8, -9.4], [-390.9, -17.9], [-400.7, -15.3], [-406.8, -13.6], [-415.8, -11.2], [-413.5, -3.0], [-407.2, -4.6], [-403.4, -5.6], [-404.4, -9.3], [-399.7, -10.4], [-398.7, -6.8], [-394.9, -7.8]],
    eave: 12.8, wall: mats.plaster('#f0e0b8'), plinth: { y: 0.5, c: '#e2d8c4', stone: true },
    openings: [
      { kind: 'win', s: 2.0, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.85 },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 6.8, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.85 },
      ...[2.0, 4.6, 7.2].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.4].map((y) => ({ s0: 0.4, s1: 8.4, y, d: 0.8, rail: '#2f6a4a', edge: '#ecebe6' })),
  });
  // ---- São Gonçalo de Lagos 14 (south front, s from the west) ----
  const h14 = house(cb, {
    a: [-73.3, 399.1], b: [-64.0, 396.7], ring: [[-73.3, 399.1], [-64.0, 396.7], [-65.5, 391.1], [-74.8, 393.7]],
    eave: 7.4, wall: mats.plaster('#c8ccd0'), base: { y: 0.8, m: crazy, uv: 0.8 }, plinth: { y: 0.05, c: '#a89a86' },
    openings: [
      { kind: 'win', s: 2.6, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'french', s: 2.6, w: 1.2, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: wf },
      { kind: 'win', s: 8.2, w: 1.2, y0: 4.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.4, s1: 4.6, y: 3.3, d: 1.0, rail: '#7a4a2a', edge: '#f2f2ee' }],
  });
  for (const d of [-1, 1]) cb.box(paintMat('#f2f2ee', 0.7, 0), h14.F, 2.6 + d * 0.85 - 0.28, 2.6 + d * 0.85 + 0.28, 0, 0.06, h14.g + 1.0, h14.g + 2.3);
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(lat, 0.3);
  cb.box(paintMat('#f2f2ee', 0.8, 0), h14.F, 4.9, 6.3, 0, 0.2, h14.g + 2.6, h14.g + 6.4);
  cb.box(lat, h14.F, 5.0, 6.2, 0.2, 0.24, h14.g + 2.8, h14.g + 6.2);
  // ---- Teófilo Braga w376977574 / w376977575 (west fronts, s from the north) and w376977576 (north front) ----
  const clad = mats.tiles('#8a8682', 0.4);
  cb.b.setUV(clad, 0.4);
  const modern = (a: [number, number], b: [number, number], ring: [number, number][], openings: Opening[]) => {
    const h = house(cb, { a, b, ring, eave: 14.2, wall: W, base: { y: 3.0, m: clad, uv: 0.4 }, plinth: { y: 0.05, c: '#5c6164' }, openings });
    cb.box(paintMat('#f4f4f0', 0.8, 0), h.F, 0, h.L, 0, 1.0, h.g + 3.0, h.g + 3.25);
    for (const y of [3.25, 6.15, 9.05]) for (const k of [0.2, 0.45, 0.7, 0.95]) cb.box(paintMat('#f4f4f0', 0.6, 0), h.F, 0, h.L, 0.92, 1.0, h.g + y + k, h.g + y + k + 0.08);
    return h;
  };
  const upW = (L: number): Opening[] => { const o: Opening[] = []; for (let s = 1.4; s < L - 0.6; s += 2.8) for (const y0 of [3.6, 6.5, 9.4, 12.2]) o.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }); return o; };
  modern([-404.9, 31.6], [-403.6, 37.2], [[-404.9, 31.6], [-403.6, 37.2], [-398.5, 35.9], [-399.9, 30.3]], [
    ...[1.2, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 })), ...upW(5.7),
  ]);
  modern([-405.9, 27.8], [-404.9, 31.6], [[-405.9, 27.8], [-404.9, 31.6], [-399.9, 30.3], [-397.5, 29.7], [-398.4, 25.8]], [
    { kind: 'win', s: 1.0, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 },
    { kind: 'door', s: 2.9, w: 1.4, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: dk }, ...upW(3.9),
  ]);
  modern([-399.3, 22.0], [-406.9, 24.0], [[-399.3, 22.0], [-406.9, 24.0], [-405.9, 27.8], [-398.4, 25.8]], [
    { kind: 'win', s: 3.4, w: 1.4, y0: 0.9, h: 1.4, col: '#efefea', frame: wf, shutter: 0.85 }, ...upW(7.9),
  ]);
  // ---- w376240740 (east front, s from the south): derelict ----
  const h740 = house(cb, {
    a: [-316.7, -232.5], b: [-318.8, -240.8], ring: [[-316.7, -232.5], [-318.8, -240.8], [-329.7, -237.9], [-329.2, -235.9], [-331.2, -235.4], [-330.1, -231.0], [-329.7, -229.3]],
    eave: 4.6, parapet: 5.4, wall: mats.weathered('#ecd8c0'), wallUV: 2.5, base: { y: 0.9, m: mats.weathered('#d89080') }, plinth: { y: 0.05, c: '#b87060' }, cornice: '#e2d2b8',
    openings: [
      { kind: 'door2', s: 0.9, w: 1.2, y0: 0.05, h: 2.6, col: '#6a4228', fill: 'iron', frame: { c: '#e2d2b8', w: 0.2 } },
      ...[3.4, 5.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.4, col: '#e8e4dc', cols: 2, rows: 3, frame: { c: '#e2d2b8', w: 0.14 } })),
    ],
  });
  cb.box(paintMat('#e2d2b8', 0.9, 0), h740.F, 0, h740.L, 0, 0.12, h740.g + 3.8, h740.g + 4.0);
  // ---- w376998966 (west front, s from the north) ----
  const h966 = house(cb, {
    a: [-379.4, -151.8], b: [-378.1, -146.7], ring: [[-379.4, -151.8], [-378.1, -146.7], [-366.7, -149.8], [-368.0, -154.9]],
    eave: 3.4, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.6, w: 1.3, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h966.F, 0, h966.L, 0, 1.0, h966.g + 3.2, h966.g + 3.45);
  cb.mass(paintMat('#f4f4f0', 0.9, 0), insetRing([[-379.4, -151.8], [-378.1, -146.7], [-366.7, -149.8], [-368.0, -154.9]], 1.0), h966.g + 3.4, h966.g + 6.8);
  // ---- w376998971 (east front, s from the south) ----
  const h971 = house(cb, {
    a: [-353.7, -167.4], b: [-355.4, -174.5], ring: [[-353.7, -167.4], [-355.4, -174.5], [-369.5, -170.7], [-369.9, -170.6], [-369.0, -167.5], [-366.9, -168.1], [-365.8, -164.2]],
    eave: 10.6, wall: W, base: { y: 3.0, m: mats.tiles('#b88070', 0.08) }, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    openings: [
      ...[1.4, 3.2].map((s): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.4, col: '#5a3424', fill: 'panels', frame: { c: '#e2d8c4', w: 0.12 }, arch: 0.25 })),
      { kind: 'win', s: 5.8, w: 1.3, y0: 1.0, h: 1.3, col: '#5a3424', fill: 'louvres', frame: { c: '#e2d8c4', w: 0.12 } },
      ...[1.8, 5.0].flatMap((s) => [4.0, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0, s1: 7.3, y: 3.1, d: 0.9, rail: '#1d1e20', edge: '#f2f2ee' }],
  });
  void h971;
  // ---- Jacinto 45 (east front, s from the south) ----
  const h45 = house(cb, {
    a: [-91.4, 392.4], b: [-94.0, 382.3], ring: [[-91.4, 392.4], [-94.0, 382.3], [-104.1, 384.7], [-101.5, 394.9], [-97.8, 394.0]],
    eave: 6.4, wall: W, plinth: { y: 0.3, c: '#8a8e92' },
    bands: [{ y0: 0, y1: 6.4, c: '#2a2c2e', s0: 0, s1: 2.5, mat: mats.tiles('#2e3032', 0.6) }, { y0: 0.3, y1: 2.9, c: '#e8dcc0', s0: 5.4, s1: 6.6 }],
    openings: [
      { kind: 'door', s: 1.2, w: 1.0, y0: 0.05, h: 2.6, col: '#1d1e20', fill: 'glass', cols: 1, rows: 1, frame: dk },
      ...[4.2, 7.8].map((s): Opening => ({ kind: 'win', s, w: 1.8, y0: 0.9, h: 1.4, col: '#efefea', frame: wf, shutter: 0.9 })),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h45.F, 2.5, h45.L, 0, 0.9, h45.g + 3.0, h45.g + 3.3);
  for (let s = 2.6; s < h45.L; s += 0.18) cb.box(paintMat('#1d1e20', 0.6, 0.2), h45.F, s, s + 0.06, 0.82, 0.88, h45.g + 3.3, h45.g + 4.3);
  // ---- Jacinto 38 (south front, s from the west) ----
  house(cb, {
    a: [-80.2, 400.9], b: [-73.3, 399.1], ring: [[-80.2, 400.9], [-73.3, 399.1], [-74.8, 393.7], [-76.1, 389.0], [-83.0, 390.8]],
    eave: 6.8, wall: W, base: { y: 0.8, m: crazy, uv: 0.8 }, plinth: { y: 0.05, c: '#a89a86' },
    openings: [
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.2, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf, shutter: 0 },
      ...[3.4, 5.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.7, h: 1.9, col: '#efefea', cols: 2, rows: 3, frame: wf })),
    ],
    balconies: [{ s0: 2.4, s1: 6.8, y: 3.4, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  // ---- w407500101 (east front, s from the south): the small brick house ----
  const hb = house(cb, {
    a: [30.8, -394.2], b: [27.8, -406.3], ring: [[30.8, -394.2], [27.8, -406.3], [22.9, -405.1], [23.6, -402.0], [17.6, -400.5], [20.0, -391.9]],
    eave: 3.2, wall: mats.tiles('#b05a3a', 0.15), wallUV: 0.15, plinth: { y: 0.2, c: '#8a4a32' }, roof: false,
    openings: [
      { kind: 'win', s: 3.0, w: 0.9, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'door', s: 6.2, w: 0.85, y0: 0.05, h: 2.1, col: '#f3f3ef', fill: 'panels', frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'win', s: 9.4, w: 0.9, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 } },
    ],
  });
  rangeRoof(cb, hb.F, hb.L, 8.0, hb.g + 3.2, 1.8, 0.4, '#c8703a');
}

const mod: RefModule = {
  name: 'arriaga-47-sao-goncalo-14',
  ids: [376064963, 376064961, 376064970, 377324455, 376977574, 376977575, 376977576, 376240740, 376998966, 376998971, 377271857, 377324454, 407500101],
  build,
};
export default mod;

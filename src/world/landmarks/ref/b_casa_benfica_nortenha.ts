// Casa do Benfica (w701286155) and the car wash beside it, Nortenha (w376222504), the Exército prédios w376998965 /
// w376998970 / w376240739, the São Gonçalo de Lagos 1 blocks (w717516792 / w377174340), the Teófilo Braga prédios
// w1537677056 / w263129381, the big República block w263079337 and República 41, and the Arriaga prédios w376064972 /
// w376064971, from Diogo's photos (Street View 2024-09 / 2026-05), on the align.json fronts. Openings in the order the
// photos show them.
//  - Casa do Benfica (701286155), south front (s from the west): white over a red dado under a red fascia (its name sign
//    comes from the shop-sign layer): the restaurant's windows and door with a red RESTAURANTE panel, brown-framed
//    windows; then the Tommy Dourador car wash (9 Dec 2026, Street View): its dark wash bay under the oval sign, brown
//    windows, the rust-brown gate with an open grille above.
//  - Nortenha (376222504), north front (s from the east): cream: the green garage door, a grille door, grilled windows,
//    the café window; windows above. West front (s from the north): the café window, the white grille door, a window with
//    green shutters; a green-shuttered french window with an iron balcony above.
//  - w376998965, west front (s from the north): white: roller windows, the white door with a diamond grille; louvred
//    windows under an overhang above.
//  - w376998970, east front (s from the south): the white roller garage, the white door; pink above under a pierced band.
//  - w376240739, east front (s from the south): green tiles: the brown iron-glazed door.
//  - São Gonçalo de Lagos 1 (717516792 west front, 377174340 north front): cream under an orange slab band: dark
//    aluminium shop windows and glazed doors; cream floors above.
//  - w1537677056, north front (s from the east): cream with a red pilaster stripe over stone: casements in stone frames,
//    the arched glazed entrance; black-railed balconies above.
//  - w263129381, south front (s from the west): peach with red-brown pilaster stripes: small windows below, white-framed
//    windows above.
//  - w263079337, east front (s from the south): a long modern block in white and beige stone panels: windows, the glazed
//    entrance up a few steps; glass balconies above.
//  - República 41 (285870798), west front (s from the north): two white roller garage doors and a dark grey one; a window
//    and a louvred vent above.
//  - w376064972, west front (s from the north): white: the red-framed office window, the grille door, a garage door;
//    orange-framed windows above. w376064971, west front: a white single storey under a blue-framed pierced parapet: a
//    grilled window.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true };
  // ---- Casa do Benfica (south front, s from the west) ----
  const red = '#c8282a', bf = { c: '#6a4228', w: 0.08 };
  const hb = house(cb, {
    a: [-258.6, -300.8], b: [-237.4, -306.6], ring: [[-258.6, -300.8], [-237.4, -306.6], [-245.1, -335.5], [-266.4, -329.9]],
    eave: 5.0, parapet: 5.6, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.35, c: '#bdbab2' }, cornice: '#ecebe6',
    // (9 Dec 2026, Street View est-rest*: the restaurant is only the west 5.6 m; the rest is the Tommy Dourador car
    //  wash: a brown-framed window, the wide dark wash bay under the oval sign, two windows, the rust-brown gate)
    openings: [
      { kind: 'win', s: 1.5, w: 1.3, y0: 1.0, h: 1.5, col: '#d8c8a0', cols: 1, rows: 1, frame: { c: red, w: 0.08 } },
      { kind: 'door', s: 3.4, w: 1.0, y0: 0.05, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: { c: red, w: 0.1 } },
      { kind: 'win', s: 4.9, w: 0.9, y0: 1.0, h: 1.5, col: '#d8c8a0', cols: 1, rows: 1, frame: { c: red, w: 0.08 } },
      { kind: 'win', s: 7.6, w: 1.3, y0: 1.3, h: 1.6, col: '#5a4030', fill: 'louvres', frame: bf },
      { kind: 'door2', s: 11.2, w: 3.6, y0: 0.05, h: 3.4, col: '#141516', fill: 'plain', frame: 'none', depth: 6 },
      ...[15.0, 17.2].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.3, h: 1.6, col: '#5a4030', fill: 'louvres', frame: bf })),
      { kind: 'door2', s: 19.8, w: 3.6, y0: 0.05, h: 2.6, col: '#6e3a26', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 19.8, w: 3.6, y0: 2.7, h: 1.1, col: '#2a2420', fill: 'bars', frame: 'none' },
    ],
  });
  cb.box(paintMat(red, 0.7, 0), hb.F, 0, 5.6, 0, 0.12, hb.g + 3.0, hb.g + 3.5);   // the restaurant's red fascia
  cb.box(paintMat(red, 0.7, 0), hb.F, 0, 5.6, 0, 0.04, hb.g, hb.g + 1.0);           // and its red dado
  cb.plane(textTex(256, 64, (x) => { x.fillStyle = red; x.fillRect(0, 0, 256, 64); x.fillStyle = '#ffffff'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText('RESTAURANTE', 128, 44); }), hb.F, 2.8, 0.05, hb.g + 2.6, 2.4, 0.6);
  cb.plane(textTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#1f3a5a'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.strokeStyle = '#f2f2ee'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(200,220,240,0.7)'; x.beginPath(); x.arc(30 + i * 13, 40 + (i % 2) * 40, 5, 0, 7); x.fill(); } }), hb.F, 11.2, 0.05, hb.g + 4.2, 2.6, 1.6, { transparent: true });
  cb.plane(textTex(256, 160, (x) => { x.clearRect(0, 0, 256, 160); x.fillStyle = '#e8dcb0'; x.textAlign = 'center'; x.font = 'italic bold 40px Georgia, serif'; x.fillText('Tommy', 128, 62); x.fillText('Dourador', 128, 104); x.font = 'italic 20px Georgia, serif'; x.fillText('Lavagem Auto', 128, 134); }), hb.F, 11.2, 0.07, hb.g + 4.2, 2.4, 1.5, { transparent: true });
  // ---- Nortenha (north + west fronts) ----
  const rn: P[] = [[-301.8, -267.7], [-312.0, -265.2], [-312.5, -264.5], [-313.0, -263.3], [-312.8, -261.8], [-310.9, -254.6], [-304.1, -256.3], [-299.2, -257.4]];
  const cr = mats.plaster('#f2e8d0'), gr = '#2f6a4a';
  const hn = house(cb, {
    a: [-301.8, -267.7], b: [-312.0, -265.2], ring: rn, mass: false,
    eave: 8.6, wall: cr, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'door2', s: 1.4, w: 2.0, y0: 0.05, h: 2.4, col: '#2f5a3a', fill: 'panels', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 8.0, w: 2.4, y0: 0.6, h: 1.9, col: '#c9d0d4', fill: 'iron', frame: wf },
      ...[2.0, 4.6, 7.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  const hw = house(cb, {
    a: [-313.0, -263.3], b: [-310.9, -254.6], ring: rn, mass: false,
    eave: 8.6, wall: cr, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 1.8, y0: 0.6, h: 1.8, col: '#c9d0d4', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.4, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 5.8, w: 1.2, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { c: gr, w: 0.08 } },
      { kind: 'win', s: 2.0, w: 1.2, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'french', s: 5.8, w: 1.3, y0: 3.7, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: { c: gr, w: 0.08 } },
    ],
    balconies: [{ s0: 4.6, s1: 7.0, y: 3.5, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  for (const d of [-1, 1]) for (const y of [0.9, 3.7]) cb.box(paintMat(gr, 0.7, 0), hw.F, 5.8 + d * 0.95 - 0.3, 5.8 + d * 0.95 + 0.3, 0, 0.06, hw.g + y, hw.g + y + (y > 3 ? 2.1 : 1.4));
  cb.mass(paintMat('#f2e8d0', 0.9, 0), insetRing(rn, 0.3), hn.g - 0.5, hn.g + 8.6);
  // ---- w376998965 (west front, s from the north) ----
  const h965 = house(cb, {
    a: [-381.7, -160.3], b: [-379.4, -151.8], ring: [[-381.7, -160.3], [-379.4, -151.8], [-368.0, -154.9], [-369.1, -159.1], [-366.2, -159.9], [-367.4, -164.2], [-369.3, -163.7]],
    eave: 13.0, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      ...[1.8, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 7.4, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[2.2, 5.4].flatMap((s) => [4.2, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h965.F, 0, h965.L, 0, 1.0, h965.g + 3.2, h965.g + 3.45);
  // ---- w376998970 (east front, s from the south) ----
  const h970 = house(cb, {
    a: [-355.4, -174.5], b: [-356.8, -179.8], ring: [[-355.4, -174.5], [-356.8, -179.8], [-368.4, -176.7], [-367.7, -174.3], [-370.3, -173.7], [-369.5, -170.7]],
    eave: 9.6, wall: mats.plaster('#f0c8b8'), base: { y: 3.0, m: W }, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.2, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.2, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[1.6, 4.2].flatMap((s) => [4.0, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  const pier = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#c8784a'; x.fillRect(0, 0, 16, 16); x.clearRect(2, 4, 5, 8); x.clearRect(9, 4, 5, 8); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pier, 0.25);
  cb.box(pier, h970.F, 0, h970.L, 0, 0.1, h970.g + 9.0, h970.g + 9.6);
  // ---- w376240739 (east front, s from the south) ----
  house(cb, {
    a: [-318.8, -240.8], b: [-319.6, -244.0], ring: [[-318.8, -240.8], [-319.6, -244.0], [-333.4, -240.5], [-332.6, -237.2], [-329.7, -237.9]],
    eave: 6.6, wall: mats.tiles('#2f6a3a', 0.15), wallUV: 0.15, plinth: { y: 0.4, c: '#c9c6be' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.5, col: '#6a4228', fill: 'iron', frame: { c: '#e2d8c4', w: 0.12 } },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: wf },
    ],
    balconies: [{ s0: 0.6, s1: 2.6, y: 3.4, d: 0.5, rail: '#efefea', edge: '#ecebe6' }],
  });
  // ---- São Gonçalo de Lagos 1 (two fronts of the same development) ----
  const orb = '#e8b070', cr2 = mats.plaster('#f0e6cc');
  const sg = (a: [number, number], b: [number, number], ring: [number, number][], eave: number, openings: Opening[]) => {
    const h = house(cb, { a, b, ring, eave, wall: cr2, plinth: { y: 0.3, c: '#d6d3cb' }, openings });
    cb.box(paintMat(orb, 0.8, 0), h.F, 0, h.L, 0, 0.6, h.g + 2.9, h.g + 3.2);
  };
  const upr = (L: number, ys: number[]): Opening[] => { const o: Opening[] = []; for (let s = 1.6; s < L - 0.6; s += 3.2) for (const y0 of ys) o.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); return o; };
  sg([-23.8, 398.6], [-19.9, 412.4], [[-23.8, 398.6], [-19.9, 412.4], [-4.9, 408.3], [0.0, 407.0], [-4.0, 393.0]], 15.4, [
    { kind: 'win', s: 4.0, w: 2.6, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: dk },
    { kind: 'door', s: 8.4, w: 1.4, y0: 0.05, h: 2.6, col: '#5a4a6a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } },
    { kind: 'win', s: 11.6, w: 2.0, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 1, rows: 1, frame: dk },
    ...[4.0, 8.4, 11.6].map((s): Opening => ({ kind: 'win', s, w: s === 8.4 ? 1.4 : 2.4, y0: 2.45, h: 0.4, col: '#3a3c3e', cols: 3, rows: 1, frame: dk })),
    ...upr(14.3, [3.9, 6.8, 9.7, 12.6]),
  ]);
  sg([-41.1, 399.2], [-55.9, 403.0], [[-41.1, 399.2], [-55.9, 403.0], [-53.0, 414.2], [-46.0, 412.5], [-38.1, 410.3]], 10.0, [
    { kind: 'win', s: 2.6, w: 2.8, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: dk },
    { kind: 'door', s: 6.4, w: 1.4, y0: 0.05, h: 2.6, col: '#5a4a6a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } },
    { kind: 'win', s: 10.4, w: 0.8, y0: 1.2, h: 0.8, col: '#efefea', frame: wf },
    { kind: 'door', s: 13.8, w: 1.0, y0: 0.05, h: 2.5, col: '#6a4228', fill: 'iron', frame: { c: '#f2f2ee', w: 0.12 } },
    ...upr(15.3, [3.9, 6.8]),
  ]);
  // ---- w1537677056 (north front, s from the east) ----
  const o056: Opening[] = [
    ...[1.8, 4.4, 10.4, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 2, frame: sf })),
    { kind: 'door', s: 7.4, w: 1.3, y0: 0.05, h: 2.8, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.2 }, arch: 0.6 },
  ];
  for (const s of [1.8, 4.4, 7.4, 10.4, 13.0]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o056.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  house(cb, {
    a: [-369.3, 146.2], b: [-383.8, 149.1], ring: [[-369.3, 146.2], [-383.8, 149.1], [-380.9, 162.7], [-366.0, 158.9]],
    eave: 15.2, wall: mats.plaster('#f2e2b0'), plinth: { y: 0.7, c: '#e2d8c4', stone: true }, openings: o056,
    bands: [{ y0: 0, y1: 15.2, c: '#d8582a', s0: 0.6, s1: 0.95 }],
    balconies: [3.7, 6.6, 9.5, 12.4].flatMap((y) => [[0.8, 5.4], [9.4, 14.0]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: '#1d1e20', edge: '#f2f2ee' }))),
  });
  // ---- w263129381 (south front, s from the west) ----
  const o381: Opening[] = [...[2.0, 8.6].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.2, h: 0.9, col: '#efefea', frame: wf }))];
  for (const s of [3.2, 8.4]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o381.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  house(cb, {
    a: [-349.8, 222.6], b: [-339.8, 219.7], ring: [[-349.8, 222.6], [-339.8, 219.7], [-340.8, 216.4], [-337.8, 216.4], [-348.4, 210.2], [-352.1, 214.4]],
    eave: 15.2, wall: mats.plaster('#f0b888'), plinth: { y: 0.4, c: '#e2d8c4' }, openings: o381,
    bands: [0.4, 5.8, 9.8].map((s) => ({ y0: 0, y1: 15.2, c: '#b8583a', s0: s, s1: s + 0.35 })),
  });
  // ---- w263079337 (east front, s from the south) ----
  const stn = mats.tiles('#e0d4bc', 0.9);
  const o337: Opening[] = [{ kind: 'door2', s: 30.0, w: 1.8, y0: 0.6, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 2, frame: dk }];
  for (let s = 2.0; s < 53; s += 3.6) { if (Math.abs(s - 30) > 1.6) o337.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o337.push({ kind: 'french', s, w: 1.4, y0, h: 2.0, col: '#c9d0d4', cols: 2, rows: 1, frame: wf, shutter: 0.4 }); }
  const h337 = house(cb, {
    a: [171.0, 397.4], b: [157.4, 345.3], ring: [[171.0, 397.4], [157.4, 345.3], [139.7, 349.9], [153.3, 402.0]],
    eave: 15.6, wall: W, base: { y: 3.0, m: stn, uv: 0.9 }, plinth: { y: 0.05, c: '#b8ac98' }, openings: o337,
  });
  cb.b.setUV(stn, 0.9);
  const gl = new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
  for (const y of [3.6, 6.5, 9.4, 12.3]) { cb.box(paintMat('#f4f4f0', 0.8, 0), h337.F, 0, h337.L, 0, 1.0, h337.g + y, h337.g + y + 0.2); cb.box(gl, h337.F, 0, h337.L, 0.95, 1.0, h337.g + y + 0.2, h337.g + y + 1.2); }
  for (let k = 0; k < 3; k++) cb.box(paintMat('#d8d0c0', 0.8, 0), h337.F, 28.6, 31.4, 0, 1.2 - k * 0.35, h337.g, h337.g + 0.2 + k * 0.2);
  // ---- República 41 (west front, s from the north) ----
  house(cb, {
    a: [175.0, 359.9], b: [177.2, 368.3], ring: [[175.0, 359.9], [177.2, 368.3], [196.2, 363.5], [194.8, 358.4], [191.6, 359.2], [191.0, 356.9], [194.2, 356.1], [193.9, 355.0]],
    eave: 12.4, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      ...[1.4, 4.0].map((s): Opening => ({ kind: 'door2', s, w: 2.2, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'louvres', frame: wf })),
      { kind: 'door2', s: 7.0, w: 2.4, y0: 0.05, h: 2.6, col: '#4a4c4e', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.6, w: 1.2, y0: 3.8, h: 0.8, col: '#a8583a', fill: 'louvres', frame: wf },
      ...[2.0, 6.0].flatMap((s) => [6.4, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376064972 / w376064971 (west fronts, s from the north) ----
  const rd = { c: '#c8282a', w: 0.14 }, of = { c: '#e8963a', w: 0.16 };
  house(cb, {
    a: [-412.2, 2.4], b: [-410.6, 8.4], ring: [[-412.2, 2.4], [-410.6, 8.4], [-400.6, 5.9], [-402.1, 0.0]],
    eave: 10.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 3.0, y1: 3.3, c: '#e8963a', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.8, y0: 0.5, h: 2.0, col: '#e8eaea', cols: 1, rows: 1, frame: rd },
      { kind: 'door', s: 3.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: rd },
      { kind: 'door2', s: 5.3, w: 1.6, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf },
      ...[1.6, 4.6].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: of, shutter: 0.6 }))),
    ],
  });
  const h971 = house(cb, {
    a: [-413.5, -3.0], b: [-412.2, 2.4], ring: [[-413.5, -3.0], [-412.2, 2.4], [-402.1, 0.0], [-402.7, -2.2], [-406.4, -1.3], [-407.2, -4.6]],
    eave: 3.8, parapet: 4.4, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, cornice: '#2a5aa8',
    openings: [{ kind: 'win', s: 2.8, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', fill: 'iron', frame: wf }],
  });
  const pb = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pb, 0.25);
  cb.box(pb, h971.F, 1.6, 4.0, -0.2, -0.12, h971.g + 3.85, h971.g + 4.3);
}

const mod: RefModule = {
  name: 'casa-benfica-nortenha',
  ids: [701286155, 376222504, 376998965, 376998970, 376240739, 717516792, 377174340, 1537677056, 263129381, 263079337, 285870798, 376064972, 376064971, 377324463, 377324464],
  build,
};
export default mod;

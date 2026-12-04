// The rest of the west end of Rua do Exército from Diogo's photos (Street View 2026-05), on the align.json fronts:
//  - w376254801, west front (s from the north): dark granite: the brown-framed glazed door and the office's brown-framed
//    glass front; a balcony with a white lattice-pattern parapet and roller windows above.
//  - w376254803, west front (s from the north): Drogaria Multiserviços JJ's shop window and a dark grille door in granite.
//  - w376254805, west front (s from the north): dark granite: a white-framed window, the narrow white door, the CB
//    salon's window; white above with small windows.
//  - w376254807, west front (s from the north): the white glazed double door in granite under a balcony whose parapet
//    has a semicircle cut out, a dark window.
//  - w376254809, west front (s from the north): pale pink: a grille door and two roller windows; a projecting slab and
//    a window above.
//  - w376254811, west front (s from the north): cream marble slabs: the dark red grille double door up its steps, two
//    barred windows.
//  - w376254817 (nº 81), east front (s from the south): a white single storey with mustard mouldings on its raised
//    attic and pilasters: a small glazed door, two windows behind white diamond lattices, door nº 81.
//  - w376254819 (nº 77), east front (s from the south): cream under a projecting white fascia, grey panels over each
//    opening: an old shop window, a roller window, the glazed door nº 77, a roller window.
//  - Exército 37 (376064952), north front (s from the east): derelict ochre with a bricked-up window under a balustrade
//    of lattice panels between square posts; a grey-green garage door at the east end.
//  - w376064937 / w376064936, west fronts (s from the north): white, with yellow floor bands: roller windows and the
//    grille entrances; balconies with yellow fronts under white rails, striped awnings.
import * as THREE from 'three';
import { paintMat, textTex, type Fr, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const wf = { c: '#f2f2ee', w: 0.07 }, bf = { c: '#5a3a28', w: 0.08 }, dk = { c: '#2c2e30', w: 0.06 }, MU = '#d9a640';

function build(cb: CB) {
  const white = mats.plaster('#f5f4ef'), gran = mats.tiles('#4a5058', 0.45);
  const roller = (s: number, y0: number, w = 1.2, h = 1.2, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h, col: '#efefea', frame, shutter: 0.6 });
  const ups = (ss: number[], ys = [3.6]) => ss.flatMap((s) => ys.map((y0) => roller(s, y0, 1.1, 1.2)));

  // ---- w376254801, the office (west front, s from the north) ----
  const r801: P[] = [[-388.6, -193.4], [-390.6, -201.3], [-379.2, -204.2], [-377.6, -204.6], [-375.5, -196.9]];
  const h801 = house(cb, {
    a: [-390.6, -201.3], b: [-388.6, -193.4], ring: r801, eave: 9.0, wall: white, base: { y: 3.0, m: gran, uv: 0.6 },
    openings: [
      { kind: 'door', s: 0.9, w: 1.0, y0: 0.05, h: 2.5, col: '#5a3a28', fill: 'glass', cols: 1, rows: 2, frame: bf },
      { kind: 'win', s: 2.6, w: 1.4, y0: 0.1, h: 2.5, col: '#5a3a28', cols: 2, rows: 2, frame: bf },
      { kind: 'win', s: 4.3, w: 1.6, y0: 0.1, h: 2.5, col: '#5a3a28', cols: 2, rows: 2, frame: bf },
      { kind: 'win', s: 6.6, w: 1.6, y0: 0.6, h: 1.9, col: '#5a3a28', cols: 2, rows: 1, frame: bf },
      ...ups([1.6, 4.0, 6.6], [3.6, 6.4]),
    ],
  });
  latticeBalcony(cb, h801.F, h801.g, 0.2, 7.9, 3.25);

  // ---- w376254803, Drogaria Multiserviços JJ (west front, s from the north) ----
  const h803 = house(cb, {
    a: [-391.9, -206.0], b: [-390.6, -201.3], ring: [[-390.6, -201.3], [-391.9, -206.0], [-381.1, -208.8], [-380.4, -208.9], [-379.2, -204.2]],
    eave: 8.7, wall: white, base: { y: 3.0, m: gran, uv: 0.6 },
    openings: [
      { kind: 'win', s: 1.25, w: 1.9, y0: 0.35, h: 2.2, col: '#2a2c2e', cols: 1, rows: 1, frame: dk },
      { kind: 'door', s: 3.3, w: 0.9, y0: 0.05, h: 2.4, col: '#4a2e22', fill: 'iron', frame: bf },
      ...ups([1.3, 3.5], [3.6, 6.3]),
    ],
  });
  latticeBalcony(cb, h803.F, h803.g, 0.1, 4.8, 3.25);
  cb.plane(textTex(256, 160, (x) => {
    x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#c8282a'; x.font = 'bold 22px sans-serif'; x.fillText('DROGARIA', 14, 44);
    x.fillText('MULTISERVIÇOS', 14, 72); x.fillStyle = '#2a3a8a'; x.font = 'bold 44px sans-serif'; x.fillText('JJ', 186, 62);
    x.fillStyle = '#2a2c2e'; x.font = '18px sans-serif'; x.fillText('LOJA DAS CHAVES', 14, 110); x.fillText('E FECHADURAS', 14, 134);
  }), h803.F, 1.25, -0.1, h803.g + 1.75, 1.7, 1.05);

  // ---- w376254805 (west front, s from the north) ----
  const h805 = house(cb, {
    a: [-393.4, -211.6], b: [-391.9, -206.0], ring: [[-391.9, -206.0], [-393.4, -211.6], [-382.9, -214.2], [-382.6, -214.3], [-381.1, -208.8]],
    eave: 7.3, wall: white, base: { y: 3.0, m: gran, uv: 0.6 },
    openings: [
      { kind: 'win', s: 1.0, w: 1.4, y0: 0.6, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 2.55, w: 0.85, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.4, w: 1.7, y0: 0.6, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 1.5, w: 1.0, y0: 4.3, h: 1.0, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 4.4, w: 1.0, y0: 4.3, h: 1.0, col: '#efefea', cols: 2, rows: 1, frame: wf },
    ],
  });
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2a2c2e'; x.lineWidth = 4; x.strokeRect(24, 24, 80, 80); x.fillStyle = '#2a2c2e'; x.font = '44px serif'; x.fillText('CB', 30, 82); }), h805.F, 4.0, -0.1, h805.g + 1.35, 0.55, 0.55);

  // ---- w376254807 (west front, s from the north) ----
  const h807 = house(cb, {
    a: [-394.8, -217.3], b: [-393.4, -211.6], ring: [[-393.4, -211.6], [-394.8, -217.3], [-387.9, -219.1], [-384.5, -220.0], [-382.9, -214.2]],
    eave: 6.0, wall: white, base: { y: 3.0, m: gran, uv: 0.6 },
    openings: [
      { kind: 'door2', s: 1.9, w: 1.5, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'win', s: 4.4, w: 1.2, y0: 0.6, h: 1.4, col: '#3a3c40', cols: 1, rows: 1, frame: wf },
      { kind: 'french', s: 2.0, w: 1.0, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 },
      { kind: 'win', s: 4.5, w: 1.1, y0: 3.9, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: wf },
    ],
  });
  semicircleBalcony(cb, h807.F, h807.g, 0.4, 3.6);

  // ---- w376254809 (west front, s from the north) ----
  const h809 = house(cb, {
    a: [-396.7, -224.8], b: [-394.8, -217.3], ring: [[-394.8, -217.3], [-396.7, -224.8], [-386.3, -227.5], [-385.0, -222.6], [-388.5, -221.7], [-387.9, -219.1]],
    eave: 6.6, wall: mats.plaster('#f0e2de'), plinth: { y: 0.3, c: '#9a9a96' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'iron', frame: wf },
      roller(3.3, 0.9, 1.3, 1.1), roller(5.0, 0.9, 1.3, 1.1),
      { kind: 'french', s: 6.3, w: 1.0, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 },
      ...ups([1.6, 3.8]),
    ],
  });
  cb.box(paintMat('#f4f3ee', 0.85, 0), h809.F, 0, 7.7, 0, 0.7, h809.g + 3.0, h809.g + 3.25);   // the projecting slab

  // ---- w376254811 (west front, s from the north) ----
  const marble = mats.stone('#e6dcc4');
  const h811 = house(cb, {
    a: [-397.6, -228.5], b: [-396.7, -224.8], ring: [[-396.7, -224.8], [-397.6, -228.5], [-385.7, -231.6], [-385.4, -230.4], [-384.8, -227.9], [-386.3, -227.5]],
    eave: 6.9, wall: mats.plaster('#f2ead2'), base: { y: 3.0, m: marble, uv: 0.9 },
    openings: [
      { kind: 'door2', s: 1.2, w: 1.3, y0: 0.45, h: 2.3, col: '#5a2a22', fill: 'iron', frame: { c: '#d8ccb0', w: 0.15, stone: true }, depth: 0.6 },
      { kind: 'win', s: 2.55, w: 0.55, y0: 0.9, h: 1.4, col: '#3a2e28', fill: 'iron', frame: 'none' },
      { kind: 'win', s: 3.3, w: 0.55, y0: 0.9, h: 1.4, col: '#3a2e28', fill: 'iron', frame: 'none' },
      ...ups([1.2, 3.0]),
    ],
  });
  for (let k = 0; k < 3; k++) cb.box(marble, h811.F, 0.45, 1.95, 0, 0.3 * (3 - k), h811.g + k * 0.15, h811.g + (k + 1) * 0.15);   // the steps

  // ---- nº 81 (east front, s from the south) ----
  const mu = paintMat(MU, 0.85, 0);
  const h817 = house(cb, {
    a: [-370.2, -231.9], b: [-372.3, -239.9], ring: [[-372.3, -239.9], [-370.2, -231.9], [-384.2, -228.0], [-384.8, -227.9], [-385.4, -230.4], [-384.5, -230.6], [-385.4, -234.5], [-383.3, -235.0], [-383.8, -236.7], [-379.4, -237.9]],
    eave: 3.3, parapet: 4.5, wall: white, plinth: { y: 0.3, c: '#d8d4ca' },
    openings: [
      { kind: 'door', s: 0.9, w: 0.65, y0: 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 2, frame: { c: MU, w: 0.1 } },
      { kind: 'win', s: 2.9, w: 1.7, y0: 0.8, h: 1.3, col: '#f2f2ee', fill: 'iron', frame: { c: MU, w: 0.12 } },
      { kind: 'win', s: 5.4, w: 1.9, y0: 0.8, h: 1.3, col: '#f2f2ee', fill: 'iron', frame: { c: MU, w: 0.12 } },
      { kind: 'door', s: 7.55, w: 0.9, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'panels', frame: { c: MU, w: 0.1 } },
    ],
  });
  cb.box(mu, h817.F, 0, 8.3, -0.01, 0.12, h817.g + 2.55, h817.g + 2.7);
  cb.box(mu, h817.F, 1.4, 7.0, -0.01, 0.1, h817.g + 3.55, h817.g + 3.7);
  cb.box(mu, h817.F, 1.2, 7.2, -0.01, 0.14, h817.g + 4.35, h817.g + 4.5);
  for (const [s0, s1] of [[0, 0.22], [8.08, 8.3]]) cb.box(mu, h817.F, s0, s1, -0.01, 0.04, h817.g, h817.g + 4.5);

  // ---- nº 77 (east front, s from the south) ----
  const h819 = house(cb, {
    a: [-367.5, -224.5], b: [-369.3, -232.1], ring: [[-369.3, -232.1], [-367.5, -224.5], [-379.2, -221.4], [-382.3, -220.6], [-384.2, -228.0]],
    eave: 3.5, wall: mats.plaster('#efe2bc'), plinth: { y: 0.15, c: '#cfc6ae' },
    openings: [
      { kind: 'win', s: 1.0, w: 1.3, y0: 0.4, h: 2.0, col: '#3a3c3e', cols: 1, rows: 1, frame: { c: '#5a5e62', w: 0.1 } },
      roller(2.8, 0.85, 1.05, 1.25, { c: '#f2f0ea', w: 0.08 }),
      { kind: 'door', s: 4.7, w: 0.85, y0: 0.05, h: 2.3, col: '#b8bcbc', fill: 'glass', cols: 2, rows: 3, frame: { c: '#9a9e9e', w: 0.08 } },
      roller(6.7, 0.85, 1.1, 1.25, { c: '#f2f0ea', w: 0.08 }),
    ],
  });
  for (const [s, w] of [[2.8, 1.25], [4.7, 1.05], [6.7, 1.3]] as const) cb.box(paintMat('#a8acae', 0.85, 0), h819.F, s - w / 2, s + w / 2, -0.01, 0.02, h819.g + 2.4, h819.g + 2.95);
  cb.box(paintMat('#f4f3ee', 0.85, 0), h819.F, -0.1, 7.9, 0, 0.45, h819.g + 3.05, h819.g + 3.5);   // the projecting fascia

  // ---- Exército 37 (north front, s from the east) ----
  const old = mats.weathered('#cbb48a');
  const h952 = house(cb, {
    a: [-409.2, -171.1], b: [-419.0, -168.6], ring: [[-407.6, -165.3], [-406.8, -162.3], [-405.5, -157.4], [-415.4, -154.9], [-417.9, -154.3], [-418.6, -156.9], [-416.0, -157.6], [-419.0, -168.6], [-409.2, -171.1]],
    eave: 3.5, wall: old, plinth: { y: 0.3, c: '#a8946a' }, cornice: '#d8c8a2',
    openings: [
      { kind: 'door2', s: 0.9, w: 1.5, y0: 0.05, h: 2.4, col: '#7a8a78', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 4.2, w: 1.2, y0: 1.5, h: 0.85, col: '#a08458', fill: 'panels', frame: { c: '#e8e2d2', w: 0.1 } },
    ],
  });
  balustrade(cb, h952.F, h952.g + 3.5, 2.2, 10.1);

  // ---- w376064937 / w376064936 (west fronts, s from the north) ----
  const block = (a: P, b: P, ring: P[], eave: number, door: number, bal: [number, number][], awn: number[]) => {
    const h = house(cb, {
      a, b, ring, eave, wall: white, plinth: { y: 0.15, c: '#cfcac0' },
      bands: [2.95, 5.85, 8.75, 11.55].map((y) => ({ y0: y, y1: y + 0.25, c: '#e8c66a', p: 0.02 })),
      openings: [
        ...[1.5, 3.9, 8.6, 11.0].filter((s) => Math.abs(s - door) > 1.4).map((s) => roller(s, 0.9, 1.2, 1.2)),
        { kind: 'door', s: door, w: 1.1, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'iron', frame: wf },
        ...[3.4, 6.3, 9.2, 12.0].flatMap((y0) => [1.5, 3.9, 6.3, 8.6, 11.0].map((s): Opening => (bal.some(([s0, s1]) => s > s0 && s < s1) ? { kind: 'french', s, w: 1.1, y0: y0 - 0.2, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 } : roller(s, y0, 1.2, 1.25)))),
      ],
      balconies: [3.2, 6.1, 9.0, 11.8].flatMap((y) => bal.map(([s0, s1]) => ({ s0, s1, y, d: 0.9, solid: 0.55, front: '#e8c66a', rail: '#f2f2ee', edge: '#e6cf88' }))),
    });
    for (const [k, y] of [[0, 5.75], [1, 8.65]] as const) for (const s of awn) awning(cb, h.F, h.g + y, s, 2.4, k);
  };
  block([-433.7, -116.7], [-430.5, -104.6], [[-418.3, -120.8], [-415.2, -108.8], [-430.5, -104.6], [-433.7, -116.7]], 14.5, 6.3, [[0.3, 2.8], [7.4, 9.9]], [1.55]);
  block([-437.2, -129.9], [-433.7, -116.7], [[-421.8, -134.0], [-418.3, -120.8], [-433.7, -116.7], [-437.2, -129.9]], 13.4, 7.4, [[2.7, 5.2], [9.8, 12.3]], [11.05]);
}

/** A slab balcony whose white parapet is a frame of rectangles over a dark ground (the Exército blocks of the 70s). */
function latticeBalcony(cb: CB, F: Fr, g: number, s0: number, s1: number, y: number) {
  const W = paintMat('#f4f3ee', 0.85, 0), dark = paintMat('#3a3c40', 0.8, 0), d = 0.9;
  cb.box(W, F, s0, s1, 0, d, g + y - 0.18, g + y);
  cb.box(dark, F, s0, s1, d - 0.06, d - 0.04, g + y, g + y + 0.95);
  for (let s = s0; s < s1 - 0.3; s += 1.4) {
    for (const [a, b] of [[s + 0.15, s + 1.25]] as const) {
      cb.box(W, F, a, b, d - 0.04, d, g + y + 0.2, g + y + 0.28); cb.box(W, F, a, b, d - 0.04, d, g + y + 0.62, g + y + 0.7);
      cb.box(W, F, a, a + 0.08, d - 0.04, d, g + y + 0.2, g + y + 0.7); cb.box(W, F, b - 0.08, b, d - 0.04, d, g + y + 0.2, g + y + 0.7);
    }
  }
  cb.box(W, F, s0, s1, d - 0.06, d + 0.02, g + y + 0.9, g + y + 1.0);
}

/** A white balcony whose solid parapet has a semicircle cut down from its top edge, two dark bars across the cut. */
function semicircleBalcony(cb: CB, F: Fr, g: number, s0: number, s1: number) {
  const W = paintMat('#f4f3ee', 0.85, 0), y = 3.1, d = 0.9, h = 1.1, w = s1 - s0, r = Math.min(0.95, w * 0.3);
  cb.box(W, F, s0, s1, 0, d, g + y - 0.2, g + y);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w, h);
  const c = w * 0.55;
  sh.lineTo(c + r, h); sh.absarc(c, h, r, 0, Math.PI, true); sh.lineTo(0, h); sh.closePath();
  cb.geo(W, new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }), F, s0, d - 0.12, g + y);
  for (const side of [-1, 1]) cb.box(W, F, side < 0 ? s0 : s1 - 0.12, side < 0 ? s0 + 0.12 : s1, 0, d, g + y, g + y + h);
  const bar = paintMat('#2a2c2e', 0.5, 0.3);
  for (const yy of [h - 0.35, h - 0.05]) cb.box(bar, F, s0 + c - r - 0.05, s0 + c + r + 0.05, d - 0.08, d - 0.03, g + y + yy - 0.04, g + y + yy);
}

/** Square posts with lattice panels between them along the top of a wall. */
function balustrade(cb: CB, F: Fr, y: number, s0: number, s1: number) {
  const post = mats.weathered('#d2c4a2');
  const lat = textTex(64, 64, (x) => { x.fillStyle = '#6a6458'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d8cca8'; x.lineWidth = 6; for (const o of [-32, 0, 32, 64]) { x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 32, 32); x.lineTo(o, 64); x.stroke(); } });
  lat.wrapS = lat.wrapT = THREE.RepeatWrapping; lat.repeat.set(2, 1);
  const lm = new THREE.MeshStandardMaterial({ map: lat, roughness: 0.9 });
  cb.box(post, F, s0, s1, -0.25, 0.02, y, y + 0.15);
  let prev = s0;
  for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / 4) {
    cb.box(post, F, s - 0.18, s + 0.18, -0.2, 0.06, y, y + 1.05);
    if (s > s0) cb.plane(lm, F, (prev + s) / 2, -0.06, y + 0.55, s - prev - 0.36, 0.7);
    prev = s;
  }
  cb.box(post, F, s0 - 0.1, s1 + 0.1, -0.22, 0.08, y + 0.95, y + 1.08);
}

/** A striped fabric awning over a balcony. */
function awning(cb: CB, F: Fr, y: number, s: number, w: number, k: number) {
  const t = textTex(64, 16, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2eee4' : '#b8a888'; x.fillRect(i * 8, 0, 8, 16); } });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
  cb.geo(m, new THREE.BoxGeometry(w, 0.03, 1.0).rotateX(0.5 + k * 0.05).translate(0, 0, 0.46), F, s, 0, y);
}

const mod: RefModule = {
  name: 'exercito-west-drogaria-row',
  // the balconies and awnings along these blocks, read off the aerial photo as a 9 m block in the street
  dropExtras: [-32],
  ids: [376254801, 376254803, 376254805, 376254807, 376254809, 376254811, 376254817, 376254819, 376064952, 376064937, 376064936],
  build,
};
export default mod;

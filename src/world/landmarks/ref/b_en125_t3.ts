// EN125 in town (Avenida Fernando Salgueiro Maia) x -1055 .. -1182, from Diogo's Street View shots (data/refs/sv,
// 2026-05; reference only). s runs left to right as the photo sees each front.
//  - 374538417: a modern white box; its east side on the side street: a grey door and a shop window of dark glass in
//    a beige stone surround; its EN125 end the Ana Cabeleireiros shopfront (black band, wide window, stone panel).
//  - 374538419: a white cottage on a grey stone plinth, cobalt-blue panels over each opening and under the windows;
//    two windows in brown frames either side of a brown door with an iron grille.
//  - 374538421: a cottage faced in rubble stone, orange surrounds and an orange eave band: a white louvred window, a
//    white door under a fanlight, another louvred window.
//  - 374538422: gone: an empty lot behind a wire fence ("vende-se").
//  - 374538423: a white cottage with green shutters behind a white wall and green gates.
//  - 374538430: a white cottage trimmed in dark green (pilasters, plinth, frames) under a moulded parapet with panels:
//    two round-headed louvred windows either side of a white door, a square window at the west end.
//  - 374538436: white on an orange plinth: one small window behind an iron grille in an orange frame.
//  - 374538437: an old cottage, the plaster flaking to ochre: a pale blue glazed door, a "vende-se" board.
//  - 374538438: faced in beige ceramic tiles: one white louvred window.
//  - 374538405 / 374538407 (north side): white cottages trimmed in yellow behind a garden wall with yellow coping and
//    piers and a green gate: 405 on a green plinth with a green-framed window, 407 with a crested parapet.
//  - 374538412: a tall white garden wall with white panel gates in front of its house.
import * as THREE from 'three';
import { paintMat, stoneMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { gardenWall, tileEave, sign, panel, lineFrame , tilesAt } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // ---- 417: the east side ----
  house(cb, {
    a: [-1058.4, 281.3], b: [-1062.0, 269.1], ring: [[-1062, 269.1], [-1058.4, 281.3], [-1063.5, 282.6], [-1067.4, 270.4]],
    eave: 5.8, parapet: 6.1, wall: mats.plaster('#f7f7f5'),
    openings: [
      { kind: 'door', s: 7.6, w: 1.0, y0: 0.05, h: 2.4, col: '#5f6366', fill: 'panels', frame: { c: '#d7c4a0', w: 0.12, stone: true } },
      { kind: 'french', s: 10.2, w: 2.6, y0: 0.4, h: 2.3, col: '#24282b', fill: 'glass', cols: 1, rows: 1, frame: { c: '#d7c4a0', w: 0.35, stone: true } },
    ],
  });
  // ---- 417: its EN125 end (Street View li-1062, 9 Dec 2026, after Diogo's screenshot at (-1063, 267)): Ana
  //      Cabeleireiros: white over a black glossy band, the wide shop window with the salon's logo, a beige stone panel ----
  { const ring: [number, number][] = [[-1062, 269.1], [-1058.4, 281.3], [-1063.5, 282.6], [-1067.4, 270.4]];
    const hn = house(cb, { a: [-1062.0, 269.1], b: [-1067.4, 270.4], ring, eave: 5.8, parapet: 6.1, wall: mats.plaster('#f7f7f5'), mass: false, roof: false,
      base: { y: 2.85, m: paintMat('#151617', 0.25, 0.3) },
      openings: [{ kind: 'french', s: 2.5, w: 4.0, y0: 0.55, h: 1.95, col: '#1c1d1e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#151617', w: 0.12 } }] });
    cb.box(tilesAt('#d2b88e', 0.6), hn.F, 4.75, hn.L, 0, 0.04, hn.g, hn.g + 2.85);
    sign(cb, hn.F, hn.g, 2.5, 1.0, 1.2, 1.0, panel('#dfe2e4', [{ t: 'ANA', c: '#2a2a2a', s: 0.34, font: '600 {px}px Georgia, serif' }, { t: 'CABELEIREIROS', c: '#2a2a2a', s: 0.18 }], 256, 220), 0.02); }
  // ---- 419: blue panels ----
  const blue = '#1f5fc8', bf = { c: '#f4f3ef', w: 0.05 };
  const h419 = house(cb, {
    a: [-1084.8, 275.4], b: [-1091.4, 277.4], ring: [[-1084.8, 275.4], [-1083.5, 279.5], [-1080.4, 278.6], [-1081.5, 274.5], [-1080.5, 274.2], [-1077.2, 285.4], [-1087.9, 288], [-1091.4, 277.4]],
    eave: 3.0, wall: mats.plaster(W), base: { y: 0.45, m: paintMat('#8f9499', 0.8, 0) },
    openings: [
      { kind: 'win', s: 1.2, w: 0.95, y0: 1.0, h: 1.05, col: '#5a3424', fill: 'glass', cols: 2, rows: 2, frame: bf },
      { kind: 'door', s: 3.3, w: 0.95, y0: 0.05, h: 2.2, col: '#6a3c24', fill: 'bars', frame: bf },
      { kind: 'win', s: 5.4, w: 0.95, y0: 1.0, h: 1.05, col: '#5a3424', fill: 'glass', cols: 2, rows: 2, frame: bf },
    ],
  });
  const bm = paintMat(blue, 0.6, 0);
  for (const [s, w] of [[1.2, 1.1], [3.3, 1.1], [5.4, 1.1]]) cb.box(bm, h419.F, s - w / 2, s + w / 2, 0, 0.02, h419.g + 2.3, h419.g + 2.85);
  for (const s of [1.2, 5.4]) cb.box(bm, h419.F, s - 0.55, s + 0.55, 0, 0.02, h419.g + 0.45, h419.g + 0.95);
  tileEave(cb, h419.F, 6.9, h419.g + 3.0, '#c0634a', 1.0, 0.4);
  // ---- 421: rubble stone ----
  // (round 66, Street View (-1104.5, 275.6) looking 164: the plain stone texture read as flat brown; the wall is rubble,
  //  irregular beige / ochre / grey stones in pale mortar)
  const rub = textTex(512, 512, (x) => {
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#cbbd9e'; x.fillRect(0, 0, 512, 512);
    const cols = ['#b89a6c', '#c9ae80', '#a88a60', '#d2b98e', '#9a8a74', '#bfa27a', '#8f7a5e'];
    for (let i = 0; i < 900; i++) { const cx = r() * 512, cy = r() * 512, w = 30 + r() * 44, h = 20 + r() * 26; x.fillStyle = cols[Math.floor(r() * cols.length)];
      x.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rr = 0.75 + r() * 0.3; x.lineTo(cx + Math.cos(a) * w / 2 * rr, cy + Math.sin(a) * h / 2 * rr); } x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(cx - w / 3, cy + h / 4, w / 1.5, 2); } });
  rub.wrapS = rub.wrapT = THREE.RepeatWrapping; rub.repeat.set(0.4, 0.4);
  const stone = new THREE.MeshStandardMaterial({ map: rub, roughness: 0.95 }), orange = '#e07a2e', of = { c: orange, w: 0.14, p: 0.03 }; void stoneMat;
  const h421 = house(cb, {
    a: [-1102.7, 280.3], b: [-1110.5, 282.5], ring: [[-1102.7, 280.3], [-1100.3, 288.1], [-1108.1, 290.4], [-1110.5, 282.5]],
    eave: 3.6, wall: stone, bands: [{ y0: 3.35, y1: 3.6, c: orange, p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.5, w: 0.95, y0: 1.0, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: of },
      { kind: 'door', s: 4.8, w: 0.95, y0: 0.05, h: 2.45, col: '#f6f6f3', fill: 'glass', cols: 2, rows: 3, frame: of, arch: 0.3 },
      { kind: 'win', s: 6.8, w: 0.8, y0: 1.0, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: of },
    ],
  });
  for (const s of [0, 7.95]) cb.box(paintMat(orange, 0.7, 0), h421.F, s, s + 0.15, 0, 0.04, h421.g, h421.g + 3.6);
  tileEave(cb, h421.F, 8.1, h421.g + 3.6, '#c25b3c', 1.1, 0.45);
  // ---- 422: the empty lot's wire fence ----
  { const { F, L } = lineFrame([-1109.1, 290.2], [-1114.7, 292]), g = cb.ground([-1112, 291]), post = paintMat('#6b5a45', 0.9, 0), wire = paintMat('#7c7f80', 0.5, 0.5);
    for (let s = 0; s <= L; s += 1.8) cb.box(post, F, s - 0.04, s + 0.04, 1.12, 1.2, g, g + 1.2);
    for (const y of [0.4, 0.8, 1.15]) cb.box(wire, F, 0, L, 1.15, 1.17, g + y, g + y + 0.015);
    sign(cb, F, g, 3.8, 0.6, 0.6, 0.45, panel('#ffffff', [{ t: 'VENDE-SE', c: '#111', s: 0.5 }], 256, 192), 1.25); }
  // ---- 423 behind its wall ----
  const gr = '#2f6a3c';
  house(cb, {
    a: [-1114.2, 293.3], b: [-1120.2, 295.2], ring: [[-1114.2, 293.3], [-1113, 296.4], [-1111.1, 302], [-1115.2, 303.4], [-1114.1, 306.5], [-1116.2, 307.1], [-1120.2, 295.2]],
    eave: 3.1, parapet: 3.5, wall: mats.plaster(W), plinth: { y: 0.3, c: '#dcdad3' },
    openings: [
      { kind: 'win', s: 1.3, w: 0.8, y0: 1.0, h: 1.1, col: gr, fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.1, w: 0.85, y0: 0.05, h: 2.3, col: '#f6f6f3', fill: 'panels', frame: wf, arch: 0.2 },
      { kind: 'win', s: 4.9, w: 0.8, y0: 1.0, h: 1.1, col: gr, fill: 'louvres', frame: wf },
    ],
  });
  gardenWall(cb, [-1113.4, 290.4], [-1119.6, 292.4], { h: 1.0, c: W, gaps: [[1.0, 2.0, gr], [2.6, 5.4, gr]] });
  // ---- 430: green-trimmed with the moulded parapet ----
  const teal = '#1d4f48', tf = { c: teal, w: 0.16, p: 0.03 };
  const h430 = house(cb, {
    a: [-1129.9, 289.7], b: [-1138.7, 292], ring: [[-1138.7, 292], [-1129.9, 289.7], [-1127.3, 299.3], [-1134, 301.1], [-1134.7, 298.3], [-1137, 298.8]],
    eave: 3.2, parapet: 4.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.35, c: teal },
    bands: [{ y0: 3.1, y1: 3.3, c: teal, p: 0.05 }, { y0: 4.25, y1: 4.4, c: teal, p: 0.05 }],
    openings: [
      { kind: 'win', s: 1.2, w: 0.85, y0: 0.95, h: 1.25, col: '#f6f6f3', fill: 'louvres', frame: tf, arch: 0.25 },
      { kind: 'door', s: 3.3, w: 0.95, y0: 0.05, h: 2.35, col: '#f6f6f3', fill: 'panels', frame: tf, arch: 0.25 },
      { kind: 'win', s: 5.4, w: 0.85, y0: 0.95, h: 1.25, col: '#f6f6f3', fill: 'louvres', frame: tf, arch: 0.25 },
      { kind: 'win', s: 8.0, w: 0.8, y0: 1.0, h: 1.1, col: '#f6f6f3', fill: 'louvres', frame: tf },
    ],
  });
  const tm = paintMat(teal, 0.7, 0);
  for (const s of [0, 6.7]) cb.box(tm, h430.F, s, s + 0.3, 0, 0.06, h430.g + 0.35, h430.g + 4.5);
  for (const [s0, s1] of [[0.5, 3.0], [3.6, 6.3]]) { cb.box(tm, h430.F, s0, s1, 0, 0.04, h430.g + 3.55, h430.g + 3.6); cb.box(tm, h430.F, s0, s1, 0, 0.04, h430.g + 4.0, h430.g + 4.05); }
  // ---- 436 / 437 / 438 ----
  const h436 = house(cb, {
    a: [-1157.3, 297.9], b: [-1165.2, 299.7], ring: [[-1157.3, 297.9], [-1155.2, 308], [-1162.8, 309.6], [-1165.2, 299.7]],
    eave: 3.4, wall: mats.plaster(W), plinth: { y: 1.0, c: '#d2553a' },
    openings: [{ kind: 'win', s: 4.8, w: 0.6, y0: 1.0, h: 1.0, col: '#2b2b2b', fill: 'bars', frame: { c: '#e0603a', w: 0.12 } }],
  });
  tileEave(cb, h436.F, 8.1, h436.g + 3.4, '#c25b3c', 1.0, 0.4);
  const h437 = house(cb, {
    a: [-1165.2, 299.7], b: [-1172.2, 301.5], ring: [[-1162.8, 309.6], [-1165.9, 310.3], [-1167, 305.7], [-1171.1, 306.6], [-1171.5, 304.9], [-1172.2, 301.5], [-1165.2, 299.7]],
    eave: 3.2, wall: mats.plaster('#ddd0aa'), plinth: { y: 0.3, c: '#c9b993' },
    openings: [{ kind: 'door', s: 3.5, w: 0.8, y0: 0.05, h: 2.15, col: '#9ec3dc', fill: 'glass', cols: 1, rows: 3, frame: wf }],
  });
  sign(cb, h437.F, h437.g, 1.4, 1.9, 0.9, 0.6, panel('#1f57a8', [{ t: 'VENDE-SE', c: '#ffffff', s: 0.45 }, { t: 'TERRENO', c: '#ffffff', s: 0.25 }], 256, 192));
  tileEave(cb, h437.F, 7.2, h437.g + 3.2, '#9a6650', 1.0, 0.4);
  const h438 = house(cb, {
    a: [-1172.2, 301.5], b: [-1181.2, 303.8], ring: [[-1171.5, 304.9], [-1175.5, 306], [-1174.4, 311.8], [-1178.5, 313.1], [-1181.2, 303.8], [-1172.2, 301.5]],
    eave: 3.4, wall: tilesAt('#cbbfae', 0.3),
    openings: [{ kind: 'win', s: 3.6, w: 1.0, y0: 1.0, h: 1.1, col: '#f6f6f3', fill: 'louvres', frame: wf }],
  });
  tileEave(cb, h438.F, 9.3, h438.g + 3.4, '#c25b3c', 1.0, 0.4);
  // ---- north side: 405 / 407 behind their wall ----
  const yel = '#e6c45c', yf = { c: yel, w: 0.14, p: 0.02 };
  const h405 = house(cb, {
    a: [-1099.5, 261.5], b: [-1091.6, 260.1], ring: [[-1099.5, 261.5], [-1101.3, 250], [-1096.9, 249.2], [-1096.4, 252.3], [-1092.9, 251.7], [-1091.6, 260.1]],
    eave: 2.9, wall: mats.plaster(W), plinth: { y: 0.35, c: '#3d8a4c' },
    openings: [
      { kind: 'win', s: 3.0, w: 0.9, y0: 0.95, h: 1.05, col: '#e9e9e5', fill: 'glass', cols: 2, rows: 2, frame: { c: '#3d8a4c', w: 0.12 } },
      { kind: 'door', s: 5.0, w: 0.85, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'panels', frame: { c: '#3d8a4c', w: 0.1 } },
    ],
  });
  tileEave(cb, h405.F, 8.0, h405.g + 2.9, '#c25b3c', 1.0, 0.4);
  const h407 = house(cb, {
    a: [-1107.4, 262.7], b: [-1099.5, 261.5], ring: [[-1099.5, 261.5], [-1107.4, 262.7], [-1109.2, 251.2], [-1101.3, 250]],
    eave: 3.5, parapet: 4.1, wall: mats.plaster(W), plinth: { y: 0.35, c: yel }, bands: [{ y0: 3.35, y1: 3.55, c: yel, p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: yf },
      { kind: 'door', s: 4.0, w: 0.9, y0: 0.05, h: 2.3, col: '#f6f6f3', fill: 'panels', frame: yf },
      { kind: 'win', s: 6.0, w: 0.9, y0: 1.0, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: yf },
    ],
  });
  cb.box(mats.plaster(W), h407.F, 3.3, 4.7, -0.22, -0.18, h407.g + 4.1, h407.g + 4.5);   // the crest
  gardenWall(cb, [-1089.9, 264.9], [-1101.9, 268.3], { h: 0.6, c: W, cap: yel, rail: 1.2, railC: '#2f5a3a', gaps: [[6.0, 7.2, '#2f5a3a']] });
  gardenWall(cb, [-1101.9, 268.3], [-1108.9, 270.2], { h: 0.6, c: W, cap: yel, rail: 1.2, railC: '#2f5a3a', gaps: [[3.0, 4.2, '#2f5a3a']] });
  // ---- 412: the tall white wall and its panel gates ----
  gardenWall(cb, [-1108.9, 270.2], [-1114.9, 271.9], { h: 1.7, c: W, gaps: [[0.4, 4.8, '#f2f2ee']] });
}

const mod: RefModule = {
  name: 'en125-t3',
  ids: [374538417, 374538419, 374538420, 374538421, 374538422, 374538423, 374538430, 374538436, 374538437, 374538438, 374538405, 374538407],
  build,
};
export default mod;

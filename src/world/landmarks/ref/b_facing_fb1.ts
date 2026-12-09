// Facing batch 1 (centre and port edge): road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, lineFrame, type FrontSpec } from './en125Kit';
import * as THREE from 'three';
import { textTex, paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  263079341: { a: [168, 443], b: [171.6, 457.2], L: 14.6, h: [14.9, 17.5], ring: [[171.6, 457.2], [168, 443], [215.5, 430.8], [215.8, 432], [209.8, 433.5], [210.8, 437.5], [216.8, 436], [219.2, 445]] },
  263129373: { a: [-593.1, 317.5], b: [-549.9, 306.4], L: 44.6, h: [13.8, 16.6], ring: [[-596.7, 303.4], [-553.6, 292.3], [-549.9, 306.4], [-593.1, 317.5]] },
  263130121: { a: [-563.4, 272.7], b: [-566, 262.2], L: 10.8, h: [4.1, 4.8], ring: [[-590.1, 248.2], [-580.1, 248.1], [-579.9, 253.1], [-574.5, 254.5], [-566, 262.2], [-563.4, 272.7], [-566.2, 283.3], [-573.7, 290.8], [-584.3, 293.4], [-594.7, 291.1], [-602.5, 283.7], [-605.5, 273.3], [-602.8, 262.5], [-595.4, 255], [-590, 252.9]] },
  263269664: { a: [-172.5, -323], b: [-163.1, -325.6], L: 9.8, h: [5, 5.9], ring: [[-183.1, -361.3], [-173.8, -363.9], [-168.8, -345.8], [-163.1, -325.6], [-172.5, -323]] },
  263269675: { a: [-384.3, -437.1], b: [-393.6, -469.6], L: 33.8, h: [7.6, 8.1], ring: [[-407.2, -465.6], [-393.6, -469.6], [-384.3, -437.1], [-397.9, -433.2]] },
  279740895: { a: [-145.4, -61.2], b: [-146.7, -65.5], L: 4.5, h: [3.6, 6.4], ring: [[-146.7, -65.5], [-145.4, -61.2], [-155.3, -58.5], [-156.4, -62.8]] },
  282020990: { a: [-52.2, -72.6], b: [-62.5, -69.9], L: 10.6, h: [8, 10.1], ring: [[-62.5, -69.9], [-52.2, -72.6], [-51.9, -71.4], [-53.3, -71], [-52.9, -69.3], [-51.5, -69.7], [-49, -60.7], [-50.4, -60.3], [-50, -58.9], [-48.7, -59.2], [-48, -56.7], [-48.6, -56.5], [-48.6, -56.8], [-52.5, -55.7], [-56.1, -54.7], [-57.1, -54.5], [-58.3, -58.9], [-60, -65.2], [-61.2, -64.8]] },
  282035229: { a: [-51.5, -97.9], b: [-50, -92.3], L: 5.8, h: [7.6, 10.4], ring: [[-43.6, -100], [-42.1, -94.4], [-42.6, -94.3], [-50, -92.3], [-51.5, -97.9]] },
};
const S: Record<number, FrontSpec> = {
  263079341: { wall: '#e8e4dc', dado: [0.8, '#d9d4c8'], row: 'w', up: 'w', parapet: 0.3 },
  263129373: { wall: '#f6f6f3', band: '#2f6a46', dado: [0.4, '#d9d7d0'], row: 'w w d w w', up: 'w B w B w', bal: '#2f6a46' },
  263130121: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'w w s s', parapet: 0.3 },
  263269664: { wall: '#d9c08a', dado: [0.6, '#bfae86'], row: '- G:#a8b090 -', eave: true },
  279740895: { wall: '#e8e0d0', dado: [3.0, '#e8e0d0'], row: 's d:#3a2a20 G:#ecebe6', up: 'w w w' },
  282020990: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], trim: '#d6d1c6', trimW: 0.22, row: '- p:#8a9aa0 g:#efefeb', cornice: true },
  282035229: { wall: '#f1e6c8', dado: [0.6, '#e6d0b8'], trim: '#e6d0b8', row: 'w p:#f4f4f1', cornice: true },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 263269675, the warehouse on Rua Barão do Rio Zêzere (audit round 22, pano (-376.5, -458.4) looking 255; s runs from
  // the south end, left to right in the photo): grey precast panels with vertical joints, the top ~1.4 m clad in
  // blue corrugated sheet, two tall brown roller doors, a small green door between two grilled windows, high strip windows
  const d = D[263269675], brown = { c: '#4a3026', w: 0.12 }, dk = { c: '#9a9c9a', w: 0.06 };
  const stripes = textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#4a7cba'; x.fillRect(i * 8, 0, 8, 64); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  const h = house(cb, { a: d.a, b: d.b, ring: d.ring, eave: 7.6, wall: mats.plaster('#d6d3ca'), bands: [{ y0: 6.2, y1: 7.6, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
    openings: [
      { kind: 'door2', s: 8.5, w: 2.85, y0: 0.05, h: 4.3, col: '#5a3a2c', fill: 'panels', frame: brown },
      { kind: 'win', s: 17.7, w: 0.75, y0: 0.9, h: 0.9, col: '#6a6e70', fill: 'bars', frame: dk },
      { kind: 'door', s: 18.7, w: 0.9, y0: 0.05, h: 2.1, col: '#5a8a4a', fill: 'panels', frame: dk },
      { kind: 'win', s: 19.7, w: 0.75, y0: 0.9, h: 0.9, col: '#6a6e70', fill: 'bars', frame: dk },
      { kind: 'door2', s: 22.6, w: 4.1, y0: 0.05, h: 4.6, col: '#5a3a2c', fill: 'panels', frame: brown },
      { kind: 'win', s: 21.0, w: 2.5, y0: 5.0, h: 0.45, col: '#3a4450', fill: 'glass', frame: dk },
      { kind: 'win', s: 28.1, w: 0.6, y0: 5.0, h: 0.6, col: '#3a4450', fill: 'glass', frame: dk },
    ] });
  for (const s of [2.6, 9.9, 17.2, 24.7, 31.9]) cb.box(mats.plaster('#c9c6bc'), h.F, s - 0.06, s + 0.06, 0, 0.02, h.g, h.g + 6.2);
  // 263079341's east front on Av. da República south of 285896734 (audit round 36, pano (225.7, 433.2) looking 255; s
  // from the south): the same peach block, a ground floor in white stone set behind square peach columns, the recessed
  // glazed lobby, solid-fronted balconies with planters above
  { const e = D[263079341];
    specFront(cb, { a: [219.2, 445], b: [216.8, 436], L: 9.3, h: e.h, ring: e.ring }, { wall: '#eebc9c', tiles: ['#ece8de', '#e8e4da'], tilesH: 3.2, row: 's:#f4f4f1 d s:#f4f4f1', up: 'B B B', bal: '#f4f4f1', balSolid: '#f2f1ec' },
      (c: CB, hh: any) => house(c, { ...hh, mass: false, roof: false }), mats); }
  // its south end on Rua do Comércio, the REALBIG car workshop (audit round 24, pano (-381.8, -420.7) looking 345):
  // white below a long low strip window, three dark windows upstairs, the blue cladding carrying the white sign; and
  // the white electrical kiosk with a grey steel door just south of the corner
  const hs = house(cb, { a: [-397.9, -433.2], b: [-384.3, -437.1], ring: d.ring, mass: false, roof: false, eave: 7.6, wall: mats.plaster('#ecebe6'),
    bands: [{ y0: 6.2, y1: 7.6, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
    openings: [{ kind: 'win', s: 7.0, w: 10.0, y0: 2.0, h: 0.5, col: '#3a4450', fill: 'glass', cols: 8, rows: 1, frame: dk },
      ...[3.2, 7.0, 10.8].map((s) => ({ kind: 'win' as const, s, w: 1.6, y0: 3.6, h: 1.3, col: '#2c3136', fill: 'glass' as const, cols: 2, rows: 1, frame: { c: '#2c3136', w: 0.06 } }))] });
  cb.plane(textTex(512, 96, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1f3f7a'; x.font = 'bold 54px Arial'; x.fillText('REALBIG', 20, 66); x.font = '30px Arial'; x.fillText('Oficina Auto', 300, 64); }), hs.F, 7.0, 0.05, hs.g + 6.9, 6.0, 1.1);
  { const k = lineFrame([-384.6, -431.4], [-381.6, -432.3]), g = cb.ground([-383, -432.8]);
    cb.box(mats.plaster('#f2f1ec'), k.F, 0, k.L, 0, 4, g, g + 2.9); cb.solid(k.F, 0, k.L, 0, 4, g, g + 2.9);
    cb.box(paintMat('#8e9294', 0.5, 0.4), k.F, 1.0, 2.0, -0.03, 0, g + 0.05, g + 2.1); }
}

const mod: RefModule = { name: 'facing-fb1', ids: [263079341, 263129373, 263130121, 263269664, 263269675, 279740895, 282020990, 282035229], build };
export default mod;

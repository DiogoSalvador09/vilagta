// Rua do Comércio, the warehouse row on its south side (x -148 .. -387), from Google Street View looked up from the
// street (2026-05, reference only; data/sv-look s-rua-do-come-rcio-*): units with walls of pale concrete block, each with
// a big sectional door (white, or brown, or green, as Street View shows) and a small door or window, a band of small high
// windows; in front a yard behind a low white wall carrying blue bar railings and sliding gates, white piers with the
// meter boxes and letterboxes. Also the same units on the industrial estate to the north-east (data/sv-look f-144 .. f-161).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  700826766: { a: [-370.1, -412.9], b: [-386.5, -408.5], L: 17.0, h: [7.9, 8.4], ring: [[-370.1, -412.9], [-367.3, -403], [-383.8, -398.5], [-386.5, -408.5]] },
  700826769: { a: [-359, -416.2], b: [-370.1, -412.9], L: 11.6, h: [8.1, 8.5], ring: [[-367.1, -402.3], [-367.3, -403], [-370.1, -412.9], [-359, -416.2], [-356, -405.3]] },
  700826770: { a: [-347.3, -419.5], b: [-359, -416.2], L: 12.2, h: [8, 8.4], ring: [[-356, -405.3], [-359, -416.2], [-347.3, -419.5], [-344.2, -408.5]] },
  700826772: { a: [-335.8, -422.9], b: [-347.3, -419.5], L: 12.0, h: [8, 8.5], ring: [[-344.2, -408.5], [-347.3, -419.5], [-335.8, -422.9], [-332.8, -411.6]] },
  700826773: { a: [-324.2, -426.1], b: [-335.8, -422.9], L: 12.0, h: [8, 8.7], ring: [[-332.8, -411.6], [-335.8, -422.9], [-324.2, -426.1], [-321, -414.8]] },
  700826776: { a: [-312.4, -429.5], b: [-324.2, -426.1], L: 12.3, h: [7.9, 8.4], ring: [[-321, -414.8], [-324.2, -426.1], [-312.4, -429.5], [-309.2, -418.8], [-310.5, -417.8]] },
  700826778: { a: [-301, -432.7], b: [-312.4, -429.5], L: 11.8, h: [7.9, 8.3], ring: [[-309.2, -418.8], [-312.4, -429.5], [-301, -432.7], [-297.9, -422.1], [-299, -421.8], [-304.9, -420.1]] },
  700826779: { a: [-289.3, -436.3], b: [-301, -432.7], L: 12.2, h: [8.2, 8.9], ring: [[-297.9, -422.1], [-301, -432.7], [-289.3, -436.3], [-286.2, -425.5], [-287.1, -425.4], [-290.8, -424.2], [-295.7, -422.7]] },
  700826780: { a: [-278, -439.6], b: [-289.3, -436.3], L: 11.8, h: [8.1, 8.9], ring: [[-286.2, -425.5], [-289.3, -436.3], [-278, -439.6], [-274.9, -428.7], [-275.7, -428.5], [-281, -427]] },
  700826781: { a: [-266.1, -442.8], b: [-278, -439.6], L: 12.3, h: [8.2, 8.8], ring: [[-274.9, -428.7], [-278, -439.6], [-266.1, -442.8], [-263.1, -432.2], [-264.8, -431.6], [-270.8, -429.9]] },
  700826782: { a: [-254.5, -446], b: [-266.1, -442.8], L: 12.0, h: [8.2, 8.6], ring: [[-263.1, -432.2], [-266.1, -442.8], [-254.5, -446], [-251.7, -435.4], [-255.2, -434.4], [-260, -433.1]] },
  700826783: { a: [-242.9, -449.2], b: [-254.5, -446], L: 12.0, h: [8.1, 8.7], ring: [[-251.7, -435.4], [-254.5, -446], [-242.9, -449.2], [-240, -438.8]] },
  700826784: { a: [-233.3, -451.9], b: [-242.9, -449.2], L: 10.0, h: [8.3, 8.9], ring: [[-240, -438.8], [-242.9, -449.2], [-233.3, -451.9], [-230.4, -441.6]] },
  700826792: { a: [-139, -478.3], b: [-152.4, -474.4], L: 14.0, h: [8.2, 9.1], ring: [[-152.4, -474.4], [-139, -478.3], [-135.7, -467.3], [-149.5, -463.5]] },
  700152244: { a: [-319, -448.2], b: [-309.9, -451], L: 9.5, h: [7.9, 8.3], ring: [[-318.3, -480.4], [-309.9, -451], [-319, -448.2], [-327.4, -477.6]] },
  700152247: { a: [-309.9, -451], b: [-296.6, -454.8], L: 13.8, h: [7.6, 8.3], ring: [[-304.9, -484.3], [-296.6, -454.8], [-309.9, -451], [-318.3, -480.4]] },
  700152248: { a: [-296.6, -454.8], b: [-283.3, -458.7], L: 13.9, h: [7.6, 8.2], ring: [[-291.6, -488.1], [-283.3, -458.7], [-296.6, -454.8], [-304.9, -484.3]] },
  700152249: { a: [-283.3, -458.7], b: [-275.4, -460.9], L: 8.2, h: [7.7, 8.4], ring: [[-299.3, -516.1], [-291.4, -518.3], [-283.7, -490.7], [-275.4, -460.9], [-283.3, -458.7], [-291.6, -488.1]] },
  700826785: { a: [-221.9, -455.2], b: [-233.3, -451.9], L: 11.9, h: [8.1, 8.5], ring: [[-233.3, -451.9], [-221.9, -455.2], [-215.6, -432.6], [-224.2, -429.8], [-226.2, -436.4], [-227.9, -442.3], [-230.4, -441.6]] },
  700826786: { a: [-210.2, -458.6], b: [-221.9, -455.2], L: 12.2, h: [8, 8.5], ring: [[-221.9, -455.2], [-210.2, -458.6], [-203.9, -435.7], [-215.6, -432.6]] },
  700152238: { a: [-358.3, -436.5], b: [-345.2, -440.6], L: 13.7, h: [8, 8.4], ring: [[-353.5, -470], [-345.2, -440.6], [-358.3, -436.5], [-366.8, -466]] },
  700152243: { a: [-332.4, -444.3], b: [-319, -448.2], L: 14.0, h: [7.8, 8.4], ring: [[-327.4, -477.6], [-319, -448.2], [-332.4, -444.3], [-340.7, -473.7]] },
  700297472: { a: [-239.5, -471.6], b: [-225.4, -475.5], L: 14.6, h: [8, 8.5], ring: [[-225.4, -475.5], [-239.5, -471.6], [-247.6, -500.7], [-233.7, -504.7]] },
  700297473: { a: [-225.4, -475.5], b: [-213.6, -478.8], L: 12.3, h: [8, 8.6], ring: [[-233.7, -504.7], [-221.8, -508.1], [-213.6, -478.8], [-225.4, -475.5]] },
  700297474: { a: [-213.6, -478.8], b: [-202.1, -481.7], L: 11.9, h: [7.9, 8.4], ring: [[-221.8, -508.1], [-210.7, -511.2], [-202.1, -481.7], [-213.6, -478.8]] },
  700297475: { a: [-202.1, -481.7], b: [-189.8, -485.1], L: 12.8, h: [8, 8.4], ring: [[-210.7, -511.2], [-198.7, -514.6], [-189.8, -485.1], [-202.1, -481.7]] },
  700297476: { a: [-189.8, -485.1], b: [-178.6, -488.4], L: 11.7, h: [7.9, 8.3], ring: [[-198.7, -514.6], [-187.2, -517.8], [-178.6, -488.4], [-189.8, -485.1]] },
  700297477: { a: [-178.6, -488.4], b: [-167.2, -491.7], L: 11.9, h: [8, 8.5], ring: [[-187.2, -517.8], [-175.9, -521], [-167.2, -491.7], [-178.6, -488.4]] },
  700297478: { a: [-167.2, -491.7], b: [-156.1, -494.9], L: 11.6, h: [7.9, 8.3], ring: [[-175.9, -521], [-164.4, -524.3], [-156.1, -494.9], [-167.2, -491.7]] },
  700826787: { a: [-198.7, -461.7], b: [-210.2, -458.6], L: 11.9, h: [8.1, 8.5], ring: [[-210.2, -458.6], [-198.7, -461.7], [-192.5, -439.1], [-203.9, -435.7]] },
  700826788: { a: [-187, -464.8], b: [-198.7, -461.7], L: 12.1, h: [8, 8.4], ring: [[-198.7, -461.7], [-187, -464.8], [-180.7, -442.3], [-192.5, -439.1]] },
  700826789: { a: [-175.5, -468], b: [-187, -464.8], L: 11.9, h: [7.9, 8.3], ring: [[-187, -464.8], [-175.5, -468], [-169.2, -445.6], [-180.7, -442.3]] },
  700826790: { a: [-164, -471.1], b: [-175.5, -468], L: 11.9, h: [8, 8.5], ring: [[-175.5, -468], [-164, -471.1], [-157.6, -448.9], [-169.2, -445.6]] },
  700826791: { a: [-152.4, -474.4], b: [-164, -471.1], L: 12.1, h: [8.1, 8.6], ring: [[-164, -471.1], [-152.4, -474.4], [-149.5, -463.5], [-153.7, -462.3], [-150.7, -451], [-157.6, -448.9]] },
};
/** per unit: sectional door colours left to right, the small door's position (0..1) or null, [the big door's centre 0..1] */
const U: Record<number, [string[], number | null, number?]> = {
  700826766: [['#ecebe6'], 0.8], 700826769: [['#ecebe6', '#5a3428'], null], 700826770: [['#ecebe6'], 0.2], 700826772: [['#ecebe6', '#ecebe6'], null],
  700826773: [['#5a3428', '#5a3428'], null], 700826776: [['#5a3428'], 0.85], 700826778: [['#5a3428'], 0.15], 700826779: [['#5a3428', '#5a3428'], null],
  700826780: [['#ecebe6'], 0.15], 700826781: [['#5a3428', '#5a3428'], null], 700826782: [['#5a3428', '#5a3428', '#5a3428'], null], 700826783: [['#2f5a3a'], 0.8],
  700826784: [['#5a3428', '#2f5a3a'], null], 700826792: [['#5a3428'], 0.75],
  // the estate north-east (f-144 .. f-161): third value = the big door's centre, 0..1 from a, matched across frames
  700152244: [['#6f6c5a'], 0.75, 0.30], 700152247: [['#7a5c4a'], 0.30, 0.53], 700152248: [['#6f6c5a'], 0.23, 0.56], 700152249: [['#86684e'], 0.33, 0.72],
  700826785: [['#6e4e3e'], 0.15, 0.77], 700826786: [['#6a4a3a'], 0.20, 0.58], 700152238: [['#6e5444'], null, 0.67], 700152243: [['#2a2a2a'], 0.55, 0.17],
  700297472: [['#56524a'], 0.26, 0.63], 700297473: [['#2a2a2a'], 0.12, 0.80], 700297474: [['#7a5c4a'], 0.36, 0.82], 700297475: [[], 0.40],
  700297476: [['#7a5c4a'], 0.10, 0.38], 700297477: [['#7a5c4a'], 0.15, 0.63], 700297478: [['#7a5c4a'], 0.37, 0.80],
  700826787: [['#5c4232'], 0.84, 0.42], 700826790: [['#5a4234'], 0.85, 0.51], 700826791: [['#4e3a2e'], 0.84, 0.51],
};

function build(cb: CB) {
  const matte = (m: THREE.Material) => { const c = (m as THREE.MeshStandardMaterial).clone(); c.roughness = 0.92; return c; };   // block is not glazed tile
  const block = matte(tilesAt('#e2dccb', 0.4)), blockE = matte(tilesAt('#ece9e1', 0.4)), blockT = matte(tilesAt('#d9ccb0', 0.3)), blue = paintMat('#3f6fc0', 0.5, 0.3), white = paintMat('#f4f3ef', 0.85, 0);
  for (const [k, [doors, small, at]] of Object.entries(U)) {
    const d = D[+k]; if (!d) continue;
    const l = d.L, e = d.h[0], n = doors.length, dw = Math.min(4.0, (l - 1.5) / Math.max(1, n) - 0.6), est = at !== undefined || n === 0;
    const op: Opening[] = doors.map((c, i): Opening => ({ kind: 'door2', s: (at !== undefined ? l * at : l * (small !== null && small < 0.5 ? 0.6 : 0.42)) + (i - (n - 1) / 2) * (dw + 0.8), w: dw, y0: 0.05, h: Math.min(4.3, e - 1.6), col: c, fill: 'louvres', frame: 'none' }));
    if (small !== null) op.push({ kind: 'door', s: l * small, w: 0.9, y0: 0.05, h: 2.2, col: '#d9dbdc', fill: 'glass', cols: 1, rows: 3, frame: 'none' });
    if (est) {   // the estate units: three high windows, barred windows beside the small door
      for (const f of [0.2, 0.5, 0.8]) if (!doors.length || Math.abs(l * f - l * (at ?? -9)) > dw / 2 + 0.7) op.push({ kind: 'win', s: l * f, w: 1.1, y0: e - 2.6, h: 0.9, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: 'none' });
      if (small !== null) for (const ds of [-1.3, 1.3]) { const s = l * small + ds; if (s > 0.8 && s < l - 0.8 && (!doors.length || Math.abs(s - l * (at ?? -9)) > dw / 2 + 0.7)) op.push({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.0, col: '#d9dbdc', fill: 'bars', frame: 'none' }); }
    } else for (let s = 1.2; s < l - 0.8; s += 2.2) op.push({ kind: 'win', s, w: 0.9, y0: e - 1.25, h: 0.6, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: 'none' });
    const h = house(cb, { a: d.a, b: d.b, ring: d.ring, eave: e, parapet: e + 0.4, wall: est ? blockE : block, openings: op });
    for (const s of [0.05, l - 0.3]) cb.box(paintMat('#d4cdba', 0.85, 0), h.F, s, s + 0.25, 0, 0.1, h.g, h.g + e + 0.4);
    // the yard's front: low white wall, blue bars, a sliding gate in front of the first door, white piers with meter boxes
    const o = 4.0, gc = n ? op[0].s : l * (small ?? 0.5), gw = n ? dw : 1.2, g0 = Math.max(0.3, gc - gw / 2 - 0.3), g1 = Math.min(l - 0.3, gc + gw / 2 + 0.3), wy = est ? 1.0 : 0.7, ry = est ? 1.9 : 1.6;
    for (const [a, b] of [[0, g0], [g1, l]]) { if (b - a < 0.3) continue;
      cb.box(white, h.F, a, b, o, o + 0.22, h.g - 0.2, h.g + wy); cb.solid(h.F, a, b, o, o + 0.22, h.g, h.g + ry);
      cb.box(blue, h.F, a, b, o + 0.08, o + 0.12, h.g + ry - 0.05, h.g + ry);
      for (let s = a + 0.06; s < b; s += 0.12) cb.box(blue, h.F, s, s + 0.03, o + 0.09, o + 0.12, h.g + wy, h.g + ry); }
    cb.box(blue, h.F, g0, g1, o + 0.05, o + 0.15, h.g + 0.05, est ? h.g + 0.9 : h.g + 0.15); cb.box(blue, h.F, g0, g1, o + 0.05, o + 0.15, h.g + ry - 0.1, h.g + ry);
    for (let s = g0 + 0.06; s < g1; s += 0.12) cb.box(blue, h.F, s, s + 0.03, o + 0.09, o + 0.12, h.g + 0.15, h.g + ry - 0.1);
    for (const s of [g0 - 0.6, g1]) { cb.box(white, h.F, s, s + 0.6, o - 0.1, o + 0.35, h.g, h.g + (est ? 2.0 : 1.7)); cb.box(paintMat('#d9dbdc', 0.5, 0.2), h.F, s + 0.1, s + 0.5, o + 0.35, o + 0.37, h.g + 0.8, h.g + 1.4); }
    void mats;
  }
  // 700826789 / 700826788 on Rua do Comércio (audit round 37, pano (-189.1, -475.1) looking 165; s from the east, left to
  // right in the photo): the motorbike dealer (a glass showroom across the first floor under its brand banner, a dark
  // shop entrance and a white roller door below) and the "Casa Casarão" snack bar (glazed ground floor, two dark windows
  // above); blue cladding along the top; in front a white wall with grey bar panels and a grey gate.
  { const grey = paintMat('#9a9ea2', 0.5, 0.4), dk = { c: '#5a5e62', w: 0.06 };
    const stripes = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#5a8ac0'; x.fillRect(i * 8, 0, 8, 64); } return c; })());
    stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.colorSpace = THREE.SRGBColorSpace;
    const top = { y0: 7.3, y1: 8.4, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) };
    const m9 = D[700826789], m8 = D[700826788];
    const h9 = house(cb, { a: m9.a, b: m9.b, ring: m9.ring, eave: 8.4, wall: blockT, bands: [top, { y0: 6.2, y1: 6.9, c: '#1f3f8a', s0: 0.6, s1: 7.4, p: 0.06 }],
      openings: [{ kind: 'french', s: 4.0, w: 6.8, y0: 3.4, h: 2.7, col: '#9a9ea2', fill: 'glass', cols: 3, rows: 1, frame: dk },
        { kind: 'door2', s: 2.0, w: 2.0, y0: 0.05, h: 2.7, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: dk },
        { kind: 'door2', s: 5.3, w: 2.8, y0: 0.05, h: 2.6, col: '#ecebe6', fill: 'alu', shutter: 1, frame: { c: '#d9d7d0', w: 0.08 } }] });
    const h8 = house(cb, { a: m8.a, b: m8.b, ring: m8.ring, eave: 8.4, wall: blockT, bands: [top],
      openings: [{ kind: 'win', s: 3.4, w: 2.6, y0: 4.0, h: 1.4, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: dk }, { kind: 'win', s: 9.0, w: 2.6, y0: 4.0, h: 1.4, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: dk },
        { kind: 'french', s: 6.2, w: 9.0, y0: 0.4, h: 2.1, col: '#5a5e62', fill: 'glass', cols: 5, rows: 1, frame: dk }] });
    for (const [h, l] of [[h9, m9.L], [h8, m8.L]] as const) for (const q of [0.1, l - 0.2]) cb.box(paintMat('#5a6e88', 0.6, 0.3), h.F, q, q + 0.1, 0, 0.03, h.g, h.g + 7.3);
    const o = 4.0;
    for (const [h, l, gate] of [[h9, m9.L, [0.8, 4.0]], [h8, m8.L, [-1, -1]]] as const) {
      for (const [a, b] of gate[0] < 0 ? [[0, l]] : [[0, gate[0]], [gate[1], l]]) { cb.box(white, h.F, a, b, o, o + 0.25, h.g - 0.2, h.g + 0.9); cb.solid(h.F, a, b, o, o + 0.25, h.g, h.g + 1.7);
        for (let q = a + 0.1; q < b; q += 0.14) cb.box(grey, h.F, q, q + 0.03, o + 0.1, o + 0.14, h.g + 0.9, h.g + 1.7); }
      if (gate[0] >= 0) { cb.box(grey, h.F, gate[0], gate[1], o + 0.05, o + 0.15, h.g + 0.05, h.g + 0.6); for (let q = gate[0] + 0.05; q < gate[1]; q += 0.12) cb.box(grey, h.F, q, q + 0.03, o + 0.08, o + 0.12, h.g + 0.6, h.g + 1.7);
        cb.solid(h.F, gate[0], gate[1], o, o + 0.2, h.g, h.g + 1.7); }
      for (const q of [l - 0.4]) cb.box(white, h.F, q, q + 0.5, o - 0.1, o + 0.35, h.g, h.g + 1.8);
    } }
  // 700152238's west face on Rua Barão do Rio Zêzere (audit round 28, pano (-376.5, -458.4) looking 75; the shells drew
  // grey walls with arched windows): cream split-face block, blue corrugated cladding along the top, a tall brown roller
  // door between two pilasters with a slot window over it; ~2 m in front, a white wall with blue railings and the blue
  // plinth gate with round emblems between square white pillars
  { const d = { a: [-366.8, -466] as P, b: [-358.3, -436.5] as P, ring: [[-353.5, -470], [-345.2, -440.6], [-358.3, -436.5], [-366.8, -466]] as P[] };
    const stripes = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#5a8ac0'; x.fillRect(i * 8, 0, 8, 64); } return c; })());
    stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.colorSpace = THREE.SRGBColorSpace;
    const hw = house(cb, { a: d.a, b: d.b, ring: d.ring, mass: false, roof: false, eave: 8.0, wall: tilesAt('#e8e0cc', 0.3),
      bands: [{ y0: 6.4, y1: 8.0, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
      openings: [{ kind: 'door2', s: 6.05, w: 3.7, y0: 0.05, h: 4.3, col: '#5a3a2c', fill: 'panels', frame: { c: '#4a3026', w: 0.1 } },
        { kind: 'win', s: 6.05, w: 2.3, y0: 4.7, h: 0.4, col: '#2c3136', fill: 'glass', cols: 3, rows: 1, frame: { c: '#5a5e62', w: 0.05 } }] });
    for (const q of [0.1, 4.1, 7.9]) cb.box(paintMat('#5a6e88', 0.6, 0.3), hw.F, q - 0.07, q + 0.07, 0, 0.03, hw.g, hw.g + 6.4);
    const F = hw.F, g = hw.g, white = mats.plaster('#ecebe6'), blue = paintMat('#3a5aa8', 0.5, 0.3), O = 2.0;
    for (const [s0, s1, gate] of [[-6, 3.3, false], [3.6, 12.3, true], [12.6, 16, false]] as [number, number, boolean][]) {
      cb.box(gate ? blue : white, F, s0, s1, O - 0.12, O + 0.12, g, g + (gate ? 0.55 : 1.2)); cb.solid(F, s0, s1, O - 0.15, O + 0.15, g, g + 2.0);
      for (let q = s0 + 0.1; q < s1; q += 0.14) cb.box(blue, F, q, q + 0.025, O - 0.02, O + 0.02, g + (gate ? 0.55 : 1.2), g + 2.0);
      for (const y of [gate ? 0.6 : 1.25, 1.95]) cb.box(blue, F, s0, s1, O - 0.03, O + 0.03, g + y, g + y + 0.05);
      if (gate) for (const q of [5.8, 9.9]) cb.box(paintMat('#f2f2ee', 0.6, 0), F, q - 0.22, q + 0.22, O + 0.12, O + 0.14, g + 0.06, g + 0.5);
    }
    for (const q of [3.45, 12.45]) { cb.box(white, F, q - 0.25, q + 0.25, O - 0.25, O + 0.25, g, g + 2.2); cb.solid(F, q - 0.25, q + 0.25, O - 0.25, O + 0.25, g, g + 2.2); } }
}

const mod: RefModule = { name: 'comercio-warehouses', ids: Object.keys(U).map(Number), build };   // every unit drawn here (was 4: the rest were drawn twice)
export default mod;

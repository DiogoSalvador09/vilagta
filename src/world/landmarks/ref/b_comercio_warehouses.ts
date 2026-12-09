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
  // the estate north-east (f-144 .. f-161; the row 700297472-478 opposite is left generic for now): third value = the big door's centre, 0..1 from a, matched across frames
  700152244: [['#6f6c5a'], 0.75, 0.30], 700152247: [['#7a5c4a'], 0.30, 0.53], 700152248: [['#6f6c5a'], 0.23, 0.56], 700152249: [['#86684e'], 0.33, 0.72],
  700826785: [['#6e4e3e'], 0.15, 0.77], 700826786: [['#6a4a3a'], 0.20, 0.58], 700152238: [['#6e5444'], null, 0.67], 700152243: [['#2a2a2a'], 0.55, 0.17],
  700826787: [['#5c4232'], 0.84, 0.42], 700826788: [[], 0.5], 700826789: [['#e4dcc4'], 0.5, 0.82], 700826790: [['#5a4234'], 0.85, 0.51], 700826791: [['#4e3a2e'], 0.84, 0.51],
};

function build(cb: CB) {
  const matte = (m: THREE.Material) => { const c = (m as THREE.MeshStandardMaterial).clone(); c.roughness = 0.92; return c; };   // block is not glazed tile
  const block = matte(tilesAt('#e2dccb', 0.4)), blockE = matte(tilesAt('#ece9e1', 0.4)), blue = paintMat('#3f6fc0', 0.5, 0.3), white = paintMat('#f4f3ef', 0.85, 0);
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
}

const mod: RefModule = { name: 'comercio-warehouses', ids: [700826766, 700826773, 700826780, 700826784], build };
export default mod;

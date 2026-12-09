// Rua do Exército (x -400 .. -455, z -140 .. -207), from Diogo's Street View shots (data/refs/sv, 2026-05; reference
// only).
//  - The arcaded block on the south side (OSM splits its front into 3-10 m pieces: 376049136 .. 157, 376049138 on the
//    corner): an arcade of round arches on square stone piers along the pavement, shops and entrances behind grilles
//    under it; white above with pale pink pilasters, loggias of round arches and balconies with white rails.
//  - 376064953 / 376064954: grey granite ground floor (glazed shopfronts, a white door, a grilled door, a white roller
//    door), white upstairs behind a long white balustrade balcony.
//  - 376064955 / 376064956: an old ochre wall, flaking, a pierced breeze-block parapet, a small green door.
//  - 376064934: Toledo: a white café front under a striped awning lettered TOLEDO, a white glazed door.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { sign, panel , tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  376049138: { a: [-401.1, -189.4], b: [-405.8, -207], L: 18.2, h: [15.3, 18], ring: [[-418.2, -203.7], [-405.8, -207], [-401.1, -189.4], [-402, -189.1], [-403, -192.3], [-405.9, -191.6], [-405, -188.3], [-413, -186.2], [-413.8, -189.4], [-416.9, -188.6], [-416, -185.4], [-417.4, -185.1], [-420.3, -195.7], [-416.4, -196.7]] },
  376049140: { a: [-426.8, -182.6], b: [-417.4, -185.1], L: 9.7, h: [15.2, 16.2], ring: [[-434.9, -191.9], [-420.3, -195.7], [-417.4, -185.1], [-426.8, -182.6], [-427.6, -185.6], [-431.1, -184.7], [-430.2, -181.7], [-432, -181.2]] },
  376049149: { a: [-446.5, -177.4], b: [-443.2, -178.3], L: 3.4, h: [16.3, 18.4], ring: [[-447.4, -180.9], [-444.1, -181.8], [-443.2, -178.3], [-446.5, -177.4]] },
  376049151: { a: [-442.2, -178.6], b: [-438.5, -179.6], L: 3.8, h: [16.5, 17.2], ring: [[-443, -182.1], [-439.4, -183.1], [-438.5, -179.6], [-442.2, -178.6]] },
  376049152: { a: [-437.2, -179.9], b: [-433.1, -180.9], L: 4.2, h: [16.3, 17.2], ring: [[-438.1, -183.4], [-434, -184.5], [-433.1, -180.9], [-437.2, -179.9]] },
  376049154: { a: [-430.2, -181.7], b: [-426.8, -182.6], L: 3.5, h: [15.2, 17.4], ring: [[-431.1, -184.7], [-427.6, -185.6], [-426.8, -182.6], [-430.2, -181.7]] },
  376049155: { a: [-416, -185.4], b: [-413, -186.2], L: 3.1, h: [15.3, 15.3], ring: [[-416.9, -188.6], [-413.8, -189.4], [-413, -186.2], [-416, -185.4]] },
  376049157: { a: [-405, -188.3], b: [-402, -189.1], L: 3.1, h: [13.9, 16.3], ring: [[-405.9, -191.6], [-403, -192.3], [-402, -189.1], [-405, -188.3]] },
  376064934: { a: [-452.4, -159.7], b: [-447.3, -140], L: 20.3, h: [10.1, 13], ring: [[-437, -155.4], [-440.6, -154.5], [-437.6, -142.6], [-446, -140.4], [-447.3, -140], [-452.4, -159.7], [-439.2, -163.2]] },
  376064953: { a: [-425, -167], b: [-434.7, -164.4], L: 10.0, h: [11.8, 14.8], ring: [[-416, -157.6], [-418.6, -156.9], [-417.9, -154.3], [-415.4, -154.9], [-415.3, -154.4], [-419.9, -153.2], [-435.3, -149.2], [-437, -155.4], [-439.2, -163.2], [-437.6, -163.7], [-436.9, -161.1], [-434, -161.8], [-434.7, -164.4], [-425, -167], [-424.5, -164.8], [-422.7, -165.3], [-423.3, -167.4], [-422, -167.7], [-421.4, -165.6], [-419.2, -166.1], [-419.8, -168.3], [-419, -168.6]] },
  376064954: { a: [-434.7, -164.4], b: [-437.6, -163.7], L: 3.0, h: [11.7, 12.5], ring: [[-437.6, -163.7], [-434.7, -164.4], [-434, -161.8], [-436.9, -161.1]] },
  376064955: { a: [-419.8, -168.3], b: [-422, -167.7], L: 2.3, h: [3.6, 4.2], ring: [[-419.2, -166.1], [-421.4, -165.6], [-422, -167.7], [-419.8, -168.3]] },
  376064956: { a: [-423.3, -167.4], b: [-425, -167], L: 1.7, h: [3.6, 4.2], ring: [[-422.7, -165.3], [-424.5, -164.8], [-425, -167], [-423.3, -167.4]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.75 });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const pink = paintMat('#efc3b4', 0.8, 0);
  // the arcaded block
  for (const id of [376049138, 376049140, 376049149, 376049151, 376049152, 376049154, 376049155, 376049157]) {
    const d = D[id], l = d.L, n = Math.max(1, Math.round(l / 4.2)), w = l / n;
    const op: Opening[] = [];
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * w;
      op.push({ kind: 'door2', s, w: w - 0.7, y0: 0.0, h: 3.0, col: '#f2f2ee', fill: id === 376049152 ? 'plain' : 'glass', cols: 2, rows: 2, frame: { c: '#e6dccb', w: 0.12, p: 0.02 }, arch: Math.min(1.0, (w - 0.7) / 2), depth: 2.6 });
      for (let y = 3.9; y < d.h[0] - 1.5; y += 2.9) op.push(k % 2 || id === 376049138 || id === 376049140 ? rw(s, y, Math.min(1.3, w - 1.2)) : { kind: 'french', s, w: Math.min(1.6, w - 1.0), y0: y - 0.6, h: 2.3, col: '#efefeb', fill: 'plain', frame: 'none', arch: 0.6, depth: 1.0 });
    }
    const h = H(id, { openings: op, balconies: Array.from({ length: Math.max(0, Math.floor((d.h[0] - 4.5) / 2.9)) }, (_, j) => ({ s0: 0.2, s1: l - 0.2, y: 3.3 + j * 2.9, d: 0.9, rail: id === 376049155 || id === 376049157 ? '#c98a4a' : '#f2f2ee', edge: '#f2f2ee', solid: 1.0, front: '#f4f4f1' })) });
    // white arcade piers, a pink pilaster strip over every pier (Street View pano r7_7 at (-430, -173), 9 Dec 2026)
    for (let k = 0; k <= n; k++) cb.box(paintMat('#f2f0ea', 0.85, 0), h.F, k * w - 0.35, k * w + 0.35, 0, 0.12, h.g, h.g + 3.0);
    for (let k = 0; k <= n; k++) cb.box(pink, h.F, Math.max(0, k * w - 0.3), Math.min(l, k * w + 0.3), 0, 0.04, h.g + 3.3, h.g + d.h[0]);
    // the shop grilles behind the arches
    for (let k = 0; k < n; k++) { const s = (k + 0.5) * w; for (let q = s - w / 2 + 0.6; q < s + w / 2 - 0.6; q += 0.18) cb.box(paintMat('#c9ccce', 0.5, 0.4), h.F, q, q + 0.03, -2.5, -2.47, h.g, h.g + 2.3); }
  }
  // granite ground floor, white balustrade above
  const gran = tilesAt('#aaa6a0', 0.5);
  for (const id of [376064953, 376064954]) {
    const d = D[id], l = d.L;
    const op: Opening[] = id === 376064953
      ? [{ kind: 'french', s: l * 0.2, w: 2.4, y0: 0.1, h: 2.4, col: '#efefeb', fill: 'glass', cols: 2, rows: 2, frame: wf }, { kind: 'door', s: l * 0.55, w: 0.9, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'panels', frame: wf }, { kind: 'door', s: l * 0.85, w: 1.0, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'bars', frame: wf }]
      : [{ kind: 'door2', s: l * 0.5, w: 2.2, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'panels', frame: wf }];
    for (let y = 3.9; y < d.h[0] - 1.2; y += 2.9) op.push(rw(l * 0.3, y), rw(l * 0.75, y));
    const h = H(id, { base: { y: 3.0, m: gran }, openings: op });
    cb.box(paintMat('#f6f5f0', 0.7, 0), h.F, 0, l, 0, 1.0, h.g + 3.0, h.g + 3.18); cb.solid(h.F, 0, l, 0, 1.0, h.g + 3.0, h.g + 4.0);
    cb.box(paintMat('#f6f5f0', 0.7, 0), h.F, 0, l, 0.86, 1.0, h.g + 3.9, h.g + 4.02);
    for (let s = 0.1; s < l - 0.05; s += 0.2) cb.cyl(paintMat('#f6f5f0', 0.7, 0), h.F, s, 0.93, 0.05, 0.05, h.g + 3.18, h.g + 3.9, 6);
  }
  // the old ochre wall
  for (const id of [376064955, 376064956]) { const l = D[id].L, h = H(id, { wall: mats.weathered('#d8b77e'), openings: id === 376064956 ? [{ kind: 'door', s: l * 0.5, w: 0.8, y0: 0.05, h: 2.0, col: '#2f6a46', fill: 'panels', frame: wf }] : [] });
    cb.box(tilesAt('#cfd4cc', 0.2), h.F, 0, l, -0.2, -0.05, h.g + D[id].h[0], h.g + D[id].h[0] + 0.6); }
  // Toledo
  { const d = D[376064934], l = d.L, h = H(376064934, { openings: [{ kind: 'french', s: l * 0.3, w: 4.0, y0: 0.1, h: 2.5, col: '#3a3d40', fill: 'glass', cols: 3, rows: 1, frame: wf }, { kind: 'door', s: l * 0.62, w: 1.0, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'glass', cols: 2, rows: 4, frame: wf },
      { kind: 'french', s: l * 0.85, w: 2.0, y0: 0.1, h: 2.5, col: '#8a5a3a', fill: 'panels', frame: wf }, ...[3.9, 6.8].filter((y) => y < d.h[0] - 1).flatMap((y) => [rw(l * 0.3, y), rw(l * 0.75, y)])] });
    for (let k = 0; k < 10; k++) cb.box(paintMat(k % 2 ? '#c8302a' : '#f4f1ea', 0.8, 0), h.F, 0.2 + k * (l * 0.5 - 0.2) / 10, 0.2 + (k + 1) * (l * 0.5 - 0.2) / 10, 0, 2.2, h.g + 2.75, h.g + 2.85);
    sign(cb, h.F, h.g, l * 0.27, 2.25, l * 0.45, 0.45, panel('#f4f1ea', [{ t: 'TOLEDO', c: '#c8302a', s: 0.7 }], 1024, 112), 2.2); }
}

const mod: RefModule = {
  name: 'exercito-ex1',
  ids: [376049138, 376049140, 376049149, 376049151, 376049152, 376049154, 376049155, 376049157, 376064934, 376064953, 376064954, 376064955, 376064956],
  build,
};
export default mod;

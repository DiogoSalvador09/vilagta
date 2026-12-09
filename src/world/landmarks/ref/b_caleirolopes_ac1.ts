// Rua Armando Luís Caleiro Lopes (x -633 .. -672, z -198 .. -291): nine 1980s housing blocks (ground + 3) of the same
// type as Egas Moniz's, from Diogo's Street View shots (data/refs/sv, 2026-05; reference only). In May 2026 they were
// being renovated under scaffolding and sheeting; drawn as the photos show them where the render shows: white, a
// vertical yellow stair band with the round-headed entrance at its foot, roller windows in a plain rhythm, a white
// picket screen at the recessed end bays. 376049081: a beige stone-faced block with a grey upper band and a glass
// balcony.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  376049072: { a: [-668, -276.8], b: [-671.6, -291.1], L: 14.7, h: [11.4, 11.8], ring: [[-671.6, -291.1], [-668, -276.8], [-681.9, -273.4], [-685.4, -287.8]] },
  376049073: { a: [-664.3, -261.8], b: [-668, -276.8], L: 15.4, h: [11.5, 11.9], ring: [[-668, -276.8], [-664.3, -261.8], [-678.2, -258.6], [-681.9, -273.4]] },
  376049074: { a: [-654.8, -226.5], b: [-658.7, -241.3], L: 15.3, h: [11.4, 11.7], ring: [[-658.7, -241.3], [-654.8, -226.5], [-668.3, -223.2], [-672, -238.1]] },
  376049075: { a: [-651.1, -212.3], b: [-654.8, -226.5], L: 14.7, h: [11.5, 11.8], ring: [[-654.8, -226.5], [-651.1, -212.3], [-664.3, -209.2], [-667.8, -223.4]] },
  376049076: { a: [-647.3, -197.8], b: [-651.1, -212.3], L: 15.0, h: [11.4, 11.7], ring: [[-651.1, -212.3], [-647.3, -197.8], [-660.6, -194.7], [-664.3, -209.2]] },
  376049077: { a: [-633, -248.9], b: [-636.4, -262.2], L: 13.7, h: [11.5, 11.8], ring: [[-636.4, -262.2], [-633, -248.9], [-646.4, -245.7], [-649.9, -259]] },
  376049078: { a: [-646.4, -245.7], b: [-642.2, -230.5], L: 15.8, h: [11.5, 11.8], ring: [[-633, -248.9], [-629.3, -233.8], [-642.2, -230.5], [-646.4, -245.7]] },
  376049079: { a: [-642.2, -230.5], b: [-638.5, -215.9], L: 15.1, h: [11.4, 11.7], ring: [[-629.3, -233.8], [-625.3, -219.1], [-638.5, -215.9], [-642.2, -230.5]] },
  376049080: { a: [-638.5, -215.9], b: [-634.7, -201.8], L: 14.6, h: [11.4, 11.7], ring: [[-625.3, -219.1], [-621.6, -204.9], [-634.7, -201.8], [-638.5, -215.9]] },
  376049081: { a: [-656.2, -281], b: [-642.4, -284.6], L: 14.3, h: [12, 14.3], ring: [[-645.6, -297.7], [-642.4, -284.6], [-656.2, -281], [-659.5, -294.2]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s: number, y0: number, w = 1.1): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.75 });
  for (const id of [376049072, 376049073, 376049074, 376049075, 376049076, 376049077, 376049078, 376049079, 376049080]) {
    const d = D[id], l = d.L, y0 = l * 0.44, y1 = l * 0.6, m = (y0 + y1) / 2;
    const op: Opening[] = [{ kind: 'door', s: m, w: 1.6, y0: 0.05, h: 2.4, col: '#3a3d40', fill: 'glass', cols: 2, rows: 3, frame: { c: '#4a3326', w: 0.08 } }];
    for (const y of [1.0, 3.9, 6.8, 9.7]) for (let f = 0.08; f < 0.96; f += 2.7 / l) { if (f * l > y0 - 0.6 && f * l < y1 + 0.6) continue; op.push(rw(f * l, y)); }
    for (const y of [4.1, 7.0, 9.9]) op.push({ kind: 'win', s: m, w: 1.2, y0: y, h: 0.8, col: '#efefeb', fill: 'glass', frame: wf });
    const h = house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#d9d7d0' }, cornice: '#efeeea', bands: [{ y0: 2.9, y1: d.h[0], c: '#e8b84a', s0: y0, s1: y1, p: 0.02 }], openings: op });
    for (let s = 0.3; s < 2.6; s += 0.14) cb.box(paintMat('#f4f3ef', 0.8, 0), h.F, s, s + 0.08, 0, 0.03, h.g, h.g + 1.4);
  }
  // 376049080's north gable on Rua da Angola (Street View pano r4_6 at (-628.9, -194.7) looking 343, 9 Dec 2026): blank
  // white, a grey render panel, no openings (the shells had drawn windows and a door there); no extra volume or roof
  { const d = D[376049080], hn = house(cb, { a: [-634.7, -201.8], b: [-621.6, -204.9], ring: d.ring, eave: d.h[0], mass: false, roof: false,
      wall: mats.plaster('#f4f3ef'), plinth: { y: 0.4, c: '#d9d7d0' }, openings: [] });
    cb.box(mats.plaster('#a9adb0'), hn.F, hn.L * 0.3, hn.L * 0.7, 0, 0.03, hn.g + 0.4, hn.g + d.h[0] - 1.0); }
  { const d = D[376049081], l = d.L; house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: tilesAt('#d8cbb0', 0.5), plinth: { y: 0.4, c: '#bdb09a' },
    bands: [{ y0: 6.0, y1: d.h[0], c: '#8f9398', s0: l * 0.15, s1: l * 0.55, p: 0.05 }],
    openings: [3.3, 6.2, 9.1].filter((y) => y < d.h[0] - 1).flatMap((y): Opening[] => [l * 0.25, l * 0.5, l * 0.75].map((s) => rw(s, y - 2.3, 1.4))),
    balconies: [{ s0: l * 0.15, s1: l * 0.55, y: 3.1, d: 1.0, glass: true }] }); }
}

const mod: RefModule = {
  name: 'caleirolopes-ac1',
  ids: [376049072, 376049073, 376049074, 376049075, 376049076, 376049077, 376049078, 376049079, 376049080, 376049081],
  build,
};
export default mod;

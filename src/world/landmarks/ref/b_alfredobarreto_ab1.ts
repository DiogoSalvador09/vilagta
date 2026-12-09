// Rua Alfredo Barreto (Alfredo Faxina) (x -446 .. -574, z -386 .. -466), from Diogo's Street View shots (data/refs/sv,
// 2026-05; reference only). The street is a row of modern white townhouses, each the same plan, mirrored in pairs: a big
// grey roller garage door on one side; on the other a porch recessed under a beige stone soffit, steps up with a grey
// rail to a dark-framed door, a low white front wall with the letterboxes and a small grey bar gate; upstairs a beige
// stone-faced box and a balcony with grey bar rails. The ends of the rows are blank white walls over a dado of crazy-
// paved stone (701350496, 701529612, 701529613). 701333731: a block faced in beige stone with a glass balcony.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  701333731: { a: [-453.8, -451.9], b: [-463.5, -465.5], L: 16.7, h: [12.3, 15.1], ring: [[-465.2, -444], [-474.8, -457.7], [-463.5, -465.5], [-453.8, -451.9]] },
  701350493: { a: [-518.8, -421.3], b: [-511.4, -424.8], L: 8.2, h: [6.4, 7.7], ring: [[-517.7, -438.8], [-511.4, -424.8], [-518.8, -421.3], [-525.4, -435.4]] },
  701350494: { a: [-525.9, -418.1], b: [-518.9, -421.5], L: 7.8, h: [6.3, 7.8], ring: [[-525.4, -435.5], [-518.9, -421.5], [-525.9, -418.1], [-532.2, -432.2]] },
  701350495: { a: [-533.3, -414.8], b: [-525.9, -418.2], L: 8.1, h: [6.8, 7.6], ring: [[-532.2, -432.2], [-525.9, -418.2], [-533.3, -414.8], [-539.6, -428.9]] },
  701350496: { a: [-547.4, -425.4], b: [-540.9, -411.1], L: 15.7, h: [7.2, 8.4], ring: [[-539.6, -428.9], [-533.3, -414.8], [-540.9, -411.1], [-547.4, -425.4]] },
  701350497: { a: [-511.4, -424.8], b: [-507.7, -426.6], L: 4.1, h: [6.3, 7.2], ring: [[-517.7, -438.8], [-514, -440.5], [-507.7, -426.6], [-511.4, -424.8]] },
  701350498: { a: [-507.6, -426.3], b: [-499.9, -429.8], L: 8.5, h: [6.6, 7.9], ring: [[-506.2, -444], [-499.9, -429.8], [-507.6, -426.3], [-514, -440.5]] },
  701350499: { a: [-500, -430], b: [-492.6, -433.3], L: 8.1, h: [6, 7.3], ring: [[-498.9, -447.3], [-492.6, -433.3], [-500, -430], [-506.2, -444]] },
  701350500: { a: [-492.6, -433.3], b: [-485.5, -436.5], L: 7.8, h: [6.7, 7.6], ring: [[-492, -450.6], [-485.5, -436.5], [-492.6, -433.3], [-498.9, -447.4]] },
  701529612: { a: [-536.5, -402.8], b: [-529, -386.3], L: 18.1, h: [7, 8.3], ring: [[-530.6, -405.5], [-523, -389], [-529, -386.3], [-536.5, -402.8]] },
  701529614: { a: [-517.1, -411.6], b: [-524, -408.5], L: 7.6, h: [6.7, 8], ring: [[-517.1, -411.6], [-509.5, -395.2], [-516.4, -392], [-524, -408.5]] },
  701529615: { a: [-510.5, -414.7], b: [-517.1, -411.6], L: 7.3, h: [6.3, 7.8], ring: [[-510.5, -414.7], [-502.9, -398.2], [-509.5, -395.2], [-517.1, -411.6]] },
  701529616: { a: [-503.4, -418], b: [-510.5, -414.7], L: 7.8, h: [6.5, 7.4], ring: [[-503.4, -418], [-495.7, -401.5], [-502.9, -398.2], [-510.5, -414.7]] },
  701541702: { a: [-559.6, -402.4], b: [-553.2, -405.3], L: 7.0, h: [6.7, 7.6], ring: [[-553.2, -405.3], [-559.6, -402.4], [-566.4, -416.9], [-560, -419.8]] },
  701541703: { a: [-567.5, -399.7], b: [-560, -403.2], L: 8.3, h: [6, 7.1], ring: [[-560, -403.2], [-567.5, -399.7], [-574.2, -413.9], [-566.7, -417.5]] },
  701541704: { a: [-573.7, -395.8], b: [-567.1, -398.9], L: 7.3, h: [6.2, 7.2], ring: [[-567.1, -398.9], [-573.7, -395.8], [-580.5, -410.5], [-574, -413.5]] },
};

function build(cb: CB) {
  const dk = { c: '#3a3d40', w: 0.06 };
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f8f8f6'), ...o }); };
  const beige = paintMat('#d8c9ad', 0.8, 0), grey = paintMat('#6f7377', 0.5, 0.4), white = paintMat('#f8f8f6', 0.85, 0);
  const stone = tilesAt('#c9ab7e', 0.35);
  // townhouses: garage left or right as the photos show (mirrored in pairs)
  const town: [number, boolean][] = [[701350493, false], [701350494, false], [701350495, false], [701350497, true], [701350498, true], [701350499, false], [701350500, true],
    [701529614, true], [701529615, false], [701529616, true], [701541702, false], [701541703, true], [701541704, false]];
  for (const [id, garLeft] of town) {
    const d = D[id], l = d.L, gw = Math.min(3.0, l * 0.42), gs = garLeft ? gw / 2 + 0.2 : l - gw / 2 - 0.2, ps0 = garLeft ? gw + 0.5 : 0.3, ps1 = garLeft ? l - 0.3 : l - gw - 0.5, pm = (ps0 + ps1) / 2;
    const h = H(id, { openings: [
      { kind: 'door2', s: gs, w: gw, y0: 0.05, h: 2.6, col: '#9a9ea2', fill: 'alu', shutter: 1, frame: { c: '#5f6366', w: 0.08 } },
      { kind: 'door2', s: pm, w: ps1 - ps0, y0: 0.05, h: 2.7, col: '#f2f1ec', fill: 'plain', frame: 'none', depth: 1.6 },
      { kind: 'french', s: gs, w: Math.min(2.4, gw - 0.4), y0: 3.3, h: 2.1, col: '#efefeb', frame: dk, shutter: 0.5 },
    ] });
    // the porch: soffit, low front wall, gate, the beige box over it
    cb.box(beige, h.F, ps0, ps1, -1.6, 0.0, h.g + 2.7, h.g + 3.0);
    cb.box(white, h.F, ps0, ps1 - 0.9, 0, 0.2, h.g, h.g + 1.0); cb.solid(h.F, ps0, ps1 - 0.9, 0, 0.2, h.g, h.g + 1.0);
    for (let s = ps1 - 0.85; s < ps1 - 0.05; s += 0.12) cb.box(grey, h.F, s, s + 0.03, 0.08, 0.11, h.g + 0.05, h.g + 1.0);
    for (let k = 0; k < 4; k++) cb.box(white, h.F, ps0 + 0.3, ps1 - 0.3, -1.6 + k * 0.3 - 1.0, -1.6 + k * 0.3 - 0.7, h.g, h.g + 0.17 * (4 - k));
    cb.box(beige, h.F, ps0, ps1, 0, 0.3, h.g + 3.0, h.g + d.h[0]); cb.box(paintMat('#3a3d40', 0.6, 0), h.F, pm - 0.5, pm + 0.5, 0.29, 0.31, h.g + 3.9, h.g + 5.0);
    cb.box(white, h.F, garLeft ? 0 : l - gw - 0.4, garLeft ? gw + 0.4 : l, 0, 0.9, h.g + 3.0, h.g + 3.15);
    for (let s = (garLeft ? 0 : l - gw - 0.4) + 0.05; s < (garLeft ? gw + 0.4 : l) - 0.05; s += 99) cb.box(grey, h.F, s, s + 0.03, 0.85, 0.88, h.g + 3.15, h.g + 4.1);
    for (const y of [3.35, 3.6, 3.85, 4.1]) cb.box(grey, h.F, garLeft ? 0 : l - gw - 0.4, garLeft ? gw + 0.4 : l, 0.85, 0.89, h.g + y, h.g + y + 0.04);
  }
  for (const id of [701350496, 701529612]) H(id, { base: { y: 1.2, m: stone }, openings: [] });
  { const d = D[701333731], l = d.L; H(701333731, { wall: tilesAt('#d8cbb0', 0.5), plinth: { y: 0.4, c: '#bdb09a' },
    openings: [3.3, 6.2, 9.1].filter((y) => y < d.h[0] - 1).flatMap((y): Opening[] => [l * 0.25, l * 0.5, l * 0.75].map((s) => ({ kind: 'win', s, w: 1.4, y0: y - 2.3, h: 1.2, col: '#efefeb', frame: dk, shutter: 0.7 }))),
    balconies: [{ s0: l * 0.15, s1: l * 0.45, y: 3.1, d: 1.0, glass: true }] }); }
}

const mod: RefModule = {
  name: 'alfredobarreto-ab1',
  ids: [701333731, 701350493, 701350494, 701350495, 701350496, 701350497, 701350498, 701350499, 701350500, 701529612, 701529614, 701529615, 701529616, 701541702, 701541703, 701541704],
  build,
};
export default mod;

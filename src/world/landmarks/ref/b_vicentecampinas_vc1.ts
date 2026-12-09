// Rua António Vicente Campinas (x -580 .. -810, z -19 .. 77): the apartment blocks, from Diogo's Street View shots
// (data/refs/sv, 2026-05; reference only).
//  - 374323358 / 1030997376: cream gable ends, one tall round-headed slot window, a green door at the foot.
//  - 374323369: a peach block, shops below (Picanço & Filhos) with signs in the windows, green iron balconies.
//  - 374406846 / 847 / 851 / 852: three-storey cream blocks with vertical bays of ochre (orange on 851/852) round the
//    stair windows, small windows with sills, wide windows.
//  - 375948995: white, red cornice line, Fidelidade's red fascia along the ground floor, black-railed balconies.
//  - 375948998: white, maroon-railed balconies, curved at the corner, shops below.
//  - 375948999: white with maroon window surrounds (pointed heads), maroon cross-braced balconies, three wide arched
//    glazed doors in maroon frames on the ground floor.
//  - 375949001: white over a ground floor of shops, balconies.     - 375949002: white with curved balconies, Zeca's
//    shop under its striped awning.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';
import { paintMat } from './kit';
import { sign, panel } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374323358: { a: [-768.6, 47.7], b: [-753, 43.2], L: 16.2, h: [6.4, 8.6], ring: [[-770.2, 42], [-754.6, 37.6], [-753, 43.2], [-768.6, 47.7]] },
  374323369: { a: [-733.9, 39.3], b: [-711, 33.2], L: 23.7, h: [13.4, 16.6], ring: [[-739, 21.6], [-724.3, 17.5], [-723.1, 21.4], [-714.9, 19.2], [-711, 33.2], [-733.9, 39.3], [-734.3, 37.9], [-730, 36.7], [-731, 33.3], [-735.3, 34.5], [-737.6, 26.6], [-733.2, 25.3], [-734.2, 21.7], [-738.6, 22.9]] },
  374406846: { a: [-773.5, 66.4], b: [-792, 71.5], L: 19.2, h: [8.9, 11], ring: [[-771, 75], [-789.6, 80], [-792, 71.5], [-773.5, 66.4]] },
  374406847: { a: [-792, 71.5], b: [-810.4, 76.5], L: 19.1, h: [8.9, 11.4], ring: [[-789.6, 80], [-808.1, 85], [-810.4, 76.5], [-792, 71.5]] },
  374406851: { a: [-740, 57.2], b: [-758.9, 62.3], L: 19.6, h: [8.9, 11.3], ring: [[-740, 57.2], [-737.7, 65.6], [-756.7, 70.7], [-758.9, 62.3]] },
  374406852: { a: [-722.4, 52.5], b: [-740, 57.2], L: 18.2, h: [8.9, 11.3], ring: [[-740, 57.2], [-722.4, 52.5], [-720.1, 61], [-737.7, 65.6]] },
  375948995: { a: [-581.7, -19.3], b: [-578.6, -8.1], L: 11.6, h: [13.4, 15.6], ring: [[-577.6, -4.3], [-577.8, -5.1], [-574.8, -5.9], [-575.5, -8.9], [-578.6, -8.1], [-581.7, -19.3], [-567.8, -22.9], [-566.7, -18.4], [-564.8, -18.8], [-562, -8.4]] },
  375948998: { a: [-610.5, 5.8], b: [-596.9, 2.2], L: 14.1, h: [12.5, 15.9], ring: [[-614.2, -7.6], [-607.6, -9.3], [-608.6, -13.4], [-594.7, -17.1], [-594.2, -14.9], [-597.5, -14], [-596.8, -11.1], [-595.3, -11.5], [-594, -6.1], [-595.5, -5.7], [-594.8, -3.1], [-591.4, -4], [-591.2, -3.2], [-591, -1.9], [-591.1, -1.1], [-591.3, -0.2], [-591.9, 0.6], [-592.7, 1], [-593.8, 1.3], [-596.9, 2.2], [-610.5, 5.8]] },
  375948999: { a: [-585.5, 28.7], b: [-587.7, 20.5], L: 8.5, h: [14, 15.5], ring: [[-589.1, 15], [-588.8, 16.1], [-590.8, 16.7], [-590.2, 18.8], [-588.3, 18.3], [-588, 19.1], [-590, 19.6], [-589.7, 21], [-587.7, 20.5], [-585.5, 28.7], [-588.3, 29.4], [-589, 27], [-591.6, 27.6], [-590.9, 30.1], [-596, 31.4], [-599.7, 17.8]] },
  375949001: { a: [-610.9, 35.4], b: [-596, 31.4], L: 15.4, h: [11.9, 15.2], ring: [[-599.7, 17.8], [-596, 31.4], [-610.9, 35.4], [-614.6, 21.8]] },
  375949002: { a: [-614.6, 21.8], b: [-627.4, 25.3], L: 13.3, h: [12.8, 15.5], ring: [[-614.6, 21.8], [-610.9, 35.4], [-614.5, 36.3], [-614.4, 36.8], [-618.1, 37.8], [-617.5, 40.3], [-613.7, 39.3], [-613.6, 39.7], [-626.2, 43.1], [-629.6, 30], [-629.8, 28.8], [-629.4, 27.8], [-629, 26.9], [-628.3, 26], [-627.4, 25.3]] },
  1030997376: { a: [-784.6, 52], b: [-769, 47.6], L: 16.2, h: [6.5, 8.9], ring: [[-786.2, 46.4], [-770.6, 41.9], [-769, 47.6], [-784.6, 52]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.75 });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const fl = (id: number, from = 3.9) => { const out: number[] = []; for (let y = from; y < D[id].h[0] - 1.2; y += 2.9) out.push(y); return out; };
  const xs = (l: number, step: number) => { const n = Math.max(1, Math.round(l / step)); return Array.from({ length: n }, (_, k) => (k + 0.5) / n * l); };
  const shops = (l: number, col = '#3a3d40') => xs(l, 4.0).map((s): Opening => ({ kind: 'french', s, w: 3.0, y0: 0.1, h: 2.6, col, fill: 'glass', cols: 2, rows: 1, frame: { c: col, w: 0.06 } }));
  // gable ends with the slot window
  for (const id of [374323358, 1030997376]) { const l = D[id].L; H(id, { wall: mats.plaster('#f1e2b8'), plinth: { y: 0.5, c: '#c9b48a', stone: true },
    openings: [{ kind: 'win', s: l * 0.75, w: 0.5, y0: 2.4, h: 2.8, col: '#d9d9d5', fill: 'glass', cols: 1, rows: 4, frame: { c: '#f6f1e2', w: 0.14 }, arch: 0.25 }, { kind: 'door', s: l * 0.15, w: 0.7, y0: 0.05, h: 1.2, col: '#2f6a46', fill: 'louvres', frame: 'none' }] }); }
  { const id = 374323369, l = D[id].L, h = H(id, { wall: mats.plaster('#efc8a8'), base: { y: 3.0, m: mats.plaster('#f2ece0') }, openings: [...shops(l), ...fl(id).flatMap((y) => xs(l, 3.0).map((s) => rw(s, y, 1.4)))],
      balconies: fl(id).map((y): Balcony => ({ s0: 0.5, s1: l * 0.45, y: y - 0.85, d: 0.9, rail: '#2f6a46', edge: '#f2ece0' })) });
    sign(cb, h.F, h.g, l * 0.4, 0.9, 2.0, 1.0, panel('#f39a3a', [{ t: 'PICANÇO', c: '#ffffff', s: 0.4 }, { t: '& FILHOS', c: '#ffffff', s: 0.25 }], 512, 256), 0.03); }
  for (const [id, bay] of [[374406846, '#e3b85a'], [374406847, '#e3b85a'], [374406851, '#d9773e'], [374406852, '#d9773e']] as [number, string][]) {
    const l = D[id].L, bx = [l * 0.18, l * 0.82];
    const h = H(id, { wall: mats.plaster('#f1e6c8'), plinth: { y: 0.5, c: '#c9b48a' }, bands: bx.map((s) => ({ y0: 0, y1: D[id].h[0], c: bay, s0: s - 1.4, s1: s + 1.4, p: 0.02 })),
      openings: [1.0, 3.9, 6.8].filter((y) => y < D[id].h[0] - 1).flatMap((y) => [...bx.map((s) => rw(s, y, 2.0)), rw(l * 0.42, y + 0.3, 0.6), rw(l * 0.58, y + 0.3, 0.6)]) });
    void h; }
  { const id = 375948995, l = D[id].L, h = H(id, { bands: [{ y0: D[id].h[0] - 0.3, y1: D[id].h[0] - 0.15, c: '#c8302a', p: 0.02 }], openings: [...shops(l, '#5f6366'), ...fl(id).flatMap((y) => xs(l, 3.0).map((s) => rw(s, y, 1.1)))],
      balconies: fl(id).map((y): Balcony => ({ s0: 0.3, s1: l - 0.3, y: y - 0.85, d: 0.9, rail: '#1e1f21', edge: '#f2f2ee' })) });
    sign(cb, h.F, h.g, l / 2, 2.7, l - 0.4, 0.45, panel('#d8282a', [{ t: 'FIDELIDADE', c: '#ffffff', s: 0.7 }], 1024, 112), 0.05); }
  { const id = 375948998, l = D[id].L; H(id, { openings: [...shops(l), ...fl(id).flatMap((y) => xs(l, 3.2).map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: y - 0.6, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.5 })))],
    balconies: fl(id).flatMap((y) => xs(l, 3.2).map((s): Balcony => ({ s0: s - 1.0, s1: s + 1.0, y: y - 0.65, d: 0.8, rail: '#7a2a3a', edge: '#f2f2ee' }))) }); }
  { const id = 375948999, l = D[id].L, mr = { c: '#8a2a3a', w: 0.14, p: 0.03 };
    H(id, { openings: [...xs(l, 3.4).map((s): Opening => ({ kind: 'door2', s, w: 2.0, y0: 0.05, h: 2.7, col: '#f4f4f1', fill: 'glass', cols: 3, rows: 3, frame: mr, arch: 0.8 })), ...fl(id).flatMap((y) => xs(l, 3.4).map((s) => rw(s, y, 0.9, mr)))],
      balconies: fl(id).map((y): Balcony => ({ s0: 0.4, s1: 2.4, y: y - 0.85, d: 0.6, rail: '#8a2a3a', edge: '#f2f2ee' })) }); }
  { const id = 375949001, l = D[id].L; H(id, { openings: [...shops(l), ...fl(id).flatMap((y) => xs(l, 3.2).map((s) => rw(s, y, 1.4)))],
    balconies: fl(id).map((y): Balcony => ({ s0: l * 0.4, s1: l - 0.3, y: y - 0.85, d: 1.0, rail: '#1e1f21', edge: '#f2f2ee' })) }); }
  { const id = 375949002, l = D[id].L, h = H(id, { openings: [{ kind: 'door', s: l * 0.15, w: 1.1, y0: 0.05, h: 2.4, col: '#c9a66a', fill: 'glass', frame: wf }, { kind: 'french', s: l * 0.62, w: 4.0, y0: 0.3, h: 2.2, col: '#5f6366', fill: 'glass', cols: 3, rows: 1, frame: wf }, ...fl(id).flatMap((y) => xs(l, 3.3).map((s) => rw(s, y, 1.2)))],
      balconies: fl(id).map((y): Balcony => ({ s0: l * 0.45, s1: l - 0.2, y: y - 0.85, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee', solid: 1.0, front: '#f2f2ee' })) });
    cb.box(paintMat('#efe6d0', 0.8, 0), h.F, l * 0.38, l * 0.88, 0, 1.0, h.g + 2.6, h.g + 2.7);
    sign(cb, h.F, h.g, l * 0.63, 2.35, 3.8, 0.32, panel('#f4f0e4', [{ t: 'Zeca', c: '#2a2a2a', s: 0.7 }], 1024, 96), 1.02); }
}

const mod: RefModule = {
  name: 'vicentecampinas-vc1',
  ids: [374323358, 374323369, 374406846, 374406847, 374406851, 374406852, 375948995, 375948998, 375948999, 375949001, 375949002, 1030997376],
  build,
};
export default mod;

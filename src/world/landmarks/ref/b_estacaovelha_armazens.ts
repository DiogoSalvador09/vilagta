// Rua da Estação Velha, the three old warehouses on the south side (OSM 701286162, 701286163, 701286164), from Ricardo's
// photo folder (Street View 2026-05). Fronts on the north; s from the east end of each. All alike: weathered ochre
// render over a grey dado about 2.3 m high; a big double door in the middle set in a moulded surround that rises into
// a panelled band under the cornice; a steel-framed window either side with many small panes.
//  - 162: the door in blue-grey steel sheet, rusting.
//  - 163: the door green with a red band across and a small wicket door in it.
//  - 164: a grey corrugated roller door; the windows boarded and rusty.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';

const LOTS: { id: number; a: P; b: P; ring: P[]; door: string; wicket?: boolean; corr?: boolean }[] = [
  { id: 701286162, a: [-264.5, -406.0], b: [-275.5, -403.0], ring: [[-261.6, -394.9], [-272.6, -391.9], [-275.5, -403.0], [-264.5, -406.0]], door: '#4f6e78' },
  { id: 701286163, a: [-275.5, -403.0], b: [-286.2, -400.1], ring: [[-272.6, -391.9], [-283.3, -389.1], [-286.2, -400.1], [-275.5, -403.0]], door: '#3f8a5c', wicket: true },
  { id: 701286164, a: [-286.2, -400.1], b: [-297.8, -396.9], ring: [[-283.3, -389.1], [-294.8, -385.9], [-297.8, -396.9], [-286.2, -400.1]], door: '#a4a9aa', corr: true },
];

function build(cb: CB) {
  const ochre = mats.weathered('#e3bf6c');
  for (const lot of LOTS) {
    let h: ReturnType<typeof house>;
    const spec = (a: P, b: P) => ({
      a, b, ring: lot.ring, eave: 5.6, parapet: 6.1, wall: ochre, cornice: '#e9cf8e',
      openings: [
        { kind: 'win' as const, s: 1.9, w: 2.0, y0: 2.2, h: 2.1, col: '#454a4b', fill: 'glass' as const, cols: 4, rows: 4, frame: { c: '#ecd496', w: 0.15 } },
        { kind: 'win' as const, s: 0, w: 2.0, y0: 2.2, h: 2.1, col: '#454a4b', fill: 'glass' as const, cols: 4, rows: 4, frame: { c: '#ecd496', w: 0.15 } },
        { kind: 'door2' as const, s: 0, w: 3.2, y0: 0, h: 3.9, col: lot.door, fill: (lot.corr ? 'alu' : 'panels') as 'alu' | 'panels', shutter: lot.corr ? 1 : undefined, frame: { c: '#ecd496', w: 0.35, p: 0.12 } },
      ],
      bands: [{ y0: 4.3, y1: 4.9, c: '#e6c67c', p: 0.06 }],
    });
    // the opening positions need L: build once to learn it, with the openings placed by fraction
    const tmp = (a: P, b: P) => { const s = spec(a, b); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); s.openings[1].s = L - 1.9; s.openings[2].s = L / 2; s.bands[0] = { ...s.bands[0], s0: L / 2 - 2.2, s1: L / 2 + 2.2 } as typeof s.bands[0]; s.bands.push({ y0: -0.3, y1: 2.3, c: '#8d9192', p: 0.02, s0: 0, s1: L / 2 - 2.0 } as typeof s.bands[0], { y0: -0.3, y1: 2.3, c: '#8d9192', p: 0.02, s0: L / 2 + 2.0, s1: L } as typeof s.bands[0]); return s; };
    try { h = house(cb, tmp(lot.a, lot.b)); } catch { h = house(cb, tmp(lot.b, lot.a)); }
    const { F, L, g } = h, Y = (v: number) => g + v, m = L / 2;
    if (lot.wicket) {
      cb.box(paintMat('#c8423a', 0.7, 0), F, m - 1.6, m + 1.6, -0.12, -0.08, Y(1.9), Y(2.2));
      cb.box(paintMat('#1f2324', 0.9, 0), F, m + 0.1, m + 0.9, -0.11, -0.07, Y(0.05), Y(1.9));
    }
    // the moulded pilasters of the door surround, rising to the band
    for (const s of [m - 2.0, m + 1.65]) cb.box(paintMat('#e6c67c', 0.9, 0), F, s, s + 0.35, 0, 0.1, Y(2.3), Y(4.3));
  }
}

const mod: RefModule = { name: 'estacaovelha-armazens', ids: LOTS.map((l) => l.id), build };
export default mod;

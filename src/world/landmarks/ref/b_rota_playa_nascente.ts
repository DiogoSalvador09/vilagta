// Avenida Município de Playa, the east side opposite nº 15-25 (Diogo's photos, Street View 2026-05, and Ricardo's
// drive video IMG_8671), on the align.json fronts; s runs north to south on each:
//  - w1030997370: the peach block set back behind its parking: three floors over a cream stone ground floor, white
//    piers between the bays, balconies with green railings, striped awnings.
//  - w1030997371: the yellow house: two storeys at the north end, then a one-storey run with the wide grey door;
//    grey marble base, white doors.
//  - w1030997372: the beige one-storey house (stone-framed windows, a grille) and the yellow one beside it.
//  - w1030997373: the garden wall with the gate in brick-capped piers, the low white house back behind it.
//  - w1300728548: the old weathered house, ochre and whitewash, a parapet over the door.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';

const fr = (c: string) => ({ c, w: 0.13, p: 0.04, sill: true });

function build(cb: CB) {
  const white = '#f6f5f1', marble = mats.stone('#6f7278');

  // ---- w1030997370: the peach block ----
  {
    const fl = [3.2, 6.1];
    const ops: Opening[] = [];
    const bays: number[] = []; for (let s = 2.0; s < 33; s += 3.6) bays.push(s);
    bays.forEach((s, i) => {
      ops.push(i % 3 === 1
        ? { kind: 'door', s, w: 1.1, y0: 0.05, h: 2.3, col: '#f4f4f0', fill: 'glass', frame: fr('#efe6d2') }
        : { kind: 'win', s, w: 1.4, y0: 0.9, h: 1.2, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.55, frame: 'none' });
      for (const y of fl) ops.push({ kind: 'french', s, w: 1.4, y0: y + 0.02, h: 2.15, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.35, frame: 'none' });
    });
    const h = house(cb, {
      a: [-850.9, 35.8], b: [-837.3, 67.3], ring: [[-838.6, 31.4], [-830.7, 51.6], [-819.8, 48.7], [-821.0, 44.0], [-809.6, 41.5], [-804.6, 59.6], [-837.3, 67.3], [-850.9, 35.8]],
      eave: 9.0, parapet: 9.4, wall: mats.plaster('#f3c99b'), base: { y: 3.0, m: mats.stone('#efe4cf') }, cornice: '#f6f2ea',
      openings: ops,
      balconies: fl.flatMap((y): Balcony[] => bays.map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.8, rail: '#2f6b4f' }))),
    });
    for (let k = 0; k <= bays.length; k++) { const s = 0.2 + k * 3.6; cb.box(mats.plaster(white), h.F, s - 0.2, s + 0.2, -0.02, 0.9, h.g + 3.0, h.g + 9.0); }   // white piers between the bays
    for (const s of [2.0, 9.2, 20.0]) cb.box(paintMat('#2f7a52', 0.8, 0), h.F, s - 1.2, s + 1.2, 0.5, 0.95, h.g + 8.4, h.g + 8.55);   // awnings
  }

  // ---- w1030997371: the yellow house ----
  {
    const yel = mats.plaster('#ecd87a');
    const h = house(cb, {
      a: [-871.1, 14.2], b: [-864.4, 28.7], ring: [[-871.1, 14.2], [-851.7, 5.9], [-845.4, 20.6], [-864.4, 28.7]],
      eave: 3.4, parapet: 3.7, wall: yel, base: { y: 0.5, m: marble }, roof: false,
      openings: [
        { kind: 'door', s: 1.2, w: 0.95, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'panels', arch: 0.25, frame: fr('#9a9a96') },
        { kind: 'win', s: 3.4, w: 1.3, y0: 0.95, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 1, frame: fr('#9a9a96') },
        { kind: 'door', s: 5.6, w: 0.95, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'glass', frame: fr('#9a9a96') },
        { kind: 'door2', s: 8.4, w: 2.6, y0: 0.05, h: 2.5, col: '#cfd2d4', fill: 'panels', frame: 'none' },
      ],
    });
    // the upper storey over the north end
    house(cb, {
      a: h.F.W(0, 0) as [number, number], b: h.F.W(6.9, 0) as [number, number], mass: false,
      ring: [h.F.W(0, 0) as [number, number], h.F.W(6.9, 0) as [number, number], h.F.W(6.9, -8) as [number, number], h.F.W(0, -8) as [number, number]],
      eave: 6.4, parapet: 6.7, wall: yel, roof: false, bands: [{ y0: 3.0, y1: 3.15, c: '#e8e4d6', p: 0.05 }],
      openings: [
        { kind: 'win', s: 3.0, w: 1.3, y0: 4.3, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 1, frame: fr('#9a9a96') },
      ],
    });
    cb.box(yel, h.F, 0, 6.9, -8, -0.3, h.g + 3.4, h.g + 6.4);
  }

  // ---- w1030997372: beige house | yellow house ----
  {
    const h = house(cb, {
      a: [-877.4, 0.5], b: [-871.1, 14.2], ring: [[-871.1, 14.2], [-877.4, 0.5], [-858.7, -7.4], [-857.0, -8.1], [-851.7, 5.9]],
      eave: 3.4, parapet: 3.8, wall: mats.plaster('#eadfcc'), plinth: { y: 0.35, c: '#c9b48c' }, roof: false,
      bands: [{ y0: 0, y1: 3.8, c: '#e9c23e', s0: 0, s1: 7.4, p: 0.02 }, { y0: 3.2, y1: 3.32, c: '#c9b48c', p: 0.05 }],
      openings: [
        { kind: 'win', s: 1.5, w: 1.2, y0: 0.95, h: 1.15, col: '#f4f4f0', fill: 'alu', shutter: 0.8, frame: fr('#c9b48c') },
        { kind: 'door', s: 3.6, w: 0.95, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'glass', frame: fr('#c9b48c') },
        { kind: 'win', s: 5.7, w: 1.2, y0: 0.95, h: 1.15, col: '#f4f4f0', fill: 'alu', shutter: 0.8, frame: fr('#c9b48c') },
        { kind: 'win', s: 9.2, w: 1.1, y0: 0.95, h: 1.15, col: '#f4f4f0', fill: 'alu', shutter: 0.8, frame: fr('#c9b48c') },
        { kind: 'door', s: 11.0, w: 0.95, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'glass', frame: fr('#c9b48c') },
        { kind: 'win', s: 13.2, w: 1.1, y0: 0.95, h: 1.15, col: '#2a2a2a', fill: 'iron', frame: fr('#c9b48c') },
      ],
    });
    void h;
  }

  // ---- w1030997373: the garden wall and gate, the low house behind ----
  {
    const h = house(cb, {
      a: [-881.5, -8.6], b: [-877.4, 0.5], ring: [[-877.4, 0.5], [-881.5, -8.6], [-873.1, -12.0], [-861.7, -16.7], [-858.7, -7.4]],
      eave: 1.1, wall: mats.plaster(white), roof: false, mass: false,
      openings: [{ kind: 'door2', s: 5.0, w: 3.0, y0: 0.0, h: 1.05, col: '#262626', fill: 'iron', frame: 'none' }],
    });
    const brick = mats.stone('#d9c08f');
    for (const s of [0.2, 3.3, 6.7, 9.8]) cb.box(brick, h.F, s - 0.25, s + 0.25, -0.1, 0.15, h.g, h.g + 1.6);
    for (let s = 0.5; s < 9.6; s += 0.15) if (s < 3.1 || s > 6.9) cb.box(paintMat('#262626', 0.5, 0.4), h.F, s, s + 0.025, -0.05, -0.02, h.g + 1.1, h.g + 1.55);
    // the house set back 4 m
    house(cb, {
      a: h.F.W(0, -4) as [number, number], b: h.F.W(h.L, -4) as [number, number],
      ring: [h.F.W(0, -4) as [number, number], h.F.W(h.L, -4) as [number, number], h.F.W(h.L, -14) as [number, number], h.F.W(0, -14) as [number, number]],
      eave: 3.0, parapet: 3.4, wall: mats.plaster(white), plinth: { y: 0.4, c: '#9aa0a6' }, roof: false,
      openings: [
        { kind: 'win', s: 2.2, w: 1.4, y0: 0.95, h: 1.15, col: '#f4f4f0', fill: 'alu', shutter: 0.6, frame: 'none' },
        { kind: 'door', s: 5.0, w: 0.95, y0: 0.05, h: 2.2, col: '#3a3a3a', fill: 'glass', frame: 'none' },
        { kind: 'win', s: 7.8, w: 1.4, y0: 0.95, h: 1.15, col: '#f4f4f0', fill: 'alu', shutter: 0.6, frame: 'none' },
      ],
    });
  }

  // ---- w1300728548: the old weathered house ----
  house(cb, {
    a: [-885.8, -19.3], b: [-881.5, -8.6], ring: [[-885.8, -19.3], [-877.7, -22.8], [-873.1, -12.0], [-881.5, -8.6]],
    eave: 3.3, parapet: 3.9, wall: mats.weathered('#e7e2d2'), roof: false,
    bands: [{ y0: 0, y1: 3.9, c: '#c9a46a', s0: 3.6, s1: 8.4, p: 0.02, mat: mats.weathered('#cfa86c') }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 0.95, h: 1.1, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, frame: fr('#efefea') },
      { kind: 'door', s: 4.6, w: 0.95, y0: 0.05, h: 2.2, col: '#d7d9db', fill: 'panels', frame: fr('#efefea') },
      { kind: 'win', s: 7.2, w: 1.3, y0: 0.95, h: 1.1, col: '#f4f4f0', fill: 'alu', shutter: 1, frame: fr('#efefea') },
      { kind: 'door', s: 10.0, w: 1.0, y0: 0.05, h: 2.2, col: '#d7d9db', fill: 'glass', frame: fr('#efefea') },
    ],
  });
}

const mod: RefModule = {
  name: 'rota-playa-nascente',
  ids: [1030997370, 1030997371, 1030997372, 1030997373, 1300728548],
  build,
};
export default mod;

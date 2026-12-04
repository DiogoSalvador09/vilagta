// Avenida Município de Playa, the stretch south of the Rotunda Norte (Ricardo's drive video IMG_8671, 2:30-3:10, and
// Diogo's photos, Street View 2026-05), on the align.json fronts. West side (s from the south):
//  - w705776548-551: the long four-storey block over shops: cream stone ground floor with the "BLOCO" entrances and
//    shop windows (NEUCE New Color, Vilavet Clínica Veterinária), white and cream bays above with stone window
//    surrounds, dark-railed balconies, a blue panel and a red stripe on the first part.
//  - w705776542: five storeys, ochre end bays and white middle, balconies with green panels.
//  - w705776547: the low white house with the brick-lattice parapet over its terrace, stone-framed windows.
//  - nº 45 (375921881): cream, four storeys, stepped balconies; the ground floor with stepped door heads, the glass-
//    block window, a grey base.
// East side (s from the north):
//  - w1030995896 / 97: the pink house (arched door, brown shutters) and the yellow one (grey frames, white door),
//    both under tiled roofs.
//  - w1210008178: the long white house with yellow corners and base, brown doors and shutters in salmon frames.
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';


type P2 = [number, number];
const stoneF = (c = '#e3dccb') => ({ c, w: 0.12, p: 0.04, stone: true, sill: true });

function build(cb: CB) {
  const W = mats.plaster('#f6f5f1'), cream = mats.plaster('#f1e4c6'), base = mats.stone('#e8dcc0');

  // ---- the long block w705776548-551 ----
  const parts: { a: P2; b: P2; ring: P2[]; blue?: boolean; shop?: string }[] = [
    { a: [-967.1, -147.3], b: [-975.3, -164.5], ring: [[-975.3, -164.5], [-967.1, -147.3], [-985.8, -153.8], [-987.7, -158.8]], blue: true },
    { a: [-975.3, -164.5], b: [-983.2, -181.9], ring: [[-983.2, -181.9], [-975.3, -164.5], [-987.7, -158.8], [-995.5, -177.4]], shop: 'NEUCE · New Color' },
    { a: [-983.2, -181.9], b: [-990.0, -196.8], ring: [[-990.0, -196.8], [-983.2, -181.9], [-995.5, -177.4], [-1001.7, -191.7]], blue: true },
    { a: [-990.0, -196.8], b: [-997.3, -212.8], ring: [[-997.3, -212.8], [-990.0, -196.8], [-1001.7, -191.7], [-1004.0, -195.4], [-1011.5, -192.4], [-1016.5, -204.8]], shop: 'Vilavet · Clínica Veterinária' },
  ];
  for (const [k, p] of parts.entries()) {
    const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
    const fl = [3.3, 6.2, 9.1];
    const bays: number[] = []; for (let s = 1.4; s < L - 1.0; s += 2.4) bays.push(s);
    const ops: Opening[] = [];
    bays.forEach((s, i) => {
      if (i % 4 === 1) ops.push({ kind: 'door2', s, w: 1.3, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: stoneF() });
      else ops.push({ kind: 'win', s, w: 2.0, y0: 0.35, h: 2.3, col: '#e9e9e5', fill: 'glass', cols: 2, rows: 1, frame: 'none' });
      for (const y of fl) ops.push(i % 3 === 0
        ? { kind: 'french', s, w: 1.4, y0: y + 0.02, h: 2.15, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 1, shutter: 0.35, frame: stoneF() }
        : { kind: 'win', s, w: 1.1, y0: y + 0.9, h: 1.2, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: stoneF() });
    });
    const balc: Balcony[] = fl.flatMap((y) => bays.filter((_, i) => i % 3 === 0).map((s): Balcony => ({ s0: s - 1.1, s1: s + 1.1, y, d: 0.8, rail: '#3a3d42' })));
    const h = house(cb, {
      a: p.a, b: p.b, ring: p.ring, eave: 12.1, parapet: 12.7, wall: k % 2 ? cream : W, base: { y: 3.1, m: base }, cornice: '#ece6d6',
      bands: [
        { y0: 3.1, y1: 3.3, c: '#e2d7bd', p: 0.08 },
        ...(p.blue ? [{ y0: 3.3, y1: 9.1, c: '#2f4f8f', s0: L - 4.6, s1: L - 2.2, p: 0.02 }] : []),
        ...(k === 0 ? [{ y0: 3.3, y1: 12.7, c: '#c0432f', s0: 6.6, s1: 7.4, p: 0.03 }] : []),
      ],
      openings: ops, balconies: balc,
    });
    if (p.shop) {
      const txt = p.shop;
      cb.plane(textTex(512, 64, (x) => {
        x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 512, 64); x.fillStyle = k === 1 ? '#d62a6a' : '#1d6fb4'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText(txt, 256, 44);
      }), h.F, L * 0.35, 0.09, h.g + 2.85, 4.2, 0.5);
    }
  }

  // ---- w705776542: ochre and white, five storeys, green-panelled balconies ----
  {
    const fl = [3.0, 5.9, 8.8, 11.7], green = '#2f7d4a', ochre = '#e8b979';
    const ops: Opening[] = [];
    for (let s = 1.6; s < 27; s += 2.6) {
      ops.push({ kind: 'win', s, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', fill: 'glass', cols: 2, rows: 1, shutter: 0.5, frame: 'none' });
      for (const y of fl) ops.push({ kind: 'french', s, w: 1.3, y0: y + 0.02, h: 2.15, col: '#efefea', fill: 'glass', cols: 2, rows: 1, shutter: 0.45, frame: 'none' });
    }
    house(cb, {
      a: [-923.8, -52.5], b: [-935.3, -77.9], ring: [[-935.3, -77.9], [-923.8, -52.5], [-933.3, -47.9], [-945.6, -73.2]],
      eave: 14.8, parapet: 15.3, wall: W, plinth: { y: 0.4, c: '#d9d4c8' },
      bands: [{ y0: 0, y1: 15.3, c: ochre, s0: 0, s1: 3.6, p: 0.02 }, { y0: 0, y1: 15.3, c: ochre, s0: 24.3, s1: 27.9, p: 0.02 }],
      openings: ops,
      balconies: fl.flatMap((y): Balcony[] => [4.2, 9.4, 14.6, 19.8].map((s0) => ({ s0, s1: s0 + 2.0, y, d: 0.7, front: green, solid: 0.5, rail: '#2b2b2b' }))),
    });
  }

  // ---- w705776547: low white house, brick-lattice parapet ----
  {
    const h = house(cb, {
      a: [-946.4, -115.4], b: [-951.0, -125.8], ring: [[-951.0, -125.8], [-946.4, -115.4], [-963.6, -108.3], [-967.7, -117.5]],
      eave: 3.3, parapet: 4.2, wall: W, plinth: { y: 0.45, c: '#ebe9e3' }, cornice: '#f2f1ec',
      openings: [
        { kind: 'win', s: 2.2, w: 1.6, y0: 0.9, h: 1.0, col: '#3a3c40', fill: 'alu', shutter: 0.5, frame: stoneF('#e6e1d4') },
        { kind: 'door', s: 5.6, w: 1.0, y0: 0.05, h: 2.2, col: '#3a3c40', fill: 'panels', frame: stoneF('#e6e1d4') },
        { kind: 'win', s: 8.9, w: 1.6, y0: 0.9, h: 1.0, col: '#3a3c40', fill: 'alu', shutter: 0.5, frame: stoneF('#e6e1d4') },
      ],
    });
    // the brick lattice along the parapet
    for (let s = 0.3; s < h.L - 0.3; s += 0.32) cb.box(paintMat('#b0583a', 0.85, 0), h.F, s, s + 0.16, 0.0, 0.06, h.g + 3.55, h.g + 3.75);
  }

  // ---- nº 45: cream, four storeys, stepped balconies ----
  {
    const fl = [3.2, 6.1, 9.0];
    const h = house(cb, {
      a: [-940.5, -101.9], b: [-945.2, -112.5], ring: [[-945.2, -112.5], [-940.5, -101.9], [-953.1, -95.9], [-958.2, -105.5], [-957.7, -110.3], [-946.4, -115.4]],
      eave: 12.0, parapet: 12.5, wall: mats.plaster('#f2e2bd'), base: { y: 0.6, m: mats.plaster('#a7aaae') },
      openings: [
        { kind: 'door2', s: 1.6, w: 1.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f6efdc', w: 0.15, p: 0.05 } },
        { kind: 'win', s: 4.0, w: 1.4, y0: 0.9, h: 1.3, col: '#efefea', fill: 'iron', frame: 'none' },
        { kind: 'door2', s: 7.0, w: 1.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f6efdc', w: 0.15, p: 0.05 } },
        { kind: 'win', s: 9.6, w: 2.0, y0: 0.8, h: 1.6, col: '#cfe2e8', fill: 'glass', cols: 5, rows: 4, frame: 'none' },
        ...fl.flatMap((y): Opening[] => [2.0, 5.6, 9.4].map((s, i) => (i === 1
          ? { kind: 'win', s, w: 1.1, y0: y + 0.9, h: 1.2, col: '#efefea', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: { c: '#8f9499', w: 0.1 } }
          : { kind: 'french', s, w: 1.4, y0: y + 0.02, h: 2.15, col: '#efefea', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: 'none' }))),
      ],
      balconies: fl.flatMap((y): Balcony[] => [[0.3, 3.8], [7.6, 11.4]].map(([s0, s1]) => ({ s0, s1, y, d: 1.0, front: '#f7f4ec', solid: 0.55, rail: '#bfc3c7' }))),
    });
    for (const s of [1.6, 7.0]) for (let k = 0; k < 3; k++) cb.box(paintMat('#f6efdc', 0.7, 0), h.F, s - 0.9 + k * 0.2, s + 0.9 - k * 0.2, 0, 0.06, h.g + 2.6 + k * 0.15, h.g + 2.75 + k * 0.15);   // stepped door heads
  }

  // ---- east side: the pink and yellow houses, the long white one ----
  const tileEave = (F: Parameters<CB['box']>[1], g: number, L: number, y: number) => cb.box(paintMat('#b65a35', 0.85, 0), F, -0.2, L + 0.2, -2.0, 0.35, g + y, g + y + 0.22);
  const pink = house(cb, {
    a: [-898.0, -46.5], b: [-894.8, -39.6], ring: [[-898.0, -46.5], [-894.8, -39.6], [-887.6, -42.8], [-890.7, -49.8]],
    eave: 3.2, wall: mats.plaster('#f1d6cc'), roof: false, plinth: { y: 0.3, c: '#e2c3b5' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 0.95, h: 1.2, col: '#6b3d28', fill: 'louvres', frame: { c: '#e7b9a2', w: 0.15 }, arch: 0.2 },
      { kind: 'door', s: 3.8, w: 1.0, y0: 0.05, h: 2.2, col: '#6b3d28', fill: 'panels', frame: { c: '#e7b9a2', w: 0.15 }, arch: 0.3 },
      { kind: 'win', s: 6.2, w: 1.0, y0: 0.95, h: 1.2, col: '#6b3d28', fill: 'louvres', frame: { c: '#e7b9a2', w: 0.15 }, arch: 0.2 },
    ],
  });
  tileEave(pink.F, pink.g, pink.L, 3.2);
  const yel = house(cb, {
    a: [-894.8, -39.6], b: [-891.8, -32.8], ring: [[-894.8, -39.6], [-891.8, -32.8], [-884.1, -36.3], [-887.6, -42.8]],
    eave: 3.2, wall: mats.plaster('#f0d58f'), roof: false, base: { y: 0.5, m: mats.stone('#cdbfa2') },
    openings: [
      { kind: 'win', s: 2.0, w: 1.4, y0: 0.95, h: 1.2, col: '#efefea', fill: 'alu', shutter: 0.7, frame: { c: '#8f949a', w: 0.14 } },
      { kind: 'door', s: 5.0, w: 1.0, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'panels', frame: { c: '#8f949a', w: 0.14 } },
    ],
  });
  tileEave(yel.F, yel.g, yel.L, 3.2);
  const lw = house(cb, {
    a: [-946.0, -144.3], b: [-940.3, -130.8], ring: [[-946.0, -144.3], [-940.3, -130.8], [-930.9, -131.1], [-937.3, -145.7]],
    eave: 3.3, wall: W, roof: false, base: { y: 0.45, m: mats.plaster('#ecc35e') },
    bands: [{ y0: 0, y1: 3.3, c: '#ecc35e', s0: 0, s1: 0.4, p: 0.02 }, { y0: 0, y1: 3.3, c: '#ecc35e', s0: 14.3, s1: 14.7, p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.95, h: 1.2, col: '#5b3b26', fill: 'louvres', frame: { c: '#e2b79f', w: 0.13 } },
      { kind: 'door', s: 4.0, w: 1.0, y0: 0.05, h: 2.25, col: '#5b3b26', fill: 'panels', frame: { c: '#e2b79f', w: 0.13 } },
      { kind: 'win', s: 6.6, w: 1.1, y0: 0.95, h: 1.2, col: '#5b3b26', fill: 'louvres', frame: { c: '#e2b79f', w: 0.13 } },
      { kind: 'win', s: 9.2, w: 1.1, y0: 0.95, h: 1.2, col: '#5b3b26', fill: 'louvres', frame: { c: '#e2b79f', w: 0.13 } },
      { kind: 'door', s: 11.4, w: 1.0, y0: 0.05, h: 2.25, col: '#5b3b26', fill: 'panels', frame: { c: '#e2b79f', w: 0.13 } },
      { kind: 'win', s: 13.3, w: 1.3, y0: 0.95, h: 1.2, col: '#5b3b26', fill: 'louvres', frame: { c: '#e2b79f', w: 0.13 } },
    ],
  });
  tileEave(lw.F, lw.g, lw.L, 3.3);
}

const mod: RefModule = {
  name: 'rota-playa-norte',
  ids: [705776548, 705776549, 705776550, 705776551, 705776542, 705776547, 375921881, 1030995896, 1030995897, 1210008178],
  build,
};
export default mod;

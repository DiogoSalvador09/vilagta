// The east front of the block south of the old station (machine-traced footprint extra -25: one 82 m outline), from
// Google Street View looked up from the street every 20 m (2026-05, reference only; data/sv-look tc10 .. tc85, x25;
// 9 Dec 2026): from the south, Mike's Gym (white on a grey base, barred windows either side of a glazed door under a
// glazed fanlight, its sign over), Top Car / Cartageno & Cartageno (the open workshop bay between white piers on a
// lilac base, grey sign band, grey panels), then the old factory, pinkish white over a grey base, green steel windows
// and a green double door. s from the north (outward side to the street on the east).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { panel, sign } from './en125Kit';

const RING: P[] = [[-121, -360.7], [-112.8, -362.7], [-113.8, -366.5], [-118.7, -365.3], [-121, -374.7], [-115.9, -375.9], [-118.4, -386.4], [-108.9, -388.6], [-110.4, -394.7], [-120.4, -392.3], [-122.7, -401.8], [-129.9, -400.1], [-137.5, -432], [-144.8, -430.2], [-147.2, -440.1], [-116.5, -447.4], [-97.4, -367.2], [-95.3, -367.7], [-90.4, -347.1], [-116.2, -341]];
const L = 82.4, S = (fromSouth: number) => L - fromSouth;   // positions read off the photos from the south end

function build(cb: CB) {
  const green = '#3f7a46', gf = { c: green, w: 0.07 }, grey = { c: '#8a8e92', w: 0.12 };
  let OPS: Opening[] = [];
  const gw = (s: number): Opening => ({ kind: 'win', s, w: 2.0, y0: 1.2, h: 1.6, col: green, fill: 'glass', cols: 4, rows: 3, frame: gf });
  const h = house(cb, {
    a: [-97.4, -367.2], b: [-116.5, -447.4], ring: RING, eave: 5.2, parapet: 5.6, wall: mats.weathered('#f1ebe6'), wallUV: 3,
    base: { y: 0.9, m: paintMat('#9a9a98', 0.85, 0) },
    openings: OPS = [
      // Mike's Gym
      { kind: 'win', s: S(3.8), w: 2.2, y0: 1.2, h: 1.5, col: '#e6e6e2', fill: 'bars', frame: grey },
      { kind: 'door2', s: S(8.4), w: 2.6, y0: 0.05, h: 2.4, col: '#ecebe6', fill: 'bars', frame: 'none' },
      { kind: 'win', s: S(8.4), w: 3.2, y0: 2.55, h: 0.9, col: '#ecebe6', fill: 'glass', cols: 5, rows: 1, frame: 'none' },
      { kind: 'win', s: S(12.8), w: 2.2, y0: 1.2, h: 1.5, col: '#e6e6e2', fill: 'bars', frame: grey },
      // Top Car: the open bay
      { kind: 'door2', s: S(29.2), w: 3.8, y0: 0.05, h: 3.1, col: '#141516', fill: 'plain', frame: 'none', depth: 7 },
      // the factory
      gw(S(43)), gw(S(48.5)), gw(S(54)), gw(S(62)), gw(S(67.5)),
      { kind: 'door2', s: S(73.5), w: 3.4, y0: 0.05, h: 3.3, col: green, fill: 'panels', frame: 'none' },
      gw(S(79.5)),
    ],
  });
  const F = h.F, g = h.g;
  // colour of each building: the factory's pinkish white, Top Car's lilac base and white piers
  // (painted round the openings, not over them)
  const skin = (m: Parameters<typeof cb.box>[0], s0: number, s1: number, y0: number, y1: number) => {
    const holes = OPS.filter((o) => o.s + o.w / 2 > s0 && o.s - o.w / 2 < s1).sort((p, q) => p.s - q.s);
    let x = s0;
    for (const o of holes) { const a = Math.max(s0, o.s - o.w / 2 - 0.02), b = Math.min(s1, o.s + o.w / 2 + 0.02);
      if (a > x) cb.box(m, F, x, a, 0, 0.03, g + y0, g + y1);
      if (o.y0 > y0) cb.box(m, F, a, b, 0, 0.03, g + y0, g + Math.min(y1, o.y0 - 0.02));
      if (o.y0 + o.h < y1) cb.box(m, F, a, b, 0, 0.03, g + Math.max(y0, o.y0 + o.h + 0.02), g + y1);
      x = b; }
    if (x < s1) cb.box(m, F, x, s1, 0, 0.03, g + y0, g + y1);
  };
  skin(mats.weathered('#e8d6d4'), S(82.4), S(38), 0.9, 5.2);
  cb.box(paintMat('#a99ab0', 0.85, 0), F, S(36.5), S(22), 0, 0.04, g, g + 0.9);
  cb.box(paintMat('#d9c8c6', 0.8, 0), F, S(36.5), S(22), 0, 0.12, g + 3.3, g + 3.4);   // the pink moulding
  sign(cb, F, g, S(29.2), 3.55, 12.0, 0.9, panel('#6f7478', [{ t: 'CARTAGENO & CARTAGENO, LDA.        TOP CAR', c: '#ffffff', s: 0.55, font: '700 {px}px Arial, sans-serif' }], 1024, 80), 0.14);
  sign(cb, F, g, S(33.8), 1.2, 1.6, 1.6, panel('#6f7478', [{ t: 'REVISÃO', c: '#ffffff', s: 0.22 }, { t: 'OFICIAL', c: '#ffffff', s: 0.22 }], 256, 256), 0.06);
  sign(cb, F, g, S(24.5), 1.2, 1.6, 1.6, panel('#6f7478', [{ t: 'PEÇAS', c: '#ffffff', s: 0.22 }, { t: 'TÉCNICOS', c: '#ffffff', s: 0.18 }], 256, 256), 0.06);
  sign(cb, F, g, S(8.4), 4.25, 5.2, 0.6, panel('#f4f4f2', [{ t: "MIKE'S GYM", c: '#1f3f9a', s: 0.7, font: '800 {px}px Arial, sans-serif' }], 1024, 120), 0.06);
  cb.box(paintMat('#3a6ec4', 0.6, 0), F, S(17), S(0), 0, 0.05, g + 3.75, g + 3.85);       // the gym's blue line
}

const mod: RefModule = { name: 'estacaovelha-topcar', ids: [], dropExtras: [-25], build };
export default mod;

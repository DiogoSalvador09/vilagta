// Rua do Encalhe, the bairro east of the Av. das Comunidades Portuguesas (Diogo's photos, Street View 2026-05, and
// Ricardo's drive video IMG_8671): four- and five-storey social housing blocks, apricot render over a brown base,
// solid-fronted balconies in long runs, some closed in with white-framed glazing; the white blocks at the south end
// (orange or red base, pastel slatted balcony fronts) and the yellow one with green panels at the north end.
// One builder, a style per block; the fronts are the align.json edges on the street (s from either end).
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';

type P2 = [number, number];
interface Blk { id: number; lv: number; a: P2; b: P2; ring: P2[] }
const BLOCKS: Blk[] = [
  { id: 316792943, lv: 1, a: [-745.5, 361.2], b: [-733.4, 358.1], ring: [[-752.0, 352.2], [-746.6, 350.8], [-746.6, 349.2], [-737.6, 346.8], [-737.2, 348.4], [-733.0, 347.3], [-731.0, 355.0], [-734.0, 355.8], [-733.4, 358.1], [-745.5, 361.2], [-746.0, 359.2], [-749.9, 360.2]] },
  { id: 316792944, lv: 2, a: [-719.8, 342.5], b: [-730.2, 345.0], ring: [[-733.0, 347.3], [-730.0, 346.6], [-730.2, 345.0], [-719.8, 342.5], [-719.3, 343.9], [-713.9, 342.2], [-711.8, 349.6], [-715.9, 350.6], [-715.5, 352.9], [-726.7, 355.7], [-727.2, 353.9], [-731.0, 355.0]] },
  { id: 712253796, lv: 4, a: [-710.2, 249.6], b: [-705.7, 265.8], ring: [[-710.2, 249.6], [-692.4, 244.8], [-687.3, 263.1], [-698.2, 266.1], [-698.8, 263.9], [-705.7, 265.8]] },
  { id: 712253797, lv: 3, a: [-705.7, 265.8], b: [-700.1, 285.6], ring: [[-705.7, 265.8], [-698.8, 263.9], [-698.2, 266.1], [-687.3, 263.1], [-682.5, 280.9], [-700.1, 285.6]] },
  { id: 712253798, lv: 5, a: [-737.0, 285.1], b: [-741.0, 269.6], ring: [[-752.7, 272.8], [-741.0, 269.6], [-737.0, 285.1], [-743.3, 286.7], [-748.3, 288.0]] },
  { id: 712253799, lv: 3, a: [-739.4, 301.9], b: [-743.3, 286.7], ring: [[-745.1, 303.4], [-750.8, 304.9], [-754.9, 289.8], [-748.3, 288.0], [-743.3, 286.7], [-739.4, 301.9]] },
  { id: 712253800, lv: 4, a: [-740.8, 319.8], b: [-745.1, 303.4], ring: [[-746.9, 321.4], [-751.8, 322.8], [-756.3, 306.3], [-750.8, 304.9], [-745.1, 303.4], [-740.8, 319.8]] },
  { id: 712253801, lv: 4, a: [-742.8, 336.3], b: [-746.9, 321.4], ring: [[-754.5, 339.5], [-758.7, 324.6], [-751.8, 322.8], [-746.9, 321.4], [-742.8, 336.3]] },
  { id: 712253802, lv: 5, a: [-724.3, 265.4], b: [-719.9, 280.6], ring: [[-724.3, 265.4], [-712.6, 262.1], [-708.6, 277.6], [-714.9, 279.3], [-719.9, 280.6]] },
  { id: 712253803, lv: 3, a: [-726.5, 282.3], b: [-722.5, 297.5], ring: [[-716.7, 296.0], [-722.5, 297.5], [-726.5, 282.3], [-719.9, 280.6], [-714.9, 279.3], [-711.0, 294.5]] },
  { id: 712253804, lv: 4, a: [-727.9, 298.9], b: [-723.4, 315.3], ring: [[-718.5, 314.0], [-723.4, 315.3], [-727.9, 298.9], [-722.5, 297.5], [-716.7, 296.0], [-712.4, 312.3]] },
  { id: 712253805, lv: 5, a: [-730.3, 317.1], b: [-726.1, 332.1], ring: [[-726.1, 332.1], [-730.3, 317.1], [-723.4, 315.3], [-718.5, 314.0], [-714.4, 328.9]] },
  { id: 1031039753, lv: 1, a: [-709.1, 350.5], b: [-697.0, 347.4], ring: [[-713.9, 342.2], [-710.8, 341.4], [-710.9, 340.3], [-701.4, 337.6], [-700.8, 338.9], [-697.2, 337.8], [-695.1, 345.2], [-697.6, 345.7], [-697.0, 347.4], [-709.1, 350.5], [-709.4, 348.9], [-711.8, 349.6]] },
  { id: 712253788, lv: 3, a: [-770.5, 212.6], b: [-782.3, 215.8], ring: [[-782.3, 215.8], [-770.5, 212.6], [-766.2, 227.8], [-771.2, 229.1], [-777.9, 230.9]] },
  { id: 712253789, lv: 4, a: [-755.4, 241.4], b: [-759.5, 226.1], ring: [[-766.8, 244.6], [-771.2, 229.1], [-766.2, 227.8], [-759.5, 226.1], [-755.4, 241.4], [-760.7, 242.9]] },
  { id: 712253790, lv: 3, a: [-745.5, 255.6], b: [-749.6, 239.9], ring: [[-756.3, 258.4], [-760.7, 242.9], [-755.4, 241.4], [-749.6, 239.9], [-745.5, 255.6]] },
  { id: 712253791, lv: 5, a: [-753.7, 207.8], b: [-749.3, 222.8], ring: [[-753.7, 207.8], [-742.7, 204.8], [-738.5, 220.0], [-743.4, 221.3], [-749.3, 222.8]] },
  { id: 712253792, lv: 5, a: [-743.4, 221.3], b: [-739.0, 236.8], ring: [[-739.0, 236.8], [-743.4, 221.3], [-738.5, 220.0], [-731.7, 218.3], [-727.6, 233.6], [-732.9, 235.1]] },
  { id: 712253793, lv: 3, a: [-732.9, 235.1], b: [-728.5, 250.6], ring: [[-728.5, 250.6], [-732.9, 235.1], [-727.6, 233.6], [-721.9, 232.1], [-717.7, 247.8]] },
  { id: 712253794, lv: 4, a: [-705.7, 202.5], b: [-710.7, 184.2], ring: [[-728.5, 189.0], [-710.7, 184.2], [-705.7, 202.5], [-716.5, 205.5], [-717.1, 203.3], [-724.0, 205.2]] },
  { id: 712253795, lv: 3, a: [-700.8, 220.2], b: [-705.7, 202.5], ring: [[-724.0, 205.2], [-717.1, 203.3], [-716.5, 205.5], [-705.7, 202.5], [-700.8, 220.2], [-710.7, 222.9], [-711.1, 221.5], [-718.9, 223.7]] },
];
type Style = { wall: string; base: string; baseY: number; balc: string[]; slats?: boolean; panels?: string; floors?: number };
const APRICOT: Style = { wall: '#f0b77a', base: '#8b4a2f', baseY: 0.5, balc: ['#eeb375'] };
const STYLE: Record<number, Style> = {
  316792943: { wall: '#f6f4ee', base: '#e0702e', baseY: 0.9, balc: ['#f1c3b4', '#c9e2b0', '#f2e3a4'], slats: true, floors: 4 },
  316792944: { wall: '#f6f4ee', base: '#b8543a', baseY: 0.5, balc: ['#f2e3a4', '#f2e3a4'], slats: true, floors: 4 },
  1031039753: { wall: '#f6f4ee', base: '#b8342a', baseY: 0.8, balc: ['#f1c3b4'], floors: 4 },
  712253796: { wall: '#f1d47c', base: '#2e7d4f', baseY: 0.5, balc: ['#f1d47c'], panels: '#2e8a55' },
};

function block(cb: CB, k: Blk) {
  const st = STYLE[k.id] ?? APRICOT;
  const n = st.floors ?? Math.min(5, Math.max(4, k.lv));
  const L = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]), FH = 2.9;
  const bays: number[] = []; const nb = Math.max(2, Math.round(L / 3.2)); for (let i = 0; i < nb; i++) bays.push((i + 0.5) * L / nb);
  const door = bays[Math.floor(nb / 2)];
  const ops: Opening[] = [], balc: Balcony[] = [];
  bays.forEach((s, i) => {
    if (s === door) ops.push({ kind: 'door', s, w: 1.1, y0: 0.05, h: 2.3, col: '#d8dadc', fill: 'glass', frame: { c: '#e8e2d4', w: 0.12, p: 0.04 } });
    else ops.push({ kind: 'win', s, w: 1.2, y0: 0.9, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 0.55, frame: { c: '#7a4a32', w: 0.08, p: 0.03 } });
    for (let f = 1; f < n; f++) {
      const y = f * FH, open = (i + f) % 3 !== 0 && i % 2 === 0;
      if (open) ops.push({ kind: 'french', s, w: 1.4, y0: y + 0.02, h: 2.15, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: 'none' });
      else if ((i * 7 + f) % 5 === 0) ops.push({ kind: 'win', s, w: 2.2, y0: y + 0.85, h: 1.5, col: '#f4f4f0', fill: 'glass', cols: 4, rows: 1, frame: 'none' });   // a closed-in balcony
      else ops.push({ kind: 'win', s, w: 1.1, y0: y + 0.9, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 0.5, frame: { c: '#7a4a32', w: 0.07, p: 0.03 } });
      if (open) balc.push({ s0: s - 1.4, s1: s + 1.4, y, d: 1.0, front: st.balc[(i + f) % st.balc.length], solid: st.slats ? 0.9 : 1.0, rail: '#8a8d90' });
    }
  });
  const h = house(cb, {
    a: k.a, b: k.b, ring: k.ring, eave: n * FH + 0.2, parapet: n * FH + 0.6, wall: mats.plaster(st.wall),
    base: { y: st.baseY, m: mats.plaster(st.base) }, cornice: '#e9e2d4',
    bands: st.panels ? bays.filter((_, i) => i % 3 === 1).map((s) => ({ y0: FH, y1: n * FH + 0.6, c: st.panels!, s0: s - 0.9, s1: s + 0.9, p: 0.02 })) : [],
    openings: ops, balconies: balc,
  });
  if (st.slats) for (const b of balc) for (let s = b.s0 + 0.1; s < b.s1; s += 0.3) cb.box(mats.plaster('#ffffff'), h.F, s, s + 0.06, b.d + 0.02, b.d + 0.05, h.g + b.y + 0.05, h.g + b.y + 1.05);
}

function build(cb: CB) { for (const k of BLOCKS) block(cb, k); }

const mod: RefModule = { name: 'rota-encalhe', ids: [316792943, 316792944, 712253796, 712253797, 712253798, 712253799, 712253800, 712253801, 712253802, 712253803, 712253804, 712253805, 1031039753, 712253788, 712253789, 712253790, 712253791, 712253792, 712253793, 712253794, 712253795], build };
export default mod;

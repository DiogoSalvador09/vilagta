// Rua Padre Jorge Leiria, the block mapped as one way (OSM 264603283) between it and the Rua do Fundão, with
// O Cisne (Churrasqueira / Restaurante, nº 8), from Ricardo's photo folder (his own captures 2026, Street View 2026-05,
// Look Around 2019-04). The game drew the whole block as one long shop row; it is a row of separate through-lots,
// here north to south along the west front:
//  - pale pink three-storey flats with balconies;
//  - a one-storey house faced in brown-patterned azulejos;
//  - O Cisne: two storeys; the white upper floor juts out with a ribbon of six windows; below, the terrace under a
//    lean-to of clay tiles on dark wooden posts, the fascia boards "RESTAURANTE O CISNE" and "CHURRASQUEIRA O CISNE",
//    wooden tables with grey plastic chairs, the glazed door at the back;
//  - a one-storey house faced in grey-and-white azulejos, a window with a roller shutter and an aluminium door;
//  - newer two-storey houses: brown tile ground floor, cream upper floor with blue-railed balconies.
import * as THREE from 'three';
import { paintMat, textTex, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const WA: P = [28.3, 587.8], WB: P = [44.6, 646.3], EA: P = [50.0, 582.3], EB: P = [66.5, 640.3];
const LW = Math.hypot(WB[0] - WA[0], WB[1] - WA[1]);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The through-lot between s0 and s1 (metres along the west front from its north end). */
const lot = (s0: number, s1: number) => {
  const t0 = s0 / LW, t1 = s1 / LW;
  const a = lerp(WA, WB, t0), b = lerp(WA, WB, t1);
  return { a, b, ring: [a, b, lerp(EA, EB, t1), lerp(EA, EB, t0)] as P[] };
};
function boardTex(text: string, px: number, w = 512) {
  return textTex(w, 64, (x) => {
    x.fillStyle = '#3e2a1d'; x.fillRect(0, 0, w, 64);
    x.fillStyle = '#f1ece2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${px}px Georgia, "Times New Roman", serif`;
    x.fillText(text, w / 2, 34);
  });
}

function build(cb: CB) {
  const cream = mats.plaster('#f1e6cf'), pink = mats.plaster('#f0d9c8'), white = mats.plaster('#f5f4f0');
  const brownAz = mats.azulejo('#93765a', '#c7b08f'), greyAz = mats.azulejo('#a3a7aa', '#cfd2d3');
  const brownTile = mats.tiles('#b9824f', 0.25);
  const win = (s: number, y0: number, w = 1.2, h = 1.3) => ({ kind: 'win' as const, s, w, y0, h, col: '#f4f4f1', fill: 'alu' as const, shutter: 0.4, frame: { c: '#ece9e1', w: 0.1 } });
  // north: the pale pink flats
  { const l = lot(0, 9.8);
    house(cb, { a: l.a, b: l.b, ring: l.ring, eave: 9.4, parapet: 9.9, wall: pink, plinth: { y: 0.5, c: '#d8d2c8' }, cornice: '#ece6dc',
      openings: [win(2.0, 0.9), { kind: 'door', s: 5.0, w: 1.1, y0: 0, h: 2.4, col: '#c9cdcf', fill: 'glass', frame: { c: '#ece9e1', w: 0.1 } }, win(7.8, 0.9),
        ...[3.3, 6.3].flatMap((y) => [{ kind: 'french' as const, s: 2.6, w: 1.3, y0: y + 0.1, h: 2.2, col: '#f4f4f1', fill: 'alu' as const, shutter: 0.4, frame: 'none' as const }, win(7.2, y + 0.9)])],
      balconies: [3.3, 6.3].map((y) => ({ s0: 1.4, s1: 4.0, y, d: 0.9, front: '#ece6dc', rail: '#f2f2ef', edge: '#ece6dc', solid: 0.4 })) }); }
  // the brown azulejo house
  { const l = lot(9.8, 15.8);
    house(cb, { a: l.a, b: l.b, ring: l.ring, eave: 3.7, parapet: 4.3, wall: brownAz, wallUV: 0.3, plinth: { y: 0.9, c: '#8e9395', stone: true }, cornice: '#e9e4da',
      openings: [win(1.8, 0.95, 1.2, 1.3), { kind: 'door', s: 4.4, w: 0.95, y0: 0, h: 2.3, col: '#c9cdcf', fill: 'iron', frame: { c: '#e9e4da', w: 0.1 } }] }); }
  // O Cisne
  const cis = lot(15.8, 21.8);
  const h = house(cb, { a: cis.a, b: cis.b, ring: cis.ring, eave: 6.6, parapet: 7.0, wall: white, plinth: { y: 0.4, c: '#cfcac0' },
    openings: [
      { kind: 'door', s: 3.6, w: 1.0, y0: 0, h: 2.4, col: '#3e2a1d', fill: 'glass', frame: { c: '#3e2a1d', w: 0.1 } },
      { kind: 'win', s: 1.7, w: 1.8, y0: 0.6, h: 1.9, col: '#3e2a1d', fill: 'glass', frame: { c: '#3e2a1d', w: 0.08 } },
      { kind: 'win', s: 5.2, w: 0.9, y0: 0.6, h: 1.9, col: '#3e2a1d', fill: 'glass', frame: { c: '#3e2a1d', w: 0.08 } },
    ] });
  { const F = h.F, g = h.g, L = h.L, Y = (y: number) => g + y;
    const wh = paintMat('#f6f6f3', 0.8, 0), brown = paintMat('#3e2a1d', 0.6, 0.05), gl = paintMat('#38464e', 0.15, 0.3);
    // the jutting upper floor: a white box 0.5 m proud with a ribbon of windows (curtains drawn behind)
    cb.box(wh, F, -0.1, L + 0.1, 0, 0.5, Y(3.35), Y(6.6));
    for (let k = 0; k < 6; k++) {
      const s = 0.35 + k * ((L - 0.7) / 6), w = (L - 0.7) / 6 - 0.08;
      cb.box(gl, F, s, s + w, 0.5, 0.52, Y(4.1), Y(5.9));
      cb.box(paintMat('#d8c9a6', 0.9, 0), F, s + 0.05, s + w - 0.05, 0.48, 0.49, Y(4.15), Y(5.85));
      cb.box(paintMat('#f2f2ef', 0.5, 0), F, s - 0.04, s, 0.5, 0.55, Y(4.1), Y(5.9));
    }
    cb.box(wh, F, -0.1, L + 0.1, 0.5, 0.56, Y(4.0), Y(4.1));
    // the roof terrace awning (brown) and the tile lean-to over the terrace on dark posts
    cb.box(brown, F, 0.2, L - 0.2, -2.5, 0.4, Y(7.6), Y(7.7));
    const D = 2.4, y0 = 3.2, y1 = 2.75, tiles = (tileMat('#b85d3c') as THREE.MeshStandardMaterial).clone();
    { const pos: number[] = [], uv: number[] = [];
      const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
      const q = [p(-0.3, 0.2, y0), p(L + 0.3, 0.2, y0), p(L + 0.3, D + 0.3, y1), p(-0.3, D + 0.3, y1)];
      for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i]);
      for (const i of [0, 1, 2, 0, 2, 3]) uv.push(...[[0, 0], [(L + 0.6) / 1.6, 0], [(L + 0.6) / 1.6, 1.6], [0, 1.6]][i]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
      tiles.side = THREE.DoubleSide; cb.b.setUV(tiles, 1, true); cb.b.add(tiles, geo); }
    for (const s of [0.05, L / 2 - 0.4, L - 0.15]) cb.box(brown, F, s, s + 0.12, D - 0.12, D, Y(0), Y(y1 - 0.25));
    cb.box(brown, F, -0.05, L + 0.05, D - 0.14, D + 0.02, Y(y1 - 0.65), Y(y1 - 0.05));
    cb.box(brown, F, -0.05, 0.1, 0, D, Y(0), Y(y0 - 0.1)); cb.box(brown, F, L - 0.1, L + 0.05, 0, D, Y(y1 - 0.65), Y(y0 - 0.1));
    cb.plane(boardTex('RESTAURANTE   O   CISNE', 28), F, L * 0.27, D + 0.03, Y(y1 - 0.35), L * 0.48, 0.42);
    cb.plane(boardTex('CHURRASQUEIRA  O CISNE', 34, 640), F, L * 0.76, D + 0.03, Y(y1 - 0.35), L * 0.46, 0.5);
    cb.box(paintMat('#5a4636', 0.7, 0), F, 0, L, 0, D, Y(-0.2), Y(0.08));   // the terrace deck
    // the poster on the side screen ("CHURRASQUEIRA / RESTAURANTE / O CISNE / TAKE AWAY")
    cb.plane(textTex(128, 256, (x) => { x.fillStyle = '#2a1d14'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#e9e2d4'; x.textAlign = 'center'; x.font = 'bold 15px Arial'; ['CHURRASQUEIRA', 'RESTAURANTE', 'O CISNE', '', 'TAKE AWAY'].forEach((t, i) => x.fillText(t, 64, 70 + i * 24)); }), F, 0.12, 1.2, Y(1.5), 0.9, 1.6);
    // tables with grey plastic chairs
    const wood = paintMat('#7b5638', 0.6, 0);
    const spots: [number, number][] = [[1.1, 1.3], [3.0, 1.5], [4.9, 1.3]];
    for (const [s, o] of spots) {
      cb.box(wood, F, s - 0.4, s + 0.4, o - 0.35, o + 0.35, Y(0.72), Y(0.77));
      for (const [ds, dd] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) cb.box(wood, F, s + ds - 0.025, s + ds + 0.025, o + dd - 0.025, o + dd + 0.025, Y(0.08), Y(0.72));
    }
    // grey plastic chairs either side of each table: seat, back, four legs
    const grey = paintMat('#7d8287', 0.6, 0);
    for (const [s0, o] of spots) for (const side of [-1, 1]) {
      const s = s0 + side * 0.62;
      cb.box(grey, F, s - 0.22, s + 0.22, o - 0.22, o + 0.22, Y(0.5), Y(0.54));
      cb.box(grey, F, s + side * 0.2 - 0.02, s + side * 0.2 + 0.02, o - 0.22, o + 0.22, Y(0.54), Y(0.95));
      for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) cb.box(grey, F, s + a - 0.02, s + a + 0.02, o + b - 0.02, o + b + 0.02, Y(0.08), Y(0.5));
    }
  }
  // the grey azulejo house
  { const l = lot(21.8, 29.5);
    house(cb, { a: l.a, b: l.b, ring: l.ring, eave: 4.0, parapet: 4.5, wall: greyAz, wallUV: 0.3, plinth: { y: 0.8, c: '#e2e0db', stone: true }, cornice: '#ecebe6',
      openings: [win(2.6, 1.0, 1.2, 1.25), { kind: 'door', s: 6.0, w: 0.95, y0: 0, h: 2.4, col: '#d4d8d9', fill: 'alu', frame: { c: '#ecebe6', w: 0.1 } }] }); }
  // the newer houses to the south
  for (const [s0, s1] of [[29.5, 39.8], [39.8, 50.2], [50.2, LW]] as const) {
    const l = lot(s0, s1), L = s1 - s0;
    house(cb, { a: l.a, b: l.b, ring: l.ring, eave: 6.6, parapet: 7.1, wall: cream, cornice: '#ebe3d0',
      base: { y: 3.1, m: brownTile, uv: 1 },
      openings: [win(L * 0.25, 0.9), { kind: 'door', s: L * 0.55, w: 1.0, y0: 0, h: 2.4, col: '#f2f2ef', fill: 'panels', frame: 'none' }, win(L * 0.8, 0.9),
        { kind: 'french', s: L * 0.3, w: 1.3, y0: 3.4, h: 2.2, col: '#f4f4f1', fill: 'alu', shutter: 0.5, frame: 'none' }, win(L * 0.75, 4.1)],
      balconies: [{ s0: L * 0.1, s1: L * 0.5, y: 3.3, d: 0.9, front: '#ebe3d0', rail: '#2c4fa6', edge: '#ebe3d0', solid: 0.1 }] });
  }
}

const mod: RefModule = { name: 'jorgeleiria-cisne', ids: [264603283], build };
export default mod;

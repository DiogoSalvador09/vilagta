// From Ricardo's photo folder (Street View 2026-05).
//  - OSM 263269672 (fishing harbour, north front): a long white run of stores and workshops in stained render; red
//    roller doors with small grey doors and windows between them; in the middle a raised two-storey office part with
//    two deep-set window bays, each with a white balcony rail, under a plain parapet.
//  - OSM 377158059 (Praceta Alves Redol, south front): a pale pink three-storey block; white roller-shuttered windows,
//    each with a sky-blue band over and under it; white balcony slabs with a pink edge line across the upper floors; a
//    base of buff stone slabs; a glazed entrance door.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R672: P[] = [[-155.1, -850.2], [-87.4, -868.9], [-82.8, -852.7], [-150.6, -834.0]];
const R059: P[] = [[-83.2, 614.3], [-66.4, 610.2], [-63.5, 621.5], [-80.5, 625.7]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0);
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number, o = 0) => {
    cb.box(shut, F, s - w / 2, s + w / 2, o + 0.02, o + 0.06, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, o + 0.06, o + 0.07, Y(y), Y(y + 0.02));
  };
  // ---- 672 ----
  {
    const { F, L } = fr([-155.1, -850.2], [-87.4, -868.9], R672), g = cb.base(R672), Y = (v: number) => g + v, H = 4.4, H2 = 8.2;
    const t = textTex(128, 128, (x) => { x.fillStyle = '#ecebe6'; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 30; k++) { x.globalAlpha = 0.15; x.fillStyle = k % 2 ? '#9a9890' : '#b8b4a8'; x.fillRect((k * 37) % 128, 0, 3 + (k % 4), 40 + (k * 13) % 80); } x.globalAlpha = 1; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; const wall = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); cb.b.setUV(wall, 3);
    cb.mass(paintMat('#ecebe6', 0.9, 0), R672, Y(-0.5), Y(H));
    cb.box(wall, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.15), Y(H));
    const red = paintMat('#c8282a', 0.5, 0.2), grey = paintMat('#7a8086', 0.5, 0.3);
    // the raised office part where the photo was taken from
    const [cx0, cz0] = [-126.4, -871.5];
    let mid = 0, best = 1e9; for (let s = 0; s <= L; s += 0.5) { const [x, z] = F.W(s, 0); const d = Math.hypot(x - cx0, z - cz0); if (d < best) { best = d; mid = s; } }
    const m0 = mid - 6.0, m1 = mid + 6.0;
    const up: P[] = [F.W(m0, -1.2), F.W(m1, -1.2), F.W(m1, -8), F.W(m0, -8)];   // set back so the window bays stay open
    cb.mass(paintMat('#ecebe6', 0.9, 0), up, Y(H), Y(H2));
    cb.box(wall, F, m0, m0 + 0.4, -1.2, 0, Y(H), Y(H2)); cb.box(wall, F, m1 - 0.4, m1, -1.2, 0, Y(H), Y(H2)); cb.box(wall, F, m0, m1, -1.2, 0, Y(H2 - 0.6), Y(H2));
    for (const c of [mid - 2.6, mid + 2.6]) {
      cb.box(paintMat('#d8d4c8', 0.9, 0), F, c - 1.9, c + 1.9, -1.2, -1.18, Y(H + 0.2), Y(H2 - 1.0));
      cb.box(gl, F, c - 1.5, c + 1.5, -1.18, -1.15, Y(H + 1.4), Y(H2 - 1.4));
      cb.box(paintMat('#8a2a2a', 0.5, 0.2), F, c - 1.55, c + 1.55, -1.17, -1.12, Y(H + 1.35), Y(H + 1.45));
      cb.box(wall, F, c - 2.1, c - 1.9, -1.2, 0, Y(H), Y(H2 - 0.9)); cb.box(wall, F, c + 1.9, c + 2.1, -1.2, 0, Y(H), Y(H2 - 0.9));
      cb.box(wall, F, c - 2.1, c + 2.1, -1.2, 0, Y(H2 - 1.0), Y(H2 - 0.6));
      for (const y of [H + 0.55, H + 0.95]) cb.box(wp, F, c - 1.9, c + 1.9, -0.05, 0, Y(y), Y(y + 0.05));
    }
    cb.solid(F, m0, m1, -8, 0, Y(H), Y(H2));
    // the run of stores
    for (let s = 2.0; s < L - 2; s += 6.2) {
      if (s > m0 - 1 && s < m1 + 1) continue;
      cb.box(red, F, s - 1.6, s + 1.6, 0, 0.06, Y(0), Y(3.0));
      for (let y = 0.1; y < 3.0; y += 0.12) cb.box(paintMat('#a82022', 0.5, 0.2), F, s - 1.6, s + 1.6, 0.06, 0.07, Y(y), Y(y + 0.02));
      cb.box(grey, F, s + 2.2, s + 3.0, 0, 0.05, Y(0), Y(2.2));
    }
    for (const s of [m0 + 1.2, m1 - 2.2]) { cb.box(red, F, s - 1.6, s + 1.6, 0, 0.06, Y(0), Y(3.0)); }
    cb.box(paintMat('#4a3a32', 0.6, 0), F, mid - 3.3, mid - 2.4, 0, 0.05, Y(0), Y(2.2));
    cb.box(gl, F, mid - 1.0, mid + 1.6, 0, 0.04, Y(1.1), Y(2.1)); cb.box(paintMat('#8a2a2a', 0.5, 0.2), F, mid - 1.05, mid + 1.65, 0.0, 0.05, Y(1.05), Y(1.1));
  }
  // ---- 059 ----
  {
    const { F, L } = fr([-80.5, 625.7], [-63.5, 621.5], R059), g = cb.base(R059), Y = (v: number) => g + v, FL = 2.9, NF = 3, H = NF * FL + 0.5;
    const pink = mats.plaster('#f6dcd6'), blue = paintMat('#6aa2dc', 0.6, 0), stone = mats.tiles('#e4d8bc', 0.5);
    const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (west ? e : L - e);
    cb.mass(paintMat('#f6dcd6', 0.9, 0), R059, Y(-0.5), Y(H));
    cb.box(pink, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(stone, F, 0, L, 0, 0.03, Y(-0.3), Y(0.6));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.2, Y(H - 0.2), Y(H));
    const cols = [1.6, 4.6, 7.6, 11.4, 14.6].filter((e) => e < L - 0.8);
    for (let f = 0; f < NF; f++) {
      const y0 = f * FL;
      for (const e of cols) {
        if (f === 0 && e === 11.4) { const s = W(e - 2.0); cb.box(wp, F, s - 0.5, s + 0.5, 0, 0.05, Y(0), Y(2.3)); cb.box(gl, F, s - 0.38, s + 0.38, 0.05, 0.06, Y(0.2), Y(2.1)); continue; }
        const s = W(e);
        cb.box(blue, F, s - 0.75, s + 0.75, 0, 0.04, Y(y0 + 2.15), Y(y0 + 2.5));
        cb.box(blue, F, s - 0.75, s + 0.75, 0, 0.06, Y(y0 + 0.65), Y(y0 + 0.85));
        cb.box(gl, F, s - 0.65, s + 0.65, 0, 0.03, Y(y0 + 0.85), Y(y0 + 2.15));
        roll(F, s, 1.3, y0 + 1.4, y0 + 2.15, Y);
      }
      if (f > 0) for (const [a, b] of [[0.2, 8.6], [9.6, L - 0.2]]) { const s0 = Math.min(W(a), W(b)), s1 = Math.max(W(a), W(b)); cb.box(wp, F, s0, s1, 0, 1.0, Y(y0 - 0.1), Y(y0 + 1.0)); cb.box(paintMat('#e89a8a', 0.7, 0), F, s0, s1, 1.0, 1.02, Y(y0 - 0.1), Y(y0 + 0.0)); cb.solid(F, s0, s1, 0, 1.0, Y(y0 - 0.1), Y(y0 + 1.0)); }
    }
  }
}

const mod: RefModule = { name: 'porto-redol', ids: [263269672, 377158059], build };
export default mod;

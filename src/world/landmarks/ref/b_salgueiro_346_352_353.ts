// Avenida Fernando Salgueiro Maia: three single-storey houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296346 (west front): faced in small mosaic tiles, beige on the left and a brown mix on the right, over a
//    grey marble dado; white roller shutters, a dark wooden door with a green glazed grille; a tiled eave.
//  - OSM 1300296352 (south front): white under a terracotta hip roof with a deep-blue band at the eaves; behind a tall
//    white street wall with two recessed white panels.
//  - OSM 1300296353 (east front): a white gable end with a coped gable and a chimney; a grilled door and a white
//    roller-shuttered window; a paved yard in front.
import * as THREE from 'three';
import { paintMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R346: P[] = [[-1469.1, 202.1], [-1470.3, 202.2], [-1470.9, 193.8], [-1457.3, 191.5], [-1456.0, 200.7]];
const R352: P[] = [[-1422.9, 242.5], [-1424.7, 249.7], [-1431.8, 248.0], [-1430.1, 240.8]];
const R353: P[] = [[-1270.8, 203.3], [-1269.7, 210.6], [-1276.3, 211.5], [-1277.4, 204.2]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const white = mats.plaster('#f6f6f3'), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0);
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number) => {
    cb.box(wp, F, s - w / 2 - 0.06, s + w / 2 + 0.06, 0, 0.05, Y(y0 - 0.08), Y(y1 + 0.08));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.04, 0.07, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, 0.07, 0.08, Y(y), Y(y + 0.02));
  };
  const mosaic = (base: string, cols: string[]) => { const t = textTex(64, 64, (x) => { x.fillStyle = base; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) for (let j = 0; j < 64; j += 4) { x.fillStyle = cols[(i * 7 + j * 13) % cols.length]; x.fillRect(i, j, 3.5, 3.5); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }); cb.b.setUV(m, 0.4); return m; };
  // ---- 346 ----
  {
    const { F, L } = fr([-1470.3, 202.2], [-1470.9, 193.8], R346), g = cb.base(R346), Y = (v: number) => g + v, H = 3.6;
    const south = F.W(1, 0)[1] > F.W(0, 0)[1] ? false : true, S = (e: number) => (south ? L - e : e);   // e from the north end
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const beige = mosaic('#d8b890', ['#e2c49c', '#cfae84', '#e8d0aa']), brownM = mosaic('#8e6a48', ['#9a7450', '#7a5a3e', '#b08a62', '#6a4a32']);
    cb.mass(paintMat('#d8b890', 0.9, 0), R346, Y(-0.5), Y(H));
    box(beige, 0, L * 0.45, -0.02, 0.02, -0.3, H - 0.4); box(brownM, L * 0.45, L, -0.02, 0.02, -0.3, H - 0.4);
    box(paintMat('#8a8e92', 0.35, 0.1), 0, L, 0, 0.03, -0.3, 0.5);
    box(wp, -0.03, L + 0.03, 0, 0.15, H - 0.4, H - 0.2);
    rangeRoof(cb, F, L, 6, Y(H - 0.2), 1.4, 0.35);
    const rb = (e: number, w: number) => { const s = S(e); roll(F, s, w, 0.9, 2.2, Y); };
    rb(L * 0.15, 1.2); rb(L * 0.78, 1.6);
    const d = L * 0.38; box(paintMat('#3a2418', 0.6, 0), d - 0.45, d + 0.45, 0, 0.05, 0, 2.3); box(paintMat('#2f5a3a', 0.4, 0.2), d - 0.3, d + 0.3, 0.05, 0.06, 1.2, 2.1);
  }
  // ---- 352 ----
  {
    const { F, L } = fr([-1431.8, 248.0], [-1424.7, 249.7], R352), g = cb.base(R352), Y = (v: number) => g + v, H = 3.4;
    const blue = paintMat('#1f4fb0', 0.5, 0);
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R352, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(blue, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.3), Y(H - 0.1));
    rangeRoof(cb, F, L, 7.4, Y(H), 1.8, 0.4);
    roll(F, L * 0.3, 1.2, 1.0, 2.2, Y); roll(F, L * 0.72, 1.0, 1.0, 2.2, Y);
    cb.box(blue, F, L * 0.3 - 0.75, L * 0.3 + 0.75, 0, 0.03, Y(0.85), Y(0.92));
    const O = 3.5;
    cb.box(wp, F, -1.0, L + 1.0, O, O + 0.3, Y(-0.3), Y(1.9));
    for (const [a, b] of [[-0.7, L * 0.45], [L * 0.5, L + 0.7]]) { cb.box(paintMat('#ecece8', 0.6, 0), F, a, b, O + 0.3, O + 0.32, Y(0.5), Y(1.6)); for (const y of [0.85, 1.2]) cb.box(paintMat('#d6d6d0', 0.6, 0), F, a, b, O + 0.32, O + 0.33, Y(y), Y(y + 0.02)); }
    cb.box(wp, F, -1.05, L + 1.05, O - 0.03, O + 0.35, Y(1.9), Y(2.0));
    cb.solid(F, -1.0, L + 1.0, O, O + 0.3, Y(0), Y(2.0));
  }
  // ---- 353 ----
  {
    const { F, L } = fr([-1270.8, 203.3], [-1269.7, 210.6], R353), g = cb.base(R353), Y = (v: number) => g + v, H = 3.2, D = 7.3;
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R353, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    // gable roof, ridge running back from the front
    const rise = 1.1, tile = new THREE.MeshStandardMaterial({ color: '#c8603a', roughness: 0.8, side: THREE.DoubleSide }), gw = new THREE.MeshStandardMaterial({ color: '#f6f6f3', roughness: 0.8, side: THREE.DoubleSide });
    for (const side of [0, 1]) {
      const s0 = side ? L / 2 : 0, s1 = side ? L : L / 2;
      const a = F.W(s0, 0), b = F.W(s1, 0), c = F.W(s1, -D), d = F.W(s0, -D);
      const y0 = side ? H + rise : H, y1 = side ? H : H + rise;
      const pos = [a[0], Y(y0), a[1], b[0], Y(y1), b[1], c[0], Y(y1), c[1], d[0], Y(y0), d[1]];
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); cb.b.add(tile, geo);
    }
    // the coped gable wall
    { const a = F.W(0, 0.02), b = F.W(L, 0.02), m = F.W(L / 2, 0.02);
      const pos = [a[0], Y(H), a[1], b[0], Y(H), b[1], m[0], Y(H + rise + 0.15), m[1]];
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex([0, 1, 2]); geo.computeVertexNormals(); cb.b.add(gw, geo); }
    cb.box(wp, F, L - 0.9, L - 0.4, -1.0, -0.5, Y(H), Y(H + 2.6));
    const d = L * 0.42; cb.box(paintMat('#8a9094', 0.5, 0.3), F, d - 0.45, d + 0.45, 0, 0.05, Y(0), Y(2.2)); for (let e = d - 0.4; e < d + 0.45; e += 0.1) cb.box(paintMat('#6a7074', 0.5, 0.3), F, e, e + 0.02, 0.05, 0.08, Y(0.1), Y(2.1));
    roll(F, L * 0.75, 1.0, 1.1, 2.1, Y);
  }
}

const mod: RefModule = { name: 'salgueiro-346-352-353', ids: [1300296346, 1300296352, 1300296353], build };
export default mod;

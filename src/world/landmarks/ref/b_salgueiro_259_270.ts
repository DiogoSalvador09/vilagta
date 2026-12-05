// Avenida Fernando Salgueiro Maia: two two-storey houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296259 (east front): faced in crazy-paving sandstone, white render inside the arched porch; white
//    balustrades on the porch wall and on the first-floor balcony; windows in ochre frames with brown louvred shutters;
//    a black gate.
//  - OSM 1300296270 (north front): white render, the first-floor balcony slab faced in brick slips with a brown iron
//    rail; white roller shutters, grey iron-grille doors; a low brick-slip front wall with brown wooden picket panels.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R259: P[] = [[-1425.6, 218.4], [-1424.7, 223.3], [-1429.4, 224.0], [-1430.0, 219.2]];
const R270: P[] = [[-1481.5, 243.9], [-1483.6, 253.0], [-1493.1, 250.8], [-1491.1, 241.7]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function tex(cb: CB, scale: number, draw: (x: CanvasRenderingContext2D) => void) {
  const t = textTex(128, 128, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); cb.b.setUV(m, scale); return m;
}

function build(cb: CB) {
  const white = paintMat('#f6f5f0', 0.7, 0), gl = glassMat();
  const stone = tex(cb, 0.9, (x) => { x.fillStyle = '#b89a70'; x.fillRect(0, 0, 128, 128); let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) { const cx = r() * 128, cy = r() * 128, w = 12 + r() * 18, h = 8 + r() * 12; x.fillStyle = ['#e2c99a', '#d6b67e', '#ecd8b0', '#cfae78'][i % 4]; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + w, cy + r() * 4); x.lineTo(cx + w - r() * 4, cy + h); x.lineTo(cx - r() * 3, cy + h - r() * 3); x.fill(); } });
  const brick = tex(cb, 0.6, (x) => { x.fillStyle = '#e8dccc'; x.fillRect(0, 0, 128, 128); for (let j = 0; j < 128; j += 16) for (let i = (j / 16) % 2 ? -16 : 0; i < 128; i += 32) { x.fillStyle = ['#a8583a', '#8e4a30', '#b86a48', '#7a3e2a'][(i + j) / 16 & 3]; x.fillRect(i + 1, j + 1, 30, 14); } });
  const balus = (F: ReturnType<typeof front>['F'], s0: number, s1: number, o: number, y: number, Y: (v: number) => number) => {
    cb.box(white, F, s0, s1, o - 0.12, o + 0.12, Y(y + 0.85), Y(y + 0.95));
    for (let s = s0 + 0.1; s < s1 - 0.05; s += 0.17) cb.geo(white, new THREE.CylinderGeometry(0.045, 0.06, 0.75, 8), F, s, o, Y(y + 0.47));
  };
  // ---- 259 ----
  {
    const { F, L } = fr([-1425.6, 218.4], [-1424.7, 223.3], R259), g = cb.base(R259), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const ochre = paintMat('#d9a040', 0.6, 0), brown = paintMat('#4a3022', 0.6, 0);
    cb.mass(paintMat('#e2c99a', 0.9, 0), R259, Y(-0.5), Y(H));
    cb.box(stone, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(white, F, 0.5, L - 0.5, 0.0, 0.03, Y(0), Y(G - 0.2));                       // the white porch wall
    cb.box(stone, F, 0, L, 0, 1.4, Y(G - 0.25), Y(G));                                 // the balcony slab over the porch
    cb.box(stone, F, 0, 0.5, 0, 1.4, Y(-0.3), Y(G)); cb.box(stone, F, L - 0.5, L, 0, 1.4, Y(-0.3), Y(G));
    cb.box(stone, F, 0.5, L - 0.5, 1.2, 1.4, Y(-0.3), Y(0.3));
    balus(F, 1.6, L - 0.5, 1.3, 0.3, Y);
    cb.box(paintMat('#1e1e1e', 0.6, 0.3), F, 0.55, 1.5, 1.28, 1.32, Y(0), Y(1.4));
    const win = (s: number, y0: number) => { cb.box(ochre, F, s - 0.6, s + 0.6, 0.02, 0.06, Y(y0), Y(y0 + 1.5)); for (let y = y0 + 0.08; y < y0 + 1.42; y += 0.09) cb.box(brown, F, s - 0.48, s + 0.48, 0.06, 0.09, Y(y), Y(y + 0.06)); };
    win(L * 0.62, 0.9); win(L * 0.3, G + 0.6); win(L * 0.75, G + 0.6);
    balus(F, 0.1, L - 0.1, 1.3, G, Y);
    cb.box(white, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
  }
  // ---- 270 ----
  {
    const { F, L } = fr([-1491.1, 241.7], [-1481.5, 243.9], R270), g = cb.base(R270), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const shut = paintMat('#ecece8', 0.5, 0), grey = paintMat('#8a9094', 0.5, 0.4), wood = paintMat('#9a5a34', 0.7, 0), rail = paintMat('#5a3a2a', 0.5, 0.4);
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R270, Y(-0.5), Y(H));
    cb.box(mats.plaster('#f6f5f0'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(brick, F, 0, L, 0, 0.04, Y(-0.3), Y(0.6));
    cb.box(brick, F, -0.1, L + 0.1, 0, 1.0, Y(G - 0.45), Y(G));
    cb.box(rail, F, -0.1, L + 0.1, 0.92, 0.96, Y(G + 0.9), Y(G + 0.95)); for (let s = -0.05; s < L + 0.1; s += 0.14) cb.box(rail, F, s, s + 0.02, 0.93, 0.95, Y(G), Y(G + 0.9));
    cb.box(paintMat('#c0503a', 0.6, 0), F, -0.05, L + 0.05, 0, 0.3, Y(H - 0.15), Y(H));
    const roll = (s: number, y0: number, y1: number, w: number) => { cb.box(gl, F, s - w / 2, s + w / 2, 0.01, 0.03, Y(y0), Y(y1)); cb.box(shut, F, s - w / 2, s + w / 2, 0.02, 0.06, Y(y0 + (y1 - y0) * 0.45), Y(y1)); cb.box(white, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.08, Y(y0 - 0.08), Y(y0)); };
    roll(L * 0.35, G + 0.4, G + 2.3, 1.1); roll(L * 0.68, G + 0.4, G + 2.3, 1.1);
    roll(L * 0.28, 0.9, 2.2, 0.8); roll(L * 0.78, 0.9, 2.2, 1.0);
    for (const s of [L * 0.1, L * 0.52]) { cb.box(grey, F, s - 0.45, s + 0.45, 0.02, 0.06, Y(0), Y(2.3)); for (let e = s - 0.4; e < s + 0.45; e += 0.12) cb.box(grey, F, e, e + 0.02, 0.06, 0.09, Y(0.9), Y(2.2)); }
    // the front wall
    const O = 2.0;
    cb.box(brick, F, -0.3, L + 0.3, O, O + 0.25, Y(-0.3), Y(0.7));
    for (const [a, b] of [[-0.3, L * 0.45], [L * 0.6, L + 0.3]]) for (let s = a + 0.1; s < b; s += 0.16) cb.box(wood, F, s, s + 0.1, O + 0.1, O + 0.14, Y(0.7), Y(1.3));
    for (const s of [-0.3, L * 0.45, L * 0.6, L + 0.3]) cb.box(brick, F, s - 0.2, s + 0.2, O - 0.05, O + 0.3, Y(-0.3), Y(1.4));
    for (let s = L * 0.46 + 0.05; s < L * 0.59; s += 0.16) cb.box(wood, F, s, s + 0.1, O + 0.1, O + 0.14, Y(0.1), Y(1.35));
    cb.solid(F, -0.3, L + 0.3, O, O + 0.25, Y(0), Y(1.3));
  }
}

const mod: RefModule = { name: 'salgueiro-259-270', ids: [1300296259, 1300296270], build };
export default mod;

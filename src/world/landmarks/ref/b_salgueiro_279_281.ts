// Avenida Fernando Salgueiro Maia: two white two-storey houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296279 (south fronts): the western part forward, a tiled pent roof along its ground floor over a porch
//    with a blue azulejo dado and brown roller doors; the eastern part set back with an arched porch below and a tiled
//    eave above; a pink-washed front wall with black railings and gate.
//  - OSM 1300296281 (south front, "Vivenda Carmo"): an arcade of round arches on the ground floor, a long first-floor
//    balcony with a white parapet and rail, white roller shutters; a low white wall topped with white mesh panels.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R279: P[] = [[-1333.6, 252.8], [-1331.8, 264.1], [-1335.5, 264.7], [-1335.3, 266.2], [-1341.1, 267.1], [-1343.1, 254.3]];
const R281: P[] = [[-1383.5, 253.4], [-1381.9, 267.0], [-1392.9, 268.3], [-1394.6, 254.8]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const white = mats.plaster('#f6f5f0'), wp = paintMat('#f6f5f0', 0.7, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), black = paintMat('#222326', 0.5, 0.3);
  const roll = (F: ReturnType<typeof front>['F'], s: number, w: number, y0: number, y1: number, Y: (v: number) => number, m: THREE.Material = shut) => {
    cb.box(gl, F, s - w / 2, s + w / 2, 0.01, 0.03, Y(y0), Y(y1)); cb.box(m, F, s - w / 2, s + w / 2, 0.02, 0.06, Y(y0 + (y1 - y0) * 0.4), Y(y1));
    cb.box(wp, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.08, Y(y0 - 0.08), Y(y0));
  };
  // ---- 279 ----
  {
    const g = cb.base(R279), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const azul = (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#1f3f9a'; x.lineWidth = 4; for (const [cx, cy] of [[16, 16], [48, 48], [16, 48], [48, 16]]) { x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.stroke(); } x.fillStyle = '#1f3f9a'; x.fillRect(30, 0, 4, 64); x.fillRect(0, 30, 64, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }); cb.b.setUV(m, 0.3); return m; })();
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R279, Y(-0.5), Y(H));
    const W = fr([-1341.1, 267.1], [-1335.3, 266.2], R279), E = fr([-1335.5, 264.7], [-1331.8, 264.1], R279);
    for (const { F, L } of [W, E]) { cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H)); cb.box(wp, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.2), Y(H)); rangeRoof(cb, F, L, 10, Y(H), 1.6, 0.4); }
    // west part: pent roof porch, azulejo dado, roller doors
    {
      const { F, L } = W;
      cb.box(azul, F, 0, L, 0.02, 0.04, Y(0), Y(1.0));
      roll(F, L * 0.3, 1.8, 0.1, 2.3, Y, paintMat('#7a6a5a', 0.6, 0.2)); roll(F, L * 0.75, 0.9, 0.1, 2.3, Y, paintMat('#5a3a2a', 0.6, 0));
      rangeRoof(cb, F.sub(0, 1.6, 0), L, 1.6, Y(G - 0.2), 0.5, 0.25);
      for (const s of [0.2, L - 0.2]) cb.box(wp, F, s - 0.15, s + 0.15, 1.3, 1.6, Y(0), Y(G - 0.2));
      roll(F, L * 0.35, 1.1, G + 0.5, G + 2.2, Y); roll(F, L * 0.72, 0.6, G + 0.9, G + 2.0, Y);
    }
    // east part: arched porch
    {
      const { F, L } = E;
      cb.box(wp, F, 0, L, 0, 1.5, Y(G - 0.3), Y(G));
      cb.box(wp, F, 0, 0.35, 0, 1.5, Y(0), Y(G)); cb.box(wp, F, L - 0.35, L, 0, 1.5, Y(0), Y(G));
      for (let k = 0; k < 10; k++) { const a = 0.35 + (k / 10) * (L - 0.7), b = 0.35 + ((k + 1) / 10) * (L - 0.7), x = (a + b) / 2 - L / 2, r = (L - 0.7) / 2; cb.box(wp, F, a, b, 1.3, 1.5, Y(G - 0.9 + 0.7 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2))), Y(G - 0.3)); }
      roll(F, L * 0.5, 1.6, 0.1, 2.2, Y, paintMat('#7a6a5a', 0.6, 0.2));
      roll(F, L * 0.5, 1.1, G + 0.5, G + 2.2, Y);
    }
    // the front wall
    const { F, L } = W, O = 3.4, s0 = -0.5, s1 = L + 4.8;
    cb.box(paintMat('#e9c9c4', 0.9, 0), F, s0, s1, O, O + 0.25, Y(-0.3), Y(0.75));
    for (let s = s0 + 0.1; s < s1; s += 0.13) cb.box(black, F, s, s + 0.02, O + 0.11, O + 0.14, Y(0.75), Y(1.6));
    cb.box(black, F, s0, s1, O + 0.1, O + 0.15, Y(1.55), Y(1.6));
    for (const s of [L + 0.3, L + 1.6]) cb.box(paintMat('#f6f5f0', 0.7, 0), F, s - 0.2, s + 0.2, O - 0.05, O + 0.3, Y(-0.3), Y(1.7));
    cb.solid(F, s0, s1, O, O + 0.25, Y(0), Y(1.6));
  }
  // ---- 281 ----
  {
    const { F, L } = fr([-1392.9, 268.3], [-1381.9, 267.0], R281), g = cb.base(R281), Y = (v: number) => g + v, G = 3.0, H = 6.0, A = 2.0;
    const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
    const back = R281.map((p): P => (near(p, F.W(0, 0)) ? F.W(0, -A) : near(p, F.W(L, 0)) ? F.W(L, -A) : p));
    cb.mass(paintMat('#f6f5f0', 0.9, 0), back, Y(-0.5), Y(G));
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R281, Y(G), Y(H));
    cb.box(white, F, 0, L, -A - 0.02, -A + 0.02, Y(-0.3), Y(G));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(G), Y(H));
    const n = 4, bw = L / n;
    for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.2, Math.max(0.2, i * bw)); cb.box(wp, F, s - 0.2, s + 0.2, -0.4, 0, Y(-0.3), Y(G)); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
      const s0 = i * bw + 0.2, s1 = (i + 1) * bw - 0.2, r = (s1 - s0) / 2, a = s0 + (k / 12) * (s1 - s0), b = s0 + ((k + 1) / 12) * (s1 - s0), x = (a + b) / 2 - (s0 + s1) / 2;
      cb.box(wp, F, a, b, -0.35, 0, Y(G - 1.3 + 1.0 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2))), Y(G));
    }
    roll(F, bw * 0.5, 1.0, 0.9, 2.3, Y); roll(F, bw * 1.6, 1.6, 0.9, 2.3, Y);
    cb.box(paintMat('#3a3c3e', 0.6, 0), F, bw * 2.4, bw * 2.8, -A, -A + 0.05, Y(0), Y(2.3));
    // balcony
    cb.box(wp, F, -0.2, L + 0.2, 0, 1.0, Y(G - 0.1), Y(G + 0.55));
    for (let s = -0.15; s < L + 0.2; s += 0.12) cb.box(wp, F, s, s + 0.03, 0.9, 0.95, Y(G + 0.55), Y(G + 1.05));
    cb.box(wp, F, -0.2, L + 0.2, 0.88, 0.97, Y(G + 1.05), Y(G + 1.12));
    for (const s of [L * 0.2, L * 0.5, L * 0.8]) roll(F, s, 1.2, G + 0.2, G + 2.3, Y);
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.2, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 13.5, Y(H), 1.8, 0.4);
    // the sign and the front wall with mesh panels
    const sg = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(256, 128, (x) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#2a4aa0'; x.lineWidth = 4; x.strokeRect(6, 6, 244, 116); x.fillStyle = '#2a4aa0'; x.font = 'bold 44px Georgia, serif'; x.textAlign = 'center'; x.fillText('VIVENDA', 128, 56); x.fillText('CARMO', 128, 106); }) });
    cb.b.setUV(sg, 1, true);
    const [sx, sz] = F.W(L * 0.72, -A + 0.03);
    cb.b.add(sg, new THREE.BoxGeometry(0.8, 0.4, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, Y(2.3), sz));
    const O = 2.6, mesh = paintMat('#f2f2ee', 0.5, 0.2);
    cb.box(wp, F, -0.5, L + 0.5, O, O + 0.25, Y(-0.3), Y(0.6));
    for (let s = -0.45; s < L + 0.5; s += 0.2) cb.box(mesh, F, s, s + 0.015, O + 0.11, O + 0.13, Y(0.6), Y(1.8));
    for (const y of [0.65, 1.0, 1.4, 1.75]) cb.box(mesh, F, -0.5, L + 0.5, O + 0.11, O + 0.13, Y(y), Y(y + 0.02));
    for (let s = -0.5; s <= L + 0.5; s += 2.5) cb.box(mesh, F, s - 0.03, s + 0.03, O + 0.09, O + 0.15, Y(0.6), Y(1.85));
    cb.solid(F, -0.5, L + 0.5, O, O + 0.25, Y(0), Y(1.8));
  }
}

const mod: RefModule = { name: 'salgueiro-279-281', ids: [1300296279, 1300296281], build };
export default mod;

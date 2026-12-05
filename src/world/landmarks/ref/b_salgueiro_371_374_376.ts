// Avenida Fernando Salgueiro Maia: three houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296371 (east front): a cream two-storey house under a tiled hip roof, white bands at the floor line, white
//    roller shutters; a garden wall faced in cut stone slips topped with a low black railing.
//  - OSM 1300296374 (east front): a white single-storey house under a tiled roof, half hidden behind a grey street wall
//    with panels of white ring-pattern breeze blocks between square piers.
//  - OSM 1300296376 (south front): white two storeys; a cream-framed garage door with a pergola terrace above on the left,
//    a balcony with white balusters and a tiled hood on the right; a brick-faced garden wall with white railings and a
//    white gate between ball-topped piers.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R371: P[] = [[-1601.1, 209.8], [-1600.2, 218.1], [-1613.1, 219.5], [-1614.1, 211.2]];
const R374: P[] = [[-1325.7, 236.5], [-1324.1, 247.2], [-1334.0, 248.7], [-1335.6, 237.9]];
const R376: P[] = [[-1370.2, 249.9], [-1360.1, 248.7], [-1358.2, 264.5], [-1368.3, 265.8]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), black = paintMat('#26282a', 0.5, 0.4);
  const win = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number, frame = wp) => {
    cb.box(frame, F, s - w / 2 - 0.1, s + w / 2 + 0.1, 0, 0.05, Y(y0 - 0.1), Y(y1 + 0.1));
    cb.box(gl, F, s - w / 2, s + w / 2, 0.04, 0.06, Y(y0), Y(y1));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.05, 0.08, Y(y0 + (y1 - y0) * 0.45), Y(y1));
  };
  const tex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, sc: number) => { const t = textTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); cb.b.setUV(m, sc); return m; };
  // ---- 371 ----
  {
    const { F, L } = fr([-1600.2, 218.1], [-1601.1, 209.8], R371), g = cb.base(R371), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const cream = mats.plaster('#f6e2bc');
    cb.mass(paintMat('#f6e2bc', 0.9, 0), R371, Y(-0.5), Y(H));
    cb.box(cream, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(wp, F, -0.03, L + 0.03, 0, 0.08, Y(G - 0.1), Y(G + 0.1));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.2, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 13, Y(H), 2.0, 0.45);
    for (const s of [L * 0.18, L * 0.72]) win(F, s, 1.3, 0.9, 2.2, Y);
    cb.box(wp, F, L * 0.42, L * 0.42 + 1.0, 0, 0.06, Y(0), Y(2.3));
    for (const s of [L * 0.3, L * 0.55]) win(F, s, 1.2, G + 0.8, G + 2.1, Y);
    const stone = tex(64, 32, (x) => { x.fillStyle = '#c8b8a0'; x.fillRect(0, 0, 64, 32); const c = ['#d8c8b0', '#b8a890', '#e0d0b8', '#a89880']; for (let j = 0; j < 32; j += 8) for (let i = (j / 8) % 2 * 10; i < 64; i += 20) { x.fillStyle = c[(i + j) % 4]; x.fillRect(i, j, 19, 7); } }, 0.6);
    const O = 3.2;
    cb.box(stone, F, -1.5, L + 1.5, O, O + 0.3, Y(-0.3), Y(0.75));
    cb.solid(F, -1.5, L + 1.5, O, O + 0.3, Y(0), Y(1.4));
    for (let s = -1.4; s < L + 1.5; s += 0.14) cb.box(black, F, s, s + 0.02, O + 0.14, O + 0.16, Y(0.75), Y(1.4));
    cb.box(black, F, -1.5, L + 1.5, O + 0.12, O + 0.18, Y(1.38), Y(1.42));
  }
  // ---- 374 ----
  {
    const { F, L } = fr([-1324.1, 247.2], [-1325.7, 236.5], R374), g = cb.base(R374), Y = (v: number) => g + v, H = 3.4;
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R374, Y(-0.5), Y(H));
    cb.box(mats.plaster('#f6f6f3'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    rangeRoof(cb, F, L, 10, Y(H), 1.6, 0.4);
    for (const s of [L * 0.2, L * 0.55]) win(F, s, 1.4, 1.0, 2.2, Y);
    cb.box(paintMat('#5a6e8a', 0.5, 0), F, L * 0.78, L * 0.78 + 1.0, 0, 0.06, Y(0), Y(2.3));
    const ring = tex(64, 64, (x) => { x.fillStyle = '#9a9c9e'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f4f4f0'; for (const [cx, cy] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fill(); x.fillStyle = '#5a5c5e'; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); x.fillStyle = '#f4f4f0'; } }, 0.6);
    const grey = paintMat('#a8aaac', 0.9, 0), O = 2.8;
    cb.box(grey, F, -2.0, L + 2.0, O, O + 0.25, Y(-0.3), Y(0.9));
    cb.box(ring, F, -2.0, L + 2.0, O + 0.03, O + 0.22, Y(0.9), Y(1.6));
    for (let s = -2.0; s <= L + 2.1; s += (L + 4) / 3) cb.box(grey, F, s - 0.2, s + 0.2, O - 0.03, O + 0.28, Y(-0.3), Y(1.75));
    cb.box(grey, F, -2.0, L + 2.0, O, O + 0.25, Y(1.6), Y(1.7));
    cb.solid(F, -2.0, L + 2.0, O, O + 0.25, Y(0), Y(1.7));
  }
  // ---- 376 ----
  {
    const { F, L } = fr([-1368.3, 265.8], [-1358.2, 264.5], R376), g = cb.base(R376), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (west ? e : L - e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = W(e0), b = W(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const cr = paintMat('#f0d49a', 0.7, 0), white = mats.plaster('#f6f6f3');
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R376, Y(-0.5), Y(H));
    box(white, 0, L, -0.02, 0.02, -0.3, H);
    // garage on the left, pergola terrace above it
    box(cr, 0.6, 3.6, 0, 0.06, 0, 2.6); box(paintMat('#e8e8e2', 0.5, 0), 0.8, 3.4, 0.06, 0.08, 0, 2.4);
    for (let y = 0.15; y < 2.4; y += 0.15) box(paintMat('#d2d2cc', 0.5, 0), 0.8, 3.4, 0.08, 0.09, y, y + 0.02);
    for (const e of [0.3, 3.9]) cb.geo(wp, new THREE.CylinderGeometry(0.1, 0.1, 2.6, 10), F, W(e), 0.6, Y(G + 1.3));
    for (let e = 0.2; e < 4.0; e += 0.5) box(wp, e, e + 0.08, -1.0, 0.7, G + 2.6, G + 2.75);
    box(wp, 0, 4.2, 0.55, 0.7, G + 2.5, G + 2.6);
    win(F, W(2.0), 1.1, G + 0.9, G + 2.1, Y);
    // right: window under a balcony with balusters and a tiled hood
    win(F, W(L * 0.72), 1.3, 0.9, 2.1, Y, cr);
    box(wp, 4.4, L, 0, 1.1, G - 0.15, G + 0.05);
    for (let e = 4.5; e < L - 0.05; e += 0.22) cb.geo(wp, new THREE.CylinderGeometry(0.05, 0.07, 0.75, 8), F, W(e), 1.0, Y(G + 0.43));
    box(wp, 4.4, L, 0.9, 1.1, G + 0.8, G + 0.92);
    win(F, W(L * 0.72), 1.3, G + 0.8, G + 2.1, Y, cr);
    box(paintMat('#c8603a', 0.7, 0), 4.2, L + 0.1, 0, 0.7, G + 2.4, G + 2.55);
    box(wp, -0.05, L + 0.05, 0, 0.2, H - 0.2, H);
    rangeRoof(cb, F, L, 15.8, Y(H), 1.8, 0.4);
    // garden wall, gate, piers
    const brick = mats.tiles('#a85a3a', 0.25), O = 3.0;
    box(brick, 4.2, L + 0.5, O, O + 0.25, -0.3, 0.9);
    for (let e = 4.3; e < L + 0.5; e += 0.12) box(wp, e, e + 0.03, O + 0.1, O + 0.14, 0.9, 1.6);
    box(wp, 4.2, L + 0.5, O + 0.08, O + 0.16, 1.58, 1.65);
    for (let e = 0.3; e < 3.9; e += 0.12) box(wp, e, e + 0.03, O + 0.1, O + 0.14, 0.1, 1.9);
    box(wp, 0.3, 3.9, O + 0.08, O + 0.16, 0.05, 0.15); box(wp, 0.3, 3.9, O + 0.08, O + 0.16, 1.85, 1.95);
    for (const e of [0.0, 4.1]) { box(paintMat('#d8d0c0', 0.8, 0), e - 0.2, e + 0.2, O - 0.05, O + 0.35, -0.3, 2.0); cb.geo(wp, new THREE.SphereGeometry(0.2, 10, 8), F, W(e), O + 0.15, Y(2.2)); }
    cb.solid(F, Math.min(W(-0.2), W(L + 0.5)), Math.max(W(-0.2), W(L + 0.5)), O, O + 0.3, Y(0), Y(1.7));
  }
}

const mod: RefModule = { name: 'salgueiro-371-374-376', ids: [1300296371, 1300296374, 1300296376], build };
export default mod;

// Rua Jacinto José de Andrade: four two-storey houses on the west side, from Ricardo's photo folder (Street View
// 2026-05); east fronts, the viewer's left is the south end.
//  - 377168807 / 377168808: white with pale-blue panels framing the windows and a pink-grey marble dado; a deep balcony
//    faced in blue-and-white diamond tiles; the doors (no. 11 with an octagonal fanlight, no. 12 white panelled).
//  - 377168809: faced all over in brown-and-ochre patterned azulejos; a pale-green double garage door under a row of
//    transom lights, shuttered windows, and upstairs a balcony faced in yellow mosaic with a small iron railing.
//  - 377168810: cream render; white glazed doors; a cream balcony slab with a white railing upstairs.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type H = { id: number; a: P; b: P; ring: P[]; kind: 'blue' | 'blue2' | 'azul' | 'cream' };
const HS: H[] = [
  { id: 377168807, a: [6.7, 558.4], b: [9.8, 569.2], ring: [[-6.6, 573.8], [-9.6, 562.9], [6.7, 558.4], [9.8, 569.2]], kind: 'blue' },
  { id: 377168808, a: [3.8, 547.6], b: [6.7, 558.4], ring: [[-9.6, 562.9], [-12.4, 552.0], [-12.0, 551.9], [3.8, 547.6], [6.7, 558.4]], kind: 'blue2' },
  { id: 377168809, a: [1.0, 537.1], b: [3.8, 547.6], ring: [[-12.0, 551.9], [-14.8, 541.5], [1.0, 537.1], [3.8, 547.6]], kind: 'azul' },
  { id: 377168810, a: [-1.8, 526.9], b: [1.0, 537.1], ring: [[-14.8, 541.5], [-17.5, 531.3], [-1.8, 526.9], [1.0, 537.1]], kind: 'cream' },
];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function tiles(cb: CB, draw: (x: CanvasRenderingContext2D) => void, scale: number) {
  const t = textTex(64, 64, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); cb.b.setUV(m, scale); return m;
}

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0);
  const marble = paintMat('#c8b8b0', 0.3, 0.05), blue = paintMat('#a8bcd4', 0.8, 0);
  const diamond = tiles(cb, (x) => { x.fillStyle = '#f2f2f0'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#4a6aa8'; for (const [cx, cy] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]) { x.beginPath(); x.moveTo(cx, cy - 26); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 26); x.lineTo(cx - 26, cy); x.fill(); } x.fillStyle = '#f2f2f0'; for (const [cx, cy] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]) { x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 12, cy); x.fill(); } }, 0.3);
  const azul = tiles(cb, (x) => { x.fillStyle = '#8a6a3a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d8b878'; x.lineWidth = 3; for (const [cx, cy] of [[16, 16], [48, 16], [16, 48], [48, 48]]) { x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.stroke(); } x.fillStyle = '#5a3a1a'; for (const [cx, cy] of [[0, 0], [32, 0], [0, 32], [32, 32], [64, 0], [64, 32], [0, 64], [32, 64], [64, 64]]) x.fillRect(cx - 3, cy - 3, 6, 6); }, 0.3);
  const yellow = tiles(cb, (x) => { x.fillStyle = '#e8c020'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#c8a010'; for (let i = 0; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }, 0.3);
  const G = 3.0, H = 6.0;
  for (const h of HS) {
    const { F, L } = fr(h.a, h.b, h.ring), g = cb.base(h.ring), Y = (v: number) => g + v;
    const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
    const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, Y(y0), Y(y1)); };
    const solid = (e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), o0, o1, Y(y0), Y(y1));
    const win = (c: number, w: number, y0: number, y1: number, frame: THREE.Material = wp) => { box(frame, c - w / 2 - 0.08, c + w / 2 + 0.08, 0.02, 0.07, y0 - 0.08, y1 + 0.08); box(gl, c - w / 2, c + w / 2, 0.05, 0.08, y0, y1); box(shut, c - w / 2, c + w / 2, 0.07, 0.1, y0 + (y1 - y0) * 0.4, y1); };
    const base = h.kind === 'azul' ? '#9a7a4a' : h.kind === 'cream' ? '#f2e4b8' : '#f2f2ee';
    cb.mass(paintMat(base, 0.9, 0), h.ring, Y(-0.5), Y(H));
    box(h.kind === 'azul' ? azul : mats.plaster(base), 0, L, -0.02, 0.02, -0.3, H);
    box(h.kind === 'azul' ? paintMat('#5a5a58', 0.5, 0) : marble, 0, L, 0, 0.05, -0.3, 0.5);
    box(wp, -0.05, L + 0.05, 0, 0.12, H - 0.12, H);
    if (h.kind === 'blue' || h.kind === 'blue2') {
      const wins = h.kind === 'blue' ? [4.3, 6.8, 9.6] : [1.2, 3.8, 6.4, 9.2];
      for (const c of wins) { box(blue, c - 0.9, c + 0.9, 0.0, 0.04, 0.5, G - 0.2); win(c, 1.1, 0.9, 2.3); }
      for (const c of [1.2, 3.8, 6.4, 9.2]) { box(blue, c - 0.9, c + 0.9, 0.0, 0.04, G + 0.2, H - 0.3); win(c, 1.1, G + 0.8, G + 2.2); }
      if (h.kind === 'blue') {
        // doors 11 and 12 on the left
        box(paintMat('#4a2a22', 0.6, 0), 0.4, 1.3, 0.04, 0.08, 0, 2.3); box(gl, 0.55, 1.15, 0.04, 0.08, 2.45, 2.85);
        box(wp, 1.7, 2.7, 0.04, 0.09, 0, 2.4);
      }
      const [b0, b1] = h.kind === 'blue' ? [1.0, 8.6] : [4.3, L];
      box(wp, b0, b1, 0, 1.1, G - 0.1, G + 0.12); solid(b0, b1, 0, 1.1, G - 0.1, G + 1.0);
      box(diamond, b0, b1, 1.0, 1.1, G + 0.12, G + 1.0); box(wp, b0, b1, 0.95, 1.15, G + 1.0, G + 1.08);
    } else if (h.kind === 'azul') {
      const green = paintMat('#b8c8a8', 0.6, 0);
      box(green, 0.8, 3.2, 0.03, 0.08, 0, 2.2); box(paintMat('#8a9a80', 0.6, 0), 1.97, 2.03, 0.08, 0.1, 0, 2.2);
      for (let k = 0; k < 4; k++) { const e = 0.8 + k * 0.6; box(gl, e + 0.05, e + 0.55, 0.03, 0.06, 2.3, 2.75); }
      for (const c of [4.8, 7.6, 10.0]) if (c < L - 0.5) win(c, 1.1, 0.9, 2.3);
      for (const c of [1.2, 4.0, 6.6, 9.4]) if (c < L - 0.5) win(c, 1.0, G + 0.8, G + 2.2);
      box(yellow, 2.6, 7.2, 0, 1.0, G - 0.1, G + 0.9); solid(2.6, 7.2, 0, 1.0, G - 0.1, G + 0.9);
      for (let e = 2.7; e < 4.0; e += 0.12) box(paintMat('#2a2a2a', 0.5, 0.4), e, e + 0.02, 0.9, 0.93, G + 0.9, G + 1.6);
      box(paintMat('#2a2a2a', 0.5, 0.4), 2.6, 4.0, 0.9, 0.95, G + 1.6, G + 1.65);
    } else {
      for (const c of [0.9, 2.1]) { box(wp, c - 0.5, c + 0.5, 0.04, 0.09, 0, 2.4); box(gl, c - 0.4, c + 0.4, 0.09, 0.11, 0.2, 2.2); }
      for (const c of [4.8, 7.6, 10.0]) if (c < L - 0.5) win(c, 1.1, 0.9, 2.3);
      for (const c of [1.2, 4.0, 6.6, 9.4]) if (c < L - 0.5) win(c, 1.0, G + 0.8, G + 2.2);
      box(paintMat('#f2e4b8', 0.8, 0), 4.6, 10.4, 0, 1.0, G - 0.1, G + 0.15); solid(4.6, 10.4, 0, 1.0, G - 0.1, G + 1.0);
      box(paintMat('#f2e4b8', 0.8, 0), 4.6, 8.4, 0.9, 1.0, G + 0.15, G + 1.0);
      for (let e = 8.4; e < 10.4; e += 0.12) box(wp, e, e + 0.02, 0.92, 0.96, G + 0.15, G + 1.0);
      box(wp, 8.4, 10.4, 0.9, 1.0, G + 0.98, G + 1.03);
    }
  }
}

const mod: RefModule = { name: 'jacinto-andrade-row', ids: HS.map((h) => h.id), build };
export default mod;

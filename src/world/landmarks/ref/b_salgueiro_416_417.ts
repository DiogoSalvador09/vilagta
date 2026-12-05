// Avenida Fernando Salgueiro Maia: two houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1293419416 (north front): an ochre two-storey house under a terracotta hip roof with two chimneys; three
//    green-shuttered french windows on the first floor behind a long iron balcony; set back behind a front garden whose
//    wall has a sandstone rubble base, white posts and white horizontal slats, the white gate in the middle.
//  - OSM 1293419417 (south front): a single-storey house, white with salmon-pink corner pilasters and bands; a band of
//    pink breeze blocks in the parapet over the porch, which is lined with brown chequered tiles and holds a louvred
//    window; to the east a window with white louvred shutters in a pink frame.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R416: P[] = [[-1528.1, 245.1], [-1527.5, 249.9], [-1524.6, 250.0], [-1523.7, 258.3], [-1538.7, 259.3], [-1539.0, 256.0], [-1539.4, 250.5], [-1537.1, 250.3], [-1537.8, 246.2]];
const R417: P[] = [[-1563.1, 170.7], [-1554.9, 170.4], [-1554.3, 187.0], [-1562.6, 187.3]];

function fr(a: P, b: P, ring: P[]) { try { return front(a, b, ring); } catch { return front(b, a, ring); } }

function build(cb: CB) {
  const white = paintMat('#f5f5f2', 0.7, 0), gl = glassMat(), green = paintMat('#2f5a3a', 0.6, 0), iron = paintMat('#2a2b2c', 0.5, 0.4);
  // ---- 416 ----
  {
    const { F, L } = fr([-1537.8, 246.2], [-1528.1, 245.1], R416), g = cb.base(R416), Y = (v: number) => g + v, H = 6.2;
    const ochre = mats.plaster('#e9b25e');
    cb.mass(paintMat('#e9b25e', 0.9, 0), R416, Y(-0.5), Y(H));
    cb.box(ochre, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(white, F, -0.05, L + 0.05, 0, 0.25, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 12.0, Y(H), 2.0, 0.45);
    for (const s of [L * 0.25, L * 0.72]) cb.box(white, F, s - 0.3, s + 0.3, -4.0, -3.4, Y(H), Y(H + 2.6));
    for (const s of [L * 0.2, L * 0.5, L * 0.8]) {
      cb.box(gl, F, s - 0.5, s + 0.5, 0, 0.02, Y(3.3), Y(5.4)); cb.box(white, F, s - 0.6, s + 0.6, 0, 0.06, Y(5.4), Y(5.55));
      for (const o of [-0.8, 0.8]) cb.box(green, F, s + o - 0.3, s + o + 0.3, 0.02, 0.07, Y(3.3), Y(5.4));
    }
    cb.box(white, F, 0.4, L - 0.4, 0, 0.8, Y(3.1), Y(3.25));
    cb.box(iron, F, 0.4, L - 0.4, 0.74, 0.8, Y(4.1), Y(4.15)); for (let s = 0.45; s < L - 0.4; s += 0.14) cb.box(iron, F, s, s + 0.02, 0.75, 0.78, Y(3.25), Y(4.1));
    cb.box(gl, F, 1.6, 3.2, 0, 0.02, Y(0.8), Y(2.4)); cb.box(paintMat('#6a4a30', 0.6, 0), F, L - 3.0, L - 2.0, 0, 0.04, Y(0), Y(2.3));
    // the garden wall
    const rubT = textTex(128, 64, (x) => { x.fillStyle = '#b89a6e'; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 60; i++) { x.fillStyle = ['#d9b98a', '#c9a676', '#e2c79c'][i % 3]; x.fillRect((i * 37) % 128, (i * 23) % 64, 14 + (i % 5) * 3, 9); } });
    rubT.wrapS = rubT.wrapT = THREE.RepeatWrapping; const rub = new THREE.MeshStandardMaterial({ map: rubT, roughness: 0.95 }); cb.b.setUV(rub, 1.2);
    const O = 7.0, s0 = -2.0, s1 = L + 2.0, gm = L / 2;
    for (const [a, b] of [[s0, gm - 1.6], [gm + 1.6, s1]]) {
      cb.box(rub, F, a, b, O, O + 0.25, Y(-0.3), Y(0.5));
      for (const y of [0.65, 0.85, 1.05]) cb.box(white, F, a, b, O + 0.08, O + 0.16, Y(y), Y(y + 0.12));
      for (let s = a; s <= b; s += (b - a) / Math.max(1, Math.round((b - a) / 2.5))) cb.box(white, F, s - 0.15, s + 0.15, O - 0.05, O + 0.3, Y(-0.3), Y(1.35));
      cb.solid(F, a, b, O, O + 0.25, Y(0), Y(1.3));
    }
    cb.box(white, F, gm - 1.6, gm + 1.6, O + 0.05, O + 0.15, Y(0.05), Y(1.4));
  }
  // ---- 417 ----
  {
    const { F, L } = fr([-1554.3, 187.0], [-1562.6, 187.3], R417), g = cb.base(R417), Y = (v: number) => g + v, H = 4.0;
    const west = F.W(1, 0)[0] < F.W(0, 0)[0], S = (e: number) => (west ? L - e : e);     // e: metres from the west end
    const pink = paintMat('#e8988a', 0.7, 0);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#f5f5f2', 0.9, 0), R417, Y(-0.5), Y(H));
    box(mats.plaster('#f5f5f2'), 0, L, -0.02, 0.02, -0.3, H);
    box(pink, 0, 0.35, 0, 0.08, -0.3, H); box(pink, L - 0.35, L, 0, 0.08, -0.3, H);
    box(pink, 0, L, 0, 0.08, H - 0.2, H); box(pink, 0, L, 0, 0.08, 2.55, 2.75);
    const blk = new THREE.MeshStandardMaterial({ roughness: 0.8, map: textTex(64, 32, (x) => { x.fillStyle = '#e8988a'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#6a4a40'; for (let i = 0; i < 64; i += 16) { x.beginPath(); x.arc(i + 8, 16, 6, 0, 7); x.fill(); } }) });
    (blk.map as THREE.Texture).wrapS = THREE.RepeatWrapping; cb.b.setUV(blk, 0.6);
    box(blk, 0.4, L * 0.55, 0.01, 0.06, 3.0, 3.6);
    // the porch with its chequered tiles
    const chk = new THREE.MeshStandardMaterial({ roughness: 0.4, map: textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#8a4a28' : '#b8743e'; x.fillRect(i * 8, j * 8, 8, 8); } }) });
    (chk.map as THREE.Texture).wrapS = (chk.map as THREE.Texture).wrapT = THREE.RepeatWrapping; cb.b.setUV(chk, 0.8);
    box(chk, 0.4, L * 0.55, 0.01, 0.04, 0, 2.5);
    box(white, L * 0.2 - 0.55, L * 0.2 + 0.55, 0.04, 0.07, 0.9, 2.1); for (let y = 0.95; y < 2.1; y += 0.08) box(paintMat('#d9d9d4', 0.6, 0), L * 0.2 - 0.5, L * 0.2 + 0.5, 0.07, 0.08, y, y + 0.03);
    box(paintMat('#e8e4da', 0.6, 0), L * 0.42 - 0.45, L * 0.42 + 0.45, 0.04, 0.07, 0, 2.3);
    // the shuttered window
    const w = L * 0.78; box(pink, w - 0.8, w + 0.8, 0, 0.06, 0.75, 2.35); box(white, w - 0.65, w + 0.65, 0.06, 0.08, 0.85, 2.25);
    for (let y = 0.9; y < 2.25; y += 0.08) box(paintMat('#d9d9d4', 0.6, 0), w - 0.6, w + 0.6, 0.08, 0.09, y, y + 0.03);
    void gl;
  }
}

const mod: RefModule = { name: 'salgueiro-416-417', ids: [1293419416, 1293419417], build };
export default mod;

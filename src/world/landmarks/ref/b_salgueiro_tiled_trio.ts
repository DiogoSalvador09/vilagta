// Avenida Fernando Salgueiro Maia: three houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1293419509 (east front): a single-storey peach house under a terracotta hip roof with a little chimney; the
//    windows and door framed in pale blue, green shutters, a green door; in front a low wall of terracotta breeze blocks
//    between peach piers, with a green mesh fence over it.
//  - OSM 1293419511 (south front): a two-storey house faced in small dark-green tiles, a white balcony slab across the
//    front with an iron rail with scrolls, white roller-shuttered windows, a white door with a glazed grid.
//  - OSM 1293419518 (north front): a single-storey house faced in green patterned azulejos above a grey marble dado; a
//    mint-green parapet with three panels of orange breeze blocks; white roller shutters and a white door.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R509: P[] = [[-1405.4, 245.3], [-1403.7, 255.5], [-1417.2, 257.7], [-1418.9, 247.5]];
const R511: P[] = [[-1567.3, 174.3], [-1567.4, 170.8], [-1563.1, 170.7], [-1562.6, 187.3], [-1571.8, 187.6], [-1572.3, 174.5]];
const R518: P[] = [[-1237.5, 267.4], [-1229.9, 266.4], [-1228.5, 277.9], [-1236.1, 278.8]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function tex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, cb: CB, scale: number) {
  const t = textTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }); cb.b.setUV(m, scale); return m;
}

function build(cb: CB) {
  const white = paintMat('#f5f5f1', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), green = paintMat('#2c5a3c', 0.6, 0);
  const breeze = tex(64, 32, (x) => { x.fillStyle = '#b95a32'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#4a2416'; for (let i = 0; i < 64; i += 16) for (let j = 0; j < 32; j += 16) { x.beginPath(); x.moveTo(i + 8, j + 2); x.lineTo(i + 14, j + 8); x.lineTo(i + 8, j + 14); x.lineTo(i + 2, j + 8); x.fill(); } }, cb, 0.5);
  const roller = (F: ReturnType<typeof front>['F'], s: number, w: number, y0: number, y1: number, Y: (v: number) => number) => {
    cb.box(white, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.06, Y(y0 - 0.08), Y(y1 + 0.08));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.02, 0.07, Y(y0), Y(y1));
    for (let y = y0 + 0.1; y < y1; y += 0.1) cb.box(paintMat('#d9d9d4', 0.6, 0), F, s - w / 2, s + w / 2, 0.07, 0.075, Y(y), Y(y + 0.02));
  };
  // ---- 509 ----
  {
    const { F, L } = fr([-1405.4, 245.3], [-1403.7, 255.5], R509), g = cb.base(R509), Y = (v: number) => g + v, H = 3.4;
    const peach = mats.plaster('#f7cfa9'), blue = paintMat('#a9c0d6', 0.6, 0);
    cb.mass(paintMat('#f7cfa9', 0.9, 0), R509, Y(-0.5), Y(H));
    cb.box(peach, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(blue, F, 0, 0.3, 0, 0.06, Y(-0.3), Y(H)); cb.box(blue, F, L - 0.3, L, 0, 0.06, Y(-0.3), Y(H));
    cb.box(paintMat('#f2e6d8', 0.7, 0), F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.25), Y(H));
    rangeRoof(cb, F, L, 13.0, Y(H), 2.2, 0.5);
    cb.box(white, F, L * 0.5 - 0.25, L * 0.5 + 0.25, -7, -6.5, Y(H), Y(H + 2.6));
    const win = (s: number) => { cb.box(blue, F, s - 0.85, s + 0.85, 0, 0.06, Y(0.7), Y(2.5)); cb.box(white, F, s - 0.6, s + 0.6, 0.06, 0.08, Y(0.85), Y(2.35)); cb.box(gl, F, s - 0.5, s + 0.5, 0.08, 0.09, Y(0.95), Y(2.25)); for (const e of [-1, 1]) cb.box(green, F, s + e * 0.9 - 0.3, s + e * 0.9 + 0.3, 0.06, 0.1, Y(0.85), Y(2.35)); };
    win(L * 0.18); win(L * 0.78);
    cb.box(blue, F, L * 0.47 - 0.85, L * 0.47 + 0.85, 0, 0.06, Y(0), Y(2.7)); cb.box(green, F, L * 0.47 - 0.6, L * 0.47 + 0.6, 0.06, 0.1, Y(0), Y(2.4));
    // the front wall
    const O = 3.0;
    cb.box(breeze, F, -0.5, L + 0.5, O, O + 0.2, Y(-0.3), Y(0.8));
    for (let s = -0.5; s <= L + 0.6; s += (L + 1) / 4) cb.box(peach, F, s - 0.25, s + 0.25, O - 0.05, O + 0.25, Y(-0.3), Y(1.0));
    cb.box(paintMat('#f2e6d8', 0.7, 0), F, -0.5, L + 0.5, O - 0.03, O + 0.23, Y(0.8), Y(0.9));
    for (let s = -0.4; s < L + 0.5; s += 0.12) cb.box(green, F, s, s + 0.015, O + 0.09, O + 0.11, Y(0.9), Y(2.0));
    for (let s = -0.4; s < L + 0.5; s += 2.5) cb.box(green, F, s, s + 0.05, O + 0.07, O + 0.12, Y(0.9), Y(2.05));
    cb.solid(F, -0.5, L + 0.5, O, O + 0.2, Y(0), Y(2.0));
  }
  // ---- 511 ----
  {
    const { F, L } = fr([-1562.6, 187.3], [-1571.8, 187.6], R511), g = cb.base(R511), Y = (v: number) => g + v, G = 3.1, H = 6.0;
    const tile = tex(64, 64, (x) => { x.fillStyle = '#2f4a20'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) for (let j = 0; j < 64; j += 8) { x.fillStyle = ['#4e6e2a', '#5a7a30', '#466624'][(i + j * 3) % 3]; x.fillRect(i + 1, j + 1, 6, 6); } }, cb, 0.5);
    cb.mass(paintMat('#4e6e2a', 0.9, 0), R511, Y(-0.5), Y(H));
    cb.box(tile, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(white, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.2), Y(H));
    cb.box(paintMat('#cfcfcf', 0.6, 0), F, 0, L, 0, 0.04, Y(-0.3), Y(0.4));
    cb.box(white, F, -0.1, L + 0.1, 0, 1.0, Y(G - 0.35), Y(G));
    const iron = paintMat('#2a2b2c', 0.5, 0.4);
    cb.box(iron, F, -0.1, L + 0.1, 0.92, 0.96, Y(G + 0.95), Y(G + 1.0));
    for (let s = -0.05; s < L + 0.1; s += 0.13) cb.box(iron, F, s, s + 0.02, 0.93, 0.95, Y(G), Y(G + 0.95));
    for (let s = 0.4; s < L; s += 0.8) cb.geo(iron, new THREE.TorusGeometry(0.15, 0.015, 4, 12), F, s, 0.94, Y(G + 0.5));
    roller(F, L * 0.25, 1.2, 0.8, 2.3, Y); roller(F, L * 0.58, 1.2, 0.8, 2.3, Y);
    roller(F, L * 0.25, 1.1, G + 0.3, G + 2.2, Y); roller(F, L * 0.62, 1.1, G + 0.3, G + 2.2, Y);
    const d = L * 0.88; cb.box(white, F, d - 0.55, d + 0.55, 0, 0.06, Y(0), Y(2.5));
    cb.box(gl, F, d - 0.4, d + 0.4, 0.06, 0.07, Y(1.0), Y(2.3)); for (let y = 1.0; y < 2.3; y += 0.32) cb.box(white, F, d - 0.4, d + 0.4, 0.07, 0.09, Y(y), Y(y + 0.04)); cb.box(white, F, d - 0.02, d + 0.02, 0.07, 0.09, Y(1.0), Y(2.3));
  }
  // ---- 518 ----
  {
    const { F, L } = fr([-1237.5, 267.4], [-1229.9, 266.4], R518), g = cb.base(R518), Y = (v: number) => g + v, H = 3.3, P2 = 4.3;
    const azul = tex(64, 64, (x) => { x.fillStyle = '#e2e4b4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#7aa04a'; x.lineWidth = 2; for (let i = 0; i <= 64; i += 32) for (let j = 0; j <= 64; j += 32) { x.beginPath(); x.arc(i, j, 12, 0, 7); x.stroke(); } x.fillStyle = '#ece8c8'; for (let i = 16; i < 64; i += 32) for (let j = 16; j < 64; j += 32) { x.beginPath(); x.arc(i, j, 6, 0, 7); x.fill(); } x.strokeStyle = '#9aa45a'; x.lineWidth = 1; for (let i = 0; i <= 64; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }, cb, 0.25);
    const mint = paintMat('#a8dcc8', 0.7, 0);
    cb.mass(paintMat('#c8cc7a', 0.9, 0), R518, Y(-0.5), Y(P2));
    cb.box(azul, F, 0, L, -0.02, 0.02, Y(0.8), Y(H));
    cb.box(paintMat('#5d6468', 0.35, 0.1), F, 0, L, 0, 0.03, Y(-0.3), Y(0.8));
    cb.box(mint, F, -0.05, L + 0.05, 0, 0.1, Y(H), Y(P2));
    cb.box(white, F, -0.05, L + 0.05, 0, 0.18, Y(P2 - 0.08), Y(P2 + 0.05));
    for (const s of [L * 0.2, L * 0.5, L * 0.8]) cb.box(breeze, F, s - 0.5, s + 0.5, 0.1, 0.12, Y(H + 0.3), Y(H + 0.75));
    roller(F, L * 0.25, 1.2, 1.0, 2.3, Y); roller(F, L * 0.85, 0.9, 1.1, 2.3, Y);
    const d = L * 0.58; cb.box(white, F, d - 0.5, d + 0.5, 0, 0.06, Y(0), Y(2.5)); cb.box(gl, F, d - 0.35, d + 0.35, 0.06, 0.07, Y(1.2), Y(2.3));
  }
}

const mod: RefModule = { name: 'salgueiro-tiled-trio', ids: [1293419509, 1293419511, 1293419518], build };
export default mod;

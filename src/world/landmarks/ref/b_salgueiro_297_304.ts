// Avenida Fernando Salgueiro Maia: two houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296297 (west front): a tall single-storey house faced in brown-and-cream chequered tiles, three white
//    vent panels high up, a terracotta tiled eave; white roller shutters and a glazed door; a white-tiled front wall
//    with a little white gate (nº 25).
//  - OSM 1300296304 (south front): white, the windows and door in deep blue frames, a blue band under a parapet of white
//    breeze blocks; white louvred shutters, a white door; a low white wall with a blue pier at the gate.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R297: P[] = [[-1468.0, 224.4], [-1467.0, 224.4], [-1459.0, 224.0], [-1458.6, 231.6], [-1467.6, 232.1]];
const R304: P[] = [[-1629.6, 174.8], [-1628.8, 178.9], [-1625.2, 178.2], [-1624.3, 181.9], [-1623.5, 186.6], [-1632.0, 188.2], [-1634.4, 175.7]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function tex(cb: CB, scale: number, draw: (x: CanvasRenderingContext2D) => void) {
  const t = textTex(64, 64, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }); cb.b.setUV(m, scale); return m;
}

function build(cb: CB) {
  const white = paintMat('#f6f5f0', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0);
  const roll = (F: ReturnType<typeof front>['F'], s: number, w: number, y0: number, y1: number, Y: (v: number) => number, frame: THREE.Material = white) => {
    cb.box(frame, F, s - w / 2 - 0.15, s + w / 2 + 0.15, 0, 0.05, Y(y0 - 0.15), Y(y1 + 0.15));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.05, 0.08, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, 0.08, 0.09, Y(y), Y(y + 0.03));
  };
  // ---- 297 ----
  {
    const { F, L } = fr([-1467.6, 232.1], [-1468.0, 224.4], R297), g = cb.base(R297), Y = (v: number) => g + v, H = 5.0;
    const chk = tex(cb, 0.7, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#e6cfa4' : '#b07e4c'; x.fillRect(i * 16, j * 16, 16, 16); } });
    const wtile = tex(cb, 0.5, (x) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d0d0cc'; x.lineWidth = 1; for (let i = 0; i <= 64; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } });
    cb.mass(paintMat('#c9a878', 0.9, 0), R297, Y(-0.5), Y(H));
    cb.box(chk, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H - 0.3));
    cb.box(paintMat('#e8b48a', 0.8, 0), F, -0.03, L + 0.03, 0, 0.08, Y(H - 0.3), Y(H));
    rangeRoof(cb, F, L, 8.0, Y(H), 1.4, 0.35);
    for (const s of [L * 0.15, L * 0.45, L * 0.78]) cb.box(white, F, s - 0.55, s + 0.55, 0.02, 0.05, Y(3.6), Y(4.0));
    roll(F, L * 0.15, 0.9, 0.9, 1.9, Y); roll(F, L * 0.72, 1.1, 0.9, 1.9, Y);
    const d = L * 0.42; cb.box(white, F, d - 0.5, d + 0.5, 0, 0.05, Y(0), Y(2.3)); cb.box(gl, F, d - 0.35, d + 0.35, 0.05, 0.06, Y(0.9), Y(2.15)); cb.box(paintMat('#3a3c3e', 0.6, 0), F, d - 0.02, d + 0.02, 0.06, 0.07, Y(0.9), Y(2.15));
    const O = 1.6;
    cb.box(wtile, F, -0.5, L + 0.5, O, O + 0.2, Y(-0.3), Y(1.1));
    cb.box(wtile, F, d - 0.9, d - 0.6, O - 0.05, O + 0.25, Y(-0.3), Y(1.5)); cb.box(wtile, F, d + 0.6, d + 0.9, O - 0.05, O + 0.25, Y(-0.3), Y(1.5));
    cb.box(paintMat('#f4f4f0', 0.4, 0.2), F, d - 0.6, d + 0.6, O + 0.08, O + 0.12, Y(0), Y(1.3));
    cb.solid(F, -0.5, L + 0.5, O, O + 0.2, Y(0), Y(1.1));
  }
  // ---- 304 ----
  {
    const { F, L } = fr([-1632.0, 188.2], [-1623.5, 186.6], R304), g = cb.base(R304), Y = (v: number) => g + v, H = 3.4, P2 = 4.1;
    const blue = paintMat('#5a86d8', 0.6, 0);
    const breeze = new THREE.MeshStandardMaterial({ roughness: 0.8, map: textTex(64, 32, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#5a5a56'; for (let i = 0; i < 64; i += 16) { x.fillRect(i + 3, 6, 4, 8); x.fillRect(i + 9, 6, 4, 8); x.fillRect(i + 3, 18, 4, 8); x.fillRect(i + 9, 18, 4, 8); } }) });
    (breeze.map as THREE.Texture).wrapS = (breeze.map as THREE.Texture).wrapT = THREE.RepeatWrapping; cb.b.setUV(breeze, 0.4);
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R304, Y(-0.5), Y(P2));
    cb.box(mats.plaster('#f6f5f0'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(P2));
    cb.box(blue, F, -0.02, L + 0.02, 0, 0.05, Y(H - 0.2), Y(H - 0.05));
    cb.box(breeze, F, 0.1, L - 0.1, 0.01, 0.05, Y(H + 0.15), Y(P2 - 0.15));
    cb.box(white, F, -0.05, L + 0.05, 0, 0.12, Y(P2 - 0.1), Y(P2 + 0.03));
    const win = (s: number) => { roll(F, s, 1.2, 0.9, 2.2, Y, blue); };
    win(L * 0.2); win(L * 0.85);
    const d = L * 0.5; cb.box(blue, F, d - 0.6, d + 0.6, 0, 0.04, Y(0), Y(2.6)); cb.box(white, F, d - 0.42, d + 0.42, 0.04, 0.07, Y(0), Y(2.4)); cb.box(gl, F, d - 0.2, d + 0.2, 0.07, 0.08, Y(1.9), Y(2.25));
    const O = 1.4;
    cb.box(white, F, -0.3, L + 0.3, O, O + 0.2, Y(-0.3), Y(0.8));
    cb.box(blue, F, d - 1.2, d - 0.6, O - 0.05, O + 0.25, Y(-0.3), Y(1.1)); cb.box(blue, F, d + 0.6, d + 1.0, O - 0.05, O + 0.25, Y(-0.3), Y(1.1));
    for (const y of [0.85, 1.05]) cb.box(paintMat('#c9ccd0', 0.4, 0.4), F, -0.3, L + 0.3, O + 0.08, O + 0.12, Y(y), Y(y + 0.04));
    cb.solid(F, -0.3, L + 0.3, O, O + 0.2, Y(0), Y(1.1));
  }
}

const mod: RefModule = { name: 'salgueiro-297-304', ids: [1300296297, 1300296304], build };
export default mod;

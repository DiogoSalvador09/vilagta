// Avenida Fernando Salgueiro Maia: the row of modern two-storey townhouses OSM 1293419510 / 395 / 428 / 519 / 438
// (south fronts), from Ricardo's photo folder (Street View 2026-05). White render; on the first floor of each house a
// deep projecting box frame clad in navy-blue glazed tiles, open at the front over a recessed balcony with a navy rail
// and pergola slats across its top; beside it a window with a white roller shutter; on the ground floor dark-framed
// glazed doors; a raised front terrace up a few steps, behind a low white wall with navy horizontal rails.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const LOTS: { id: number; ring: P[] }[] = [
  { id: 1293419510, ring: [[-1531.6, 204.4], [-1524.8, 205.1], [-1526.2, 218.2], [-1532.9, 217.5]] },
  { id: 1293419395, ring: [[-1538.8, 203.7], [-1531.6, 204.4], [-1532.9, 217.5], [-1540.3, 216.7]] },
  { id: 1293419428, ring: [[-1546.7, 202.9], [-1538.8, 203.7], [-1540.3, 216.7], [-1548.2, 215.9]] },
  { id: 1293419519, ring: [[-1553.6, 202.2], [-1546.7, 202.9], [-1548.2, 215.9], [-1555.3, 215.2]] },
  { id: 1293419438, ring: [[-1561.6, 201.3], [-1553.6, 202.2], [-1555.3, 215.2], [-1563.1, 214.3]] },
  { id: 1293419503, ring: [[-1502.0, 207.1], [-1509.3, 206.4], [-1510.7, 220.3], [-1503.5, 221.0]] },          // the same design, alone further east
];
const G = 3.2, H = 6.8;

function build(cb: CB) {
  const tileT = textTex(64, 64, (x) => { x.fillStyle = '#18244f'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#34416e'; x.lineWidth = 1; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
  const tile = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.45, metalness: 0 }); cb.b.setUV(tile, 0.6);
  const white = paintMat('#f6f6f3', 0.8, 0), navy = paintMat('#1f2e66', 0.4, 0.3), gl = glassMat(), dk = paintMat('#2e3134', 0.5, 0.3), shut = paintMat('#ecece8', 0.5, 0);
  LOTS.forEach((lot, i) => {
    const a = lot.ring[3], b = lot.ring[2];
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(a, b, lot.ring)); } catch { ({ F, L } = front(b, a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    const flip = i % 2 === 1, S = (e: number) => (flip ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#f6f6f3', 0.9, 0), lot.ring, Y(-0.5), Y(H));
    box(white, 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#ecece8', 0.8, 0), -0.03, L + 0.03, -0.03, 0.12, Y(0) - Y(0) + H - 0.1, H + 0.08);
    // the tiled box frame on the first floor
    const f0 = 0.2, f1 = L * 0.58, T = 0.3, D = 1.0;
    box(tile, f0, f0 + T, 0, D, G - 0.1, H + 0.2); box(tile, f1 - T, f1, 0, D, G - 0.1, H + 0.2);
    box(tile, f0, f1, 0, D, H - 0.1, H + 0.2); box(tile, f0, f1, 0, D, G - 0.3, G - 0.05);
    for (let e = f0 + T + 0.1; e < f1 - T; e += 0.3) box(white, e, e + 0.06, 0.1, D - 0.1, H - 0.25, H - 0.1);
    box(gl, f0 + T + 0.2, f1 - T - 0.2, 0, 0.02, G + 0.1, H - 0.5); box(dk, f0 + T + 0.15, f1 - T - 0.15, 0, 0.03, H - 0.55, H - 0.45);
    box(navy, f0 + T, f1 - T, D - 0.1, D - 0.05, G + 0.9, G + 0.95); for (let e = f0 + T + 0.1; e < f1 - T; e += 0.9) box(navy, e, e + 0.04, D - 0.1, D - 0.06, G - 0.05, G + 0.9);
    // the window beside it
    const w = (f1 + L) / 2; box(gl, w - 0.6, w + 0.6, 0, 0.02, G + 0.8, G + 2.6); box(shut, w - 0.6, w + 0.6, 0.01, 0.04, G + 2.0, G + 2.6); box(white, w - 0.66, w + 0.66, 0, 0.07, G + 0.72, G + 0.8);
    // ground floor: glazed doors on a raised terrace
    box(white, 0, L, 0, 3.0, -0.3, 0.6);
    box(gl, 0.9, 3.3, 0, 0.02, 0.6, G - 0.3); for (const e of [0.9, 2.1, 3.3]) box(dk, e - 0.05, e + 0.05, 0, 0.04, 0.6, G - 0.3); box(dk, 0.85, 3.35, 0, 0.04, G - 0.35, G - 0.25);
    box(gl, L - 2.2, L - 0.8, 0, 0.02, 1.4, G - 0.5); box(dk, L - 2.25, L - 0.75, 0, 0.04, G - 0.55, G - 0.45);
    for (let k = 0; k < 3; k++) box(paintMat('#e9e9e4', 0.8, 0), 3.7, 4.9, 3.0 + k * 0.3, 3.3 + k * 0.3, -0.3, 0.6 - k * 0.2);
    // the front wall with its navy rails
    box(white, 0, 3.6, 3.0, 3.2, -0.3, 1.0); box(white, 5.0, L, 3.0, 3.2, -0.3, 1.0);
    for (const y of [1.2, 1.45]) { box(navy, 0, 3.6, 3.07, 3.13, y, y + 0.05); box(navy, 5.0, L, 3.07, 3.13, y, y + 0.05); }
    cb.solid(F, 0, L, 0, 3.2, Y(0), Y(0.6));
  });
}

const mod: RefModule = { name: 'salgueiro-blue-frames', ids: LOTS.map((l) => l.id), build };
export default mod;

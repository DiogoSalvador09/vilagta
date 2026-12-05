// Rua Dr. Sousa Martins, from Ricardo's photo folder (Street View 2026-05).
//  - OSM 285193129 (east front): two storeys; white render over a grey stone dado; on the ground floor a window with
//    grey louvred shutters folded open; upstairs a glass-balustraded balcony; at the north end the guest-house door under
//    a little white canopy with the "Quartos · Rooms · Chambres" sign.
//  - OSM 285193137 (east front): a white single-storey house under a red-tiled eave: stone-framed windows with white
//    roller shutters and a stone-framed glazed door.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R129: P[] = [[2.5, 247.2], [4.6, 254.8], [-4.7, 257.2], [-6.7, 249.6]];
const R137: P[] = [[7.5, 266.7], [9.3, 273.1], [1.8, 275.0], [1.2, 272.3], [3.7, 271.6], [2.8, 268.0]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function face(cb: CB, a: P, b: P, r: P[], g: number) {
  const { F, L } = fr(a, b, r);
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, g + y0, g + y1); };
  return { F, L, S, box };
}

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0), stone = paintMat('#d8d0bc', 0.7, 0);
  const grey = paintMat('#8a8c8a', 0.6, 0);
  // ---- 129 ----
  {
    const g = cb.base(R129), { F, L, S, box } = face(cb, [2.5, 247.2], [4.6, 254.8], R129, g), H = 6.4;
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R129, g - 0.5, g + H);
    box(mats.plaster('#f6f6f2'), 0, L, -0.02, 0.02, -0.3, H);
    box(grey, 0, L, 0, 0.05, -0.3, 0.5);
    box(paintMat('#d8d4cc', 0.8, 0), 0, L * 0.6, 0, 0.12, 3.0, 3.15);
    const louv = paintMat('#6a8090', 0.5, 0.2);
    box(wp, 1.4, 3.6, 0, 0.08, 0.9, 2.3); box(gl, 1.6, 3.4, 0.06, 0.09, 1.0, 2.2); box(shut, 1.6, 3.4, 0.08, 0.1, 1.6, 2.2);
    for (const [a, b] of [[0.6, 1.4], [3.6, 4.4]]) { box(louv, a, b, 0.08, 0.12, 0.95, 2.3); for (let y = 1.0; y < 2.3; y += 0.1) box(paintMat('#4e6270', 0.5, 0.2), a, b, 0.12, 0.13, y, y + 0.03); }
    // the glass balcony upstairs
    box(wp, 0, L * 0.6, 0, 1.0, 3.1, 3.3); cb.solid(F, Math.min(S(0), S(L * 0.6)), Math.max(S(0), S(L * 0.6)), 0, 1.0, g + 3.1, g + 4.3);
    box(paintMat('#9ab8c0', 0.1, 0.2), 0.05, L * 0.6 - 0.05, 0.92, 0.96, 3.3, 4.3);
    box(gl, 1.0, L * 0.6 - 0.6, 0.02, 0.05, 3.4, 5.6);
    // the guest-house door and sign at the right
    box(stone, L - 1.6, L - 0.3, 0, 0.07, -0.3, 2.6); box(wp, L - 1.45, L - 0.45, 0.05, 0.09, 0, 2.45); box(gl, L - 1.35, L - 0.55, 0.09, 0.11, 0.9, 2.3);
    box(wp, L - 1.9, L - 0.1, 0, 0.8, 2.7, 2.85);
    const sg = new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(384, 48, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 384, 48); x.fillStyle = '#3a3a3a'; x.font = '26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Quartos - Rooms - Chambres', 192, 26); }) });
    cb.b.setUV(sg, 1, true);
    const [sx, sz] = F.W(S(L - 1.0), 0.82); cb.b.add(sg, new THREE.BoxGeometry(1.8, 0.24, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, g + 2.78, sz));
    box(gl, L - 1.4, L - 0.6, 0.02, 0.05, 4.0, 5.4); box(wp, L - 1.5, L - 0.5, 0.02, 0.07, 3.9, 4.0);
    box(wp, -0.05, L + 0.05, 0, 0.12, H - 0.15, H);
  }
  // ---- 137 ----
  {
    const g = cb.base(R137), { F, L, box } = face(cb, [7.5, 266.7], [9.3, 273.1], R137, g), H = 3.6;
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R137, g - 0.5, g + H);
    box(mats.plaster('#f6f6f2'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#b8b4aa', 0.8, 0), 0, L, 0, 0.04, -0.3, 0.3);
    const roofT = tileMat('#b9705a') as THREE.Material;
    cb.box(roofT, F, -0.1, L + 0.1, -1.0, 0.35, g + H, g + H + 0.35);
    box(wp, 0, L, 0, 0.3, H - 0.2, H);
    for (const [c, w, y0, y1] of [[1.0, 0.8, 0.9, 2.1], [L - 1.4, 1.5, 0.8, 2.3]] as [number, number, number, number][]) { box(stone, c - w / 2 - 0.15, c + w / 2 + 0.15, 0, 0.08, y0 - 0.15, y1 + 0.15); box(gl, c - w / 2, c + w / 2, 0.06, 0.09, y0, y1); box(shut, c - w / 2, c + w / 2, 0.08, 0.1, y0 + 0.2, y1); }
    box(stone, 2.3, 3.5, 0, 0.08, 0, 2.5); box(wp, 2.45, 3.35, 0.06, 0.1, 0, 2.35); box(gl, 2.6, 3.2, 0.1, 0.12, 1.0, 2.2);
  }
}

const mod: RefModule = { name: 'sousa-martins-quartos', ids: [285193129, 285193137], build };
export default mod;

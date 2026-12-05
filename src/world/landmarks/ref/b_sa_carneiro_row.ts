// Rua Francisco Sá Carneiro, from Ricardo's photo folder (Street View 2026-05).
//  - The white four-storey blocks OSM 263129372, 263129374, 263129376, 263129377 (south and west fronts): white render
//    over a cream marble dado; pale-green pilaster strips between the stair bays; balconies on white slabs with dark-green
//    X-pattern railings, green louvred panels and a few striped awnings; ground-floor windows with low green grilles; the
//    glazed stair doors under small canopies. On 263129374 a round bay tower rises from the first floor; at the east end
//    of 263129377 the black "hat" shop window.
//  - OSM 686639725 (east front): a tall white hall with a parapet; a row of round-arched windows with red frames under
//    stone hoods along the upper half, thin red pilaster lines between them.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Blk = { id: number; a: P; b: P; ring: P[]; bay?: number; hat?: boolean; qw?: boolean };
const BLKS: Blk[] = [
  { id: 263129374, a: [-487.6, 271.4], b: [-482.3, 289.9], ring: [[-475.4, 268.0], [-473.9, 273.2], [-470.2, 286.6], [-482.3, 289.9], [-487.6, 271.4]], bay: 0.55 },
  { id: 263129376, a: [-470.2, 286.6], b: [-455.5, 282.5], ring: [[-473.9, 273.2], [-459.3, 269.0], [-455.5, 282.5], [-470.2, 286.6]] },
  { id: 263129377, a: [-455.5, 282.5], b: [-441.0, 278.7], ring: [[-459.3, 269.0], [-444.8, 265.2], [-441.0, 278.7], [-455.5, 282.5]], hat: true },
  { id: 263129375, a: [-433.2, 256.5], b: [-427.9, 275.0], ring: [[-446.3, 260.2], [-433.2, 256.5], [-427.9, 275.0], [-441.0, 278.7], [-444.8, 265.2]], bay: 0.5, qw: true },
  { id: 263129372, a: [-535.9, 305.6], b: [-492.8, 293.6], ring: [[-496.5, 280.2], [-492.8, 293.6], [-535.9, 305.6], [-539.7, 292.2]] },
];
const R725: P[] = [[-422.4, 322.9], [-413.6, 355.4], [-431.4, 359.6], [-439.9, 327.4]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function face(cb: CB, a: P, b: P, r: P[], g: number) {
  const { F, L } = fr(a, b, r);
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, g + y0, g + y1); };
  const solid = (e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), o0, o1, g + y0, g + y1);
  return { F, L, S, box, solid };
}

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0), green = paintMat('#2f5e4c', 0.5, 0.3);
  const pale = paintMat('#b8d8b0', 0.8, 0), marble = paintMat('#e6dccb', 0.3, 0.05);
  const G = 3.0, FL = 2.8, NF = 3, H = G + NF * FL + 0.4;
  for (const k of BLKS) {
    const g = cb.base(k.ring), f = face(cb, k.a, k.b, k.ring, g), { F, L, S, box, solid } = f;
    cb.mass(paintMat('#f2f2ee', 0.9, 0), k.ring, g - 0.5, g + H);
    box(mats.plaster('#f6f6f2'), 0, L, -0.02, 0.02, -0.3, H);
    box(marble, 0, L, 0, 0.05, -0.3, 0.7);
    box(wp, -0.05, L + 0.05, 0, 0.2, H - 0.2, H);
    const unit = 14.5, nU = Math.max(1, Math.round(L / unit)), U = L / nU;
    for (let u = 0; u < nU; u++) {
      const e0 = u * U, st = e0 + U * 0.42;                  // the stair bay
      box(pale, e0 + 0.05, e0 + 0.35, 0, 0.06, 0.7, H - 0.2);
      // stair door and its canopy, the stair windows above
      box(wp, st - 0.7, st + 0.7, 0.04, 0.08, 0, 2.5); box(gl, st - 0.55, st + 0.55, 0.08, 0.1, 0.15, 2.35);
      box(wp, st - 0.9, st + 0.9, 0, 0.6, 2.6, 2.75);
      for (let j = 0; j < NF; j++) box(gl, st - 0.25, st + 0.25, 0.02, 0.05, G + j * FL + 1.0, G + j * FL + 1.8);
      // ground windows with low grilles
      for (const c of [e0 + U * 0.15, e0 + U * 0.68, e0 + U * 0.87]) {
        if (k.hat && u === nU - 1 && c > e0 + U * 0.8) continue;
        if (k.qw && c < 5.2) continue;
        box(gl, c - 0.7, c + 0.7, 0.02, 0.05, 1.0, 2.2); box(shut, c - 0.7, c + 0.7, 0.04, 0.07, 1.5, 2.2);
        box(green, c - 0.75, c + 0.75, 0.06, 0.1, 0.95, 1.4); for (let r = c - 0.7; r < c + 0.75; r += 0.15) box(green, r, r + 0.02, 0.07, 0.09, 1.0, 1.4);
      }
      // upper floors: balconies either side of the stair
      for (let j = 0; j < NF; j++) {
        const y0 = G + j * FL;
        for (const [b0, b1, flip] of [[e0 + 0.6, st - 1.0, 0], [st + 1.0, e0 + U - 0.4, 1]] as [number, number, number][]) {
          box(wp, b0, b1, 0, 1.1, y0 - 0.12, y0 + 0.1); solid(b0, b1, 0, 1.1, y0 - 0.12, y0 + 1.0);
          const n = Math.max(1, Math.round((b1 - b0) / 1.4)), w = (b1 - b0) / n;
          for (let q = 0; q < n; q++) {
            const [x, z] = F.W(S(b0 + (q + 0.5) * w), 1.05), d = Math.hypot(w, 0.8), a = Math.atan2(0.8, w);
            for (const sg of [1, -1]) cb.b.add(green, new THREE.BoxGeometry(d, 0.04, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationZ(sg * a)).setPosition(x, g + y0 + 0.52, z));
            box(green, b0 + q * w, b0 + q * w + 0.04, 1.03, 1.07, y0 + 0.08, y0 + 0.95);
          }
          box(green, b0, b1, 1.03, 1.08, y0 + 0.92, y0 + 0.98);
          const c = (b0 + b1) / 2; box(gl, c - 0.8, c + 0.8, 0.02, 0.05, y0 + 0.2, y0 + 2.2); box(shut, c - 0.8, c + 0.8, 0.04, 0.07, y0 + 1.3, y0 + 2.2);
          if ((j + u + flip) % 2 === 0) box(green, flip ? b1 - 0.7 : b0, flip ? b1 : b0 + 0.7, 0.02, 0.06, y0 + 0.2, y0 + 2.2);
        }
      }
    }
    if (k.bay !== undefined) {
      const [x, z] = F.W(S(L * k.bay), 0.4);
      cb.b.add(paintMat('#f6f6f2', 0.8, 0), new THREE.CylinderGeometry(1.4, 1.4, H - G - 0.4, 20), new THREE.Matrix4().setPosition(x, g + (H + G - 0.4) / 2, z));
      for (let j = 0; j < NF; j++) cb.b.add(gl, new THREE.CylinderGeometry(1.42, 1.42, 1.0, 20, 1, true, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot + Math.PI / 2).setPosition(x, g + G + j * FL + 1.6, z));
    }
    if (k.qw) {
      // the QWERTY shop at the south corner: a dark fascia with the white logo over a wide shop window
      box(gl, 0.4, 4.6, 0.02, 0.06, 0.15, 2.45); box(paintMat('#3a3c3f', 0.5, 0.3), 0.3, 4.7, 0.02, 0.08, 0.05, 0.15);
      for (const e of [0.4, 2.5, 4.6]) box(paintMat('#3a3c3f', 0.5, 0.3), e - 0.04, e + 0.04, 0.02, 0.08, 0.15, 2.45);
      const m = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(512, 80, (x) => { x.fillStyle = '#2e3033'; x.fillRect(0, 0, 512, 80); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(112, 18, 40, 40); x.fillStyle = '#fff'; x.fillRect(124, 30, 16, 16); x.font = 'bold 44px Arial'; x.textBaseline = 'middle'; x.fillText('QWERTY', 168, 40); x.font = '13px Arial'; x.fillText('', 0, 0); }) });
      cb.b.setUV(m, 1, true);
      const [x, z] = F.W(S(2.5), 0.12); cb.b.add(m, new THREE.BoxGeometry(4.6, 0.6, 0.12), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(S(1) > S(0) ? 1 : -1, 1, 1)).setPosition(x, g + 2.75, z));
      box(paintMat('#2f5e4c', 0.5, 0.3), -0.02, 0.3, 0, 0.08, 0, G - 0.1);
    }
    if (k.hat) {
      box(paintMat('#1a1a1c', 0.3, 0.2), L - 2.6, L - 0.3, 0.02, 0.06, 0, 2.5);
      const m = new THREE.MeshStandardMaterial({ roughness: 0.4, map: textTex(128, 64, (x) => { x.fillStyle = '#1a1a1c'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); x.ellipse(64, 30, 40, 18, 0, 0, 7); x.stroke(); x.fillStyle = '#ffffff'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('hat', 64, 32); }) });
      cb.b.setUV(m, 1, true);
      const [x, z] = F.W(S(L - 1.45), 0.07); cb.b.add(m, new THREE.BoxGeometry(1.1, 0.55, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, g + 2.0, z));
      box(paintMat('#e8c020', 0.5, 0), L - 2.9, L - 2.7, 0.02, 0.08, 2.4, 2.7);
    }
  }
  // ---- 725: the hall ----
  {
    const g = cb.base(R725), { F, L, S, box } = face(cb, [-422.4, 322.9], [-413.6, 355.4], R725, g), H = 9.0;
    const red = paintMat('#b84a38', 0.6, 0), stone = paintMat('#d8d0c0', 0.7, 0);
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R725, g - 0.5, g + H);
    box(mats.plaster('#f4f4f0'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#d8d8d4', 0.8, 0), 0, L, 0, 0.05, -0.3, 0.5);
    box(wp, -0.05, L + 0.05, 0, 0.25, H - 0.4, H);
    box(stone, 0, L, 0, 0.1, 3.4, 3.55);
    const n = Math.round(L / 2.9), w = L / n;
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w;
      box(red, i * w - 0.04, i * w + 0.04, 0, 0.05, 0.5, H - 0.4);
      box(red, c - 0.6, c + 0.6, 0.02, 0.06, 4.4, 6.4); box(gl, c - 0.5, c + 0.5, 0.06, 0.08, 4.5, 6.4);
      for (let y = 4.9; y < 6.4; y += 0.45) box(red, c - 0.5, c + 0.5, 0.07, 0.09, y, y + 0.03);
      box(red, c - 0.02, c + 0.02, 0.07, 0.09, 4.5, 6.4);
      const [x, z] = F.W(S(c), 0.05);
      cb.b.add(red, new THREE.CylinderGeometry(0.6, 0.6, 0.06, 16, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(x, g + 6.4, z));
      cb.b.add(stone, new THREE.CylinderGeometry(0.78, 0.78, 0.1, 16, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(x, g + 6.4, z));
      box(stone, c - 0.78, c + 0.78, 0, 0.08, 4.2, 4.35);
    }
  }
}

const mod: RefModule = { name: 'sa-carneiro-row', ids: [...BLKS.map((b) => b.id), 686639725], build };
export default mod;

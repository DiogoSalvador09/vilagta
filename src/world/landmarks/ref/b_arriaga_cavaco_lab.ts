// From Ricardo's photo folder (Street View 2026-05).
//  - OSM 377956942, Rua Doutor Manuel d'Arriaga: the Joaquim Chaves Saúde clinical-analysis lab on the ground floor of a
//    three-storey house; the lab's glazed front with the yellow "JOAQUIM CHAVES SAÚDE · Análises Clínicas" fascia on the
//    left, white tiling and a narrow window on the right; above, cream render, white balcony slabs with green iron
//    railings and white roller shutters.
//  - OSM 1300296377, Rua Domiciliano Cavém: an orange-yellow house over a grey marble dado; a green panelled door, a
//    green roller shutter and a white sectional garage door; a white-railed balcony across the whole upper floor with
//    green-shuttered windows.
//  - OSM 374435956, Rua Domiciliano Cavém: a pink three-storey block; red-framed entrance doors in the middle with white
//    roller shutters either side; upper floors with grey balcony slabs and red railings.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R942: P[] = [[-437.4, -31.4], [-440.3, -30.7], [-442.7, -40.6], [-433.0, -43.0], [-430.5, -33.1]];
const R377: P[] = [[-1079.5, 187.6], [-1078.9, 195.6], [-1088.5, 196.3], [-1089.1, 188.2], [-1084.5, 187.9]];
const R956: P[] = [[-1060.2, 117.4], [-1041.4, 109.8], [-1038.2, 117.7], [-1057.1, 125.5]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function face(cb: CB, a: P, b: P, r: P[], g: number) {
  const { F, L } = fr(a, b, r);
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, g + y0, g + y1); };
  const rail = (m: THREE.Material, e0: number, e1: number, o: number, y0: number, y1: number, step = 0.12) => { box(m, e0, e1, o - 0.03, o + 0.03, y1 - 0.05, y1); box(m, e0, e1, o - 0.02, o + 0.02, y0, y0 + 0.04); for (let r = e0; r <= e1; r += step) box(m, r, r + 0.02, o - 0.01, o + 0.01, y0, y1); };
  return { F, L, S, box, rail };
}

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0);
  // ---- 942 ----
  {
    const g = cb.base(R942), { F, L, S, box, rail } = face(cb, [-433.0, -43.0], [-430.5, -33.1], R942, g), G = 3.3, FL = 2.9, H = G + 2 * FL + 0.4;
    const green = paintMat('#2c5a4a', 0.5, 0.3);
    cb.mass(paintMat('#f2ead8', 0.9, 0), R942, g - 0.5, g + H);
    box(mats.plaster('#f4ecd8'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#e8e6e0', 0.4, 0.05), 0, L, 0, 0.04, -0.3, G - 0.1);
    box(wp, -0.05, L + 0.05, 0, 0.12, H - 0.15, H);
    // the lab front, viewer's left
    box(paintMat('#d8d8d4', 0.4, 0.3), 0.3, 5.6, 0.04, 0.06, 0, 2.6);
    box(gl, 0.4, 5.5, 0.06, 0.08, 0.1, 2.5);
    for (const e of [0.4, 2.0, 3.6, 5.5]) box(wp, e - 0.04, e + 0.04, 0.06, 0.1, 0.1, 2.5);
    const fas = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(512, 96, (x) => {
      x.fillStyle = '#f2b51c'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#5a3a1a';
      x.font = 'bold 18px Arial'; x.fillText('JOAQUIM', 12, 36); x.fillText('CHAVES', 12, 56); x.font = '14px Arial'; x.fillText('SAÚDE', 12, 76);
      x.fillStyle = '#ffffff'; x.font = 'bold 50px Arial'; x.textBaseline = 'middle'; x.fillText('Análises Clínicas', 120, 52);
    }) });
    cb.b.setUV(fas, 1, true);
    const [fx, fz] = F.W(S(3.2), 0.12);
    cb.b.add(fas, new THREE.BoxGeometry(3.6, 0.65, 0.06), new THREE.Matrix4().makeRotationY(F.rot).setPosition(fx, g + 2.85, fz));
    box(gl, 6.6, 7.4, 0.04, 0.07, 0.6, 2.4); box(wp, 7.9, 8.9, 0.04, 0.08, 0, 2.4);
    for (let f = 0; f < 2; f++) {
      const y0 = G + f * FL;
      for (const [e0, e1] of [[0.4, 4.4], [5.2, L - 0.3]]) {
        box(wp, e0, e1, 0, 0.9, y0 - 0.1, y0 + 0.12);
        cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), 0, 0.9, g + y0 - 0.1, g + y0 + 1.1);
        rail(green, e0, e1, 0.86, y0 + 0.12, y0 + 1.05, 0.1);
        for (const c of [e0 + (e1 - e0) * 0.3, e0 + (e1 - e0) * 0.72]) { box(gl, c - 0.6, c + 0.6, 0.02, 0.05, y0 + 0.2, y0 + 2.2); box(shut, c - 0.6, c + 0.6, 0.04, 0.07, y0 + 1.3, y0 + 2.2); }
      }
    }
  }
  // ---- 377 ----
  {
    const g = cb.base(R377), { F, L, S, box, rail } = face(cb, [-1079.5, 187.6], [-1078.9, 195.6], R377, g), G = 3.2, H = 6.2;
    const yel = mats.plaster('#f0ac34'), green = paintMat('#1f5a3a', 0.5, 0), marble = paintMat('#c4c4c0', 0.3, 0.05);
    cb.mass(paintMat('#efaa34', 0.9, 0), R377, g - 0.5, g + H);
    box(yel, 0, L, -0.02, 0.02, -0.3, H);
    box(marble, 0, L, 0, 0.05, -0.3, 0.7);
    box(wp, 0, L, 0, 0.1, G - 0.6, G - 0.45);
    box(wp, 0.3, 1.5, 0, 0.06, 0, 2.6); box(green, 0.4, 1.4, 0.05, 0.1, 0, 2.5);
    box(green, 2.1, 4.6, 0.03, 0.07, 0.4, 2.3); for (let y = 0.45; y < 2.3; y += 0.12) box(paintMat('#164a2e', 0.5, 0), 2.1, 4.6, 0.07, 0.08, y, y + 0.03);
    box(paintMat('#7a7c78', 0.5, 0), L - 3.3, L - 0.3, 0, 0.06, 0, 2.6); box(paintMat('#ebe9e2', 0.5, 0.1), L - 3.2, L - 0.4, 0.05, 0.09, 0, 2.5);
    for (let y = 0.5; y < 2.5; y += 0.5) box(paintMat('#d4d2cc', 0.5, 0), L - 3.2, L - 0.4, 0.09, 0.1, y, y + 0.02);
    box(wp, -0.1, L + 0.1, 0, 1.0, G - 0.15, G + 0.1);
    void S; cb.solid(F, 0, L, 0, 1.0, g + G - 0.15, g + G + 1.1);
    rail(wp, 0, L, 0.95, G + 0.1, G + 1.05);
    for (const c of [1.7, L - 2.2]) { box(green, c - 0.95, c - 0.45, 0.02, 0.06, G + 0.3, G + 2.4); box(green, c + 0.45, c + 0.95, 0.02, 0.06, G + 0.3, G + 2.4); box(wp, c - 0.45, c + 0.45, 0.01, 0.04, G + 0.3, G + 2.4); box(gl, c - 0.38, c + 0.38, 0.04, 0.06, G + 0.4, G + 2.3); }
    box(wp, -0.05, L + 0.05, 0, 0.12, H - 0.15, H);
  }
  // ---- 956 ----
  {
    const g = cb.base(R956), { F, L, S, box, rail } = face(cb, [-1060.2, 117.4], [-1041.4, 109.8], R956, g), G = 3.0, FL = 2.9, H = G + 2 * FL + 0.4;
    const red = paintMat('#c0302c', 0.5, 0.2), slab = paintMat('#dcd8d4', 0.8, 0);
    cb.mass(paintMat('#f2cfc4', 0.9, 0), R956, g - 0.5, g + H);
    box(mats.plaster('#f4d2c6'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#9aa0a8', 0.6, 0), 0, L, 0, 0.04, -0.3, 0.35);
    const c = L / 2;
    box(paintMat('#c8c8c4', 0.5, 0), c - 2.2, c + 2.2, 0, 0.05, 0, 2.8);
    for (const e of [c - 1.6, c + 0.9]) { box(red, e - 0.6, e + 0.6, 0.04, 0.08, 0, 2.5); box(gl, e - 0.45, e + 0.45, 0.07, 0.09, 0.15, 2.3); }
    for (const e of [1.5, 4.2, 6.6, L - 6.6, L - 4.2, L - 1.5]) { box(gl, e - 0.7, e + 0.7, 0.02, 0.05, 0.6, 2.4); box(shut, e - 0.7, e + 0.7, 0.04, 0.07, 1.3, 2.4); }
    for (let f = 0; f < 2; f++) {
      const y0 = G + f * FL;
      box(gl, c - 0.15, c + 0.15, 0.02, 0.05, y0 + 1.2, y0 + 1.6);
      for (const [e0, e1] of [[0, 3.6], [6.0, c - 0.8], [c + 0.8, L - 6.0], [L - 3.6, L]]) {
        box(slab, e0, e1, 0, 1.0, y0 - 0.15, y0 + 0.1);
        cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), 0, 1.0, g + y0 - 0.15, g + y0 + 1.0);
        box(slab, e0, e1, 0.92, 1.0, y0 + 0.1, y0 + 0.35);
        rail(red, e0 + 0.05, e1 - 0.05, 0.96, y0 + 0.35, y0 + 1.0, 0.25);
        for (let y = y0 + 0.5; y < y0 + 1.0; y += 0.15) box(red, e0, e1, 0.95, 0.97, y, y + 0.03);
        const m = (e0 + e1) / 2; box(gl, m - 0.6, m + 0.6, 0.02, 0.05, y0 + 0.2, y0 + 2.2); box(shut, m - 0.6, m + 0.6, 0.04, 0.07, y0 + 1.3, y0 + 2.2);
      }
      for (const e of [4.8, L - 4.8]) { box(gl, e - 0.5, e + 0.5, 0.02, 0.05, y0 + 1.0, y0 + 2.0); box(shut, e - 0.5, e + 0.5, 0.04, 0.07, y0 + 1.4, y0 + 2.0); }
    }
    box(wp, -0.05, L + 0.05, 0, 0.15, H - 0.2, H);
  }
}

const mod: RefModule = { name: 'arriaga-cavaco-lab', ids: [377956942, 1300296377, 374435956], build };
export default mod;

// Rua Alfredo Barreto (Alfredo Faxina): the row of modern two-storey townhouses, from Ricardo's photo folder (Street
// View 2026-05). Each unit about 7 m wide: on the left a grey roller garage door in a white frame; on the right a deep
// entrance porch with a short flight of steps and a black rail, a white door and a small window, a low white wall with
// the meter boxes; upstairs over the garage a white room with a black-railed balcony and roller shutter, over the porch
// a box faced in beige stone tiles with one window. Flat roofs behind parapets. The end wall of the row (OSM 1030999092)
// is plain white over a rough stone base with small vents, two small windows high up.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const UNITS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 1030999087, a: [-606.7, -371.8], b: [-599.9, -374.7], ring: [[-606.7, -371.8], [-599.9, -374.7], [-594.1, -360.9], [-600.9, -358.0]] },
  { id: 1030999088, a: [-593.3, -378.0], b: [-586.3, -380.9], ring: [[-586.3, -380.9], [-579.9, -366.5], [-587.6, -363.9], [-593.3, -378.0]] },
  { id: 1030999089, a: [-570.0, -344.6], b: [-577.1, -341.1], ring: [[-583.1, -355.1], [-576.1, -358.0], [-570.0, -344.6], [-577.1, -341.1]] },
  { id: 1300728544, a: [-563.5, -347.6], b: [-570.0, -344.6], ring: [[-576.1, -358.0], [-569.7, -361.0], [-563.5, -347.6], [-570.0, -344.6]] },
  { id: 1300728556, a: [-558.5, -393.4], b: [-552.6, -396.0], ring: [[-544.6, -378.1], [-550.4, -375.5], [-558.5, -393.4], [-552.6, -396.0]] },
  { id: 1030999092, a: [-552.6, -396.0], b: [-545.9, -399.2], ring: [[-552.6, -396.0], [-545.9, -399.2], [-538.0, -381.0], [-544.6, -378.1]] },
];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const white = mats.plaster('#f6f6f3'), wm = paintMat('#f6f6f3', 0.9, 0), wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat();
  const grey = paintMat('#7a7e82', 0.5, 0.4), black = paintMat('#26282a', 0.5, 0.4), beige = mats.tiles('#d8c4a4', 0.6), shut = paintMat('#a8acb0', 0.5, 0.3);
  const G = 3.0, H = 6.3;
  for (const u of UNITS) {
    const { F, L } = fr(u.a, u.b, u.ring), g = cb.base(u.ring), Y = (v: number) => g + v;
    // s measured from the viewer's left
    const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
    const left = [-n[1], n[0]], toLeft = t[0] * left[0] + t[1] * left[1] > 0, S = (e: number) => (toLeft ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(wm, u.ring, Y(-0.5), Y(H));
    box(white, 0, L, -0.02, 0.02, -0.3, H);
    box(wp, -0.03, L + 0.03, 0, 0.12, H - 0.15, H);
    // garage
    box(wp, 0.3, 3.1, 0, 0.1, -0.3, G);
    box(grey, 0.5, 2.9, 0.08, 0.1, 0, G - 0.2);
    for (let y = 0.1; y < G - 0.2; y += 0.11) box(paintMat('#5a5e62', 0.5, 0.4), 0.5, 2.9, 0.1, 0.11, y, y + 0.03);
    // the porch: a deep recess drawn as a shadowed back wall, steps, rail, door and window
    const p0 = 3.4, p1 = L - 0.2;
    box(paintMat('#e8e6e0', 0.9, 0), p0, p1, 0.01, 0.03, 0.6, G);
    box(paintMat('#4a3a2a', 0.6, 0), p0 + 1.4, p0 + 2.3, 0.03, 0.05, 0.6, 2.8);
    box(gl, p0 + 0.3, p0 + 1.1, 0.03, 0.05, 1.4, 2.3); box(wp, p0 + 0.25, p0 + 1.15, 0.03, 0.07, 1.35, 1.4);
    for (let k = 0; k < 4; k++) box(wp, p0 + 1.3, p0 + 2.4, 0.03, 0.9 - k * 0.22, 0.15 * k, 0.15 * (k + 1));
    box(black, p0 + 2.4, p0 + 2.45, 0.1, 0.9, 1.4, 1.45); box(black, p0 + 2.4, p0 + 2.45, 0.85, 0.9, 0.1, 1.45);
    // the low front wall with meter boxes
    box(wp, p0 - 0.2, p0 + 1.2, 0.9, 1.15, -0.3, 1.1);
    for (const [e, h] of [[p0 + 0.1, 0.5], [p0 + 0.6, 0.3]] as [number, number][]) box(paintMat('#e4e4de', 0.4, 0.1), e, e + 0.4, 1.15, 1.17, 0.3, 0.3 + h);
    // upstairs
    box(beige, p0 - 0.1, L, 0, 0.6, G, H - 0.15);
    box(gl, p0 + 0.6, p0 + 1.8, 0.6, 0.62, G + 0.8, G + 2.1); box(shut, p0 + 0.6, p0 + 1.8, 0.62, 0.64, G + 1.5, G + 2.1);
    box(gl, 0.6, 2.8, 0, 0.03, G + 0.1, G + 2.3); box(shut, 0.6, 2.8, 0.02, 0.05, G + 1.2, G + 2.3);
    box(wp, 0.3, 3.1, 0, 0.9, G - 0.1, G + 0.05);
    for (let e = 0.35; e < 3.1; e += 0.6) box(black, e, e + 0.04, 0.85, 0.89, G + 0.05, G + 1.05);
    for (const y of [G + 0.4, G + 0.7, G + 1.0]) box(black, 0.3, 3.1, 0.85, 0.89, y, y + 0.04);
    cb.solid(F, 0, L, 0, 1.15, Y(0), Y(1.1));
    // the end wall of the row (092): white with a stone base and vents
    if (u.id === 1030999092) {
      const s = fr([-545.9, -399.2], [-538.0, -381.0], u.ring);
      const stone = mats.tiles('#c8a878', 0.5);
      cb.box(white, s.F, 0, s.L, -0.02, 0.02, Y(-0.3), Y(H));
      cb.box(stone, s.F, 0, s.L, 0, 0.05, Y(-0.3), Y(1.1));
      for (let e = 1.5; e < s.L - 1; e += 3.2) cb.box(paintMat('#e8e8e2', 0.5, 0), s.F, e, e + 0.9, 0.05, 0.07, Y(0.5), Y(0.75));
      for (const e of [s.L * 0.35, s.L * 0.6]) { cb.box(gl, s.F, e - 0.3, e + 0.3, 0, 0.03, Y(H - 1.6), Y(H - 0.9)); }
    }
  }
}

const mod: RefModule = { name: 'faxina-townhouses', ids: UNITS.map((u) => u.id), build };
export default mod;

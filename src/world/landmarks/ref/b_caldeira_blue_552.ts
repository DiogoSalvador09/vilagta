// Rua Manuel Caldeira: OSM 1300728552, the white house framed in blue next to the yellow 1300728545, from Ricardo's photo
// folder (Street View 2026-05). Front on the west. White render with blue corner pilasters and a blue dado; a blue
// cornice band and a white parapet carrying three blue-framed panels with little blue squares between them; two tall
// arched windows with wide blue surrounds either side of an arched dark door with a black grille.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-888.9, -26.4], [-891.8, -32.8], [-884.1, -36.3], [-881.1, -30.0]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-891.8, -32.8], [-888.9, -26.4], RING)); } catch { ({ F, L } = front([-888.9, -26.4], [-891.8, -32.8], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 4.6;
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), blue = paintMat('#1f4fb0', 0.55, 0), dark = paintMat('#1c1d20', 0.5, 0.3);
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, F, s0, s1, o0, o1, Y(y0), Y(y1));
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  void S;
  cb.mass(paintMat('#f2f2ef', 0.9, 0), RING, Y(-0.5), Y(H));
  box(mats.plaster('#f5f5f2'), 0, L, -0.02, 0.02, -0.3, H);
  box(blue, 0, L, 0, 0.04, -0.3, 0.6);
  for (const s of [0, L - 0.5]) box(blue, s, s + 0.5, 0, 0.1, -0.3, 3.4);
  box(blue, -0.05, L + 0.05, 0, 0.18, 3.15, 3.45);
  box(wp, -0.05, L + 0.05, 0, 0.15, H - 0.15, H);
  // parapet: three blue-framed panels and small blue squares between
  const pw = (L - 1.6) / 3;
  for (let k = 0; k < 3; k++) {
    const a = 0.5 + k * (pw + 0.3), b = a + pw;
    box(blue, a, b, 0.02, 0.06, 3.7, 4.3); box(wp, a + 0.12, b - 0.12, 0.05, 0.08, 3.82, 4.18);
    if (k < 2) box(blue, b + 0.05, b + 0.25, 0.02, 0.06, 3.9, 4.1);
  }
  // arched openings: a blue surround, glass or the door, a half-disc head
  const head = (m: THREE.Material, r: number, th: number, c: number, o: number, y: number) => {
    const [x, z] = F.W(c, o);
    cb.b.add(m, new THREE.CylinderGeometry(r, r, th, 16, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(x, Y(y), z));
  };
  const arch = (c: number, w: number, y0: number, y1: number, fill: THREE.Material) => {
    const r = w / 2 + 0.2;
    box(blue, c - r, c + r, 0, 0.06, y0, y1);
    head(blue, r, 0.06, c, 0.03, y1);
    box(fill, c - w / 2, c + w / 2, 0.04, 0.09, y0 + (fill === dark ? 0 : 0.1), y1);
    head(fill, w / 2, 0.05, c, 0.07, y1);
  };
  arch(L * 0.2, 0.85, 0.75, 2.45, gl); arch(L * 0.8, 0.85, 0.75, 2.45, gl); arch(L * 0.5, 1.0, 0, 2.35, dark);
  for (const c of [L * 0.2, L * 0.8]) { box(wp, c - 0.43, c + 0.43, 0.09, 0.1, 1.6, 1.66); box(wp, c - 0.03, c + 0.03, 0.09, 0.1, 0.85, 2.45); }
  for (let k = -0.4; k <= 0.4; k += 0.16) box(paintMat('#0e0f11', 0.4, 0.5), L * 0.5 + k, L * 0.5 + k + 0.03, 0.09, 0.11, 0.2, 2.4);
}

const mod: RefModule = { name: 'caldeira-blue-552', ids: [1300728552], build };
export default mod;

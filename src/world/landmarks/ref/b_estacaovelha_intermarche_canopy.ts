// Rua da Estação Velha: the Intermarché filling station canopy (OSM 304656421), from Ricardo's photo folder (Street View
// 2026-05). A flat white-soffited deck on dark grey square pillars, its deep fascia red with a thin white top edge; two
// pump islands with red-and-grey dispensers under it; by the south-west corner, in the flower bed, the red pylon with
// the Intermarché logo and "Bem-Vindo".
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RING: P[] = [[-367.5, -555.5], [-365.5, -549.0], [-378.5, -545.2], [-380.4, -551.6]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-378.5, -545.2], [-365.5, -549.0], RING)); } catch { ({ F, L } = front([-365.5, -549.0], [-378.5, -545.2], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, D = 6.8;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f1f1ee', 0.7, 0), red = paintMat('#d6262b', 0.55, 0), pil = paintMat('#4a4d52', 0.6, 0.3);
  const grey = paintMat('#b9bdc0', 0.5, 0.3), conc = paintMat('#c4c1ba', 0.9, 0);
  const H0 = 5.0, H1 = 5.8;
  // deck and fascia
  box(white, -0.5, L + 0.5, -D - 0.5, 0.5, H0, H0 + 0.15);
  box(red, -0.5, L + 0.5, 0.45, 0.5, H0, H1); box(red, -0.5, L + 0.5, -D - 0.5, -D - 0.45, H0, H1);
  box(red, -0.5, -0.45, -D - 0.5, 0.5, H0, H1); box(red, L + 0.45, L + 0.5, -D - 0.5, 0.5, H0, H1);
  box(white, -0.5, L + 0.5, -D - 0.5, 0.5, H1, H1 + 0.06);
  // pillars and pump islands
  for (const e of [L * 0.3, L * 0.72]) {
    box(pil, e - 0.25, e + 0.25, -D / 2 - 0.25, -D / 2 + 0.25, 0, H0);
    cb.solid(F, Math.min(S(e - 0.25), S(e + 0.25)), Math.max(S(e - 0.25), S(e + 0.25)), -D / 2 - 0.25, -D / 2 + 0.25, Y(0), Y(H0));
    box(conc, e - 1.6, e + 1.6, -D / 2 - 0.6, -D / 2 + 0.6, 0, 0.18);
    for (const s of [-1.0, 1.0]) {
      box(red, e + s - 0.35, e + s + 0.35, -D / 2 - 0.3, -D / 2 + 0.3, 0.18, 0.9);
      box(grey, e + s - 0.35, e + s + 0.35, -D / 2 - 0.3, -D / 2 + 0.3, 0.9, 1.95);
      box(red, e + s - 0.35, e + s + 0.35, -D / 2 - 0.3, -D / 2 + 0.3, 1.95, 2.15);
      box(paintMat('#202326', 0.4, 0), e + s - 0.25, e + s + 0.25, -D / 2 + 0.3, -D / 2 + 0.32, 1.2, 1.6);
    }
  }
  // the pylon
  const pyl = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(128, 384, (x) => {
    x.fillStyle = '#d6262b'; x.fillRect(0, 0, 128, 384);
    x.fillStyle = '#ffffff'; x.fillRect(10, 30, 108, 46); x.fillStyle = '#d6262b'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('Intermarché', 64, 58);
    x.fillStyle = '#ffffff'; x.font = '15px Arial'; x.fillText('Bem-Vindo', 64, 260);
  }) });
  cb.b.setUV(pyl, 1, true);
  const [px, pz] = F.W(S(-0.8), 2.0);
  cb.b.add(pyl, new THREE.BoxGeometry(1.0, 3.0, 0.45), new THREE.Matrix4().makeRotationY(F.rot + Math.PI / 2 * (toLeft ? 1 : -1)).setPosition(px, Y(1.5), pz));
}

const mod: RefModule = { name: 'estacaovelha-intermarche-canopy', ids: [304656421], build };
export default mod;

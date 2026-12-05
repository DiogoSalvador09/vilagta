// Rua do Pato Real 36 (OSM 705776558, the street-front lot; the survey had it under its back neighbour 1210009193), from Ricardo's photo folder (Street View 2026-05). A single-storey whitewashed
// house: a dado of grey veined marble slabs, a white-framed window with a curtain, the green panelled front door with
// its diamond glass and the "36" plate, a letterbox and a green meter box, a second window to the south; a thin
// cornice and a set-back parapet on top. West front; e from the north end (the viewer's left).
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1021.6, -155.4], [-1017.5, -145.5], [-1026.3, -142.0], [-1030.0, -152.2]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1030.0, -152.2], [-1026.3, -142.0], RING)); } catch { ({ F, L } = front([-1026.3, -142.0], [-1030.0, -152.2], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 3.8;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f4f4f1', 0.6, 0), gl = glassMat(), green = paintMat('#2f7a4a', 0.45, 0.1);
  const mt = textTex(256, 64, (x) => { x.fillStyle = '#a9abaa'; x.fillRect(0, 0, 256, 64); x.strokeStyle = 'rgba(70,72,74,0.5)'; x.lineWidth = 2; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(i * 20, 0); x.bezierCurveTo(i * 20 + 30, 20, i * 20 - 10, 40, i * 20 + 25, 64); x.stroke(); } x.strokeStyle = '#8d8f8f'; for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); } });
  mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
  const marble = new THREE.MeshStandardMaterial({ map: mt, roughness: 0.35 }); cb.b.setUV(marble, 1.6);
  cb.mass(paintMat('#f2f2ef', 0.9, 0), RING, Y(-0.5), Y(H));
  box(mats.plaster('#f5f5f2'), 0, L, -0.02, 0.02, -0.3, H);
  box(marble, 0, L, 0.02, 0.05, -0.3, 0.7);
  box(white, -0.03, L + 0.03, 0, 0.14, 3.2, 3.35);
  box(white, -0.03, L + 0.03, -0.25, -0.1, 3.35, H);
  // windows
  for (const [e0, e1] of [[1.9, 3.2], [5.85, 7.15]]) {
    box(white, e0 - 0.1, e1 + 0.1, 0.02, 0.08, 0.95, 2.5);
    box(gl, e0, e1, 0.05, 0.09, 1.05, 2.4);
    box(paintMat('#ddd6c4', 0.9, 0), e0 + 0.05, e1 - 0.05, 0.09, 0.1, 1.1, 2.35);   // the curtain
  }
  // the green door
  box(paintMat('#cfcfca', 0.6, 0), 4.1, 5.2, 0.02, 0.07, 0, 2.45);
  box(green, 4.2, 5.1, 0.05, 0.1, 0, 2.35);
  for (const [y0, y1] of [[0.25, 1.0], [1.15, 1.6]]) box(paintMat('#286b40', 0.45, 0.1), 4.33, 4.97, 0.1, 0.12, y0, y1);
  box(gl, 4.43, 4.87, 0.1, 0.12, 1.72, 2.2);
  const plate = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(64, 48, (x) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 64, 48); x.strokeStyle = '#333'; x.lineWidth = 3; x.strokeRect(2, 2, 60, 44); x.fillStyle = '#222'; x.font = 'bold 28px Arial'; x.textAlign = 'center'; x.fillText('36', 32, 34); }) });
  cb.b.setUV(plate, 1, true);
  const [px, pz] = F.W(S(4.9), 0.04);
  cb.b.add(plate, new THREE.BoxGeometry(0.22, 0.17, 0.02), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(toLeft ? -1 : 1, 1, 1)).setPosition(px, Y(2.75), pz));
  box(paintMat('#e7e6e1', 0.6, 0), 5.35, 5.6, 0.02, 0.08, 1.5, 1.85);     // letterbox
  box(paintMat('#3d8a52', 0.6, 0), 5.37, 5.6, 0.02, 0.1, 1.05, 1.35);    // meter box
}

const mod: RefModule = { name: 'patoreal-36', ids: [705776558], build };
export default mod;

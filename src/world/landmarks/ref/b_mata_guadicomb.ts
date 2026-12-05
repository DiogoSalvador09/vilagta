// Estrada da Mata: the Guadicomb filling station, a CEPSA forecourt (OSM 465209745, the canopy), from Ricardo's photo
// folder (Street View 2026-05). A flat canopy deck on two square concrete pillars, its deep fascia in faded CEPSA red with
// the white logo at the west end and a blue line along the bottom; three pump islands with grey-and-red dispensers;
// beyond the west end the little white shop with a red stripe, a tilted red sign box on the corner and a terrace of
// tables under it.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RING: P[] = [[-337.4, 880.7], [-318.8, 873.8], [-315.5, 882.7], [-334.1, 889.5]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-334.1, 889.5], [-315.5, 882.7], RING)); } catch { ({ F, L } = front([-315.5, 882.7], [-334.1, 889.5], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, D = 9.5;
  const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (s: number) => (west ? s : L - s);        // s from the west end
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => { const a = W(s0), b = W(s1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f1f0ec', 0.8, 0), conc = paintMat('#c9c7c1', 0.9, 0), red = paintMat('#d9553f', 0.75, 0);
  const blue = paintMat('#1d3f8a', 0.6, 0), grey = paintMat('#b8bcbf', 0.5, 0.3), gl = glassMat();
  const H0 = 4.6, H1 = 5.5;
  // the deck and its fascia
  box(white, 0, L, -D, 0, H0, H0 + 0.25);
  const fasT = textTex(1024, 64, (x) => {
    x.fillStyle = '#d9553f'; x.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 1024; i += 64) { x.fillStyle = i % 128 ? '#de6049' : '#d24f3a'; x.fillRect(i, 4, 62, 50); }
    x.fillStyle = '#1d3f8a'; x.fillRect(0, 56, 1024, 8);
    x.fillStyle = '#ffffff'; x.font = 'bold italic 40px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('✈ CEPSA', 16, 30);
  });
  const fas = new THREE.MeshStandardMaterial({ map: fasT, roughness: 0.7 }); cb.b.setUV(fas, 1, true);
  const [cx, cz] = F.W(L / 2, 0.02);
  cb.b.add(fas, new THREE.BoxGeometry(L, H1 - H0, 0.06), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(west ? 1 : -1, 1, 1)).setPosition(cx, Y((H0 + H1) / 2), cz));
  box(red, -0.05, 0, -D, 0, H0, H1); box(red, L, L + 0.05, -D, 0, H0, H1); box(red, 0, L, -D - 0.05, -D, H0, H1);
  box(white, 0, L, -D, 0, H1 - 0.05, H1);
  box(blue, 0, L, -D, 0.01, H0 + 0.25, H0 + 0.3);
  // pillars and islands
  for (const s of [L * 0.3, L * 0.72]) {
    box(conc, s - 0.4, s + 0.4, -D / 2 - 0.4, -D / 2 + 0.4, 0, H0);
    cb.solid(F, Math.min(W(s - 0.4), W(s + 0.4)), Math.max(W(s - 0.4), W(s + 0.4)), -D / 2 - 0.4, -D / 2 + 0.4, Y(0), Y(H0));
  }
  for (const s of [L * 0.15, L * 0.5, L * 0.86]) {
    box(conc, s - 0.6, s + 0.6, -D / 2 - 1.6, -D / 2 + 1.6, 0, 0.18);
    for (const o of [-D / 2 - 0.9, -D / 2 + 0.9]) {
      box(red, s - 0.4, s + 0.4, o - 0.25, o + 0.25, 0.18, 0.75);
      box(grey, s - 0.4, s + 0.4, o - 0.25, o + 0.25, 0.75, 1.9);
      box(paintMat('#22262a', 0.4, 0), s - 0.3, s + 0.3, o + 0.25, o + 0.27, 1.2, 1.6);
      box(grey, s - 0.05, s + 0.05, o - 0.05, o + 0.05, 1.9, 2.4);
    }
  }
  // the shop beyond the west end
  const a0 = -9.5, a1 = -1.5, b0 = -D + 1.0, b1 = -1.0;
  box(white, a0, a1, b0, b1, 0, 3.2);
  cb.solid(F, Math.min(W(a0), W(a1)), Math.max(W(a0), W(a1)), b0, b1, Y(0), Y(3.2));
  box(red, a0 - 0.02, a1 + 0.02, b1, b1 + 0.03, 2.6, 2.75);
  box(gl, a0 + 1.0, a0 + 4.5, b1, b1 + 0.04, 0.1, 2.4);
  box(white, a0 - 0.1, a1 + 0.1, b0 - 0.1, b1 + 1.2, 3.2, 3.4);
  const tilt = new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationZ(west ? -0.5 : 0.5));
  const [sx, sz] = F.W(W(a1 - 0.6), b1 + 0.5);
  cb.b.add(red, new THREE.BoxGeometry(2.4, 0.6, 0.4), tilt.setPosition(sx, Y(3.7), sz));
  // terrace tables
  for (const s of [a0 + 5.5, a0 + 7.2]) {
    box(paintMat('#3a3b3d', 0.6, 0.3), s - 0.35, s + 0.35, b1 + 1.4, b1 + 2.1, 0.7, 0.75);
    box(paintMat('#3a3b3d', 0.6, 0.3), s - 0.04, s + 0.04, b1 + 1.71, b1 + 1.79, 0, 0.7);
  }
}

const mod: RefModule = { name: 'mata-guadicomb', ids: [465209745], build };
export default mod;

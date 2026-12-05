// Avenida Município de Playa: the Cars Company used-car lot (OSM 705776579, tagged as a building but in fact an open lot),
// from Ricardo's photo folder (Street View 2026-05). A paved forecourt behind a low grey wall topped with a steel rail
// of round posts and cables; along its east side two long tensile canopies, brown-grey fabric on grey steel frames that
// sag between the posts; at the back on the west a small cube office in dark grey with a glazed front; the red-and-
// black "Cars" sign on a post at the south-west corner.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RING: P[] = [[-1019.8, -235.9], [-1008.9, -238.6], [-1000.6, -218.5], [-1011.0, -214.7]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1011.0, -214.7], [-1000.6, -218.5], RING)); } catch { ({ F, L } = front([-1000.6, -218.5], [-1011.0, -214.7], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, D = 21.5;
  const east = F.W(1, 0)[0] > F.W(0, 0)[0], E = (s: number) => (east ? s : L - s);   // s measured from the west end
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => { const a = E(s0), b = E(s1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const steel = paintMat('#5d6266', 0.5, 0.6), grey = paintMat('#9a9d9f', 0.85, 0), dark = paintMat('#3b3e42', 0.6, 0.2), gl = glassMat();
  const fabric = new THREE.MeshStandardMaterial({ color: '#8a7466', roughness: 0.9, side: THREE.DoubleSide });
  const paveT = textTex(64, 64, (x) => { x.fillStyle = '#8e8c87'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#6f6d69'; x.lineWidth = 1; for (let i = 0; i < 64; i += 8) { x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); for (let j = (i / 8) % 2 ? 0 : 8; j < 64; j += 16) { x.beginPath(); x.moveTo(j, i); x.lineTo(j, i + 8); x.stroke(); } } });
  paveT.wrapS = paveT.wrapT = THREE.RepeatWrapping;
  const pave = new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 }); cb.b.setUV(pave, 1.2);
  // the forecourt
  box(pave, 0, L, -D, 0, -0.3, 0.06);
  // the low wall and rail on the street front and down the east side
  box(grey, 0.0, L, -0.25, 0, -0.3, 0.45);
  box(grey, L - 0.25, L, -D, 0, -0.3, 0.45);
  for (let s = 0.2; s < L; s += 2.0) box(steel, s - 0.03, s + 0.03, -0.16, -0.1, 0.45, 1.4);
  for (let o = -D + 0.2; o < 0; o += 2.0) box(steel, L - 0.16, L - 0.1, o - 0.03, o + 0.03, 0.45, 1.4);
  for (const y of [0.75, 1.05, 1.38]) { box(steel, 0, L, -0.14, -0.12, y, y + 0.02); box(steel, L - 0.14, L - 0.12, -D, 0, y, y + 0.02); }
  // two tensile canopies along the east side: posts, a ridge beam and a sagging fabric sheet
  for (const [o0, o1] of [[-20.5, -11.0], [-10.5, -1.5]]) {
    const s0 = L - 7.5, s1 = L - 0.6, H0 = 3.4, H1 = 4.2;
    for (const o of [o0, o1]) { box(steel, s0, s0 + 0.15, o - 0.08, o + 0.08, 0, H0); box(steel, s1 - 0.15, s1, o - 0.08, o + 0.08, 0, H1); }
    box(steel, s0, s0 + 0.12, o0, o1, H0 - 0.1, H0); box(steel, s1 - 0.12, s1, o0, o1, H1 - 0.1, H1);
    // the fabric: a grid sagging between the two beams
    const nS = 6, nO = 10, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nS; i++) for (let j = 0; j <= nO; j++) {
      const u = i / nS, v = j / nO, s = E(s0 + (s1 - s0) * u), o = o0 + (o1 - o0) * v;
      const y = Y(H0 + (H1 - H0) * u - 0.35 * Math.sin(Math.PI * u) - 0.25 * Math.sin(Math.PI * v));
      const [x, z] = F.W(s, o); pos.push(x, y, z);
    }
    for (let i = 0; i < nS; i++) for (let j = 0; j < nO; j++) { const a = i * (nO + 1) + j, b = a + nO + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    cb.b.add(fabric, geo);
  }
  // the office cube at the back, west side, glazed towards the lot
  box(dark, 0.6, 5.0, -D + 0.4, -D + 4.4, 0, 3.0);
  cb.solid(F, Math.min(E(0.6), E(5.0)), Math.max(E(0.6), E(5.0)), -D + 0.4, -D + 4.4, Y(0), Y(3.0));
  box(gl, 1.0, 4.0, -D + 4.4, -D + 4.45, 0.1, 2.6);
  box(steel, 0.5, 5.3, -D + 0.3, -D + 4.9, 3.0, 3.2);
  box(paintMat('#c7302c', 0.6, 0), 4.2, 4.5, -D + 4.4, -D + 4.5, 0.4, 1.4);
  // the "Cars" sign on its post at the corner
  const sign = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(256, 128, (x) => {
    x.fillStyle = '#2b2b2d'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#d0312b'; x.fillRect(0, 0, 48, 128);
    x.fillStyle = '#ffffff'; x.font = 'italic bold 64px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('Cars', 62, 56);
    x.font = '18px Arial, sans-serif'; x.fillText('COMPANY · AUTOMÓVEIS', 62, 104);
  }) });
  cb.b.setUV(sign, 1, true);
  box(steel, 0.5, 0.62, -1.0, -0.88, 0, 2.2);
  const [sx, sz] = F.W(E(0.56), -0.94);
  cb.b.add(sign, new THREE.BoxGeometry(1.8, 0.9, 0.08), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, Y(2.6), sz));
}

const mod: RefModule = { name: 'playa-cars-company', ids: [705776579], build };
export default mod;

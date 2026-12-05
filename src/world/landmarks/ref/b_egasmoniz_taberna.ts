// Rua Professor Egas Moniz: the Taberna Ponto de Encontro on the ground floor of the block 376964477 (its east front,
// edge 8), from Ricardo's photo folder (Street View 2026-05). Only the shopfront is drawn here; the block above stays
// the town's. White render to a yellow band at first-floor level; three windows in dark frames, each under its own black
// sign board "TABERNA PONTO DE ENCONTRO"; stacked firewood between them; the round taberna logo in the north window;
// then the white grille double door to the stair. s from the south end.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const A: P = [-515.9, -66.0], B: P = [-513.5, -57.0];
const RING: P[] = [[-518.7, -50.2], [-521.6, -61.7], [-529.1, -59.8], [-531.0, -67.5], [-517.2, -71.1], [-516.6, -68.6], [-519.3, -67.9], [-518.6, -65.3], [-515.9, -66.0], [-513.5, -57.0], [-516.1, -56.3], [-515.4, -53.7], [-512.8, -54.4], [-512.2, -51.8]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front(A, B, RING)); } catch { ({ F, L } = front(B, A, RING)); }
  const south = F.W(0, 0)[1] < F.W(1, 0)[1] ? false : true;   // z grows to the south
  const S = (s: number) => (south ? s : L - s);
  const g = cb.base(RING), Y = (v: number) => g + v;
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(s0), b = S(s1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f4f3ee', 0.8, 0), yellow = paintMat('#f0cf6e', 0.8, 0), frame = paintMat('#2d2f31', 0.5, 0.2), gl = glassMat();
  const wood = new THREE.MeshStandardMaterial({ roughness: 0.9, map: textTex(64, 128, (x) => { x.fillStyle = '#5a3a22'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 40; i++) { const cx = (i * 37) % 64, cy = (i * 53) % 128; x.fillStyle = ['#b08355', '#8c6238', '#c99a66'][i % 3]; x.beginPath(); x.arc(cx, cy, 6 + (i % 4), 0, 7); x.fill(); } }) });
  cb.b.setUV(wood, 1, true);
  const sign = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(512, 64, (x) => { x.fillStyle = '#141414'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#f2f2f2'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TABERNA PONTO DE ENCONTRO', 256, 34); }) });
  cb.b.setUV(sign, 1, true);
  const logo = new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(128, 128, (x) => { x.fillStyle = '#f3ead6'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#7a1e17'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#7a1e17'; x.font = 'bold 22px Georgia'; x.textAlign = 'center'; x.fillText('TABERNA', 64, 56); x.font = '13px Georgia'; x.fillText('Ponto de Encontro', 64, 80); }) });
  cb.b.setUV(logo, 1, true);
  // the ground-floor face, covering the town's openings
  box(white, 0, L, 0.0, 0.14, -0.3, 3.0);
  box(yellow, 0, L, 0.0, 0.18, 3.0, 3.25);
  box(paintMat('#d9d6cc', 0.9, 0), 0, L, 0.14, 0.2, -0.3, 0.35);
  const plane = (m: THREE.Material, s: number, o: number, y: number, w: number, h: number) => { const [x, z] = F.W(S(s), o); cb.b.add(m, new THREE.BoxGeometry(w, h, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(south ? 1 : -1, 1, 1)).setPosition(x, Y(y), z)); };
  const bays: [number, number][] = [[0.3, 2.3], [2.8, 4.8], [5.3, 7.3]];
  for (const [s0, s1] of bays) {
    box(frame, s0 - 0.08, s1 + 0.08, 0.14, 0.2, 0.4, 2.45);
    box(gl, s0, s1, 0.2, 0.22, 0.48, 2.37);
    box(frame, (s0 + s1) / 2 - 0.03, (s0 + s1) / 2 + 0.03, 0.2, 0.24, 0.48, 2.37);
    plane(sign, (s0 + s1) / 2, 0.3, 2.7, s1 - s0, 0.34);
    box(frame, s0 - 0.15, s1 + 0.15, 0.14, 0.32, 2.88, 2.92);
  }
  for (const s of [2.55, 5.05]) box(wood, s - 0.2, s + 0.2, 0.14, 0.4, 0.4, 2.3);
  plane(logo, 6.3, 0.25, 1.4, 0.9, 0.9);
  // the white grille door to the stair
  box(frame, 7.7, 9.0, 0.14, 0.16, 0.0, 2.5);
  box(white, 7.65, 9.05, 0.14, 0.22, 2.5, 2.6);
  for (let s = 7.75; s <= 8.95; s += 0.12) box(white, s, s + 0.03, 0.16, 0.2, 0.0, 2.5);
  for (const y of [0.6, 1.25, 1.9]) box(white, 7.7, 9.0, 0.16, 0.2, y, y + 0.04);
}

const mod: RefModule = { name: 'egasmoniz-taberna', ids: [], build };
export default mod;

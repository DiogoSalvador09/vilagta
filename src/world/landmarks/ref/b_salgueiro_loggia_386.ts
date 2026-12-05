// Avenida Fernando Salgueiro Maia: the white two-storey house OSM 1293419386 (west fronts, stepped back to the south),
// from Ricardo's photo folder (Street View 2026-05). From the north: the front block with grey-blue stone quoins, a
// barred window below and a blank square window above; set back, the loggia: an arched opening with a black rail on
// the first floor over an arched porch with a small arched window; the south wing under a tiled roof. In front, the
// garden wall: white render with a band of red breeze blocks along the top, the black railing gate at the north end.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1580.5, 42.1], [-1580.7, 39.7], [-1572.9, 38.9], [-1571.7, 51.5], [-1580.1, 52.3], [-1580.4, 48.9], [-1582.6, 49.1], [-1582.9, 45.8], [-1584.2, 46.0], [-1584.5, 42.5]];
const H = 6.2;

function fr(a: P, b: P) { try { return front(a, b, RING); } catch { return front(b, a, RING); } }

function build(cb: CB) {
  const g = cb.base(RING), Y = (v: number) => g + v;
  const white = mats.plaster('#f5f5f2'), quoin = paintMat('#8f9aa3', 0.7, 0), dark = paintMat('#2c2b29', 0.8, 0), gl = glassMat();
  const blackM = paintMat('#1e1f20', 0.5, 0.3), frameM = paintMat('#eeeeea', 0.6, 0);
  cb.mass(paintMat('#f5f5f2', 0.9, 0), RING, Y(-0.5), Y(H));
  // the front block
  const A = fr([-1584.5, 42.5], [-1584.2, 46.0]);
  cb.box(white, A.F, 0, A.L, -0.02, 0.02, Y(-0.3), Y(H));
  for (let y = 0; y < H; y += 0.5) for (const s of [0, A.L - 0.25]) cb.box(quoin, A.F, s + (Math.round(y * 2) % 2 ? 0.05 : 0), s + 0.25, 0, 0.05, Y(y), Y(y + 0.42));
  cb.box(gl, A.F, A.L * 0.5 - 0.6, A.L * 0.5 + 0.6, 0, 0.02, Y(1.2), Y(2.6));
  for (let s = A.L * 0.5 - 0.6; s <= A.L * 0.5 + 0.6; s += 0.15) cb.box(blackM, A.F, s, s + 0.03, 0.03, 0.06, Y(1.2), Y(2.6));
  for (const y of [1.25, 1.9, 2.55]) cb.box(blackM, A.F, A.L * 0.5 - 0.62, A.L * 0.5 + 0.62, 0.03, 0.06, Y(y), Y(y + 0.04));
  cb.box(paintMat('#c9c9c4', 0.6, 0), A.F, A.L * 0.5 - 0.7, A.L * 0.5 + 0.7, 0, 0.04, Y(3.7), Y(5.1)); cb.box(paintMat('#ecebe6', 0.6, 0), A.F, A.L * 0.5 - 0.6, A.L * 0.5 + 0.6, 0.04, 0.06, Y(3.8), Y(5.0));
  cb.box(frameM, A.F, -0.05, A.L + 0.05, 0, 0.12, Y(H - 0.12), Y(H + 0.05));
  // the loggia
  const B = fr([-1582.9, 45.8], [-1582.6, 49.1]);
  cb.box(white, B.F, 0, B.L, -0.02, 0.02, Y(-0.3), Y(H));
  const arch = (w: number, h: number) => new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, alphaTest: 0.5, map: textTex(128, 192, (x) => {
    x.clearRect(0, 0, 128, 192); x.fillStyle = '#b9b2a8'; x.beginPath(); x.moveTo(0, 192); x.lineTo(0, 64); x.arc(64, 64, 64, Math.PI, 0); x.lineTo(128, 192); x.closePath(); x.fill(); void w; void h;
  }) });
  cb.plane(arch(1.6, 2.4), B.F, B.L / 2, 0.03, Y(1.25), 1.7, 2.5, { transparent: true });
  cb.plane(arch(1.6, 2.2), B.F, B.L / 2, 0.03, Y(4.4), 1.7, 2.3, { transparent: true });
  cb.box(blackM, B.F, B.L / 2 - 0.85, B.L / 2 + 0.85, 0.05, 0.09, Y(4.15), Y(4.2));
  for (let s = B.L / 2 - 0.8; s < B.L / 2 + 0.85; s += 0.12) cb.box(blackM, B.F, s, s + 0.02, 0.06, 0.08, Y(3.3), Y(4.15));
  cb.box(frameM, B.F, -0.05, B.L + 0.05, 0, 0.12, Y(H - 0.12), Y(H + 0.05));
  // the south wing and its roof
  const C = fr([-1580.4, 48.9], [-1580.1, 52.3]);
  cb.box(white, C.F, 0, C.L, -0.02, 0.02, Y(-0.3), Y(H - 1.0));
  cb.box(gl, C.F, C.L / 2 - 0.5, C.L / 2 + 0.5, 0, 0.02, Y(1.0), Y(2.2));
  rangeRoof(cb, C.F, C.L, 8.0, Y(H - 1.0), 1.4, 0.4);
  // the garden wall with its red breeze-block band, and the gate
  const blockT = textTex(64, 32, (x) => { x.fillStyle = '#b5523a'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#3a2a22'; for (let i = 0; i < 64; i += 16) { x.beginPath(); x.ellipse(i + 8, 16, 5, 9, 0, 0, 7); x.fill(); } });
  blockT.wrapS = blockT.wrapT = THREE.RepeatWrapping;
  const blocks = new THREE.MeshStandardMaterial({ map: blockT, roughness: 0.8 }); cb.b.setUV(blocks, 0.5);
  cb.box(white, A.F, 1.4, A.L + 6.3, 1.2, 1.4, Y(-0.3), Y(0.9));
  cb.box(blocks, A.F, 1.4, A.L + 6.3, 1.22, 1.38, Y(0.9), Y(1.5));
  cb.box(white, A.F, 1.4, A.L + 6.3, 1.18, 1.42, Y(1.5), Y(1.6));
  cb.solid(A.F, 1.4, A.L + 6.3, 1.2, 1.4, Y(0), Y(1.6));
  for (let s = -2.2; s < 1.2; s += 0.12) cb.box(blackM, A.F, s, s + 0.04, 1.27, 1.33, Y(0), Y(1.7));
  cb.box(white, A.F, 1.15, 1.45, 1.15, 1.45, Y(-0.3), Y(1.9));
  void dark;
}

const mod: RefModule = { name: 'salgueiro-loggia-386', ids: [1293419386], build };
export default mod;

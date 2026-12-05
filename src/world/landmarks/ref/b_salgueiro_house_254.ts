// Avenida Fernando Salgueiro Maia: the white house OSM 1300296254 (east front), from Ricardo's photo folder (Street View
// 2026-05). Single storey, white render over a red-brick dado; windows in orange frames with dark-green louvred
// shutters, an orange letterbox; an orange eaves band under a terracotta tiled roof. To the north, in front of the
// recessed part, a white wall with a green lattice screen on top and a green lattice gate (nº 5), the covered patio
// behind.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1487.7, 177.6], [-1487.5, 170.6], [-1487.5, 165.9], [-1482.6, 166.0], [-1482.6, 170.9], [-1476.3, 170.9], [-1476.3, 178.1]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1476.3, 178.1], [-1476.3, 170.9], RING)); } catch { ({ F, L } = front([-1476.3, 170.9], [-1476.3, 178.1], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 3.3;
  const north = F.W(1, 0)[1] < F.W(0, 0)[1], N = (e: number) => (north ? L - e : e);   // e: metres from the north end
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = N(e0), b = N(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = mats.plaster('#f7f6f1'), orange = paintMat('#f0a03a', 0.6, 0), green = paintMat('#2c4f3a', 0.6, 0), gl = glassMat();
  const brick = mats.tiles('#a8502e', 0.22);
  const latT = textTex(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.strokeStyle = '#2f5a3e'; x.lineWidth = 3; for (let i = -32; i < 64; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.stroke(); x.beginPath(); x.moveTo(i + 32, 0); x.lineTo(i, 32); x.stroke(); } });
  latT.wrapS = latT.wrapT = THREE.RepeatWrapping;
  const lat = new THREE.MeshStandardMaterial({ map: latT, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }); cb.b.setUV(lat, 0.6);
  cb.mass(paintMat('#f7f6f1', 0.9, 0), RING, Y(-0.5), Y(H));
  box(white, 0, L, -0.02, 0.02, -0.3, H);
  box(brick, 0, L, 0, 0.04, -0.3, 0.9);
  box(orange, -0.02, L + 0.02, 0, 0.1, H - 0.3, H - 0.1);
  rangeRoof(cb, F, L, 7.0, Y(H), 1.6, 0.45);
  const win = (e: number) => {
    box(orange, e - 0.6, e + 0.6, 0, 0.05, 1.05, 2.45); box(gl, e - 0.45, e + 0.45, 0.05, 0.06, 1.15, 2.35);
    for (let y = 1.2; y < 2.3; y += 0.09) box(green, e - 0.45, e + 0.45, 0.06, 0.09, y, y + 0.05);
  };
  win(L * 0.3); win(L * 0.8);
  box(orange, L * 0.55 - 0.15, L * 0.55 + 0.15, 0, 0.12, 1.4, 1.75);
  // the wall and lattice gate in front of the recessed north part
  const e0 = -4.8, e1 = 0;
  box(white, e0, e1, 0.2, 0.45, -0.3, 1.0);
  box(lat, e0 + 0.3, e1 - 1.5, 0.3, 0.32, 1.0, 1.9);
  box(lat, e1 - 1.4, e1 - 0.1, 0.3, 0.32, 0, 1.9);
  for (const e of [e0, e0 + 2.0, e1 - 1.5]) box(white, e - 0.15, e + 0.15, 0.15, 0.5, -0.3, 2.0);
  cb.solid(F, Math.min(N(e0), N(e1)), Math.max(N(e0), N(e1)), 0.2, 0.45, Y(0), Y(1.9));
  // the patio roof behind it
  box(paintMat('#e8e6e0', 0.8, 0), e0 + 0.3, -0.1, -4.6, 0.1, 2.5, 2.6);
}

const mod: RefModule = { name: 'salgueiro-house-254', ids: [1300296254], build };
export default mod;

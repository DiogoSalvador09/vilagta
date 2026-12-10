// Avenida Município de Playa: the cream villa OSM 705776575 (south front), from Ricardo's photo folder (Street View
// 2026-05). Two storeys in cream render under tiled hip roofs with tiled pent eaves between the floors; the ground floor
// an arcade of round arches in front of dark glazing; upstairs on the left a big arched loggia with a balcony, on the
// right a window with dark green shutters; a tall white chimney. In front a low white wall carrying green diamond
// lattice panels, a green lattice gate between white piers.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, hipRoof, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1027.8, -207.4], [-1038.5, -230.4], [-1019.8, -235.9], [-1011.0, -214.7]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1011.0, -214.7], [-1027.8, -207.4], RING)); } catch { ({ F, L } = front([-1027.8, -207.4], [-1011.0, -214.7], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, G = 3.1, H = 6.2;
  const east = F.W(1, 0)[0] < F.W(0, 0)[0], E = (e: number) => (east ? e : L - e);     // e from the east end (right in the photo is east? no: left)
  const W = (e: number) => E(L - e);                                                   // e from the west end (left in the photo)
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = W(e0), b = W(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const cream = mats.plaster('#f2e6cc'), cm = paintMat('#f2e6cc', 0.9, 0), wp = paintMat('#f6f4ee', 0.6, 0), gl = glassMat(), dark = paintMat('#2a2e2c', 0.4, 0.1);
  const tile = new THREE.MeshStandardMaterial({ color: '#c8603a', roughness: 0.8, side: THREE.DoubleSide });
  const green = paintMat('#2f5a3a', 0.6, 0.2);
  // the house, set back behind its garden
  const s0 = 2.0, s1 = Math.min(L - 1.0, 15.5), B = 4.5, D = 11;
  const house: P[] = [F.W(W(s0), -B), F.W(W(s1), -B), F.W(W(s1), -B - D), F.W(W(s0), -B - D)];
  cb.mass(cm, house, Y(-0.5), Y(H));
  box(cream, s0, s1, -B - 0.02, -B + 0.02, -0.3, H);
  // ground floor arcade: piers, arches cut by spandrel slices, dark glazing behind (48 slices per arch: 12 read as stair
  // steps, the round-65 audit, 10 Dec)
  const A0 = s0 + 0.3, A1 = s0 + 9.3, n = 3, bw = (A1 - A0) / n, O = -B + 1.6;
  box(dark, A0, A1, -B + 0.02, -B + 0.05, 0.1, G - 0.6);
  for (let i = 0; i <= n; i++) { const e = A0 + i * bw; box(cm, e - 0.25, e + 0.25, -B, O, -0.3, G - 0.3); }
  for (let i = 0; i < n; i++) {
    const c = A0 + (i + 0.5) * bw, r = bw / 2 - 0.25;
    for (let k = 0; k < 48; k++) { const x0 = -r + (2 * r * k) / 48, x1 = -r + (2 * r * (k + 1)) / 48, xm = (x0 + x1) / 2; const y = G - 1.3 + 0.9 * Math.sqrt(Math.max(0, 1 - (xm / r) ** 2)); box(cm, c + x0, c + x1, O - 0.3, O, y, G - 0.3); }
  }
  box(cm, A0 - 0.25, A1 + 0.25, -B, O, G - 0.3, G);
  cb.solid(F, Math.min(W(A0), W(A1)), Math.max(W(A0), W(A1)), -B, O, Y(0), Y(G));
  box(tile, A0 - 0.5, s1 + 0.3, -B, O + 0.5, G, G + 0.15);
  // the right of the ground floor: a door and a window
  box(paintMat('#3a2a20', 0.6, 0), A1 + 1.0, A1 + 2.0, -B, -B + 0.05, 0, 2.3);
  box(gl, A1 + 3.0, A1 + 4.2, -B, -B + 0.05, 0.9, 2.2);
  // upstairs: the arched loggia on the left with a balcony, a shuttered window on the right
  const L0 = s0 + 0.5, L1 = s0 + 6.0, lc = (L0 + L1) / 2, lr = (L1 - L0) / 2;
  box(paintMat('#3a3632', 0.7, 0), L0, L1, -B + 0.01, -B + 0.03, G, H - 0.3);       // the shadowed loggia, read as a dark opening
  for (let k = 0; k < 56; k++) { const x0 = -lr + (2 * lr * k) / 56, x1 = -lr + (2 * lr * (k + 1)) / 56, xm = (x0 + x1) / 2; const y = H - 2.0 + 1.6 * Math.sqrt(Math.max(0, 1 - (xm / lr) ** 2)); box(cm, lc + x0, lc + x1, -B + 0.03, -B + 0.15, y, H - 0.2); }
  box(gl, L0 + 1.0, L1 - 1.0, -B + 0.03, -B + 0.05, G + 0.2, G + 2.3);
  box(wp, L0, L1, -B, -B + 0.1, G + 0.9, G + 1.0);
  for (let e = L0 + 0.1; e < L1; e += 0.25) box(wp, e, e + 0.05, -B + 0.03, -B + 0.08, G + 0.1, G + 0.9);
  const ws = s0 + 9.0;
  box(gl, ws - 0.6, ws + 0.6, -B, -B + 0.05, G + 0.8, G + 2.2);
  for (const d of [-1, 1]) box(green, ws + d * 0.65, ws + d * 1.25, -B, -B + 0.07, G + 0.8, G + 2.2);
  box(wp, ws - 0.7, ws + 0.7, -B, -B + 0.12, G + 0.7, G + 0.8);
  // roofs: the main hip, a lower tiled hood over the right wing, the chimney
  const roofM = (tileMat('#c86a45') as THREE.Material).clone(); roofM.side = THREE.DoubleSide;
  const [rx, rz] = F.W(W((s0 + s1) / 2), -B - D / 2);
  cb.b.add(roofM, hipRoof(s1 - s0, D, 2.0, 0.5), new THREE.Matrix4().makeRotationY(F.rot).setPosition(rx, Y(H), rz));
  box(tile, s0 - 0.4, s1 + 0.4, -B, -B + 0.55, H - 0.15, H);
  const [cx, cz] = F.W(W(L1 + 0.6), -B - 0.6);
  cb.b.add(wp, new THREE.BoxGeometry(0.7, 3.4, 0.7), new THREE.Matrix4().setPosition(cx, Y(H + 1.4), cz));
  cb.b.add(tile, new THREE.ConeGeometry(0.6, 0.6, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(cx, Y(H + 3.4), cz));
  // the street wall with green lattice panels and the gate
  const latT = textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#2f5a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.moveTo(32, -32); x.lineTo(96, 32); x.moveTo(-32, 32); x.lineTo(32, 96); x.moveTo(32, 96); x.lineTo(96, 32); x.moveTo(-32, 32); x.lineTo(32, -32); x.stroke(); });
  latT.wrapS = latT.wrapT = THREE.RepeatWrapping;
  const lat = new THREE.MeshStandardMaterial({ map: latT, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }); cb.b.setUV(lat, 0.35);
  const gate = (L / 2) - 1.0;
  box(wp, 0, gate - 0.2, -0.3, 0, -0.3, 1.0); box(wp, gate + 1.4, L, -0.3, 0, -0.3, 1.0);
  box(lat, 0, gate - 0.2, -0.16, -0.14, 1.0, 1.9); box(lat, gate + 1.4, L, -0.16, -0.14, 1.0, 1.9);
  box(green, 0, gate - 0.2, -0.18, -0.12, 1.88, 1.93); box(green, gate + 1.4, L, -0.18, -0.12, 1.88, 1.93);
  box(lat, gate, gate + 1.2, -0.16, -0.14, 0.05, 2.0); box(green, gate, gate + 1.2, -0.18, -0.12, 1.95, 2.02);
  for (const e of [gate - 0.2, gate + 1.4]) box(wp, e - 0.2, e + 0.2, -0.35, 0.05, -0.3, 2.1);
  const sign = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(64, 96, (x) => { x.fillStyle = '#d02a2a'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#fff'; x.font = 'bold 12px Arial'; x.textAlign = 'center'; x.fillText('ALARME', 32, 30); x.fillRect(10, 50, 44, 30); }) });
  cb.b.setUV(sign, 1, true);
  const [sx, sz] = F.W(W(gate + 1.4), 0.07);
  cb.b.add(sign, new THREE.BoxGeometry(0.25, 0.35, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, Y(1.6), sz));
  cb.solid(F, 0, L, -0.3, 0, Y(0), Y(1.9));
}

const mod: RefModule = { name: 'playa-villa-575', ids: [705776575], build };
export default mod;

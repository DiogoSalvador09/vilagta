// From Ricardo's photo folder (Street View 2026-05).
//  - OSM 173661424 / 173661446: the two platform canopies along the old goods shed by the railway (Rua Alfredo
//    Barreto): corrugated sheets on timber rafters, carried out from the shed wall on diagonal timber brackets over stone
//    corbels, no posts; the shed wall white over a base of cut limestone blocks.
//  - OSM 289693867 (Rua Almirante Cândido dos Reis, south front): two storeys; the ground floor faced in green-and-cream
//    patterned azulejos with white-framed windows and a dark door; a salmon band, then the upper floor in deep peach with
//    white-framed windows and roller shutters, two pink balcony slabs.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const CAN: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 173661424, a: [-604.8, -489.1], b: [-589.5, -499.7], ring: [[-606.6, -491.6], [-591.2, -502.2], [-589.5, -499.7], [-604.8, -489.1]] },
  { id: 173661446, a: [-599.3, -481.2], b: [-584.0, -491.8], ring: [[-582.1, -489.1], [-597.4, -478.5], [-599.3, -481.2], [-584.0, -491.8]] },
];
const R867: P[] = [[-56.8, 235.0], [-48.0, 232.5], [-42.7, 231.1], [-34.1, 228.8], [-31.5, 238.0], [-54.3, 244.0]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const wood = paintMat('#7a5a3a', 0.8, 0), stone = mats.tiles('#e0d0a8', 0.6);
  const sheet = new THREE.MeshStandardMaterial({ color: '#d8d6d0', roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
  for (const c of CAN) {
    // the frame on the wall edge: the canopy reaches out to o = -D
    const { F, L } = fr(c.a, c.b, c.ring), g = cb.base(c.ring), Y = (v: number) => g + v, D = 3.2, yW = 4.5, yE = 4.0;
    const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(-0.2, 0, yW), ...p(L + 0.2, 0, yW), ...p(L + 0.2, -D, yE), ...p(-0.2, -D, yE)], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, D, 0, D], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); cb.b.add(sheet, geo);
    cb.box(wood, F, -0.2, L + 0.2, -D - 0.05, -D + 0.1, Y(yE - 0.2), Y(yE));
    for (let s = 0.3; s < L; s += 3.0) {
      for (let k = 0; k < 8; k++) { const o = -D * (k + 0.5) / 8, y = yW + (yE - yW) * (k + 0.5) / 8; cb.box(wood, F, s - 0.06, s + 0.06, o - D / 16, o + D / 16, Y(y - 0.22), Y(y - 0.06)); }   // rafter
      for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6, o = -1.9 * t, y = 3.1 + 1.2 * t; cb.box(wood, F, s - 0.06, s + 0.06, o - 0.2, o + 0.2, Y(y - 0.12), Y(y + 0.12)); }   // brace
      cb.box(stone, F, s - 0.2, s + 0.2, -0.3, 0, Y(2.9), Y(3.3));                                                                              // corbel
    }
  }
  // ---- 867 ----
  {
    const { F, L } = fr([-54.3, 244.0], [-31.5, 238.0], R867), g = cb.base(R867), Y = (v: number) => g + v, G = 3.0, H = 6.1;
    const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0);
    const az = (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#b8b498'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#7a8a6a'; x.lineWidth = 2; for (let i = 0; i < 64; i += 16) for (let j = 0; j < 64; j += 16) { x.beginPath(); x.arc(i + 8, j + 8, 6, 0, 7); x.stroke(); x.beginPath(); x.moveTo(i, j + 8); x.lineTo(i + 16, j + 8); x.moveTo(i + 8, j); x.lineTo(i + 8, j + 16); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); cb.b.setUV(m, 0.5); return m; })();
    cb.mass(paintMat('#e8b878', 0.9, 0), R867, Y(-0.5), Y(H));
    cb.box(az, F, 0, L, -0.02, 0.03, Y(-0.3), Y(G - 0.4));
    cb.box(paintMat('#e8a088', 0.8, 0), F, 0, L, 0, 0.05, Y(G - 0.4), Y(G));
    cb.box(mats.plaster('#eab070'), F, 0, L, -0.02, 0.02, Y(G), Y(H));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.15), Y(H));
    const win = (s: number, w: number, y0: number, y1: number) => { cb.box(wp, F, s - w / 2 - 0.1, s + w / 2 + 0.1, 0.02, 0.07, Y(y0 - 0.1), Y(y1 + 0.1)); cb.box(gl, F, s - w / 2, s + w / 2, 0.05, 0.08, Y(y0), Y(y1)); cb.box(shut, F, s - w / 2, s + w / 2, 0.07, 0.1, Y(y0 + (y1 - y0) * 0.5), Y(y1)); };
    for (let s = 1.5; s < L - 1; s += 3.4) {
      if (Math.abs(s - L * 0.25) < 1.2) { cb.box(paintMat('#3a2a22', 0.6, 0), F, s - 0.5, s + 0.5, 0.03, 0.08, Y(0), Y(2.3)); continue; }
      win(s, 1.0, 1.0, 2.1);
    }
    for (let s = 1.5; s < L - 1; s += 3.4) win(s, 1.0, G + 0.9, G + 2.1);
    for (const s of [L * 0.1, L * 0.9]) { cb.box(paintMat('#eaa098', 0.8, 0), F, s - 1.3, s + 1.3, 0, 1.0, Y(G + 0.1), Y(G + 1.1)); cb.solid(F, s - 1.3, s + 1.3, 0, 1.0, Y(G), Y(G + 1.1)); }
  }
}

const mod: RefModule = { name: 'station-canopies-867', ids: [...CAN.map((c) => c.id), 289693867], build };
export default mod;

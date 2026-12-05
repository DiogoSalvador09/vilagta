// Avenida Fernando Salgueiro Maia (N125): the Foca Azul car wash (no OSM building; the site is the island inside the
// service loop north of the avenue), from Ricardo's photo folder (Street View 2026-05, 2024-08). A tall white pylon with
// the blue "Foca Azul" panels and a seal on top by the avenue; behind it a beige tensile canopy on white posts over the
// two blue vacuum stands; at the back the self-service wash bay, a white box framed in blue with a blue-striped fascia;
// along the west side the low white wall with a band of blue tiles.
import * as THREE from 'three';
import { paintMat, textTex, Fr } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

// frame on the avenue line, running west: s = -1121 - x, o = 284 - z (north)
const F = Fr.on([-1121, 284], [-1141, 284]);
const SITE: P[] = [[-1126, 266], [-1136, 266], [-1136, 282], [-1126, 282]];

function build(cb: CB) {
  const g = cb.base(SITE), Y = (v: number) => g + v;
  const white = paintMat('#f4f4f0', 0.8, 0), blue = paintMat('#1f73b7', 0.5, 0.1), steel = paintMat('#d8dadb', 0.4, 0.5);
  const conc = paintMat('#b9b6ae', 0.95, 0);
  const canvas = new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: 0.9, side: THREE.DoubleSide });
  const tileT = textTex(64, 32, (x) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#2a6fb5'; for (let i = 0; i < 64; i += 16) x.fillRect(i + 2, 4, 12, 24); });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
  const tiles = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.5 }); cb.b.setUV(tiles, 0.5);
  // the concrete island
  cb.box(conc, F, 5.5, 14.8, 8.0, 25.5, Y(-0.3), Y(0.08));
  // the pylon
  cb.box(white, F, 7.3, 7.7, 9.8, 10.2, Y(0), Y(8.5));
  cb.box(white, F, 6.6, 8.6, 9.2, 10.8, Y(0), Y(0.45));
  const panel = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(64, 512, (x) => {
    x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 64, 512); x.fillStyle = '#1f73b7'; x.fillRect(6, 40, 52, 300);
    x.save(); x.translate(40, 320); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; x.font = 'bold 34px Arial, sans-serif'; x.fillText('FOCA AZUL', 0, 0); x.restore();
    x.fillStyle = '#1f73b7'; x.font = 'bold 14px Arial'; x.fillText('LAVAGEM', 4, 380); x.fillText('SELF', 14, 400); x.fillText('SERVICE', 2, 420);
  }) });
  cb.b.setUV(panel, 1, true);
  const [px, pz] = F.W(7.5, 9.6);
  cb.b.add(panel, new THREE.BoxGeometry(0.7, 5.5, 0.15), new THREE.Matrix4().makeRotationY(F.rot).setPosition(px, Y(5.2), pz));
  // the seal on top: a body and a raised head
  const seal = paintMat('#2a7cc4', 0.4, 0.1);
  cb.b.add(seal, new THREE.SphereGeometry(0.45, 12, 8).scale(1, 1.6, 0.8), new THREE.Matrix4().setPosition(px, Y(9.2), pz));
  cb.b.add(seal, new THREE.SphereGeometry(0.25, 10, 8), new THREE.Matrix4().setPosition(px, Y(10.1), pz));
  // the canopy over the vacuum stands
  const s0 = 6.5, s1 = 12.0, o0 = 12.0, o1 = 17.0, H = 3.4;
  for (const s of [s0, s1]) for (const o of [o0, o1]) cb.box(white, F, s - 0.08, s + 0.08, o - 0.08, o + 0.08, Y(0), Y(H));
  {
    const n = 8, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = i / n, v = j / n, s = s0 + (s1 - s0) * u, o = o0 + (o1 - o0) * v;
      const y = Y(H + 0.9 * (1 - Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2) - 0.15 * Math.sin(Math.PI * u));
      const [x, z] = F.W(s, o); pos.push(x, y, z);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    cb.b.add(canvas, geo);
  }
  for (const s of [8.2, 10.4]) {
    cb.box(blue, F, s - 0.35, s + 0.35, 14.2, 14.8, Y(0.05), Y(1.5));
    cb.box(steel, F, s - 0.05, s + 0.05, 14.4, 14.6, Y(1.5), Y(2.4));
    cb.box(paintMat('#e8c43a', 0.6, 0), F, s - 0.2, s + 0.2, 14.15, 14.2, Y(1.0), Y(1.3));
  }
  // the wash bay at the back
  cb.box(white, F, 9.0, 14.5, 20.5, 25.0, Y(0), Y(3.6));
  cb.solid(F, 9.0, 14.5, 20.5, 25.0, Y(0), Y(3.6));
  cb.box(blue, F, 8.9, 14.6, 20.4, 25.1, Y(3.6), Y(4.2));
  for (const s of [9.0, 14.5]) cb.box(blue, F, s - 0.15, s + 0.15, 20.35, 20.5, Y(0), Y(3.6));
  cb.box(paintMat('#2b2f33', 0.8, 0), F, 9.6, 13.9, 20.45, 20.5, Y(0.05), Y(3.0));      // the open bay
  const fas = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(512, 48, (x) => { x.fillStyle = '#1f73b7'; x.fillRect(0, 0, 512, 48); x.fillStyle = '#fff'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('FOCA AZUL · AUTO LAVAGEM', 256, 34); }) });
  cb.b.setUV(fas, 1, true);
  const [fx, fz] = F.W(11.75, 20.35);
  cb.b.add(fas, new THREE.BoxGeometry(5.5, 0.55, 0.05), new THREE.Matrix4().makeRotationY(F.rot).setPosition(fx, Y(3.9), fz));
  // the west wall with its band of blue tiles
  cb.box(white, F, 19.6, 19.9, 1.5, 40.0, Y(-0.3), Y(1.3));
  cb.box(tiles, F, 19.55, 19.6, 1.5, 40.0, Y(0.7), Y(1.0));
}

const mod: RefModule = { name: 'salgueiro-foca-azul', ids: [], build };
export default mod;

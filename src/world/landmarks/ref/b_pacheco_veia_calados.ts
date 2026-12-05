// Avenida Ministro Duarte Pacheco: the long pink block over a colonnade with the Panificação & Pastelaria Veia &
// Calados (OSM 377271876 and its northern neighbour 377271874; OSM gives two storeys, the photos show four), from
// Ricardo's photo folder (Street View 2026-05). West fronts on the street. The ground floor is set back behind a row of
// round pink columns carrying the first floor; cream soffit and walls behind, shop glazing; above, salmon-pink render
// with cream bands at each floor, cream-framed windows with white roller shutters, white-railed balconies here and
// there; a cream cornice. The bakery's cream banner with red "VEIA & CALADOS" lettering hangs between two columns.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const G = 3.2, FL = 2.9, NF = 3, EAVE = G + NF * FL + 0.4, BACK = 2.4;
const LOTS: { id: number; a: P; b: P; ring: P[]; shop?: boolean }[] = [
  { id: 377271876, a: [-174.2, 395.8], b: [-170.6, 410.5], ring: [[-157.7, 391.8], [-154.6, 404.0], [-155.9, 404.4], [-155.4, 406.7], [-170.6, 410.5], [-174.2, 395.8]], shop: true },
  { id: 377271874, a: [-170.6, 410.5], b: [-167.5, 424.1], ring: [[-150.5, 419.8], [-167.5, 424.1], [-170.6, 410.5], [-155.4, 406.7], [-154.6, 409.6], [-153.2, 409.2]] },
];

function build(cb: CB) {
  const pink = mats.plaster('#f7d8ca'), cream = paintMat('#f1e4cf', 0.85, 0), white = paintMat('#f6f5f1', 0.6, 0);
  const shut = paintMat('#eeeeea', 0.55, 0), gl = glassMat(), colM = paintMat('#f3cdbd', 0.8, 0);
  const banner = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, map: textTex(512, 160, (x) => {
    x.fillStyle = '#f3ead8'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#b0302a'; x.lineWidth = 4; x.strokeRect(4, 4, 504, 152);
    x.fillStyle = '#c0302a'; x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('VEIA & CALADOS', 256, 42);
    x.fillStyle = '#3a4a8a'; x.fillRect(176, 52, 160, 14);
    x.fillStyle = '#7a4a2a'; x.font = 'bold 14px Arial'; x.fillText('PANIFICAÇÃO & PASTELARIA', 256, 92); x.fillText('PÃO • BOLOS • SALGADOS', 256, 140);
    for (const [cx, cy] of [[60, 100], [120, 120], [400, 100], [460, 120]]) { x.fillStyle = '#d9a35a'; x.beginPath(); x.ellipse(cx, cy, 26, 14, 0, 0, 7); x.fill(); }
  }) });
  cb.b.setUV(banner, 1, true);
  for (const lot of LOTS) {
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    const north = F.W(1, 0)[1] < F.W(0, 0)[1];                    // s grows to the north
    // the upper block on the full outline, the ground floor set back behind the colonnade
    const gRing = lot.ring.map((p): P => {
      for (const [q, s] of [[lot.a, 0], [lot.b, L]] as [P, number][]) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05) {
        const s0 = Math.hypot(p[0] - F.W(0, 0)[0], p[1] - F.W(0, 0)[1]) < 0.05 ? 0 : L; void s; return F.W(s0, -BACK);
      }
      return p;
    });
    cb.mass(paintMat('#f7d8ca', 0.9, 0), lot.ring, Y(G - 0.2), Y(EAVE));
    cb.mass(paintMat('#f1e4cf', 0.9, 0), gRing, Y(-0.5), Y(G - 0.2));
    cb.box(pink, F, 0, L, -0.02, 0.02, Y(G - 0.3), Y(EAVE));
    cb.box(white, F, 0, L, -BACK, 0, Y(G - 0.35), Y(G - 0.25));                      // the soffit
    cb.box(cream, F, -0.02, L + 0.02, -0.05, 0.12, Y(G - 0.3), Y(G + 0.1));          // the beam over the columns
    cb.box(cream, F, -0.05, L + 0.05, -0.05, 0.25, Y(EAVE - 0.2), Y(EAVE + 0.15));   // cornice
    // the recessed ground floor: cream wall, glazing between piers
    cb.box(cream, F, 0, L, -BACK - 0.02, -BACK + 0.02, Y(-0.3), Y(G - 0.3));
    for (let s = 0.6; s + 2.4 < L; s += 3.3) {
      cb.box(gl, F, s, s + 2.4, -BACK + 0.02, -BACK + 0.05, Y(0.1), Y(2.6));
      cb.box(white, F, s - 0.06, s + 2.46, -BACK + 0.02, -BACK + 0.08, Y(2.6), Y(2.7));
    }
    // round columns along the front line
    const n = Math.max(2, Math.round(L / 3.3));
    for (let i = 0; i <= n; i++) {
      const s = 0.3 + i * ((L - 0.6) / n);
      cb.geo(colM, new THREE.CylinderGeometry(0.26, 0.26, G - 0.3, 12), F, s, -0.35, Y((G - 0.3) / 2));
      cb.solid(F, s - 0.26, s + 0.26, -0.61, -0.09, Y(0), Y(G - 0.3));
    }
    // upper floors
    for (let f = 0; f < NF; f++) {
      const y0 = G + f * FL;
      cb.box(cream, F, 0, L, 0, 0.06, Y(y0 - 0.12), Y(y0 + 0.02));
      for (let s = 1.4, k = 0; s < L - 0.8; s += 3.3, k++) {
        cb.box(cream, F, s - 0.72, s + 0.72, 0, 0.08, Y(y0 + 0.65), Y(y0 + 2.35));
        cb.box(gl, F, s - 0.6, s + 0.6, 0.06, 0.1, Y(y0 + 0.75), Y(y0 + 2.25));
        cb.box(shut, F, s - 0.6, s + 0.6, 0.08, 0.11, Y(y0 + 1.6), Y(y0 + 2.25));
        if ((k + f + (lot.shop ? 0 : 1)) % 3 === 0) {
          cb.box(white, F, s - 1.2, s + 1.2, 0, 0.8, Y(y0 + 0.55), Y(y0 + 0.68));
          cb.box(white, F, s - 1.2, s + 1.2, 0.74, 0.8, Y(y0 + 1.6), Y(y0 + 1.66));
          for (let r = s - 1.15; r <= s + 1.15; r += 0.12) cb.box(white, F, r, r + 0.02, 0.75, 0.78, Y(y0 + 0.68), Y(y0 + 1.6));
        }
      }
    }
    if (lot.shop) {
      const s1 = north ? L - 1.2 : 1.2, s0 = north ? L - 6.6 : 6.6, m = (s0 + s1) / 2;
      const [x, z] = F.W(m, -0.4);
      cb.b.add(banner, new THREE.BoxGeometry(Math.abs(s1 - s0), 1.4, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(north ? 1 : -1, 1, 1)).setPosition(x, Y(2.2), z));
    }
  }
}

const mod: RefModule = { name: 'pacheco-veia-calados', ids: LOTS.map((l) => l.id), build };
export default mod;

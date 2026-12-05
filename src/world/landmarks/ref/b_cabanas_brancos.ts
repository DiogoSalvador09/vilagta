// Rua Mestre Manuel Cabanas / Rua Professor Egas Moniz, the white five-storey blocks facing south over the car park
// (OSM 1031040442, 1031040443, 1031040444), from Ricardo's photo folder (Street View 2019-08). White render; in each
// flat's bay a pair of balconies whose solid white fronts carry two dark-green X-lattice panels, some of them glazed in
// above in green-framed windows; roller-shuttered windows behind; a pale-green pilaster strip between the flats; on the
// ground floor shops and stair doors behind white grilles.
import * as THREE from 'three';
import { paintMat, textTex, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const G = 3.2, FL = 2.85, NF = 4, EAVE = G + NF * FL + 0.3, UNIT = 7.4;
const LOTS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 1031040444, a: [-578.6, 165.4], b: [-534.9, 153.1], ring: [[-581.8, 152.5], [-538.1, 140.5], [-535.1, 151.4], [-534.9, 153.1], [-578.6, 165.4], [-579.1, 163.6]] },
  { id: 1031040443, a: [-593.6, 167.1], b: [-579.1, 163.6], ring: [[-582.1, 151.4], [-581.8, 152.5], [-579.1, 163.6], [-593.6, 167.1], [-596.4, 155.1]] },
  { id: 1031040442, a: [-535.1, 151.4], b: [-520.8, 147.5], ring: [[-520.8, 147.5], [-535.1, 151.4], [-538.1, 140.5], [-538.4, 139.3], [-524.1, 135.4]] },
];
const fr = (a: P, b: P, ring: P[]) => { try { return front(a, b, ring); } catch { return front(b, a, ring); } };

function build(cb: CB) {
  const white = paintMat('#f3f3ef', 0.85, 0), green = paintMat('#2f5d45', 0.6, 0.1), pale = paintMat('#c9d9b8', 0.85, 0);
  const shut = paintMat('#ecebe5', 0.55, 0), gl = glassMat(), dark = paintMat('#3b4144', 0.3, 0.3);
  const lat = textTex(64, 64, (x) => {
    x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#2f5d45'; x.lineWidth = 5; x.strokeRect(3, 3, 58, 58);
    x.beginPath(); x.moveTo(4, 4); x.lineTo(60, 60); x.moveTo(60, 4); x.lineTo(4, 60); x.stroke();
  });
  const latM = new THREE.MeshStandardMaterial({ map: lat, roughness: 0.7 }); cb.b.setUV(latM, 1, true);
  const grilleT = textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#f4f4f0'; for (let i = 0; i < 8; i++) x.fillRect(i * 8 + 2, 0, 3, 64); x.fillRect(0, 30, 64, 4); });
  grilleT.wrapS = grilleT.wrapT = THREE.RepeatWrapping;
  const grille = new THREE.MeshStandardMaterial({ map: grilleT, transparent: true, alphaTest: 0.4, roughness: 0.5 }); cb.b.setUV(grille, 0.6);
  let k = 0;
  for (const lot of LOTS) {
    const { F, L } = fr(lot.a, lot.b, lot.ring);
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    cb.mass(paintMat('#f3f3ef', 0.85, 0), lot.ring, Y(-0.5), Y(EAVE));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(EAVE));                          // the painted face
    cb.box(white, F, -0.05, L + 0.05, -0.05, 0.15, Y(EAVE - 0.1), Y(EAVE + 0.35));    // parapet
    const n = Math.max(1, Math.round(L / UNIT)), U = L / n;
    for (let i = 0; i < n; i++) {
      const u0 = i * U, u1 = u0 + U;
      cb.box(pale, F, u0, u0 + 0.35, 0.0, 0.06, Y(G), Y(EAVE - 0.1));                 // pilaster strip
      // ground floor: two shopfronts / a stair door behind white grilles
      for (const [s0, s1] of [[u0 + 0.5, u0 + U / 2 - 0.3], [u0 + U / 2 + 0.3, u1 - 0.4]]) {
        cb.box(dark, F, s0, s1, 0.02, 0.04, Y(0.15), Y(2.6));
        const w = s1 - s0, pg = new THREE.PlaneGeometry(w, 2.45), [x, z] = F.W((s0 + s1) / 2, 0.08);
        cb.b.add(grille, pg, new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(1.375), z));
      }
      cb.box(white, F, u0, u1, 0, 0.25, Y(G - 0.25), Y(G));
      for (let f = 0; f < NF; f++, k++) {
        const y0 = G + f * FL;
        for (const [b0, b1] of [[u0 + 0.5, u0 + U / 2 - 0.15], [u0 + U / 2 + 0.15, u1 - 0.15]]) {
          const mid = (b0 + b1) / 2;
          // the windows behind
          cb.box(gl, F, b0 + 0.3, b1 - 0.3, 0.02, 0.04, Y(y0 + 0.15), Y(y0 + 2.3));
          cb.box(shut, F, b0 + 0.3, b1 - 0.3, 0.02, 0.05, Y(y0 + 1.5), Y(y0 + 2.3));
          // slab and solid front, its two lattice panels
          cb.box(white, F, b0, b1, 0, 1.1, Y(y0 - 0.15), Y(y0 + 0.05));
          cb.box(white, F, b0, b1, 1.0, 1.1, Y(y0 + 0.05), Y(y0 + 1.05));
          for (const c of [b0 + 0.55, b1 - 0.55]) cb.box(latM, F, c - 0.4, c + 0.4, 1.1, 1.12, Y(y0 + 0.2), Y(y0 + 0.95));
          for (const s of [b0, b1 - 0.1]) cb.box(white, F, s, s + 0.1, 0, 1.1, Y(y0 + 0.05), Y(y0 + 1.05));
          // some balconies glazed in with green frames
          if ((k * 5 + (mid > u0 + U / 2 ? 1 : 0)) % 7 === 3) {
            cb.box(gl, F, b0, b1, 1.02, 1.05, Y(y0 + 1.05), Y(y0 + 2.6));
            for (let m = 0; m <= 4; m++) { const s = b0 + ((b1 - b0) * m) / 4; cb.box(green, F, s - 0.03, s + 0.03, 1.0, 1.08, Y(y0 + 1.05), Y(y0 + 2.6)); }
            cb.box(green, F, b0, b1, 1.0, 1.08, Y(y0 + 2.55), Y(y0 + 2.62));
          }
        }
      }
    }
  }
}

const mod: RefModule = { name: 'cabanas-brancos', ids: LOTS.map((l) => l.id), build };
export default mod;

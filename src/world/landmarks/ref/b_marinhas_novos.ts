// Rua das Marinhas, west end: the three new blocks of flats in a row (OSM 526930086, 1300454526, 526930087; built
// after 2019), from Ricardo's photo folder (Street View 2026-05). Fronts on the south (the street side, towards the larger z). Each block: a ground floor faced
// in dark grey stone up to the sills; in the middle the stair tower clad in dark grey horizontal slats, a glass door at
// its foot under a white canopy; either side a flat per floor behind a deep balcony framed in white slabs and walls,
// fronted in green-grey glass or a grey steel rail, grey awnings rolled down over some; sliding doors behind.
import * as THREE from 'three';
import { paintMat, textTex, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const G = 3.0, FL = 2.9, NF = 3, EAVE = G + NF * FL + 0.3;
const LOTS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 526930086, a: [-945.5, -239.9], b: [-929.8, -243.9], ring: [[-933.9, -260.0], [-929.8, -243.9], [-945.5, -239.9], [-949.6, -256.0]] },
  { id: 1300454526, a: [-929.8, -243.9], b: [-913.4, -248.3], ring: [[-933.9, -260.0], [-917.8, -264.0], [-913.4, -248.3], [-929.8, -243.9]] },
  { id: 526930087, a: [-913.4, -248.3], b: [-897.8, -253.1], ring: [[-901.4, -268.6], [-897.8, -253.1], [-913.4, -248.3], [-917.8, -264.0]] },
];
const fr = (a: P, b: P, ring: P[]) => { try { return front(a, b, ring); } catch { return front(b, a, ring); } };

function build(cb: CB) {
  const white = paintMat('#f4f4f1', 0.8, 0), wall = paintMat('#dcdcd8', 0.85, 0), grey = paintMat('#55595d', 0.7, 0);
  const awn = paintMat('#5d6064', 0.95, 0), steel = paintMat('#6e7276', 0.4, 0.5), gl = glassMat();
  const glassRail = new THREE.MeshStandardMaterial({ color: '#7f9a92', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.6 });
  const slatT = textTex(64, 64, (x) => { x.fillStyle = '#3f4347'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5a5f63'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 8, 64, 5); });
  slatT.wrapS = slatT.wrapT = THREE.RepeatWrapping;
  const slats = new THREE.MeshStandardMaterial({ map: slatT, roughness: 0.7 }); cb.b.setUV(slats, 0.5);
  const stoneT = textTex(128, 64, (x) => { x.fillStyle = '#4e5256'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#3b3e41'; x.lineWidth = 2; for (let r = 0; r < 2; r++) { x.strokeRect(0, r * 32, 128, 32); x.beginPath(); x.moveTo(r ? 32 : 96, r * 32); x.lineTo(r ? 32 : 96, r * 32 + 32); x.stroke(); } });
  stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping;
  const stone = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.8 }); cb.b.setUV(stone, 1.2);
  let k = 0;
  for (const lot of LOTS) {
    const { F, L } = fr(lot.a, lot.b, lot.ring), g = cb.base(lot.ring), Y = (v: number) => g + v, m = L / 2;
    cb.mass(paintMat('#f4f4f1', 0.8, 0), lot.ring, Y(-0.5), Y(EAVE));
    cb.box(wall, F, 0, L, -0.02, 0.02, Y(-0.3), Y(EAVE));
    cb.box(white, F, -0.05, L + 0.05, 0, 1.5, Y(EAVE - 0.3), Y(EAVE + 0.2));               // roof slab
    // ground floor: stone up to the sills, windows above it
    cb.box(stone, F, 0, L, 0.0, 0.25, Y(-0.3), Y(1.5));
    for (const c of [2.0, 5.0, L - 5.0, L - 2.0]) cb.box(gl, F, c - 0.9, c + 0.9, 0.03, 0.06, Y(1.6), Y(2.7));
    // the stair tower
    cb.box(slats, F, m - 1.2, m + 1.2, 0, 1.6, Y(G - 0.2), Y(EAVE + 0.4));
    cb.box(gl, F, m - 0.8, m + 0.8, 1.55, 1.62, Y(0), Y(2.5)); cb.box(white, F, m - 1.1, m + 1.1, 0, 1.9, Y(2.5), Y(2.7));
    cb.box(grey, F, m - 1.2, m + 1.2, 0.25, 1.6, Y(-0.3), Y(0.05));
    cb.solid(F, m - 1.2, m + 1.2, 0, 1.6, Y(0), Y(EAVE));
    // the flats either side
    for (const [s0, s1] of [[0.1, m - 1.3], [m + 1.3, L - 0.1]]) {
      for (let f = 0; f < NF; f++, k++) {
        const y0 = G + f * FL;
        cb.box(white, F, s0 - 0.1, s1 + 0.1, 0, 1.5, Y(y0 - 0.25), Y(y0 + 0.05));                   // slab
        cb.box(gl, F, s0 + 0.3, s1 - 0.3, 0.03, 0.06, Y(y0 + 0.1), Y(y0 + 2.3));                   // sliding doors
        for (let i = 1; i < 4; i++) { const s = s0 + 0.3 + i * ((s1 - s0 - 0.6) / 4); cb.box(steel, F, s - 0.03, s + 0.03, 0.03, 0.08, Y(y0 + 0.1), Y(y0 + 2.3)); }
        if ((k + f) % 2) cb.box(glassRail, F, s0, s1, 1.42, 1.46, Y(y0 + 0.05), Y(y0 + 1.05));
        else { cb.box(steel, F, s0, s1, 1.4, 1.46, Y(y0 + 1.0), Y(y0 + 1.05)); for (let s = s0; s <= s1; s += 0.11) cb.box(steel, F, s, s + 0.02, 1.42, 1.44, Y(y0 + 0.05), Y(y0 + 1.0)); }
        if ((k * 3 + f) % 4 === 1) cb.box(awn, F, s0 + 0.2, s1 - 0.2, 1.3, 1.36, Y(y0 + 1.2), Y(y0 + 2.6));
      }
      // end walls of the balconies, white
      for (const s of [s0 - 0.1, s1]) cb.box(white, F, s, s + 0.15, 0, 1.5, Y(G - 0.25), Y(EAVE - 0.3));
    }
  }
}

const mod: RefModule = { name: 'marinhas-novos', ids: LOTS.map((l) => l.id), build };
export default mod;

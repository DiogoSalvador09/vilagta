// EN125 and its side streets, the leftovers (x -1040 .. -2750), from Google Street View looked up from the road\n(2026-05, reference only; data/sv-look s-avenida-fernando-salgueiro-maia-*), each front written left to right as\nStreet View shows it (en125Kit specFront): the white cottages under tile roofs with blue, green or yellow trims, the\npale blue cottage, the villas behind their walls.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, gardenWall, pentRoof, type FrontSpec } from './en125Kit';
import * as THREE from 'three';
import { hipRoof } from '../kit';
import { tileMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374538442: { a: [-1201.8, 292.9], b: [-1197.3, 291.6], L: 4.7, h: [3.8, 3.8], ring: [[-1201.8, 292.9], [-1203.9, 285.4], [-1199.3, 284.2], [-1197.3, 291.6]] },
  374538440: { a: [-1196.2, 289], b: [-1190.3, 287.3], L: 6.1, h: [6.4, 8.7], ring: [[-1192.9, 277.9], [-1190.3, 287.3], [-1196.2, 289], [-1198.7, 279.6]] },
  374561855: { a: [-1455.5, 385.2], b: [-1463.3, 385.2], L: 7.8, h: [7.3, 8.3], ring: [[-1455.5, 385.2], [-1455.2, 395.8], [-1463.2, 395.9], [-1463.3, 385.2]] },
  375090664: { a: [-1674.8, 423.9], b: [-1667.2, 422], L: 7.8, h: [2.9, 4.9], ring: [[-1674.8, 423.9], [-1678.1, 411.4], [-1670, 409.6], [-1667.2, 422]] },
  375090670: { a: [-1777, 446.4], b: [-1768.2, 444.1], L: 9.1, h: [3.6, 4.7], ring: [[-1768.2, 444.1], [-1777, 446.4], [-1779.4, 437.8], [-1770.6, 435.4]] },
  375090676: { a: [-1840.6, 463.9], b: [-1832.5, 461.7], L: 8.4, h: [3.4, 4.7], ring: [[-1832.5, 461.7], [-1840.6, 463.9], [-1842.7, 456.1], [-1834.7, 453.9]] },
  375090678: { a: [-1859.1, 471.2], b: [-1855.3, 470], L: 4.0, h: [3.3, 4.3], ring: [[-1860.4, 451.4], [-1857.4, 461.2], [-1854.7, 460.4], [-1854.5, 460.8], [-1855.1, 461], [-1851.6, 472.1], [-1851.2, 473.4], [-1853.9, 474.2], [-1855.3, 470], [-1859.1, 471.2], [-1860.3, 467.4], [-1864.9, 452.7]] },
  375090687: { a: [-1904.8, 488.6], b: [-1899.4, 487], L: 5.6, h: [3.6, 5.1], ring: [[-1899.4, 487], [-1904.8, 488.6], [-1909.6, 474.8], [-1903.3, 473.1]] },
  375102322: { a: [-2482.1, 643.7], b: [-2473.5, 641], L: 9.0, h: [3.6, 4.3], ring: [[-2482.1, 643.7], [-2483.7, 638.3], [-2474.7, 635.5], [-2474.3, 636.6], [-2472.6, 636], [-2469.8, 645], [-2471.7, 645.5], [-2473.1, 640.9], [-2473.5, 641]] },
  375102323: { a: [-2509.7, 654], b: [-2506.5, 652.9], L: 3.4, h: [3, 3.6], ring: [[-2509.7, 654], [-2511.5, 649.6], [-2508.3, 648.4], [-2506.5, 652.9]] },
  1031037764: { a: [-2753.2, 723.3], b: [-2745.7, 721.2], L: 7.8, h: [4.8, 6], ring: [[-2745.7, 721.2], [-2753.2, 723.3], [-2755.7, 714.8], [-2748.1, 712.6]] },
  1300740861: { a: [-2526.8, 654.8], b: [-2522.9, 653.4], L: 4.1, h: [6.4, 6.9], ring: [[-2529.8, 648.5], [-2527.1, 646.9], [-2522.9, 653.4], [-2526.8, 654.8]] },
};
const S: Record<number, FrontSpec> = {
  // round 14/15 audit (pano (-1194.3, 300.6) looking 345): a cream two-storey villa, two arches of an open porch below,
  // two French windows on a white lattice balcony above; 374538442 left of it is a white one-storey house with a grey
  // roller garage door and a window under a red tile roof
  374538440: { wall: '#f2e4c2', dado: [0.45, '#c49a7a'], row: 'a a', up: 'B B', bal: '#f4f4f1', eave: true },
  374538442: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'G w', floors: 0, eave: true },
  // audit round 34 (pano (-1459.4, 373.1) looking 164; s from the east): cream, an arched porch of two bays below, the
  // upper floor white with a shuttered window at the east end, a hipped tile roof (build())
  374561855: { wall: '#f2e2b8', dado: [0.3, '#e2d4b0'], row: 'a a', up: 'l:#f4f4f1 - -', eave: true },
  375090664: { wall: '#f6f6f3', dado: [0.4, '#2f5fc8'], trim: '#2f5fc8', row: 'l:#4a78b8 d l:#4a78b8', eave: true },
  375090670: { wall: '#f6f6f3', dado: [0.4, '#e6c25a'], row: 'w d w', eave: true },
  375090676: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'l:#2f6a46 p l:#2f6a46', eave: true },
  375090678: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], trim: '#6a4a33', row: 'w d:#6a4a33', floors: 0, eave: true },
  375090687: { wall: '#f6f6f3', dado: [0.3, '#dedcd5'], row: 'g:#e9e9e5 w', floors: 0 },
  375102322: { wall: '#bccde2', dado: [0.4, '#f2f2ee'], trim: '#f4f4f1', row: 'c l:#f4f4f1', eave: true },
  375102323: { wall: '#f6f6f3', row: 'g:#3a3a38' },
  1031037764: { wall: '#efe2c4', dado: [0.5, '#d9c49a'], trim: '#e6dccb', row: 'l:#2f6a46 p l:#2f6a46', eave: true },
  1300740861: { wall: '#f6f6f3', tiles: ['#c86a3a', '#e8a070'], row: 'g w w', eave: true },
};

function build(cb: CB) {
  const H: Record<number, { F: any; g: number }> = {};
  for (const id of Object.keys(S).map(Number)) H[id] = specFront(cb, D[id], S[id], house, mats) as any;
  // round 31 audit: hipped terracotta roofs over the villa and its annex (the aerial roof read flat), the pent tile roof
  // over the villa's arched porch
  pentRoof(cb, H[374538440].F, -0.2, D[374538440].L + 0.2, H[374538440].g + 3.0, 0.9, 0.4);
  for (const [id, dv] of [[374538440, [-2.55, -9.4]], [374538442, [-2.05, -7.45]], [374561855, [0.15, 10.6]]] as [number, [number, number]][]) {
    const r = D[id].ring, cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[1], 0) / r.length;
    const dl = Math.hypot(dv[0], dv[1]), m = new THREE.Mesh(hipRoof(dl, D[id].L, 1.6), tileMat('#c86a48'));
    m.position.set(cx, H[id].g + D[id].h[0], cz); m.rotation.y = Math.atan2(-dv[1], dv[0]); m.castShadow = true; cb.extras.push(m);
  }
  // 374561855's front: a low red-brick wall with black railings, a white baluster stretch at the east end, gate piers
  gardenWall(cb, [-1452.8, 380.4], [-1456.2, 380.4], { h: 0.9, c: '#f2f1ec', rail: 1.3, bal: true });
  gardenWall(cb, [-1456.2, 380.4], [-1466.5, 380.4], { h: 0.5, c: '#b8563e', cap: '#c06a50', rail: 1.6, railC: '#1e1f21' });
  // the fences along the back of the pavement in front of 374538442 / 374538440 (3.5 m out from the villa's front),
  // left to right: a grey slatted gate on a white wall, a grey slatted fence on a rubble-stone plinth, a white lattice on
  // the villa's low cream wall, white lattice sliding gates
  const P = (s: number): P => [-1196.2 + 0.961 * s + 0.277 * 3.5, 289 - 0.277 * s + 0.961 * 3.5];
  gardenWall(cb, P(-8.6), P(-4.5), { h: 0.3, c: '#f2f1ec', rail: 1.65, screen: '#a9adb0' });
  gardenWall(cb, P(-4.5), P(0), { h: 0.75, c: '#c8b496', rail: 1.55, screen: '#a9adb0' });
  gardenWall(cb, P(0), P(6.3), { h: 0.55, c: '#f2e4c2', rail: 1.45, railC: '#f4f4f1' });
  gardenWall(cb, P(6.3), P(10.7), { h: 0.1, c: '#f2f1ec', rail: 1.8, railC: '#f4f4f1' });
}

const mod: RefModule = { name: 'en125-t14', ids: [374538440, 374538442, 374561855, 375090664, 375090670, 375090676, 375090678, 375090687, 375102322, 375102323, 1031037764, 1300740861], build };
export default mod;

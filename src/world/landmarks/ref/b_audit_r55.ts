// 173661463, the old railway goods shed by the Rotunda Norte (audit rounds 28 / 55; Google Street View at the real pano
// (-1015.7, -281.5) looking 110, 2026-05, reference only; data/sv-look r28_12, r55_8). The game drew a tidy white house
// with a door and windows. Street View: a derelict shed, weathered grey render streaked dark, roofless, its window
// openings empty with broken frames, a tall gable at the north-west end, graffiti along the lower wall; in front a dry
// grass lot behind a ~1.8 m green weld-mesh fence along the road (the lot is scrub in roadFixes.ts).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat, textTex } from './kit';
import { lineFrame } from './en125Kit';

const RING: P[] = [[-991.8, -270.3], [-1002.5, -288.4], [-970.3, -307.2], [-968, -303.2], [-956.6, -309.9], [-948.3, -295.8]];

function build(cb: CB) {
  const wall = mats.weathered('#b8b6ae');
  const win = (s: number) => ({ kind: 'win' as const, s, w: 2.6, y0: 2.6, h: 1.4, col: '#3a3c3e', fill: 'bars' as const, frame: { c: '#c8c6be', w: 0.1 } });
  // the long face toward the road, the 21 m ring edge facing south-west (s from the north-west gable end, as the photo
  // reads left to right): three empty window holes of different widths, a boarded door between the last two
  const h = house(cb, { a: [-1002.5, -288.4], b: [-991.8, -270.3], ring: RING, eave: 5.4, parapet: 5.8, roof: false, wall,
    openings: [{ ...win(6.2), w: 2.8 }, { ...win(11.4), w: 2.2, y0: 2.8, h: 1.1 }, win(16.4), { kind: 'door', s: 13.6, w: 1.0, y0: 0.05, h: 2.2, col: '#5a3a28', fill: 'panels', frame: { c: '#c8c6be', w: 0.1 } }] });
  // the tall north-west gable running back from the road
  house(cb, { a: [-970.3, -307.2], b: [-1002.5, -288.4], ring: RING, mass: false, roof: false, eave: 6.7, wall, openings: [] });
  // graffiti along the lower wall
  const gr = textTex(512, 64, (x) => { x.clearRect(0, 0, 512, 64); x.lineWidth = 4; x.font = 'bold 44px Arial'; x.strokeStyle = '#2a4a8a'; x.strokeText('BOOM', 20, 50); x.strokeStyle = '#c83a2a'; x.strokeText('IPO', 200, 48); x.strokeStyle = '#3a6ab8'; x.strokeText('DROIS', 320, 50); });
  cb.plane(gr, h.F, 10.5, 0.03, h.g + 1.2, 20, 1.6, { transparent: true });
  // the fence along the road, ~4 m out from the long face and running on past its south-east end
  const a: P = [-1006.3, -286.5], b: P = [-992.1, -263.1], { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b));
  const green = paintMat('#2f6a3a', 0.5, 0.4), mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 1.8);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 1.8); cb.box(green, F, 0, L, -0.015, 0.015, g + 1.76, g + 1.8); cb.solid(F, 0, L, -0.05, 0.05, g, g + 1.8);
}

const mod: RefModule = { name: 'audit-r55', ids: [173661463], build };
export default mod;

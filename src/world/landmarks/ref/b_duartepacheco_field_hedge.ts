// The sports ground's street edge on Av. Ministro Duarte Pacheco (no OSM way), from Google Street View at its pano
// (-85.7, 788.8) looking 274 (2026-05, reference only; data/sv-look rs6, 9 Dec 2026): a clipped hedge ~1.2 m tall at
// the back of the pavement, a green weld-mesh fence on posts rising behind it to ~2.5 m, the pitches' advertising
// banners beyond. Parallel to the pitches' east edge (OSM pitch areas), 3 m west of the pano, z 765 .. 812.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame } from './en125Kit';

const xAt = (z: number) => -88.8 + (z - 789) * 8.3 / 31.3;
const A: P = [xAt(765), 765], B: P = [xAt(812), 812];

function build(cb: CB) {
  const { F, L } = lineFrame(A, B), g = Math.min(cb.ground(A), cb.ground(B));
  const hedge = paintMat('#3d5f2c', 0.95, 0), dark = paintMat('#33522a', 0.95, 0), post = paintMat('#2f5a3a', 0.5, 0.4);
  cb.box(hedge, F, 0, L, -0.45, 0.45, g, g + 1.2);
  for (let s = 0.7; s < L; s += 1.4) cb.box(dark, F, s, s + 0.5, -0.47, 0.47, g + 0.2, g + 1.15);   // a little clipped unevenness
  cb.solid(F, 0, L, -0.45, 0.45, g, g + 1.2);
  // the mesh fence just behind (west of) the hedge: posts every 2.5 m, top and middle rails, see-through mesh
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f5a3a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.62, -0.56, g, g + 2.5);
  for (const y of [1.25, 2.45]) cb.box(post, F, 0, L, -0.62, -0.58, g + y, g + y + 0.04);
  cb.box(mesh, F, 0, L, -0.6, -0.59, g + 1.2, g + 2.45);
}

const mod: RefModule = { name: 'duartepacheco-field-hedge', ids: [], build };
export default mod;

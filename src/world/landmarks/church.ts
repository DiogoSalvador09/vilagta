// Igreja Matriz de Nossa Senhora da Encarnação: the Pombaline facade on the praça's north side, built as an
// overlay on the generic extrusion of its OSM footprint (way 285873597, 16.6 m = the cornice height):
// rusticated limestone corner pilasters, architrave/frieze/cornice, pediment with oculus, flame urns on the
// corners, iron cross on a scrolled pedestal, the carved door frame with its segmental pediment and the
// grilled window above (refs: Commons photos by Vitor Oliveira and others). Tiled roofs over nave + chancel.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import { Batch, beam, gableRoof, lathe, paintMat, plasterMat, stoneMat, tileMat, trs } from './kit';

/** Facade frame: midpoint of the front edge, rotation that maps local +x along it (west->east) and +z out to the square. */
const F = { x: -3.95, z: -28.55, rot: 0.274, half: 7.95 };

export function buildChurch(terrain: Terrain): THREE.Group {
  const b = new Batch();
  const wall = plasterMat('#f5f3ec');
  const lime = stoneMat('#e2dac7');
  const rustic = stoneMat('#ddd4bf', true);
  const iron = paintMat('#1b1c1d', 0.55, 0.55);
  const door = paintMat('#2c4a3b', 0.55, 0.05);
  const doorPanel = paintMat('#345646', 0.5, 0.05);
  const glass = new THREE.MeshStandardMaterial({ color: '#141a1e', roughness: 0.2, metalness: 0.5 });
  const roof = tileMat('#b55e3b');
  b.setUV(rustic, 1.1); b.setUV(wall, 3);
  const W = F.half;

  // Wall skins: front and the two flanks of the nave (hide the generic facade windows), plinth.
  b.box(wall, W * 2 + 0.1, 17.6, 0.14, 0, -0.4, 0.07);
  for (const s of [-1, 1]) b.box(wall, 0.14, 17.6, 20.9, s * (W + 0.07), -0.4, -10.45);
  b.box(lime, W * 2 + 0.4, 1.3, 0.4, 0, -0.4, 0.2);
  // Corner pilasters (rusticated quoins) with plinth blocks and capitals; thin inner frame mouldings.
  for (const s of [-1, 1]) {
    const x = s * (W - 1.0);
    b.box(rustic, 2.1, 15.3, 0.34, x, 0.2, 0.3);
    b.box(rustic, 0.34, 15.3, 2.1, s * (W + 0.03), 0.2, -0.85); // wraps round the corner
    b.box(lime, 2.4, 1.1, 0.5, x, -0.4, 0.35);
    b.box(lime, 2.35, 0.35, 0.46, x, 15.05, 0.33);
    b.box(lime, 0.1, 13.6, 0.08, s * (W - 2.25), 0.9, 0.18);
  }
  b.box(lime, (W - 2.2) * 2, 0.1, 0.08, 0, 14.5, 0.18);
  // Entablature: architrave, frieze, cornice (stepped out), running round the corners.
  b.box(lime, W * 2 + 0.5, 0.4, 0.5, 0, 15.4, 0.25);
  b.box(wall, W * 2 + 0.3, 0.8, 0.32, 0, 15.8, 0.16);
  b.box(lime, W * 2 + 0.7, 0.25, 0.7, 0, 16.6, 0.3);
  b.box(lime, W * 2 + 1.1, 0.4, 0.95, 0, 16.85, 0.35);
  for (const s of [-1, 1]) b.box(lime, 0.9, 0.65, 20.9, s * (W + 0.15), 16.6, -10.45);

  // Pediment: tympanum + raking cornices, oculus.
  const pb = 17.25, apex = 20.6, half = W - 0.3;
  const tym = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, apex - pb)]);
  b.add(wall, new THREE.ExtrudeGeometry(tym, { depth: 0.5, bevelEnabled: false }), trs(0, pb, -0.3));
  const slope = Math.atan2(apex - pb, half);
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * (W + 0.5), pb + 0.05, 0.35), c = new THREE.Vector3(0, apex + 0.3, 0.35);
    b.add(lime, beam(a, c, 0.85, 0.5));
    b.add(lime, beam(a.clone().setZ(0.05), c.clone().setZ(0.05), 0.5, 0.3));
  }
  void slope;
  b.add(lime, new THREE.TorusGeometry(0.5, 0.12, 8, 24), trs(0, 18.5, 0.24));
  b.add(glass, new THREE.CylinderGeometry(0.46, 0.46, 0.1, 20), trs(0, 18.5, 0.2, 0, 1, 1, 1, Math.PI / 2));
  // Flame urns ("pinhas") on corner pedestals.
  for (const s of [-1, 1]) {
    const x = s * (W - 0.45);
    b.box(lime, 1.05, 1.35, 1.05, x, 17.2, 0.1);
    b.box(lime, 1.2, 0.15, 1.2, x, 18.55, 0.1);
    b.add(lime, lathe([[0, 0], [0.32, 0], [0.34, 0.1], [0.22, 0.2], [0.2, 0.35], [0.36, 0.55], [0.4, 0.75], [0.3, 0.9], [0.18, 0.95], [0.26, 1.05], [0.3, 1.3], [0.22, 1.55], [0.1, 1.75], [0, 1.82]], 16), trs(x, 18.7, 0.1));
    for (let k = 0; k < 6; k++) { // flame ribs
      const a = (k * Math.PI) / 3;
      b.add(lime, new THREE.TorusGeometry(0.2, 0.05, 5, 10, Math.PI), trs(x + Math.cos(a) * 0.08, 20.0, 0.1 + Math.sin(a) * 0.08, a, 1, 1.6, 1, 0, Math.PI / 2));
    }
  }
  // Apex: scrolled pedestal + iron cross.
  b.box(lime, 1.0, 1.7, 1.0, 0, apex - 0.1, 0.05);
  b.box(lime, 1.15, 0.15, 1.15, 0, apex + 1.6, 0.05);
  for (const s of [-1, 1]) b.add(lime, new THREE.TorusGeometry(0.42, 0.13, 8, 16, Math.PI / 2), trs(s * 0.5, apex + 0.05, 0.05, 0, s, 1, 1, 0, s > 0 ? 0 : Math.PI / 2));
  const cy = apex + 1.75;
  b.box(iron, 0.09, 2.3, 0.09, 0, cy, 0.05);
  b.box(iron, 1.1, 0.09, 0.09, 0, cy + 1.6, 0.05);
  for (const [x, y] of [[0.55, cy + 1.645], [-0.55, cy + 1.645], [0, cy + 2.3]]) b.add(iron, new THREE.SphereGeometry(0.07, 8, 6), trs(x, y, 0.05));

  // Main door: green leaves with raised panels, carved limestone frame, segmental pediment with cartouche.
  b.box(door, 2.6, 5.3, 0.1, 0, 0.5, 0.12);
  for (const s of [-1, 1]) for (const [y, h] of [[0.9, 1.6], [2.8, 2.4]]) b.box(doorPanel, 0.9, h, 0.06, s * 0.65, y, 0.2);
  b.box(lime, 3.1, 0.5, 0.9, 0, -0.4, 0.75); // threshold step
  b.box(lime, 4.2, 0.35, 1.6, 0, -0.4, 1.0);
  for (const s of [-1, 1]) {
    b.box(lime, 0.45, 5.9, 0.36, s * 1.55, 0.4, 0.3);
    b.box(lime, 0.6, 0.4, 0.42, s * 1.62, 6.2, 0.32); // capital
    b.box(lime, 0.32, 5.6, 0.24, s * 1.98, 0.5, 0.25); // outer fillet
  }
  b.box(lime, 3.7, 0.5, 0.42, 0, 5.8, 0.32);
  b.box(lime, 3.0, 0.85, 0.3, 0, 6.3, 0.26);
  b.add(lime, new THREE.TorusGeometry(2.0, 0.2, 8, 24, Math.PI), trs(0, 6.55, 0.38, 0, 1, 0.55, 1));
  b.add(lime, new THREE.TorusGeometry(1.75, 0.08, 6, 24, Math.PI), trs(0, 6.55, 0.4, 0, 1, 0.5, 1));
  b.add(lime, lathe([[0, 0], [0.32, 0.05], [0.38, 0.3], [0.22, 0.55], [0, 0.6]], 10), trs(0, 6.95, 0.5, 0, 1, 1, 0.4, Math.PI / 2));
  // Window above: stone surround, dark glazing behind an iron grille, small pediment.
  const wy = 8.9, ww = 1.7, wh = 3.4;
  b.box(glass, ww, wh, 0.1, 0, wy, 0.1);
  for (const s of [-1, 1]) b.box(lime, 0.32, wh + 0.5, 0.3, s * (ww / 2 + 0.16), wy - 0.25, 0.25);
  b.box(lime, ww + 0.9, 0.3, 0.42, 0, wy - 0.45, 0.3);
  b.box(lime, ww + 0.64, 0.3, 0.3, 0, wy + wh, 0.25);
  const wp = new THREE.Shape([new THREE.Vector2(-ww / 2 - 0.55, 0), new THREE.Vector2(ww / 2 + 0.55, 0), new THREE.Vector2(0, 0.75)]);
  b.add(lime, new THREE.ExtrudeGeometry(wp, { depth: 0.4, bevelEnabled: false }), trs(0, wy + wh + 0.3, 0.1));
  for (let k = 0; k <= 7; k++) b.box(iron, 0.03, wh, 0.03, -ww / 2 + 0.1 + (k * (ww - 0.2)) / 7, wy, 0.2);
  for (let k = 1; k < 6; k++) b.box(iron, ww, 0.03, 0.03, 0, wy + (k * wh) / 6, 0.2);

  // Roofs over nave and chancel (eaves at the extrusion's parapet top).
  b.add(roof, gableRoof(20.6, W * 2, 3.15, 0.35), trs(0, 17.15, -10.6, Math.PI / 2));
  b.add(roof, gableRoof(15.6, 10.4, 2.3, 0.3), trs(-0.45, 17.15, -28.4, Math.PI / 2));
  b.add(wall, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.2, 0), new THREE.Vector2(5.2, 0), new THREE.Vector2(0, 2.3)]), { depth: 0.2, bevelEnabled: false }), trs(-0.45, 17.15, -36.2));

  const grp = b.build('church');
  grp.position.set(F.x, terrain.heightAt(F.x, F.z), F.z);
  grp.rotation.y = F.rot;
  return grp;
}

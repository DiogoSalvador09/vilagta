// 18" alloy wheel: grooved tyre with rounded sidewalls, concave five-twin-spoke rim, barrel, hub nuts,
// brake disc (spins) and a red calliper (does not spin). Axle along x, outer face towards +x.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TYRE_R = 0.34;
const TYRE_HALF_W = 0.1075;
const RIM_R = 0.229;

let shared: ReturnType<typeof buildShared> | null = null;

function buildShared(lite = false) {
  // Tyre (lathe around y, then turned so its axis is x).
  const prof: [number, number][] = [];
  const hw = TYRE_HALF_W;
  const push = (r: number, h: number) => prof.push([r, h]);
  push(RIM_R - 0.004, -hw + 0.012);
  push(RIM_R + 0.02, -hw - 0.001);
  push(0.27, -hw - 0.004);
  push(0.305, -hw - 0.002);
  push(0.326, -hw + 0.008);
  push(0.336, -hw + 0.022);
  push(TYRE_R, -hw + 0.04);
  if (!lite) for (const g of [-0.045, 0.0, 0.045]) { push(TYRE_R, g - 0.007); push(TYRE_R - 0.008, g - 0.005); push(TYRE_R - 0.008, g + 0.005); push(TYRE_R, g + 0.007); }
  push(TYRE_R, hw - 0.04);
  push(0.336, hw - 0.022);
  push(0.326, hw - 0.008);
  push(0.305, hw + 0.002);
  push(0.27, hw + 0.004);
  push(RIM_R + 0.02, hw + 0.001);
  push(RIM_R - 0.004, hw - 0.012);
  const tyre = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), lite ? 28 : 72);
  tyre.rotateZ(-Math.PI / 2);

  // Rim face: disc with windows between twin spokes, extruded and dished.
  const shape = new THREE.Shape();
  shape.absarc(0, 0, RIM_R - 0.002, 0, Math.PI * 2, false);
  const spokes: number[] = [];
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; spokes.push(a - 0.11, a + 0.11); }
  spokes.sort((a, b) => a - b);
  const sw = 0.021, rIn = 0.07, rOut = 0.198;
  for (let i = 0; i < spokes.length; i++) {
    const a0 = spokes[i], a1 = i + 1 < spokes.length ? spokes[i + 1] : spokes[0] + Math.PI * 2;
    const left: [number, number][] = [], right: [number, number][] = [];
    const ns = lite ? 6 : 16;
    for (let s = 0; s <= ns; s++) {
      const r = rIn + (rOut - rIn) * (s / ns);
      const d = Math.asin(Math.min(1, sw / 2 / r));
      const l = a0 + d, rr = a1 - d;
      if (rr - l < 0.03) continue;
      left.push([r, l]); right.push([r, rr]);
    }
    if (left.length < 2) continue;
    const path = new THREE.Path();
    const P = (r: number, a: number) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
    const pts: THREE.Vector2[] = [];
    for (const [r, a] of left) pts.push(P(r, a));
    const rl = left[left.length - 1], rr2 = right[right.length - 1];
    const na = lite ? 4 : 10;
    for (let s = 1; s < na; s++) pts.push(P(rOut, rl[1] + (rr2[1] - rl[1]) * (s / na)));
    for (let s = right.length - 1; s >= 0; s--) pts.push(P(right[s][0], right[s][1]));
    const r0 = left[0], q0 = right[0];
    for (let s = 1; s < 3; s++) pts.push(P(r0[0], q0[1] + (r0[1] - q0[1]) * (s / 3)));
    path.setFromPoints(pts);
    shape.holes.push(path);
  }
  const face = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: lite ? 1 : 2, curveSegments: lite ? 20 : 48 });
  face.rotateY(Math.PI / 2); // extrusion along +x
  const fp = face.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const r = Math.hypot(fp.getY(i), fp.getZ(i));
    const t = Math.min(1, r / 0.2);
    fp.setX(i, fp.getX(i) + 0.035 - 0.05 * (1 - t * t)); // concave: hub sits deeper than the lip
  }
  face.computeVertexNormals();

  const barrel = new THREE.CylinderGeometry(RIM_R - 0.004, RIM_R - 0.004, 0.19, lite ? 20 : 48, 1, true);
  barrel.rotateZ(Math.PI / 2);
  barrel.translate(-0.03, 0, 0);
  const lip = new THREE.TorusGeometry(RIM_R - 0.004, 0.006, lite ? 4 : 8, lite ? 24 : 64);
  lip.rotateY(Math.PI / 2);
  lip.translate(0.064, 0, 0);
  const hub = new THREE.CylinderGeometry(0.034, 0.038, 0.02, 24);
  hub.rotateZ(Math.PI / 2);
  hub.translate(0.015, 0, 0);
  const nut = new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6);
  nut.rotateZ(Math.PI / 2);
  const nuts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const g = nut.clone(); g.translate(0.008, Math.cos(a) * 0.05, Math.sin(a) * 0.05); nuts.push(g); }
  const disc = new THREE.CylinderGeometry(0.168, 0.168, 0.024, 40);
  disc.rotateZ(Math.PI / 2);
  disc.translate(-0.045, 0, 0);
  const cal = new THREE.Shape();
  cal.absarc(0, 0, 0.19, -0.42, 0.42, false);
  cal.absarc(0, 0, 0.12, 0.42, -0.42, true);
  const caliper = new THREE.ExtrudeGeometry(cal, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 12 });
  caliper.rotateY(Math.PI / 2);
  caliper.translate(-0.07, 0, 0);
  caliper.rotateX(Math.PI * 0.3); // sits at the upper rear of the disc

  const rubber = new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: 0.86, metalness: 0 });
  const alloy = new THREE.MeshPhysicalMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.08 });
  const darkAlloy = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 1, roughness: 0.45, side: THREE.DoubleSide });
  const hubMat = new THREE.MeshPhysicalMaterial({ color: 0x15161a, metalness: 0.4, roughness: 0.3, clearcoat: 1 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x55575b, metalness: 1, roughness: 0.42 });
  const caliperMat = new THREE.MeshPhysicalMaterial({ color: 0xa3121a, metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 });
  return { tyre, face, barrel, lip, hub, nuts, disc, caliper, rubber, alloy, darkAlloy, hubMat, discMat, caliperMat };
}

/** One wheel. `pivot` = steer pivot (positioned at the wheel centre), `spin` rotates about x. */
export function makeWheel(side: 1 | -1) {
  const s = (shared ??= buildShared());
  const pivot = new THREE.Group();
  const mirror = new THREE.Group();
  mirror.scale.x = side;
  pivot.add(mirror);
  const spin = new THREE.Group();
  mirror.add(spin);
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  add(spin, s.tyre, s.rubber);
  add(spin, s.face, s.alloy);
  add(spin, s.barrel, s.darkAlloy, false);
  add(spin, s.lip, s.alloy, false);
  add(spin, s.hub, s.hubMat, false);
  for (const n of s.nuts) add(spin, n, s.alloy, false);
  add(spin, s.disc, s.discMat, false);
  add(mirror, s.caliper, s.caliperMat, false);
  return { pivot, spin };
}

/** Merged, cheap wheel geometry per material for instanced traffic: tyre / alloy / dark (barrel, disc, hub). */
export function wheelPartsLite() {
  const s = buildShared(true);
  const strip = (g: THREE.BufferGeometry) => { const c = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k); return c; };
  return {
    tyre: s.tyre,
    alloy: mergeGeometries([strip(s.face), strip(s.lip)])!,
    dark: mergeGeometries([strip(s.barrel), strip(s.disc), strip(s.hub)])!,
    rubber: s.rubber, alloyMat: s.alloy, darkMat: s.darkAlloy,
  };
}

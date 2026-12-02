// Farol de Vila Real de Santo António (1923): 46 m round white tower ringed with narrow black bands, a corbelled
// watch-room drum with small arched windows, black gallery and railing, red lantern and dome (refs: Commons
// photos; ibiblio lighthouse list). Fl W 6.5 s, so at night two opposed beams sweep once every 13 s.
// The two-storey keeper's house is modelled over the OSM footprint (the generic extrusion is single-storey).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { nightUniforms } from '../lighting';
import { Batch, beam, hipRoof, lathe, paintMat, plasterMat, stoneMat, tileMat, trs } from './kit';

/** OSM survey point "Vértice geodésico; farol" = the tower axis. */
const TOWER = { x: -57.1, z: 864.8 };
/** Keeper's house: OSM way 292210701 (centre, long-axis rotation, size). */
const HOUSE = { x: -62.83, z: 848.53, rot: 0.253, w: 40.8, d: 9.75 };

export interface Lighthouse { group: THREE.Group; update(t: number): void }

export function buildLighthouse(terrain: Terrain, phys: Physics): Lighthouse {
  const group = new THREE.Group();
  group.name = 'lighthouse';
  const gy = terrain.heightAt(TOWER.x, TOWER.z);

  // ---------- tower ----------
  const b = new Batch();
  const white = plasterMat('#f3f1ea');
  const black = paintMat('#1a1b1d', 0.6, 0.1);
  const red = paintMat('#b4161b', 0.42, 0.25);
  const stone = stoneMat('#bdb6a8', true);
  const dark = new THREE.MeshStandardMaterial({ color: '#202428', roughness: 0.25, metalness: 0.3 });
  b.setUV(white, 3);

  const rAt = (y: number) => 3.3 - (0.35 * (y - 1)) / 34; // gentle taper
  b.cyl(stone, 3.6, 3.65, 1.1, 0, -0.1, 0, 40);
  b.add(stone, lathe([[3.6, 1.0], [3.62, 1.1], [3.4, 1.25], [rAt(1.25), 1.25]], 40));
  b.add(white, lathe([[rAt(1.2), 1.2], [rAt(35), 35]], 48));
  for (let y = 4.5; y < 34; y += 3.2) b.cyl(black, rAt(y) + 0.025, rAt(y) + 0.025, 0.17, 0, y, 0, 48);
  b.cyl(black, rAt(34.6) + 0.04, rAt(34.6) + 0.04, 0.42, 0, 34.6, 0, 48);
  // Small windows up the north face (toward the road and the house), one between alternate bands.
  for (const [y, a] of [[8.0, 0.08], [14.4, -0.06], [20.8, 0.08], [27.2, -0.06], [31.0, 0.6]] as [number, number][]) {
    const ang = Math.PI + a; // -z = north
    const r = rAt(y);
    b.add(white, new THREE.BoxGeometry(0.85, 1.25, 0.2), trs(Math.sin(ang) * (r - 0.02), y, Math.cos(ang) * (r - 0.02), ang));
    b.add(dark, new THREE.BoxGeometry(0.55, 0.95, 0.2), trs(Math.sin(ang) * (r + 0.04), y, Math.cos(ang) * (r + 0.04), ang));
  }
  // South door at the foot.
  b.add(dark, new THREE.BoxGeometry(1.2, 2.3, 0.3), trs(0, 2.35, rAt(2) + 0.05));
  b.add(stone, new THREE.BoxGeometry(1.6, 0.25, 0.4), trs(0, 3.6, rAt(3) + 0.08));

  // Watch-room drum with arched windows, then the corbel ring flaring out under the gallery.
  const dR = rAt(35);
  b.cyl(white, dR, dR, 1.6, 0, 35.0, 0, 48);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    b.add(dark, new THREE.BoxGeometry(0.36, 0.55, 0.16), trs(Math.sin(a) * dR, 35.65, Math.cos(a) * dR, a));
    b.add(dark, new THREE.CylinderGeometry(0.18, 0.18, 0.16, 10, 1, false, 0, Math.PI), trs(Math.sin(a) * dR, 35.92, Math.cos(a) * dR, a, 1, 1, 1, Math.PI / 2, 0));
  }
  b.add(white, lathe([[dR, 36.4], [dR + 0.12, 36.6], [3.35, 37.15], [3.7, 37.3]], 48));
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    const g = new THREE.BoxGeometry(0.28, 0.9, 0.7);
    // taper: the corbel's outer face slopes out toward the top
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0 && p.getY(k) < 0) p.setZ(k, -0.1);
    b.add(white, g, trs(Math.sin(a) * (dR + 0.35), 36.85, Math.cos(a) * (dR + 0.35), a));
  }
  // Gallery floor (black edge), railing.
  b.cyl(black, 3.8, 3.75, 0.26, 0, 37.3, 0, 48);
  const gal = 37.56, rr = 3.68;
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI * 2) / 32;
    b.box(black, 0.05, 1.0, 0.05, Math.sin(a) * rr, gal, Math.cos(a) * rr);
  }
  for (const y of [gal + 1.0, gal + 0.55, gal + 0.12]) b.add(black, new THREE.TorusGeometry(rr, y > gal + 0.9 ? 0.04 : 0.022, 5, 64), trs(0, y, 0, 0, 1, 1, 1, Math.PI / 2));

  // Lantern: red pedestal, glazed drum with red astragals, red dome, ventilator ball, finial, vane.
  const lr = 2.15, gy0 = 38.3, gy1 = 41.4;
  b.cyl(red, 2.2, 2.25, gy0 - gal, 0, gal, 0, 24);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    b.box(red, 0.09, gy1 - gy0, 0.09, Math.sin(a) * lr, gy0, Math.cos(a) * lr);
    // diagonal astragals (helical framing)
    const a2 = a + Math.PI / 12;
    b.add(red, beam(new THREE.Vector3(Math.sin(a) * lr, gy0 + 0.1, Math.cos(a) * lr), new THREE.Vector3(Math.sin(a2 + Math.PI / 12) * lr, gy1 - 0.1, Math.cos(a2 + Math.PI / 12) * lr), 0.04));
  }
  b.cyl(red, 2.3, 2.2, 0.22, 0, gy1, 0, 24);
  b.add(red, lathe([[2.38, gy1 + 0.2], [2.3, gy1 + 0.45], [2.0, gy1 + 1.0], [1.4, gy1 + 1.55], [0.6, gy1 + 1.9], [0.25, gy1 + 2.0], [0, gy1 + 2.02]], 32));
  b.add(red, new THREE.SphereGeometry(0.38, 16, 12), trs(0, gy1 + 2.35, 0));
  b.cyl(black, 0.04, 0.06, 2.3, 0, gy1 + 2.6, 0, 8);
  b.add(black, new THREE.ConeGeometry(0.1, 0.3, 8), trs(0, gy1 + 5.05, 0));
  b.box(black, 0.9, 0.04, 0.04, 0, gy1 + 4.1, 0);
  b.box(black, 0.04, 0.04, 0.9, 0, gy1 + 4.1, 0);
  b.add(red, new THREE.BoxGeometry(0.7, 0.32, 0.02), trs(0.35, gy1 + 4.55, 0, 0.6));
  const tower = b.build('lighthouse-tower');
  tower.position.set(TOWER.x, gy, TOWER.z);
  group.add(tower);

  // Glass + the lens (glows at night).
  const glass = new THREE.MeshStandardMaterial({ color: '#a9c2c9', roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.32, depthWrite: false });
  const glassMesh = new THREE.Mesh(new THREE.CylinderGeometry(lr - 0.02, lr - 0.02, gy1 - gy0, 12, 1, true), glass);
  glassMesh.position.set(TOWER.x, gy + (gy0 + gy1) / 2, TOWER.z);
  group.add(glassMesh);
  const lensMat = new THREE.MeshStandardMaterial({ color: '#d9d2b8', emissive: '#fff2cf', emissiveIntensity: 0.2, roughness: 0.15, metalness: 0.4 });
  const lens = new THREE.Mesh(lathe([[0, -0.85], [0.45, -0.8], [0.72, -0.4], [0.78, 0], [0.72, 0.4], [0.45, 0.8], [0, 0.85]], 20), lensMat);
  lens.position.set(TOWER.x, gy + (gy0 + gy1) / 2 - 0.1, TOWER.z);
  group.add(lens);

  // Sweeping beams: two long additive cones, faded along their length; visible only as night falls.
  const beamUniforms = { uNight: nightUniforms.uNight, uGain: { value: 1 } };
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        vT = uv.y; // 0 = far end, 1 = apex (ConeGeometry)
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight; uniform float uGain; varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float along = pow(vT, 2.2) * smoothstep(1.0, 0.97, vT);
        float rim = pow(abs(dot(vN, vV)), 1.5); // soft edges: brightest where we look through the core
        float a = along * rim * smoothstep(0.25, 0.8, uNight) * uGain;
        gl_FragColor = vec4(vec3(1.0, 0.94, 0.8) * a * 0.55, 1.0);
      }`,
  });
  const beams = new THREE.Group();
  beams.position.copy(lens.position);
  const L = 320;
  for (const s of [1, -1]) {
    const cone = new THREE.ConeGeometry(22, L, 32, 1, true);
    cone.translate(0, -L / 2, 0); // apex at origin
    cone.rotateZ((s * Math.PI) / 2); // lie along ±x
    const m = new THREE.Mesh(cone, beamMat);
    m.rotation.z = -0.02; // dip a touch toward the horizon
    m.frustumCulled = false;
    m.renderOrder = 10;
    beams.add(m);
  }
  group.add(beams);

  // ---------- keeper's house ----------
  const hb = new Batch();
  const wall = plasterMat('#f1eee6');
  const trim = stoneMat('#c9c1ae');
  const win = new THREE.MeshStandardMaterial({ color: '#1d2a30', roughness: 0.15, metalness: 0.5 });
  const shutter = paintMat('#e7e4dc', 0.7, 0);
  const roof = tileMat('#b9603c');
  const H = 8.4, W = HOUSE.w + 0.8, D = HOUSE.d + 0.8;
  hb.box(wall, W, H, D, 0, -0.5, 0);
  hb.box(trim, W + 0.12, 0.9, D + 0.12, 0, -0.5, 0); // stone plinth
  hb.box(trim, W + 0.3, 0.32, D + 0.3, 0, H - 0.8, 0); // cornice
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hb.box(trim, 0.5, H - 0.6, 0.5, (sx * W) / 2, -0.4, (sz * D) / 2);
  // Rear pavilion toward the tower and the low link block.
  hb.box(wall, 8, H - 0.4, 4.4, 1.5, -0.5, D / 2 + 2.1);
  hb.box(trim, 8.3, 0.3, 4.7, 1.5, H - 1.2, D / 2 + 2.1);
  hb.box(wall, 4, 4.2, 6.5, 1.5, -0.5, D / 2 + 6.5);
  hb.box(trim, 4.3, 0.25, 6.8, 1.5, 3.6, D / 2 + 6.5);
  // Windows: two floors, both long facades; the centre bay gets taller doors + a balcony (photo from the road).
  const bays = 13;
  for (let i = 0; i < bays; i++) {
    const x = -W / 2 + 2 + (i * (W - 4)) / (bays - 1);
    for (const side of [-1, 1]) {
      for (const [y, h] of [[1.4, 1.9], [4.9, 1.9]] as [number, number][]) {
        const centre = Math.abs(x) < 3.5 && side < 0;
        const hh = centre ? h + 0.8 : h, yy = centre && y < 3 ? 0.2 : y;
        const z = (side * D) / 2;
        hb.box(trim, 1.4, hh + 0.36, 0.12, x, yy - 0.18, z + side * 0.04);
        hb.box(win, 1.0, hh, 0.14, x, yy, z + side * 0.07);
        hb.box(shutter, 0.08, hh, 0.12, x - 0.2, yy, z + side * 0.13);
        if (centre && y > 3) hb.box(win, 3.6, 0.06, 0.8, x, yy - 0.05, z - 0.4); // balcony slab
      }
    }
  }
  hb.add(roof, hipRoof(W, D, 2.6), trs(0, H - 0.48, 0));
  hb.add(roof, hipRoof(8, 4.4, 2.0), trs(1.5, H - 0.9, D / 2 + 2.1));
  hb.add(roof, hipRoof(4, 6.5, 1.0, 0.2), trs(1.5, 3.85, D / 2 + 6.5));
  // Chimneys.
  for (const x of [-12, 12]) hb.box(wall, 0.7, 1.9, 0.7, x, H + 0.7, -1.2);
  const house = hb.build('lighthouse-house');
  const hy = terrain.heightAt(HOUSE.x, HOUSE.z);
  house.position.set(HOUSE.x, hy, HOUSE.z);
  house.rotation.y = HOUSE.rot;
  group.add(house);

  // Colliders: tower drum + the house box.
  const R = phys.R;
  phys.world.createCollider(R.ColliderDesc.cylinder(18, 3.4).setTranslation(TOWER.x, gy + 18, TOWER.z));
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), HOUSE.rot);
  phys.world.createCollider(R.ColliderDesc.cuboid(W / 2, H / 2, D / 2).setTranslation(HOUSE.x, hy + H / 2, HOUSE.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  const link = new THREE.Vector3(1.5, 0, D / 2 + 4.3).applyQuaternion(q);
  phys.world.createCollider(R.ColliderDesc.cuboid(4, 2, 4.4).setTranslation(HOUSE.x + link.x, hy + 2, HOUSE.z + link.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));

  return {
    group,
    update(t: number) {
      const n = nightUniforms.uNight.value;
      beams.rotation.y = -(t * Math.PI * 2) / 13;
      beams.visible = n > 0.2;
      // The lens: a dim gleam by day, blazing at night (well above the bloom threshold).
      lensMat.emissiveIntensity = 0.25 + n * 9;
    },
  };
}

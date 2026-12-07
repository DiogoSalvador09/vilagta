import * as THREE from 'three';
import { gripAt, surfaceAt } from '../sim/surface';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeSubtree, optimizerReady } from './optimize.js';

// Ported from VRSA. Arcade motorbike: kinematic controller for collisions, custom dynamics for
// speed / steering / lean / wheelie / stoppie / rear-brake slides.
const WB = 1.42;          // wheelbase (model units)
const SCALE = 0.95;       // superbike size: ~1.41 m wheelbase (Panigale V4: 1.469 m), ~0.9 m seat
const R = 0.308;          // front wheel radius (model units)

// GLB axes: front at -Z, Y up, ground y = -0.685, front axle (0,-0.34,-0.85), rear axle (0,-0.30,0.72) => wheelbase 1.57
// Groups: Empty026_61 = steering assembly (forks, clamps, clip-ons, fender), Empty029_87 = front wheel, Empty028_96 = rear wheel
let TEMPLATE = null;
let TEMPLATE_DIRT = null;
// 2026 Yamaha YZ450F (Res1n, CC-BY): glb landmarks measured from its vertices. Forward = -x; 1 unit = 0.2665 m
// (wheelbase 5.56 units = the real 1,482 mm); both wheels are one mesh, fork/bars/fender another, so the
// parts are cut out by position at load.
const YZ = { k: 0.2665, fx: -14.0, fy: 1.431, rx: -8.44, ry: 1.274, zc: -67.18, g0: 0.02, headX: -12.85, headY: 4.3, rake: 0.47 };
function buildDirt() {
  const k = YZ.k, xm = (YZ.fx + YZ.rx) / 2;
  const M = (x, y, z) => new THREE.Vector3(k * (z - YZ.zc), k * (y - YZ.g0), -k * (x - xm));   // glb -> model metres (+z forward)
  const g = new THREE.Group();
  const inner = TEMPLATE_DIRT.clone(true);
  inner.rotation.y = Math.PI / 2; inner.scale.setScalar(k); inner.position.set(-k * YZ.zc, -k * YZ.g0, k * xm);
  g.add(inner); g.updateMatrixWorld(true);
  // cut each mesh by triangle centroid (in glb space): wheels split front/rear, fork + bars + fender steer,
  // the fork lowers steer too, the swingarm rides with the rear suspension
  const invInner = inner.matrixWorld.clone().invert();
  const parts = { fw: [], rw: [], bars: [], fork: [], rear: [] };
  const meshes = []; inner.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of meshes) {
    m.castShadow = true; m.receiveShadow = true;
    const name = m.name || m.parent?.name || '';
    const rel = invInner.clone().multiply(m.matrixWorld);
    const geo = m.geometry, pos = geo.attributes.position, idx = geo.index ? geo.index.array : null;
    const nTri = (idx ? idx.length : pos.count) / 3;
    const buckets = {};
    for (let t = 0; t < nTri; t++) {
      const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(rel); b.fromBufferAttribute(pos, i1).applyMatrix4(rel); c.fromBufferAttribute(pos, i2).applyMatrix4(rel);
      const cx = (a.x + b.x + c.x) / 3;
      let lab = 'body';
      if (/Object_2/.test(name)) lab = cx < (YZ.fx + YZ.rx) / 2 ? 'fw' : 'rw';
      else if (/Object_5/.test(name)) lab = 'bars';                       // bars, clamps, upper fork tubes, fender, plate: steer only
      else if (/Object_6/.test(name)) lab = cx < -12.3 ? 'fork' : 'rear';  // lower fork legs ride the suspension with the wheel
      (buckets[lab] ||= []).push(i0, i1, i2);
    }
    for (const [lab, list] of Object.entries(buckets)) {
      if (lab === 'body' && Object.keys(buckets).length === 1) break;       // untouched mesh stays as is
      const g2 = new THREE.BufferGeometry();
      for (const [an, at] of Object.entries(geo.attributes)) g2.setAttribute(an, at);
      g2.setIndex(list); g2.computeBoundingSphere();
      const part = new THREE.Mesh(g2, m.material); part.castShadow = true; part.receiveShadow = true;
      part.position.copy(m.position); part.quaternion.copy(m.quaternion); part.scale.copy(m.scale);
      m.parent.add(part);
      if (lab !== 'body') parts[lab].push(part);
    }
    if (Object.keys(buckets).length > 1 || !buckets.body) m.parent.remove(m);
  }
  g.updateMatrixWorld(true);
  // same rig as the Panigale: tilt (rake) -> bars (steer yaw) -> front (fork travel) -> fSpin; rear -> rSpin
  const tilt = new THREE.Group(); tilt.position.copy(M(YZ.headX, YZ.headY, YZ.zc)); tilt.rotation.x = -YZ.rake; g.add(tilt);
  const bars = new THREE.Group(); tilt.add(bars);
  const front = new THREE.Group(); bars.add(front);
  const fSpin = new THREE.Group(); g.add(fSpin); fSpin.position.copy(M(YZ.fx, YZ.fy, YZ.zc));
  g.updateMatrixWorld(true); front.attach(fSpin); front.userData.spin = fSpin;
  const rear = new THREE.Group(); g.add(rear);
  const rSpin = new THREE.Group(); rear.add(rSpin); rSpin.position.copy(M(YZ.rx, YZ.ry, YZ.zc)); rear.userData.spin = rSpin;
  g.updateMatrixWorld(true);
  for (const p of parts.bars) bars.attach(p);     // turn with the steering, do NOT move with fork travel
  for (const p of parts.fork) front.attach(p);    // fork lowers + wheel slide along the steering axis (suspension)
  for (const p of parts.fw) fSpin.attach(p);
  for (const p of parts.rw) rSpin.attach(p);
  for (const p of parts.rear) rear.attach(p);
  g.userData.bars = bars; g.userData.real = true;
  // rider contact points (model metres; left hand = +x)
  g.userData.grips = [new THREE.Vector3(0.34, 1.255, 0.235), new THREE.Vector3(-0.34, 1.255, 0.235)];   // grip centres: bar ends at +-0.398, 1.258, 0.237 (measured)
  g.userData.seat = new THREE.Vector3(0, 1.09, -0.33);    // pelvis above the seat SURFACE, sat further back in the seat
  g.userData.pegs = [new THREE.Vector3(0.205, 0.457, -0.131), new THREE.Vector3(-0.205, 0.457, -0.131)];   // peg centres (measured)
  return { g, front, rear };
}
/**
 * Per-type riding profile. 'sport' = the Panigale as tuned with Diogo; 'dirt' = a 450 motocross bike: steered off
 * the bars at EVERY speed (never leans like the superbike, the rider only counterweights), tighter lock, softer
 * long-travel suspension, short gearing, lifts the front easily, rear steps out readily on the rear brake.
 */
export const PROFILES = {
  sport: {
    barLock: 0.70, rBar: [2.9, 0.06], wBarMax: 1.15, barTo: [55, 80], grip: 1.55, leanShowSlow: 1.0, leanCapDeg: null,
    // the S1000RR's real gearing again (Diogo 5 Dec: 'make the superbike go to 300 km/h again'; the 4 Dec GTA-scale
    // 0.775x gearing capped it at 235): 303 km/h at the limiter in 6th
    gearV: [40.0, 50.8, 61.4, 70.8, 78.1, 84.2], idle: 1250, red: 14200, revUp: 15000, revDn: 8000, launch: 6500,   // BMW S1000RR (owner's manual): ratios -> 144/183/221/255/281/303 km/h at 14,200; idle 1,250 (docs/MOTORCYCLE_RESEARCH.md §1)
    pm: 480, ag: 9.6, drag: 0.00070,   // 0.00078 balanced the power at 296 km/h: this lets it reach the 303 km/h limiter (Diogo: 300)
    susK: 360, susC: 14, bump: 0.14, droop: 0.08, pop: 2.8, wheelieLift: 1.3, slide: 0.18, stoppie: 1, brake: 12.5, dive: 0.045,   // brake ~1.27 g, a real superbike's (Diogo 5 Dec: 'should stop you a lot faster'; 8.2 was ~0.84 g): ~31 m from 100
    liftFast: 1.2, turnFast: 0.14,
    topLoose: true,   // the top of a wheelie is live (Diogo 5 Dec: 'it holds the wheelie by itself, should be harder at the top'): off the gas the front carries on up a moment instead of stopping dead, and less damping   // Shift+W wheelies still lift at speed (Diogo: 'pull a wheelie at higher speeds'); a slightly tighter line at speed
  },
  dirt: {
    // YZ450F: ~45 deg bar lock, 5 speeds (~50/65/85/105/140 km/h at the limiter), ~45 kW on ~190 kg with rider,
    // upright rider (more drag), 310 / 317 mm travel -> soft, long, damped springs.
    barLock: 0.80, rBar: [2.5, 0.045], wBarMax: 1.35, barTo: null, grip: 1, leanShowSlow: 0.95, leanCapDeg: [16, 38],   // dirt: the BIKE leans (10 deg slow -> 36 at 60+; GTA Sanchez banks to 40), the rider stays upright
    // GTA V scale: the Sanchez tops 192 km/h (Broughy1322): the YZ450F's ratios 1.25x -> ~185 km/h
    gearV: [25.0, 31.9, 39.6, 45.5, 59.0], idle: 2000,   // 5th taller (51.3 -> 59): power and drag top out ~195 km/h at ~93% of the limiter, a steady scream, not banging the cut (Diogo 5 Dec)
    red: 11700, revUp: 11000, revDn: 10000, launch: 5500,   // YZ450F: limiter 11,700, idle 1,900-2,100, 3rd to ~114 km/h (docs/MOTORCYCLE_RESEARCH.md §1); 4th/5th estimated
    pm: 240, ag: 8.8, drag: 0.00145,
    sag: 0.08, phi: 0.86, balance: 1.08, pop: 4.5, taper: [0.25, 0.72, 0.82], pitchUp: 0.75, susK: 105, susC: 5.5, bump: 0.3, droop: 0.07, wheelieLift: 1.2, slide: 0.45, stoppie: 1.12, brake: 7.8, dive: 0.19,   // spongy: ~1.6 Hz, light damping (sport ~3 Hz)
  },
};
const GK = WB / 1.57;                                   // glb units -> bike-model units
const G = (x, y, z) => new THREE.Vector3(-x * GK, (y + 0.685) * GK, (-z - 0.065) * GK);   // glb point -> model coords
function buildReal(color) {
  const g = new THREE.Group();
  const inner = TEMPLATE.clone(true);
  inner.rotation.y = Math.PI; inner.scale.setScalar(GK); inner.position.set(0, 0.685 * GK, -0.065 * GK);
  g.add(inner);
  // repaint: the red paint becomes this bike's colour (red stays factory red)
  const paint = new Map();
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const m = o.material;
    if (/red_paint/.test(m.name) && color !== 0x9b1b1b) {
      if (!paint.has(m)) { const c = m.clone(); c.color.setHex(color); paint.set(m, c); }
      o.userData.origMat = m; o.material = paint.get(m);
    }
  });
  g.updateMatrixWorld(true);
  // steering: tilted axis through the triple clamps (21 deg rake); bars = yaw about that axis
  const top = G(0, 0.31, -0.57);
  const tilt = new THREE.Group(); tilt.position.copy(top); tilt.rotation.x = -0.37; g.add(tilt);
  const bars = new THREE.Group(); tilt.add(bars);
  // front suspension slides along the steering axis; wheel spins inside it
  const front = new THREE.Group(); bars.add(front);
  const steerParts = inner.getObjectByName('Empty026_61'), fw = inner.getObjectByName('Empty029_87'), rw = inner.getObjectByName('Empty028_96');
  const fCenter = fw ? g.worldToLocal(new THREE.Box3().setFromObject(fw).getCenter(new THREE.Vector3())) : G(0, -0.34, -0.85);
  const rCenter = rw ? g.worldToLocal(new THREE.Box3().setFromObject(rw).getCenter(new THREE.Vector3())) : G(0, -0.30, 0.72);
  const rTyre = inner.getObjectByName('CAUCHO_DE_ATRAS_002_88') || rw;
  const rTyreX = rTyre ? g.worldToLocal(new THREE.Box3().setFromObject(rTyre).getCenter(new THREE.Vector3())).x : rCenter.x;
  const fSpin = new THREE.Group(); g.add(fSpin); fSpin.position.set(fCenter.x, fCenter.y, fCenter.z);
  g.updateMatrixWorld(true); front.attach(fSpin); front.userData.spin = fSpin;
  const rear = new THREE.Group(); g.add(rear);
  const rSpin = new THREE.Group(); rear.add(rSpin); rSpin.position.set(rCenter.x, rCenter.y, rCenter.z);
  g.updateMatrixWorld(true);
  if (steerParts) bars.attach(steerParts);              // bars + clamps stay with steering (same as dirt bike: never slide away from hands on brake dive)
  if (fw) fSpin.attach(fw);
  if (rw) { rSpin.attach(rw); rear.position.x += fCenter.x - rTyreX; }
  rear.userData.spin = rSpin;
  // 107 meshes / 373k tris -> a few merged meshes per moving part, with a simplified far LOD (perf)
  const remap = (m) => paint.get(m) || m;
  for (const [o, k] of [[inner, 'bk_body'], [steerParts, 'bk_steer'], [fw, 'bk_fw'], [rw, 'bk_rw']]) if (o) mergeSubtree(o, k, { lodDist: 14, ratios: [0.12], remap });
  // Shadows only from the big pieces (body, tank, wheels, rider-sized parts): bolts, levers and badges cast
  // nothing visible but each costs a shadow-map draw call (65 meshes per bike -> about a dozen).
  g.updateMatrixWorld(true);
  const _s = new THREE.Vector3();
  g.traverse((o) => { if (!o.isMesh) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.castShadow = o.geometry.boundingSphere.radius * o.getWorldScale(_s).x > 0.16; });
  g.userData.bars = bars; g.userData.real = true;
  // model coords (L = +x after the flip). ON the rubber's axis (Cilindro.018 measured: the clip-on runs from
  // (0.13, 0.325, -0.605) to the bar end (0.36, 0.265, -0.505), the rubber x 0.235..0.355), a hand's width in from
  // the bar end: (0.34, 0.29, -0.55) was 4.5 cm out on the bar end and 3.8 cm in front of the bar, so the fist sat
  // over the lever with bare rubber inboard (the user, 5 Dec: "superbike hes not grabbing handles well")
  g.userData.grips = [G(-0.295, 0.282, -0.533), G(0.295, 0.282, -0.533)];
  // the rubber's inboard end on the same axis (x 0.235): the bar's line through each fist (rider.js rolls the hands to it)
  g.userData.gripsIn = [G(-0.235, 0.298, -0.559), G(0.235, 0.298, -0.559)];
  g.userData.seat = G(0, 0.33 - 0.01, 0.2); g.userData.pegs = [G(-0.19, -0.2, 0.08), G(0.19, -0.2, 0.08)];
  // Live Ducati Panigale V4 TFT dash (Race A layout) mounted flush on the instrument bezel
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 256;
  const dx = dc.getContext('2d');
  const dTex = new THREE.CanvasTexture(dc); dTex.colorSpace = THREE.SRGBColorSpace;
  const dMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.088, 0.046),
    new THREE.MeshBasicMaterial({ map: dTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  // Raycast directly onto the 3D model's black instrument bezel so the TFT sits mathematically flush on its surface
  g.updateMatrixWorld(true);
  const rcOrigin = G(0, 0.55, -0.45), rcTarget = G(0, 0.265, -0.75);
  const rc = new THREE.Raycaster(rcOrigin, rcTarget.clone().sub(rcOrigin).normalize(), 0.05, 0.6);
  const hits = rc.intersectObject(inner, true);
  if (hits.length && hits[0].face) {
    const pt = g.worldToLocal(hits[0].point.clone());
    const nrm = hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).normalize();
    dMesh.position.copy(pt).addScaledVector(nrm, 0.002);
    dMesh.lookAt(dMesh.position.clone().add(nrm));
  } else {
    dMesh.position.copy(G(0, 0.336, -0.698));
    dMesh.rotation.set(0.76, Math.PI, 0);
  }
  g.add(dMesh);
  let lastDraw = 0;
  g.userData.dash = (kmh, rpm, red, gear) => {
    const now = performance.now(); if (now - lastDraw < 50) return; lastDraw = now;
    if (!dx) return;
    // White Ducati Panigale V4 daylight TFT background
    dx.fillStyle = '#edf0f3'; dx.fillRect(0, 0, 512, 256);
    // Top RPM scale (1..14k) + live fill bar
    const frac = Math.min(1, Math.max(0, rpm / (red || 14200)));
    dx.fillStyle = '#d4dae2'; dx.fillRect(14, 34, 484, 18);
    dx.fillStyle = frac > 0.9 ? '#e01e1e' : frac > 0.78 ? '#e88b14' : '#1b1f26';
    dx.fillRect(14, 34, 484 * frac, 18);
    dx.fillStyle = '#1b1f26'; dx.font = 'bold 18px sans-serif'; dx.textAlign = 'center';
    for (let i = 2; i <= 14; i++) {
      const x = 14 + ((i - 1) / 13) * 484;
      dx.fillStyle = i >= 13 ? '#d92020' : '#1b1f26';
      dx.fillText(String(i), x, 26);
    }
    // Left column: Speed (km/h) + subtle dividers
    dx.strokeStyle = '#c8cfd8'; dx.lineWidth = 2;
    dx.strokeRect(14, 62, 168, 86);
    dx.fillStyle = '#111418'; dx.font = 'bold 64px sans-serif'; dx.textAlign = 'right';
    dx.fillText(String(Math.round(Math.abs(kmh))), 134, 126);
    dx.fillStyle = '#555e6b'; dx.font = 'bold 16px sans-serif'; dx.textAlign = 'left';
    dx.fillText('km/h', 138, 124);
    // Bottom-left: RPM numeric
    dx.strokeRect(14, 158, 168, 82);
    dx.fillStyle = '#d92020'; dx.fillRect(20, 166, 62, 24);
    dx.fillStyle = '#fff'; dx.font = 'bold 14px sans-serif'; dx.textAlign = 'center';
    dx.fillText('RACE A', 51, 183);
    dx.fillStyle = '#111418'; dx.font = 'bold 30px monospace'; dx.textAlign = 'right';
    dx.fillText(`${Math.round(rpm)}`, 172, 224);
    // Center: Iconic red-ringed Gear indicator
    dx.beginPath(); dx.arc(280, 152, 74, 0, Math.PI * 2);
    dx.fillStyle = '#f8f9fb'; dx.fill();
    dx.lineWidth = 5; dx.strokeStyle = frac > 0.9 ? '#ff1a1a' : '#c82828'; dx.stroke();
    dx.fillStyle = '#c82828'; dx.font = 'bold 16px sans-serif'; dx.textAlign = 'center';
    dx.fillText('RACE A', 280, 104);
    dx.fillStyle = '#111418'; dx.font = 'italic bold 88px sans-serif';
    dx.fillText(String(gear), 280, 190);
    // Right column: Ducati electronics stack (DTC / DWC / DSC / EBC)
    const items = [['DTC', '3', '#d4822a'], ['DWC', '2', '#5aa7d6'], ['DSC', '2', '#7cb342'], ['EBC', '2', '#c0a330']];
    items.forEach(([lbl, val, col], idx) => {
      const y = 62 + idx * 46;
      dx.strokeStyle = col; dx.lineWidth = 2; dx.strokeRect(382, y, 116, 40);
      dx.fillStyle = '#4a5360'; dx.font = 'bold 16px sans-serif'; dx.textAlign = 'left';
      dx.fillText(lbl, 392, y + 26);
      dx.fillStyle = '#111418'; dx.font = 'bold 30px sans-serif'; dx.textAlign = 'right';
      dx.fillText(val, 488, y + 30);
    });
    dTex.needsUpdate = true;
  };
  return { g, front, rear };
}

function buildModel(color = 0x9b1b1b) {
  if (TEMPLATE) return buildReal(color);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.95 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdedede, metalness: 1, roughness: 0.18 });
  const alu = new THREE.MeshStandardMaterial({ color: 0x8a8d90, metalness: 0.9, roughness: 0.35 });
  const lightM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 3 });
  const tailM = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1010, emissiveIntensity: 2 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const wheel = (z) => {
    // outer group = steering (yaw), inner group = rolling (spin): separate axes so the wheel never wobbles
    const steerG = new THREE.Group();
    const w = new THREE.Group(); steerG.add(w); steerG.userData.spin = w;
    const tire = new THREE.Mesh(new THREE.TorusGeometry(R - 0.07, 0.075, 12, 32), rubber); tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.05, 24, 1, true), alu); rim.rotation.z = Math.PI / 2; w.add(rim);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, (R - 0.1) * 2, 0.04), alu); s.rotation.x = (i / 5) * Math.PI; w.add(s); }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 24), chrome); disc.rotation.z = Math.PI / 2; disc.position.x = 0.06; w.add(disc);
    steerG.position.set(0, R, z); g.add(steerG); return steerG;
  };
  const front = wheel(WB / 2), rear = wheel(-WB / 2);
  // frame + swingarm
  add(new THREE.BoxGeometry(0.12, 0.08, 0.75), alu, 0.1, R + 0.05, -WB / 2 + 0.38, 0.12);
  add(new THREE.BoxGeometry(0.12, 0.08, 0.75), alu, -0.1, R + 0.05, -WB / 2 + 0.38, 0.12);
  add(new THREE.BoxGeometry(0.1, 0.1, 0.95), alu, 0, 0.78, 0.15, -0.45);
  // engine
  add(new THREE.BoxGeometry(0.3, 0.3, 0.42), black, 0, 0.52, 0.0);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 20), alu, 0, 0.5, 0.05, 0, 0, Math.PI / 2);
  // sport-bike bodywork: side silhouettes extruded with a big bevel (z forward, y up in the profile)
  const prof = (pts, width, bevel, mat, x = 0) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
    s.splineThru([...pts.slice(1), pts[0]].map((p) => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 6, curveSegments: 48 });
    geo.translate(0, 0, -(width - 2 * bevel) / 2); geo.rotateY(-Math.PI / 2); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.position.x = x; m.castShadow = true; g.add(m); return m;
  };
  // tank + tail (one piece)
  prof([[0.42, 0.86], [0.3, 1.0], [0.05, 1.04], [-0.12, 0.93], [-0.42, 0.9], [-0.78, 1.02], [-0.84, 0.98], [-0.6, 0.8], [-0.1, 0.76], [0.38, 0.74]], 0.34, 0.07, paint);
  // seat
  prof([[-0.1, 0.93], [-0.44, 0.9], [-0.46, 0.94], [-0.12, 0.98]], 0.26, 0.04, black);
  // front fairing with nose
  prof([[0.8, 0.9], [0.62, 1.06], [0.46, 1.08], [0.38, 0.92], [0.42, 0.74], [0.62, 0.72]], 0.3, 0.06, paint);
  // belly pan
  prof([[0.3, 0.6], [-0.1, 0.36], [-0.3, 0.4], [-0.2, 0.6]], 0.3, 0.05, black);
  add(new THREE.BoxGeometry(0.12, 0.04, 0.03), tailM, 0, 0.99, -0.84);
  // headlights + screen
  add(new THREE.SphereGeometry(0.055, 16, 10), lightM, 0.08, 0.92, 0.85);
  add(new THREE.SphereGeometry(0.055, 16, 10), lightM, -0.08, 0.92, 0.85);
  add(new THREE.BoxGeometry(0.3, 0.2, 0.015), new THREE.MeshPhysicalMaterial({ color: 0x1a2530, transparent: true, opacity: 0.55, roughness: 0.03, metalness: 0.2 }), 0, 1.2, 0.62, -1.0);
  // forks + bars
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), chrome, 0.09, 0.66, WB / 2 - 0.12, -0.42);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), chrome, -0.09, 0.66, WB / 2 - 0.12, -0.42);
  // clip-on bars + grips, above the fairing so the hands visibly hold them
  // steering head pivot: bars + grips turn with the front wheel
  const bars = new THREE.Group(); bars.position.set(0, 1.13, 0.48); g.add(bars);
  const addB = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; bars.add(m); return m; };
  addB(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), alu, 0, 0, -0.06, 0, 0, Math.PI / 2);
  addB(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 10), black, 0.3, 0, -0.06, 0, 0, Math.PI / 2);
  addB(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 10), black, -0.3, 0, -0.06, 0, 0, Math.PI / 2);
  addB(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), alu, 0, -0.07, -0.03, -0.3);
  g.userData.bars = bars;
  // exhaust
  add(new THREE.CylinderGeometry(0.055, 0.045, 0.55, 14), chrome, 0.16, 0.55, -0.55, Math.PI / 2 + 0.25);
  return { g, front, rear };
}

export class Bike {
  static async preload() {
    try { const [gl] = await Promise.all([new GLTFLoader().loadAsync('/assets/vehicles/bike/panigale.glb'), optimizerReady]); TEMPLATE = gl.scene;
      // Transmissive glass makes three.js re-draw the WHOLE scene into a transmission buffer every frame
      // (~340 extra draw calls) for one windscreen. Plain alpha glass looks the same at this size.
      TEMPLATE.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m.transmission > 0) {
        m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false; m.roughness = Math.min(m.roughness, 0.1); m.needsUpdate = true; } });
    }
    catch (e) { console.warn('bike model failed, using the built-in one', e); }
    try { TEMPLATE_DIRT = (await new GLTFLoader().loadAsync('/assets/vehicles/dirt/yz450f.glb')).scene; }
    catch (e) { console.warn('dirt bike model failed, it uses the superbike body', e); }
  }
  static GEARS = [2.65, 1.95, 1.58, 1.36, 1.21, 1.1];
  constructor(game, pos, heading, color, kind = 'sport') {
    this.game = game;
    this.kind = kind; this.P = PROFILES[kind] || PROFILES.sport;
    // geometry per type: the dirt model is built in metres (scale 1); the superbike in its model units
    const dirt = kind === 'dirt' && TEMPLATE_DIRT;
    this.WB = dirt ? 1.482 : WB; this.R = dirt ? 0.355 : R; this.SC = dirt ? 0.93 : SCALE;   // dirt: 93% (Diogo: 100% too big, 88% a bit small)
    const { g, front, rear } = dirt ? buildDirt() : buildModel(color);
    this.model = g; this.front = front; this.rear = rear;
    front.userData.y0 = front.position.y; rear.userData.y0 = rear.position.y;
    // hierarchy: root(pos,yaw) -> lean(roll) -> pivot(at rear axle, pitch) -> model
    this.root = new THREE.Group(); this.lean = new THREE.Group(); this.pivot = new THREE.Group();
    this.root.add(this.lean); this.lean.add(this.pivot); this.pivot.add(g); g.scale.setScalar(this.SC);
    this.pivot.position.set(0, 0, -this.WB * this.SC / 2); g.position.set(0, 0, this.WB * this.SC / 2);
    this.seat = new THREE.Object3D(); this.seat.position.set(0, 1.02, -0.26); g.add(this.seat);
    this.bars = g.userData.bars;
    this.gripL = new THREE.Object3D(); this.gripL.position.set(0.3, 0, -0.06); this.bars.add(this.gripL);
    this.gripR = new THREE.Object3D(); this.gripR.position.set(-0.3, 0, -0.06); this.bars.add(this.gripR);
    this.pegL = new THREE.Object3D(); this.pegL.position.set(0.2, 0.5, -0.2); g.add(this.pegL);
    this.pegR = new THREE.Object3D(); this.pegR.position.set(-0.2, 0.5, -0.2); g.add(this.pegR);
    if (g.userData.real) {
      g.updateMatrixWorld(true);
      const U = g.userData; this.seat.position.copy(U.seat);
      for (const [o, p, pi] of [[this.gripL, U.grips[0], U.gripsIn?.[0]], [this.gripR, U.grips[1], U.gripsIn?.[1]]]) {
        g.add(o); o.position.copy(p); o.updateMatrixWorld(true); this.bars.attach(o);
        if (pi) { const q = new THREE.Object3D(); g.add(q); q.position.copy(pi); q.updateMatrixWorld(true); this.bars.attach(q); o.userData.inner = q; }
      }
      this.pegL.position.copy(U.pegs[0]); this.pegR.position.copy(U.pegs[1]);
    }
    game.scene.add(this.root);
    if (game.setup) g.traverse((m) => { if (m.isMesh && m.material) game.setup(m.material); });
    // physics proxy
    const W = game.phys;
    // body origin = ground contact point. The wall-collision capsule floats ABOVE curb height
    // (bottom at 0.5 m) so curbs/kerbs/slab edges never snag it; ground height comes from a downward ray.
    this.body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z));
    this.col = W.createCollider(RAPIER.ColliderDesc.capsule(0.3, 0.32).setTranslation(0, 1.12, 0).setCollisionGroups((0x0004 << 16) | 0xfffd), this.body);   // ragdolls (group 2) pass through
    this.kcc = W.createCharacterController(0.03);
    this.kcc.setSlideEnabled(true);
    this.kcc.setApplyImpulsesToDynamicBodies(true);
    // ground = the town (fixed) and ragdoll bodies (group bit 0x0008): a wheel rolls up over a body like a kerb
    this.groundFilter = (c) => { const p = c.parent(); return !p || p.isFixed() || ((c.collisionGroups() >>> 16) & 0x0008) !== 0; };
    // the tyres as kinematic spheres that only touch ragdolls: they push / roll a body the bike runs into
    this.wheelCols = [];
    this.wheelBodies = [0, 1].map(() => {
      const b = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y + this.R * this.SC, pos.z));
      this.wheelCols.push(W.createCollider(RAPIER.ColliderDesc.ball(this.R * this.SC * 0.92).setCollisionGroups((0x0004 << 16) | 0x0008).setFriction(0.9), b));
      return b;
    });
    // the bike's own move must not collide with its own tyre spheres: it did, and the body could only creep up to
    // its front wheel each step, so it topped out at ~77 km/h (sport) / ~56 (dirt) while the speedometer kept rising
    // (a downed bike slides on through bodies: its own rider's ragdoll starts overlapping it and used to stop it dead)
    this.moveFilter = (c) => !this.wheelCols.includes(c) && !(this.downed && (c.collisionGroups() >>> 16) === 0x0008)   // (exactly the ragdoll membership: default groups have every bit set);
    this.h = heading; this.vel = new THREE.Vector2(0, 0); // world-space horizontal velocity (x,z)
    this.vy = 0; this.steer = 0; this.leanA = 0; this.pitch = 0; this.pv = 0; this.crash = 0; this.gripMul = 1; this.spin = 0;
    this.sync();
  }
  get pos() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }
  groundAt(x, y, z) {
    const W = this.game.phys;
    const hit = W.castRay(new RAPIER.Ray({ x, y: y + 1.4, z }, { x: 0, y: -1, z: 0 }), 6, true, undefined, undefined, this.col, undefined, this.groundFilter);
    return hit ? y + 1.4 - hit.timeOfImpact : null;
  }
  /** Wheelie angle for the balance equation: pitch + phi, with the pitch scaled so the balance point (where gravity
   *  stops pulling the front down) sits at P.balance (sport ~58 deg, dirt ~62 deg) instead of 90 deg - phi (~49 / ~41).
   *  Diogo 3 Dec: "there's a point of no return but it's too far forward; it should only loop past a point further
   *  back". Near the ground it's the same equation (pop and lift unchanged); up high you get more room before it goes. */
  wAng(pitch) { const phi = this.P.phi ?? 0.71, bal = this.P.balance ?? 1.01; return pitch * ((Math.PI / 2 - phi) / bal) + phi; }
  speed() { const f = this.fwd(); return this.vel.x * f.x + this.vel.y * f.y; }
  fwd() { return new THREE.Vector2(Math.sin(this.h), Math.cos(this.h)); }

  update(dt, input) {
    this.ridden = !!input;
    const t0 = this.nextPos || this.body.translation();
    this.prevVis = { x: t0.x, y: this.visY ?? t0.y, z: t0.z, h: this.h, pitch: this._curPitch ?? this.pivot.rotation.x, lean: this._curLean ?? this.lean.rotation.z };
    const { thr = 0, brk = 0, st = 0, back = 0, frontLean = 0, hand = 0 } = input || {};
    this.gripMul = gripAt(t0.x, t0.z);   // surface + rain grip (sim/surface.ts): scales lean grip, braking, traction
    // knobbly motocross tyres bite into dirt and grass (and lose a little on tarmac): the dirt bike keeps ~0.8 off-road
    if (this.kind === 'dirt') { const k = surfaceAt(t0.x, t0.z); if (k === 'dirt' || k === 'grass') this.gripMul = Math.max(this.gripMul, 0.8); }
    const f = this.fwd(), r = new THREE.Vector2(f.y, -f.x);
    // forward speed; in the air along where it flies (the yawed heading x cos(yaw) bled it away every step: a tap of
    // A in the air cost ~30 km/h, holding it stopped the bike in mid-air, QA round 4)
    let vF = this.air && this._airDir ? this.vel.x * this._airDir.x + this.vel.y * this._airDir.y : this.vel.x * f.x + this.vel.y * f.y;
    let vS = this.vel.x * r.x + this.vel.y * r.y;      // sideways slip
    if (this._bumpT) this._bumpT = Math.max(0, this._bumpT - dt);
    if (this._landCut) this._landCut = Math.max(0, this._landCut - dt);
    // a crash is simulated as a real rigid body (crashStep) until it comes to rest; getting on ends it
    if (this.crashBody) { if (input) this.endCrashBody(); else { this.crashStep(dt); return 0; } }
    // A crashed bike stays on its side until someone gets on: then it is lifted upright (~1 s) before it rides.
    if (this.downed && input) { this.downed = false; this.raise = 1.0; this.roll = 0; this.rollV = 0; this.tumbling = false; this.tumbleR = 0; this.tumbleP = 0; this.hop = 0; this.downSide = 1; this.ragdollContact(true); }
    if (this.raise > 0) this.raise -= dt;
    const crashed = this.crash > 0 || this.downed || this.raise > 0;
    if (crashed) {
      this.crash = Math.max(0, this.crash - dt);
      // sliding on its side: Coulomb friction, drag factor ~0.5 (accident-reconstruction tests of motorcycles
      // sliding on asphalt: 0.3-0.7, ~0.45 typical), so 56 km/h slides ~25 m over ~3 s; being lifted: held still
      const mu = this.raise > 0 ? 3 : 0.5, sp = Math.hypot(vF, vS), dv = mu * 9.81 * dt;
      const k = sp > dv ? (sp - dv) / sp : 0; vF *= k; vS *= k;
      this.tumbleStep(dt, sp);
    }
    else {
      const v0 = vF;
      vF = this.drivetrain(dt, vF, thr && !(this._landCut > 0) && !(this._bumpT > 0), brk, hand, frontLean, back);   // no drive a moment after a hard landing or a knock into a wall (it jittered against it on the throttle)
      if (this.air) vF = v0 - Math.sign(v0) * this.P.drag * v0 * v0 * dt;   // airborne: the wheels push on nothing, only the air slows it
      // measured forward acceleration (smoothed ~0.1 s): the only thing that can hold a front wheel up
      this.aLong = (this.aLong || 0) + ((vF - v0) / Math.max(dt, 1e-3) - (this.aLong || 0)) * Math.min(1, dt * 25);   // ~0.04 s: the pitch reacts to a throttle chop at once
    }
    // steering input: quick in, quicker back to centre
    const want = crashed ? 0 : st;
    // PROGRESSIVE input: holding A/D builds lean gradually (tap = slight lean, hold ~1.3 s = full lean);
    // releasing lets the bike stand back up smoothly
    const pressing = want !== 0 && Math.sign(want) === Math.sign(this.steer || want);
    const rate = pressing ? 5.5 : (want !== 0 ? 9 : 6);         // ~0.18 s to full input, quicker release / direction change
    this.steer += THREE.MathUtils.clamp(want - this.steer, -rate * dt, rate * dt);
    const av = Math.abs(vF);
    const P = this.P;
    const L = this.WB * this.SC, g = 9.81, LOCK = P.barLock;                      // bar lock (sport 40 deg, dirt 46)
    this.w = this.w || 0; this.vS = this.vS || 0; this.beta = this.beta || 0;
    this.roll = this.roll || 0; this.rollV = this.rollV || 0;
    const dir = Math.sign(vF || 1);
    const steerMul = this.pitch > 0.12 ? 0.35 : 1;
    const kmh = av * 3.6;
    // ONE physical model at every speed (no arcade blend):
    // 1) the input asks for a LEAN. Full input = how far a street rider leans for a hard turn at this speed:
    //    ~12 deg at 10 km/h, ~22 at 20, ~34 at 40, ~43 at 70, ~47 at 100+ (a held hang-off adds a few degrees),
    //    and never more than the tightest turn the bars allow.
    // 2) the bike ROLLS toward it like the heavy pendulum it is: an under-damped spring with a rate limit, so
    //    it takes ~0.4-0.6 s to lay it in, carries momentum, and swings a touch past upright when released.
    //    Slower to roll at speed (gyroscopic stiffness), quicker at town speeds.
    // 3) the TURN follows the lean (a = g * tan(lean)): the bike only turns once it is leaned over.
    // Two regimes, like a real rider:
    //  SLOW (< ~18 km/h): you steer with the BARS. Tight circle (R ~3 m at walking pace), the bike stays nearly
    //    upright (~5 deg shown) because the rider counterweights; the turn does not wait for any lean.
    //  FAST (> ~30 km/h): you steer by LEANING. Street lean cap by speed (rider studies: avg ~18 deg, most 24-30,
    //    experienced max ~34-40): ~19 at 25 km/h, ~25 at 40, ~32 at 65, ~35 at 100+ (+3 hanging off). The turn
    //    follows the lean (w = g tan(roll)/v) so it is only as tight as that lean allows, and laying the bike
    //    over gets progressively slower with speed (gyroscopic stiffness).
    const R_BAR = P.rBar[0] + P.rBar[1] * av * av;
    const MAXB = (6 + 44 * (1 - Math.exp(-Math.pow(kmh / 40, 1.4))) + 4 * (this.hangOff || 0)) / 57.3;
    // Diogo's call (2 Dec): the bar-steered feel (sharp, upright, rider counter-leaning) all the way to ~55 km/h,
    // then a gradual hand-over to leaning, complete by ~80 km/h. Yaw rate in bar mode tops out ~1.15 rad/s.
    // GRIP: in leaned turns the tyres hold ~1.5x what the lean alone gives (Diogo: 'better grip, turns faster'),
    // so the same lean makes a tighter circle without laying the bike any further over.
    const GRIP = P.grip * this.gripMul;   // sport: superbike on sticky tyres (Diogo: turning at 100 km/h was far too slow)
    const wBar = Math.min(av / R_BAR, P.wBarMax), wLean = GRIP * g * Math.tan(MAXB) / Math.max(av, 0.5);
    const slow = P.barTo ? 1 - THREE.MathUtils.smoothstep(kmh, P.barTo[0], P.barTo[1]) : 1;   // sport: bars to 55, lean by 80; dirt: bars always
    const wLock = THREE.MathUtils.lerp(wLean, wBar, slow);                      // bars set it slow, lean+grip set it fast
    const leanLock = Math.min(MAXB, Math.atan(av * wLock / (GRIP * g)));       // the lean that turn needs (capped)
    if (crashed) { this.w = (this.wA || 0) * Math.exp(-3 * dt); this.wA = this.w; this.rollV = 0; }
    else if (this.air) {
      // in the air A/D turn the bike a little and roll it (GTA V fInAirSteerMult: some air steering; it held dead
      // straight here, so a sideways landing couldn't even be made, QA round 2): ~57 deg/s, ~25 deg of roll
      // (~18 deg/s of yaw: it turns the bike, not where it flies, below; GTA's -2.5 in-air steer: a small rotation.
      // 57 deg/s bent the flight 26 m sideways, QA round 3)
      this.w = (this.wA || 0) + (this.steer * 0.32 * dir - (this.wA || 0)) * Math.min(1, dt * 3); this.wA = this.w;
      this.roll += (this.steer * 0.35 - this.roll) * Math.min(1, dt * 3); this.rollV = 0;
    }
    else {
      // slow: the rider keeps the bike close to upright (counterweighting); shown lean ~40% of the physics one
      // (the dirt bike is always bar-steered: its shown lean grows with speed instead, to the full lean by ~80 km/h:
      // GTA's Sanchez banks to 40 deg at speed; it showed 21 at 100)
      const show = P.barTo ? THREE.MathUtils.lerp(1, P.leanShowSlow, slow) : THREE.MathUtils.lerp(P.leanShowSlow, 1, THREE.MathUtils.smoothstep(kmh, 30, 80));
      // shown lean at town speeds: toward what the bar-steered turn physically needs, up to ~32 deg from ~25 km/h
      // (it showed 17 deg on a 7 m circle at 29 km/h, where the turn needs ~44: QA round 3); the turn is unchanged
      const leanShow = Math.max(leanLock, Math.min(Math.atan(av * wLock / g), (30 / 57.3) * THREE.MathUtils.smoothstep(kmh, 10, 50)) * slow);   // gentler lean at town speeds (~20-25 deg at 30 km/h)
      let tgt = this.steer * steerMul * leanShow * show;
      if (hand && av > 4) tgt *= 0.62;   // rear-brake lockup stands the bike up out of max lean
      if (P.leanCapDeg) { const cap = THREE.MathUtils.lerp(P.leanCapDeg[0], P.leanCapDeg[1], THREE.MathUtils.smoothstep(kmh, 8, 35)) / 57.3; tgt = THREE.MathUtils.clamp(tgt, -cap, cap); }   // dirt: bike leans under an upright rider
      // The faster you go, the harder the bike is to lay over (wheel gyroscopic stiffness grows with speed):
      // spring and roll-rate cap fall off smoothly with speed, no plateau. Quick when slow, deliberate when fast.
      const om = 9.0 / (1 + av / 38), zeta = 0.62, rateMax = 3.9 / (1 + av / 32);   // flick ~145 deg/s at 60 km/h (GTA-snappy; was 120)   // superbike flick: rate cap 10 km/h ~170 deg/s, 100 ~95, 150 ~70
      const acc = om * om * (tgt - this.roll) - 2 * zeta * om * this.rollV;
      this.rollV = THREE.MathUtils.clamp(this.rollV + acc * dt, -rateMax, rateMax);   // ~140 deg/s slow, ~45 deg/s fast
      this.roll = THREE.MathUtils.clamp(this.roll + this.rollV * dt, -1.02, 1.02);
      const wKin = this.steer * steerMul * wLock * dir;                          // bars: turn straight away
      const fastK = 1 + (P.turnFast || 0) * THREE.MathUtils.smoothstep(kmh, 80, 140);   // sport: a slightly tighter line at speed
      const wBal = THREE.MathUtils.clamp(GRIP * fastK * g * Math.tan(this.roll) / Math.max(av, 0.3), -wLock, wLock) * dir;
      let w = THREE.MathUtils.lerp(wKin, wBal, 1 - slow);                       // bars to ~55 km/h, lean from ~80
      if (hand && av > 2.5) {
        const lowBoost = THREE.MathUtils.lerp(0.55, 0.15, THREE.MathUtils.smoothstep(kmh, 30, 95));
        w *= 1 + lowBoost * Math.min(1, Math.abs(this.beta) / 0.25);  // rear lockup pivots tighter at low speed, subtle at high speed
      }
      this.w = w; this.wA = w;
    }
    // rear-brake / handbrake slide (Space): the rear steps out, yaw is boosted, the bike carries a slip angle
    let betaT = 0;
    if (!crashed && av > 2.5 && !this.air) {
      if (hand) betaT = -this.steer * this.P.slide * dir;
      else if (brk) betaT = -this.steer * 0.06;
      if (hand && av > 8 && !this.steer) betaT = 0.06 * (this._rbSide ||= Math.random() < 0.5 ? -1 : 1);   // Space alone: the locked rear steps out a touch (GTA)
    }
    this.beta += (betaT - this.beta) * Math.min(1, dt * (betaT ? 4 : 4.5));
    if (!crashed && !this.air) this.crashChecks(dt, vF, brk);
    this.vS = vF * Math.tan(this.beta);
    vS = this.vS;
    this.yawRate = this.w;
    // visible bar angle = the geometry this turn needs (big when slow, almost nothing at speed)
    // stopped / crawling: the bars follow A/D directly (you can turn them standing still); moving: the geometry
    const geo = THREE.MathUtils.clamp(Math.atan(this.w * L / Math.max(av, 0.3)) * dir, -LOCK, LOCK);
    this.delta = THREE.MathUtils.lerp(this.steer * LOCK * 0.9, geo, THREE.MathUtils.smoothstep(av, 0.4, 2.5));
    this.slide = Math.abs(this.beta) > 0.12 && av > 5;
    this.barAngle = this.delta;
    if (this.burnout) {
      // rotating burnout: the front brake is the pivot, rear thrust slings the tail round (~70 deg/s at full A/D);
      // the middle of the wheelbase moves so the FRONT contact stays put: lateral speed = -(L/2) w
      // (same sign as normal steering: D swings it the way D steers; it went the other way, Diogo 5 Dec)
      this.w = this.steer * 1.2; this.wA = this.w; this.yawRate = this.w;
      this.roll += (this.steer * 0.06 - this.roll) * Math.min(1, dt * 6); this.rollV = 0;
      vS = -(L / 2) * this.w; this.vS = vS; this.beta = 0;
      this.delta = this.barAngle = this.steer * LOCK * 0.5;
    }
    this.h += this.w * dt;
    this.targetLean = this.roll;
    const f2 = this.fwd(), r2 = new THREE.Vector2(f2.y, -f2.x);
    if (this.air && !crashed && this._airDir) this.vel.set(this._airDir.x * vF, this._airDir.y * vF);   // in the air it flies on where it took off toward
    else this.vel.set(f2.x * vF + r2.x * vS, f2.y * vF + r2.y * vS);
    if (this.air && !crashed) {
      // Shift spins the bike up to ~126 deg/s within ~0.25 s; let go and it keeps turning, easing off (it has
      // momentum); it only levels itself within ~45 deg of upright, at <= 60 deg/s (QA round 2: any flip past 180
      // finished itself, faster than while held). Upright = the nearest whole turn.
      const inp = (back ? 1 : 0) - (frontLean ? 1 : 0);
      this.airPV = this.airPV || 0;
      if (inp) this.airPV += (inp * 2.2 * Bike.airTurn - this.airPV) * Math.min(1, dt * 4);
      else {
        // let go: the spin eases (~0.25 s) into GTA's self-levelling toward the nearest upright, ~80 deg/s within 70 deg
        // and ~48 deg/s beyond (13 deg/s beyond 70 couldn't save a half-done flip, QA round 6)
        const up = Math.round((this.airPitch || 0) / (Math.PI * 2)) * Math.PI * 2, err = (this.airPitch || 0) - up;
        const lvl = THREE.MathUtils.clamp(-err * 2.5, -1.4, 1.4) * (Math.abs(err) < 1.22 ? 1 : 0.6);
        this.airPV += (lvl - this.airPV) * (1 - Math.exp(-4 * dt));
      }
      this.airPitch = (this.airPitch || 0) + this.airPV * dt;
      this.airT = (this.airT || 0) + dt;
    } else if (this.airPitch) {
      this.airPV = 0;
      this.airPitch *= Math.exp(-12 * dt); if (Math.abs(this.airPitch) < 0.002) this.airPitch = 0; this.airT = 0;
    }    // wheelie / stoppie pitch dynamics (pivot moves to the contact wheel); on the ground only: in the air Shift
    // pitches the whole bike (airPitch above), and the stoppie run there threw the rider off mid-air (QA 4 Dec)
    if (!crashed && !this.air) {
      // Wheelie / stoppie as a balance: the centre of mass sits ~0.6 m up and ~0.7 m ahead of the rear axle, so
      // gravity pulls the front down hard at first, less and less as it rises, nothing at the balance point
      // (~49 deg) and beyond that it flips you. Throttle lifts it (strongly in 1st/2nd), lifting off lets it
      // drop, the rear brake (S) brings it down fast. Stoppie: hard front braking at speed tips the rear up
      // around the front axle, with its own balance point (~45 deg).
      // WHEELIE, real physics about the rear contact patch: pitch acceleration = K (a sin(t+phi) - g cos(t+phi)),
      // with a = the bike's MEASURED forward acceleration and phi = the CoG's angle above the road seen from the
      // rear tyre (balance point = 90 deg - phi = ~49 deg). Nothing else holds the front up:
      //  - no acceleration (rev limiter, cruising, a slow high gear, off the throttle) -> the front comes down;
      //  - the balance point is UNSTABLE: past it you flip, short of it you drop; hold it by feathering W,
      //    bring it down with the rear brake (S). Shift = weight back + clutch up (x1.35 lift; without it the
      //    bike's wheelie control keeps the front down). A superbike's ~1 g in 1st/2nd lifts; 3rd+ barely does.
      // STOPPIE: hard front braking pivots about the front tyre the same way (balance ~45 deg).
      const PHI = this.P.phi ?? 0.71, PHI_F = 0.79, K = 0.8, g0 = 9.81;
      // dirt clutch pop: pressing Shift+W (on the throttle) gives a short extra lift, like dumping the clutch
      const popOn = back && thr;
      // armed by the press, fires once the bike is rolling (from a standstill the pop used to be wasted at 0 km/h)
      if (!popOn) this._popArmed = false;
      else if (!this._popArmed && vF > 1 && this.pitch < 0.15) { this.popT = 0.45; this._popArmed = true; }
      this.popT = Math.max(0, (this.popT || 0) - dt);
      let alpha, rearPivot;
      if ((rearPivot = this.pitch > 0 || (this.pitch === 0 && !(frontLean && brk)))) {
        const ang = this.wAng(this.pitch);
        // WHEELIE = ONE equation, no hold, no target angle (Diogo 3 Dec: "why does it maintain the wheelie by
        // itself?"). Rigid body pivoting on the rear contact patch; in the bike's accelerating frame the inertial
        // force m*a at the CoM lifts, gravity m*g pulls down. Drive and brake forces act AT the contact patch, so
        // they only enter through a (the measured longitudinal acceleration):
        //   (I_G + m r^2) th'' = m r (a sin(th + phi) - g cos(th + phi))   ->   th'' = K (a sin - g cos),  K = r / (k^2 + r^2)
        // Data (bike + 75 kg rider): Panigale V4 S wheelbase 1.469 m, 198 kg wet (ducati.com spec sheet); YZ450F
        // wheelbase 1.485 m, 111 kg (yamaha-motor.eu). CoM with rider ~0.60-0.65 m up and ~0.70 m ahead of the rear
        // axle on the sport bike (phi ~0.71 rad, balance point 90 - 41 = ~49 deg), higher and further back on the
        // MX bike (standing rider: phi ~0.86, balance ~41 deg). Pitch radius of gyration k ~0.5 m and r ~0.95 m give
        // K ~0.8 /m (Cossalter, Motorcycle Dynamics, 2nd ed., ch. 1 & 7: geometry/inertia of a sport bike + rider;
        // wheelie onset a/g = b/h: en.wikipedia.org/wiki/Wheelie, cycleworld.com "What Is the Wheelie Limit?").
        // Consequences, all from the equation, none tuned by eye:
        //  - steady throttle is UNSTABLE: at ~1 g drive the lift beats gravity anywhere above ~5 deg (sport) so it
        //    climbs and loops; once the revs hit the limiter or a tall gear runs out of pull, a -> 0 and it falls.
        //  - off the throttle: a < 0 (engine braking + drag), gravity alone at 30 deg = ~3 rad/s^2 -> down in ~0.5-0.7 s,
        //    faster at speed (more drag) and with engine braking.
        //  - rear brake: in a wheelie ALL braking is at the rear tyre (~0.5 g, see drivetrain) -> a ~ -5 m/s^2 pitches
        //    the nose down at ~6 rad/s^2: the classic "cover the rear brake" save.
        //  - Shift = rider weight back + clutch / wheelie control off: the CoM moves back a few cm (phi + 0.03) and
        //    the clutch slip lets the engine's torque reach the tyre (wheelieLift on the drive, plus the dirt pop).
        // Holding a balance-point wheelie therefore takes a rider: W when it sags, off / S when it climbs.
        const lifting = back && thr;
        // (sport: the lift grows with speed, so Shift+W still pops it at 150+ where the power-limited drive alone can't)
        const liftK = this.P.wheelieLift * (1 + (this.P.liftFast || 0) * THREE.MathUtils.smoothstep(Math.abs(vF) * 3.6, 50, 140));
        const aDrive = (this.aLong || 0) * (lifting && (this.aLong || 0) > 0 ? liftK : 1);
        // rider forward over the bars once it's up (W without Shift): his weight moves the balance point ~10 deg
        // higher, so a held wheelie sits higher (the rigid-body bike's behaviour Diogo liked, 4 Dec)
        const overBars = !back && this.pitch > 0.3 ? 0.15 * THREE.MathUtils.smoothstep(this.pitch, 0.3, 0.5) : 0;
        const ang2 = ang + (back ? 0.03 : 0) - overBars;
        alpha = K * (aDrive * Math.sin(ang2) - g0 * Math.cos(ang2));
        // off the gas: his weight goes forward at once (Diogo: the front came down too slowly); eased off over the
        // last ~15 deg and while the nose already falls fast, so the front lands instead of slamming
        if (!thr && this.pitch > 0.04) alpha -= K * g0 * 0.9 * Math.cos(ang2) * THREE.MathUtils.smoothstep(this.pitch, 0.04, 0.3) * (1 - THREE.MathUtils.smoothstep(-this.pv, 1.5, 3));
        if (popOn && vF > 0.5 && this.P.pop) alpha += K * this.P.pop * (this.popT / 0.45) * Math.sin(ang2);
      } else {
        const ang = -this.pitch + PHI_F;
        // braking decel (m/s^2, effective); the rider eases the front brake as the rear comes up, so the stoppie
        // hovers at ~15-25 deg while the speed bleeds off instead of flipping in < 1 s (GTA V: stoppie balance point
        // ~-10 deg; QA 4 Dec)
        const d = frontLean && brk && vF > 4 ? 12.6 * this.P.stoppie * Math.min(1, vF / 10) * (1 - THREE.MathUtils.smoothstep(-this.pitch, 0.1, 0.32)) : 0;
        alpha = -K * (d * Math.sin(ang) - g0 * Math.cos(ang));
      }
      if (this.pitch === 0 && (rearPivot ? alpha <= 0 : alpha >= 0)) this.pv = 0;      // both wheels down, nothing lifting
      else {
        this.pv += alpha * dt; this.pv *= Math.exp(-(this.pitch < 0 ? 4 : this.P.topLoose ? 0.25 : 0.5) * dt);   // a stoppie is ridden on the lever: well damped
        if (!thr && this.pitch > 0 && this.pv > 0 && !this.P.topLoose) this.pv = 0;   // off the gas it stops rising at once   // light damping (tyre/suspension losses): slows divergence, never holds an angle
         this.pv = THREE.MathUtils.clamp(this.pv, -1.6, this.P.pitchUp ?? 0.8);   // climb rate capped ~45 deg/s: a playability limit that only slows the rise, never holds an angle
        const np = this.pitch + this.pv * dt;
        if ((this.pitch > 0 && np <= 0) || (this.pitch < 0 && np >= 0)) {
          // touchdown: the fork / shock take the landing
          if (this.S) { const hit = Math.min(1.4, Math.abs(this.pv) * 0.35); if (this.pitch > 0) this.S.vF -= hit; else this.S.vR -= hit; }
          this.pitch = 0; this.pv = 0;
        } else this.pitch = np;
      }
      if (this.pitch > (this.P.balance ?? 1.01) + 0.45 || this.pitch < -1.0) this.fall();   // ~26 deg past the balance point = looped
      // wheelie score
      // score: live timer while up, and the time + metres + personal best on landing (pt-PT)
      if (this.pitch > 0.12) {
        this.wheelieT = (this.wheelieT || 0) + dt; this.wheelieM = (this.wheelieM || 0) + Math.abs(vF) * dt;
        if (this.wheelieT > 0.6 && (this._wToastT = (this._wToastT || 0) - dt) <= 0) { this._wToastT = 0.1; this.game.toast?.(`Cavalo ${this.wheelieT.toFixed(1)} s · ${Math.round(this.wheelieM)} m`); }
      } else if (this.wheelieT > 1) {
        const best = Bike.bestWheelie = Math.max(Bike.bestWheelie || 0, this.wheelieT);
        this.game.toast?.(`Cavalo ${this.wheelieT.toFixed(1)} s · ${Math.round(this.wheelieM)} m${best === this.wheelieT ? ' · novo recorde!' : ` · recorde ${best.toFixed(1)} s`}`);
        this.wheelieT = 0; this.wheelieM = 0;
      } else { this.wheelieT = 0; this.wheelieM = 0; }
    } else { this.pitch *= Math.exp(-4 * dt); }
    // horizontal move with wall collisions (capsule is above kerb height)
    const desired = { x: this.vel.x * dt, y: 0, z: this.vel.y * dt };
    this.kcc.computeColliderMovement(this.col, desired, undefined, undefined, this.moveFilter);
    const mv = this.kcc.computedMovement(); mv.y = 0;
    const dH = Math.hypot(desired.x, desired.z), mH = Math.hypot(mv.x, mv.z);
    const ratio = dH > 1e-4 ? mH / dH : 1;
    // A hit hard enough throws you off (GTA V: a head-on hit from ~25 km/h, a graze never): the speed INTO the surface,
    // on the step where the obstacle blocks the move (the slide below then takes that speed away). The old test ran a
    // step late, after the slide had zeroed it, so even 130 km/h into a wall never threw the rider (metrics 4 Dec).
    // Kerbs and steps climbed by the autostep don't block the move, so they don't count.
    if (!crashed && dH > 1e-4 && ratio < 0.98) {
      let hit = 0;
      for (let i = 0; i < this.kcc.numComputedCollisions(); i++) {
        const c = this.kcc.computedCollision(i); if (!c) continue;
        if (c.collider && (c.collider.collisionGroups() >>> 16) === 0x0008) continue;   // bodies (props, people) are pushed
        const n = c.normal1; if (Math.abs(n.y) > 0.6) continue;
        const hl = Math.hypot(n.x, n.z) || 1, nx = n.x / hl, nz = n.z / hl;
        const into = -(this.vel.x * nx + this.vel.y * nz);                             // speed into the surface
        if (into > hit) { hit = into; this.hitN = { x: nx, z: nz }; }
      }
      this.lastHit = hit;
      if (hit > 7) { this.wallHit = { nx: this.hitN.x, nz: this.hitN.z, v: hit }; this.fall('tumble'); }   // over the bars (a 'low' at 40 km/h only staggered him, QA round 4)
      else if (hit > 2.5 && !this._bumpT) {
        // a knock below ~25 km/h: the bike bounces back off it, the fork takes it, the camera jolts (it stopped dead
        // in one frame with nothing happening, QA round 4)
        this._bounce = { x: this.hitN.x * hit * 0.12, z: this.hitN.z * hit * 0.12 };   // applied after the wall slide below (it zeroed it); ~0.1 restitution
        if (this.S) this.S.vF -= hit * 0.25;
        this._bumpT = 0.4; this.bumpK = Math.min(1, hit / 7);
      }
    }
    // slide along walls: remove only the velocity going INTO what we hit (curbs/steps are climbed by autostep)
    if (ratio < 0.98 && dH > 0.005) {
      for (let i = 0; i < this.kcc.numComputedCollisions(); i++) {
        const c = this.kcc.computedCollision(i); if (!c) continue;
        if (c.collider && (c.collider.collisionGroups() >>> 16) === 0x0008) continue;   // bodies are pushed, not walls
        const n = c.normal1; if (Math.abs(n.y) > 0.6) continue;
        const hl = Math.hypot(n.x, n.z) || 1, nx = n.x / hl, nz = n.z / hl;
        const into = this.vel.x * nx + this.vel.y * nz;
        if (into < 0) { this.vel.x -= into * nx; this.vel.y -= into * nz; }
      }
    }
    if (this._bounce) { this.vel.x += this._bounce.x; this.vel.y += this._bounce.z; this._bounce = null; }
    const t = this.body.translation();
    const np = { x: t.x + mv.x, y: t.y, z: t.z + mv.z };
    // GROUND OR AIR (Diogo 4 Dec: jumps like GTA / real life). On the ground the bike carries the ground's own climb
    // rate (vyG); it leaves the ground only where the ground falls away faster than a free-flying bike would (a ramp
    // lip, a crest, a quay edge): then it flies on with the speed it had up the slope, speed x sin(slope over the
    // wheelbase), capped so a kerb STEP can't fire it into the air. A ledge drop of a few cm is a short hop.
    const gy = this.groundAt(np.x, t.y, np.z);
    // the slope under the wheels, from the ground itself (front vs rear contact): the suspension's own pitch lags at
    // speed (its tyres follow the ground up at ~2.6 m/s), so a 19 deg ramp read as 4 deg at 110 km/h
    if (!this.air) {
      const G = Bike.G, yb = t.y + (this.vy || 0) * dt - 0.5 * G * dt * dt;
      // a crest the bike can't follow: the ground's climb rate would have to drop faster than gravity can pull
      // (130 km/h over the hill stuck to it at ~2.4 g, QA round 2); only while really climbing (> 2.5 m/s, > 5 deg),
      // so a kerb's little step-up never counts
      const vyGn = gy === null ? 0 : (this.vyG || 0) + ((gy - t.y) / dt - (this.vyG || 0)) * Math.min(1, dt / 0.08);
      const crest = gy !== null && (this.vyG || 0) > 2.5 && (this.slopeS || 0) > 0.08 && (vyGn - (this.vyG || 0)) / dt < -1.2 * G;
      if (gy !== null && gy >= yb - 0.06 && !crashed && !crest) {
        this.vyG = (this.vyG || 0) + ((gy - t.y) / dt - (this.vyG || 0)) * Math.min(1, dt / 0.08);
        np.y = gy; this.vy = this.vyG;
        // rear contact -> the centre, measured only while it stays on the ground (in the step that leaves, the centre
        // is already over the drop; a probe at the front looked over the lip early)
        const Lw = this.WB * this.SC, gRr = this.groundAt(np.x - f.x * Lw / 2, t.y + 0.6, np.z - f.y * Lw / 2);
        if (gRr !== null && Math.abs(gy - gRr) < Lw) this.slopeS = (this.slopeS || 0) + (Math.atan2(gy - gRr, Lw / 2) - (this.slopeS || 0)) * Math.min(1, dt / 0.05);
      } else if (gy !== null && crashed) { np.y = gy; this.vy = 0; this.vyG = 0; }
      else {
        const vSlope = Math.abs(vF) * Math.sin(this.slopeS || 0) * Bike.launch;
        this.vy = Math.min(this.vyG || 0, Math.max(0, vSlope) + 0.6);
        this.air = true; this.airT = 0; this.airAtt = this.slopeS || 0; this.airTop = t.y;
        { const fa = this.fwd(); this._airDir = new THREE.Vector2(fa.x, fa.y); }
        np.y = t.y + this.vy * dt - 0.5 * G * dt * dt;
      }
    } else {
      this.vy -= Bike.G * dt; np.y = t.y + this.vy * dt; this.airTop = Math.max(this.airTop ?? t.y, np.y);
      // attitude in the air: keeps what it left the lip with, easing a little toward the flight path
      this.airAtt = (this.airAtt || 0) + (Math.atan2(this.vy, Math.max(Math.abs(vF), 1)) * 0.5 - (this.airAtt || 0)) * Math.min(1, dt * 0.8);
      if (gy !== null && np.y <= gy + 0.02) { const vImp = this.vy; np.y = gy; this.air = false; this.vy = 0; this.vyG = 0; this.land(vImp, np, f); }
    }
    if (np.y < -25) { np.y = 0.1; this.vy = 0; this.air = false; }
    this.body.setNextKinematicTranslation(np);
    // visual lean
    if (this.raise > 0) this.leanA += (0 - this.leanA) * Math.min(1, dt * 4);
    else if (crashed) this.leanA += (1.35 * (this.downSide || 1) - this.leanA) * Math.min(1, dt * (this.crashKind === 'high' ? 6 : 3));
    else this.leanA = -this.roll;                     // visual lean IS the physical lean
    // suspension: dive under braking, squat under power; gear-change jolt
    this.shiftKick = (this.shiftKick || 0) * Math.exp(-9 * dt);
    this.susp = (this.susp || 0) + ((-(this.accel || 0) * 0.0042) - (this.susp || 0)) * Math.min(1, dt * 7);
    this.spin += vF / (this.R * this.SC) * dt;
    this.spinR = (this.spinR || 0) + (this.burnout || this._spinOut > 0 ? Math.max(this.rearSpin || 0, vF * 1.8) : vF) / (this.R * this.SC) * dt;
    // burnout smoke + rubber: the tyre heats with slip; smoke from ~1 s (surface past ~160 C), thickening
    this.tyreHeat = this.burnout || this._spinOut > 0 ? (this.tyreHeat || 0) + dt * Math.min(1, Math.abs(this.rearSpin || 20) / 20) : Math.max(0, (this.tyreHeat || 0) - dt * 0.5);
    if (!hand) this._rbSide = 0;
    if ((this.burnout || this._spinOut > 0 || (hand && av > 6 && !this.air && !crashed)) && this.game.skids) {
      const fw = this.fwd(), rx = np.x - fw.x * L * 0.5, rz = np.z - fw.y * L * 0.5;
      this.game.skids.burn(this, rx, (this.visY ?? np.y) + 0.02, rz, Math.max(0, this.tyreHeat * 2.5 - 0.05), dt, { x: -fw.x, y: -fw.y });   // smoke within ~0.2 s (GTA: at once)
    } else this.game.skids?.burnEnd?.(this);
    this.suspension(dt, np, f);    this.nextPos = np;
    this.sync();
    return vF;
  }
  // ---- two-wheel suspension: each wheel finds its own ground, the chassis rides on springs ----
  // Curb: front tyre climbs it -> fork compresses -> chassis pitches up and bounces -> rear follows.
  // Brakes dive the fork, throttle squats the shock; landings compress and rebound.
  suspension(dt, np, f) {
    const L = this.WB * this.SC, half = L / 2;
    const S = (this.S ||= { yF: np.y, yR: np.y, hF: np.y, hR: np.y, vF: 0, vR: 0 });
    // A tyre is a circle, not a point: probe the ground under its whole front-to-back footprint and lift the
    // wheel until no probe is inside the tyre. That's what makes it ride up a kerb the moment its edge
    // touches, instead of sinking into the kerb face while the axle is still over the road.
    const RW = this.R * this.SC;
    const wheel = (sx) => {
      let best = -Infinity;
      for (const d of [-0.85, -0.55, -0.25, 0, 0.25, 0.55, 0.85]) {
        const dz = d * RW;
        let gy = this.groundAt(np.x + f.x * (sx + dz), np.y, np.z + f.y * (sx + dz));
        if (gy === null || gy > np.y + 0.3) continue;                       // wall / unclimbable: ignore
        best = Math.max(best, gy - (RW - Math.sqrt(RW * RW - dz * dz)));   // contact height the circle needs
      }
      return best === -Infinity ? np.y : best;
    };
    const gF = wheel(half), gR = wheel(-half);
    if (this.wheelBodies) {
      // follow the tyres (contact height + radius) so bodies get pushed by the wheels themselves
      this.wheelBodies[0].setNextKinematicTranslation({ x: np.x + f.x * half, y: (this.S ? this.S.yF : np.y) + RW, z: np.z + f.y * half });
      this.wheelBodies[1].setNextKinematicTranslation({ x: np.x - f.x * half, y: (this.S ? this.S.yR : np.y) + RW, z: np.z - f.y * half });
    }
    const k = this.P.susK, c = this.P.susC;                                  // spring rate / damping (sport slightly bouncy, dirt soft)
    // braking: the fork dives (deep on the long-travel dirt bike), accelerating: the rear squats
    const load = THREE.MathUtils.clamp((this.accel || 0) * 0.007, -this.P.dive, 0.03);   // + squat rear, - dive front (0.0055 -> 0.007: a dive you can see, QA)
    for (const [w, gy] of [['F', gF], ['R', gR]]) {
      // tyre: snaps up onto a step quickly (rolls over the edge), drops with gravity when the ground falls away
      const y = 'y' + w, h = 'h' + w, v = 'v' + w;
      // in the air the drawn chassis IS the flying bike and the wheels hang at full droop (the tyre state used to be
      // capped at last step's chassis height and the chassis clamped to it: the drawn bike could rise only ~6 m/s,
      // a straight line up then a sudden stop: Diogo's 'it jumps up and down in the air')
      if (this.air) { S[h] = np.y; S[v] = this.vy; S[y] = np.y - this.P.droop; continue; }
      // touchdown: the chassis starts down at <= 3.2 m/s, so the landing shows as a squat over ~0.1 s and a bob back
      // up (the full fall speed bottomed the 14 cm travel in one frame: no visible landing at all, QA 4 Dec / GTA V)
      // deeper the harder it lands: a kerb hop ~5 cm, a medium jump ~11, a big drop to the stop (every landing
      // bottomed out, the dirt bike even on kerbs, QA round 7)
      if (S.wasAir) { const li = Math.abs(this._landV || 0); S[h] = Math.max(S[h], S[y]); S[v] = Math.max(S[v], -Math.min(6, li * (this.kind === 'dirt' ? 0.18 : 0.26))); S.landT = 0.35; S.landSoft = THREE.MathUtils.lerp(0.75, 0.35, THREE.MathUtils.smoothstep(li, 3, 8)); }   // from the tyre's height (the last air step left it up to 15 cm above): ~2/3 of the travel at 6 m/s, the stop from ~10 (QA round 8)
      if (gy > S[y]) S[y] = gy;   // a tyre can't sink into rising ground: it rides up onto it at once (the old 2.6 m/s
                                        // follow sank the front tyre into a ramp's deck at speed; the spring takes the jolt)
      else S[y] = Math.max(gy, S[y] - dt * 3.5);
      // chassis corner on its spring
      // rider sag: a long-travel dirt bike settles ~8 cm under a seated rider (real MX race sag ~100 mm)
      const rest = S[y] + (w === 'F' ? load : -load) * (w === 'F' ? 1 : 0.7) - (this.ridden ? (this.P.sag || 0) : 0);
      // just after a touchdown the springs act softer (35 %) for ~0.35 s: the squat takes ~0.15 s and shows, instead of
      // a 3 Hz flick over in 0.13 s (QA: no visible landing at all)
      const soft = (S.landT || 0) > 0 ? 1 : 0, sk = S.landSoft ?? 0.35, kk = k * (soft ? sk : 1), cc = c * (soft ? Math.sqrt(sk) : 1);
      S[v] += (kk * (rest - S[h]) - cc * S[v]) * dt; S[h] += S[v] * dt;
      // travel limits: bottom out (wheel can only push up 0.11) / top out (droops 0.06)
      const bump = this.P.bump, droop = this.P.droop;
      if (S[h] < S[y] - bump) { S[h] = S[y] - bump; if (S[v] < 0) S[v] *= -0.2; }
      if (S[h] > S[y] + droop) { S[h] = S[y] + droop; if (S[v] > 0) S[v] = 0; }
    }
    S.wasAir = !!this.air; if (S.landT) S.landT = Math.max(0, S.landT - dt);
    this.compF = THREE.MathUtils.clamp(S.yF - S.hF, -this.P.droop, this.P.bump);
    this.compR = THREE.MathUtils.clamp(S.yR - S.hR, -this.P.droop, this.P.bump);
    this.terrainPitch = this.air ? (this.airAtt || 0) : Math.atan2(S.hF - S.hR, L);   // in the air: the bike's own attitude
    this.visY = this.pitch < 0 ? S.hF : S.hR;
    this.groundOff = this.pitch < 0 ? S.yF - S.hF : S.yR - S.hR;   // road height minus the drawn root (rider sag, bumps): rider.js feet use it
    if (Math.abs(this.visY - np.y) > 1.2) { Object.assign(S, { yF: np.y, yR: np.y, hF: np.y, hR: np.y, vF: 0, vR: 0 }); this.visY = np.y; }
  }
  // Each gear is defined by its speed at the limiter; drive force scales with the gear (constant power feel).
  /** Gravity for jumps / flight (m/s^2) and landing tolerance (rad off the ground): the test ground's panel tunes
   *  them live (test.html); the game uses these defaults. */
  static G = 9.81 * 1.65;
  static landTol = 0.75;   // ~43 deg off the ground still rides away at speed (GTA-forgiving; 34 crashed a late-released flip)
  static launch = 1;
  static airTurn = 1;
  static GEARV = [40.3, 48.6, 56.9, 65.3, 73.6, 83.0];      // m/s at the limiter: real Panigale V4 S gearing, 145 / 175 / 205 / 235 / 265 / 299 km/h
  drivetrain(dt, vF, thr, brk, hand, frontLean, back = 0) {
    const GV = this.P.gearV, NG = GV.length;
    const IDLE = this.P.idle, RED = this.P.red;
    if (!this.gear) { this.gear = 1; this.rpm = IDLE; this.shiftT = 0; }
    const av = Math.abs(vF);
    const locked = av / GV[this.gear - 1] * RED;            // engine rpm with the clutch fully home
    // ENGINE rpm is its own state now (docs/MOTORCYCLE_RESEARCH.md §1.5): the automatic clutch ties it to the rear
    // wheel when rolling, slips it at pull-away, and frees it at a standstill. W + S stopped = front brake on, clutch
    // in, rev it in place (the burnout's first half).
    // BURNOUT (docs/MOTORCYCLE_RESEARCH.md §2; GTA VI: brake + gas): W + S held at a standstill revs it; after
    // ~0.8 s above 60 % of red the clutch drops: the rear wheel spins (~100 km/h of tyre surface at 75 % of red in
    // 1st) while the front brake holds the bike; A/D swing the tail round the front wheel; let go of S = launch.
    const holding = brk && thr && (av < 3 || this.burnout);
    // let go of S out of a burnout on the throttle: the rear keeps spinning and smoking for ~0.45 s as it hooks up,
    // the revs held high (it bogged from 14,000 to 6,700 the instant S came up: a flat launch, QA)
    if (!holding) { if (this.burnout && thr) { this._spinOut = 0.45; this._spinOut0 = 0.45; } this.burnout = false; this._revT = 0; }
    else { this._revT = (this._revT || 0) + dt; if (!this.burnout && av < 0.6 && this._revT > 0.15 && this.rpm > RED * 0.35) { this.burnout = true; this.burnT = 0; } }
    // Space (rear brake) + W: clutch in, rev it to the limiter (the rear brake still on); let go of Space on the gas =
    // dump the clutch at the limiter: the rear spins faster than the road and smokes for ~1 s while it pulls away,
    // rolling or from a stop (Diogo 5 Dec)
    const revHold = hand && thr && !this.air && !holding;
    if (this._revHeld && !revHold && thr && !this.air && Math.abs(vF) < 4) { this._spinOut = 0.55; this._spinOut0 = 0.55; this.tyreHeat = Math.max(this.tyreHeat || 0, 0.35); }
    this._revHeld = revHold;
    const standRev = (holding && (this.burnout || av < 0.6)) || revHold || (this.air && !this.burnout);   // in the air the rear wheel spins free: revs like the clutch were in
    const UP = this.P.revUp ?? 15000, DN = this.P.revDn ?? 8000, LAUNCH = this.P.launch ?? RED * 0.45;
    this.limCut = false;
    if (standRev) {
      // free revving: climbs at ~15k rpm/s (a superbike with no load), falls at ~8k; at the limiter the ignition
      // cuts, rpm falls ~300 and it fires again (hard-cut bounce, ~15-20 times a second)
      if (this._freeCut) { this.rpm -= DN * 1.3 * dt; if (this.rpm <= RED - 300) this._freeCut = false; }
      // (in a burnout the engine drags the spinning rear tyre: it climbs ~3x slower and the dump drops it ~15 %)
      else { this.rpm += UP * (this.burnout ? 0.3 : 0.6 + 0.4 * Math.min(1, this.rpm / RED)) * dt; if (this.rpm >= RED) { this.rpm = RED; this._freeCut = true; } }
      if (this.burnout && this.burnT === 0) this.rpm *= 0.85;
      this.limCut = this._freeCut;
      this._limT = 0;
    } else {
      // rolling: the clutch slips below the speed the engine idles at in 1st (~13 km/h), held near a launch rpm on
      // the throttle, idle off it; above that it is home and rpm = wheel speed x the gear
      const slip = thr ? LAUNCH + (RED * 0.5 - LAUNCH) * Math.min(1, av / 8) : IDLE;
      const target = this.gear === 1 && locked < slip ? Math.max(locked, slip * (1 - Math.min(1, locked / slip)) + locked) : Math.max(IDLE, locked);
      // a free-revving engine falls back at its own rate (clutch in at a stop after a rev); else it follows quickly
      // (a shift drops it by the ratio step within ~25 ms)
      if (this.rpm > target && av < 0.6) this.rpm = Math.max(target, this.rpm - DN * dt);
      else this.rpm += (target - this.rpm) * Math.min(1, dt * (this.shiftT > 0 ? 40 : 16));
      this._freeCut = false;
      if (this._spinOut > 0) { this._spinOut -= dt; this.rpm = Math.max(this.rpm, RED * (0.62 + 0.3 * Math.max(0, this._spinOut) / (this._spinOut0 || 0.45))); }
      // hard-cut limiter in gear: rpm can't climb past RED; the ignition cuts ~35 ms, fires ~30 ms (~15 Hz bounce,
      // the 'banging off the limiter' stutter), the drive dropping out with each cut
      if (thr && this.rpm >= RED - 40) {
        this._limT = (this._limT || 0) + dt;
        const ph = this._limT % 0.065;
        this.limCut = ph < 0.035;
        this.rpm = this.limCut ? RED - 120 - 120 * (ph / 0.035) : RED;
      } else this._limT = 0;
    }
    if (this.shiftT <= 0) {
      // holding a wheelie (dirt): no auto-upshift until the limiter itself (the shift's torque cut drops the front)
      const holdGear = this.P.pop && this.pitch > 0.08 && locked < RED * 1.0;
      if (!standRev && thr && locked > RED * 0.955 && this.gear < NG && !holdGear) this.shift(+1);
      else if (this.gear > 1 && av / GV[this.gear - 2] * RED < RED * (thr ? 0.8 : 0.62)) this.shift(-1);
    }
    if (this.shiftT > 0) this.shiftT -= dt;
    // torque shape: strong mid-range, tapering at the limiter (a 1000cc four)
    const r = Math.min(1.02, this.rpm / RED);
    const shape = 0.74 + 0.26 * Math.sin(Math.min(1, r * 1.15) * Math.PI * 0.85) - (this.rpm > RED ? 0.5 : 0);
    // quickshifter: full ignition cut for the 50 ms of an upshift (a downshift blips instead); the limiter's cuts
    const cut = (this.shiftT > 0 && this.shiftDir > 0) || this.limCut ? 0 : 1;
    // Panigale V4 S: 215 hp, 198 kg + rider ~283 kg -> ~480 W/kg at the wheel. Grip/wheelie-limited to ~0.98 g off the line,
    // power-limited above ~50 m/s; drag balances power at 299 km/h. 0-100 ~2.8 s, 0-200 ~6.5 s.
    const PM = this.P.pm, AG = this.P.ag * Math.min(1, this.gripMul);   // traction limit scales with grip
    let a = 0;
    // twist grip: W opens the throttle over ~0.2 s (a real grip roll-on), snapping shut takes ~0.06 s
    this.thrS = (this.thrS || 0) + ((thr ? 1 : 0) - (this.thrS || 0)) * Math.min(1, dt / (thr ? 0.2 : 0.06));
    let aDrv = 0;
    if (this.thrS > 0.01 && vF >= -0.5 && !standRev) aDrv = Math.min(AG, PM / Math.max(4, av)) * Math.min(1, shape / 0.92) * cut * (frontLean ? 1.03 : 1) * this.thrS * (this._spinOut > 0 && this._spinOut0 > 0.5 ? 0.8 : 1);   // (dumped: the spinning tyre gives a little less)
    // WHEELIE CONTROL (W without Shift, front up): the bike's electronics (Ducati DWC / the MX rider's own clutch
    // and throttle) trim torque to just over what holds the front where it is: a = g cot(th + phi) + 0.45. The
    // front still CLIMBS (slowly, ~2-3 s from a pop to the balance point) and goes over if you stay on it: it slows
    // the divergence, it never holds an angle. Shift (lean back + clutch) bypasses it: that's how you loop it fast.
    if (thr && !back && this.pitch > 0.02) aDrv = Math.min(aDrv, Math.max(0.45, 9.81 / Math.tan(this.wAng(this.pitch)) + 0.45 - 3 * Math.max(0, this.pv)));   // trims harder while the front is rising fast: the climb settles to a ~8 deg/s creep that still goes over
    a += aDrv;
    // brakes: full bite at once and all the way down to a stop (sport ~1.5 g, dirt ~1.4 g on knobblies)
    // S brakes to a STOP and stays stopped; paddling backwards only after S is released and pressed again at a
    // standstill, or held ~0.6 s at a standstill (it used to roll straight into reverse ~0.25 s after stopping)
    const still = Math.abs(vF) < 0.3;
    if (vF > 1) { this._relStill = false; this._brkStillT = 0; }
    if (!brk && still) this._relStill = true;
    this._brkStillT = brk && still ? (this._brkStillT || 0) + dt : 0;
    const revOK = brk && !thr && vF <= 0.3 && (this._relStill || this._brkStillT > 0.6 || vF < -0.05);   // once rolling back, keep going while S is held
    if (brk) { const bm = this.gripMul; if (this.pitch > 0.03 && vF > 0.5) a -= 5.4 * bm;   // front in the air: rear brake only, ~0.55 g (rear tyre carries all the load, the caliper is the limit)
      else if (vF > 0.5) a -= (frontLean ? this.P.brake + 1.5 : this.P.brake) * bm; else if (vF > 0.05) a -= this.P.brake * 0.6 * bm; }
    // Space = rear brake. Front in the air: the rear tyre carries everything, a hard rear stop ~0.7 g (Cossalter
    // ch. 4: rear-only braking 0.5-0.8 g on a dry road). It pitches the nose down about the rear contact.
    // Space = the rear brake: a locked rear slides at ~0.55 g (it was 1.6-1.8 g, stronger than both brakes, QA round 3)
    if (hand) a -= this.pitch > 0.03 && vF > 0.5 ? 4.3 * this.gripMul : Math.sign(vF) * (4.3 + 1.5 * Math.abs(this.beta || 0));   // ~0.45 g
    if (!thr && vF > 1) a -= 0.5 + 2.6 * (GV[0] / GV[this.gear - 1]) * r;     // engine braking: ~0.2-0.35 g in 1st/2nd at mid-high revs (big four / 450 single on a shut throttle), ~0.1-0.2 g in top
    a -= Math.sign(vF) * (this.P.drag * vF * vF + 0.15) * (frontLean ? 0.92 : 1);  // aero (tuck helps a bit) + rolling
    if (vF < 0) { if (thr || !brk) a = 0, vF = Math.min(0, vF + (thr ? 6 : 2.5) * dt); }
    if (revOK) vF = Math.max(-1.6, vF - 2.7 * dt);                             // paddling back: ~5.7 km/h (Diogo 5 Dec: 50% faster, twice)
    vF += a * dt;
    if (!thr && !brk && Math.abs(vF) < 0.35) vF = 0;
    if (brk && vF > 0 && vF < 0.4 && !thr) vF = 0;
    if (brk && !revOK && !thr && vF < 0 && vF > -0.3 && !this._relStill) vF = 0;   // braked to a stop: stays stopped
    this.accel = a; this.thr = thr ? 1 : 0;
    // rear tyre surface speed: in a burnout the engine's speed through 1st, else the road speed
    this.rearSpin = this.burnout ? this.rpm / RED * GV[0] : vF;
    if (this.burnout) { this.burnT += dt; vF *= Math.exp(-6 * dt); }   // the front brake holds it (a slight creep dies)
    this.audio?.update(this.rpm, thr ? 1 : 0, this.gear, this.shiftT > 0 || this.limCut);
    return vF;
  }  shift(d) {
    // upshift: quickshifter cut ~50 ms (BMW / Triumph factory units, 1-2 combustion cycles); downshift: auto-blip ~80 ms
    this.gear += d; this.shiftT = d > 0 ? 0.05 : 0.08; this.shiftDir = d;
    this.shiftKick = d > 0 ? 1 : -0.6;                    // jolt the chassis / camera
    if (d < 0) this.rpm = Math.min(this.P.red - 100, this.rpm * this.P.gearV[this.gear] / this.P.gearV[this.gear - 1]);                          // auto-blip on downshift
    this.audio?.shift(d);
  }
  /** The bike's body capsule and tyre spheres collide (on), or nothing touches them (off: while it lies on its
   *  side the upright capsule would be an invisible post at 0.8-1.4 m that the thrown rider lands and stands on). */
  ragdollContact(on) {
    this.col.setCollisionGroups(on ? (0x0004 << 16) | 0xfffd : 0);
    for (const c of this.wheelCols) c.setCollisionGroups((0x0004 << 16) | (on ? 0x0008 : 0));
  }
  /** Crash triggers beyond walls / loops / bad landings (called every grounded, upright step).
   *  Real data the numbers come from:
   *  - HIGHSIDE: the rear tyre slides (here: rear brake held hard while leaned), then the rider lets the brake go;
   *    longitudinal force at the rear drops, lateral grip returns all at once, the bike snaps upright and flicks the
   *    rider over the high side (J.S. Held, "Video Analysis of Motorcycle and Rider Dynamics During High Side
   *    Falls", https://jsheld.com/uploads/Video-Analysis-of-Motorcycle-and-Rider-Dynamics-During-High-Side-Falls.pdf;
   *    https://en.wikipedia.org/wiki/Highsider: rear brake lock-and-release and a slide that suddenly regrips are
   *    the classic causes). Gate: lean > 25 deg, > 40 km/h, S held >= 0.3 s (long enough for the rear to lock).
   *  - LOWSIDE: the front tyre is asked for more than its friction circle (Kamm circle; sport tyres peak around
   *    mu 1.2-1.3, Cossalter, Motorcycle Dynamics 2006): braking ~1.5 g on top of the cornering load of a deep lean
   *    (tan 32 deg = 0.62 g) is far past it, the front tucks and the bike slides out to the inside. Gate: S held
   *    0.25 s at > 30 km/h with lean > 32 deg x surface grip (wet / sand lowers it: gripAt in sim/surface.ts). */
  crashChecks(dt, vF, brk) {
    if (this.kind === 'dirt') return;
    const lean = Math.abs(this.roll || 0), kmh = vF * 3.6;
    if (brk && !this._brkT) { this._lean0 = lean; this._kmh0 = kmh; }   // the lean + speed when the brake went on
    this._brkT = brk ? (this._brkT || 0) + dt : 0;
    // GTA-forgiving on dry tarmac (Diogo tuned the bikes to be fun and easy): there the limit sits past the bike's own
    // lean cap, so braking in a turn never tucks the front; on wet / sand / dirt it's real (32 deg x grip, 0.4 s)
    const dry = this.gripMul >= 0.9;
    const tuckLean = (32 / 57.3) * this.gripMul;
    if (!dry && brk && kmh > 30 && lean > tuckLean) {
      this._tuckT = (this._tuckT || 0) + dt;
      if (this._tuckT > 0.35) { this._tuckT = 0; return this.fall('low'); }
    } else this._tuckT = 0;
    // rear brake let go after a locked, leaned slide (braked from > 40 km/h leaned > 25 deg; the bike sheds speed and
    // lean fast at ~1.5 g, so the gate is on the state when the brake went on; still > 25 km/h when it's let go)
    if (brk) { this._lockT = !dry && this._kmh0 > 60 && this._lean0 > 32 / 57.3 ? (this._lockT || 0) + dt : 0; }
    else if ((this._lockT || 0) >= 0.5) { this._lockT = 0; if (kmh > 30) return this.fall('high'); }
    else this._lockT = 0;
    // a big rear slide (Space) that regrips abruptly: slip angle above ~13 deg collapsing by > 0.18 rad within 0.15 s
    const b = Math.abs(this.beta || 0);
    this._bHist = (this._bHist || []); this._bHist.push(b); if (this._bHist.length > 9) this._bHist.shift();   // ~0.15 s at 60 Hz
    const bMax = Math.max(...this._bHist);
    if (kmh > 45 && bMax > 0.22 && bMax - b > 0.18) { this._bHist.length = 0; return this.fall('high'); }
  }
  /** Cartwheel / roll after a fast crash: the bike spins about its long axis at roughly the rate it would roll
   *  along the road on its ~0.35 m half-width (omega ~ v / 2.5 m, capped 8 rad/s: tumbling bikes bounce and skid, they don't roll freely), pitches end over end slower, hops on each
   *  ground strike, and the spin dies as friction bleeds the speed; below ~29 km/h it settles onto its side. */
  tumbleStep(dt, sp) {
    if (!this.tumbling) { this.tumbleR = 0; this.tumbleP = 0; this.hop = 0; return; }
    const live = sp > 8;
    if (live) {
      const w = Math.min(8, sp / 2.5) * this.tumbleDir;
      this.tumbleRV += (w - this.tumbleRV) * Math.min(1, dt * 2);
      this.tumbleR += this.tumbleRV * dt;
      this.tumbleP += this.tumblePV * dt; this.tumblePV *= Math.exp(-0.8 * dt);
    } else {
      // settle each spin onto the nearest whole turn (the bike ends on its side like a low-side)
      const near = (a) => Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
      this.tumbleR += (near(this.tumbleR) - this.tumbleR) * Math.min(1, dt * 5);
      this.tumbleP += (near(this.tumbleP) - this.tumbleP) * Math.min(1, dt * 5);
    }
    // hop: ballistic, bounces with restitution ~0.35 while the bike still has speed
    this.hopV -= 9.81 * dt; this.hop += this.hopV * dt;
    if (this.hop < 0) { this.hop = 0; this.hopV = live ? Math.min(3, Math.abs(this.hopV) * 0.35 + sp * 0.04) : 0; }
    if (!live && this.hop === 0 && Math.abs(this.tumbleR - Math.round(this.tumbleR / 6.2832) * 6.2832) < 0.01) { this.tumbling = false; this.tumbleR = 0; this.tumbleP = 0; }
  }
  /** Touchdown after a jump: nose / tail more than ~34 deg off the ground it lands on, or a hard drop (> ~16 m/s
   *  down, ~13 m), throws you off; otherwise the suspension takes it (its springs start at the impact speed). */
  land(vImp, np, f) {
    const air = this.airT || 0; this.airT = 0;
    if (air < 0.3 || this.crash > 0 || this.downed) return;
    const L = this.WB * this.SC, gF = this.groundAt(np.x + f.x * L / 2, np.y, np.z + f.y * L / 2), gR = this.groundAt(np.x - f.x * L / 2, np.y, np.z - f.y * L / 2);
    const slope = gF !== null && gR !== null ? Math.atan2(gF - gR, L) : 0;
    // wrapped: a full backflip lands at ~360 deg, upright (QA 4 Dec: landed flips at 367 deg counted as crashes)
    const att0 = (this.airAtt || 0) + (this.airPitch || 0) + (this.pitch || 0), att = Math.atan2(Math.sin(att0), Math.cos(att0));
    if (att !== att0) this.airPitch = att - (this.airAtt || 0) - (this.pitch || 0);
    this.landDbg = { att: +(att * 57.3).toFixed(1), slope: +(slope * 57.3).toFixed(1), vImp: +vImp.toFixed(1), air: +air.toFixed(2) };
    this._landV = vImp;
    // landing a little crossed up (A / D in the air yaw the bike, not its flight): it goes on where it points, with
    // its speed (the sideways part was scrubbed: -13 % on a 20 deg yaw, QA round 8)
    { const sp = Math.hypot(this.vel.x, this.vel.y), fh = this.fwd(); const c = (this.vel.x * fh.x + this.vel.y * fh.y) / (sp || 1);
      if (sp > 1 && c > 0.5) { this.vel.set(fh.x * sp * 0.97, fh.y * sp * 0.97); } }
    // a hard landing costs some speed (GTA: 5-10 %; from ~6.5 m/s down, up to 12 %) and the suspension takes more (below)
    if (vImp < -7) { this.vel.multiplyScalar(1 - Math.min(0.06, (-vImp - 7) * 0.015)); this._landCut = 0.12; }   // and a moment without drive (GTA keeps most speed on a clean landing: <= 6 %)
    if (Math.abs(att - slope) > (Bike.landTol ?? 0.6) || vImp < -16 * Math.sqrt(Bike.G / 9.81)) {
      this.vy = Math.max(vImp, -2);   // the ground took the fall: the crash body doesn't start driving into it (a 10 m bounce, QA)
      this.fall(Math.abs(att - slope) > 0.6 ? 'tumble' : 'low');   // GTA-forgiving: drops up to ~13 m are ridden out
    }
  }
  /** CRASH AS A RIGID BODY (Diogo 4 Dec: the canned tumble spun on and rolled the bike about a line on the road, so
   *  half of it went under the road). A dynamic Rapier body with the bike-shaped hitbox (engine, tank, seat, nose,
   *  bars, pegs, both wheels) and the bike's real mass and inertia, started from its speed and lean: it tips, slides
   *  on its side (box friction 0.5 ~ the 0.45 sliding drag accident reconstruction measures), cartwheels if thrown
   *  hard, hits walls and stops by itself. When it has settled the arcade bike takes over again, lying where and
   *  how it ended up. Ragdolls pass through it (they used to be batted around). */
  startCrashBody(kind, kmh) {
    const W = this.game.phys, dirt = this.kind === 'dirt', L = this.WB * this.SC, RW = this.R * this.SC, ys = dirt ? 1.12 : 1;
    const t = this.nextPos || this.body.translation(), y = this.visY ?? t.y;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.h)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.leanA || 0))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -((this._crashPitch ?? this.pitch ?? 0) + (this.airPitch || 0) + (this.terrainPitch || 0))));
    const m = dirt ? 111 : 198, k = 1 / 12;
    const B = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(t.x, y + 0.02, t.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(1.2)
      .setAdditionalMassProperties(m, { x: 0, y: dirt ? 0.55 : 0.5, z: -L / 2 + (dirt ? 0.66 : 0.72) },
        { x: m * k * (1.0 + L * L), y: m * k * (0.5 + L * L), z: m * k * (0.5 + 1.0) }, { x: 0, y: 0, z: 0, w: 1 }));
    const G = (0x0004 << 16) | (0xfffd & ~0x0008);   // hits the world, not ragdolls / the player
    const box = (hx, hy, hz, x, yy, z, fr = 0.5) => W.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, yy, z).setFriction(fr).setRestitution(0.05).setDensity(0).setCollisionGroups(G), B);
    box(0.11, 0.14 * ys, 0.3, 0, 0.32 * ys, 0.02); box(0.17, 0.12 * ys, 0.3, 0, 0.74 * ys, 0.12); box(0.12, 0.09 * ys, 0.36, 0, 0.84 * ys, -0.42);
    box(0.17, 0.2 * ys, 0.12, 0, 0.86 * ys, 0.55); box(0.36, 0.035, 0.05, 0, 0.98 * ys, 0.42, 0.4); box(0.22, 0.03, 0.05, 0, 0.345 * ys, -0.18, 0.4);
    const zq = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    for (const z of [L / 2, -L / 2]) W.createCollider(RAPIER.ColliderDesc.cylinder(0.055, RW * 0.95).setTranslation(0, RW, z).setRotation(zq).setFriction(0.8).setRestitution(0.08).setDensity(0).setCollisionGroups(G), B);
    // the motion it goes down with
    const f3 = new THREE.Vector3(Math.sin(this.h), 0, Math.cos(this.h)), sp = kmh / 3.6, sd = this.downSide || 1, rnd = () => Math.random() * 2 - 1;
    B.setLinvel({ x: this.vel.x, y: (this.vy || 0) + (kind === 'high' ? 2.2 : kind === 'tumble' && kmh > 50 ? 1.4 : 0.2), z: this.vel.y }, true);
    const rollW = kind === 'high' ? 5.5 : kind === 'low' ? 2.6 : 3.2;   // rad/s about the bike's length, toward the side it goes down on
    const pitchW = kind === 'tumble' && kmh > 50 ? rnd() * Math.min(5, sp / 6) : rnd() * 0.6;
    const right3 = new THREE.Vector3(Math.cos(this.h), 0, -Math.sin(this.h));
    const aw = f3.clone().multiplyScalar(rollW * sd).addScaledVector(right3, pitchW - (this._crashPV || 0)).add(new THREE.Vector3(0, rnd() * 1.2, 0));
    this._crashBig = kmh > 80;
    B.setAngvel({ x: aw.x, y: aw.y, z: aw.z }, true);
    // never start inside the ground (landing on its back / tail it began half under the road: it stopped dead, or
    // fell through it, QA round 3): lift it by how far its lowest part is below the ground there
    {
      const gyc = this.groundAt(t.x, y + 2, t.z) ?? y, m4 = new THREE.Matrix4().compose(new THREE.Vector3(t.x, y + 0.02, t.z), q, new THREE.Vector3(1, 1, 1));
      let low = Infinity; const pts = [[0, 0, L / 2], [0, 0, -L / 2], [0, 2 * RW, L / 2], [0, 2 * RW, -L / 2], [0, 1.0 * ys, 0.4], [0, 1.0 * ys, -0.4], [0.36, 0.98 * ys, 0.42], [-0.36, 0.98 * ys, 0.42]];
      for (const [x, yy, z] of pts) low = Math.min(low, new THREE.Vector3(x, yy, z).applyMatrix4(m4).y);
      if (low < gyc + 0.03) { const tr = B.translation(); B.setTranslation({ x: tr.x, y: tr.y + gyc + 0.03 - low, z: tr.z }, true); }
    }
    // a wall crash: the crash body (bigger than the riding capsule) starts clear of the wall, or the push out of it
    // climbed the riderless bike up the wall face (QA rounds 5-6)
    // (the hitbox reaches ~1 m ahead of the bike's centre, the riding capsule much less: 0.5 m left its nose in the
    // wall and the push out of it popped the bike 1.6 m up the face in one frame, QA round 8)
    if (this.wallHit) {
      const W2 = this.wallHit, tr = B.translation(), clr = (dirt ? 1.1 : 0.8) + W2.v / 120;   // the hitbox's nose clear of the face (the tall dirt bike reaches further)
      B.setTranslation({ x: tr.x + W2.nx * clr, y: tr.y, z: tr.z + W2.nz * clr }, true);
      this._cbVisOff = new THREE.Vector3(-W2.nx * clr, 0, -W2.nz * clr);   // drawn from where it was, easing over ~0.1 s (it snapped back 1.3 m in a frame)
      // it has hit the wall: none of its speed goes on into it (a little bounce off), or it rams it again next step
      // and the contact flings it up the face (dirt @130, QA round 9)
      const lv0 = B.linvel(), into = -(lv0.x * W2.nx + lv0.z * W2.nz);
      if (into > 0) B.setLinvel({ x: lv0.x + W2.nx * into * 1.1, y: lv0.y, z: lv0.z + W2.nz * into * 1.1 }, true);
      // and no tumble toward the wall: a nose rotating into the face got pushed out upward (popped 1.8 m at 40 km/h)
      const aw0 = B.angvel(); B.setAngvel({ x: aw0.x * 0.3, y: aw0.y * 0.3, z: aw0.z * 0.3 }, true);
      this._cbWall = true;
    } else this._cbWall = false;
    this.crashBody = B; this.cbT = 0; this.cbCalm = 0;
    this._cbCur = { p: new THREE.Vector3(t.x, y + 0.02, t.z), q: q.clone() }; this._cbPrev = null;
  }
  crashStep(dt) {
    const B = this.crashBody, t = B.translation(), r = B.rotation(), av = B.angvel();
    if (this._cbVisOff) { this._cbVisOff.multiplyScalar(Math.exp(-dt / 0.035)); if (this._cbVisOff.lengthSq() < 1e-4) this._cbVisOff = null; }
    let lv = B.linvel();
    // no fling: in its first 1.5 s a contact pushing out of the ground can't send it up faster than a hop
    // and no pop up in its first 0.3 s (a start overlapping something is pushed out sideways or settles, not launched)
    if ((this.cbT || 0) < (this._cbWall ? 1.5 : 0.3) && lv.y > (this._cbWall ? 1.5 : 3)) { B.setLinvel({ x: lv.x, y: this._cbWall ? 1.5 : 3, z: lv.z }, true); lv = B.linvel(); }   // (a velocity cap: clamping the position made it hover; at a wall longer and lower)
    // fell through the ground anyway: back on top of it
    { const gyr = this.groundAt(t.x, t.y + 3, t.z); if (gyr !== null && t.y < gyr - 1.2) { B.setTranslation({ x: t.x, y: gyr + 0.5, z: t.z }, true); B.setLinvel({ x: lv.x * 0.5, y: 0, z: lv.z * 0.5 }, true); } }
    const capY = this._crashBig ? 4 : 2.5;   // a big crash may cartwheel a little (0.5-1.5 m), not 4-11 m (QA)
    if ((this.cbT || 0) < 1.5 && lv.y > capY) { B.setLinvel({ x: lv.x, y: capY, z: lv.z }, true); lv = B.linvel(); }
    this._cbPrev = this._cbCur; this._cbCur = { p: new THREE.Vector3(t.x, t.y, t.z), q: new THREE.Quaternion(r.x, r.y, r.z, r.w) };
    this.vel.set(lv.x, lv.z); this.vy = lv.y;
    this.nextPos = { x: t.x, y: t.y, z: t.z }; this.visY = t.y;
    this.body.setNextKinematicTranslation(this.nextPos);
    this.crash = Math.max(0, this.crash - dt); this.cbT += dt;
    this.cbCalm = Math.hypot(lv.x, lv.y, lv.z) < 0.3 && Math.hypot(av.x, av.y, av.z) < 0.6 ? this.cbCalm + dt : 0;
    // settled upside down (on its seat / bars): roll it onto its side first, so the arcade bike taking over (always
    // lying on a side) doesn't snap it over in one frame (QA round 3)
    if (this.cbCalm > 0.8 && this.cbT < 8) {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w));
      if (up.y < -0.3) { const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w)); B.applyTorqueImpulse({ x: fw.x * 60, y: fw.y * 60, z: fw.z * 60 }, true); B.applyImpulse({ x: 0, y: 120, z: 0 }, true); this.cbCalm = 0; }
      // or left standing on its wheels (against a wall): tip it over onto a side (GTA: a riderless bike falls, QA round 5)
      else if (up.y > 0.8) { const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w)); const sd = this.downSide || 1; B.applyTorqueImpulse({ x: fw.x * 25 * sd, y: fw.y * 25 * sd, z: fw.z * 25 * sd }, true); this.cbCalm = 0; }
    }
    if (this.cbCalm > 0.8 || this.cbT > 12 || t.y < -20) this.endCrashBody();
  }
  /** Back to the arcade bike, lying as the rigid body came to rest (yaw from its length, lean from its up). */
  endCrashBody() {
    const B = this.crashBody; if (!B) return;
    const t = B.translation(), r = B.rotation(), q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (Math.hypot(fw.x, fw.z) > 0.2) this.h = Math.atan2(fw.x, fw.z);
    const X = new THREE.Vector3(Math.cos(this.h), 0, -Math.sin(this.h));
    const lean = Math.atan2(-up.dot(X), up.y);
    this.downSide = Math.sign(lean) || 1; this.leanA = THREE.MathUtils.clamp(lean, -1.45, 1.45);
    this.game.phys.removeRigidBody(B); this.crashBody = null; this._cbCur = this._cbPrev = null;
    const gy = this.groundAt(t.x, t.y + 0.5, t.z) ?? t.y;
    this.vel.set(0, 0); this.vy = 0; this.pitch = 0; this.pv = 0; this.tumbling = false; this.tumbleR = 0; this.tumbleP = 0; this.hop = 0;
    this.crash = 0; this.S = null; this.visY = gy; this.prevVis = null;
    this.nextPos = { x: t.x, y: gy, z: t.z }; this.body.setTranslation(this.nextPos, true); this.body.setNextKinematicTranslation(this.nextPos);
    this.root.quaternion.identity(); this.sync();
  }
  fall(kind = 'tumble') {
    if (this.crash > 0 || this.downed) { this.wallHit = null; return; }
    const kmh = Math.abs(this.speed()) * 3.6;
    // which way it goes down: low-side = to the inside of the lean; high-side = flicked over the outside first;
    // otherwise to the side it already leans (left when upright, as before)
    const ls = Math.sign(this.leanA) || 1;
    this.crashKind = kind; this.downSide = kind === 'high' ? -ls : ls;
    this.tumbling = kind === 'high' || (kind === 'tumble' && kmh > 50);   // a low-side slides, it doesn't cartwheel
    this.tumbleDir = kind === 'high' ? -ls : ls; this.tumbleR = 0; this.tumbleRV = (kind === 'high' ? 9 : 4) * this.tumbleDir;
    this.tumbleP = 0; this.tumblePV = this.tumbling ? (kind === 'high' ? 3 : 1.5) * (Math.random() < 0.5 ? -1 : 1) * Math.min(1, kmh / 80) : 0;
    this.hop = 0; this.hopV = this.tumbling ? (kind === 'high' ? 3.0 : 1.8) : 0;
    this._crashPitch = this.pitch || 0; this._crashPV = this.pv || 0;   // the crash body starts as the bike was drawn (a looped wheelie snapped flat, QA)
    this.crash = 2.0; this.pitch = 0; this.pv = 0;
    this.downed = true; this.ragdollContact(false);
    if (this.kcc) { this.tumbling = false; this.startCrashBody(kind, kmh); }   // the arcade bike: physical crash (BikeSim has its own)
    this.game.onBikeCrash?.(this);
    this.wallHit = null;   // (read by onBikeCrash: a wall hit throws the rider up and over, not through it)
    this.game.toast?.(kind === 'high' ? 'Highside!' : kind === 'low' ? 'Fugiu a frente!' : 'Caíste!');
  }
  /** Blend the drawn pose between the last two physics steps (alpha 0..1). */
  interp(alpha) {
    if (this.crashBody) {
      const A = this._cbPrev || this._cbCur, Bp = this._cbCur; if (!Bp) return;
      this.root.position.lerpVectors(A.p, Bp.p, alpha); this.root.quaternion.slerpQuaternions(A.q, Bp.q, alpha);
      if (this._cbVisOff) this.root.position.add(this._cbVisOff);
      this.lean.rotation.z = 0; this.pivot.rotation.x = 0; this.pivot.position.set(0, this.R * this.SC, -this.WB * this.SC / 2); this.model.position.set(0, -this.R * this.SC, this.WB * this.SC / 2);
      return;
    }
    const p = this.prevVis; if (!p) return;
    const t = this.nextPos || this.body.translation(), y = this.visY ?? t.y;
    this.root.position.set(p.x + (t.x - p.x) * alpha, p.y + (y - p.y) * alpha + (this.hop || 0), p.z + (t.z - p.z) * alpha);
    let d = this.h - p.h; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.root.rotation.set(0, p.h + d * alpha, 0);
    if (p.pitch !== undefined && this._curPitch !== undefined) this.pivot.rotation.x = p.pitch + (this._curPitch - p.pitch) * alpha;
    if (p.lean !== undefined && this._curLean !== undefined) this.lean.rotation.z = p.lean + (this._curLean - p.lean) * alpha;
  }
  /** Put the bike somewhere (stopped, upright). */
  place(pos, heading) {
    this.body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true); this.body.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    this.h = heading; this.vel.set(0, 0); this.vy = 0; this.crash = 0; this.pitch = 0; this.pv = 0; this.roll = 0; this.rollV = 0; this.leanA = 0; this.beta = 0; this.w = 0; this.wA = 0; this.tumbling = false; this.tumbleR = 0; this.tumbleP = 0; this.hop = 0; this.downSide = 1;
    this.nextPos = { x: pos.x, y: pos.y, z: pos.z }; this.S = null; this.visY = pos.y; this.prevVis = null; this.sync();
  }
  sync() {
    const t = this.nextPos || this.body.translation();
    this.root.position.set(t.x, (this.visY ?? t.y) + (this.hop || 0), t.z);
    this.root.rotation.set(0, this.h, 0);
    this.lean.rotation.z = this.leanA + (this.standLean || 0) + (this.tumbleR || 0);
    // wheelie pivots on the rear axle, stoppie on the front axle
    // pitch about the AXLE (wheel centre), not the contact patch: rotating about the patch sank the wheel
    // into the road by R(1 - cos pitch) during wheelies and stoppies
    const AY = this.R * this.SC;
    const HL = this.WB * this.SC / 2;
    if (this.pitch >= 0) { this.pivot.position.set(0, AY, -HL); this.model.position.set(0, -AY, HL); }
    else { this.pivot.position.set(0, AY, HL); this.model.position.set(0, -AY, -HL); }
    this.pivot.rotation.x = -(this.pitch + (this.airPitch || 0) + (this.terrainPitch || 0) + (this.pitch === 0 ? (this.shiftKick || 0) * 0.012 : 0) + (this.tumbleP || 0));
    this._curPitch = this.pivot.rotation.x; this._curLean = this.lean.rotation.z;
    // wheels move in their travel (fork / shock compression)
    this.front.position.y = this.front.userData.y0 + (this.compF || 0) / this.SC;
    this.rear.position.y = this.rear.userData.y0 + (this.compR || 0) / this.SC;
    this.front.userData.spin.rotation.x = this.spin; this.rear.userData.spin.rotation.x = this.spinR ?? this.spin;
    // visible steering: big at walking pace, almost none at speed (bikes counter-steer by leaning)
    if (!this.model.userData.real) this.front.rotation.y = this.barAngle || 0;
    if (this.bars) this.bars.rotation.y = this.barAngle || 0;
    if (this.model.userData.dash) {
      const kmh = Math.abs(this.speed()) * 3.6;
      const gLbl = this.speed() < -0.3 ? 'R' : kmh < 1 && !this.thr ? 'N' : (this.gear || 1);
      this.model.userData.dash(kmh, this.rpm || 0, this.P?.red || 14200, gLbl);
    }
  }
}

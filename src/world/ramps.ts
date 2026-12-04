// Jump ramps on Praia de Santo António (Diogo 4 Dec: "add some ramps on the beach for fun"). Timber kickers on a
// steel frame, the kind put up for a beach stunt show, placed ON the beach berm (the low sand ridge ~65 m in from
// the water, found at runtime by probing the ground for its crest) and facing along the beach so the berm is the
// run-up. Sizes in real metres; each is a static Rapier trimesh (deck, sides, back) so the bike drives up the deck
// and flies off the lip (bike.js: takeoff = speed x sin(slope)). One pair is a gap jump: kicker + landing ramp.
import * as THREE from 'three';
import type { Physics } from '../sim/physics';

type Kind = 'small' | 'medium' | 'big';
const SIZE: Record<Kind, { h: number; len: number; w: number }> = {
  small: { h: 1.0, len: 3.8, w: 2.6 },     // ~15 deg
  medium: { h: 1.8, len: 6.0, w: 3.0 },    // ~17 deg
  big: { h: 3.0, len: 8.8, w: 3.8 },       // ~19 deg
};
// along the beach (x), which way it faces (+1 east-ish, -1 west-ish), and the gap jump's landing ramp
const PLAN: { x: number; kind: Kind; dir: 1 | -1; gap?: number }[] = [
  { x: -560, kind: 'small', dir: 1 }, { x: -470, kind: 'medium', dir: -1 }, { x: -380, kind: 'big', dir: 1 },
  { x: -290, kind: 'small', dir: -1 }, { x: -200, kind: 'medium', dir: 1 }, { x: -120, kind: 'big', dir: 1, gap: 26 },
  { x: 10, kind: 'medium', dir: -1 }, { x: 80, kind: 'big', dir: -1 },
];

function plankTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d')!;
  // weathered pine boards across the deck, gaps between them, a few darker tyre-rubbed streaks
  for (let i = 0; i < 16; i++) {
    const y = i * 32, tone = 118 + Math.round(Math.random() * 30);
    g.fillStyle = `rgb(${tone + 22},${tone + 6},${tone - 22})`; g.fillRect(0, y, 256, 30);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(70,50,30,${0.05 + Math.random() * 0.08})`; g.fillRect(Math.random() * 256, y + Math.random() * 30, 20 + Math.random() * 90, 1); }
    g.fillStyle = 'rgba(30,22,14,0.85)'; g.fillRect(0, y + 30, 256, 2);
    g.fillStyle = 'rgba(60,60,60,0.9)'; for (const sx of [14, 128, 242]) g.fillRect(sx, y + 13, 3, 3);   // screws
  }
  g.fillStyle = 'rgba(20,20,20,0.18)'; g.fillRect(88, 0, 34, 512); g.fillRect(134, 0, 34, 512);   // rubber where the tyres go
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** One wedge in its own frame: ramp starts at z = 0 on the ground, rises to h at z = len; x across. */
function wedge(h: number, len: number, w: number, skirt: number) {
  const x = w / 2, b = -skirt;
  // deck (UVs: boards repeat every ~2 m of length)
  const deck = new THREE.BufferGeometry();
  // wound so the deck faces UP (the first version faced down and was culled from above: an invisible deck)
  deck.setAttribute('position', new THREE.Float32BufferAttribute([-x, 0, 0, x, h, len, x, 0, 0, -x, 0, 0, -x, h, len, x, h, len], 3));
  const vr = Math.hypot(h, len) / 2;
  deck.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, vr, 1, 0, 0, 0, 0, vr, 1, vr], 2));
  deck.computeVertexNormals();
  // frame: both sides (triangles down to the skirt) and the back
  const fr = new THREE.BufferGeometry();
  fr.setAttribute('position', new THREE.Float32BufferAttribute([
    -x, b, 0, -x, h, len, -x, 0, 0, -x, b, 0, -x, b, len, -x, h, len,       // left side (+ skirt)
    x, b, 0, x, 0, 0, x, h, len, x, b, 0, x, h, len, x, b, len,             // right side
    -x, b, len, x, b, len, x, h, len, -x, b, len, x, h, len, -x, h, len,    // back
  ], 3));
  fr.computeVertexNormals();
  return { deck, fr };
}

/** Built in two halves: the materials (with one hidden sample, so the boot warm-up compiles their shaders) now, and
 *  the ramps themselves by `place()` once the physics world has stepped: their spots come from rays onto the beach's
 *  collider, and a Rapier ray only sees colliders after the first step (the raw ground data sits ~0.5-1 m under
 *  the shaped beach, so ramps placed from it were buried). */
/** Ramp materials: plank deck, plywood sides (shared by the beach and the test ground). */
export function rampMaterials() {
  return {
    deck: new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.92, metalness: 0 }),
    // sides and back: plywood sheeting over the frame, darker and weathered (the dark steel read as a black wedge)
    frame: new THREE.MeshStandardMaterial({ color: 0x7a5d3e, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
  };
}
export type RampKind = Kind;
export const RAMP_SIZE = SIZE;
/** One ramp: starts at (x0, z0) on the ground (heights gy0 there, gy1 at its far end), rising along `heading`; a
 *  `flip` ramp is a landing ramp (high end toward the start). Mesh into `group`, static trimesh collider. Custom
 *  sizes via `size`. */
export function addRamp(phys: Physics, group: THREE.Object3D, mats: { deck: THREE.Material; frame: THREE.Material }, x0: number, z0: number, gy0: number, gy1: number, heading: number, size: { h: number; len: number; w: number }, flip = false) {
  const { R, world } = phys;
  const { h, len, w } = size;
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const skirt = 0.6 + Math.abs(gy0 - gy1);
  const { deck, fr } = wedge(h, len, w, skirt);
  const o = new THREE.Group();
  const a = new THREE.Mesh(deck, mats.deck), c = new THREE.Mesh(fr, mats.frame);
  for (const m of [a, c]) { m.castShadow = true; m.receiveShadow = true; o.add(m); }
  // a landing ramp is the same wedge turned round: high end toward the kicker
  const yaw = flip ? heading + Math.PI : heading;
  o.position.set(flip ? x0 + fx * len : x0, (flip ? gy1 : gy0) - 0.02, flip ? z0 + fz * len : z0);
  o.rotation.y = yaw;
  group.add(o); o.updateMatrixWorld(true);
  const verts: number[] = [], idx: number[] = [];
  for (const geo of [deck, fr]) {
    const p = geo.getAttribute('position'), base = verts.length / 3, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); verts.push(v.x, v.y, v.z); idx.push(base + i); }
  }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(idx)).setFriction(0.9));
  return o;
}

export function buildBeachRamps(phys: Physics): { group: THREE.Group; place: () => void } {
  const group = new THREE.Group(); group.name = 'beach-ramps';
  const { R, world } = phys;
  const ground = (x: number, z: number): number | null => {
    const hit = world.castRay(new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }), 200, true);
    return hit ? 60 - hit.timeOfImpact : null;
  };
  // the berm crest at a given x: the highest ground between the back beach and the water
  const crest = (x: number): { z: number; y: number } | null => {
    let best: { z: number; y: number } | null = null;
    for (let z = 2330; z <= 2600; z += 2) { const y = ground(x, z); if (y !== null && (!best || y > best.y)) best = { z, y }; }
    return best;
  };
  const mats = rampMaterials();
  { const smp = wedge(1, 4, 2, 0.5); for (const [g, m] of [[smp.deck, mats.deck], [smp.fr, mats.frame]] as const) { const o = new THREE.Mesh(g, m); o.visible = false; o.castShadow = o.receiveShadow = true; group.add(o); } }
  const put = (x0: number, z0: number, heading: number, kind: Kind, flip = false) => {
    const { len } = SIZE[kind], fx = Math.sin(heading), fz = Math.cos(heading);
    const gy0 = ground(x0, z0), gy1 = ground(x0 + fx * len, z0 + fz * len);
    if (gy0 === null || gy1 === null) return;
    addRamp(phys, group, mats, x0, z0, gy0, gy1, heading, SIZE[kind], flip);
  };
  let done = false, tries = 0;
  const place = () => {
    if (done || tries++ > 120) return;
    if (ground(PLAN[0].x, 2450) === null) return;   // the beach collider isn't in the ray queries yet: try next frame
    done = true;
    for (const r of PLAN) {
      const c = crest(r.x), c2 = crest(r.x + 6);
      if (!c || !c2) continue;
      // heading along the berm (its direction from two crest samples), pointing the way the ramp faces
      const dx = 6 * r.dir, dz = (c2.z - c.z) * r.dir, heading = Math.atan2(dx, dz);
      // start the ramp so its LIP sits on the crest: the run-up is the berm behind it
      const { len } = SIZE[r.kind], L = Math.hypot(dx, dz);
      put(r.x - (dx / L) * len, c.z - (dz / L) * len, heading, r.kind);
      if (r.gap) put(r.x + (dx / L) * r.gap, c.z + (dz / L) * r.gap, heading, r.kind, true);
    }
  };
  return { group, place };
}

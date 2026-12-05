// The hatchback's windscreen wipers, and the windscreen they sweep (shared with the rain on the glass,
// core/windscreen.ts).
//  - The glass: the body's windscreen (car/shape.ts: TOP minus the crown, z from -0.16 to 0.66) fitted as
//    y = A + B z + C z^2 + D x^2 in the body-shell frame (metres, ground y = 0, +z forward, +x the car's left); within
//    ~5 mm of the SDF body over the glass. Glass coordinates: u = x, v = metres up the glass from its bottom edge.
//  - Two wipers in tandem, left-hand drive (as sold in Portugal): the driver's pivots near the middle of the cowl, the
//    passenger's by the right pillar; both park along the bottom edge pointing to the driver's side and sweep up
//    together off one motor (a crank and linkage: near-sinusoidal, slowest at the ends of the stroke).
//  - Photo-real-ish build: stamped-steel arms in satin black (a rounded channel that is wide over the spring at the
//    pivot and narrows to a thin rod), a domed pivot nut cover, the J-hook adapter, and a flat beam blade with an
//    asymmetric spoiler over a thin rubber lip and tapered end caps. The blade bends to the glass's curvature as it
//    sweeps (vertex shader: the glass's height under it, from a quadratic fitted each frame).
//  - Speed by the rain: off when dry (they finish the stroke and park), intermittent in a drizzle, normal in rain,
//    fast in heavy rain and the storm. Strokes are reported for the cabin sound (audio/cabin.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** The windscreen surface y = A + B z + C z^2 + D x^2 (shell frame), its extent, and v's scale (glass metres per z). */
export const GLASS = { A: 1.345, B: -0.47, C: -0.08, D: -0.065, zBot: 0.66, zTop: -0.16, vk: 1.11 };
export const glassY = (x: number, z: number) => GLASS.A + GLASS.B * z + GLASS.C * z * z + GLASS.D * x * x;
/** Glass (u, v) to the shell frame. */
export function glassToShell(u: number, v: number, out: THREE.Vector3) {
  const z = GLASS.zBot - v / GLASS.vk;
  return out.set(u, glassY(u, z), z);
}
/** Outward normal of the glass at (u, v), shell frame. */
export function glassNormal(u: number, v: number, out: THREE.Vector3) {
  const z = GLASS.zBot - v / GLASS.vk;
  return out.set(-2 * GLASS.D * u, 1, -(GLASS.B + 2 * GLASS.C * z)).normalize();
}
/** Height of the glass's top edge (v) and its half width at a height v (the pillars lean in: car/shape.ts zonesAt). */
export const GLASS_VTOP = (GLASS.zBot - GLASS.zTop) * GLASS.vk;
export function glassHalfWidth(v: number) {
  const z = GLASS.zBot - v / GLASS.vk, y = glassY(0.5, z);
  return 0.7 - 0.22 * Math.max(0, y - 1.0);
}
/** Signed distance (m) to the glass's edge in glass coordinates: < 0 on the glass. */
export function glassEdge(u: number, v: number) {
  return Math.max(Math.abs(u) - glassHalfWidth(v), -v, v - GLASS_VTOP);
}

export interface WiperSpec {
  /** Pivot (glass u, v: just under the glass's bottom edge, on the cowl). */
  pu: number; pv: number;
  /** Pivot to the blade's centre (m), blade length (m), sweep (rad), the blade's offset up the glass from the arm's line. */
  arm: number; blade: number; sweep: number; off: number;
}
/** Driver's (left, +u) and passenger's. Both park pointing to +u and sweep anticlockwise in (u, v). */
export const WIPERS: WiperSpec[] = [
  { pu: -0.03, pv: -0.025, arm: 0.4, blade: 0.58, sweep: 1.78, off: 0.04 },
  { pu: -0.5, pv: -0.025, arm: 0.33, blade: 0.46, sweep: 1.55, off: 0.04 },
];

/** Where along the blade's line (distance from the pivot) its wiping edge starts and ends. */
export const bladeSpan = (w: WiperSpec) => [w.arm - w.blade / 2, w.arm + w.blade / 2] as const;

/**
 * Is glass point (u, v) under wiper `w`'s blade at some arm angle between a0 and a1 (rad)? The blade lies along
 * the arm's direction, offset `off` up the glass (its perpendicular), from arm - blade/2 to arm + blade/2.
 */
export function wipedBetween(w: WiperSpec, u: number, v: number, a0: number, a1: number, pad = 0.006) {
  const px = u - w.pu, py = v - w.pv, rho2 = px * px + py * py;
  const x = Math.sqrt(Math.max(rho2 - w.off * w.off, 1e-8));
  const x0 = w.arm - w.blade / 2, x1 = w.arm + w.blade / 2;   // (bladeSpan, without the array: run per drop)
  if (x < x0 - pad || x > x1 + pad) return false;
  const phi = Math.atan2(py, px) - Math.atan2(w.off, x);
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1), pa = pad / Math.max(x, 0.05);
  return phi >= lo - pa && phi <= hi + pa;
}

export type WiperMode = 'off' | 'int' | 'normal' | 'fast';
/** Seconds per full cycle (up and back) and the pause between intermittent wipes. */
const PERIOD: Record<Exclude<WiperMode, 'off'>, number> = { int: 1.35, normal: 1.3, fast: 0.84 };
const INT_PAUSE = 4.2;

// ---- geometry -----------------------------------------------------------------------------------------
/** A closed cross-section (y up, z across) swept along x, with per-ring scale; capped at both ends. */
function sweepX(xs: number[], ring: (i: number) => [number, number][], yAt: (x: number) => number, zAt: (x: number) => number, mat: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], m: number[] = [];
  const rings = xs.map((x, i) => ring(i).map(([z, y]) => [x, y + yAt(x), z + zAt(x)]));
  const n = rings[0].length;
  for (const r of rings) for (const p of r) { pos.push(p[0], p[1], p[2]); m.push(mat); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  // end caps (a fan round each end ring's centre)
  for (const [ri, flip] of [[0, true], [rings.length - 1, false]] as const) {
    const r = rings[ri], cx = r.reduce((s, p) => s + p[0], 0) / n, cy = r.reduce((s, p) => s + p[1], 0) / n, cz = r.reduce((s, p) => s + p[2], 0) / n;
    const c = pos.length / 3; pos.push(cx, cy, cz); m.push(mat);
    for (let j = 0; j < n; j++) { const a = ri * n + j, b = ri * n + ((j + 1) % n); if (flip) idx.push(c, a, b); else idx.push(c, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(m, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rounded rectangle (w across, h tall, bottom at y = 0), anticlockwise seen from +x. */
function roundRect(w: number, h: number, r: number, seg = 3): [number, number][] {
  const out: [number, number][] = [];
  r = Math.min(r, w / 2, h / 2);
  const corners: [number, number, number][] = [[w / 2 - r, r, -Math.PI / 2], [w / 2 - r, h - r, 0], [-w / 2 + r, h - r, Math.PI / 2], [-w / 2 + r, r, Math.PI]];
  for (const [cz, cy, a0] of corners) for (let s = 0; s <= seg; s++) { const a = a0 + (s / seg) * (Math.PI / 2); out.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

/** The flat beam blade's section (z across, y up; the rubber lip's edge at y = 0), anticlockwise seen from +x. */
const BLADE_SECTION: [number, number][] = [
  [0.0007, 0.0], [0.0011, 0.0028], [0.0042, 0.0038], [0.0086, 0.0046], [0.0092, 0.0058], [0.0066, 0.0082],
  [0.0022, 0.0106], [-0.0016, 0.0108], [-0.0062, 0.0086], [-0.0088, 0.0062], [-0.0086, 0.0048], [-0.0042, 0.0038],
  [-0.0011, 0.0028], [-0.0007, 0.0],
];

function buildWiper(w: WiperSpec): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const [b0, b1] = bladeSpan(w);
  // Blade: 48 rings, the section shrinking over the last 2.5 cm into the end caps.
  {
    const N = 48, xs = Array.from({ length: N + 1 }, (_, i) => b0 + (b1 - b0) * (i / N));
    const ring = (i: number) => {
      const x = xs[i], e = Math.min(x - b0, b1 - x), k = 0.45 + 0.55 * THREE.MathUtils.smoothstep(e, 0.0, 0.025);
      return BLADE_SECTION.map(([z, y]) => [z * (0.7 + 0.3 * k), y * k] as [number, number]);
    };
    parts.push(sweepX(xs, ring, () => 0.0, () => -w.off, 1));
  }
  // Arm: from the pivot head over the spring (wide, tall) to a thin rod that drops toward the glass and steps over
  // to the blade's line at its J-hook.
  {
    const L = w.arm, N = 36, xs = Array.from({ length: N + 1 }, (_, i) => 0.012 + (L - 0.012) * (i / N));
    const head = (x: number) => 1 - THREE.MathUtils.smoothstep(x, 0.05, 0.16);
    const yAt = (x: number) => THREE.MathUtils.lerp(0.03, 0.017, THREE.MathUtils.smoothstep(x, 0.06, L)) + 0.008 * head(x);
    const zAt = (x: number) => -w.off * THREE.MathUtils.smoothstep(x, L - 0.09, L - 0.01);
    const ring = (i: number) => {
      const x = xs[i], hk = head(x);
      return roundRect(0.0105 + 0.017 * hk, 0.0065 + 0.011 * hk, 0.0028 + 0.002 * hk, 2);
    };
    parts.push(sweepX(xs, ring, yAt, zAt, 0));
  }
  // Pivot nut cover: a domed cap on the cowl.
  {
    const prof = [[0.0, 0.006], [0.021, 0.006], [0.0205, 0.034], [0.019, 0.042], [0.015, 0.047], [0.009, 0.0495], [0.0, 0.05]].map(([r, y]) => new THREE.Vector2(r, y));
    const cap = new THREE.LatheGeometry(prof, 20);
    cap.deleteAttribute('uv');
    cap.setAttribute('aMat', new THREE.Float32BufferAttribute(new Array(cap.attributes.position.count).fill(0), 1));
    parts.push(cap);
  }
  // J-hook adapter: a short rounded block clamping the blade's centre.
  {
    const ad = new THREE.CapsuleGeometry(0.0062, 0.026, 3, 10);
    ad.rotateZ(Math.PI / 2);
    ad.scale(1, 1.15, 1.25);
    ad.translate(w.arm, 0.0125, -w.off);
    ad.deleteAttribute('uv');
    ad.setAttribute('aMat', new THREE.Float32BufferAttribute(new Array(ad.attributes.position.count).fill(0), 1));
    parts.push(ad);
  }
  const g = mergeGeometries(parts, false)!;
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 0.05;
  return g;
}

/** Satin-black steel (aMat 0) and rubber / plastic (aMat 1); bends onto the glass by the per-wiper quadratic uBend. */
function wiperMaterial(bend: THREE.Vector4) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.45, metalness: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = { value: bend };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aMat; varying float vMat; uniform vec4 uBend;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMat = aMat;
        // onto the curved glass: the glass's height under this point above the pivot's tangent plane (uBend: quadratic
        // in x, fitted along the blade), full along the blade, easing in along the arm from the pivot
        float bw = smoothstep(0.06, uBend.w, transformed.x);
        transformed.y += (uBend.x + uBend.y * transformed.x + uBend.z * transformed.x * transformed.x) * bw;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMat;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.72, vMat);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.0, vMat);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018), vMat);`);
  };
  m.customProgramCacheKey = () => 'vila-wiper-1';
  return m;
}

const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4();

export interface Stroke { up: boolean; seconds: number }

export class Wipers {
  readonly group = new THREE.Group();
  /** Arm angle of each wiper now and last frame (rad, 0 = parked). */
  readonly angle = [0, 0];
  readonly prevAngle = [0, 0];
  mode: WiperMode = 'off';
  /** Strokes started this frame (cabin sound). */
  readonly strokes: Stroke[] = [];
  /** Tests: hold the mode (null = by the rain). */
  force: WiperMode | null = null;
  private phase = 0;
  private running = false;
  private pause = 0;
  private period = 1.3;
  private rot: THREE.Group[] = [];
  private bends: THREE.Vector4[] = [];
  private frames: THREE.Matrix4[] = [];

  /** `shell`: the car's body-shell group (car/shape.ts frame). */
  constructor(shell: THREE.Object3D) {
    this.group.name = 'wipers';
    for (const w of WIPERS) {
      // pivot frame: x along +u, y the glass's normal, z down the glass (so +angle about y turns x up the glass)
      const pivot = new THREE.Group();
      glassToShell(w.pu, w.pv, _p);
      glassNormal(w.pu, 0, _n);
      const xa = _a.set(1, 2 * GLASS.D * w.pu, 0).normalize();
      xa.addScaledVector(_n, -xa.dot(_n)).normalize();
      const za = _b.crossVectors(xa, _n).normalize();
      pivot.quaternion.setFromRotationMatrix(_m.makeBasis(xa, _n, za));
      pivot.position.copy(_p).addScaledVector(_n, 0.004);
      const rot = new THREE.Group();
      const bend = new THREE.Vector4(0, 0, 0, Math.max(0.12, w.arm - w.blade / 2));
      const mesh = new THREE.Mesh(buildWiper(w), wiperMaterial(bend));
      mesh.castShadow = true; mesh.receiveShadow = true;
      rot.add(mesh); pivot.add(rot); this.group.add(pivot);
      this.rot.push(rot); this.bends.push(bend);
      pivot.updateMatrix();
      this.frames.push(pivot.matrix.clone());
    }
    shell.add(this.group);
    this.pose();
  }

  /** Every frame: `rain` 0..1 (the rain's eased intensity), `on` whether anyone is driving the car. */
  update(dt: number, rain: number, on: boolean) {
    this.strokes.length = 0;
    const want: WiperMode = this.force ?? (!on || rain < 0.04 ? 'off' : rain < 0.3 ? 'int' : rain < 0.6 ? 'normal' : 'fast');
    this.mode = want;
    this.prevAngle[0] = this.angle[0]; this.prevAngle[1] = this.angle[1];
    if (!this.running) {
      if (want !== 'off' && (this.pause -= dt) <= 0) { this.running = true; this.phase = 0; this.period = PERIOD[want]; this.strokes.push({ up: true, seconds: this.period / 2 }); }
    }
    if (this.running) {
      const was = this.phase;
      this.phase += dt / this.period;
      if (was < 0.5 && this.phase >= 0.5) this.strokes.push({ up: false, seconds: this.period / 2 });
      if (this.phase >= 1) {
        // a cycle done: park (off, or the intermittent pause), or straight into the next
        if (want === 'off' || want === 'int') { this.running = false; this.phase = 0; this.pause = want === 'int' ? INT_PAUSE : 0; }
        else { this.phase -= 1; this.period = PERIOD[want]; this.strokes.push({ up: true, seconds: this.period / 2 }); }
      }
    }
    const s = this.running ? 0.5 - 0.5 * Math.cos(this.phase * Math.PI * 2) : 0;
    WIPERS.forEach((w, i) => { this.angle[i] = w.sweep * s; });
    this.pose();
  }

  /** The arms to their angles, and each blade bent onto the glass under it. */
  private pose() {
    WIPERS.forEach((w, i) => {
      const a = this.angle[i];
      this.rot[i].rotation.y = a;
      // sample the glass under the blade's line at three points: its height above the pivot's tangent plane
      const F = this.frames[i], [x0, x1] = bladeSpan(w), xm = (x0 + x1) / 2, c = Math.cos(a), s = Math.sin(a);
      const h = [x0, xm, x1].map((x) => {
        // pivot-local point on the plane (rotated by a about y), then to the shell frame
        _p.set(x * c - w.off * s, 0, -x * s - w.off * c).applyMatrix4(F);
        _n.set(0, 1, 0).transformDirection(F);
        return (glassY(_p.x, _p.z) - _p.y) / Math.max(0.3, _n.y);
      });
      // quadratic through (x0, h0), (xm, h1), (x1, h2)
      const d = (x1 - x0) / 2, c2 = (h[0] - 2 * h[1] + h[2]) / (2 * d * d), c1m = (h[2] - h[0]) / (2 * d);
      const b = this.bends[i];
      b.z = c2; b.y = c1m - 2 * c2 * xm; b.x = h[1] - c1m * xm + c2 * xm * xm;
    });
  }
}

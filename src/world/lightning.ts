// A lightning bolt: a jagged channel from the cloud base to the ground with a few forks, grown by midpoint
// displacement for each strike, drawn on the sky behind the town (at the far plane, so every roof and tree stands
// in front of it) as a ribbon a few pixels wide: a white-hot core and a violet glow that the bloom spreads. It
// flickers with the strike's return strokes (weather.ts).
import * as THREE from 'three';

const R = 90;   // drawn at this radius around the eye, pushed to the far plane

const vertexShader = /* glsl */`
attribute vec3 aB; attribute vec2 aT; attribute float aI;
uniform vec2 uView; uniform float uW;
varying float vX; varying float vI;
void main() {
  vec4 a = projectionMatrix * viewMatrix * vec4(cameraPosition + position * ${R.toFixed(1)}, 1.0);
  vec4 b = projectionMatrix * viewMatrix * vec4(cameraPosition + aB * ${R.toFixed(1)}, 1.0);
  vI = aI; vX = aT.x;
  if (a.w <= 0.0 || b.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 h = uView * 0.5;
  vec2 sa = a.xy / a.w * h, sb = b.xy / b.w * h;
  vec2 d = sb - sa; float l = length(d);
  d = l > 1e-4 ? d / l : vec2(0.0, 1.0);
  vec2 n = vec2(-d.y, d.x);
  float w = uW * (0.35 + 0.65 * aI);
  vec4 p = aT.y < 0.5 ? a : b;
  vec2 s = (aT.y < 0.5 ? sa - d * w * 0.5 : sb + d * w * 0.5) + n * aT.x * w;
  gl_Position = vec4(s / h * p.w, p.w, p.w);
}`;

const fragmentShader = /* glsl */`
uniform float uK; uniform vec3 uCol;
varying float vX; varying float vI;
void main() {
  float x2 = vX * vX;
  float core = exp(-x2 * 14.0), glow = exp(-x2 * 2.2);
  vec3 c = uCol * (core * (0.4 + 0.6 * vI) * 1.6 + glow * 0.22 * vec3(0.85, 0.8, 1.0)) * vI * uK;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type P2 = [number, number];

/** Midpoint displacement between a and b, `levels` deep: a jagged path (x across, y up, metres). */
function jag(a: P2, b: P2, levels: number, rough: number, rnd: () => number): P2[] {
  let pts: P2[] = [a, b];
  for (let l = 0; l < levels; l++) {
    const next: P2[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
      const o = (rnd() - 0.5) * len * rough;
      // offset perpendicular to the segment, a little along it too (kinks)
      next.push([(p[0] + q[0]) / 2 - (dy / len) * o + dx * (rnd() - 0.5) * 0.1, (p[1] + q[1]) / 2 + (dx / len) * o + dy * (rnd() - 0.5) * 0.1], q);
    }
    pts = next;
  }
  return pts;
}

export class Bolt {
  readonly mesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private size = new THREE.Vector2();

  constructor(scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uView: { value: new THREE.Vector2(1920, 1080) }, uW: { value: 5 }, uK: { value: 0 }, uCol: { value: new THREE.Color(0.88, 0.9, 1.0) } },
      vertexShader, fragmentShader,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -998;   // after the sky dome and the stars
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /**
   * Grow a new bolt: striking the ground `dist` metres away toward azimuth `az` (radians, world x east / z
   * south: direction (cos az, 0, sin az)), from a cloud base `base` metres up.
   */
  grow(dist: number, az: number, base = 1500, rnd: () => number = Math.random) {
    const f = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), l = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
    const lines: { pts: P2[]; i0: number; i1: number }[] = [];
    const top: P2 = [(rnd() - 0.5) * 300, base], foot: P2 = [(rnd() - 0.5) * 300, 0];
    const main = jag(top, foot, 7, 0.55, rnd);
    lines.push({ pts: main, i0: 1, i1: 1 });
    // forks: from the upper two thirds, down and out, dying away in the air
    const forks = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < forks; k++) {
      const j = Math.floor((0.05 + rnd() * 0.6) * (main.length - 1));
      const s = main[j], side = rnd() < 0.5 ? -1 : 1;
      const len = (0.12 + rnd() * 0.3) * base, ang = (0.35 + rnd() * 0.6) * side;
      const e: P2 = [s[0] + Math.sin(ang) * len, Math.max(s[1] - Math.cos(ang) * len, base * 0.05)];
      lines.push({ pts: jag(s, e, 5, 0.6, rnd), i0: 0.55 + rnd() * 0.25, i1: 0.05 });
    }
    const A: number[] = [], B: number[] = [], T: number[] = [], I: number[] = [], idx: number[] = [];
    const v = new THREE.Vector3();
    const dirOf = (p: P2) => v.copy(f).multiplyScalar(dist).addScaledVector(l, p[0]).setY(p[1]).normalize();
    for (const ln of lines) {
      const n = ln.pts.length;
      for (let i = 1; i < n; i++) {
        const a = dirOf(ln.pts[i - 1]).toArray(), b = dirOf(ln.pts[i]).toArray();
        const k = ln.i0 + (ln.i1 - ln.i0) * (i / (n - 1));
        const base0 = A.length / 3;
        for (const [side, end] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { A.push(...a); B.push(...b); T.push(side, end); I.push(k); }
        idx.push(base0, base0 + 1, base0 + 2, base0 + 2, base0 + 1, base0 + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
    g.setAttribute('aI', new THREE.Float32BufferAttribute(I, 1));
    g.setIndex(idx);
    this.mesh.geometry.dispose();
    this.mesh.geometry = g;
  }

  /** k: how bright it is now (0 hidden); width: core + glow width in pixels at 1080p. */
  update(k: number, width = 5) {
    this.mesh.visible = k > 0.002;
    if (!this.mesh.visible) return;
    this.renderer.getDrawingBufferSize(this.size);
    const u = this.mat.uniforms;
    u.uView.value.copy(this.size);
    u.uW.value = width * Math.max(0.75, this.size.y / 1080);
    u.uK.value = k;
  }
}

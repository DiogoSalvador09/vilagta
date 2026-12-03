// Headlight glow at night: a soft halo on each headlamp, drawn as camera-facing quads (one InstancedMesh for
// every lamp of a fleet, one draw call). It is strong when the car points at you and fades off-axis and behind,
// so an oncoming car reads by its lights the way it does at night, without the lit road ahead having to be bright
// enough to set off the bloom. Kept mostly under the night bloom threshold: a glow, never a white-out.
// Each instance matrix = the car's matrix x the lamp's offset; the lamp looks along the car's +z.
import * as THREE from 'three';
import { nightUniforms } from '../../world/lighting';

/** Headlamp centres on the hatchback body (metres, car space: x right, y up from the ground, z forward). */
export const HEADLAMPS: [number, number, number][] = [[0.53, 0.676, 1.98], [-0.53, 0.676, 1.98]];

let material: THREE.ShaderMaterial | null = null;
function glowMaterial() {
  return (material ??= new THREE.ShaderMaterial({
    uniforms: { uNight: nightUniforms.uNight, uSize: { value: 1.6 } },
    vertexShader: /* glsl */ `
      uniform float uNight; uniform float uSize;
      varying vec2 vUv; varying float vI;
      void main() {
        mat4 w = modelMatrix * instanceMatrix;
        vec3 c = (w * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec3 fwd = normalize(mat3(w) * vec3(0.0, 0.0, 1.0));
        vec3 toCam = cameraPosition - c; float d = max(length(toCam), 0.01); toCam /= d;
        float facing = dot(fwd, toCam);
        // on-axis: full; ~70 deg off: gone; and only at night (the lamps switch on at uNight 0.3)
        vI = smoothstep(0.3, 0.95, facing) * smoothstep(0.3, 0.6, uNight) * (1.0 - smoothstep(140.0, 260.0, d));
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xyz += normalize(-mv.xyz) * 0.3;                  // in front of the lens, not inside the bumper
        float s = uSize * (0.55 + 0.45 * facing) * (1.0 + clamp(d / 30.0, 0.0, 3.0));   // far lamps keep a readable halo
        mv.xy += position.xy * s;
        gl_Position = projectionMatrix * mv;
        vUv = position.xy * 2.0;                             // -1..1
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vI;
      void main() {
        float r = length(vUv);
        if (r > 1.0 || vI < 0.002) discard;
        float halo = pow(1.0 - r, 3.0);
        float core = exp(-r * r * 160.0);
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * (halo * 0.38 + core * 1.5) * vI, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true,
  }));
}

export class HeadGlow {
  readonly mesh: THREE.InstancedMesh;
  private off = HEADLAMPS.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(x, y, z));
  private m = new THREE.Matrix4();
  private n = 0;
  constructor(maxCars: number) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial(), maxCars * HEADLAMPS.length);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = 'head-glow';
    this.mesh.raycast = () => {};   // just light: bullets and picks go through
    this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  /** A car's lamps, from its matrix (relative to the mesh's parent; identity parent = world). */
  car(matrix: THREE.Matrix4) {
    for (const o of this.off) { if (this.n >= this.mesh.instanceMatrix.count) return; this.m.multiplyMatrices(matrix, o); this.mesh.setMatrixAt(this.n++, this.m); }
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    // nothing to draw by day
    this.mesh.visible = this.n > 0 && nightUniforms.uNight.value > 0.3;
  }
}

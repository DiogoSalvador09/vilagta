// Tyre spray on a wet street: the mist a tyre throws off the water film, hanging behind every car and bike for a
// second or so and drifting off with the wind; none below ~15 km/h, a plume on the open road. Lit like the rain
// (rain/shared.ts rainLight: the clouds, the nearest street lamps, the headlights) plus the sun when it's out
// (mist glows looking into the sun), and at night the rear wheels' mist glows red in the tail lights. One
// instanced draw of soft camera-facing puffs, each pulled toward the eye by its radius so the road doesn't cut a
// hard line through it; faded out where the camera sits inside it (the chase camera rides in the plume).
import * as THREE from 'three';
import { nightUniforms } from '../world/lighting';
import { rainUniforms, RAIN_GLSL } from '../world/rain/shared';
import type { Car } from './vehicle';

const MAX = 640;
/** Traffic sprays only this close to the eye. */
const NEAR = 80;
// fleet.ts wheel layout
const WX = 0.776, WZ = 1.3;

interface FleetCar { pos: THREE.Vector3; heading: number; speed: number; braking: boolean }
interface SprayBike { pos: THREE.Vector3; h: number; crash: number; speed(): number; air?: boolean; nextPos?: { y: number } }

function puffTexture(): THREE.Texture {
  // a soft, lumpy puff: overlapping blobs inside a round falloff
  const N = 128, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = 'lighter';
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 30; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 24, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, R = 12 + rnd() * 24;
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(255,255,255,${(0.08 + rnd() * 0.12).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'multiply';
  const m = g.createRadialGradient(64, 64, 8, 64, 64, 63);
  m.addColorStop(0, '#fff'); m.addColorStop(0.6, '#bbb'); m.addColorStop(1, '#000');
  g.fillStyle = m; g.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export class Spray {
  readonly mesh: THREE.Mesh;
  /** 0 dry .. 1 a soaked street with puddles (from the rain's wet film, puddles and the rain itself). */
  k = 0;
  private geo = new THREE.InstancedBufferGeometry();
  private aOff: THREE.InstancedBufferAttribute;
  private aFade: THREE.InstancedBufferAttribute;
  private P = new Float32Array(MAX * 3);
  private V = new Float32Array(MAX * 3);
  private age = new Float32Array(MAX);
  private life = new Float32Array(MAX);
  private s0 = new Float32Array(MAX);
  private grow = new Float32Array(MAX);
  private tint = new Float32Array(MAX);
  private seed = new Float32Array(MAX);
  private gy = new Float32Array(MAX);
  private n = 0;
  private uniforms = {
    tPuff: { value: puffTexture() },
    uOpacity: { value: 0.2 },
    uSun: { value: new THREE.Vector3() },
    uSunDir: nightUniforms.uSunDir,
    uRainAmb: rainUniforms.uRainAmb,
    uRainLampP: rainUniforms.uRainLampP, uRainLampC: rainUniforms.uRainLampC,
    uRainSpotP: rainUniforms.uRainSpotP, uRainSpotD: rainUniforms.uRainSpotD, uRainSpotC: rainUniforms.uRainSpotC,
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  };

  constructor() {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index;
    this.geo.setAttribute('position', q.getAttribute('position'));
    this.geo.setAttribute('uv', q.getAttribute('uv'));
    this.aOff = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aFade = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aOff', this.aOff);
    this.geo.setAttribute('aFade', this.aFade);
    this.geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */`
        ${RAIN_GLSL}
        uniform vec3 uSun; uniform vec3 uSunDir;
        attribute vec4 aOff;    // centre, size (m)
        attribute vec3 aFade;   // opacity, tail-light glow, spin
        varying vec2 vUv; varying float vA; varying vec3 vCol;
        #include <fog_pars_vertex>
        void main() {
          vec4 mvPosition = viewMatrix * vec4(aOff.xyz, 1.0);
          float d = -mvPosition.z;
          float pull = min(aOff.w * 0.5, max(d - 0.3, 0.0));
          float k = (d - pull) / max(d, 1e-3);
          mvPosition.xyz *= k;
          float a = aFade.z * 6.2832, ca = cos(a), sa = sin(a);
          mvPosition.xy += mat2(ca, sa, -sa, ca) * position.xy * aOff.w * k;
          gl_Position = projectionMatrix * mvPosition;
          vUv = uv;
          vA = aFade.x * smoothstep(1.0, 4.0, d);
          if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // invisible: don't fill the screen with it
          vec3 toEye = normalize(cameraPosition - aOff.xyz);
          float fw = max(dot(toEye, -uSunDir), 0.0);
          vCol = rainLight(aOff.xyz, toEye) * 0.5 + uSun * (0.16 + 0.6 * pow(fw, 5.0)) + vec3(1.0, 0.045, 0.02) * aFade.y;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tPuff; uniform float uOpacity;
        varying vec2 vUv; varying float vA; varying vec3 vCol;
        #include <fog_pars_fragment>
        void main() {
          float a = texture2D(tPuff, vUv).r * vA * uOpacity;
          if (a < 0.002) discard;
          gl_FragColor = vec4(vCol, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true,
    });
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  /** Every frame, after the rain and the sky are set: spray from the player's car, the traffic and the bikes. */
  update(dt: number, eye: THREE.Vector3, sun: THREE.DirectionalLight, car: Car | null, fleet: readonly FleetCar[], bikes: readonly SprayBike[]) {
    const ss = THREE.MathUtils.smoothstep;
    const r = rainUniforms;
    this.k = ss(nightUniforms.uWet.value, 0.35, 0.85) * (0.45 + 0.55 * Math.max(r.uPuddle.value, r.uRain.value));
    if (this.k < 0.01 && this.n === 0) { this.mesh.visible = false; return; }
    dt = Math.min(dt, 0.1);
    // tail lights: on at night, the brake lights brighter
    const tail = ss(nightUniforms.uNight.value, 0.25, 0.4);
    if (this.k >= 0.01) {
      if (car && car.ctrl) {
        const s = car.speed;
        if (Math.abs(s) > 4) {
          const v = car.body.linvel(), h = car.heading, fx = Math.sin(h), fz = Math.cos(h);
          const t = 0.06 * tail + car.brakeLights * (0.08 + 0.17 * tail);   // (the tail lights also light it: rain.ts tails)
          for (let i = 0; i < 4; i++) {
            if (!car.ctrl.wheelIsInContact(i)) continue;
            const p = car.ctrl.wheelContactPoint(i);
            if (p) this.wheel(p.x, p.y, p.z, v.x, v.z, fx, fz, s, i >= 2, i >= 2 ? t : 0, dt);
          }
        }
      }
      for (const c of fleet) {
        if (c.speed < 4) continue;
        const dx = c.pos.x - eye.x, dz = c.pos.z - eye.z;
        if (dx * dx + dz * dz > NEAR * NEAR) continue;
        const fx = Math.sin(c.heading), fz = Math.cos(c.heading), vx = fx * c.speed, vz = fz * c.speed;
        const t = 0.12 * tail + (c.braking ? 0.15 + 0.35 * tail : 0);
        for (let w = 0; w < 4; w++) {
          const side = w % 2 ? -1 : 1, z = w < 2 ? WZ : -WZ;
          this.wheel(c.pos.x + fz * side * WX + fx * z, c.pos.y, c.pos.z - fx * side * WX + fz * z, vx, vz, fx, fz, c.speed, w >= 2, w >= 2 ? t : 0, dt, 0.55);
        }
      }
      for (const b of bikes) {
        const s = b.speed();
        if (b.crash || b.air || Math.abs(s) < 4) continue;
        const fx = Math.sin(b.h), fz = Math.cos(b.h), p = b.pos, gy = b.nextPos?.y ?? p.y;   // (pos is the body; nextPos sits on the road)
        this.wheel(p.x - fx * 0.7, gy, p.z - fz * 0.7, fx * s, fz * s, fx, fz, s, true, 0.1 * tail, dt);
        this.wheel(p.x + fx * 0.7, gy, p.z + fz * 0.7, fx * s, fz * s, fx, fz, s, false, 0, dt);
      }
    }
    // the puffs: dragged to the wind's speed, settling slowly; grow and thin out
    const wind = r.uRainWind.value, drag = 1 - Math.exp(-2.4 * dt);
    const O = this.aOff.array as Float32Array, F = this.aFade.array as Float32Array;
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const age = this.age[i] + dt, life = this.life[i];
      if (age >= life) continue;
      const i3 = i * 3, j3 = j * 3;
      let vx = this.V[i3], vy = this.V[i3 + 1], vz = this.V[i3 + 2];
      vx += (wind.x * 0.5 - vx) * drag; vz += (wind.y * 0.5 - vz) * drag; vy += (-0.25 - vy) * drag;
      const size = this.s0[i] + this.grow[i] * Math.sqrt(age / life);
      const x = this.P[i3] + vx * dt, z = this.P[i3 + 2] + vz * dt;
      const y = Math.max(this.P[i3 + 1] + vy * dt, this.gy[i] + size * 0.3);
      this.P[j3] = x; this.P[j3 + 1] = y; this.P[j3 + 2] = z;
      this.V[j3] = vx; this.V[j3 + 1] = vy; this.V[j3 + 2] = vz;
      this.age[j] = age; this.life[j] = life; this.s0[j] = this.s0[i]; this.grow[j] = this.grow[i];
      this.tint[j] = this.tint[i]; this.seed[j] = this.seed[i]; this.gy[j] = this.gy[i];
      const t = age / life;
      O[j * 4] = x; O[j * 4 + 1] = y; O[j * 4 + 2] = z; O[j * 4 + 3] = size;
      F[j3] = ss(t, 0, 0.12) * Math.pow(1 - t, 1.6);
      F[j3 + 1] = this.tint[j] * Math.exp(-age * 5);   // the lamp's glow stays close behind the car
      F[j3 + 2] = this.seed[j] + age * 0.08 * (this.seed[j] > 0.5 ? 1 : -1);
      j++;
    }
    this.n = j;
    this.geo.instanceCount = j;
    this.mesh.visible = j > 0;
    if (j > 0) {
      this.aOff.clearUpdateRanges(); this.aOff.addUpdateRange(0, j * 4); this.aOff.needsUpdate = true;
      this.aFade.clearUpdateRanges(); this.aFade.addUpdateRange(0, j * 3); this.aFade.needsUpdate = true;
    }
    this.uniforms.uSun.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity);
    this.uniforms.uOpacity.value = 0.22;
  }

  /** One tyre on the wet road: (px, py, pz) where it touches, the vehicle's velocity, its forward, signed speed. */
  private wheel(px: number, py: number, pz: number, vx: number, vz: number, fx: number, fz: number, speed: number, rear: boolean, tint: number, dt: number, gain = 1) {
    const s = Math.abs(speed);
    let m = this.k * THREE.MathUtils.clamp((s - 4) / 16, 0, 1.5) * (rear ? 24 : 12) * gain * dt;
    const back = speed >= 0 ? -1 : 1;
    while (m > 0 && this.n < MAX) {
      if (Math.random() < m) {
        const i = this.n++, i3 = i * 3, side = (Math.random() - 0.5) * 2;
        this.P[i3] = px + fx * back * 0.35 + fz * side * 0.12;
        this.P[i3 + 1] = py + 0.15 + Math.random() * 0.2;
        this.P[i3 + 2] = pz + fz * back * 0.35 - fx * side * 0.12;
        const up = 0.4 + Math.random() * 0.8 + s * 0.02, sp = side * (0.5 + s * 0.03);
        this.V[i3] = vx * 0.45 + fx * back * s * 0.08 + fz * sp;
        this.V[i3 + 1] = up;
        this.V[i3 + 2] = vz * 0.45 + fz * back * s * 0.08 - fx * sp;
        this.age[i] = 0;
        this.life[i] = 0.6 + Math.random() * 0.6 + s * 0.015;
        this.s0[i] = 0.35 + Math.random() * 0.25;
        this.grow[i] = 1.1 + s * 0.06;
        this.tint[i] = tint;
        this.seed[i] = Math.random();
        this.gy[i] = py;
      }
      m -= 1;
    }
  }
}

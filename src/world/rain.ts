// Rain (R): GPU streaks that fall all the way to the street and the roofs (rain/streaks.ts), splashes where
// they land and rings on the river (rain/splashes.ts), both stopped by a top-down map of the town
// (rain/occlusion.ts) and lit by the sky, the nearest street lamps and the car's headlights. The ground and
// road shaders read nightUniforms.uWet for the wet look (darker, glossier stone and asphalt, puddles).
import * as THREE from 'three';
import { nightUniforms } from './lighting';
import { WATER_LEVEL, type Terrain } from './ground';
import type { LampSpot } from './lamps/place';
import { RAIN_LAMPS, RAIN_SPOTS, rainUniforms } from './rain/shared';
import { RainOcclusion } from './rain/occlusion';
import { buildStreaks } from './rain/streaks';
import { buildSplashes } from './rain/splashes';

export { rainUniforms } from './rain/shared';

const TIME_WRAP = 3600;

export interface RainHookup {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  terrain: Terrain;
  /** Static things the rain lands on (terrain tiles, roads, sidewalks, buildings, landmarks, furniture). */
  occluders: THREE.Object3D[];
  /** Every street lamp (lamps.group.userData.spots). */
  spots: LampSpot[];
  /** Where to look for headlight SpotLights (the player's car). */
  beams?: THREE.Object3D[];
}

export class Rain {
  readonly mesh = new THREE.Group();
  raining = false;
  intensity = 0; // 0..1, eased
  private occ: RainOcclusion | null = null;
  private hook: RainHookup | null = null;
  private lampI = new Float32Array(0);
  private beams: THREE.SpotLight[] = [];
  private t = 0;
  private prevEye = new THREE.Vector3();
  private hasPrev = false;
  private camVel = new THREE.Vector3();
  private best: { s: number; i: number }[] = [];
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private size = new THREE.Vector2();

  constructor() {
    this.mesh.name = 'rain';
    this.mesh.add(buildStreaks(), buildSplashes());
    rainUniforms.uWaterY.value = WATER_LEVEL;
  }

  /** Wire the rain to the town: what it lands on, and the lights that light it. */
  attach(h: RainHookup) {
    this.hook = h;
    this.occ = new RainOcclusion(h.renderer, h.occluders);
    this.occ.update(h.camera.position);   // now, behind the loading screen: its shaders compile here, not on the first Y
    // Luminous intensity of each lamp, as lamps.ts gives its point lights (~0.8 pi h^2 x gain x power).
    this.lampI = new Float32Array(h.spots.length);
    h.spots.forEach((l, i) => {
      const hgt = Math.max(3, l.ly - h.terrain.heightAt(l.lx, l.lz));
      this.lampI[i] = Math.max(l.r, l.g, l.b) * 0.8 * Math.PI * hgt * hgt;
    });
    this.beams = [];
    for (const root of h.beams ?? []) root.traverse((o) => { if ((o as THREE.SpotLight).isSpotLight) this.beams.push(o as THREE.SpotLight); });
  }

  toggle() { this.raining = !this.raining; return this.raining; }

  /** Tests: jump straight to a soaked (1) or dry (0) street. */
  soak(k: number) { nightUniforms.uWet.value = k; }

  update(dt: number, eye: THREE.Vector3) {
    const target = this.raining ? 1 : 0;
    this.intensity += (target - this.intensity) * Math.min(1, dt * 0.5);
    if (Math.abs(target - this.intensity) < 1e-3) this.intensity = target;
    // Ground soaks faster than it dries.
    const wet = nightUniforms.uWet;
    wet.value += ((this.raining ? 1 : 0) - wet.value) * Math.min(1, dt * (this.raining ? 0.25 : 0.05));

    const u = rainUniforms;
    this.t = (this.t + dt) % TIME_WRAP;
    if (this.t < dt) u.uRainWindOff.value.set(0, 0);   // wrapped: start the wind over too (one reshuffle an hour)
    u.uRainTime.value = this.t;
    // Gusts: the wind varies slowly; the offset integrates it so drops never jump.
    const w = u.uRainWind.value;
    w.set(1.5 + 0.9 * Math.sin(this.t * 0.21) + 0.4 * Math.sin(this.t * 0.73), 0.6 + 0.5 * Math.sin(this.t * 0.17 + 1.3));
    u.uRainWindOff.value.addScaledVector(w, dt);
    u.uRain.value = this.intensity;

    // How fast the eye moves (for the streaks' motion blur): smoothed, teleports ignored.
    if (this.hasPrev && dt > 0) {
      this.v.subVectors(eye, this.prevEye).divideScalar(dt);
      const s2 = this.v.lengthSq();
      if (!(s2 < 60 * 60)) this.v.set(0, 0, 0);          // teleports (and a NaN eye while loading)
      this.camVel.lerp(this.v, 1 - Math.exp(-dt * 4));
    }
    if (Number.isFinite(eye.x + eye.y + eye.z)) { this.prevEye.copy(eye); this.hasPrev = true; }
    u.uRainCamVel.value.copy(this.camVel).multiplyScalar(0.85);

    this.mesh.visible = this.intensity > 0.002;
    if (!this.mesh.visible || !this.hook) return;
    const { renderer, scene, camera, terrain } = this.hook;
    this.occ!.update(eye);
    // The streak box starts a little under the ground below the eye (river and quays a few metres lower
    // included), so no drop is wasted underground.
    const below = THREE.MathUtils.clamp(eye.y - terrain.heightAt(eye.x, eye.z) + 4, 4, 16);
    u.uRainBelow.value += (below - u.uRainBelow.value) * Math.min(1, dt * 2);
    renderer.getDrawingBufferSize(this.size);
    u.uRainPx.value = this.size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const fog = scene.fog as THREE.FogExp2 | null;
    u.uRainFog.value = fog?.isFogExp2 ? fog.density : 0;
    // A drop by itself shows the sky it refracts (a whole hemisphere of it, brighter than the haze at the
    // horizon): a little desaturated, so streaks read light against walls and faint against the sky.
    if (fog) {
      const c = fog.color, l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      u.uRainAmb.value.set(l + (c.r - l) * 0.5, l + (c.g - l) * 0.5, l + (c.b - l) * 0.5).multiplyScalar(1.5);
    }
    this.lights(eye, camera);
  }

  /** The lamps (and headlights) that light the rain: the closest ones, those ahead of the eye first. */
  private lights(eye: THREE.Vector3, camera: THREE.Camera) {
    const u = rainUniforms;
    const spots = this.hook!.spots;
    const on = THREE.MathUtils.smoothstep(nightUniforms.uNight.value, 0.25, 0.6);
    const P = u.uRainLampP.value, C = u.uRainLampC.value;
    const best = this.best;
    best.length = 0;
    if (on > 0.001) {
      camera.getWorldDirection(this.v2);
      const fx = this.v2.x, fz = this.v2.z, fl = Math.hypot(fx, fz) || 1;
      for (let i = 0; i < spots.length; i++) {
        const l = spots[i];
        const dx = l.lx - eye.x, dy = l.ly - eye.y, dz = l.lz - eye.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 140 * 140) continue;
        let s = Math.sqrt(d2);
        if ((dx * fx + dz * fz) / (fl * (Math.hypot(dx, dz) || 1)) < -0.3) s = s * 1.8 + 6;   // behind you: matters less
        if (best.length > RAIN_LAMPS && s >= best[best.length - 1].s) continue;
        let j = best.length < RAIN_LAMPS + 1 ? best.length : best.length - 1;
        while (j > 0 && best[j - 1].s > s) { best[j] = best[j - 1]; j--; }
        best[j] = { s, i };
        if (best.length > RAIN_LAMPS + 1) best.length = RAIN_LAMPS + 1;
      }
    }
    // Swapping a lamp in or out never pops: the last ranks fade by score.
    const edge = best.length > RAIN_LAMPS ? best[RAIN_LAMPS].s : 140;
    for (let j = 0; j < RAIN_LAMPS; j++) {
      const e = best[j];
      if (!e) { C[j].set(0, 0, 0); continue; }
      const l = spots[e.i];
      const k = on * (1 - THREE.MathUtils.smoothstep(e.s, edge * 0.75, edge)) * nightUniforms.uLampGain.value * this.lampI[e.i];
      const mx = Math.max(l.r, l.g, l.b) || 1;
      P[j].set(l.lx, l.ly, l.lz);
      C[j].set((l.r / mx) * k, (l.g / mx) * k, (l.b / mx) * k);
    }
    // Headlights: the two strongest beams on.
    const SP = u.uRainSpotP.value, SD = u.uRainSpotD.value, SC = u.uRainSpotC.value;
    let n = 0;
    for (const b of this.beams) {
      if (n >= RAIN_SPOTS || b.intensity <= 0 || !b.parent) continue;
      b.getWorldPosition(this.v);
      b.target.getWorldPosition(this.v2);
      this.v2.sub(this.v).normalize();
      SP[n].set(this.v.x, this.v.y, this.v.z, Math.cos(b.angle));
      SD[n].set(this.v2.x, this.v2.y, this.v2.z, Math.cos(b.angle * (1 - b.penumbra)));
      SC[n].set(b.color.r, b.color.g, b.color.b).multiplyScalar(b.intensity);
      n++;
    }
    for (; n < RAIN_SPOTS; n++) SC[n].set(0, 0, 0);
  }
}

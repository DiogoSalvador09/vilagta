// Rain (Y): GPU streaks that fall all the way to the street and the roofs (rain/streaks.ts), splashes where
// they land and rings on the river (rain/splashes.ts), both stopped by a top-down map of the town
// (rain/occlusion.ts) and lit by the sky, the nearest street lamps and the car's headlights. The street gets
// wet over ~20 s and puddles fill over a minute (ground/wet.ts: darker, glossier, mirrors the clouds, the town
// and the lamps); it dries again over a few minutes when the rain stops. It sounds like real rain (audio/rain.ts).
import * as THREE from 'three';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { nightUniforms } from './lighting';
import { WATER_LEVEL, type Terrain } from './ground';
import type { LampSpot } from './lamps/place';
import { RAIN_LAMPS, RAIN_SPOTS, lampFog, rainLid, rainLook, rainUniforms } from './rain/shared';
import { RainOcclusion } from './rain/occlusion';
import { buildStreaks } from './rain/streaks';
import { buildSplashes } from './rain/splashes';
import { buildMist } from './rain/mist';
import { wetWorld } from './rain/wetWorld';
import { RainSound } from '../audio/rain';

export { rainUniforms } from './rain/shared';

const TIME_WRAP = 3600;
/** Off for now (the user preferred the rain without them): the drifting spray-mist puffs (rain/mist.ts), and the wet
 *  street mirroring last frame's town (the lamps' and headlights' own reflections stay, from the ground shaders). */
const MIST = false, MIRROR = false;
/** How strongly the headlights light the falling rain (it glared). */
const HEAD_K = 0.35;
/** Seconds of rain to soak the street / to fill the puddles; seconds of dry weather to dry them. */
const SOAK = 20, FILL = 60, DRY_FILM = 90, DRY_PUDDLES = 150;
/** Irradiance the cloud deck gives a level surface (by day, before the sky's gain); at night its glow sheds
 *  rainLook.nightFill (rain/shared.ts) in this warm tint. */
const OVERCAST_FILL = 1.4, NIGHT_TINT = [1.08, 0.98, 0.88] as const;

/** What the rain needs of the sky (sky.ts SkySystem). */
export interface RainSky {
  preset: { skyGain: number; fogDensity: number };
  /** The dry sky's fog density this frame (sky.ts), and 1 by day .. 0 from the sunset on. */
  fogBase: number; dayK: number;
  sun: THREE.DirectionalLight;
  bounce: THREE.HemisphereLight;
  setOvercast(k: number): void;
}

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
  /** The sky: its sun, its hemisphere light, its clouds and haze (how bright at this hour). */
  sky?: RainSky;
  /** The post chain: hands over the lit frame each frame (copied for the wet street's reflections); its grade's
   *  saturation eases off in the rain. */
  post?: { onBeauty: ((r: THREE.WebGLRenderer, frame: THREE.WebGLRenderTarget) => void) | null; composer?: { passes: unknown[] } };
}

export class Rain {
  readonly mesh = new THREE.Group();
  /** What it sounds like (audio/rain.ts): main.ts feeds it the intensity and whether you're in a car. */
  readonly sound = new RainSound();
  /** What the weather asks for (weather.ts): how hard it rains (0 dry .. 1 the storm's downpour), how much of the
   *  sky the cloud deck covers (0 clear .. 1 a full grey lid) and how strong the wind is (1 = a rainy day's). */
  target = 0;
  cloudTarget = 0;
  windK = 1;
  /** How fast the rain eases toward its target (per second; weather.ts slows it for its own changes). */
  ease = 0.5;
  /** The night glow, its light and the haze (rain/shared.ts rainLook), here for tests. */
  readonly look = rainLook;
  intensity = 0; // 0..1, eased
  cloud = 0;     // 0..1, eased (slower than the rain: the sky darkens first and clears last)
  wind = 1;      // windK, eased
  /** 0 calm .. 1 a thunderstorm's wind (trees bend, the wind howls). */
  get storm() { return Math.max(0, Math.min(1, (this.wind - 1) / 0.6)); }
  get raining() { return this.target > 0.001; }
  /** (tools: full rain on / off) */
  set raining(on: boolean) { this.set(on ? 1 : 0, on ? 1 : 0); }
  private occ: RainOcclusion | null = null;
  private hook: RainHookup | null = null;
  private lampI = new Float32Array(0);
  private beams: THREE.SpotLight[] = [];
  private t = 0;
  private prevEye = new THREE.Vector3();
  private hasPrev = false;
  private camVel = new THREE.Vector3();
  private best: { s: number; i: number }[] = [];
  /** The player's car's tail lights (world position, colour x intensity), set by main.ts every frame: they light
   *  the rain behind the car and shine red in the wet street, brighter when braking. */
  readonly tails = [{ p: new THREE.Vector3(), c: new THREE.Vector3() }, { p: new THREE.Vector3(), c: new THREE.Vector3() }];
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private size = new THREE.Vector2();
  /** Last frame's lit picture, half resolution with mips (sharp for puddles, blurred for the wet film). */
  private prev = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  private copy = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms), vertexShader: CopyShader.vertexShader, fragmentShader: CopyShader.fragmentShader,
    depthTest: false, depthWrite: false,
  }));
  private grabbed = false;
  private wetNow = false;
  private col = new THREE.Color();
  private grade: THREE.IUniform<number> | null = null;
  private gradeSat = 1;

  constructor() {
    this.mesh.name = 'rain';
    this.mesh.add(buildStreaks(), buildSplashes());
    if (MIST) this.mesh.add(buildMist());
    rainUniforms.uWaterY.value = WATER_LEVEL;
  }

  /** Wire the rain to the town: what it lands on, and the lights that light it. */
  attach(h: RainHookup) {
    this.hook = h;
    wetWorld([...h.occluders, ...(h.beams ?? [])]);   // facades, roofs, landmarks, furniture, the car (rain/wetWorld.ts)
    this.occ = new RainOcclusion(h.renderer, h.occluders);
    this.occ.update(h.camera.position);   // now, behind the loading screen: its shaders compile here, not on the first Y
    if (h.post) {
      if (MIRROR) h.post.onBeauty = (r, frame) => this.grab(r, frame);
      for (const p of h.post.composer?.passes ?? []) {
        const un = (p as { uniforms?: Record<string, THREE.IUniform> }).uniforms;
        if (un?.uSat && typeof un.uSat.value === 'number') { this.grade = un.uSat as THREE.IUniform<number>; this.gradeSat = un.uSat.value; }
      }
      // compile the copy now too
      const was = h.renderer.getRenderTarget();
      h.renderer.setRenderTarget(this.prev);
      this.copy.render(h.renderer);
      h.renderer.setRenderTarget(was);
    }
    // Luminous intensity of each lamp, as lamps.ts gives its point lights (~0.8 pi h^2 x gain x power).
    this.lampI = new Float32Array(h.spots.length);
    h.spots.forEach((l, i) => {
      const hgt = Math.max(3, l.ly - h.terrain.heightAt(l.lx, l.lz));
      this.lampI[i] = Math.max(l.r, l.g, l.b) * 0.8 * Math.PI * hgt * hgt;
    });
    this.beams = [];
    for (const root of h.beams ?? []) root.traverse((o) => { if ((o as THREE.SpotLight).isSpotLight) this.beams.push(o as THREE.SpotLight); });
  }

  /** Rain on (the full downpour) / off, with its clouds. */
  toggle() { this.set(this.raining ? 0 : 1, this.raining ? 0 : 1); return this.raining; }
  set(rain: number, cloud: number, wind = 1) { this.target = rain; this.cloudTarget = Math.max(cloud, rain > 0 ? 0.6 : 0); this.windK = wind; }

  /** Tests: jump straight to a soaked (1) or dry (0) street, puddles included. */
  soak(k: number) { nightUniforms.uWet.value = k; rainUniforms.uPuddle.value = k; }

  /** The street as it would be after this rain has been falling a while (loading into a storm: already wet). */
  settle() {
    const r = this.target;
    nightUniforms.uWet.value = r > 0 ? THREE.MathUtils.lerp(0.55, 1, THREE.MathUtils.smoothstep(r, 0.1, 0.45)) : 0;
    rainUniforms.uPuddle.value = r > 0 ? THREE.MathUtils.smoothstep(r, 0.2, 0.7) : 0;
  }

  /** Keep a copy of the lit frame for next frame's reflections (only while the street is wet). */
  private grab(r: THREE.WebGLRenderer, frame: THREE.WebGLRenderTarget) {
    if (!this.wetNow || !this.hook) return;
    const w = Math.max(1, frame.width >> 1), h = Math.max(1, frame.height >> 1);
    if (this.prev.width !== w || this.prev.height !== h) this.prev.setSize(w, h);
    (this.copy.material as THREE.ShaderMaterial).uniforms.tDiffuse.value = frame.texture;
    const was = r.getRenderTarget();
    r.setRenderTarget(this.prev);
    this.copy.render(r);
    r.setRenderTarget(was);
    const cam = this.hook.camera;
    rainUniforms.uRainPrevVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    rainUniforms.tRainPrev.value = this.prev.texture;
    this.grabbed = true;
  }

  update(dt: number, eye: THREE.Vector3) {
    const target = this.target;
    this.intensity += (target - this.intensity) * Math.min(1, dt * this.ease);
    if (Math.abs(target - this.intensity) < 1e-3) this.intensity = target;
    // the cloud deck comes in ahead of the rain and leaves after it
    const cr = this.cloudTarget > this.cloud ? 0.35 : 0.12;
    this.cloud += (this.cloudTarget - this.cloud) * Math.min(1, dt * this.ease * cr / 0.5);
    if (Math.abs(this.cloudTarget - this.cloud) < 1e-3) this.cloud = this.cloudTarget;
    this.wind += (this.windK - this.wind) * Math.min(1, dt * this.ease);
    // The street soaks in ~20 s in a downpour (a drizzle takes minutes and only darkens it), puddles fill over a
    // minute once it is wet and it rains properly; drying takes minutes.
    const wet = nightUniforms.uWet, pud = rainUniforms.uPuddle;
    if (this.raining) {
      const r = this.intensity;
      wet.value = Math.min(THREE.MathUtils.lerp(0.55, 1, THREE.MathUtils.smoothstep(r, 0.1, 0.45)), wet.value + (dt / SOAK) * (0.15 + 0.85 * r));
      const pudMax = THREE.MathUtils.smoothstep(r, 0.2, 0.7);
      if (wet.value > 0.35 && pud.value < pudMax) pud.value = Math.min(pudMax, pud.value + (dt / FILL) * r);
      else if (pud.value > pudMax) pud.value = Math.max(pudMax, pud.value - dt / DRY_PUDDLES);
    } else {
      wet.value = Math.max(0, wet.value - dt / DRY_FILM);
      pud.value = Math.max(0, pud.value - dt / DRY_PUDDLES);
    }
    this.wetNow = wet.value > 0.002 || pud.value > 0.002;
    rainUniforms.uRainPrevK.value = this.grabbed ? 1 : 0;
    this.grabbed = false;

    const u = rainUniforms;
    this.t = (this.t + dt) % TIME_WRAP;
    if (this.t < dt) { u.uRainWindOff.value.set(0, 0); u.uRainFall.value = 0; }   // wrapped: start over (one reshuffle an hour)
    u.uRainTime.value = this.t;
    // A drizzle's drops are a fraction of a downpour's and fall at a third of its speed.
    const drop = 0.3 + 0.7 * THREE.MathUtils.smoothstep(this.intensity, 0.08, 0.95);
    u.uRainDrop.value = drop;
    u.uRainFall.value += dt * (0.3 + 0.7 * drop);
    // Gusts: the wind varies slowly; the offset integrates it so drops never jump.
    const w = u.uRainWind.value, gust = Math.max(0, this.wind - 1);   // a storm: stronger, gustier
    w.set(1.5 + 0.9 * Math.sin(this.t * 0.21) + 0.4 * Math.sin(this.t * 0.73) + gust * 2.2 * Math.max(0, Math.sin(this.t * 0.9) * Math.sin(this.t * 0.31 + 0.7)),
      0.6 + 0.5 * Math.sin(this.t * 0.17 + 1.3)).multiplyScalar(this.wind);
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
    if ((!this.mesh.visible && !this.wetNow && this.cloud < 0.002) || !this.hook) return;
    const { renderer, scene, camera, terrain } = this.hook;
    this.occ!.update(eye);
    // The clouds as the sky draws them (sky.ts), and a wall standing in that light (plus lamp spill at night).
    const g = this.hook.sky?.preset.skyGain ?? 1, night = nightUniforms.uNight.value;
    rainLid(u.uRainSkyZ.value, 1, g, night);
    rainLid(u.uRainSkyH.value, 0, g, night);
    const spill = 0.006 * THREE.MathUtils.smoothstep(night, 0.25, 0.6) * nightUniforms.uLampGain.value;
    u.uRainWall.value.copy(u.uRainSkyH.value).multiplyScalar(0.32).add(this.v2.set(spill, spill * 0.72, spill * 0.45));
    // The streak box starts a little under the ground below the eye (river and quays a few metres lower
    // included), so no drop is wasted underground.
    const below = THREE.MathUtils.clamp(eye.y - terrain.heightAt(eye.x, eye.z) + 4, 4, 16);
    u.uRainBelow.value += (below - u.uRainBelow.value) * Math.min(1, dt * 2);
    renderer.getDrawingBufferSize(this.size);
    u.uRainPx.value = this.size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const fog = scene.fog as THREE.FogExp2 | null;
    u.uRainFog.value = fog?.isFogExp2 ? fog.density : 0;
    // A drop by itself shows the clouds it refracts (most of the sky, through a tiny lens): blue-grey, a little
    // brighter than the lid's average, so streaks read light against walls and all but vanish against the sky;
    // at night mostly where a lamp or headlight catches them.
    rainLid(this.v, 0.5, g, night);
    u.uRainAmb.value.set(this.v.x * 1.4, this.v.y * 1.48, this.v.z * 1.62);
    this.lights(eye, camera);
  }

  /** Overcast while it rains (call after sky.tick): no sun and no shadows, a grey cloud deck that lights
   *  everything flat from above, a little less exposure, a thick grey haze. */
  weather(flash = 0) {
    const h = this.hook;
    if (!h?.sky) return;
    // k: the cloud deck (sun, sky, light, colour); r: the rain itself (haze)
    const sky = h.sky, k = this.cloud, r = this.intensity, scene = h.scene;
    sky.sun.intensity *= 1 - 0.97 * k;
    sky.sun.shadow.intensity *= 1 - k;
    sky.setOvercast(k);
    scene.environmentIntensity *= 1 - 0.3 * k;          // less of the clear photographed sky's blue
    const g = sky.preset.skyGain, night = nightUniforms.uNight.value;
    // The clouds' light from above: the sky half of the hemisphere 'bounce' light (black when dry); less
    // bounce from the dark wet ground below. By day the deck passes on the sky's light (cool grey); at night its
    // base glows with the town's lights (warm).
    const b = sky.bounce;
    b.intensity = b.intensity * (1 - 0.6 * k) + 1e-4;
    const ib = 1 / b.intensity, Ed = k * g * OVERCAST_FILL * ib, En = k * night * rainLook.nightFill * ib;
    // lightning lights the whole sky from above for a moment: a cold, violet-white flash (weather.ts)
    const F = flash * ib;
    b.color.setRGB(Ed * 0.93 + En * NIGHT_TINT[0] + F * 0.86, Ed * 0.97 + En * NIGHT_TINT[1] + F * 0.9, Ed + En * NIGHT_TINT[2] + F);
    h.renderer.toneMappingExposure *= 1 - k * (0.1 + 0.1 * (1 - night));   // a dim, heavy day
    // Rain mutes the colours (the grade's saturation boost eases off).
    if (this.grade) this.grade.value = this.gradeSat * (1 - 0.2 * k);
    // Lamps seen through it: extinction ~3.9 / the visual range a light carries (drizzle ~16 km, rain ~5 km, heavy
    // rain ~2 km, the storm ~1 km).
    lampFog.base = sky.preset.fogDensity;
    lampFog.ext = 0.0001 * k + 0.0035 * r * r;
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog?.isFogExp2) {
      // Céu limpo is clean air: with no cloud deck and no rain the haze drops to a third by day (two thirds at night,
      // where it carries the lamps' glow). It used to stay at the preset's full density, more than the sky's own
      // day haze even ("when i put ceu limpo it never really removes fog", the user 5 Dec). On top, the rain's haze
      // as tuned: the storm's downpour half hazed at ~145 m by day; a drizzle only softens the distance.
      const clean = (1 - k) * (1 - r);
      const air = sky.fogBase * THREE.MathUtils.lerp(1, THREE.MathUtils.lerp(0.65, 0.33, sky.dayK), clean);
      fog.density = air + sky.preset.fogDensity * rainLook.haze * (0.15 * k + 0.85 * Math.pow(r, 1.2));
      rainLid(this.v, 0.15, g, night);
      this.col.setRGB(this.v.x + flash * 0.05, this.v.y + flash * 0.052, this.v.z + flash * 0.058);
      fog.color.lerp(this.col, k * 0.85);
    }
  }

  /** The lamps (and headlights) that light the rain: the closest ones, those ahead of the eye first. */
  private lights(eye: THREE.Vector3, camera: THREE.Camera) {
    const u = rainUniforms;
    const spots = this.hook!.spots;
    const on = THREE.MathUtils.smoothstep(nightUniforms.uNight.value, 0.25, 0.6);
    const P = u.uRainLampP.value, C = u.uRainLampC.value;
    // the street lamps take all but the last slots; those are the car's tail lights (always reserved, so a lamp
    // never pops in or out when they come on)
    const NS = RAIN_LAMPS - this.tails.length;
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
        if (best.length > NS && s >= best[best.length - 1].s) continue;
        let j = best.length < NS + 1 ? best.length : best.length - 1;
        while (j > 0 && best[j - 1].s > s) { best[j] = best[j - 1]; j--; }
        best[j] = { s, i };
        if (best.length > NS + 1) best.length = NS + 1;
      }
    }
    // Swapping a lamp in or out never pops: the last ranks fade by score.
    const edge = best.length > NS ? best[NS].s : 140;
    for (let t = 0; t < this.tails.length; t++) { P[NS + t].copy(this.tails[t].p); C[NS + t].copy(this.tails[t].c); }
    for (let j = 0; j < NS; j++) {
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
      // (a lamp's share for the rain: the E46's beams are made brighter on the road than the rain should show them)
      SC[n].set(b.color.r, b.color.g, b.color.b).multiplyScalar(b.intensity * HEAD_K * ((b.userData.rainK as number | undefined) ?? 1));
      n++;
    }
    for (; n < RAIN_SPOTS; n++) SC[n].set(0, 0, 0);
  }
}

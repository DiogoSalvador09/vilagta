// Sky, sun and moon through a continuous day (1 game hour = 1 real minute).
// The skies are real photographed HDRs (Poly Haven, CC0): the VRSA set (golden haze, cumulus midday, sunset,
// starry night) plus VILA's qwantani dusk. Each HDR lights the scene (PMREM) and is drawn as the sky itself,
// in HDR, so the sun disc is a true highlight that blooms. Neighbouring skies crossfade over ~20 s, and the
// light, fog, exposure and night factor blend with them, so the day never pops. The sun follows the real
// path over Vila Real (37.2°N, early summer) and the photographed sky is turned so its sun sits there. At
// night a moon rides opposite the sun: drawn on the sky (maria, limb darkening, a soft glow) and lighting the
// town with a cool directional light that casts shadows.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { nightUniforms } from './lighting';
import { RAIN_LID, rainLook } from './rain/shared';
import { StarField, eqToWorld, moonEq, MW_DEC_MIN, MOON_R } from './stars';

export interface SkyPreset {
  id: string;
  label: string;
  /** HDR under /assets/sky/ (without .hdr). */
  file: string;
  /** Hour this sky starts (it runs until the next one starts). */
  start: number;
  azimuth: number; // where the sun sits for T/apply jumps, degrees from north clockwise
  exposure: number;
  sun: number; // sun strength relative to the sun measured in this sky's photo (1 = as photographed)
  env: number; // environment (sky light) intensity; the sun itself is clipped out of it
  skyGain: number; // brightness of the visible sky
  fogDensity: number;
  night: number; // 0 day .. 1 night: window lights, lamps
  bloom: number; // 0 day bloom .. 1 night bloom (lamps, windows, moon glow)
  /** Golden-hour sunlight: how far the sun's colour goes to a low-sun gold (0..1; default 0). */
  gold?: number;
}

export const PRESETS: SkyPreset[] = [
  // The photographed skies are all stored at about the same brightness (mean 0.5-1.1); skyGain sets how bright
  // each really is (sunset ~half of day, dusk ~7%, night ~1.5%), and env/fog follow it.
  // Sun energy comes from the photos (measured on load: golden 5.5, midday 4.5, sunset 3.2 in sky irradiance
  // units; half floats clip the hottest suns, hence the >1 multipliers), so sun vs shade on the ground is a
  // clear-day ~3.5-4:1 instead of the old ~1.5:1 that looked overcast.
  { id: 'morning', label: 'Manhã', file: 'vrsa/golden', start: 6.5, azimuth: 100, exposure: 0.9, sun: 1.4, env: 0.8, skyGain: 1.0, fogDensity: 0.00035, night: 0, bloom: 0, gold: 0.3 },
  { id: 'midday', label: 'Meio-dia', file: 'vrsa/midday', start: 10, azimuth: 175, exposure: 0.85, sun: 1.3, env: 0.9, skyGain: 1.0, fogDensity: 0.00026, night: 0, bloom: 0 },
  { id: 'afternoon', label: 'Tarde', file: 'vrsa/midday', start: 14, azimuth: 232, exposure: 0.88, sun: 1.3, env: 0.8, skyGain: 1.0, fogDensity: 0.0003, night: 0, bloom: 0, gold: 0.15 },
  // Fim de tarde: golden hour. The warm-horizon sky (the sunset photo, deeper), gold low sunlight on the fronts, less
  // sky fill so the shade goes cool and the shadows long (was the white midday-like 'golden' photo: a milky veil).
  { id: 'golden', label: 'Fim de tarde', file: 'vrsa/sunset', start: 17.5, azimuth: 255, exposure: 1.0, sun: 1.6, env: 0.55, skyGain: 0.6, fogDensity: 0.00035, night: 0.08, bloom: 0.05, gold: 0.75 },
  { id: 'sunset', label: 'Pôr do sol', file: 'vrsa/sunset', start: 19.3, azimuth: 285, exposure: 1.0, sun: 1.25, env: 0.5, skyGain: 0.42, fogDensity: 0.00042, night: 0.5, bloom: 0.2 },
  { id: 'dusk', label: 'Anoitecer', file: 'qwantani_dusk_2_puresky_1k', start: 20.3, azimuth: 290, exposure: 1.1, sun: 0.0, env: 0.14, skyGain: 0.07, fogDensity: 0.0005, night: 0.9, bloom: 0.75 },
  { id: 'night', label: 'Noite', file: 'vrsa/night', start: 21.3, azimuth: 140, exposure: 1.15, sun: 0.0, env: 0.06, skyGain: 0.016, fogDensity: 0.00045, night: 1, bloom: 1 },
];
const WARM_SUN = new THREE.Color(1.0, 0.86, 0.68);
const GOLD_SUN = new THREE.Color(1.0, 0.64, 0.36);
/** Daytime exposure relative to the presets (night keeps its own). */
const DAY_EXPOSURE = 0.8;
/** How long (game hours) the crossfade into the next sky takes, ending at its start time. */
const FADE = 0.35;

/**
 * A loaded sky. `env` is lit by the sky only: the sun disc is clipped out of the photo before it becomes
 * the environment light, and its energy (`sunE`, irradiance facing the sun, measured from the photo) drives
 * the shadow-casting sun instead. Otherwise the photographed sun lights everything a second time with no
 * shadows, and the town looks overcast.
 */
interface Loaded { tex: THREE.DataTexture; env: THREE.WebGLRenderTarget; sunTex: THREE.Vector3; sunColor: THREE.Color; fog: THREE.Color; sunE: number; soft?: THREE.DataTexture }
/** Night photos whose own (2k, soft) stars and Milky Way are replaced on screen by the real sky (stars.ts): only
 *  their light-pollution glow is kept, from a heavily blurred copy. */
const STARRY = new Set(['vrsa/night']);
/** The Milky Way's brightness on the night dome (its map's 0..1). */
const MW_GAIN = 0.03;

const lerp = THREE.MathUtils.lerp;

export class SkySystem {
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  /** Bounce fill: sunlit pavement and whitewash throw warm light back into the shade (from below only: the
   *  sky's own light comes from the environment). Strength follows how much sun lands on the ground. */
  readonly bounce = new THREE.HemisphereLight(0x000000, 0xf0e2cf, 0.9);
  readonly lightDir = new THREE.Vector3(0.4, 0.8, 0.3).normalize();
  /** Where the moon is (unit vector); its light replaces the sun's at night. */
  readonly moonDir = new THREE.Vector3(0, 1, 0);
  index = 2;
  hours = 15.5;
  /** Daytime look (tuning): sky-fill multiplier, haze multiplier, how far the sun's colour goes to a warm white. */
  look = { env: 0.62, haze: 0.7, warm: 0.3, sky: 0.55, fog: 0.72, bounce: 0.25 };
  /** 1 by day .. 0 from the sunset on: how much the daytime look applies (set each update). */
  dayK = 1;
  /** 1 while the sun is high (manhã, meio-dia, tarde) .. 0 from the golden hour on: the post's daylight tone
   *  mapping (Neutral) against the evening's AgX (set each update). */
  toneK = 1;
  /** Overall exposure on top of the presets' (the look's tuning). */
  exposureMul = 1;
  onChange?: (p: SkyPreset) => void;
  /** The blended current state (what `preset` returns): label of the sky in charge, blended numbers. */
  private cur: SkyPreset = { ...PRESETS[2] };
  private pmrem: THREE.PMREMGenerator;
  private cache = new Map<string, Promise<Loaded>>();
  private ready = new Map<string, Loaded>();
  private dome: THREE.Mesh;
  private domeMat: THREE.ShaderMaterial;
  /** 0 clear .. 1 rain lid (read by the cloud shadows). */
  overcast = 0;
  /** The sun's elevation now (degrees). */
  sunElev = 30;
  private envFile = '';
  /** The catalogue stars and the Milky Way (night only). */
  readonly stars: StarField;
  private eq = new THREE.Matrix3();

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    scene.add(this.sun, this.sun.target, this.bounce);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera;
    sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 1; sc.far = 700;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.5;
    this.sun.shadow.radius = 2;
    scene.fog = new THREE.FogExp2(0xcad5df, 0.0003);
    this.pmrem = new THREE.PMREMGenerator(renderer);

    this.domeMat = new THREE.ShaderMaterial({
      uniforms: {
        tSkyA: { value: null }, tSkyB: { value: null }, uRotA: { value: new THREE.Matrix3() }, uRotB: { value: new THREE.Matrix3() },
        uMix: { value: 0 }, uGain: { value: 1 }, uHaze: { value: new THREE.Color() }, uOver: { value: 0 },
        uMoonDir: { value: this.moonDir }, uMoon: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uGlow: { value: new THREE.Vector3() },
        tMW: { value: null }, tMWc: { value: null }, uEq: { value: new THREE.Matrix3() }, uStars: { value: 0 },
        uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(1, 0.2, 0) }, uLidGain: { value: 1 }, uBow: { value: 0 },
        tMoon: { value: null }, uMoonTex: { value: 0 }, uMoonN: { value: new THREE.Vector3(0, 0.6, -0.8) }, uMoonNight: { value: 1 }, uMoonFrac: { value: 1 },
      },
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tSkyA; uniform sampler2D tSkyB; uniform mat3 uRotA; uniform mat3 uRotB; uniform float uMix;
        uniform float uGain; uniform vec3 uHaze; uniform float uOver; uniform vec3 uGlow;
        uniform vec3 uMoonDir; uniform float uMoon; uniform vec3 uSunDir;
        uniform sampler2D tMW; uniform sampler2D tMWc; uniform mat3 uEq; uniform float uStars;
        uniform float uFlash; uniform vec3 uFlashDir; uniform float uLidGain; uniform float uBow;
        uniform sampler2D tMoon; uniform float uMoonTex; uniform vec3 uMoonN; uniform float uMoonNight; uniform float uMoonFrac;
        varying vec3 vDir;
        // A rainbow's colour across its band: t 0 (violet, inside) .. 1 (red, outside); soft edges, a little pale.
        vec3 bowCol(float t) {
          vec3 h = clamp(abs(fract(vec3(0.75 * (1.0 - t)) + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          return mix(vec3(1.0), h, 0.9) * exp(-pow((t - 0.55) / 0.42, 2.0));
        }
        #include <common>
        vec3 sky(sampler2D t, mat3 r, vec3 dir) {
          vec3 d = normalize(r * dir);
          vec2 uv = vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
          return texture2D(t, uv).rgb;
        }
        float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
        void main() {
          vec3 dir = normalize(vDir);
          vec3 c = sky(tSkyA, uRotA, dir);
          if (uMix > 0.001) c = mix(c, sky(tSkyB, uRotB, dir), uMix);
          c = min(c, vec3(60.0)) * uGain;
          // The Milky Way (stars.ts): NASA's map, turned with the sidereal time; the air and the town's glow take it
          // out toward the horizon. Gradients taken across the RA seam so it shows no mip line there.
          vec3 mwC = vec3(0.0);   // (added after the Moon, which hides it)
          float moonOcc = 0.0;
          if (uStars > 0.001) {
            vec3 e = uEq * dir;
            float dec = asin(clamp(e.z, -1.0, 1.0));
            vec2 uvm = vec2(0.5 - atan(e.y, e.x) * RECIPROCAL_PI2, (1.5707963 - dec) / ${((90 - MW_DEC_MIN) * Math.PI / 180).toFixed(6)});
            vec2 gx = dFdx(uvm), gy = dFdy(uvm);
            gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);
            float l = textureGrad(tMW, uvm, gx, gy).r; l *= l;
            vec3 mw = l * mix(vec3(1.0), textureGrad(tMWc, uvm, gx, gy).rgb * 2.0, 0.6);   // its colours, a little muted
            mwC = mw * ${MW_GAIN} * uStars * smoothstep(0.02, 0.5, dir.y);
          }
          // The Moon (stars.ts moonEq: where it really is that night, its north toward the celestial pole): NASA's
          // LRO colour map on a sphere, lit by the sun as the real one (Lommel-Seeliger: no limb darkening at full,
          // a soft terminator), the dark side faintly earthlit. Its light adds to the air's in front of it (by day a
          // pale disc in the blue, the dark side invisible); it hides the Milky Way behind it. A cool glow around it,
          // by how much of it is lit. Bright enough to glow, not so bright the tone curve flattens its maria.
          if (uMoon > 0.001) {
            float R = ${MOON_R.toFixed(5)};
            float cm = dot(dir, uMoonDir);
            vec3 mUp = normalize(uMoonN - uMoonDir * dot(uMoonN, uMoonDir));
            vec3 mRt = cross(uMoonDir, mUp);
            vec2 p = vec2(dot(dir, mRt), dot(dir, mUp)) / R;
            float r = length(p);
            float glow = exp(-max(acos(clamp(cm, -1.0, 1.0)) - R, 0.0) * 28.0);
            c += vec3(0.55, 0.65, 0.9) * glow * 0.12 * uMoon * uMoonNight * uMoonFrac;
            if (cm > 0.0 && r < 1.0) {
              vec3 n = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
              vec3 nW = n.x * mRt + n.y * mUp - n.z * uMoonDir;
              float mu0 = dot(nW, uSunDir), mu = n.z;
              float lit = 2.0 * max(mu0, 0.0) / (max(mu0, 0.0) + mu + 1e-3) * smoothstep(-0.03, 0.05, mu0);
              vec2 uv = vec2(0.5 + atan(n.x, n.z) * RECIPROCAL_PI2, 0.5 + asin(clamp(n.y, -1.0, 1.0)) * RECIPROCAL_PI);
              vec3 alb = uMoonTex > 0.5 ? texture2D(tMoon, uv).rgb : vec3(0.16);
              vec3 moon = alb * (min(lit, 1.6) * 5.5 + 0.03);
              float edge = smoothstep(1.0, 0.95, r);
              moonOcc = edge * uMoon;
              c += moon * mix(0.4, 1.0, uMoonNight) * moonOcc;
            }
          }
          c += mwC * (1.0 - moonOcc);
          // Below the horizon the photo shows a mirror; fade into haze instead.
          float h = smoothstep(-0.02, 0.06, dir.y);
          c = mix(uHaze, c, h);
          c = mix(c, uHaze, (1.0 - smoothstep(0.0, 0.12, dir.y)) * 0.55 * h);
          // Rain clouds (rain/shared.ts RAIN_LID): a flat grey lid, darker overhead, lit by the town at night.
          vec3 cloud = mix(vec3(${RAIN_LID.zenith.join(', ')}), vec3(${RAIN_LID.horizon.join(', ')}), 1.0 - smoothstep(0.0, 0.6, dir.y));
          // (at the sky's own gain, not the day look's dimmed one: the rain's haze is made from the same lid, and a
          // darker lid left a pale band where the fogged far shore met it)
          c = mix(c, cloud * uLidGain + uGlow, uOver);
          // A rainbow after rain (weather.ts): around the point opposite the sun, the primary bow at 40.5-42.5 deg (red
          // outside), the faint secondary at 50-53.5 deg (reversed), the sky inside the primary a little brighter and
          // Alexander's band between them a little darker. Only above the horizon, fading into the haze low down.
          if (uBow > 0.0) {
            float th = degrees(acos(clamp(dot(dir, -uSunDir), -1.0, 1.0)));
            vec3 bow = bowCol((th - 40.4) / 2.2) + 0.38 * bowCol((53.6 - th) / 3.4);
            float inside = (1.0 - smoothstep(30.0, 41.0, th)) * 0.06 - smoothstep(42.0, 43.5, th) * (1.0 - smoothstep(49.0, 50.5, th)) * 0.04;
            float low = smoothstep(-0.01, 0.12, dir.y);
            c = max(c + (bow * 0.34 + inside) * uBow * low * uLidGain, vec3(0.0));
          }
          // Lightning (weather.ts): the cloud deck lights up, brightest around the strike, mottled by the clouds.
          if (uFlash > 0.0) {
            float f = max(dot(dir, uFlashDir), 0.0);
            float mott = 0.55 + 0.9 * fbm(dir.xz / max(dir.y + 0.15, 0.08) * 1.6 + uFlashDir.xz * 9.0);
            float lid = smoothstep(-0.05, 0.12, dir.y);
            c += vec3(0.8, 0.85, 1.0) * uFlash * lid * mott * (0.12 + 0.5 * pow(f, 3.0) + 2.2 * pow(f, 24.0));
          }
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), this.domeMat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -1000;
    scene.add(this.dome);
    this.stars = new StarField(scene, renderer);
    // The Moon's face: NASA SVS CGI Moon Kit (LRO colour, 2k)
    new THREE.TextureLoader().load('/assets/sky/moon_2k.jpg', (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      renderer.initTexture(t);
      this.domeMat.uniforms.tMoon.value = t; this.domeMat.uniforms.uMoonTex.value = 1;
    });
  }

  get preset(): SkyPreset { return this.cur; }
  /** The dry sky's fog density this frame (the preset's, with the day's haze look): rain.ts builds the weather's on it. */
  fogBase = 0.0003;

  private load(file: string): Promise<Loaded> {
    let pr = this.cache.get(file);
    if (pr) return pr;
    pr = (async () => {
      // Half floats: linear filtering works on every GPU, and the sun stays a real highlight (up to 65504).
      const tex = await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(`/assets/sky/${file}.hdr`);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      tex.wrapS = THREE.RepeatWrapping;
      const a = analyse(tex);
      const { texture: skyOnly, sunE } = withoutSun(tex, a.px, a.py);
      // Every sky must give the SAME environment-map size (three sizes it from the image width / 4): a 1024-wide
      // night HDR made a 256 map vs 512 by day, and that size is baked into every shader, so dusk -> night
      // recompiled the whole town (~9 s freeze on T). Narrower skies are upscaled to 2048 first.
      const envSrc = toWidth(skyOnly, 2048);
      const env = this.pmrem.fromEquirectangular(envSrc);
      if (envSrc !== skyOnly) envSrc.dispose();
      skyOnly.dispose();
      // upload the sky dome's own image now too (first display otherwise uploads ~16 MB mid-game: a T hitch)
      this.renderer.initTexture(tex);
      const soft = STARRY.has(file) ? softSky(tex) : undefined;
      if (soft) this.renderer.initTexture(soft);
      const L: Loaded = { tex, env, sunTex: a.sunTex, sunColor: a.sunColor, fog: a.fog, sunE, soft };
      this.ready.set(file, L);
      return L;
    })();
    this.cache.set(file, pr);
    return pr;
  }

  /** Preload a sky so its crossfade can start on time. */
  prefetch(i: number) { void this.load(PRESETS[(i + PRESETS.length) % PRESETS.length].file); }
  /** Load + prefilter every sky one at a time, with gaps, so the first T press on any of them is instant. */
  async prefetchAll(gapMs = 400) {
    // the Milky Way (3 MB, decoded off the main thread) alongside; the boot waits for it at most a few seconds
    const mw = this.stars.loadMilkyWay().catch(() => {});
    for (const p of PRESETS) { await this.load(p.file).catch(() => {}); await new Promise((r) => setTimeout(r, gapMs)); }
    await Promise.race([mw, new Promise((r) => setTimeout(r, 4000))]);
  }

  /** Jump to a sky (tests and the T key): the clock moves into its span and everything snaps. */
  async apply(i: number) {
    const p = PRESETS[i];
    const next = PRESETS[(i + 1) % PRESETS.length];
    const span = ((next.start - p.start + 24) % 24) || 24;
    this.hours = (p.start + Math.min(span * 0.35, 1.2)) % 24;
    await Promise.all([this.load(p.file), this.load(next.file)]);
    this.index = i;
    this.tick(0);
    this.onChange?.(p);
  }

  /** How strong a rainbow is (0 none .. 1 a vivid one): weather.ts after rain. */
  setRainbow(k: number) { this.domeMat.uniforms.uBow.value = k; }

  /** Lightning lighting the clouds: brightness (linear, 0 none) and where the strike is. */
  setFlash(k: number, dir?: THREE.Vector3) {
    const u = this.domeMat.uniforms;
    u.uFlash.value = k;
    if (dir) u.uFlashDir.value.copy(dir);
  }

  /** 0 clear .. 1 fully overcast (rain). */
  setOvercast(k: number) {
    this.overcast = k;
    this.domeMat.uniforms.uOver.value = k;
    this.domeMat.uniforms.uGlow.value.set(RAIN_LID.glow[0], RAIN_LID.glow[1], RAIN_LID.glow[2]).multiplyScalar(this.cur.night * rainLook.glow);
    this.scene.environmentIntensity = this.cur.env * (1 - k * 0.45);
  }

  /** Which sky an hour belongs to. */
  static presetFor(h: number): number {
    let k = PRESETS.length - 1; // before the first start it's still night
    for (let i = 0; i < PRESETS.length; i++) if (h >= PRESETS[i].start) k = i;
    return k;
  }

  /** Sun direction for Vila Real (lat 37.2°N, early summer), hour h local time. */
  static sunAt(h: number): { dir: THREE.Vector3; elev: number } {
    const lat = THREE.MathUtils.degToRad(37.2), dec = THREE.MathUtils.degToRad(18);
    const ha = ((h - 13.6) / 12) * Math.PI; // solar noon ~13:36 in Portuguese summer time
    const sinEl = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
    const el = Math.asin(sinEl);
    const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI; // from north, clockwise
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
    return { dir, elev: THREE.MathUtils.radToDeg(el) };
  }

  /** Turn an HDR so its sun lands on the wanted direction (yaw only). */
  private rotFor(L: Loaded, want: THREE.Vector3): number {
    return Math.atan2(L.sunTex.z, L.sunTex.x) - Math.atan2(want.z, want.x);
  }

  /** Advance time and blend everything for the current hour. */
  tick(dt: number, scale = 1 / 60) {
    this.hours = (this.hours + dt * scale + 24) % 24;
    const h = this.hours;
    const i = SkySystem.presetFor(h), j = (i + 1) % PRESETS.length;
    const A = PRESETS[i], B = PRESETS[j];
    // Crossfade over the last FADE hours before B starts.
    const toB = ((B.start - h) + 24) % 24;
    const m = toB < FADE ? THREE.MathUtils.smoothstep(FADE - toB, 0, FADE) : 0;
    const LA = this.ready.get(A.file), LB = this.ready.get(B.file);
    if (!LA) { void this.load(A.file); }
    if (!LB) { void this.load(B.file); }
    if (i !== this.index) { this.index = i; this.onChange?.(A); }
    const mix = LB ? m : 0;
    const k = (a: number, b: number) => lerp(a, b, mix);

    // Blended numbers (what the rest of the game reads through `preset`).
    const c = this.cur;
    Object.assign(c, mix < 0.5 ? { id: A.id, label: A.label, file: A.file, start: A.start, azimuth: A.azimuth } : { id: B.id, label: B.label, file: B.file, start: B.start, azimuth: B.azimuth });
    c.exposure = k(A.exposure, B.exposure); c.sun = k(A.sun, B.sun); c.env = k(A.env, B.env); c.skyGain = k(A.skyGain, B.skyGain);
    c.fogDensity = k(A.fogDensity, B.fogDensity); c.night = k(A.night, B.night); c.bloom = k(A.bloom, B.bloom); c.gold = k(A.gold ?? 0, B.gold ?? 0);

    // Sun and moon.
    const { dir: sunDir, elev } = SkySystem.sunAt(h);
    // The real Moon of that night (stars.ts): a waxing gibbous low in the south in the evening, setting ~2 am.
    eqToWorld(h, this.eq);
    const moonDir = moonEq(h, this.moonDir).applyMatrix3(this.eq).normalize();
    const moonEl = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(moonDir.y, -1, 1)));
    const mu = this.domeMat.uniforms;
    mu.uSunDir.value.copy(sunDir);
    this.sunElev = elev;
    mu.uMoonN.value.set(0, 0, 1).applyMatrix3(this.eq).normalize();   // the celestial pole: the Moon's north
    const moonNight = THREE.MathUtils.smoothstep(c.night, 0.35, 0.95);
    mu.uMoonNight.value = moonNight;
    mu.uMoonFrac.value = (1 - moonDir.dot(sunDir)) / 2;               // how much of it is lit
    const moonUp = THREE.MathUtils.smoothstep(moonEl, -1, 6) * moonNight;   // its light on the town
    mu.uMoon.value = THREE.MathUtils.smoothstep(moonEl, -1.5, 1.5) * (1 - this.overcast);
    const sunK = THREE.MathUtils.smoothstep(elev, 0.5, 14);
    const sunColor = LA && LB ? LA.sunColor.clone().lerp(LB.sunColor, mix) : (LA?.sunColor.clone() ?? new THREE.Color(1, 0.95, 0.88));
    const sunE = LA && LB ? lerp(LA.sunE, LB.sunE, mix) : (LA?.sunE ?? 5);
    if (sunK > 0.002 && c.sun > 0.05) {
      this.lightDir.copy(sunDir.y < 0.06 ? sunDir.clone().setY(0.06).normalize() : sunDir);
      this.sun.color.copy(sunColor).lerp(WARM_SUN, this.look.warm * THREE.MathUtils.clamp(1 - c.night / 0.3, 0, 1)).lerp(GOLD_SUN, c.gold ?? 0);
      this.sun.intensity = Math.max(c.sun * sunE * sunK, 0.05);
      this.sun.castShadow = true; this.sun.shadow.intensity = 1;
    } else {
      // Moonlight: cool, soft, from where the moon is.
      const md = moonDir.y < 0.25 ? moonDir.clone().setY(0.25).normalize() : moonDir.clone();
      this.lightDir.copy(md);
      this.sun.color.set(0x9fb4e6);
      this.sun.intensity = 0.32 * Math.max(moonUp, 0.25) * THREE.MathUtils.smoothstep(c.night, 0.3, 0.9) + 0.02;
      // Never toggle castShadow: it changes the shadow count every shader is compiled for, and the whole town
      // recompiled (an ~9 s freeze on T). Fade the shadow's strength instead.
      this.sun.castShadow = true;
      this.sun.shadow.intensity = THREE.MathUtils.smoothstep(this.sun.intensity, 0.08, 0.16);
    }
    nightUniforms.uSunDir.value.copy(this.lightDir);
    // Light reflected by the ground: sun on it (when it's the sun, not the moon) plus sky, times ~0.3 of it
    // reaching walls and undersides from below (white calçada and whitewash bounce a lot).
    const onGround = (sunK > 0.002 && c.sun > 0.05 ? this.sun.intensity * Math.max(0, this.lightDir.y) : 0) + 1.3 * c.env;
    this.bounce.intensity = (1 - c.night) * 0.3 * onGround + 0.04;

    // The visible sky: A crossfading into B, each turned so its sun sits on the real sun (night skies keep
    // their own orientation: the Milky Way doesn't need to follow anything).
    const u = this.domeMat.uniforms;
    const rot = (L: Loaded, p: SkyPreset) => p.night >= 0.9 ? 0 : this.rotFor(L, elev > -2 ? sunDir : SkySystem.sunAt(p.start + 0.5).dir);
    if (LA) { u.tSkyA.value = LA.soft ?? LA.tex; u.uRotA.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-rot(LA, A))); }
    if (LB) { u.tSkyB.value = LB.soft ?? LB.tex; u.uRotB.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-rot(LB, B))); }
    // The real stars and Milky Way: out from the end of astronomical-ish twilight (sun 5..15 deg down), under the
    // rain lid gone, a little washed out by the moon.
    const dark = 1 - THREE.MathUtils.smoothstep(elev, -15, -5);
    const starK = dark * THREE.MathUtils.smoothstep(c.night, 0.5, 1) * (1 - this.overcast) * (1 - 0.25 * u.uMoon.value);
    this.stars.update(starK, this.eq, this.moonDir);
    u.uEq.value.copy(this.eq).transpose();
    u.uStars.value = this.stars.mwLuma ? starK : 0;
    u.tMW.value = this.stars.mwLuma; u.tMWc.value = this.stars.mwChroma;
    u.uMix.value = mix;
    // By day the photographed sky is dimmed a little (look.sky): a deeper blue behind the white town, as at sunset.
    // Day only: 0 from the sunset on (pôr do sol, anoitecer and noite keep their own look untouched).
    const dayK = THREE.MathUtils.clamp(1 - c.night / 0.3, 0, 1);
    this.dayK = dayK;
    this.toneK = THREE.MathUtils.clamp(1 - c.night / 0.06, 0, 1);
    const skyG = c.skyGain * THREE.MathUtils.lerp(1, this.look.sky, dayK);
    u.uGain.value = skyG;
    u.uLidGain.value = c.skyGain;
    // Environment light: the sky in charge (swapped halfway through the fade, under the blend).
    const envL = mix < 0.5 ? LA : LB;
    const envP = mix < 0.5 ? A : B;
    if (envL) {
      if (this.envFile !== envP.file) { this.scene.environment = envL.env.texture; this.envFile = envP.file; }
      this.scene.environmentRotation.set(0, rot(envL, envP), 0);
    }
    // By day (only): less sky fill so sun and shade separate like a clear Algarve day (the shade was a flat grey),
    // and a touch more aerial haze down the long streets and over the river.
    this.scene.environmentIntensity = c.env * (1 - this.overcast * 0.45) * THREE.MathUtils.lerp(1, this.look.env, dayK);
    // Fog and haze matched to the horizon of the photographed skies.
    const fogC = (LA && LB ? LA.fog.clone().lerp(LB.fog, mix) : (LA?.fog.clone() ?? new THREE.Color(0.75, 0.8, 0.85))).multiplyScalar(Math.min(1, c.skyGain * 1.6) * THREE.MathUtils.lerp(1, this.look.fog, dayK));
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(fogC); fog.density = this.fogBase = c.fogDensity * THREE.MathUtils.lerp(1, this.look.haze, dayK);
    u.uHaze.value.copy(fogC);
    // By day the presets' exposure blew the whitewash out to flat white (its weathering and plaster grain sat
    // in the top of the tone curve, invisible); a stop-quarter lower keeps the walls white but shows the wear.
    this.renderer.toneMappingExposure = c.exposure * this.exposureMul * THREE.MathUtils.lerp(DAY_EXPOSURE, 1, c.night);
    nightUniforms.uNight.value = c.night; nightUniforms.uDay.value = 1 - c.night * 0.95;
    // Keep the next sky warm.
    if (toB < 1.0) this.prefetch(j);
  }

  /** Jump the clock to the start of the next sky. */
  next(): SkyPreset {
    const n = (this.index + 1) % PRESETS.length;
    void this.apply(n);
    return PRESETS[n];
  }

  /** Keep the shadow box centred on the player (snapped to texels to stop shimmer). */
  follow(target: THREE.Vector3) {
    const texel = 220 / 4096;
    const x = Math.round(target.x / texel) * texel, z = Math.round(target.z / texel) * texel;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x + this.lightDir.x * 350, this.lightDir.y * 350, z + this.lightDir.z * 350);
  }
}

/**
 * Reads a photographed sky (half-float equirect): where its sun is (texture space, before rotation), the sun's
 * colour, and the haze colour just above the horizon (for fog), normalised like the VRSA renderer did.
 */
function analyse(tex: THREE.DataTexture): { sunTex: THREE.Vector3; sunColor: THREE.Color; fog: THREE.Color; px: number; py: number } {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Uint16Array };
  const f = THREE.DataUtils.fromHalfFloat;
  let best = -1, bx = 0, by = 0;
  for (let y = 0; y < h / 2; y += 2) for (let x = 0; x < w; x += 2) {
    const i = (y * w + x) * 4;
    const l = f(data[i]) * 0.2126 + f(data[i + 1]) * 0.7152 + f(data[i + 2]) * 0.0722;
    if (l > best) { best = l; bx = x; by = y; }
  }
  const sun = new THREE.Color(0, 0, 0);
  const R = Math.max(2, Math.round(w / 512));
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const x = (bx + dx + w) % w, y = Math.min(h - 1, Math.max(0, by + dy)), i = (y * w + x) * 4;
    sun.r += f(data[i]); sun.g += f(data[i + 1]); sun.b += f(data[i + 2]);
  }
  const mx = Math.max(sun.r, sun.g, sun.b, 1e-6);
  const sunColor = best > 50 ? new THREE.Color(sun.r / mx, sun.g / mx, sun.b / mx) : new THREE.Color(1, 0.96, 0.9);
  const hz = new THREE.Color(0, 0, 0); let n = 0;
  for (let y = Math.floor(h * 0.44); y < Math.floor(h * 0.49); y++) for (let x = 0; x < w; x += 8) {
    const i = (y * w + x) * 4; hz.r += f(data[i]); hz.g += f(data[i + 1]); hz.b += f(data[i + 2]); n++;
  }
  hz.multiplyScalar(1 / n);
  const fm = Math.max(hz.r, hz.g, hz.b, 1e-6);
  hz.multiplyScalar(Math.min(1, 0.85 / fm) * Math.min(1, fm * 1.2));
  // Row 0 is the top of the image; three samples equirects with v = asin(y)/pi + 0.5 (flipY).
  const u = (bx + 0.5) / w, v = 1 - (by + 0.5) / h;
  const el = (v - 0.5) * Math.PI, az = (u - 0.5) * Math.PI * 2;
  return { sunTex: new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)), sunColor, fog: hz, px: bx, py: by };
}

/**
 * Copy of a sky photo with the sun clipped out (for the environment light), plus the energy that was clipped:
 * the sun's irradiance on a surface facing it, in the same units as the environment (three.js lights).
 * The clip level sits just above the bright sky (1.5x its 99th percentile, at least 6x its median), so the
 * sky's gradient and haze stay; only the disc and its hot core go. Works on a window round the brightest
 * pixel (the sun), so it costs a few ms, not a pass over the whole photo.
 */
// Reused scratch buffers for the per-sky env-map inputs (sun-free copy, 2048-wide upscale): they are only needed
// until the PMREM pass has read them, and allocating ~16-32 MB per sky left garbage that came back as a
// ~300 ms garbage-collection pause about half a minute into the game.
const scratchBufs: Record<string, Uint16Array> = {};
function scratch(name: string, n: number): Uint16Array {
  let b = scratchBufs[name];
  if (!b || b.length < n) b = scratchBufs[name] = new Uint16Array(n);
  return b.length === n ? b : b.subarray(0, n);
}

/** A night photo with its stars and Milky Way blurred away: 128 x 64, a wide Gaussian (wrapping round in azimuth),
 *  so only its sky glow and the town's light on the horizon are left (the real sky is drawn over it). */
function softSky(tex: THREE.DataTexture): THREE.DataTexture {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Uint16Array };
  const f = THREE.DataUtils.fromHalfFloat, toH = THREE.DataUtils.toHalfFloat;
  const W = 128, H = 64, bx = w / W, by = h / H;
  const a = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let v = 0; v < by; v += 2) for (let u = 0; u < bx; u += 2) {
      const i = ((y * by + v) * w + x * bx + u) * 4;
      r += Math.min(f(data[i]), 50); g += Math.min(f(data[i + 1]), 50); b += Math.min(f(data[i + 2]), 50); n++;
    }
    const o = (y * W + x) * 3; a[o] = r / n; a[o + 1] = g / n; a[o + 2] = b / n;
  }
  const R = 3, k: number[] = [];
  for (let i = -3 * R; i <= 3 * R; i++) k.push(Math.exp(-(i * i) / (2 * R * R)));
  const ks = k.reduce((s, v) => s + v, 0), n = 3 * R;
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let s = 0; for (let i = -n; i <= n; i++) s += a[(y * W + ((x + i + W) % W)) * 3 + c] * k[i + n]; t[(y * W + x) * 3 + c] = s / ks;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let s = 0; for (let i = -n; i <= n; i++) s += t[(Math.min(H - 1, Math.max(0, y + i)) * W + x) * 3 + c] * k[i + n]; o[(y * W + x) * 3 + c] = s / ks;
  }
  const out = new Uint16Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { out[i * 4] = toH(o[i * 3]); out[i * 4 + 1] = toH(o[i * 3 + 1]); out[i * 4 + 2] = toH(o[i * 3 + 2]); out[i * 4 + 3] = toH(1); }
  const s = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  s.mapping = tex.mapping; s.colorSpace = tex.colorSpace; s.flipY = tex.flipY;
  s.wrapS = THREE.RepeatWrapping; s.minFilter = THREE.LinearFilter; s.magFilter = THREE.LinearFilter; s.generateMipmaps = false;
  s.needsUpdate = true;
  return s;
}

/** Nearest-neighbour upscale of a half-float equirect to width `W` (integer factor); same texture if already >= W. */
function toWidth(tex: THREE.DataTexture, W: number): THREE.DataTexture {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Uint16Array };
  const k = Math.round(W / w);
  if (w >= W || k < 2) return tex;
  const out = scratch('up', w * k * h * k * 4);
  for (let y = 0; y < h * k; y++) {
    const sy = Math.floor(y / k) * w;
    for (let x = 0; x < w * k; x++) {
      const si = (sy + Math.floor(x / k)) * 4, di = (y * w * k + x) * 4;
      out[di] = data[si]; out[di + 1] = data[si + 1]; out[di + 2] = data[si + 2]; out[di + 3] = data[si + 3];
    }
  }
  const t = new THREE.DataTexture(out, w * k, h * k, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = tex.mapping; t.colorSpace = tex.colorSpace; t.flipY = tex.flipY;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function withoutSun(tex: THREE.DataTexture, sx: number, sy: number): { texture: THREE.DataTexture; sunE: number } {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Uint16Array };
  const f = THREE.DataUtils.fromHalfFloat, toH = THREE.DataUtils.toHalfFloat;
  const lum = (i: number) => f(data[i]) * 0.2126 + f(data[i + 1]) * 0.7152 + f(data[i + 2]) * 0.0722;
  const s: number[] = [];
  for (let y = 0; y < h / 2; y += 4) for (let x = 0; x < w; x += 4) s.push(lum((y * w + x) * 4));
  s.sort((a, b) => a - b);
  const clip = Math.max(s[Math.floor(s.length * 0.99)] * 1.5, s[Math.floor(s.length * 0.5)] * 6, 0.5);
  const out = scratch('sun', data.length); out.set(data);
  const R = Math.round(w / 12);                         // +-15 degrees round the sun
  let sunE = 0;
  for (let y = Math.max(0, sy - R); y <= Math.min(h - 1, sy + R); y++) {
    const el = (0.5 - (y + 0.5) / h) * Math.PI;
    const dOmega = (Math.PI / h) * ((2 * Math.PI) / w) * Math.cos(el);
    for (let dx = -R; dx <= R; dx++) {
      const i = (y * w + ((sx + dx + w) % w)) * 4;
      const l = lum(i);
      if (l <= clip) continue;
      sunE += (l - clip) * dOmega;
      const k = clip / l;
      out[i] = toH(f(data[i]) * k); out[i + 1] = toH(f(data[i + 1]) * k); out[i + 2] = toH(f(data[i + 2]) * k);
    }
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = tex.colorSpace;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.flipY = tex.flipY;
  t.needsUpdate = true;
  return { texture: t, sunE };
}

// Sky and light from real photographed skies (Poly Haven "qwantani" pure-sky HDRIs, one place from dawn
// to night). The HDR lights the scene (PMREM); a 4k tone-mapped JPG is the visible dome, expanded back
// toward linear so the sun blooms. The sun is found in each HDR and the sky is turned so it sits where it
// would over Vila Real (morning over Spain to the east, sunset over the land to the west).
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { nightUniforms } from './lighting';

export interface SkyPreset {
  id: string;
  label: string;
  file: string;
  azimuth: number; // where we want the sun, degrees from north clockwise
  exposure: number;
  sun: number; // directional light intensity
  sunTint: string;
  env: number; // environment (sky light) intensity
  skyGain: number; // brightness of the visible dome
  fog: string;
  fogDensity: number;
  night: number; // 0 day .. 1 night: window lights, lamps
}

export const PRESETS: SkyPreset[] = [
  { id: 'morning', label: 'Manhã', file: 'qwantani_morning', azimuth: 100, exposure: 0.72, sun: 3.4, sunTint: '#ffe0bf', env: 0.85, skyGain: 1.0, fog: '#c7d1da', fogDensity: 0.00045, night: 0 },
  { id: 'midday', label: 'Meio-dia', file: 'qwantani_noon', azimuth: 175, exposure: 0.62, sun: 3.9, sunTint: '#fff4e6', env: 0.9, skyGain: 1.0, fog: '#cbd7e2', fogDensity: 0.0003, night: 0 },
  { id: 'afternoon', label: 'Tarde', file: 'qwantani_afternoon', azimuth: 232, exposure: 0.66, sun: 3.7, sunTint: '#ffeedb', env: 0.85, skyGain: 1.0, fog: '#cad5df', fogDensity: 0.00034, night: 0 },
  { id: 'golden', label: 'Fim de tarde', file: 'qwantani_late_afternoon', azimuth: 255, exposure: 0.78, sun: 3.4, sunTint: '#ffcf96', env: 0.75, skyGain: 1.0, fog: '#d9c7ad', fogDensity: 0.00045, night: 0.1 },
  { id: 'sunset', label: 'Pôr do sol', file: 'qwantani_sunset', azimuth: 285, exposure: 0.95, sun: 2.4, sunTint: '#ff9a5a', env: 0.7, skyGain: 1.0, fog: '#c49b87', fogDensity: 0.0006, night: 0.55 },
  { id: 'dusk', label: 'Anoitecer', file: 'qwantani_dusk_2', azimuth: 290, exposure: 1.0, sun: 0.0, sunTint: '#9aa6d0', env: 0.3, skyGain: 1.0, fog: '#5d6078', fogDensity: 0.0007, night: 0.9 },
  { id: 'night', label: 'Noite', file: 'qwantani_night', azimuth: 140, exposure: 1.0, sun: 0.12, sunTint: '#9fb4e6', env: 0.08, skyGain: 0.6, fog: '#1a2030', fogDensity: 0.0007, night: 1 },
];

interface Loaded { hdr: THREE.DataTexture; env: THREE.WebGLRenderTarget; jpg: THREE.Texture; sunTex: THREE.Vector3 }

export class SkySystem {
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  /** Bounce fill: sunlit pavement and whitewash throw warm light back into the shade. */
  readonly bounce = new THREE.HemisphereLight(0xbfd6ff, 0xe8d2b0, 0.9);
  readonly lightDir = new THREE.Vector3(0.4, 0.8, 0.3).normalize();
  index = 2;
  private pmrem: THREE.PMREMGenerator;
  private cache = new Map<string, Promise<Loaded>>();
  private dome: THREE.Mesh;
  private domeMat: THREE.ShaderMaterial;
  private rotation = 0;
  onChange?: (p: SkyPreset) => void;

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
        tSky: { value: null }, uRot: { value: new THREE.Matrix3() }, uGain: { value: 1 },
        uHaze: { value: new THREE.Color() }, uOver: { value: 0 },
      },
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tSky; uniform mat3 uRot; uniform float uGain; uniform vec3 uHaze; uniform float uOver;
        varying vec3 vDir;
        #include <common>
        void main() {
          vec3 d = normalize(uRot * vDir);
          vec2 uv = vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
          vec3 c = texture2D(tSky, uv).rgb;
          // Lift only the sun disc core so 8-bit JPG gradients don't show compression blocks.
          float l = max(max(c.r, c.g), c.b);
          c *= 1.0 + 4.0 * smoothstep(0.95, 1.0, l);
          c *= uGain;
          // Below the horizon the photo shows a mirror; fade into haze instead.
          float h = smoothstep(-0.02, 0.06, vDir.y);
          c = mix(uHaze, c, h);
          c = mix(c, uHaze, (1.0 - smoothstep(0.0, 0.12, vDir.y)) * 0.55 * h);
          // Rain clouds: a flat grey lid, darker overhead.
          vec3 cloud = mix(vec3(0.42, 0.45, 0.5), vec3(0.62, 0.65, 0.68), 1.0 - smoothstep(0.0, 0.6, vDir.y));
          c = mix(c, cloud * uGain, uOver);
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
  }

  get preset(): SkyPreset { return PRESETS[this.index]; }

  private load(p: SkyPreset): Promise<Loaded> {
    let pr = this.cache.get(p.id);
    if (pr) return pr;
    pr = (async () => {
      const base = `/assets/sky/${p.file}_puresky`;
      const [hdr, jpg] = await Promise.all([
        new HDRLoader().setDataType(THREE.FloatType).loadAsync(`${base}_1k.hdr`),
        new THREE.TextureLoader().loadAsync(`${base}.jpg`),
      ]);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      jpg.colorSpace = THREE.SRGBColorSpace;
      jpg.anisotropy = 4;
      const env = this.pmrem.fromEquirectangular(hdr);
      return { hdr, env, jpg, sunTex: findSun(hdr) };
    })();
    this.cache.set(p.id, pr);
    return pr;
  }

  /** Preload a preset so T is instant. */
  prefetch(i: number) { void this.load(PRESETS[(i + PRESETS.length) % PRESETS.length]); }

  async apply(i: number) {
    this.index = i;
    const p = PRESETS[i];
    const L = await this.load(p);
    if (this.index !== i) return;
    // Turn the sky so its sun points at the wanted azimuth (north = -z, east = +x).
    const a = THREE.MathUtils.degToRad(p.azimuth);
    const thetaDes = Math.atan2(-Math.cos(a), Math.sin(a));
    const thetaCur = Math.atan2(L.sunTex.z, L.sunTex.x);
    this.sunTex.copy(L.sunTex);
    this.rotation = thetaCur - thetaDes;
    const sunWorld = L.sunTex.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation);
    // Dusk/night skies have no usable sun: light from a high moon on the preset azimuth.
    if (p.sun < 0.5) sunWorld.set(Math.sin(a) * 0.5, 0.75, -Math.cos(a) * 0.5).normalize();
    this.lightDir.copy(sunWorld.y < 0.06 ? sunWorld.setY(0.06).normalize() : sunWorld);
    this.sun.color.set(p.sunTint);
    this.sun.intensity = p.sun;
    this.sun.castShadow = p.sun > 0.15;
    this.bounce.intensity = (1 - p.night) * 0.9 * Math.min(1, p.sun / 3) + 0.04;

    this.scene.environment = L.env.texture;
    this.scene.environmentIntensity = p.env;
    this.scene.environmentRotation.set(0, this.rotation, 0);
    this.domeMat.uniforms.tSky.value = L.jpg;
    this.domeMat.uniforms.uRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-this.rotation));
    this.domeMat.uniforms.uGain.value = p.skyGain;
    this.domeMat.uniforms.uHaze.value.set(p.fog);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.set(p.fog); fog.density = p.fogDensity;
    this.renderer.toneMappingExposure = p.exposure;
    nightUniforms.uNight.value = p.night; nightUniforms.uDay.value = 1 - p.night * 0.95;
    this.onChange?.(p);
    this.prefetch(i + 1);
  }

  /** 0 clear .. 1 fully overcast (rain). */
  setOvercast(k: number) {
    this.domeMat.uniforms.uOver.value = k;
    this.scene.environmentIntensity = this.preset.env * (1 - k * 0.45);
  }

  // ---------- continuous day/night (1 game hour = 1 real minute) ----------
  hours = 15.5;
  private sunTex = new THREE.Vector3(0, 1, 0);

  /** Which photographed sky fits an hour of the day. */
  static presetFor(h: number): number {
    if (h >= 6.5 && h < 10) return 0;     // morning
    if (h >= 10 && h < 14) return 1;      // midday
    if (h >= 14 && h < 17.5) return 2;    // afternoon
    if (h >= 17.5 && h < 19.3) return 3;  // golden
    if (h >= 19.3 && h < 20.3) return 4;  // sunset
    if (h >= 20.3 && h < 21.3) return 5;  // dusk
    return 6;                             // night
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

  /** Advance time; swaps the photographed sky at boundaries, moves sun light and sky every frame. */
  tick(dt: number, scale = 1 / 60) {
    this.hours = (this.hours + dt * scale) % 24;
    const want = SkySystem.presetFor(this.hours);
    if (want !== this.index) { this.index = want; void this.apply(want); }
    const { dir, elev } = SkySystem.sunAt(this.hours);
    const p = this.preset;
    if (elev > 1) {
      this.lightDir.copy(dir.y < 0.06 ? dir.clone().setY(0.06).normalize() : dir);
      const k = THREE.MathUtils.smoothstep(elev, 1, 14);
      this.sun.intensity = Math.max(p.sun * k, 0.05);
      this.sun.castShadow = true;
      // Turn the photographed sky so its sun tracks the real one.
      const thetaDes = Math.atan2(dir.z, dir.x);
      const thetaCur = Math.atan2(this.sunTex.z, this.sunTex.x);
      this.rotation = thetaCur - thetaDes;
      this.scene.environmentRotation.set(0, this.rotation, 0);
      this.domeMat.uniforms.uRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-this.rotation));
    }
  }

  /** Jump the clock to the start of the next sky. */
  next(): SkyPreset {
    const starts = [6.5, 10, 14, 17.5, 19.3, 20.3, 21.3];
    const n = (this.index + 1) % PRESETS.length;
    this.hours = starts[n] + 0.01;
    this.index = n; void this.apply(n);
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

/** Brightest region of an equirect HDR as a direction (texture space, before rotation). */
function findSun(tex: THREE.DataTexture): THREE.Vector3 {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Float32Array };
  let best = -1, bx = 0, by = 0;
  for (let y = 0; y < h / 2; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const l = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
    if (l > best) { best = l; bx = x; by = y; }
  }
  // Row 0 is the top of the image; three samples equirects with v = asin(y)/pi + 0.5 (flipY).
  const u = (bx + 0.5) / w, v = 1 - (by + 0.5) / h;
  const el = (v - 0.5) * Math.PI, az = (u - 0.5) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
}

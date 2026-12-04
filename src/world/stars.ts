// The real night sky over Vila Real: the stars of the Yale Bright Star Catalogue as sharp points at screen
// resolution (true colours from B-V, brightness from magnitude, a faint twinkle low down) and the Milky Way from
// NASA's Deep Star Maps (luminance at 8k, colour at 1k), both turned with the sidereal time for 37.19 N 7.42 W, so
// the summer sky rises in the east and wheels round the pole star over the night. Baked by tools/bake-stars.mjs.
import * as THREE from 'three';

const LAT = THREE.MathUtils.degToRad(37.19);
const LON_H = -7.42 / 15;   // longitude in hours (west)
/** The game's calendar day (the sun's declination in sky.ts is ~18 N: late July), at 00:00 UTC. */
const DAY0 = Date.UTC(2026, 6, 24);
/** Milky Way bake: the texture's lowest declination (deg) and its luminance range (bake-stars' mw_meta.json). */
export const MW_DEC_MIN = -56;
/** The Moon's radius on the sky (radians): ~4x the real 0.26 deg, as games draw it, so its face reads. */
export const MOON_R = 0.0175;

/**
 * World direction <- equatorial (J2000 unit vector: x to RA 0h, z to the north celestial pole) at local clock hour h
 * (Portuguese summer time, UTC+1). World: x east, y up, z south (as sky.ts's sunAt).
 */
/** Days since J2000.0 at local clock hour h of the game's day (Portuguese summer time, UTC+1). The game's day
 *  turns over at noon, not midnight: one night is one night (the Moon would jump 12 deg at 00:00 otherwise). */
function daysJ2000(h: number) {
  const hh = (((h % 24) + 24) % 24) < 12 ? (((h % 24) + 24) % 24) + 24 : ((h % 24) + 24) % 24;
  return (DAY0 + (hh - 1) * 3600e3 - Date.UTC(2000, 0, 1, 12)) / 86400e3;
}

/**
 * Where the Moon is at local clock hour h of the game's day: an equatorial unit vector (as eqToWorld takes), from the
 * Astronomical Almanac's low-precision lunar series (good to ~0.3 deg; no parallax).
 */
export function moonEq(h: number, out = new THREE.Vector3()): THREE.Vector3 {
  const T = daysJ2000(h) / 36525, r = Math.PI / 180, s = (a: number) => Math.sin(a * r);
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T)
    + 0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T);
  const bet = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  const e = 23.439 * r, l = lam * r, b = bet * r;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b);
  return out.set(x, Math.cos(e) * y - Math.sin(e) * z, Math.sin(e) * y + Math.cos(e) * z);
}

export function eqToWorld(h: number, out = new THREE.Matrix3()): THREE.Matrix3 {
  const days = daysJ2000(h);
  const gmst = 18.697374558 + 24.06570982441908 * days;
  const lst = (((gmst + LON_H) % 24) + 24) % 24 * (Math.PI / 12);
  const cl = Math.cos(lst), sl = Math.sin(lst), ca = Math.cos(LAT), sa = Math.sin(LAT);
  // hour-angle frame (Rz(-lst)), then (a, b, c) -> world (b, ca a + sa c, sa a - ca c)
  const Rz = new THREE.Matrix3().set(cl, sl, 0, -sl, cl, 0, 0, 0, 1);
  const Lh = new THREE.Matrix3().set(0, 1, 0, ca, 0, sa, sa, 0, -ca);
  return out.multiplyMatrices(Lh, Rz);
}

/** Star colour from B-V: temperature (Ballesteros 2012), then a blackbody's sRGB (linear), kept mostly white. */
function bvColour(bv: number): THREE.Color {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const t = T / 100;
  let r: number, g: number, b: number;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  const c = new THREE.Color().setRGB(THREE.MathUtils.clamp(r, 0, 255) / 255, THREE.MathUtils.clamp(g, 0, 255) / 255, THREE.MathUtils.clamp(b, 0, 255) / 255, THREE.SRGBColorSpace);
  // the eye sees star colours faintly: 45% of the way from white
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return new THREE.Color(1, 1, 1).lerp(c.multiplyScalar(1 / Math.max(l, 1e-3)), 0.45);
}

export class StarField {
  readonly points: THREE.Points;
  readonly mat: THREE.ShaderMaterial;
  /** The Milky Way: luminance (8k, sqrt-encoded) and colour/luminance (1k, x0.5); null until loaded. */
  mwLuma: THREE.Texture | null = null;
  mwChroma: THREE.Texture | null = null;
  private loading = false;
  private size = new THREE.Vector2();

  constructor(scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uRot: { value: new THREE.Matrix3() }, uK: { value: 0 }, uPx: { value: 1 }, uT: { value: 0 }, uLim: { value: 6.2 }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) } },
      vertexShader: /* glsl */`
        uniform mat3 uRot; uniform float uK; uniform float uPx; uniform float uT; uniform float uLim; uniform vec3 uMoonDir;
        attribute vec3 aCol; attribute float aMag;
        varying vec3 vCol;
        void main() {
          vec3 d = uRot * position;
          // low down the air dims them (and the town's glow): the limiting magnitude falls toward the horizon
          float up = smoothstep(-0.02, 0.45, d.y);
          float lim = mix(1.5, uLim, up);
          float vis = clamp(lim - aMag, 0.0, 1.0);
          if (dot(d, uMoonDir) > ${Math.cos(MOON_R * 1.04).toFixed(7)}) vis = 0.0;   // behind the Moon (sky.ts)
          float flux = pow(10.0, -0.4 * (aMag - 1.0));
          // scintillation: a few per cent overhead, more near the horizon, each star on its own beat
          float h = fract(sin(dot(position.xy, vec2(12.9898, 78.233))) * 43758.5453);
          float tw = 1.0 + (0.06 + 0.3 * (1.0 - up)) * sin(uT * (6.0 + 9.0 * h) + h * 40.0);
          vCol = aCol * pow(flux, 0.8) * 3.0 * vis * tw * uK;
          vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + d * 90.0, 1.0);
          gl_Position = p.xyww;
          gl_PointSize = uPx * clamp(2.4 + 0.7 * (3.0 - aMag), 2.2, 6.5);
          if (vis <= 0.0 || uK <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vCol;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          float a = exp(-dot(q, q) * 4.5);   // the star's blur spot (seeing), a few pixels across
          gl_FragColor = vec4(vCol * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = -999;   // right after the sky dome
    this.points.visible = false;
    scene.add(this.points);
    void this.loadStars();
  }

  private async loadStars() {
    const buf = await (await fetch('/assets/sky/stars.bin')).arrayBuffer();
    const f = new Float32Array(buf), n = f.length / 4;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const ra = f[i * 4], dec = f[i * 4 + 1];
      pos[i * 3] = Math.cos(dec) * Math.cos(ra); pos[i * 3 + 1] = Math.cos(dec) * Math.sin(ra); pos[i * 3 + 2] = Math.sin(dec);
      const c = bvColour(f[i * 4 + 3]);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      mag[i] = f[i * 4 + 2];
    }
    const g = this.points.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1));
  }

  /** Load the Milky Way (8k + 1k images, decoded off the main thread); call once the game is up. */
  async loadMilkyWay() {
    if (this.loading) return;
    this.loading = true;
    const L = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none' });
    const tex = async (url: string, red: boolean) => {
      const bmp = await L.loadAsync(url);
      const t = new THREE.Texture(bmp as unknown as HTMLImageElement);
      t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
      t.anisotropy = 4;
      if (red) t.format = THREE.RedFormat;
      t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      this.renderer.initTexture(t);
      return t;
    };
    this.mwChroma = await tex('/assets/sky/milkyway_chroma.jpg', false);
    this.mwLuma = await tex('/assets/sky/milkyway_8k.jpg', true);
  }

  /** k: 0 hidden .. 1 a full dark sky; rot: equatorial -> world; moon: where the Moon is (the stars it covers hide). */
  update(k: number, rot: THREE.Matrix3, moon?: THREE.Vector3) {
    this.points.visible = k > 0.002;
    if (!this.points.visible) return;
    const u = this.mat.uniforms;
    u.uK.value = k; u.uRot.value.copy(rot); u.uT.value = performance.now() / 1000;
    if (moon) u.uMoonDir.value.copy(moon);
    this.renderer.getDrawingBufferSize(this.size);
    u.uPx.value = Math.max(0.75, this.size.y / 1080);
  }
}

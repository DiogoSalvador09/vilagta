// What the vegetation needs to know about the ground and the people around the player, as two small textures
// that follow the player (shared by the grass blades and the bushes):
//  - surface height (tVegH): the walkable ground seen from straight above (terrain, raised sidewalk slabs and
//    kerbs), 256² over 80 m. Grass stands on a roundabout island's raised lawn instead of poking up through a
//    sidewalk slab or hanging under it. Re-rendered when the player has moved ~10 m. 16-bit fixed point in RG,
//    A = 1 where a surface was drawn (no surface = no grass).
//  - trample (tTrample): a push field, 128² over 32 m: feet, wheels and car bodies press the grass down and the
//    bushes aside, and it springs back over a few seconds. Ping-pong render targets scrolled with the player.
import * as THREE from 'three';
import type { GroundMasks } from '../ground/masks';

export const HEIGHT_SIZE = 80, HEIGHT_RES = 256;
export const TRAMPLE_SIZE = 32, TRAMPLE_RES = 128;
const MAX_STAMPS = 16;

export const vegUniforms = {
  tVegH: { value: null as THREE.Texture | null },
  /** minx, minz, size (m), texels */
  uVegHBox: { value: new THREE.Vector4(0, 0, HEIGHT_SIZE, HEIGHT_RES) },
  tTrample: { value: null as THREE.Texture | null },
  /** minx, minz, size (m), texels */
  uTrampleBox: { value: new THREE.Vector4(-1e5, -1e5, TRAMPLE_SIZE, TRAMPLE_RES) },
};

/** GLSL for vertex shaders that read the two maps (needs the uniforms above). */
export const VEG_VERT = /* glsl */ `
uniform sampler2D tVegH; uniform vec4 uVegHBox;
uniform sampler2D tTrample; uniform vec4 uTrampleBox;
float vegDec(vec4 c) { return (floor(c.r * 255.0 + 0.5) * 256.0 + floor(c.g * 255.0 + 0.5)) / 65535.0 * 256.0 - 50.0; }
/** Walkable surface height at xz (bilinear); ok = 0 where the map has no surface or xz is off the map. */
float vegHeight(vec2 xz, out float ok) {
  vec2 t = vec2((xz.x - uVegHBox.x) / uVegHBox.z, 1.0 - (xz.y - uVegHBox.y) / uVegHBox.z) * uVegHBox.w - 0.5;
  float N = uVegHBox.w - 1.0;
  ok = step(0.0, t.x) * step(0.0, t.y) * step(t.x, N - 1.0) * step(t.y, N - 1.0);
  ivec2 i = ivec2(clamp(floor(t), vec2(0.0), vec2(N - 1.0)));
  vec2 f = clamp(t - vec2(i), 0.0, 1.0);
  vec4 a = texelFetch(tVegH, i, 0), b = texelFetch(tVegH, i + ivec2(1, 0), 0);
  vec4 c = texelFetch(tVegH, i + ivec2(0, 1), 0), d = texelFetch(tVegH, i + ivec2(1, 1), 0);
  ok *= step(0.5, min(min(a.a, b.a), min(c.a, d.a)));
  return mix(mix(vegDec(a), vegDec(b), f.x), mix(vegDec(c), vegDec(d), f.x), f.y);
}
/** Push vector at xz: direction the vegetation is pressed, length 0..1 (1 = flat). */
vec2 vegTrample(vec2 xz) {
  vec2 uv = (xz - uTrampleBox.xy) / uTrampleBox.z;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return vec2(0.0);
  vec2 e = smoothstep(0.0, 0.08, uv) * (1.0 - smoothstep(0.92, 1.0, uv));
  return textureLod(tTrample, uv, 0.0).rg * e.x * e.y;
}
`;

/** Something pressing on the vegetation: a disc (foot, wheel) or an oriented box (a car body). */
export interface Stamp {
  x: number; z: number;
  /** disc radius, or the box's half width */
  r: number;
  /** box half length (0 = disc) */
  hl?: number;
  /** 0..1 how hard it presses */
  s: number;
  /** disc: movement direction × 0..1; box: forward unit vector × sign of travel */
  dx?: number; dz?: number;
}

export class VegInteract {
  private hRT: THREE.WebGLRenderTarget;
  private hScene = new THREE.Scene();
  private hCam: THREE.OrthographicCamera;
  private hCentre = new THREE.Vector2(1e9, 1e9);
  private tRT: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private tIdx = 0;
  private tQuad: THREE.Mesh;
  private tMat: THREE.ShaderMaterial;
  private tCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private tOrigin = new THREE.Vector2(1e9, 1e9);
  private tScene = new THREE.Scene();
  private first = true;

  constructor(private renderer: THREE.WebGLRenderer, surfaces: { terrain: THREE.Object3D; raised: THREE.Object3D[] }, masks: GroundMasks) {
    // ---- surface height map
    this.hRT = new THREE.WebGLRenderTarget(HEIGHT_RES, HEIGHT_RES, {
      type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
    });
    this.hRT.texture.colorSpace = THREE.NoColorSpace;
    const b = masks.box;
    const hMat = (sink: boolean) => new THREE.ShaderMaterial({
      uniforms: { tMaskB: { value: masks.maskB }, uGBox: { value: new THREE.Vector4(b.minx, b.minz, b.maxx - b.minx, b.maxz - b.minz) } },
      vertexShader: /* glsl */ `
uniform sampler2D tMaskB; uniform vec4 uGBox;
varying float vY;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  ${sink ? `// the near ground sinks a little under the asphalt (ground.ts): follow it
  float sd = (textureLod(tMaskB, (wp.xz - uGBox.xy) / uGBox.zw, 0.0).g * 255.0 - 128.0) / 16.0;
  wp.y -= 0.14 * (1.0 - smoothstep(-0.8, 0.3, sd));` : ''}
  vY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
      fragmentShader: /* glsl */ `
varying float vY;
void main() {
  float v = clamp((vY + 50.0) / 256.0, 0.0, 1.0) * 65535.0;
  float hi = floor(v / 256.0), lo = floor(v - hi * 256.0);
  gl_FragColor = vec4(hi / 255.0, lo / 255.0, 0.0, 1.0);
}`,
      side: THREE.DoubleSide,
    });
    const terrainMat = hMat(true), raisedMat = hMat(false);
    surfaces.terrain.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { const p = new THREE.Mesh(m.geometry, terrainMat); p.matrixAutoUpdate = false; p.matrix.copy(m.matrixWorld); this.hScene.add(p); }
    });
    for (const r of surfaces.raised) r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { const p = new THREE.Mesh(m.geometry, raisedMat); p.matrixAutoUpdate = false; p.matrix.copy(m.matrixWorld); p.frustumCulled = false; this.hScene.add(p); }
    });
    const H = HEIGHT_SIZE / 2;
    // Looking straight down with screen-up = -z: texel column = +x, texel row 0 = the box's max z.
    this.hCam = new THREE.OrthographicCamera(-H, H, H, -H, 1, 900);
    this.hCam.up.set(0, 0, -1);
    vegUniforms.tVegH.value = this.hRT.texture;

    // ---- trample field
    const mk = () => new THREE.WebGLRenderTarget(TRAMPLE_RES, TRAMPLE_RES, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    this.tRT = [mk(), mk()];
    this.tMat = new THREE.ShaderMaterial({
      uniforms: {
        tPrev: { value: null }, uShift: { value: new THREE.Vector2() }, uDecay: { value: 1 },
        uBox: { value: new THREE.Vector4(0, 0, TRAMPLE_SIZE, TRAMPLE_RES) },
        uA: { value: Array.from({ length: MAX_STAMPS }, () => new THREE.Vector4()) },
        uB: { value: Array.from({ length: MAX_STAMPS }, () => new THREE.Vector4()) },
        uN: { value: 0 }, uClear: { value: 1 },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
uniform sampler2D tPrev; uniform vec2 uShift; uniform float uDecay; uniform vec4 uBox; uniform float uClear;
uniform vec4 uA[${MAX_STAMPS}]; uniform vec4 uB[${MAX_STAMPS}]; uniform int uN;
varying vec2 vUv;
void main() {
  vec2 puv = vUv + uShift;
  vec2 P = vec2(0.0);
  if (uClear < 0.5 && puv.x > 0.0 && puv.y > 0.0 && puv.x < 1.0 && puv.y < 1.0) P = texture2D(tPrev, puv).rg * uDecay;
  vec2 w = uBox.xy + vUv * uBox.z;
  for (int i = 0; i < ${MAX_STAMPS}; i++) {
    if (i >= uN) break;
    vec4 A = uA[i], B = uB[i];      // A = (x, z, r, strength), B = (dir x, dir z, half length, 0)
    vec2 d = w - A.xy;
    vec2 push; float k;
    if (B.z <= 0.0) {
      float L = length(d);
      k = (1.0 - smoothstep(A.z * 0.45, A.z, L)) * A.w;
      push = (L > 1e-3 ? d / L : vec2(0.0)) + B.xy * 0.7;
      float pl = length(push);
      push = pl > 1e-3 ? push / pl : vec2(0.0);
    } else {
      vec2 f = B.xy, r = vec2(-f.y, f.x);
      vec2 q = vec2(dot(d, r), dot(d, f));
      vec2 e = abs(q) - vec2(A.z, B.z);
      float o = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
      k = (1.0 - smoothstep(-0.25, 0.2, o)) * A.w;
      push = normalize(f + r * sign(q.x) * 0.35);
    }
    vec2 Ps = push * k;
    if (dot(Ps, Ps) > dot(P, P)) P = mix(P, Ps, 0.35 + 0.65 * k);
  }
  gl_FragColor = vec4(P, 0.0, 1.0);
}`,
      depthTest: false, depthWrite: false,
    });
    this.tQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.tMat);
    this.tQuad.frustumCulled = false;
    this.tScene.add(this.tQuad);
    vegUniforms.tTrample.value = this.tRT[0].texture;
  }

  /** Call once per frame before the scene is drawn: the height map follows the camera, the trample field the player. */
  update(dt: number, view: THREE.Vector3, centre: THREE.Vector3, stamps: Stamp[]) {
    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const prevAuto = r.autoClear;
    const prevColor = r.getClearColor(new THREE.Color()), prevAlpha = r.getClearAlpha();
    r.autoClear = true;
    r.setClearColor(0x000000, 0);

    // surface height: re-centre (on a 4 m grid) once the camera has moved 10 m
    // (skipped while the camera is high above the player, e.g. flying: grass is only drawn within ~34 m of the
    // camera, and each re-centre redraws every sidewalk/kerb mesh in town: 12x a second at fly speed)
    const camHigh = view.y - centre.y > 45;
    if (!camHigh && (Math.abs(view.x - this.hCentre.x) > 10 || Math.abs(view.z - this.hCentre.y) > 10)) {
      this.hCentre.set(Math.round(view.x / 4) * 4, Math.round(view.z / 4) * 4);
      this.hCam.position.set(this.hCentre.x, 600, this.hCentre.y);
      this.hCam.lookAt(this.hCentre.x, 0, this.hCentre.y);
      this.hCam.updateMatrixWorld();
      r.setRenderTarget(this.hRT);
      r.render(this.hScene, this.hCam);
      vegUniforms.uVegHBox.value.set(this.hCentre.x - HEIGHT_SIZE / 2, this.hCentre.y - HEIGHT_SIZE / 2, HEIGHT_SIZE, HEIGHT_RES);
    }

    // trample: scroll in whole texels with the player, decay, stamp
    const px = TRAMPLE_SIZE / TRAMPLE_RES;
    const ox = Math.round((centre.x - TRAMPLE_SIZE / 2) / px) * px, oz = Math.round((centre.z - TRAMPLE_SIZE / 2) / px) * px;
    const u = this.tMat.uniforms;
    const far = Math.abs(ox - this.tOrigin.x) > TRAMPLE_SIZE || Math.abs(oz - this.tOrigin.y) > TRAMPLE_SIZE;
    u.uClear.value = this.first || far ? 1 : 0;
    u.uShift.value.set((ox - this.tOrigin.x) / TRAMPLE_SIZE, (oz - this.tOrigin.y) / TRAMPLE_SIZE);
    u.uDecay.value = Math.exp(-dt / 2.6);    // springs back over a few seconds
    u.uBox.value.set(ox, oz, TRAMPLE_SIZE, TRAMPLE_RES);
    let n = 0;
    for (const s of stamps) {
      if (n >= MAX_STAMPS) break;
      if (Math.abs(s.x - centre.x) > TRAMPLE_SIZE / 2 + 3 || Math.abs(s.z - centre.z) > TRAMPLE_SIZE / 2 + 3) continue;
      (u.uA.value as THREE.Vector4[])[n].set(s.x, s.z, s.r, s.s);
      (u.uB.value as THREE.Vector4[])[n].set(s.dx ?? 0, s.dz ?? 0, s.hl ?? 0, 0);
      n++;
    }
    u.uN.value = n;
    const src = this.tRT[this.tIdx], dst = this.tRT[1 - this.tIdx];
    u.tPrev.value = src.texture;
    r.setRenderTarget(dst);
    r.render(this.tScene, this.tCam);
    this.tIdx = 1 - this.tIdx;
    this.tOrigin.set(ox, oz);
    vegUniforms.tTrample.value = dst.texture;
    vegUniforms.uTrampleBox.value.set(ox, oz, TRAMPLE_SIZE, TRAMPLE_RES);
    this.first = false;

    r.setRenderTarget(prevTarget);
    r.autoClear = prevAuto;
    r.setClearColor(prevColor, prevAlpha);
  }

  /** Test hook: the push vector at (x, z), read back from the GPU (null = off the field). */
  trampleAt(x: number, z: number): [number, number] | null {
    const b = vegUniforms.uTrampleBox.value;
    const col = Math.floor((x - b.x) / b.z * b.w), row = Math.floor((z - b.y) / b.z * b.w);
    if (col < 0 || row < 0 || col >= b.w || row >= b.w) return null;
    const px = new Uint16Array(4);
    this.renderer.readRenderTargetPixels(this.tRT[this.tIdx], col, row, 1, 1, px);   // the latest field
    return [THREE.DataUtils.fromHalfFloat(px[0]), THREE.DataUtils.fromHalfFloat(px[1])];
  }

  /** Test hook: the surface height the grass sees at (x, z), read back from the GPU (null = no surface). */
  heightAt(x: number, z: number): number | null {
    const b = vegUniforms.uVegHBox.value;
    const col = Math.floor((x - b.x) / b.z * b.w), row = Math.floor((1 - (z - b.y) / b.z) * b.w);
    if (col < 0 || row < 0 || col >= b.w || row >= b.w) return null;
    const px = new Uint8Array(4);
    this.renderer.readRenderTargetPixels(this.hRT, col, row, 1, 1, px);
    if (px[3] < 128) return null;
    return ((px[0] * 256 + px[1]) / 65535) * 256 - 50;
  }
}

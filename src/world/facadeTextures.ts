// Photo-scanned facade materials (Poly Haven, CC0), baked by tools/bake-facade-textures.mjs and packed here into
// ONE texture array: the facade shader is at the 16 texture-unit limit, so every material rides in a single unit.
// Each layer (1024^2, linear): R = luminance detail (0.5 = the scan's mean: colour = building colour x 2R),
// G, B = normal x, y (OpenGL), A = roughness.
import * as THREE from 'three';

/** Layer order (see the bake tool for what each scan is). */
export const FACADE_LAYERS = ['plaster', 'weathered', 'peel', 'stone', 'render', 'interior0', 'interior1'] as const;
/** The shop-interior atlas layers (tools/bake-shop-interiors.mjs): plain sRGB colour, 4 x 4 tiles of 256 px each
 *  (index = (layer - INTERIOR_LAYER0) * 16 + tile); the shader linearises them. Kind -> tiles in interiors.json. */
export const INTERIOR_LAYER0 = 5;
const SIZE = 1024;

/** A flat, neutral stand-in until the scans are in (detail 1, flat normal, roughness 0.85). */
function neutral(): THREE.DataArrayTexture {
  const n = FACADE_LAYERS.length, d = new Uint8Array(4 * 4 * 4 * n);
  for (let i = 0; i < d.length; i += 4) { d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 217; }
  const t = new THREE.DataArrayTexture(d, 4, 4, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

export const facadeTex = { value: neutral() as THREE.DataArrayTexture };

async function pixels(url: string): Promise<Uint8ClampedArray> {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = new OffscreenCanvas(SIZE, SIZE);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, SIZE, SIZE);
  bmp.close();
  return g.getImageData(0, 0, SIZE, SIZE).data;
}

let loading: Promise<void> | null = null;
/** Starts (once) loading the scans; resolves when they are on the uniform (or, if a file can't be had, never
 *  blocks: the walls keep the neutral stand-in). */
export function loadFacadeTextures(anisotropy = 8): Promise<void> {
  return (loading ??= (async () => {
    const n = FACADE_LAYERS.length, px = SIZE * SIZE;
    const data = new Uint8Array(px * 4 * n);
    try {
      await Promise.all(FACADE_LAYERS.map(async (key, L) => {
        if (key.startsWith('interior')) {
          const c = await pixels(`/assets/textures/facade/${key}.jpg`);
          data.set(c, L * px * 4);
          return;
        }
        const [d, nm] = await Promise.all([pixels(`/assets/textures/facade/${key}_d.jpg`), pixels(`/assets/textures/facade/${key}_n.jpg`)]);
        const o = L * px * 4;
        for (let i = 0; i < px; i++) {
          const j = i * 4;
          data[o + j] = d[j]; data[o + j + 1] = nm[j]; data[o + j + 2] = nm[j + 1]; data[o + j + 3] = nm[j + 2];
        }
      }));
    } catch (e) { console.warn('facade textures:', e); return; }
    const t = new THREE.DataArrayTexture(data, SIZE, SIZE, n);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = anisotropy;
    t.needsUpdate = true;
    const old = facadeTex.value;
    facadeTex.value = t;
    old.dispose();
  })());
}

/**
 * Shared GLSL. fxSample: one scan at uv (tiles), with explicit gradients (so it can sit in branches). The normal is
 * fetched with an isotropic footprint as wide as the worst axis: at grazing angles and with distance it melts into
 * the mip average instead of sparkling. Returns detail (x2 = around 1), normal xy (-1..1), roughness.
 */
export const FACADE_TEX_GLSL = /* glsl */ `
uniform highp sampler2DArray tFacade;
struct Fx { float d; vec2 n; float r; };
Fx fxSample(vec2 uv, float layer, vec2 gx, vec2 gy) {
  vec4 c = textureGrad(tFacade, vec3(uv, layer), gx, gy);
  float g = max(length(gx), length(gy)) * 1.4;
  vec4 m = textureGrad(tFacade, vec3(uv, layer), vec2(g, 0.0), vec2(0.0, g));
  Fx f; f.d = c.r * 2.0; f.n = m.gb * 2.0 - 1.0; f.r = mix(m.a, c.a, 0.5);
  // texels per pixel (1024 a tile): the relief is kept in full up close and eased off as it shrinks under a pixel
  // (the mip average carries the broad undulation; what is left of the fine grain would only flicker)
  float tpp = g * 1024.0;
  f.n *= mix(1.0, 0.55, smoothstep(2.0, 16.0, tpp));
  return f;
}
`;

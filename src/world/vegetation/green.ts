// Where the vegetation on the ground really is, baked from the 2023 DGT aerial + infrared by
// tools/bake-green.mjs into public/world/green.png: 1 m/px over the near box (the grid of ortho.jpg and the
// ground masks), row 0 = the box's minz.
//   R = lawn signed distance, 128 + 32 d (d in metres, negative inside a lawn)
//   G = lawn lushness 0..1 in and within ~1 m of lawns; tree-crown cover elsewhere
//   B = shrub cover (undergrowth the photo sees between the crowns)
// The ground shader paints the lawns from it, the grass blades and the shrubs are placed from it, and the
// placement tests check it against the game's own roads, buildings, water and sidewalks.
import * as THREE from 'three';
import type { Box } from '../data';

export interface GreenMap {
  /** RGBA8, linear data, mipmapped (the ground shader reads it at every distance). */
  tex: THREE.DataTexture;
  data: Uint8Array;
  w: number; h: number; box: Box;
  /** Lawn signed distance in metres (< 0 inside a lawn), bilinear. 4 = far from any lawn. */
  lawn(x: number, z: number): number;
  /** Lushness (near lawns) or crown cover (elsewhere), 0..1. */
  g(x: number, z: number): number;
  /** Shrub cover 0..1. */
  shrub(x: number, z: number): number;
}

/**
 * Takes a hard surface the photo saw as lawn out of the map (a running track, courts, a stand): within `margin`
 * metres of it there is no lawn paint, no grass card and no shrub. `sd` is the surface's signed distance
 * (metres, < 0 inside), `bounds` its world box. Call before buildGrass (it lists the lawn tiles once).
 */
export function carveGreen(green: GreenMap, bounds: Box, sd: (x: number, z: number) => number, margin = 0.5): void {
  const { data, w, h, box } = green, pad = margin + 4;
  const x0 = Math.max(0, Math.floor(bounds.minx - pad - box.minx)), x1 = Math.min(w - 1, Math.ceil(bounds.maxx + pad - box.minx));
  const z0 = Math.max(0, Math.floor(bounds.minz - pad - box.minz)), z1 = Math.min(h - 1, Math.ceil(bounds.maxz + pad - box.minz));
  let n = 0;
  for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
    const d = sd(box.minx + ix + 0.5, box.minz + iz + 0.5) - margin;   // distance to the surface grown by the margin
    if (d >= 4) continue;                                             // past the lawn SDF's range
    const i = (iz * w + ix) * 4;
    const v = Math.min(255, Math.round(128 - 32 * d));                // lawn minus surface: max(lawn sd, -d)
    if (data[i] < v) { data[i] = v; n++; }
    if (d < 0) data[i + 2] = 0;
  }
  if (n) green.tex.needsUpdate = true;
}

export async function loadGreen(box: Box, anisotropy: number): Promise<GreenMap | null> {
  let data: Uint8Array, w: number, h: number;
  try {
    const res = await fetch('/world/green.png');
    if (!res.ok) throw new Error(`green.png ${res.status}`);
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    w = bmp.width; h = bmp.height;
    const cv = new OffscreenCanvas(w, h);
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(bmp, 0, 0);
    bmp.close();
    data = new Uint8Array(g.getImageData(0, 0, w, h).data.buffer);
  } catch (e) {
    console.warn('[green] no vegetation map, lawns and grass off', e);
    return null;
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = anisotropy;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  const bil = (ch: number, x: number, z: number, outside: number) => {
    const fx = x - box.minx - 0.5, fz = z - box.minz - 0.5;
    if (fx < 0 || fz < 0 || fx >= w - 1 || fz >= h - 1) return outside;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const i = (iz * w + ix) * 4 + ch;
    const a = data[i], b = data[i + 4], c = data[i + w * 4], d = data[i + w * 4 + 4];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  };
  return {
    tex, data, w, h, box,
    lawn: (x, z) => (bil(0, x, z, 255) - 128) / 32,
    g: (x, z) => bil(1, x, z, 0) / 255,
    shrub: (x, z) => bil(2, x, z, 0) / 255,
  };
}

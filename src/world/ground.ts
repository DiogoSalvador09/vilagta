// Ground: a painted "surface map" (what each square metre is: pavement, park, pitch, riverbed...)
// and a height grid that drops the Guadiana and the marina below the quays.
import * as THREE from 'three';
import type { Box, World } from './data';
import { WATER_CUTS } from './data';
import { buildMasks, paintClasses, type GroundMasks } from './ground/masks';
import { CALCADA, GROUND_SURFACE, patchStandard } from './ground/glsl';
import { loadGroundDetail } from './ground/detail';
import { loadGreen, type GreenMap } from './vegetation/green';

/** River/marina surface: ~0.3 m altitude, i.e. game y = 0.3 - 3.7 (the praça is y = 0). */
export const WATER_LEVEL = -3.4;
const CUT_Y = 0.6;   // the raised ground of WATER_CUTS, a little under the N122 by the Rotunda Norte
const BED_DEPTH = WATER_LEVEL - 1.7;

export const SURFACE_COLOURS: Record<string, string> = {
  base: '#a39a6e',
  pavement: '#b8b1a1',
  calcada: '#d6cebd',
  park: '#76904c',
  pitch: '#4d8a3b',
  court: '#b5653f',
  track: '#b3563c',
  parking: '#5a5a5d',
  industrial: '#a19b90',
  field: '#b2a46a',
  forest: '#5f6b3d',
  scrub: '#7f8150',
  marsh: '#6e7a56',
  mud: '#857a60',
  sand: '#e0d0a0',
  water: '#34433f',
  pool: '#4fb3c9',
  cycleway: '#a4554b',
  cyclegreen: '#4e7a4a',   // the EN122's salt-marsh cycle lane (Street View: green paint)
  median: '#6f6446',   // planted medians (soil, shrubs) between twin carriageways
  dirt: '#b5a27a',
  lot: '#b2a58f',   // unpaved car park (sand / compacted earth)
  shoulder: '#9d927a',
};

const COLOUR_STYLE = (cls: string): string | null => {
  switch (cls) {
    case 'halo': case 'verge': return SURFACE_COLOURS.pavement;
    case 'plaza': case 'promenade': case 'pedestrian': case 'footway': return SURFACE_COLOURS.calcada;
    default: return SURFACE_COLOURS[cls] ?? null;
  }
};

/** Paints the surface map (class colours) into a canvas covering `box` at `mpp` metres per pixel. */
export function paintSurface(world: World, box: Box, mpp: number, detail: boolean): HTMLCanvasElement {
  return paintClasses(world, box, mpp, COLOUR_STYLE, detail);
}

/** Builds the ground masks (calçada/grass/photo/asphalt weights, road SDF) for the near box. */
export function groundMasks(world: World, box: Box, anisotropy: number): GroundMasks {
  return buildMasks(world, box, COLOUR_STYLE, anisotropy);
}

/** VRSA calçada stones (Poly Haven, CC0): colour + OpenGL normal, tiling. */
export const CALC_TEX = (() => {
  const load = (f: string, srgb: boolean) => {
    const t = new THREE.TextureLoader().load(f);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: load('/assets/tex/vrsa/calcada_diff.jpg', true), normal: load('/assets/tex/vrsa/calcada_nor.jpg', false) };
})();

/** 1×1 stand-in when there is no vegetation map: "far from any lawn" everywhere. */
const NO_GREEN = (() => {
  const t = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
})();

/** Material for the near ground (or, with `slab`, the raised sidewalks) from already-built masks.
 *  `decor`: always draw the promenade's wave pattern (the quay apron along the marina promenade). */
export function makeGroundMaterial(masks: GroundMasks, ortho: THREE.Texture, slab: boolean, green: GreenMap | null = null, decor = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const b = masks.box;
  m.onBeforeCompile = (s) => {
    s.uniforms.tMaskA = { value: masks.maskA };
    s.uniforms.tMaskB = { value: masks.maskB };
    s.uniforms.tGColour = { value: masks.colour };
    s.uniforms.tOrtho = { value: ortho };
    s.uniforms.tGreen = { value: green?.tex ?? NO_GREEN };
    s.uniforms.uHasGreen = { value: green ? 1 : 0 };
    // the pinewood and scrub class colours as the class map holds them (linear): their floor is painted green
    s.uniforms.uWildC = { value: [SURFACE_COLOURS.forest, SURFACE_COLOURS.scrub].map((c) => new THREE.Color(c)) };
    s.uniforms.uLotC = { value: new THREE.Color(SURFACE_COLOURS.lot) };   // pale sand car parks
    s.uniforms.uCycC = { value: [SURFACE_COLOURS.cycleway, SURFACE_COLOURS.cyclegreen, SURFACE_COLOURS.median].map((c) => new THREE.Color(c)) };   // cycle lanes (shown on the pavement slabs too)
    s.uniforms.uGBox = { value: new THREE.Vector4(b.minx, b.minz, b.maxx - b.minx, b.maxz - b.minz) };
    s.uniforms.uSlab = { value: slab ? 1 : 0 };
    s.uniforms.uDecor = { value: decor ? 1 : 0 };
    s.uniforms.tCalc = { value: CALC_TEX.map };
    s.uniforms.tCalcN = { value: CALC_TEX.normal };
    patchStandard(s, CALCADA + GROUND_SURFACE);
    if (!slab) {
      // Sink the terrain a little under the asphalt so 2 m terrain facets never poke through a ribbon.
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D tMaskB; uniform vec4 uGBox;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec2 wxz = (modelMatrix * vec4(transformed, 1.0)).xz;
  float sd = (textureLod(tMaskB, (wxz - uGBox.xy) / uGBox.zw, 0.0).g * 255.0 - 128.0) / 16.0;
  transformed.y -= 0.14 * (1.0 - smoothstep(-0.8, 0.3, sd));
}`);
    }
  };
  m.customProgramCacheKey = () => (slab ? 'ground-slab' : 'ground-near');
  m.userData.masks = masks;
  m.userData.ortho = ortho;
  m.userData.green = green;
  return m;
}

/**
 * High-detail ground material for the near box: procedural calçada portuguesa, photo-textured open land
 * (2023 DGT orthophoto) with tiling PBR detail, grass, asphalt lots; lamp pools at night.
 * The masks and photo are kept on material.userData for the sidewalk slabs (ground/extras.ts).
 */
export async function nearGroundMaterial(world: World, box: Box, maxAniso: number): Promise<THREE.MeshStandardMaterial> {
  const [, photo, green] = await Promise.all([
    loadGroundDetail(maxAniso),
    new THREE.TextureLoader().loadAsync('/world/ortho.jpg'),
    loadGreen(box, maxAniso),
  ]);
  const ortho = cutOrtho(photo, box);
  ortho.flipY = false;
  ortho.colorSpace = THREE.SRGBColorSpace;
  ortho.anisotropy = maxAniso;
  ortho.minFilter = THREE.LinearMipmapLinearFilter;
  ortho.needsUpdate = true;
  const masks = groundMasks(world, box, maxAniso);
  return makeGroundMaterial(masks, ortho, false, green);
}

/** The orthophoto with WATER_CUTS painted over as the dry ground beside them (the salinas edge the photo shows as
 *  water where the fields are raised to the road), sampled from the photo just south of the cut. */
function cutOrtho(photo: THREE.Texture, box: Box): THREE.Texture {
  const img = photo.image as HTMLImageElement | ImageBitmap, W = img.width, H = img.height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const sx = W / (box.maxx - box.minx), sz = H / (box.maxz - box.minz);
  const X = (x: number) => (x - box.minx) * sx, Z = (z: number) => (z - box.minz) * sz;
  let n = 0;
  for (const c of WATER_CUTS) {
    let x0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    if (X(x1) < 0 || X(x0) > W || Z(z1) < 0 || Z(z1 + 40) > H) continue;
    // the ground colour: the photo's mean over a strip just south of the cut
    const d = g.getImageData(X(x0), Z(z1 + 10), Math.max(1, X(x1) - X(x0)), Math.max(1, 30 * sz)).data;
    let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const k = 4 / d.length, col = [r * k, gg * k, b * k];
    g.save(); g.beginPath(); c.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.clip();
    g.filter = `blur(${(6 * sx).toFixed(1)}px)`;
    g.fillStyle = `rgb(${col.map((v) => v | 0).join(',')})`; g.fillRect(0, 0, W, H);
    g.filter = 'none';
    for (let i = 0; i < 9000; i++) {   // scrub and bare patches, a few metres each
      const x = x0 + Math.random() * (x1 - x0), z = z1 - Math.random() * 200, s = (0.6 + Math.random() * 2.5) * sx, v = Math.random() * 40 - 22;
      g.fillStyle = `rgba(${(col[0] + v) | 0},${(col[1] + v + (v < -10 ? 6 : 0)) | 0},${(col[2] + v) | 0},0.5)`;
      g.fillRect(X(x), Z(z), s, s);
    }
    g.restore(); n++;
  }
  if (!n) return photo;
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface DtmMeta { box: Box; step: number; nx: number; nz: number; praca: number }

/** Height grid over a box: land from the DGT LiDAR terrain (or flat 0), water areas carved to the river bed. */
export class Terrain {
  readonly box: Box;
  step: number;
  nx: number; // vertices along x
  nz: number; // vertices along z
  h: Float32Array; // row-major [iz * nx + ix]
  /** 0..1 water coverage per vertex (the OSM river/marina/salinas polygons, softened). */
  water: Float32Array;
  private world: World;

  constructor(world: World, box: Box, step: number) {
    this.world = world;
    this.box = box; this.step = step;
    this.nx = Math.floor((box.maxx - box.minx) / step) + 1;
    this.nz = Math.floor((box.maxz - box.minz) / step) + 1;
    this.h = new Float32Array(this.nx * this.nz);
    this.water = this.waterMask();
    for (let i = 0; i < this.h.length; i++) this.h[i] = BED_DEPTH * this.water[i];
  }

  /** Water coverage at the grid resolution, softened so quays are steep but not aliased. */
  private waterMask(): Float32Array {
    const { nx, nz, step, box } = this;
    const cv = document.createElement('canvas');
    cv.width = nx; cv.height = nz;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#000'; g.fillRect(0, 0, nx, nz);
    g.filter = `blur(${Math.max(0.6, 2.4 / step).toFixed(2)}px)`;
    g.setTransform(1 / step, 0, 0, 1 / step, -box.minx / step, -box.minz / step);
    g.fillStyle = '#fff';
    for (const a of this.world.areas) {
      if (a.kind !== 'water') continue;
      g.beginPath();
      const ring = (pts: Float32Array) => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
      ring(a.pts); for (const hole of a.holes) ring(hole);
      g.fill('evenodd');
    }
    g.fillStyle = '#000';
    for (const c of WATER_CUTS) { g.beginPath(); c.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); }
    const px = g.getImageData(0, 0, nx, nz).data;
    const w = new Float32Array(nx * nz);
    // Keep land intact until well into the mask, then drop: quay walls, not beaches.
    for (let i = 0; i < w.length; i++) w[i] = Math.min(1, Math.max(0, (px[i * 4] / 255 - 0.35) / 0.4));
    return w;
  }

  /**
   * Replace the flat land with real altitude (DGT LiDAR MDT on the same box). Altitude 0 = no data
   * (river, marina, some reclaimed quays): filled from the surrounding land, then lightly smoothed
   * (streets are smooth; the 2 m samples carry ~10 cm noise), offset so the praça is y = 0.
   */
  applyDtm(alt: Float32Array, meta: DtmMeta) {
    const { nx, nz } = meta;
    const v = Float32Array.from(alt);
    const wgt = new Float32Array(nx * nz);
    for (let i = 0; i < v.length; i++) wgt[i] = v[i] !== 0 && Number.isFinite(v[i]) ? 1 : 0;
    pushPull(v, wgt, nx, nz);
    blur(v, nx, nz, 2);
    this.step = meta.step; this.nx = nx; this.nz = nz;
    this.h = new Float32Array(nx * nz);
    this.water = this.waterMask();
    const minLand = WATER_LEVEL + 0.45, cut = this.cutMask();
    for (let i = 0; i < this.h.length; i++) {
      let land = Math.max(minLand, v[i] - meta.praca);
      if (cut[i] > 0) land += (Math.max(land, CUT_Y) - land) * cut[i];   // WATER_CUTS: fields at the road's level
      const t = this.water[i];
      this.h[i] = land + (BED_DEPTH - land) * t;
    }
  }

  /** 0..1 cover of WATER_CUTS, softened over ~25 m so the raised fields slope down to the old ground. */
  private cutMask(): Float32Array {
    const { nx, nz, step, box } = this;
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = nz;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#000'; g.fillRect(0, 0, nx, nz);
    g.filter = `blur(${(12 / step).toFixed(2)}px)`;
    g.setTransform(1 / step, 0, 0, 1 / step, -box.minx / step, -box.minz / step);
    g.fillStyle = '#fff';
    for (const c of WATER_CUTS) { g.beginPath(); c.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); }
    const px = g.getImageData(0, 0, nx, nz).data, m = new Float32Array(nx * nz);
    for (let i = 0; i < m.length; i++) m[i] = px[i * 4] / 255;
    return m;
  }

  /** Far ring: follow the near terrain's edge altitude, drop under the near box so it only fills the horizon. */
  follow(nearT: Terrain, hide: Box) {
    for (let iz = 0; iz < this.nz; iz++) for (let ix = 0; ix < this.nx; ix++) {
      const x = this.box.minx + ix * this.step, z = this.box.minz + iz * this.step;
      const cx = Math.min(nearT.box.maxx - 1, Math.max(nearT.box.minx + 1, x)), cz = Math.min(nearT.box.maxz - 1, Math.max(nearT.box.minz + 1, z));
      const land = Math.max(WATER_LEVEL + 0.45, nearT.landAt(cx, cz));
      const i = iz * this.nx + ix, t = this.water[i];
      let y = land + (BED_DEPTH - land) * t;
      if (x > hide.minx && x < hide.maxx && z > hide.minz && z < hide.maxz) y -= 6;
      this.h[i] = y;
    }
  }

  /** Height ignoring water carving (for the far ring's edge). */
  private landAt(x: number, z: number): number {
    const fx = (x - this.box.minx) / this.step, fz = (z - this.box.minz) / this.step;
    const ix = Math.min(this.nx - 1, Math.max(0, Math.round(fx))), iz = Math.min(this.nz - 1, Math.max(0, Math.round(fz)));
    const i = iz * this.nx + ix;
    return this.water[i] > 0.01 ? WATER_LEVEL + 0.45 : this.h[i];
  }

  /** The ground outside this grid (the near box's: the north region's then the far ring's, world/norte.ts); 0 without. */
  fallback: ((x: number, z: number) => number) | null = null;

  /** Height on the mesh surface (same triangle split as the mesh: diagonal b-c). */
  heightAt(x: number, z: number): number {
    const fx = (x - this.box.minx) / this.step, fz = (z - this.box.minz) / this.step;
    if (fx < 0 || fz < 0 || fx >= this.nx - 1 || fz >= this.nz - 1) return this.fallback ? this.fallback(x, z) : 0;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const i = iz * this.nx + ix;
    const a = this.h[i], b = this.h[i + 1], c = this.h[i + this.nx], d = this.h[i + this.nx + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  }

  isWater(x: number, z: number): boolean {
    const fx = (x - this.box.minx) / this.step, fz = (z - this.box.minz) / this.step;
    if (fx < 0 || fz < 0 || fx >= this.nx - 1 || fz >= this.nz - 1) return false;
    const ix = Math.round(fx), iz = Math.round(fz);
    return this.water[iz * this.nx + ix] > 0.5 && this.heightAt(x, z) < WATER_LEVEL - 0.15;
  }

  /** One mesh over the whole grid. */
  mesh(material: THREE.Material): THREE.Mesh {
    return this.patch(material, 0, 0, this.nx - 1, this.nz - 1);
  }

  /** The grid as square tiles (frustum-culled separately), `cells` quads per side. */
  meshTiles(material: THREE.Material, cells: number): THREE.Group {
    const g = new THREE.Group();
    g.name = 'terrain';
    for (let z0 = 0; z0 < this.nz - 1; z0 += cells) for (let x0 = 0; x0 < this.nx - 1; x0 += cells)
      g.add(this.patch(material, x0, z0, Math.min(this.nx - 1, x0 + cells), Math.min(this.nz - 1, z0 + cells)));
    return g;
  }

  /** The whole grid as one mesh on every `lo`-th row and column (the last always): the town's ground seen from far off,
   *  one draw (main.ts). From Castro Marim its tiles were 238 draws and 4.6 M triangles of 2 m grid, and looking back
   *  at the town took the user from 130 fps to 30 (5 Dec). */
  meshCoarse(material: THREE.Material, lo: number): THREE.Mesh {
    const { nx, nz, step, box, h } = this;
    const sel = (n: number) => { const s: number[] = []; for (let i = 0; i < n - 1; i += lo) s.push(i); s.push(n - 1); return s; };
    const xs = sel(nx), zs = sel(nz), w = xs.length, d = zs.length;
    const pos = new Float32Array(w * d * 3), nrm = new Float32Array(w * d * 3), uv = new Float32Array(w * d * 2);
    const H = (ix: number, iz: number) => h[Math.min(nz - 1, Math.max(0, iz)) * nx + Math.min(nx - 1, Math.max(0, ix))];
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const ix = xs[i], iz = zs[j], k = j * w + i;
      pos[k * 3] = box.minx + ix * step; pos[k * 3 + 1] = h[iz * nx + ix]; pos[k * 3 + 2] = box.minz + iz * step;
      const gx = (H(ix + lo, iz) - H(ix - lo, iz)) / (2 * lo * step), gz = (H(ix, iz + lo) - H(ix, iz - lo)) / (2 * lo * step);
      const l = Math.hypot(gx, 1, gz);
      nrm[k * 3] = -gx / l; nrm[k * 3 + 1] = 1 / l; nrm[k * 3 + 2] = -gz / l;
      uv[k * 2] = ix / (nx - 1); uv[k * 2 + 1] = 1 - iz / (nz - 1);
    }
    const idx = new Uint32Array((w - 1) * (d - 1) * 6);
    let q = 0;
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, b = a + 1, c = a + w, e = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = e;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const m = new THREE.Mesh(geo, material);
    m.name = 'terrain-far';
    m.receiveShadow = true;
    return m;
  }

  private patch(material: THREE.Material, x0: number, z0: number, x1: number, z1: number): THREE.Mesh {
    const { nx, nz, step, box, h } = this;
    const w = x1 - x0 + 1, d = z1 - z0 + 1;
    const pos = new Float32Array(w * d * 3), nrm = new Float32Array(w * d * 3), uv = new Float32Array(w * d * 2);
    const H = (ix: number, iz: number) => h[Math.min(nz - 1, Math.max(0, iz)) * nx + Math.min(nx - 1, Math.max(0, ix))];
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const k = (iz - z0) * w + (ix - x0);
      pos[k * 3] = box.minx + ix * step; pos[k * 3 + 1] = h[iz * nx + ix]; pos[k * 3 + 2] = box.minz + iz * step;
      // Central-difference normals: continuous across tiles.
      const gx = (H(ix + 1, iz) - H(ix - 1, iz)) / (2 * step), gz = (H(ix, iz + 1) - H(ix, iz - 1)) / (2 * step);
      const l = Math.hypot(gx, 1, gz);
      nrm[k * 3] = -gx / l; nrm[k * 3 + 1] = 1 / l; nrm[k * 3 + 2] = -gz / l;
      uv[k * 2] = ix / (nx - 1); uv[k * 2 + 1] = 1 - iz / (nz - 1);
    }
    const idx = new Uint32Array((w - 1) * (d - 1) * 6);
    let k = 0;
    for (let iz = 0; iz < d - 1; iz++) for (let ix = 0; ix < w - 1; ix++) {
      const a = iz * w + ix, b = a + 1, c = a + w, e = c + 1;
      idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = e;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const m = new THREE.Mesh(geo, material);
    m.receiveShadow = true;
    return m;
  }

  /** Rapier heightfield data: (nrows+1)*(ncols+1) heights, column-major, rows along z, cols along x. */
  heightfield(): { nrows: number; ncols: number; heights: Float32Array; scale: { x: number; y: number; z: number }; centre: { x: number; z: number } } {
    const nrows = this.nz - 1, ncols = this.nx - 1;
    const heights = new Float32Array((nrows + 1) * (ncols + 1));
    for (let ix = 0; ix <= ncols; ix++) for (let iz = 0; iz <= nrows; iz++) heights[ix * (nrows + 1) + iz] = this.h[iz * this.nx + ix];
    return {
      nrows, ncols, heights,
      scale: { x: ncols * this.step, y: 1, z: nrows * this.step },
      centre: { x: this.box.minx + (ncols * this.step) / 2, z: this.box.minz + (nrows * this.step) / 2 },
    };
  }
}

/** Fill cells with weight 0 from their surroundings (push-pull pyramid), in place. */
function pushPull(v: Float32Array, w: Float32Array, nx: number, nz: number) {
  if (nx <= 1 && nz <= 1) return;
  const cx = Math.ceil(nx / 2), cz = Math.ceil(nz / 2);
  const cv = new Float32Array(cx * cz), cw = new Float32Array(cx * cz);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * nx + ix, j = (iz >> 1) * cx + (ix >> 1);
    cv[j] += v[i] * w[i]; cw[j] += w[i];
  }
  for (let j = 0; j < cv.length; j++) { if (cw[j] > 0) cv[j] /= cw[j]; cw[j] = Math.min(1, cw[j]); }
  pushPull(cv, cw, cx, cz);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * nx + ix;
    if (w[i] >= 1) continue;
    const fx = Math.min(cx - 1, Math.max(0, (ix - 0.5) / 2)), fz = Math.min(cz - 1, Math.max(0, (iz - 0.5) / 2));
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(cx - 1, x0 + 1), z1 = Math.min(cz - 1, z0 + 1), tx = fx - x0, tz = fz - z0;
    const c = (cv[z0 * cx + x0] * (1 - tx) + cv[z0 * cx + x1] * tx) * (1 - tz) + (cv[z1 * cx + x0] * (1 - tx) + cv[z1 * cx + x1] * tx) * tz;
    v[i] = v[i] * w[i] + c * (1 - w[i]);
    w[i] = 1;
  }
}

/** Separable box blur (two passes of radius r), in place. */
function blur(v: Float32Array, nx: number, nz: number, r: number) {
  const tmp = new Float32Array(v.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const x = ix + k; if (x >= 0 && x < nx) { s += v[iz * nx + x]; n++; } }
      tmp[iz * nx + ix] = s / n;
    }
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const z = iz + k; if (z >= 0 && z < nz) { s += tmp[z * nx + ix]; n++; } }
      v[iz * nx + ix] = s / n;
    }
  }
}

/** Ground material: painted surface map + world-space breakup noise so it isn't flat colour up close. */
export function groundMaterial(map: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWp;
float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  float n = gn(vWp.xz * 0.9) * 0.5 + gn(vWp.xz * 0.13) * 0.35 + gn(vWp.xz * 4.0) * 0.15;
  diffuseColor.rgb *= 0.86 + 0.26 * n;
  // Pavement reads as stone slabs up close: faint 0.6 m joints.
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  if (lum > 0.48) {
    vec2 q = fract(vWp.xz / 0.6);
    float joint = smoothstep(0.0, 0.05, q.x) * smoothstep(0.0, 0.05, q.y);
    diffuseColor.rgb *= mix(0.9, 1.0, joint);
  }
}`);
  };
  return m;
}

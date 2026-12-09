// Ground "surface masks": what each square metre of the near box is made of, packed into two RGBA
// textures at 1 m/px that the terrain shader reads:
//   tMaskA = (calcada, grass, ortho photo, asphalt)  weights, blended at edges by canvas anti-aliasing
//   tMaskB = (decor pattern, asphalt SDF, dirt detail, distance to pedestrian-street centreline)
// The asphalt SDF is the exact signed distance to the union of drivable road ribbons (negative on the
// asphalt), encoded 128 + 16*d, so bilinear filtering recovers road edges to a few centimetres.
import * as THREE from 'three';
import type { Box, Road, World } from '../data';
import { WATER_CUTS } from '../data';
import { lanePolys } from '../en125Lane';

export type Rgb = [number, number, number];
/** A paint style: fill colour per surface class (null = leave what is under it). */
export type Style = (cls: string) => string | null;

export const AREA_ORDER = ['field', 'forest', 'scrub', 'marsh', 'mud', 'sand', 'industrial', 'park', 'plaza', 'parking', 'pitch', 'court', 'track', 'water', 'pool'];

const URBAN_VERGE = 6.4; // painted pavement either side of town roads (total extra width)
const RURAL_VERGE = 2.5;

export function isRuralRoad(r: Road): boolean {
  return r.cls === 'primary' || r.cls === 'trunk' || r.cls === 'secondary' || r.cls === 'track' || isMataWood(r);
}

/** The riverfront promenade polygon (big plaza along Av. da República): gets the decorative calçada. */
export function isPromenade(pts: Float32Array): boolean {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    minx = Math.min(minx, pts[i]); maxx = Math.max(maxx, pts[i]);
    minz = Math.min(minz, pts[i + 1]); maxz = Math.max(maxz, pts[i + 1]);
  }
  return maxz - minz > 250 && minx > 20 && maxx < 260 && minz > -400 && maxz < 400;
}

/** Paints the classes of the world in a fixed order with the given style. */
export function paintClasses(world: World, box: Box, mpp: number, style: Style, waterLast: boolean, base = 'base'): HTMLCanvasElement {
  const w = Math.ceil((box.maxx - box.minx) / mpp);
  const h = Math.ceil((box.maxz - box.minz) / mpp);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(1 / mpp, 0, 0, 1 / mpp, -box.minx / mpp, -box.minz / mpp);
  g.fillStyle = style(base) ?? '#000';
  g.fillRect(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const poly = (pts: Float32Array) => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
  const line = (pts: Float32Array) => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };

  // Town pavement: a halo round every building so blocks read as paved streets.
  const halo = style('halo');
  if (halo) {
    g.fillStyle = g.strokeStyle = halo;
    g.lineWidth = 14; // 7 m round each building: courtyards and yards read as paved, not as photo
    for (const b of world.buildings) { g.beginPath(); poly(b.pts); g.fill(); g.stroke(); }
  }
  for (const kind of AREA_ORDER) {
    for (const a of world.areas) {
      if (a.kind !== kind) continue;
      // unpaved car parks paint as a bare earth lot ('lot'), not asphalt
      const c = style(kind === 'plaza' && isPromenade(a.pts) ? 'promenade' : kind === 'parking' && a.unpaved ? 'lot' : kind);
      if (!c) continue;
      g.fillStyle = c;
      if (kind === 'water') { g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5); for (const k of WATER_CUTS) poly(Float32Array.from(k.flat())); g.clip('evenodd'); }
      g.beginPath(); poly(a.pts); for (const hole of a.holes) poly(hole);
      g.fill('evenodd');
      if (kind === 'water') g.restore();
    }
  }
  // Sidewalks / verges under the asphalt ribbons, then footpaths and cycle lanes.
  // (cycle lanes last: a road listed after one painted its verge band over it, 8 Dec 2026, Street View rd008)
  const order = [...world.roads.filter((r) => r.cls !== 'cycleway'), ...world.roads.filter((r) => r.cls === 'cycleway')];
  const mataDirt = mataNorthTracks(world), dupLane = laneDuplicates(world);
  for (const r of order) {
    if (r.cls === 'ferry' || dupLane.has(r)) continue;
    let cls: string, width: number;
    if (r.drivable) {
      const rural = isRuralRoad(r);
      cls = rural ? 'shoulder' : 'verge';
      width = r.width + (rural ? RURAL_VERGE : URBAN_VERGE);
    } else if (r.cls === 'pedestrian') { cls = 'pedestrian'; width = r.width; }
    // (the cycle lane along the EN122 over the salt marsh is painted green, Street View sweep 8 Dec 2026: its one OSM way
    //  runs x -2018..-1002, z -2065..-243)
    else if (r.cls === 'cycleway') { cls = mataDirt.has(r) ? 'dirt' : isEn122Lane(r.pts) ? 'cyclegreen' : 'cycleway'; width = r.width; }
    else if (r.cls === 'path' || r.cls === 'track') { cls = r.surface && /asphalt|paved|concrete/.test(r.surface) ? 'footway' : 'dirt'; width = r.width; }
    else { cls = 'footway'; width = r.width; }
    const c = style(cls);
    if (!c) continue;
    g.strokeStyle = c; g.lineWidth = width;
    g.beginPath(); line(r.pts); g.stroke();
  }
  // planted medians between twin one-way carriageways (Street View rd037 / rd038 / rd040, Av. das Comunidades
  // Portuguesas: kerbed, soil with shrubs, oleanders and trees; the game had calçada): a band between the two edges
  // paved car parks again, over the roads' verge bands: bays that meet the road are asphalt to its edge, not a strip
  // of calçada (Street View, Av. Doutor Álvaro Cunhal's bays, 9 Dec 2026)
  { const c = style('parking');
    if (c) { g.fillStyle = c; for (const a of world.areas) { if (a.kind !== 'parking' || a.unpaved) continue; g.beginPath(); poly(a.pts); for (const hole of a.holes) poly(hole); g.fill('evenodd'); } } }
  {
    const c = style('median');
    if (c) {
      g.strokeStyle = c; g.lineCap = 'butt';
      for (const m of medianBands(world)) { g.lineWidth = m.w; g.beginPath(); g.moveTo(m.ax, m.az); g.lineTo(m.bx, m.bz); g.stroke(); }
    }
  }
  if (waterLast) {
    const c = style('water');
    if (c) {
      g.fillStyle = c;
      g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5); for (const c of WATER_CUTS) poly(Float32Array.from(c.flat())); g.clip('evenodd');   // not over the land cuts
      for (const a of world.areas) if (a.kind === 'water') { g.beginPath(); poly(a.pts); for (const hole of a.holes) poly(hole); g.fill('evenodd'); }
      g.restore();
    }
  }
  return cv;
}

const rgb = (r: number, g: number, b: number) => `rgb(${r * 255},${g * 255},${b * 255})`;

/** Mask A channels: calçada, grass, ortho. */
/** OSM cycleways that follow the red lane en125Lane.ts draws (the EN125 and Av. Municipio de Playa): OSM traces them
 *  3-8 m off, across the road edge and the raised pavement, and as paint they count as asphalt, so the shader cut the
 *  pavement slab along them: dirt wedges and ramps across the pavement at every junction (Diogo's screenshots, 9 Dec
 *  2026: (-782, 180), (-784, 215), (-941, 235), (-1379, 373)). The drawn lane stands for them. */
function laneDuplicates(world: World): Set<Road> {
  const out = new Set<Road>(), G = new Map<string, number[]>(), C = 10, key = (x: number, z: number) => `${Math.floor(x / C)},${Math.floor(z / C)}`;
  for (const q of lanePolys([world]).pts) for (let i = 0; i < q.length; i += 2) { const k = key(q[i], q[i + 1]); (G.get(k) ?? G.set(k, []).get(k)!).push(q[i], q[i + 1]); }
  // ...and Av. Municipio de Playa's own centre line: Street View shows its red lane only where en125Lane draws it
  // (14d6bb3); OSM's cycleway 391 runs the whole avenue and crossed the Encalhe roundabout's corner pavement (-782, 172)
  for (const r of world.roads) if (r.drivable && r.name === 'Avenida Municipio de Playa') for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const L = Math.hypot(r.pts[i + 2] - r.pts[i], r.pts[i + 3] - r.pts[i + 1]), m = Math.max(1, Math.ceil(L / 3));
    for (let j = 0; j <= m; j++) { const x = r.pts[i] + (r.pts[i + 2] - r.pts[i]) * j / m, z = r.pts[i + 1] + (r.pts[i + 3] - r.pts[i + 1]) * j / m, k = key(x, z); (G.get(k) ?? G.set(k, []).get(k)!).push(x, z); } }
  if (!G.size) return out;
  const near = (x: number, z: number) => { const cx = Math.floor(x / C), cz = Math.floor(z / C);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = G.get(`${cx + dx},${cz + dz}`); if (a) for (let i = 0; i < a.length; i += 2) if (Math.hypot(a[i] - x, a[i + 1] - z) < 14) return true; }
    return false; };
  for (const r of world.roads) {
    if (r.cls !== 'cycleway') continue;
    let n = 0, k = 0;
    for (let i = 0; i + 3 < r.pts.length; i += 2) { const L = Math.hypot(r.pts[i + 2] - r.pts[i], r.pts[i + 3] - r.pts[i + 1]), m = Math.max(1, Math.ceil(L / 2));
      for (let j = 0; j < m; j++) { n++; if (near(r.pts[i] + (r.pts[i + 2] - r.pts[i]) * j / m, r.pts[i + 1] + (r.pts[i + 3] - r.pts[i + 1]) * j / m)) k++; } }
    if (n && k / n >= 0.4) out.add(r);
  }
  return out;
}

/** OSM's cycleway along Estrada da Mata's NORTH side west of the rd010 crossing (traced off old Bing imagery): a dirt path
 *  on the 2023 photo and on Street View (rd011, rd012, rd017-019), the paved track there is the south one (east of the
 *  crossing the lane runs on the north side). Those ways, painted as dirt. */
function mataNorthTracks(world: World): Set<World['roads'][number]> {
  const mata = world.roads.filter((r) => r.drivable && r.name === 'Estrada da Mata');
  const out = new Set<World['roads'][number]>();
  for (const c of world.roads) {
    if (c.cls !== 'cycleway') continue;
    let n = 0, north = 0;
    for (let i = 0; i < c.pts.length; i += 2) {
      const x = c.pts[i], z = c.pts[i + 1]; let best = 1e9, side = 0;
      for (const m of mata) for (let k = 2; k < m.pts.length; k += 2) {
        const ax = m.pts[k - 2], az = m.pts[k - 1], ex = m.pts[k] - ax, ez = m.pts[k + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
        const d = Math.hypot(x - ax - ex * t, z - az - ez * t); if (d < best) { best = d; side = z - (az + ez * t); }
      }
      if (best < 12) { n++; if (side < 0) north++; }
    }
    // (only west of the crossing at rd010, x ~ -563, where the paved lane changes sides: east of it the north one is it)
    let maxX = -1e9; for (let i = 0; i < c.pts.length; i += 2) maxX = Math.max(maxX, c.pts[i]);
    if (n >= c.pts.length / 4 && north >= n * 0.8 && maxX < -555) out.add(c);
  }
  return out;
}
/** Median strips between twin one-way carriageways: per segment of each, the band from its edge to the twin's edge. */
export function medianBands(world: World): { ax: number; az: number; bx: number; bz: number; w: number }[] {
  // (Av. Eng. Sebastião Ramirez' median is calçada with palms in pits, Street View rd034: left paved)
  const one = world.roads.filter((r) => r.drivable && r.oneway !== 0 && !r.roundabout && r.pts.length >= 4 && r.name !== 'Avenida Engenheiro Sebastião Ramirez');
  const out: { ax: number; az: number; bx: number; bz: number; w: number }[] = [];
  for (const r of one) {
    const sg = r.oneway < 0 ? -1 : 1;
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], az = r.pts[i - 1], bx = r.pts[i], bz = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2) continue;
      const tx = (bx - ax) / L * sg, tz = (bz - az) / L * sg, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      // the twin: an opposite one-way within 5-16 m, parallel
      let best: { d: number; hw: number; nx: number; nz: number } | null = null;
      for (const q of one) { if (q === r) continue; const qs = q.oneway < 0 ? -1 : 1;
        for (let k = 2; k < q.pts.length; k += 2) {
          const cx = q.pts[k - 2], cz = q.pts[k - 1], ex = q.pts[k] - cx, ez = q.pts[k + 1] - cz, L2 = ex * ex + ez * ez || 1, Lq = Math.sqrt(L2);
          if (((ex / Lq) * qs) * tx + ((ez / Lq) * qs) * tz > -0.85) continue;
          const t = Math.max(0, Math.min(1, ((mx - cx) * ex + (mz - cz) * ez) / L2)), px = cx + ex * t, pz = cz + ez * t, d = Math.hypot(mx - px, mz - pz);
          if (d > 5 && d < 16 && (!best || d < best.d)) best = { d, hw: q.width / 2, nx: (px - mx) / d, nz: (pz - mz) / d };
        } }
      if (!best) continue;
      const w = best.d - r.width / 2 - best.hw; if (w < 0.8) continue;
      const o = r.width / 2 + w / 2;
      out.push({ ax: ax + best.nx * o, az: az + best.nz * o, bx: bx + best.nx * o, bz: bz + best.nz * o, w });
    }
  }
  return out;
}
/** The EN122 salt-marsh cycle lane (green paint): a cycleway lying wholly in that corridor. */
function isEn122Lane(p: Float32Array): boolean {
  let n = 0; for (let i = 0; i < p.length; i += 2) if (p[i] < -1000 && p[i] > -2030 && p[i + 1] < -240 && p[i + 1] > -2080) n++;
  return n * 2 >= p.length * 0.9;
}
const STYLE_A: Style = (c) => {
  switch (c) {
    case 'base': case 'field': case 'forest': case 'scrub': case 'marsh': case 'mud': case 'sand': return rgb(0, 0, 1);
    case 'halo': case 'plaza': case 'promenade': case 'verge': case 'pedestrian': case 'footway': return rgb(1, 0, 0);
    case 'park': case 'pitch': return rgb(0, 1, 0);
    case 'water': return rgb(0, 0, 0);
    default: return rgb(0, 0, 0);
  }
};
/** Mask B channels: asphalt, decor, dirt. */
const STYLE_B: Style = (c) => {
  switch (c) {
    case 'parking': case 'cycleway': case 'cyclegreen': return rgb(1, 0, 0);
    case 'promenade': return rgb(0, 1, 0);
    case 'shoulder': case 'dirt': case 'lot': case 'median': return rgb(0, 0, 1);
    default: return rgb(0, 0, 0);
  }
};

/** Distance field to a set of polylines: min over segments of (distance - halfWidth), flat caps at road ends. */
export function segmentField(roads: { pts: Float32Array; half: number }[], box: Box, mpp: number, maxD: number): Float32Array {
  const w = Math.ceil((box.maxx - box.minx) / mpp), h = Math.ceil((box.maxz - box.minz) / mpp);
  const f = new Float32Array(w * h).fill(maxD);
  for (const r of roads) {
    const p = r.pts, n = p.length / 2;
    for (let s = 0; s < n - 1; s++) {
      const ax = p[s * 2], az = p[s * 2 + 1], bx = p[s * 2 + 2], bz = p[s * 2 + 3];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len < 1e-3) continue;
      const ux = dx / len, uz = dz / len;
      const capA = s === 0, capB = s === n - 2;
      const pad = r.half + maxD;
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - box.minx) / mpp));
      const x1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + pad - box.minx) / mpp));
      const z0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - box.minz) / mpp));
      const z1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + pad - box.minz) / mpp));
      for (let iz = z0; iz <= z1; iz++) {
        const pz = box.minz + (iz + 0.5) * mpp - az;
        const row = iz * w;
        for (let ix = x0; ix <= x1; ix++) {
          const px = box.minx + (ix + 0.5) * mpp - ax;
          const t = px * ux + pz * uz; // along
          const lat = Math.abs(px * -uz + pz * ux) - r.half;
          let d: number;
          if (t < 0 && capA) { const o = -t; d = o > 0 && lat > 0 ? Math.hypot(o, lat) : Math.max(o, lat); }
          else if (t > len && capB) { const o = t - len; d = o > 0 && lat > 0 ? Math.hypot(o, lat) : Math.max(o, lat); }
          else if (t < 0) d = Math.hypot(px, pz) - r.half;
          else if (t > len) d = Math.hypot(px - dx, pz - dz) - r.half;
          else d = lat;
          if (d < f[row + ix]) f[row + ix] = d;
        }
      }
    }
  }
  return f;
}

export interface GroundMasks {
  maskA: THREE.DataTexture;
  maskB: THREE.DataTexture;
  colour: THREE.CanvasTexture;
  /** Exact asphalt SDF (metres, +8 clamp) at 1 m/px, for CPU-side queries. */
  sdf: Float32Array;
  w: number; h: number; box: Box;
}

export function drivableRibbonRoads(world: World): Road[] {
  return world.roads.filter((r) => r.drivable && r.cls !== 'track' && r.cls !== 'ferry');
}

export function buildMasks(world: World, box: Box, colourStyle: Style, anisotropy: number): GroundMasks {
  const mpp = 1;
  const a = paintClasses(world, box, mpp, STYLE_A, true);
  const b = paintClasses(world, box, mpp, STYLE_B, true);
  const w = a.width, h = a.height;
  const pa = a.getContext('2d')!.getImageData(0, 0, w, h).data;
  const pb = b.getContext('2d')!.getImageData(0, 0, w, h).data;
  const sdf = segmentField(drivableRibbonRoads(world).map((r) => ({ pts: r.pts, half: r.width / 2 })), box, mpp, 8);
  const ped = segmentField(world.roads.filter((r) => r.cls === 'pedestrian').map((r) => ({ pts: r.pts, half: 0 })), box, mpp, 8);
  const A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4);
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    A[j] = pa[j]; A[j + 1] = pa[j + 1]; A[j + 2] = pa[j + 2]; A[j + 3] = pb[j];
    B[j] = pb[j + 1];
    B[j + 1] = Math.max(0, Math.min(255, Math.round(128 + sdf[i] * 16)));
    B[j + 2] = pb[j + 2];
    B[j + 3] = Math.max(0, Math.min(255, Math.round(ped[i] * 32)));
  }
  const mk = (d: Uint8Array) => {
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = anisotropy;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  };
  const cc = paintClasses(world, box, 2, colourStyle, true);
  const colour = new THREE.CanvasTexture(cc);
  colour.colorSpace = THREE.SRGBColorSpace; colour.flipY = false; colour.anisotropy = anisotropy;
  colour.minFilter = THREE.LinearMipmapLinearFilter;
  return { maskA: mk(A), maskB: mk(B), colour, sdf, w, h, box };
}

/** Bilinear lookup in a 1 m/px field over box. */
export function sampleField(f: Float32Array, w: number, h: number, box: Box, x: number, z: number): number {
  const fx = x - box.minx - 0.5, fz = z - box.minz - 0.5;
  const ix = Math.max(0, Math.min(w - 2, Math.floor(fx))), iz = Math.max(0, Math.min(h - 2, Math.floor(fz)));
  const tx = Math.max(0, Math.min(1, fx - ix)), tz = Math.max(0, Math.min(1, fz - iz));
  const i = iz * w + ix;
  return (f[i] * (1 - tx) + f[i + 1] * tx) * (1 - tz) + (f[i + w] * (1 - tx) + f[i + w + 1] * tx) * tz;
}

/** Estrada da Mata through the pine wood (west of the rd010 crossing, x -600): Street View rd011 / rd012 show dirt verges
 *  and the fences, no kerbs or calçada (8 Dec 2026). */
export function isMataWood(r: Road): boolean {
  if (r.name !== 'Estrada da Mata') return false;
  let n = 0; for (let i = 0; i < r.pts.length; i += 2) if (r.pts[i] < -600) n++;
  return n * 2 >= r.pts.length * 0.5;
}

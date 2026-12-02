// Trees: ~34k real tree crowns detected from the 2023 aerial + infrared (public/world/trees.json), each
// turned into a species that fits where it stands (palms on the riverfront avenue, orange trees in the
// praça, stone/maritime pines in the Mata Nacional, a broadleaf mix in the streets and parks, olives,
// carobs and pines in the countryside), drawn as procedural models (see trees/).
//
// LOD: near trees (< ~180 m) are full models, one InstancedMesh per archetype × {bark, leaves}, refilled
// from a spatial grid whenever the camera has moved a few metres. Every tree also has a camera-facing
// impostor (one instanced draw for all 34k) baked from the real models into an atlas on the first frame;
// the two crossfade with a screen-door dither over the fade band. Far forest is thinned with distance.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { buildArchetypes, Kind, KIND_COUNT, type Archetype } from './trees/models';
import { foliageAtlas, barkTextures, type BarkKind, type BarkTex } from './trees/textures';
import { treeMaterial, treeDepthMaterial, impostorMaterial, bakeMaterial, treeUniforms } from './trees/materials';
import { hash2, clamp, lerp } from './trees/util';

export interface Trees {
  group: THREE.Group;
  update(time: number, camera: THREE.Camera): void;
  /** Trunk positions (street furniture keeps clear of them). */
  trunks: { n: number; x: Float32Array; z: Float32Array };
}

const IMP_COLS = 4;
const IMP_SIZE = 2048;
const GRID = 64; // spatial grid cell (m)
const REBUILD_MOVE = 6; // m of camera travel before the near set is refilled

interface Placed {
  n: number;
  kind: Uint8Array;
  x: Float32Array; y: Float32Array; z: Float32Array;
  mat: Float32Array; // 16 per tree
  tint: Float32Array; // 3 per tree
  sxz: Float32Array; sy: Float32Array;
  forest: Uint8Array;
  hash: Float32Array;
}

export async function buildTrees(world: World, terrain: Terrain): Promise<Trees> {
  const group = new THREE.Group();
  group.name = 'trees';
  const res = await fetch('/world/trees.json');
  if (!res.ok) throw new Error(`trees.json: ${res.status}`);
  const raw: { trees: number[][] } = await res.json();

  const archetypes = buildArchetypes();
  const placed = place(raw.trees, world, terrain, archetypes);

  // ---- materials
  const aniso = 8;
  const atlas = foliageAtlas(aniso);
  const barkTex: Record<BarkKind, BarkTex> = {
    broad: barkTextures('broad', aniso), pine: barkTextures('pine', aniso),
    phoenix: barkTextures('phoenix', aniso), washingtonia: barkTextures('washingtonia', aniso),
  };
  const leafMat = treeMaterial({ leaf: true, near: true }, { map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  const barkMats = {} as Record<BarkKind, THREE.MeshStandardMaterial>;
  for (const k of Object.keys(barkTex) as BarkKind[]) {
    barkMats[k] = treeMaterial({ leaf: false, near: true }, { map: barkTex[k].map, normalMap: barkTex[k].normal, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.93, metalness: 0, color: new THREE.Color(1.35, 1.3, 1.25) });
  }
  const leafDepth = treeDepthMaterial(true, atlas);
  const barkDepth = treeDepthMaterial(false, null);

  // ---- near meshes: one pair per archetype, sharing instance matrix + colour buffers
  const counts = new Array(KIND_COUNT).fill(0);
  for (let i = 0; i < placed.n; i++) counts[placed.kind[i]]++;
  interface Near { bark: THREE.InstancedMesh; leaves: THREE.InstancedMesh; mat: THREE.InstancedBufferAttribute; col: THREE.InstancedBufferAttribute; n: number }
  const near: Near[] = [];
  const onBefore = (_r: THREE.WebGLRenderer, scene: THREE.Scene) => { treeUniforms.uNormalPass.value = scene.overrideMaterial ? 1 : 0; };
  for (let k = 0; k < KIND_COUNT; k++) {
    const cap = Math.max(1, Math.min(counts[k], 6000));
    const mat = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
    mat.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    col.setUsage(THREE.DynamicDrawUsage);
    const A = archetypes[k];
    const bark = new THREE.InstancedMesh(A.bark, barkMats[A.barkKind], cap);
    const leaves = new THREE.InstancedMesh(A.leaves, leafMat, cap);
    for (const m of [bark, leaves]) {
      m.instanceMatrix = mat; m.instanceColor = col;
      m.count = 0; m.frustumCulled = false;
      m.castShadow = true; m.receiveShadow = true;
      m.onBeforeRender = onBefore as unknown as THREE.Object3D['onBeforeRender'];
      m.name = `trees-${A.name}`;
      group.add(m);
    }
    bark.customDepthMaterial = barkDepth;
    leaves.customDepthMaterial = leafDepth;
    near.push({ bark, leaves, mat, col, n: cap });
  }

  // ---- impostors: one instanced quad per tree
  const rt = new THREE.WebGLRenderTarget(IMP_SIZE, IMP_SIZE, {
    samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    colorSpace: THREE.SRGBColorSpace, depthBuffer: true,
  });
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const ig = new THREE.InstancedBufferGeometry();
  ig.index = quad.index;
  ig.setAttribute('position', quad.getAttribute('position'));
  ig.setAttribute('normal', quad.getAttribute('normal'));
  ig.setAttribute('uv', quad.getAttribute('uv'));
  const iPos = new Float32Array(placed.n * 4), iSize = new Float32Array(placed.n * 4), iTint = new Float32Array(placed.n * 3);
  const frame = archetypes.map((A) => Math.max(2 * A.extent, A.height) * 1.05);
  for (let i = 0; i < placed.n; i++) {
    const k = placed.kind[i];
    iPos.set([placed.x[i], placed.y[i], placed.z[i], placed.hash[i]], i * 4);
    iSize.set([frame[k] * placed.sxz[i], frame[k] * placed.sy[i], k, placed.forest[i]], i * 4);
    iTint.set([placed.tint[i * 3], placed.tint[i * 3 + 1], placed.tint[i * 3 + 2]], i * 3);
  }
  ig.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
  ig.setAttribute('iSize', new THREE.InstancedBufferAttribute(iSize, 4));
  ig.setAttribute('iTint', new THREE.InstancedBufferAttribute(iTint, 3));
  ig.instanceCount = placed.n;
  const impostors = new THREE.Mesh(ig, impostorMaterial(rt.texture, IMP_COLS));
  impostors.frustumCulled = false;
  impostors.castShadow = false; impostors.receiveShadow = false;
  impostors.name = 'trees-impostors';
  let renderer: THREE.WebGLRenderer | null = null;
  impostors.onBeforeRender = ((r: THREE.WebGLRenderer, scene: THREE.Scene) => { renderer = r; onBefore(r, scene); }) as unknown as THREE.Object3D['onBeforeRender'];
  group.add(impostors);

  // ---- spatial grid
  let gminx = Infinity, gminz = Infinity, gmaxx = -Infinity, gmaxz = -Infinity;
  for (let i = 0; i < placed.n; i++) { gminx = Math.min(gminx, placed.x[i]); gmaxx = Math.max(gmaxx, placed.x[i]); gminz = Math.min(gminz, placed.z[i]); gmaxz = Math.max(gmaxz, placed.z[i]); }
  const gw = Math.max(1, Math.ceil((gmaxx - gminx) / GRID) + 1), gh = Math.max(1, Math.ceil((gmaxz - gminz) / GRID) + 1);
  const cellStart = new Uint32Array(gw * gh + 1);
  const cellOf = (i: number) => Math.floor((placed.z[i] - gminz) / GRID) * gw + Math.floor((placed.x[i] - gminx) / GRID);
  for (let i = 0; i < placed.n; i++) cellStart[cellOf(i) + 1]++;
  for (let c = 0; c < gw * gh; c++) cellStart[c + 1] += cellStart[c];
  const fill = cellStart.slice(0, gw * gh);
  const cellItems = new Uint32Array(placed.n);
  for (let i = 0; i < placed.n; i++) cellItems[fill[cellOf(i)]++] = i;

  const last = new THREE.Vector3(1e9, 0, 1e9);
  const camPos = new THREE.Vector3();
  const nearCount = new Array(KIND_COUNT).fill(0);
  const rebuild = (p: THREE.Vector3) => {
    last.copy(p);
    const R = treeUniforms.uFade.value.y + REBUILD_MOVE + 4;
    const R2 = R * R;
    nearCount.fill(0);
    const c0 = Math.max(0, Math.floor((p.x - R - gminx) / GRID)), c1 = Math.min(gw - 1, Math.floor((p.x + R - gminx) / GRID));
    const r0 = Math.max(0, Math.floor((p.z - R - gminz) / GRID)), r1 = Math.min(gh - 1, Math.floor((p.z + R - gminz) / GRID));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const cell = r * gw + c;
      for (let j = cellStart[cell]; j < cellStart[cell + 1]; j++) {
        const i = cellItems[j];
        const dx = placed.x[i] - p.x, dz = placed.z[i] - p.z;
        if (dx * dx + dz * dz > R2) continue;
        const k = placed.kind[i];
        const N = near[k];
        const s = nearCount[k];
        if (s >= N.n) continue;
        (N.mat.array as Float32Array).set(placed.mat.subarray(i * 16, i * 16 + 16), s * 16);
        (N.col.array as Float32Array).set(placed.tint.subarray(i * 3, i * 3 + 3), s * 3);
        nearCount[k] = s + 1;
      }
    }
    for (let k = 0; k < KIND_COUNT; k++) {
      const N = near[k], c = nearCount[k];
      N.bark.count = N.leaves.count = c;
      N.bark.visible = N.leaves.visible = c > 0;
      if (c > 0) {
        N.mat.clearUpdateRanges(); N.mat.addUpdateRange(0, c * 16); N.mat.needsUpdate = true;
        N.col.clearUpdateRanges(); N.col.addUpdateRange(0, c * 3); N.col.needsUpdate = true;
      }
    }
  };

  // ---- impostor bake (first frame, with the game's own renderer)
  let baked = false;
  const bake = (r: THREE.WebGLRenderer) => {
    baked = true;
    const scene = new THREE.Scene();
    const mats: THREE.Material[] = [];
    const leafBake = bakeMaterial(atlas, true); mats.push(leafBake);
    const barkBake = {} as Record<BarkKind, THREE.MeshBasicMaterial>;
    for (const k of Object.keys(barkTex) as BarkKind[]) { barkBake[k] = bakeMaterial(barkTex[k].map, false); mats.push(barkBake[k]); }
    archetypes.forEach((A, k) => {
      const S = frame[k];
      const col = k % IMP_COLS, row = Math.floor(k / IMP_COLS);
      for (const m of [new THREE.Mesh(A.bark, barkBake[A.barkKind]), new THREE.Mesh(A.leaves, leafBake)]) {
        m.scale.setScalar(1 / S);
        m.position.set(col + 0.5, row + 0.012, 0);
        scene.add(m);
      }
    });
    const cam = new THREE.OrthographicCamera(0, IMP_COLS, IMP_COLS, 0, -20, 20);
    cam.position.set(0, 0, 10); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const prevTarget = r.getRenderTarget();
    const prevColor = r.getClearColor(new THREE.Color()), prevAlpha = r.getClearAlpha();
    const prevAuto = r.autoClear;
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.autoClear = true;
    r.render(scene, cam);
    r.setRenderTarget(prevTarget);
    r.setClearColor(prevColor, prevAlpha);
    r.autoClear = prevAuto;
    for (const m of mats) m.dispose();
  };

  return {
    group,
    trunks: { n: placed.n, x: placed.x, z: placed.z },
    update(time: number, camera: THREE.Camera) {
      treeUniforms.uTime.value = time;
      treeUniforms.uWind.value.z = 0.85 + 0.25 * Math.sin(time * 0.05) + 0.1 * Math.sin(time * 0.13);
      if (!baked && renderer) bake(renderer);
      camera.getWorldPosition(camPos);
      const dx = camPos.x - last.x, dz = camPos.z - last.z;
      if (dx * dx + dz * dz > REBUILD_MOVE * REBUILD_MOVE) rebuild(camPos);
    },
  };
}

// ------------------------------------------------------------------------------------------ placement

/** Point in polygon (x,z pairs). */
function inPoly(pts: Float32Array, x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length / 2 - 1; i < pts.length / 2; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

interface Seg { ax: number; az: number; bx: number; bz: number; hw: number }

function segGrid(segs: Seg[], cell: number) {
  const map = new Map<number, Seg[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  for (const s of segs) {
    const x0 = Math.floor((Math.min(s.ax, s.bx) - s.hw) / cell), x1 = Math.floor((Math.max(s.ax, s.bx) + s.hw) / cell);
    const z0 = Math.floor((Math.min(s.az, s.bz) - s.hw) / cell), z1 = Math.floor((Math.max(s.az, s.bz) + s.hw) / cell);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const k = key(cx, cz);
      let a = map.get(k); if (!a) map.set(k, (a = [])); a.push(s);
    }
  }
  return (x: number, z: number) => map.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? [];
}

/** Closest point on segment: returns [dist, qx, qz]. */
function segDist(s: Seg, x: number, z: number): [number, number, number] {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
  const u = L > 0 ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / L, 0, 1) : 0;
  const qx = s.ax + u * dx, qz = s.az + u * dz;
  return [Math.hypot(x - qx, z - qz), qx, qz];
}

function place(rawTrees: number[][], world: World, terrain: Terrain, A: Archetype[]): Placed {
  // Riverfront avenue (palms), plazas (ornamental orange trees), roads (keep trunks off the asphalt),
  // buildings (no trees growing through roofs), and a coarse "is this town?" density map.
  const avenue: Seg[] = [], roads: Seg[] = [];
  for (const r of world.roads) {
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const s = { ax: r.pts[i], az: r.pts[i + 1], bx: r.pts[i + 2], bz: r.pts[i + 3], hw: r.width / 2 };
      if (r.name === 'Avenida da República') avenue.push(s);
      if (r.drivable && r.cls !== 'track' && r.cls !== 'service') roads.push(s);
    }
  }
  const avQuery = segGrid(avenue.map((s) => ({ ...s, hw: 26 })), 40);
  const roadQuery = segGrid(roads, 24);
  const plazas = world.areas.filter((a) => a.kind === 'plaza');
  const parks = world.areas.filter((a) => a.kind === 'park');
  const bbox = (pts: Float32Array) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < pts.length; i += 2) { a = Math.min(a, pts[i]); c = Math.max(c, pts[i]); b = Math.min(b, pts[i + 1]); d = Math.max(d, pts[i + 1]); } return [a, b, c, d]; };
  const plazaB = plazas.map((p) => bbox(p.pts)), parkB = parks.map((p) => bbox(p.pts));
  const BC = 30;
  const bmap = new Map<number, number[]>();
  const bkey = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  const density = new Map<number, number>();
  const DC = 80;
  world.buildings.forEach((b, bi) => {
    const [x0, z0, x1, z1] = bbox(b.pts);
    for (let cx = Math.floor(x0 / BC); cx <= Math.floor(x1 / BC); cx++) for (let cz = Math.floor(z0 / BC); cz <= Math.floor(z1 / BC); cz++) {
      const k = bkey(cx, cz); let a = bmap.get(k); if (!a) bmap.set(k, (a = [])); a.push(bi);
    }
    const dk = bkey(Math.floor((x0 + x1) / 2 / DC), Math.floor((z0 + z1) / 2 / DC));
    density.set(dk, (density.get(dk) ?? 0) + 1);
  });
  const inBuilding = (x: number, z: number) => {
    for (const bi of bmap.get(bkey(Math.floor(x / BC), Math.floor(z / BC))) ?? []) if (inPoly(world.buildings[bi].pts, x, z)) return true;
    return false;
  };
  const isTown = (x: number, z: number) => {
    let n = 0;
    const cx = Math.floor(x / DC), cz = Math.floor(z / DC);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) n += density.get(bkey(cx + dx, cz + dz)) ?? 0;
    return n >= 6;
  };
  const inAreas = (list: typeof plazas, boxes: number[][], x: number, z: number) => {
    for (let i = 0; i < list.length; i++) { const b = boxes[i]; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inPoly(list[i].pts, x, z)) return true; }
    return false;
  };

  const n0 = rawTrees.length;
  const out: Placed = {
    n: 0, kind: new Uint8Array(n0), x: new Float32Array(n0), y: new Float32Array(n0), z: new Float32Array(n0),
    mat: new Float32Array(n0 * 16), tint: new Float32Array(n0 * 3), sxz: new Float32Array(n0), sy: new Float32Array(n0),
    forest: new Uint8Array(n0), hash: new Float32Array(n0),
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const pickW = (h: number, opts: [number, number][]) => { let s = 0; for (const [, w] of opts) s += w; let x = h * s; for (const [k, w] of opts) { x -= w; if (x <= 0) return k; } return opts[opts.length - 1][0]; };

  for (const t of rawTrees) {
    const [xd, zd, rd, inForest] = t;
    // 5th field (if present): LiDAR canopy height in dm; 0 = nothing above 1.5 m (lawn / bush false positive).
    const lidar = t.length > 4 ? t[4] / 10 : -1;
    let x = xd / 10, z = zd / 10;
    const r = rd / 10;
    const h1 = hash2(x, z, 1), h2 = hash2(x, z, 2), h3 = hash2(x, z, 3), h4 = hash2(x, z, 4);
    if (terrain.isWater(x, z)) continue;
    const forest = inForest === 1;
    let kind: number;
    let onAvenue = false;
    for (const s of avQuery(x, z)) if (segDist(s, x, z)[0] < 25) { onAvenue = true; break; }
    // LiDAR 0 = nothing above 1.5 m: a lawn/bush false positive, except the planted palm row on the
    // riverfront, whose narrow crowns LiDAR often misses.
    const palmRow = onAvenue && r < 4 && !forest;
    if (!palmRow && (lidar === 0 || (lidar > 0 && lidar < 1.8))) continue;
    const town = isTown(x, z);
    const tallThin = lidar >= 7 && r <= 2.4 && lidar / Math.max(r, 0.6) > 3.4;
    if (forest) {
      kind = (r <= 2.4 || (lidar > 0 && lidar < 6)) ? Kind.StoneYoung : pickW(h1, [[Kind.StoneA, 0.38], [Kind.StoneB, 0.34], [Kind.Maritime, 0.28]]);
    } else if (palmRow) {
      kind = lidar > 10 ? Kind.Washingtonia : lidar > 0 && lidar < 8.5 ? Kind.Phoenix : (h1 < 0.55 ? Kind.Washingtonia : Kind.Phoenix);
    } else if (town && tallThin) {
      kind = lidar > 10 || h1 < 0.55 ? Kind.Washingtonia : Kind.Phoenix;
    } else if (lidar > 0 && lidar < 3.2 && !forest) {
      kind = town ? (h1 < 0.55 ? Kind.Orange : Kind.Olive) : (h1 < 0.5 ? Kind.Olive : Kind.Carob);
    } else if (inAreas(plazas, plazaB, x, z)) {
      kind = r < 3.2 ? (h1 < 0.75 ? Kind.Orange : Kind.Washingtonia) : pickW(h1, [[Kind.Ficus, 0.5], [Kind.Jacaranda, 0.3], [Kind.Plane, 0.2]]);
    } else if (!town) {
      kind = pickW(h1, [[Kind.StoneA, 0.14], [Kind.StoneB, 0.12], [Kind.StoneYoung, 0.1], [Kind.Carob, 0.28], [Kind.Olive, 0.26], [Kind.Broad, 0.1]]);
      if (r <= 1.8 && (kind === Kind.StoneA || kind === Kind.StoneB)) kind = Kind.StoneYoung;
    } else if (inAreas(parks, parkB, x, z)) {
      kind = pickW(h1, [[Kind.Jacaranda, 0.2], [Kind.Plane, 0.16], [Kind.Ficus, 0.12], [Kind.Broad, 0.18], [Kind.StoneA, 0.08], [Kind.StoneYoung, 0.06], [Kind.Phoenix, 0.08], [Kind.Washingtonia, 0.06], [Kind.Olive, 0.06]]);
    } else if (r <= 1.8) {
      kind = pickW(h1, [[Kind.Orange, 0.24], [Kind.Olive, 0.18], [Kind.Washingtonia, 0.12], [Kind.Phoenix, 0.06], [Kind.Jacaranda, 0.2], [Kind.Broad, 0.2]]);
    } else {
      kind = pickW(h1, [[Kind.Plane, 0.22], [Kind.Broad, 0.24], [Kind.Jacaranda, 0.2], [Kind.Ficus, 0.16], [Kind.Olive, 0.06], [Kind.Carob, 0.06], [Kind.StoneA, 0.06]]);
    }

    // Street trees: crown centres often hang over the road; their trunks stand on the pavement.
    if (!forest) {
      for (const s of roadQuery(x, z)) {
        const [d, qx, qz] = segDist(s, x, z);
        const need = s.hw + 0.9;
        if (d < need) {
          if (need - d > 4) continue;
          const nx = d > 1e-3 ? (x - qx) / d : 1, nz = d > 1e-3 ? (z - qz) / d : 0;
          x = qx + nx * need; z = qz + nz * need;
        }
      }
      if (inBuilding(x, z)) continue;
    }

    const Ak = A[kind];
    let sxz: number, sy: number;
    const palm = kind === Kind.Phoenix || kind === Kind.Washingtonia;
    if (palm) {
      sy = lidar >= 3 ? clamp(lidar / Ak.height, 0.4, 1.4) : lerp(0.62, 1.0, h2);
      sxz = sy * lerp(0.85, 1.1, h3);
    } else {
      let height: number, crownR = Math.max(r, 1.2);
      if (kind === Kind.StoneA || kind === Kind.StoneB) { crownR = r >= 6 ? lerp(3.8, 6.6, h2) : Math.max(r, 3.2); height = lerp(9, 14, h3) * (0.75 + 0.25 * crownR / 6); }
      else if (kind === Kind.StoneYoung) { crownR = Math.max(r, 1.6) * lerp(0.9, 1.3, h2); height = lerp(4.5, 8, h3); }
      else if (kind === Kind.Maritime) { crownR = Math.min(r, 4.2) * lerp(0.75, 1, h2); height = lerp(11, 17, h3); }
      else if (kind === Kind.Orange) { crownR = clamp(r, 1.3, 2.2); height = lerp(3, 4.5, h3); }
      else if (kind === Kind.Olive) { crownR = clamp(r, 1.6, 4); height = lerp(3.8, 6.5, h3); }
      else { if (r >= 6) crownR = lerp(4, 6.6, h2); height = clamp(2.2 + crownR * 1.7, 3.2, 15) * lerp(0.86, 1.12, h3); }
      if (lidar > 0) height = lidar;
      sxz = crownR / Ak.radius;
      sy = height / Ak.height;
      // keep proportions believable: squash at most a little
      const ratio = sy / sxz;
      if (ratio > 1.5) { const g = ratio / 1.5; sxz *= g; }
      if (ratio < 0.6) { const g = 0.6 / ratio; sxz /= g; }
    }
    const i = out.n++;
    const y = terrain.heightAt(x, z) - 0.05;
    out.kind[i] = kind; out.x[i] = x; out.y[i] = y; out.z[i] = z;
    out.sxz[i] = sxz; out.sy[i] = sy; out.forest[i] = forest ? 1 : 0; out.hash[i] = h4;
    q.setFromAxisAngle(up, h4 * Math.PI * 2);
    m4.compose(pos.set(x, y, z), q, sc.set(sxz * (h2 < 0.5 ? 1 : 1), sy, sxz));
    out.mat.set(m4.elements, i * 16);
    // Per-tree colour: a little brightness + hue drift, pines slightly darker inland.
    const b = lerp(0.84, 1.1, h3);
    const warm = (h2 - 0.5) * 0.12;
    out.tint.set([b * (1 + warm), b, b * (1 - warm * 1.4)], i * 3);
  }
  return out;
}

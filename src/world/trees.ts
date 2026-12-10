// Trees: ~34k real tree crowns detected from the 2023 aerial + infrared (public/world/trees.json), each
// turned into a species that fits where it stands (palms on the riverfront avenue, orange trees in the
// praça, stone/maritime pines in the Mata Nacional, a broadleaf mix in the streets and parks, olives,
// carobs and pines in the countryside), drawn as procedural models (see trees/).
//
// LOD: near trees (< ~180 m) are full models, one InstancedMesh per archetype × {bark, leaves}, refilled
// from a spatial grid whenever the camera has moved a few metres. Every tree also has a camera-facing
// impostor (one instanced draw for all 34k) baked from the real models into an atlas on the first frame;
// the two crossfade with a screen-door dither over the fade band. Far forest is thinned with distance.
//
// Street trees (trees/streets.ts): a planted row is one species per street, like the real ones, with its
// trunks on the pavement clear of the asphalt and a pit (caldeira) where they stand in calçada. The small
// street trees the crown detector missed (the orange trees round the praça, young trees in sidewalk pits)
// come from public/world/street-trees.json (tools/bake-street-trees.mjs, same 2023 infrared photo).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { sampleField, type GroundMasks } from './ground/masks';
import { buildArchetypes, Kind, KIND_COUNT, type Archetype } from './trees/models';
import { foliageAtlas, barkTextures, type BarkKind, type BarkTex } from './trees/textures';
import { treeMaterial, treeDepthMaterial, impostorMaterial, bakeMaterial, treeUniforms } from './trees/materials';
import { hash2, clamp, lerp } from './trees/util';
import { streetRows, type StreetRows } from './trees/streets';
import { stadiumHardSD } from './landmarks/stadium';
import { lanePolys } from './en125Lane';
import { REF_RINGS } from './landmarks/ref/index';

export interface Trees {
  group: THREE.Group;
  update(time: number, camera: THREE.Camera): void;
  /** Trunk positions (street furniture keeps clear of them). */
  trunks: { n: number; x: Float32Array; z: Float32Array };
  /** Street trees standing in calçada: x, z, pit side (m), yaw per tree, for the pits (trees/pits.ts). */
  pits: Float32Array;
  /** The street rows and their species ("street: species (median height)"), for checking. */
  rows: string[];
  /** The leaf material (foliage atlas, wind, translucency, lamps) and its shadow twin: the shrubs wear them too. */
  foliage: { material: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial };
}

const IMP_COLS = 4;
const IMP_SIZE = 2048;
const GRID = 64; // spatial grid cell (m)
const REBUILD_MOVE = 6; // m of camera travel before the near set is refilled
/** LiDAR field of the street-trees.json entries: no LiDAR verdict, height from the species. */
const EXTRA = -20;
/** Hand-placed palms the LiDAR misses (slim trunks, no crown above 1.5 m to see): Av. Eng. Sebastião Ramirez' median
 *  (Street View rd034 and the DGT 2023 photo, 8 Dec 2026: a row of Canary date palms in calçada, ~8 m apart), on the
 *  midline between its two carriageways (not the one that stood on the zebra at (225.4, 738)). Metres. */
const PALM = -21;
/** A tree of the EN125's planted rows (en125RowTrees). */
const EN125ROW = -22;
/** The EN125's two street-tree rows between its first roundabouts west of town (x -1956 .. -2226; 8 Dec 2026, Street
 *  View pairs every 25 m both ways): one small broadleaf species, south in the paver strip between the road and the red
 *  lane (en125Lane.ts STRIPS), north at the kerb side of the paver pavement, ~15 m apart. The west strip's LiDAR found
 *  12 of them (3-5.6 m off OSM's line, some under the old 9 m road): those are moved square onto their row and the gaps
 *  filled; none in a side street's mouth. Returns the trees, and drops the LiDAR ones they replace from `raw`. */
function en125RowTrees(raw: number[][], worlds: World[]): number[][] {
  const X0 = -2226, X1 = -1956, SPACING = 15;
  const xsOf = (r: World['roads'][number]) => Array.from({ length: r.pts.length / 2 }, (_, k) => r.pts[k * 2]);
  const zsOf = (r: World['roads'][number]) => Array.from({ length: r.pts.length / 2 }, (_, k) => r.pts[k * 2 + 1]);
  const en = worlds.flatMap((W) => W.roads).filter((r) => r.drivable && r.cls === 'primary' && !r.roundabout && xsOf(r).some((x) => x > X0 - 10 && x < X1 + 10) && zsOf(r).every((z) => z > 400 && z < 700));
  if (!en.length) return [];
  const others = worlds.flatMap((W) => W.roads).filter((r) => r.drivable && !en.includes(r));
  // the centre at x, its south normal and the half width
  const at = (x: number) => { let best: { z: number; nx: number; nz: number; hw: number } | null = null;
    for (const r of en) for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], bx = r.pts[i]; if ((ax - x) * (bx - x) > 0) continue;
      const az = r.pts[i - 1], bz = r.pts[i + 1], t = (x - ax) / (bx - ax || 1), L = Math.hypot(bx - ax, bz - az) || 1; let nx = -(bz - az) / L, nz = (bx - ax) / L; if (nz < 0) { nx = -nx; nz = -nz; }
      best = { z: az + (bz - az) * t, nx, nz, hw: r.width / 2 }; }
    return best; };
  const sideStreet = (x: number, z: number) => others.some((r) => { for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < r.width / 2 + 2.5) return true; } return false; });
  const rows: Record<'s' | 'n', number[]> = { s: [], n: [] };
  for (let i = raw.length - 1; i >= 0; i--) {
    const x = raw[i][0] / 10, z = raw[i][1] / 10; if (x < X0 || x > X1) continue;
    const c = at(x); if (!c) continue;
    const off = (z - c.z) * c.nz; if (Math.abs(off) > c.hw + 6.5) continue;
    rows[off > 0 ? 's' : 'n'].push(x); raw.splice(i, 1);
  }
  const out: number[][] = [];
  for (const side of ['s', 'n'] as const) {
    const xs = [X1, ...rows[side].sort((a, b) => b - a), X0], put: number[] = [];
    for (let k = 0; k + 1 < xs.length; k++) { const a = xs[k], b = xs[k + 1], n = Math.max(1, Math.round((a - b) / SPACING));
      for (let j = k === 0 ? 0 : 1; j <= n; j++) put.push(a - ((a - b) * j) / n); }
    for (const x of put) {
      const c = at(x); if (!c) continue;
      const off = side === 's' ? c.hw + 1.0 : -(c.hw + 1.0), tx = x + c.nx * off, tz = c.z + c.nz * off;
      if (sideStreet(tx, tz)) continue;
      out.push([Math.round(tx * 10), Math.round(tz * 10), 14, 0, EN125ROW]);   // (young trees: ~3 m crowns, ~4.5 m tall)
    }
  }
  return out;
}
const HAND_PALMS: [number, number][] = [[248.7, 732], [240.9, 733.9], [233.2, 735.9], [217.6, 739.9], [209.9, 741.9], [202.1, 743.9], [194.4, 745.8], [186.6, 747.8], [178.9, 749.7], [171.1, 751.7], [163.3, 753.7], [155.6, 755.6], [147.8, 757.6], [140.1, 759.6], [132.3, 761.5], [124.3, 763.4]];

interface Placed {
  n: number;
  kind: Uint8Array;
  x: Float32Array; y: Float32Array; z: Float32Array;
  mat: Float32Array; // 16 per tree
  tint: Float32Array; // 3 per tree
  sxz: Float32Array; sy: Float32Array;
  forest: Uint8Array;
  hash: Float32Array;
  pits: Float32Array;
  /** "street: species (median height)" per street row, for debugging. */
  rows: string[];
}

/** `more`: other worlds whose roads and no-tree areas (pitches, courts, water) count too (the west strip's). */
export async function buildTrees(world: World, terrain: Terrain, masks?: GroundMasks, northClear?: (x: number, z: number) => boolean, more: World[] = [], posts: { x: number; z: number }[] = []): Promise<Trees> {
  const group = new THREE.Group();
  group.name = 'trees';
  const res = await fetch('/world/trees.json');
  if (!res.ok) throw new Error(`trees.json: ${res.status}`);
  const raw: { trees: number[][] } = await res.json();
  // Small street trees from the infrared photo (optional file): [x, z, r] dm, no LiDAR verdict (-1).
  try {
    const s = await fetch('/world/street-trees.json');
    if (s.ok) for (const t of ((await s.json()) as { trees: number[][] }).trees) raw.trees.push([t[0], t[1], t[2], 0, EXTRA]);
  } catch { /* optional */ }
  for (const [x, z] of HAND_PALMS) raw.trees.push([Math.round(x * 10), Math.round(z * 10), 18, 0, PALM]);
  // The Mata's pines south of the near box, from the photo (tools/bake-ponta.mjs; optional file): trees.json's format.
  try {
    const s = await fetch('/world/ponta-trees.json');
    if (s.ok) for (const t of ((await s.json()) as { trees: number[][] }).trees) raw.trees.push(t);
  } catch { /* optional */ }
  // The north (world/norte.ts) from its photo (tools/bake-norte-trees.mjs; optional file): the carob and olive
  // orchards and scattered trees of the hills round Castro Marim and Ayamonte, the pines on the A22's verges.
  try {
    // (`northClear`: where it keeps clear, its motorways' verges)
    const s = await fetch('/world/norte-trees.json');
    if (s.ok) for (const t of ((await s.json()) as { trees: number[][] }).trees) if (!northClear?.(t[0] / 10, t[1] / 10)) raw.trees.push(t);
  } catch { /* optional */ }
  // The west strip to Monte Gordo's roundabouts (world/oeste.ts) from its LiDAR + infrared (tools/bake-oeste.mjs;
  // optional file): the Mata's pines along Estrada da Mata, the orchards and street trees along the EN125.
  try {
    // (only its own ground: east of x -1831 the town's and Ponta da Areia's trees already stand, the forest came out
    //  doubled; and not over Monte Gordo's centre, south-west of the cut line (tools/oeste-cut.mjs), which the game
    //  doesn't build: a forest with no streets. Inconsistency audit, 8 Dec 2026)
    const s = await fetch('/world/oeste-trees.json');
    const mgX = (z: number) => (z < 829 ? -1e9 : z > 1710 ? -2540 : -3133 + ((z - 829) / (1710 - 829)) * (3133 - 2540));
    if (s.ok) for (const t of ((await s.json()) as { trees: number[][] }).trees) { const x = t[0] / 10, z = t[1] / 10; if (x > -1831 || x < mgX(z)) continue; raw.trees.push(t); }
  } catch { /* optional */ }
  // Not trees: crowns the photo review found to be structures built as landmarks (findings_outer fixes[1]:
  // the old railway water tower at Rotunda Norte, landmarks/waterTower.ts).
  // Removed on request: the big broadleaf on Rua dos Pombais' north pavement (the date palm beside it stays).
  raw.trees.push(...en125RowTrees(raw.trees, more));
  const GONE = new Set(['-9343,-3277', '-6409,-3829']);
  raw.trees = raw.trees.filter((t) => !GONE.has(t[0] + ',' + t[1]));

  const archetypes = buildArchetypes();
  const placed = place(raw.trees, world, terrain, archetypes, masks, more, posts);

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
  // The atlas the impostors read: a plain target. The bake draws into a 4x multisampled one (smooth leaf edges) and
  // copies the result here, then frees it: kept, its multisample colour + depth buffers held ~130 MB of graphics
  // memory for the whole session, for a picture drawn once (perf 8 Dec).
  const rt = new THREE.WebGLRenderTarget(IMP_SIZE, IMP_SIZE, {
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    colorSpace: THREE.SRGBColorSpace, depthBuffer: false,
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
    const ms = new THREE.WebGLRenderTarget(IMP_SIZE, IMP_SIZE, { samples: 4, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, depthBuffer: true });
    r.setRenderTarget(ms);
    r.setClearColor(0x000000, 0);
    r.autoClear = true;
    r.render(scene, cam);
    // copy (exact: no blending, sRGB in and out) into the atlas, whose mipmaps three makes after the draw
    const copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: ms.texture } }, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `uniform sampler2D t; varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(t, vUv);
  #include <colorspace_fragment>
}`,
    }));
    copy.frustumCulled = false;
    const cs = new THREE.Scene(); cs.add(copy);
    r.setRenderTarget(rt);
    r.render(cs, cam);
    copy.geometry.dispose(); (copy.material as THREE.Material).dispose(); ms.dispose();
    r.setRenderTarget(prevTarget);
    r.setClearColor(prevColor, prevAlpha);
    r.autoClear = prevAuto;
    for (const m of mats) m.dispose();
  };

  return {
    group,
    trunks: { n: placed.n, x: placed.x, z: placed.z },
    pits: placed.pits,
    rows: placed.rows,
    foliage: { material: leafMat, depth: leafDepth },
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

function place(rawTrees: number[][], world: World, terrain: Terrain, A: Archetype[], masks?: GroundMasks, more: World[] = [], posts: { x: number; z: number }[] = []): Placed {
  // Riverfront avenue (palms), plazas (ornamental orange trees), roads (keep trunks off the asphalt),
  // buildings (no trees growing through roofs), and a coarse "is this town?" density map.
  const avenue: Seg[] = [], roads: Seg[] = [];
  // (every drivable way, tracks and service roads too, and the other worlds' (the west strip's): the inconsistency audit
  //  of 8 Dec 2026 found 70 trunks in lanes, all on ways this check skipped)
  for (const W of [world, ...more]) for (const r of W.roads) {
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const s = { ax: r.pts[i], az: r.pts[i + 1], bx: r.pts[i + 2], bz: r.pts[i + 3], hw: r.width / 2 };
      if (W === world && r.name === 'Avenida da República') avenue.push(s);
      if (r.drivable) roads.push(s);
      // cycleways too: no trunk standing on a ciclovia (Diogo, 10 Dec; data/audit/agent/a11: 113 on OSM cycleways)
      else if (r.cls === 'cycleway') roads.push({ ...s, hw: Math.max(s.hw, 0.9) });
    }
  }
  // ...nor on the EN125's red lane, which OSM doesn't trace where it really runs (a11: 42 on it)
  { const ln = lanePolys([world, ...more]);
    for (const p of ln.pts) for (let i = 0; i + 3 < p.length; i += 2) roads.push({ ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw: ln.w / 2 }); }
  // no trees on sports pitches and courts or standing in water (the audit: 70 on pitches, 10 on courts, 50 in water)
  const noTree = [world, ...more].flatMap((W) => W.areas.filter((a) => a.kind === 'pitch' || a.kind === 'court' || a.kind === 'water' || a.kind === 'pool'));
  const noTreeB = noTree.map((a) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < a.pts.length; i += 2) { x0 = Math.min(x0, a.pts[i]); x1 = Math.max(x1, a.pts[i]); z0 = Math.min(z0, a.pts[i + 1]); z1 = Math.max(z1, a.pts[i + 1]); } return [x0, z0, x1, z1]; });
  const postGrid = new Map<string, { x: number; z: number }[]>(); for (const p of posts) { const k = `${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`; let l = postGrid.get(k); if (!l) postGrid.set(k, (l = [])); l.push(p); }
  const postNear = (x: number, z: number) => { const gx = Math.floor(x / 4), gz = Math.floor(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of postGrid.get(`${gx + a},${gz + b}`) ?? []) if (Math.hypot(p.x - x, p.z - z) < 1.0) return true; return false; };
  const inNoTree = (x: number, z: number) => noTree.some((a, i) => { const b = noTreeB[i]; return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inPoly(a.pts, x, z) && !a.holes.some((h) => inPoly(h, x, z)); });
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
  // (every world's buildings: two trees stood inside the west strip's 1293419391, audit 2nd pass)
  const allB: { pts: Float32Array }[] = [world.buildings, ...more.map((W) => W.buildings)].flat(), nOsm = allB.length;
  for (const pts of REF_RINGS) allB.push({ pts });
  allB.forEach((b, bi) => {
    const [x0, z0, x1, z1] = bbox(b.pts);
    for (let cx = Math.floor(x0 / BC); cx <= Math.floor(x1 / BC); cx++) for (let cz = Math.floor(z0 / BC); cz <= Math.floor(z1 / BC); cz++) {
      const k = bkey(cx, cz); let a = bmap.get(k); if (!a) bmap.set(k, (a = [])); a.push(bi);
    }
    if (bi >= nOsm) return;   // (the rebuilt outlines repeat OSM buildings: not counted twice for the town density)
    const dk = bkey(Math.floor((x0 + x1) / 2 / DC), Math.floor((z0 + z1) / 2 / DC));
    density.set(dk, (density.get(dk) ?? 0) + 1);
  });
  const inBuilding = (x: number, z: number) => {
    for (const bi of bmap.get(bkey(Math.floor(x / BC), Math.floor(z / BC))) ?? []) if (inPoly(allB[bi].pts, x, z)) return true;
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
  // The Praça Marquês de Pombal (the plaza round the origin): its ring of clipped orange trees.
  const praca = plazas.find((p) => inPoly(p.pts, 0, 0)) ?? null;
  // the praça's own axes (its longest side), for its pits
  let pracaYaw = 0;
  if (praca) {
    let best = 0;
    for (let i = 0; i < praca.pts.length; i += 2) {
      const j = (i + 2) % praca.pts.length, dx = praca.pts[j] - praca.pts[i], dz = praca.pts[j + 1] - praca.pts[i + 1], L = Math.hypot(dx, dz);
      if (L > best) { best = L; pracaYaw = -Math.atan2(dz, dx); }
    }
  }
  // Pine-forest crowns per 30 m cell: rows along the Mata are pines like their neighbours.
  const FC = 30, forestCount = new Map<number, number>();
  for (const t of rawTrees) if (t[3] === 1) { const k = bkey(Math.floor(t[0] / 10 / FC), Math.floor(t[1] / 10 / FC)); forestCount.set(k, (forestCount.get(k) ?? 0) + 1); }
  const forestNear = (x: number, z: number) => {
    const cx = Math.floor(x / FC), cz = Math.floor(z / FC); let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) n += forestCount.get(bkey(cx + dx, cz + dz)) ?? 0;
    return n / 9;
  };
  const nearPines = (x: number, z: number) => forestNear(x, z) >= 6;
  const rows: StreetRows = streetRows(world, rawTrees.filter((t) => !(t.length > 5 && t[5])), nearPines);   // (not the north's)
  // Asphalt SDF of the near ground (metres beyond the drivable ribbons' edges; negative on the asphalt) and
  // the calçada / lawn weights: where a trunk may stand, and whether it stands in a pit.
  const sdfAt = masks ? (x: number, z: number) => sampleField(masks.sdf, masks.w, masks.h, masks.box, x, z) : null;
  const inMasks = (x: number, z: number) => !!masks && x > masks.box.minx + 2 && x < masks.box.maxx - 2 && z > masks.box.minz + 2 && z < masks.box.maxz - 2;
  const maskA = masks ? (masks.maskA.image.data as Uint8Array) : null;
  const paved = (x: number, z: number) => {
    if (!masks || !maskA) return false;
    const ix = Math.floor(x - masks.box.minx), iz = Math.floor(z - masks.box.minz);
    if (ix < 0 || iz < 0 || ix >= masks.w || iz >= masks.h) return false;
    const j = (iz * masks.w + ix) * 4;
    return maskA[j] > 115 && maskA[j + 1] < 80;
  };
  const pits: number[] = [];

  const n0 = rawTrees.length;
  const out: Placed = {
    n: 0, kind: new Uint8Array(n0), x: new Float32Array(n0), y: new Float32Array(n0), z: new Float32Array(n0),
    mat: new Float32Array(n0 * 16), tint: new Float32Array(n0 * 3), sxz: new Float32Array(n0), sy: new Float32Array(n0),
    forest: new Uint8Array(n0), hash: new Float32Array(n0), pits: new Float32Array(0), rows: [],
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const pickW = (h: number, opts: [number, number][]) => { let s = 0; for (const [, w] of opts) s += w; let x = h * s; for (const [k, w] of opts) { x -= w; if (x <= 0) return k; } return opts[opts.length - 1][0]; };

  for (const t of rawTrees) {
    const [xd, zd, rd, inForest] = t;
    // 5th field (if present): LiDAR canopy height in dm; 0 = nothing above 1.5 m (lawn / bush false positive).
    // EXTRA: a small street tree from street-trees.json (no LiDAR verdict).
    const extra = t.length > 4 && t[4] === EXTRA, handPalm = t.length > 4 && t[4] === PALM, en125Row = t.length > 4 && t[4] === EN125ROW;
    const lidar = extra || handPalm || en125Row ? -1 : t.length > 4 ? t[4] / 10 : -1;
    let x = xd / 10, z = zd / 10;
    if (inNoTree(x, z)) continue;
    if (postNear(x, z)) continue;   // (no trunk through a lamp post: 37 found within 1 m)
    if (stadiumHardSD(x, z) < 0) continue;   // (not on the stadium's pitch / track: no area polygon there, audit 2nd pass)
    const r = rd / 10;
    const h1 = hash2(x, z, 1), h2 = hash2(x, z, 2), h3 = hash2(x, z, 3), h4 = hash2(x, z, 4);
    if (terrain.isWater(x, z)) continue;
    const forest = inForest === 1;
    // 6th field: the north's countryside (2) and its pines (3), from norte-trees.json: none of the town's rules
    const north = t.length > 5 ? t[5] : 0;
    let kind: number;
    let onAvenue = false;
    if (!north) for (const s of avQuery(x, z)) if (segDist(s, x, z)[0] < 25) { onAvenue = true; break; }
    // LiDAR 0 = nothing above 1.5 m: a lawn/bush false positive, except the planted palm row on the
    // riverfront, whose narrow crowns LiDAR often misses.
    const palmRow = onAvenue && r < 4 && !forest;
    if (!palmRow && (lidar === 0 || (lidar > 0 && lidar < 1.8))) continue;
    const town = !north && isTown(x, z);
    // tall and thin in town = a palm, except along the Mata, where tall narrow crowns are young pines
    const tallThin = lidar >= 7 && r <= 2.4 && lidar / Math.max(r, 0.6) > 3.4 && (forest || forestNear(x, z) < 3);
    const inPraca = !forest && !north && !!praca && inPoly(praca.pts, x, z);
    const byPines = !forest && !north && !palmRow && !inPraca && nearPines(x, z) && !inAreas(parks, parkB, x, z);
    const row = !forest && !palmRow && !inPraca && !byPines && town ? rows.rowOf(x, z, lidar) : null;
    // a tall narrow crown stays a palm unless its street's row was checked by eye
    const rowMember = !!row && (row.checked || !tallThin) && !inAreas(parks, parkB, x, z);
    let pit = 0;
    if (handPalm) {
      kind = Kind.Phoenix; pit = 1.0;
    } else if (en125Row) {
      kind = Kind.Broad;
    } else if (north === 3) {
      kind = r <= 2.4 ? Kind.StoneYoung : pickW(h1, [[Kind.StoneA, 0.4], [Kind.StoneB, 0.35], [Kind.Maritime, 0.25]]);
    } else if (north === 2) {
      // one species per orchard (~140 m patches), a few strays; the odd almond / fig (broadleaf) and young pine
      const main = hash2(Math.floor(x / 140), Math.floor(z / 140), 7) < 0.5 ? Kind.Carob : Kind.Olive;
      kind = h1 < 0.82 ? main : pickW(h2, [[Kind.Carob, 0.3], [Kind.Olive, 0.3], [Kind.Broad, 0.25], [Kind.StoneYoung, 0.15]]);
    } else if (forest) {
      // (the Mata on Street View, rd011-rd019, 8 Dec 2026: mostly tall straight trunks with small high crowns; the
      //  maritime pine's shape, not the open-grown umbrella's)
      kind = (r <= 2.4 || (lidar > 0 && lidar < 6)) ? Kind.StoneYoung : pickW(h1, [[Kind.Maritime, 0.6], [Kind.StoneA, 0.22], [Kind.StoneB, 0.18]]);
    } else if (palmRow) {
      kind = lidar > 10 ? Kind.Washingtonia : lidar > 0 && lidar < 8.5 ? Kind.Phoenix : (h1 < 0.55 ? Kind.Washingtonia : Kind.Phoenix);
    } else if (inPraca && (r < 3.2 || extra)) {
      kind = Kind.Orange; pit = 0.9;
    } else if (byPines) {
      // along the Mata, just outside its outline: the same stone pines as the forest next to them
      kind = (r <= 2.4 || (lidar > 0 && lidar < 6)) ? Kind.StoneYoung : (h1 < 0.5 ? Kind.StoneA : Kind.StoneB);
    } else if (rowMember && row) {
      kind = row.kind;
      pit = row.pit;
    } else if (extra) {
      // a young street tree in a sidewalk pit, on a street without a measured row: the town's usual citrus
      kind = Kind.Orange; pit = 1.0;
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

    // All trees (including Mata Nacional forest corridors like Av. das Comunidades Portuguesas & Estrada da Mata):
    // keep trunks off drivable asphalt; only street trees get calçada tree pits.
    if (!north) {
      const palm = kind === Kind.Phoenix || kind === Kind.Washingtonia;
      const NEED = palm ? 0.85 : 0.7;
      if (sdfAt && inMasks(x, z)) {
        let d = sdfAt(x, z), moved = 0;
        for (let k = 0; k < 6 && d < NEED; k++) {
          let gx = sdfAt(x + 0.6, z) - sdfAt(x - 0.6, z), gz = sdfAt(x, z + 0.6) - sdfAt(x, z - 0.6);
          let gl = Math.hypot(gx, gz);
          if (gl < 0.15) {
            // on a centreline the field is flat: step away from the nearest street segment instead
            let best: Seg | null = null, bd = Infinity;
            for (const s of roadQuery(x, z)) { const sd = segDist(s, x, z)[0]; if (sd < bd) { bd = sd; best = s; } }
            if (!best) break;
            const [, qx, qz] = segDist(best, x, z);
            gx = x - qx; gz = z - qz; gl = Math.hypot(gx, gz);
            if (gl < 1e-3) { gx = -(best.bz - best.az); gz = best.bx - best.ax; gl = Math.hypot(gx, gz) || 1; }
          }
          const step = NEED - d + 0.05;
          x += (gx / gl) * step; z += (gz / gl) * step; moved += step;
          d = sdfAt(x, z);
        }
        if (d < NEED - 0.15 || moved > 4.6) continue;   // deep in the road: a crown we can't stand anywhere
      } else {
        let skip = false;
        for (const s of roadQuery(x, z)) {
          const [d, qx, qz] = segDist(s, x, z);
          const need = s.hw + 0.9;
          if (d < need) {
            if (need - d > 4) { skip = true; break; }
            const nx = d > 1e-3 ? (x - qx) / d : 1, nz = d > 1e-3 ? (z - qz) / d : 0;
            x = qx + nx * need; z = qz + nz * need;
          }
        }
        if (skip) continue;
      }
      // Final hard centerline guard: never let a trunk sit on drivable asphalt (e.g. narrow divided-avenue medians).
      let onRoad = false;
      for (const s of roadQuery(x, z)) { if (segDist(s, x, z)[0] < s.hw + 0.55) { onRoad = true; break; } }
      if (onRoad || inBuilding(x, z)) continue;
      // a pit where the trunk stands in calçada (sidewalk, plaza, pedestrian street), square to the street
      if (!forest && pit > 0 && paved(x, z)) {
        let yaw = pracaYaw, bd = Infinity;
        if (!inPraca) for (const s of roadQuery(x, z)) { const sd = segDist(s, x, z)[0]; if (sd < bd) { bd = sd; yaw = -Math.atan2(s.bz - s.az, s.bx - s.ax); } }
        pits.push(x, z, pit, yaw);
      }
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
      else if (kind === Kind.Orange) {
        // clipped town citrus: a round crown on a clear trunk, ~3-4 m (the praça's are kept smaller)
        crownR = inPraca ? clamp(r, 1.1, 1.5) : clamp(r, 1.2, 2.0);
        height = inPraca ? lerp(3.0, 3.6, h3) : lerp(3, 4.3, h3);
      }
      else if (kind === Kind.Olive) { crownR = clamp(r, 1.6, 4); height = lerp(3.8, 6.5, h3); }
      else { if (r >= 6) crownR = lerp(4, 6.6, h2); height = clamp(2.2 + crownR * 1.7, 3.2, 15) * lerp(0.86, 1.12, h3); }
      if (lidar > 0) height = kind === Kind.Orange && inPraca ? Math.min(lidar, 4.2) : lidar;
      if (extra && kind !== Kind.Orange) { crownR = clamp(r, 1.1, 2.4); height = clamp(2.4 + crownR * 1.8, 3.2, 6.5); }
      // a planted row: the street's own crown proportions, not a random spread
      if (rowMember && row) crownR = Math.min(crownR, Math.max(1.4, height * 0.42));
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
    // Per-tree colour: a little brightness + hue drift, pines slightly darker inland. Rows share their
    // street's tint with only a small spread (same nursery, same pruning).
    if (rowMember && row) {
      const b = lerp(0.95, 1.05, h3);
      out.tint.set([row.tint[0] * b, row.tint[1] * b, row.tint[2] * b], i * 3);
    } else {
      const b = lerp(0.84, 1.1, h3);
      const warm = (h2 - 0.5) * 0.12;
      out.tint.set([b * (1 + warm), b, b * (1 - warm * 1.4)], i * 3);
    }
  }
  out.pits = Float32Array.from(pits);
  const byKind: Record<string, number> = {};
  for (const r of rows.rows.values()) {
    const name = A[r.kind].name;
    byKind[name] = (byKind[name] ?? 0) + 1;
    out.rows.push(`${r.name}: ${name} (${r.hMed.toFixed(1)} m)`);
  }
  console.info(`[trees] ${out.n} placed; street rows ${rows.rows.size} ${JSON.stringify(byKind)}; pits ${pits.length / 4}`);
  return out;
}

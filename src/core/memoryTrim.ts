// RAM trim for the static town. three.js keeps a CPU copy of every vertex buffer and every texture image after
// it has sent them to the GPU, and VILA's town never touches them again: measured 4 Dec on the live build, the
// tab held ~1.1 GB of vertex arrays + ~0.86 GB of decoded images (canvases, <img>, ImageBitmaps) that were
// already on the GPU, out of 3.4 GB. This frees those copies for the static world only, once they are uploaded.
// Nothing on screen changes: the GPU keeps exactly what it drew before.
//
// Rules (conservative on purpose):
//  - only meshes under a STATIC group (ALLOW below: terrain, roads, buildings, landmarks, ...), never under a
//    moving / runtime one (DENY: vehicles, people, weapons, fx, rain, trees, grass, water, breakables, ...);
//    unnamed groups (car, player, peds, traffic, bikes) are never allowed;
//  - never skinned meshes, instanced attributes, interleaved buffers or DynamicDraw buffers;
//  - an attribute / texture is freed only after the GPU has it (upload marks below) and only if its version did
//    not change between two passes (nothing is still editing it);
//  - a texture image is freed only when every texture in the scene that shares it is static and uploaded.
// Anything that reads a freed array later gets an empty array and ONE console warning naming it (QA hook).
// `?keepcpu` turns all of it off for A/B runs. Indices of static meshes are also stored as Uint16 when they fit,
// before their first upload (lossless, half the index memory on CPU and GPU).
import * as THREE from 'three';

const OFF = new URLSearchParams(location.search).has('keepcpu');

const ALLOW = new Set([
  'terrain', 'roads', 'kerbs', 'sidewalks', 'ground-decals', 'buildings', 'balconies', 'balconies-parapet', 'dormers',
  'arcades', 'facade-relief', 'ponta', 'shore', 'jetties', 'landmarks', 'signs', 'shop-signs', 'stadium', 'complexo',
  'roundabout-monuments', 'suldrive', 'ref-shells', 'tree-pits', 'beach-ramps', 'clutter', 'streetlife', 'teofilo-paving',
]);
const DENY = new Set([
  'lamps', 'lamp-map-painter', 'trees', 'trees-impostors', 'grass', 'shrubs', 'water', 'rain', 'breakables', 'breakable-warm',
  'balls', 'weapon-fx', 'traffic-fleet', 'car-visual', 'burger-shop',
]);

// ---- upload marks: three calls attribute.onUploadCallback() after every buffer upload (WebGLAttributes) ----
const UP = Symbol('uploaded'), FREED = Symbol('freed');
type Marked = { [UP]?: boolean; [FREED]?: boolean };
let installed = false;
/** Call once, before anything is rendered. */
export function installUploadMarks(): void {
  if (OFF || installed) return;
  installed = true;
  THREE.BufferAttribute.prototype.onUploadCallback = function (this: THREE.BufferAttribute & Marked) { this[UP] = true; };
}
const uploaded = (a: THREE.BufferAttribute) => !!(a as THREE.BufferAttribute & Marked)[UP];

// ---- freed-array guard ----
const warned = new Set<string>();
function guard(target: object, key: 'array' | 'data', stub: unknown, label: string): void {
  (target as Marked)[FREED] = true;
  Object.defineProperty(target, key, {
    configurable: true, enumerable: true,
    get() { if (!warned.has(label)) { warned.add(label); console.warn('[memoryTrim] freed data read:', label, new Error().stack?.split('\n').slice(2, 5).join(' | ')); } return stub; },
    set(v) { delete (target as Marked)[FREED]; Object.defineProperty(target, key, { configurable: true, enumerable: true, writable: true, value: v }); },
  });
}

function isStatic(o: THREE.Object3D): boolean {
  let allowed = false;
  for (let x: THREE.Object3D | null = o; x; x = x.parent) {
    if (DENY.has(x.name)) return false;
    if (ALLOW.has(x.name)) allowed = true;
  }
  return allowed;
}
const freeable = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | null | undefined): a is THREE.BufferAttribute =>
  !!a && !(a as Marked)[FREED] && !(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && !(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute
  && (a as THREE.BufferAttribute).usage === THREE.StaticDrawUsage && !!(a.array as ArrayLike<number>)?.length;

type Src = THREE.Texture['source'];
type Mesh = THREE.Mesh | THREE.Points | THREE.LineSegments;
function staticMeshes(scene: THREE.Object3D): Mesh[] {
  const out: Mesh[] = [];
  scene.traverse((o) => {
    const m = o as Mesh;
    if (!m.geometry || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as unknown as THREE.BatchedMesh).isBatchedMesh || !isStatic(m)) return;
    out.push(m);
  });
  return out;
}

/** Lossless: Uint32 indices of static meshes with < 65,536 vertices become Uint16 (only before their first upload). */
export function packIndices(scene: THREE.Scene): number {
  if (OFF) return 0;
  let saved = 0; const seen = new Set<THREE.BufferGeometry>();
  for (const m of staticMeshes(scene)) {
    const g = m.geometry; if (seen.has(g)) continue; seen.add(g);
    const ix = g.index, n = g.attributes.position?.count ?? 0;
    if (!ix || !(ix.array instanceof Uint32Array) || n >= 65536 || uploaded(ix) || ix.usage !== THREE.StaticDrawUsage) continue;
    const a = new THREE.Uint16BufferAttribute(Uint16Array.from(ix.array), 1);
    a.updateRanges.push(...ix.updateRanges);
    g.setIndex(a);
    saved += ix.array.byteLength / 2;
  }
  return saved;
}

// ---- the trim passes ----
const stats = { geoBytes: 0, texBytes: 0, attrs: 0, images: 0 };
export const memoryTrim = { stats, warned };

const EMPTY = new Map<Function, ArrayLike<number>>();
const emptyOf = (arr: ArrayLike<number>) => { const C = arr.constructor as new (n: number) => ArrayLike<number>; let e = EMPTY.get(C); if (!e) EMPTY.set(C, e = new C(0)); return e; };

function freeAttr(a: THREE.BufferAttribute, label: string): void {
  stats.geoBytes += (a.array as unknown as ArrayBufferView).byteLength; stats.attrs++;
  guard(a, 'array', emptyOf(a.array), label);
}

type Snap = { attrs: Map<THREE.BufferAttribute, number>; texs: Map<THREE.Texture, number> };
function texturesOf(mat: THREE.Material): THREE.Texture[] {
  const out: THREE.Texture[] = [];
  const m = mat as unknown as Record<string, unknown> & { uniforms?: Record<string, { value: unknown }> };
  for (const k in m) { const t = m[k] as THREE.Texture; if (t && t.isTexture) out.push(t); }
  if (m.uniforms) for (const k in m.uniforms) { const t = m.uniforms[k]?.value as THREE.Texture; if (t && t.isTexture) out.push(t); }
  return out;
}
const materialsOf = (o: THREE.Object3D): THREE.Material[] => { const mm = (o as THREE.Mesh).material; return mm ? (Array.isArray(mm) ? mm : [mm]) : []; };

function snapshot(scene: THREE.Object3D): Snap {
  const attrs = new Map<THREE.BufferAttribute, number>(), texs = new Map<THREE.Texture, number>();
  for (const m of staticMeshes(scene)) {
    const g = m.geometry;
    for (const k in g.attributes) { const a = g.attributes[k]; if (freeable(a)) attrs.set(a, a.version); }
    if (freeable(g.index)) attrs.set(g.index, g.index.version);
    for (const mat of materialsOf(m)) for (const t of texturesOf(mat)) texs.set(t, t.version);
  }
  return { attrs, texs };
}

const isFreeableImage = (d: unknown): d is HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas =>
  (typeof HTMLImageElement !== 'undefined' && d instanceof HTMLImageElement) || (typeof HTMLCanvasElement !== 'undefined' && d instanceof HTMLCanvasElement)
  || (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) || (typeof OffscreenCanvas !== 'undefined' && d instanceof OffscreenCanvas);

async function idle(): Promise<void> {
  await new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 200 }) : setTimeout(r, 16)));
}

/** One pass: frees what is static, uploaded and unchanged since `prev`; returns the snapshot for the next pass. */
async function pass(scene: THREE.Object3D, renderer: THREE.WebGLRenderer, prev: Snap | null): Promise<Snap> {
  const snap = snapshot(scene);
  if (!prev) return snap;
  // geometry: bounding sphere first (frustum + shadow culling read it; nothing reads a static mesh's box at runtime,
  // and computing boxes of the big merged meshes cost 10-30 ms frames), then free in idle slices
  const geos = new Set<THREE.BufferGeometry>();
  for (const m of staticMeshes(scene)) geos.add(m.geometry);
  let t = performance.now();
  for (const g of geos) {
    const todo: [string, THREE.BufferAttribute][] = [];
    for (const k in g.attributes) { const a = g.attributes[k]; if (freeable(a) && uploaded(a) && prev.attrs.get(a) === a.version && snap.attrs.get(a) === a.version) todo.push([k, a]); }
    if (freeable(g.index) && uploaded(g.index) && prev.attrs.get(g.index) === g.index.version && snap.attrs.get(g.index) === g.index.version) todo.push(['index', g.index]);
    if (!todo.length) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    for (const [k, a] of todo) freeAttr(a, (g.name || 'geometry') + '.' + k);
    if (performance.now() - t > 2) { await idle(); t = performance.now(); }
  }
  // textures: group by source; free a source only if every scene texture using it is static + uploaded + unchanged
  t = performance.now();
  const users = new Map<Src, THREE.Texture[]>(), blocked = new Set<Src>();
  scene.traverse((o) => {
    const mats = materialsOf(o); if (!mats.length) return;
    const ok = (o as Mesh).geometry && !(o as THREE.SkinnedMesh).isSkinnedMesh && isStatic(o);
    for (const mat of mats) for (const tx of texturesOf(mat)) {
      const s = tx.source; if (!ok) { blocked.add(s); continue; }
      const l = users.get(s); if (l) { if (!l.includes(tx)) l.push(tx); } else users.set(s, [tx]);
    }
  });
  const sc = scene as THREE.Scene;
  if (sc.background && (sc.background as THREE.Texture).isTexture) blocked.add((sc.background as THREE.Texture).source);
  if (sc.environment) blocked.add(sc.environment.source);
  for (const [s, list] of users) {
    if (blocked.has(s) || (s as Marked)[FREED] || !isFreeableImage(s.data) || (s.data instanceof HTMLCanvasElement && s.data.isConnected)) continue;
    if (!list.every((tx) => !(tx as THREE.VideoTexture).isVideoTexture && !(tx as THREE.CubeTexture).isCubeTexture && !(tx as THREE.DataTexture).isDataTexture
      && prev.texs.get(tx) === tx.version && snap.texs.get(tx) === tx.version
      && (renderer.properties.get(tx) as { __version?: number }).__version === tx.version)) continue;
    const d = s.data as { width: number; height: number };
    const w = d.width, h = d.height;
    stats.texBytes += w * h * 4; stats.images++;
    if (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) d.close();
    else if (d instanceof HTMLCanvasElement) { d.width = 0; d.height = 0; }
    guard(s, 'data', { width: w, height: h }, 'texture ' + (list[0].name || s.uuid));
    if (performance.now() - t > 2) { await idle(); t = performance.now(); }
  }
  return snap;
}

/** After the reveal: a first pass once streaming has settled, then two more; each frees only what stayed unchanged. */
export function scheduleTrim(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  if (OFF) return;
  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', () => {
    // three re-uploads from the CPU copies when the context comes back; the freed ones are gone, so start over cleanly.
    if (stats.attrs || stats.images) { (window as unknown as { __vilaReloading?: boolean }).__vilaReloading = true; location.reload(); }
  });
  let snap: Snap | null = null;
  const run = async (delays: number[]) => {
    for (const d of delays) {
      await new Promise((r) => setTimeout(r, d));
      const before = stats.attrs + stats.images;
      snap = await pass(scene, renderer, snap);
      if (stats.attrs + stats.images > before) console.info(`[memoryTrim] freed ${(stats.geoBytes / 1e6).toFixed(0)} MB vertex data (${stats.attrs} buffers), ${(stats.texBytes / 1e6).toFixed(0)} MB images (${stats.images})`);
    }
  };
  run([10000, 10000, 40000, 60000]).catch((e) => console.warn('[memoryTrim]', e));
}

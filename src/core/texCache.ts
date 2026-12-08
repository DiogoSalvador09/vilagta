// One image file = one GPU texture (perf, 7 Dec 2026). Import this right after core/base.
//
// Measured on a cold load: 1,835 textures, 2.9 GB on the GPU, and the browser's GPU process held ~8.7 GB of RAM
// next to the tab's ~4.3 GB (Diogo: "the game lags out while loading in... lags my other windows"). Much of it was
// the same file many times over: every phMat() / phTex() call and every module's prop GLTF made its own THREE.Texture,
// so the bank's 10 texture files came to 94 textures of 1024 px, the furniture to ~190 for 115 files. Each copy was
// decoded, uploaded, mipmapped and held in VRAM + the GPU process + the tab on its own.
//
// three.js already shares one GPU texture between Texture objects that share a `source` (and the same sampling
// settings); this makes the loaders hand that out:
//  - TextureLoader.load: the first load of a URL is the real one; every later load of the same URL returns a new
//    Texture (its own repeat / offset / wrap / colour space, as before) on the first one's Source.
//  - GLTFLoader: a texture whose image is an external file (Poly Haven props: .gltf + textures/*.jpg) shares the
//    Source of the first GLTF load that used that file, across every module that loads the prop; the duplicate
//    ImageBitmap is closed at once.
// A Source the RAM trim (core/memoryTrim.ts) has already freed is never handed out again: the next load is a fresh
// one and becomes the shared copy. Nothing on screen changes. `?nodedupe` turns it off (A/B).
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

const OFF = new URLSearchParams(location.search).has('nodedupe');
type Src = THREE.Texture['source'];
export const texCacheStats = { loads: 0, shared: 0, gltfShared: 0 };

/** Image data still there (not freed by the RAM trim, not a closed bitmap). */
const live = (d: unknown): boolean => {
  if (typeof HTMLImageElement !== 'undefined' && d instanceof HTMLImageElement) return true;
  if (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) return d.width > 0;
  return false;
};

interface Entry { base: THREE.Texture; done: boolean; failed: boolean; waiting: Array<{ t: THREE.Texture; onLoad?: (t: THREE.Texture) => void; onError?: (e: unknown) => void }> }
const byUrl = new Map<string, Entry>();

/** A texture on `base`'s image, marked as needing its first upload without touching the shared Source's version
 *  (that would make three upload the image again for every copy). */
function shareOf(base: THREE.Texture): THREE.Texture {
  const t = new THREE.Texture();
  t.source = base.source;
  return t;
}

if (!OFF) {
  const texLoad = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (this: THREE.TextureLoader, url: string, onLoad?: (t: THREE.Texture) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void): THREE.Texture {
    texCacheStats.loads++;
    const key = this.manager.resolveURL((this.path || '') + url);
    const e = byUrl.get(key);
    if (e && !e.failed && (!e.done || live(e.base.source.data))) {
      texCacheStats.shared++;
      const t = shareOf(e.base);
      if (e.done) { t.version++; if (onLoad) queueMicrotask(() => onLoad(t)); }
      else e.waiting.push({ t, onLoad, onError });
      return t;
    }
    const ent: Entry = { base: null as unknown as THREE.Texture, done: false, failed: false, waiting: [] };
    ent.base = texLoad.call(this, url, (tex: THREE.Texture) => {
      ent.done = true;
      for (const w of ent.waiting.splice(0)) { w.t.version++; w.onLoad?.(w.t); }
      onLoad?.(tex);
    }, onProgress, (err: unknown) => {
      ent.failed = true;
      for (const w of ent.waiting.splice(0)) w.onError?.(err);
      onError?.(err);
    });
    byUrl.set(key, ent);
    return ent.base;
  } as typeof THREE.TextureLoader.prototype.load;

  // ---- GLTF: external image files shared across every load of every model ----
  const gltfSources = new Map<string, Src>();
  const shareGltfImages = (gltf: GLTF) => {
    const parser = gltf.parser as unknown as { json: { textures?: { source?: number; extensions?: Record<string, { source?: number }> }[]; images?: { uri?: string }[] }; options: { path?: string }; associations: Map<unknown, { textures?: number }> };
    const json = parser?.json;
    if (!json?.images?.length || !json.textures) return;
    const base = new URL(parser.options.path || '', location.href);
    const remap = new Map<Src, Src>();
    for (const [obj, a] of parser.associations) {
      const t = obj as THREE.Texture;
      if (!t?.isTexture || a?.textures === undefined) continue;
      const td = json.textures[a.textures];
      const si = td?.source ?? Object.values(td?.extensions ?? {}).find((x) => x?.source !== undefined)?.source;
      const uri = si === undefined ? undefined : json.images[si]?.uri;
      if (!uri || uri.startsWith('data:') || !live(t.source.data)) continue;
      const key = new URL(uri, base).href;
      const canon = gltfSources.get(key);
      if (canon && canon !== t.source && live(canon.data)) remap.set(t.source, canon);
      else if (!canon || !live(canon.data)) gltfSources.set(key, t.source);
    }
    if (!remap.size) return;
    gltf.scene.traverse((o) => {
      const mm = (o as THREE.Mesh).material;
      if (!mm) return;
      for (const m of Array.isArray(mm) ? mm : [mm]) {
        const r = m as unknown as Record<string, unknown>;
        for (const k in r) {
          const v = r[k] as THREE.Texture;
          if (v && v.isTexture) { const c = remap.get(v.source); if (c) { v.source = c; texCacheStats.gltfShared++; } }
        }
      }
    });
    for (const old of remap.keys()) { const d = old.data; if (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) d.close(); }
  };
  const gltfLoad = GLTFLoader.prototype.load;
  GLTFLoader.prototype.load = function (this: GLTFLoader, url: string, onLoad: (g: GLTF) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
    return gltfLoad.call(this, url, (g: GLTF) => { try { shareGltfImages(g); } catch (err) { console.warn('[texCache] gltf share skipped', err); } onLoad(g); }, onProgress, onError);
  } as typeof GLTFLoader.prototype.load;
}

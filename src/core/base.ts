// Asset loading plumbing. Import this first.
// 1. Makes absolute asset paths ("/world/...", "/assets/...") work when the game is served from a sub-path such
//    as GitHub Pages (https://user.github.io/vilagta/).
// 2. Every game asset download gets a stall deadline and retries. GitHub Pages sometimes answers 503 or simply
//    never answers one file; without this, one stalled texture left the loading screen up forever. The deadline is
//    for silence (no bytes for that long), not for the whole file: the boot downloads ~100 MB at once, and on a
//    ~20 Mbit line a big file that was still arriving got cut at 15 / 30 / 60 s and restarted from zero each time,
//    so the game never loaded (the live check, 4 Dec: dtm.bin aborted three times; alone it takes 3 s).
import * as THREE from 'three';

const BASE = import.meta.env.BASE_URL; // '/' in dev, '/vilagta/' on Pages
const fix = (url: string) => (BASE !== '/' && /^\/(world|assets)\//.test(url) ? BASE + url.slice(1) : url);
const isAsset = (url: string) => /\/(world|assets)\//.test(url) && !/^blob:|^data:/.test(url);

const plain = window.fetch.bind(window);
const STALLS = [15000, 20000, 30000, 45000];   // per attempt: give up when no bytes have come for this long

// Downloads still in flight. The loading screen waits for 0 before 'Pronto': on a slow connection files that
// finished AFTER the reveal were decoded + uploaded mid-game (hitches a few seconds into play).
let pending = 0;
const idle: Array<() => void> = [];
const begin = () => { pending++; };
const end = () => { if (--pending <= 0) { pending = 0; idle.splice(0).forEach((f) => f()); } };
/** Resolves when no game asset download is in flight. */
export function assetsIdle(): Promise<void> { return pending === 0 ? Promise.resolve() : new Promise((r) => idle.push(r)); }
export function assetsPending() { return pending; }
/** URLs still downloading (diagnostics). */
export const inFlight = new Set<string>();
(window as unknown as { __inFlight: Set<string> }).__inFlight = inFlight;

/** fetch with a per-attempt stall deadline (waiting for the headers, then between body chunks) and retries on
 *  network errors, stalls and 5xx. */
async function fetchRetry(url: string, init?: RequestInit): Promise<Response> {
  begin(); inFlight.add(url);
  try { return await fetchRetryInner(url, init); } finally { inFlight.delete(url); end(); }
}
async function fetchRetryInner(url: string, init?: RequestInit): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < STALLS.length; i++) {
    const ctl = new AbortController();
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = window.setTimeout(() => ctl.abort(), STALLS[i]); };
    arm();
    try {
      const res = await plain(url, { ...init, signal: ctl.signal, cache: i > 0 ? 'reload' : init?.cache });
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const body = await readAll(res, arm);           // re-armed on every chunk: slow but moving downloads finish
      clearTimeout(timer);
      return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      console.warn(`[load] ${url.split('/').pop()} attempt ${i + 1} failed (${(e as Error).message || e}), retrying`);
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

/** A response's whole body, calling `tick` each time a chunk arrives. */
async function readAll(res: Response, tick: () => void): Promise<ArrayBuffer> {
  const r = res.body?.getReader();
  if (!r) return res.arrayBuffer();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    parts.push(value); n += value.byteLength; tick();
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.byteLength; }
  return out.buffer;
}

window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? fix(input) : input instanceof URL ? input.href : input.url;
  if (typeof input === 'string' || input instanceof URL) return isAsset(url) ? fetchRetry(url, init) : plain(url, init);
  return isAsset(url) && !init?.signal ? fetchRetry(url, init) : plain(input, init);
};
if (BASE !== '/') THREE.DefaultLoadingManager.setURLModifier(fix);

// Textures load through <img> tags, which have no timeout: route game images through fetchRetry and hand the
// <img> a blob URL instead.
const imgLoad = THREE.ImageLoader.prototype.load;
THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
  const full = this.manager.resolveURL((this.path || '') + url);
  if (!isAsset(full)) return imgLoad.call(this, url, onLoad, onProgress, onError);
  const img = document.createElement('img') as HTMLImageElement;
  this.manager.itemStart(full);
  fetchRetry(full)
    .then((r) => r.blob())
    .then((blob) => {
      const obj = URL.createObjectURL(blob);
      img.onload = () => { URL.revokeObjectURL(obj); onLoad?.(img); this.manager.itemEnd(full); };
      img.onerror = (e) => { URL.revokeObjectURL(obj); onError?.(e); this.manager.itemError(full); this.manager.itemEnd(full); };
      img.src = obj;
    })
    .catch((e) => { onError?.(e); this.manager.itemError(full); this.manager.itemEnd(full); });
  return img;
};

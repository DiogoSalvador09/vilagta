// What loading (and the first seconds of play) cost the WHOLE PC, not just the game: Diogo, 7 Dec 2026, "my game lags
// out while loading in... consuming a lot of resources... make it not lag my other windows".
// Loads the game in a fresh headless profile at his screen size, the way a player does (gate, slideshow, music,
// waits at 'Pronto', Enter after WAIT s), and records every ~0.5 s:
//   page side: WebGL work submitted (draw calls, texture / buffer bytes uploaded, shaders compiled + linked, sync
//   readbacks), requestAnimationFrame rate, main-thread long tasks, JS heap, the loading step on screen;
//   PC side (tools/proc-sampler.ps1, ~1/s): CPU cores busy, RAM, GPU 3D busy % and GPU memory of the browser's
//   processes, plus the machine's totals.
// Prints a per-step table + peaks and writes data/load-impact/<tag>.json.
// Usage: URL=http://127.0.0.1:5471/ TAG=base [WAIT=8] [PLAY=15] [W=1920 H=1080] node tools/load-impact.mjs
import { chromium } from 'playwright';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';

const url = process.env.URL ?? 'http://127.0.0.1:5471/';
const tag = process.env.TAG ?? 'run';
const WAIT = +(process.env.WAIT ?? 8), PLAY = +(process.env.PLAY ?? 15);
const W = +(process.env.W ?? 1920), H = +(process.env.H ?? 1080);
mkdirSync('data/load-impact', { recursive: true });
const sOut = resolve(`data/load-impact/${tag}.samples.jsonl`), sStop = resolve(`data/load-impact/${tag}.stop`);
for (const f of [sOut, sStop]) if (existsSync(f)) rmSync(f);

const since = new Date(Date.now() - 1500);
const pad = (n) => String(n).padStart(2, '0');
const sinceStr = `${since.getFullYear()}-${pad(since.getMonth() + 1)}-${pad(since.getDate())}T${pad(since.getHours())}:${pad(since.getMinutes())}:${pad(since.getSeconds())}`;
const sampler = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', resolve('tools/proc-sampler.ps1'), '-Out', sOut, '-Stop', sStop, '-Since', sinceStr, '-LowPri', process.env.LOWPRI === '0' ? '0' : '1', ...(process.env.BROWSER ? ['-Names', 'brave,chrome'] : [])], { stdio: 'ignore', windowsHide: true });

const ctx = await chromium.launchPersistentContext(process.env.PROFILE ?? mkdtempSync(join(tmpdir(), 'vila-imp-')), {   // PROFILE=dir: reuse a profile (a warm load: HTTP + shader caches)
  headless: true, viewport: { width: W, height: H }, ...(process.env.BROWSER ? { executablePath: process.env.BROWSER } : {}),   // BROWSER=path	orave.exe
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(process.env.ARGS ? process.env.ARGS.split(' ') : [])],   // ARGS='--disable-gpu-vsync --disable-frame-rate-limit': frames as fast as they come (a fast screen's worst case)
});
const p = ctx.pages()[0] ?? await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const warns = []; p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || /memoryTrim\] freed data read|texCache/.test(t)) warns.push(m.type() + ': ' + t.slice(0, 240)); });
let bytesIn = 0; p.on('requestfinished', async (r) => { try { const s = await r.sizes(); bytesIn += s.responseBodySize; } catch { } });

await p.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false });   // the real player path: gate, music, Enter
  Document.prototype.hasFocus = () => true;   // a headless page never has focus: the game would idle at 10 fps
  const C = { draw: 0, tex: 0, texB: 0, buf: 0, bufB: 0, comp: 0, link: 0, sync: 0, raf: 0, lt: 0, ltN: 0, ltMax: 0, gap: 0 };
  const rows = []; window.__imp = { rows, C };
  const wrap = (proto, name, f) => { const o = proto[name]; if (!o) return; proto[name] = function (...a) { f(a); return o.apply(this, a); }; };
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) wrap(P, n, () => C.draw++);
    const texBytes = (a) => {   // texImage2D(target, level, ifmt, w, h, border, fmt, type, src) or (target, level, ifmt, fmt, type, source)
      let w = 0, h = 0;
      if (typeof a[3] === 'number' && typeof a[4] === 'number' && a.length >= 8) { w = a[3]; h = a[4]; }
      else { const s = a[a.length - 1]; w = s?.width ?? s?.videoWidth ?? 0; h = s?.height ?? s?.videoHeight ?? 0; }
      C.tex++; C.texB += w * h * 4;
    };
    wrap(P, 'texImage2D', texBytes); wrap(P, 'texSubImage2D', (a) => { C.tex++; const s = a[a.length - 1]; if (typeof a[4] === 'number' && typeof a[5] === 'number' && a.length >= 9) C.texB += a[4] * a[5] * 4; else C.texB += (s?.width ?? 0) * (s?.height ?? 0) * 4; });
    wrap(P, 'texImage3D', (a) => { C.tex++; C.texB += (a[3] || 0) * (a[4] || 0) * (a[5] || 0) * 4; });
    wrap(P, 'compressedTexImage2D', (a) => { C.tex++; C.texB += a[a.length - 1]?.byteLength ?? 0; });
    wrap(P, 'bufferData', (a) => { C.buf++; C.bufB += typeof a[1] === 'number' ? a[1] : (a[1]?.byteLength ?? 0); });
    wrap(P, 'bufferSubData', (a) => { C.buf++; C.bufB += a[2]?.byteLength ?? 0; });
    wrap(P, 'compileShader', () => C.comp++);
    wrap(P, 'linkProgram', () => C.link++);
    for (const n of ['readPixels', 'getProgramParameter', 'getShaderParameter', 'getError', 'finish', 'clientWaitSync']) wrap(P, n, () => C.sync++);
  }
  // 2D canvases alive (the browser backs the bigger ones with graphics memory of their own): count and area at a moment
  { const cvs = []; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { if (t === '2d' && !this.__tracked) { this.__tracked = 1; cvs.push(new WeakRef(this)); } return g.call(this, t, o); };
    window.__imp.canvases = () => { let n = 0, big = 0, mb = 0, bigMb = 0; for (const r of cvs) { const c = r.deref(); if (!c || !c.width || !c.height) continue; n++; const b = c.width * c.height * 4; mb += b; if (c.width * c.height >= 256 * 256) { big++; bigMb += b; } } return { live: n, MB: Math.round(mb / 1048576), over256sq: big, over256sqMB: Math.round(bigMb / 1048576) }; }; }
  // Live GPU allocations, by GL object (what the game holds on the graphics card right now, not what it uploaded):
  // textures from texStorage2D/3D / texImage2D sizes (all mip levels), split into render targets (attached to a
  // framebuffer) and the rest; buffers by bufferData size (index / vertex); renderbuffers. window.__imp.alloc().
  {
    const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x88F0: 4, 0x81A6: 4, 0x8CAC: 4, 0x8C3A: 4, 0x8C3D: 4, 0x8051: 4, 0x881B: 8, 0x8815: 16, 0x1908: 4, 0x1907: 4, 0x1909: 1, 0x190A: 2, 0x1906: 1, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x8DAD: 8, 0x81A5: 2, 0x8CAD: 8, 0x83F0: 0.5, 0x83F1: 0.5, 0x83F2: 1, 0x83F3: 1, 0x8E8C: 1, 0x8E8D: 1 };
    const dims = new Map(), tex = new Map(), buf = new Map(), rb = new Map(), rt = new WeakSet(); const bound = new Map(); let unit = 0, curBufA = null, curBufE = null, curRb = null;
    const levelsBytes = (lv, w, h, d, bpp) => { let s = 0; for (let l = 0; l < lv; l++) s += Math.max(1, w >> l) * Math.max(1, h >> l) * d * bpp; return s; };
    const T = WebGL2RenderingContext.prototype;
    const W = (n, f) => { const o = T[n]; T[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
    W('activeTexture', (a) => { unit = a[0]; });
    W('bindTexture', (a) => { bound.set(unit + ':' + a[0], a[1]); });
    const cur = (target) => bound.get(unit + ':' + (target >= 0x8515 && target <= 0x851A ? 0x8513 : target));
    W('texStorage2D', (a) => { const t = cur(a[0]); if (t) { tex.set(t, levelsBytes(a[1], a[3], a[4], a[0] === 0x8513 ? 6 : 1, BPP[a[2]] ?? 4)); dims.set(t, a[3] + 'x' + a[4] + (a[0] === 0x8513 ? 'x6' : '') + ' L' + a[1] + ' f' + a[2].toString(16)); } });
    W('texStorage3D', (a) => { const t = cur(a[0]); if (t) tex.set(t, levelsBytes(a[1], a[3], a[4], a[5], BPP[a[2]] ?? 4)); });
    W('texImage2D', (a) => { if (a[1] !== 0) return; const t = cur(a[0]); if (!t) return; let w = 0, h = 0; if (typeof a[3] === 'number' && typeof a[4] === 'number' && a.length >= 8) { w = a[3]; h = a[4]; } else { const s = a[a.length - 1]; w = s?.width ?? 0; h = s?.height ?? 0; } const face = a[0] >= 0x8515 && a[0] <= 0x851A ? 6 : 1; tex.set(t, Math.max(tex.get(t) ?? 0, w * h * (BPP[a[2]] ?? 4) * face * 4 / 3)); });
    W('deleteTexture', (a) => { tex.delete(a[0]); });
    W('framebufferTexture2D', (a) => { if (a[3]) rt.add(a[3]); });
    W('framebufferTextureLayer', (a) => { if (a[2]) rt.add(a[2]); });
    W('bindBuffer', (a) => { if (a[0] === 0x8893) curBufE = a[1]; else if (a[0] === 0x8892) curBufA = a[1]; });
    W('bufferData', (a) => { const b = a[0] === 0x8893 ? curBufE : a[0] === 0x8892 ? curBufA : null; if (b) buf.set(b, [a[0] === 0x8893 ? 'index' : 'vertex', typeof a[1] === 'number' ? a[1] : (a[1]?.byteLength ?? 0)]); });
    W('deleteBuffer', (a) => { buf.delete(a[0]); });
    W('bindRenderbuffer', (a) => { curRb = a[1]; });
    W('renderbufferStorage', (a) => { if (curRb) rb.set(curRb, a[2] * a[3] * (BPP[a[1]] ?? 4)); });
    W('renderbufferStorageMultisample', (a) => { if (curRb) rb.set(curRb, a[3] * a[4] * (BPP[a[2]] ?? 4) * Math.max(1, a[1])); });
    W('deleteRenderbuffer', (a) => { rb.delete(a[0]); });
    window.__imp.alloc = () => {
      const MB = (x) => Math.round(x / 1048576); let tr = 0, tt = 0, nT = 0, nR = 0, bi = 0, bv = 0, r = 0; const big = [];
      const bigT = []; for (const [t, b] of tex) { if (rt.has(t)) { tr += b; nR++; big.push([dims.get(t) ?? '?', b]); } else { tt += b; nT++; bigT.push([dims.get(t) ?? '?', b]); } }
      bigT.sort((x, y) => y[1] - x[1]); const bySize = {}; for (const [d, b] of bigT) { const k = d.replace(/ L\d+/, ''); bySize[k] = (bySize[k] ?? 0) + b; }
      for (const [, [k, b]] of buf) { if (k === 'index') bi += b; else bv += b; }
      for (const [, b] of rb) r += b;
      big.sort((x, y) => y[1] - x[1]);
      return { texturesMB: MB(tt), textures: nT, renderTargetsMB: MB(tr), renderTargets: nR, indexMB: MB(bi), vertexMB: MB(bv), renderbuffersMB: MB(r), biggestRT_MB: big.slice(0, 14).map((x) => x[0].replace(/ L[0-9.]+/, '') + ' ' + MB(x[1])), topTextures: bigT.slice(0, 12).map(([d, b]) => d + ' ' + MB(b)), texMBbySize: Object.entries(bySize).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, b]) => k + ' ' + MB(b)) };
    };
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { C.lt += e.duration; C.ltN++; C.ltMax = Math.max(C.ltMax, e.duration); } }).observe({ type: 'longtask', buffered: true }); } catch { }
  let lastF = performance.now();
  const f = (t) => { C.raf++; C.gap = Math.max(C.gap, t - lastF); lastF = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  setInterval(() => {
    const st = document.getElementById('ld-status')?.textContent ?? '';
    const ld = document.getElementById('loading'); const phase = !ld ? 'play' : ld.classList.contains('done') ? 'play' : st;
    const now = Date.now(); rows.push({ t: now, dt: now - (rows.length ? rows[rows.length - 1].t : now - 500), ...C, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), phase });
    for (const k in C) C[k] = 0;
  }, 500);
});

// PROF=1: a CPU profile of the main thread from navigation to 'Pronto' (build with --minify false for names)
const cdp = await ctx.newCDPSession(p);
if (process.env.PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
const heapRows = []; const heapTimer = setInterval(async () => { try { const h = await cdp.send('Runtime.getHeapUsage'); heapRows.push({ t: Date.now(), used: Math.round(h.usedSize / 1048576), total: Math.round(h.totalSize / 1048576), ab: Math.round((h.backingStorageSize ?? 0) / 1048576), emb: Math.round((h.embedderHeapUsedSize ?? 0) / 1048576) }); } catch { } }, 1000);
if (process.env.THROTTLE) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 2.5e6, uploadThroughput: 1e6 }); }   // ~20 Mbit/s like a typical line to GitHub Pages
const tStart = Date.now();
await p.goto(url, { waitUntil: 'commit', timeout: 120000 });
// wait for 'Pronto'
await p.waitForFunction(() => /Pronto/.test(document.getElementById('ld-status')?.textContent ?? ''), null, { timeout: 300000, polling: 250 });
const tReady = Date.now();
let prof = null; if (process.env.PROF) { prof = (await cdp.send('Profiler.stop')).profile; }
await p.waitForTimeout(WAIT * 1000);
const gpuName = await p.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const d = gl?.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; });
const allocWait = await p.evaluate(() => window.__imp.alloc());
const canvWait = await p.evaluate(() => window.__imp.canvases());
await p.keyboard.press('Enter');
const tEnter = Date.now();
// INV=1 (run with ?keepcpu so the RAM trim leaves the CPU copies to measure): what the GPU holds, by town group
let inv = null;
if (process.env.INV) { await p.waitForFunction(() => window.__vila, null, { timeout: 60000 }); await p.waitForTimeout(3000); inv = await p.evaluate(() => {
  const V = window.__vila, R = V.renderer, gl = R.getContext(), scene = V.scene;
  const top = (o) => { const path = []; for (let a = o; a && a !== scene; a = a.parent) path.unshift(a.name || a.type); return path.slice(0, 2).join('/'); };
  const bpt = (t) => { const ty = t.type; const ch = t.format === 1023 ? 4 : t.format === 1022 ? 3 : t.format === 1028 ? 1 : t.format === 1030 ? 2 : 4; return ch * (ty === 1016 ? 2 : ty === 1015 ? 4 : 1); };
  const texSeen = new Map(), geoSeen = new Set(), tex = {}, geo = {};
  scene.traverse((o) => {
    const g = top(o);
    if (o.geometry && !geoSeen.has(o.geometry.uuid)) { geoSeen.add(o.geometry.uuid); let b = 0; for (const a of Object.values(o.geometry.attributes)) b += a.array?.byteLength ?? 0; b += o.geometry.index?.array?.byteLength ?? 0; if (o.instanceMatrix) b += o.instanceMatrix.array.byteLength; (geo[g] ??= { n: 0, mb: 0 }); geo[g].n++; geo[g].mb += b / 1048576; }
    const mats = o.material ? [].concat(o.material) : [];
    for (const m of mats) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)]) { if (!v?.isTexture || texSeen.has(v.source.uuid)) continue; texSeen.set(v.source.uuid, 1);
      const im = v.image; const w = im?.width ?? 0, h = im?.height ?? 0, d = im?.depth ?? 1;
      const kind = v.isRenderTargetTexture ? 'rt' : v.isCompressedTexture ? 'compressed' : im?.data ? 'data' : (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && im instanceof OffscreenCanvas) ? 'canvas' : (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) ? 'bitmap' : (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement) ? 'img' : String(im?.constructor?.name);
      const mip = v.generateMipmaps && v.minFilter !== 1006 && v.minFilter !== 1003 ? 4 / 3 : 1; const mb = w * h * d * bpt(v) * mip / 1048576;
      const k = g + ' | ' + kind; (tex[k] ??= { n: 0, mb: 0, maxW: 0, sizes: {} }); tex[k].n++; tex[k].mb += mb; tex[k].maxW = Math.max(tex[k].maxW, w); const sk = w + 'x' + h; tex[k].sizes[sk] = (tex[k].sizes[sk] || 0) + 1; }
  });
  const progs = {}; const lights = {};
  for (const pr of R.info.programs) { const sh = gl.getAttachedShaders(pr.program) || []; let fs = '', vs = ''; for (const s of sh) { const src = gl.getShaderSource(s) || ''; if (gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER) fs = src; else vs = src; }
    const def = (n) => +(fs.match(new RegExp('#define ' + n + ' ([0-9]+)'))?.[1] ?? 0);
    const key = pr.name + ' P' + def('NUM_POINT_LIGHTS') + ' S' + def('NUM_SPOT_LIGHTS') + ' D' + def('NUM_DIR_LIGHTS') + ' sh' + def('NUM_DIR_LIGHT_SHADOWS');
    (progs[key] ??= { n: 0, fsKB: 0, vsKB: 0 }); progs[key].n++; progs[key].fsKB += fs.length / 1024; progs[key].vsKB += vs.length / 1024; }
  scene.traverse((o) => { if (o.isLight) { const k = o.type + (o.visible ? '' : ' (hidden)') + ' @' + top(o); lights[k] = (lights[k] || 0) + 1; } });
  return { tex, geo, progs, lights, nTex: texSeen.size, nGeo: geoSeen.size, info: { ...R.info.memory, programs: R.info.programs.length }, keys: R.info.programs.map((p) => p.name + ' :: ' + p.cacheKey), dedupe: V.texCacheStats ?? null, trim: V.memoryTrim?.stats ?? null };
}); }
await p.waitForTimeout(PLAY * 1000);
const allocPlay = await p.evaluate(() => window.__imp.alloc());
const rows = await p.evaluate(() => window.__imp.rows);
const boot = await p.evaluate(() => window.__bootLog ?? []);
const loadSeconds = await p.evaluate(() => window.__vila?.loadSeconds ?? null);
clearInterval(heapTimer);
await ctx.close();
writeFileSync(sStop, '1');
await new Promise((r) => { sampler.on('exit', r); setTimeout(r, 5000); });
const samples = existsSync(sOut) ? readFileSync(sOut, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l.replace(/^﻿/, '')); } catch { return null; } }).filter(Boolean) : [];

// ---- report: per phase (the loading step on screen; 'waiting' = Pronto before Enter; 'play' after)
const phaseOf = (t) => {
  if (t >= tEnter) return '9 play';
  if (t >= tReady) return '8 waiting at Pronto';
  let best = null; for (const r of rows) { if (r.t <= t) best = r; else break; }
  return best ? best.phase : 'boot';
};
const ph = new Map();
const get = (k) => { if (!ph.has(k)) ph.set(k, { n: 0, ns: 0, ms: 0, per: {}, t0: Infinity, t1: 0, draw: 0, texB: 0, bufB: 0, comp: 0, link: 0, sync: 0, raf: 0, lt: 0, ltMax: 0, gap: 0, heap: 0, cpu: [], gpu: [], vram: 0, ram: 0, sys: [], gAll: [] }); return ph.get(k); };
for (const r of rows) {
  const k = r.t >= tEnter ? '9 play' : r.t >= tReady ? '8 waiting at Pronto' : r.phase || 'boot'; const P = get(k);
  P.n++; P.ms += r.dt; P.t0 = Math.min(P.t0, r.t); P.t1 = Math.max(P.t1, r.t);
  P.draw += r.draw; P.texB += r.texB; P.bufB += r.bufB; P.comp += r.comp; P.link += r.link; P.sync += r.sync; P.raf += r.raf; P.lt += r.lt; P.ltMax = Math.max(P.ltMax, r.ltMax); P.gap = Math.max(P.gap, r.gap); P.heap = Math.max(P.heap, r.heap);
}
for (const s of samples) { const P = get(phaseOf(s.t)); P.ns++; P.cpu.push(s.cpuCores); P.gpu.push(s.gpu3d); P.sys.push(s.sysCpuPct); P.gAll.push(s.gpuAll3d); P.vram = Math.max(P.vram, s.vramMB); P.ram = Math.max(P.ram, s.privMB); for (const [k, v] of Object.entries(s.per ?? {})) (P.per[k] ??= []).push(v); }
const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, mx = (a) => a.length ? Math.max(...a) : 0;
const order = [...ph.keys()].sort((a, b) => (ph.get(a).t0 === Infinity ? 1e15 : ph.get(a).t0) - (ph.get(b).t0 === Infinity ? 1e15 : ph.get(b).t0));
console.log(`\n${tag}: ${url}  GPU ${gpuName}  ${W}x${H}`);
console.log(`ready (Pronto) after ${((tReady - tStart) / 1000).toFixed(1)} s, game loadSeconds ${loadSeconds?.toFixed?.(1)}, downloaded ${(bytesIn / 1048576).toFixed(0)} MB, errors ${errs.length}`);
console.log('step'.padEnd(34) + 'secs  fps  draws/s  texMB/s bufMB/s  shaders  longtask%  maxStall  cpuCores(avg/max)  gpu3d%(avg/max)  vramMB  ramMB  heapMB');
for (const k of order) {
  const P = ph.get(k); const secs = P.ms / 1000 || 0.5;
  console.log(k.slice(0, 33).padEnd(34) + secs.toFixed(1).padStart(4) + String(Math.round(P.raf / secs)).padStart(5) + String(Math.round(P.draw / secs)).padStart(9) +
    (P.texB / 1048576 / secs).toFixed(1).padStart(9) + (P.bufB / 1048576 / secs).toFixed(1).padStart(8) + String(P.link).padStart(9) +
    (P.lt / (secs * 1000) * 100).toFixed(0).padStart(10) + String(Math.round(P.gap)).padStart(10) +
    `${avg(P.cpu).toFixed(1)}/${mx(P.cpu).toFixed(1)}`.padStart(19) + `${avg(P.gpu).toFixed(0)}/${mx(P.gpu).toFixed(0)}`.padStart(17) + String(P.vram).padStart(8) + String(P.ram).padStart(7) + String(P.heap).padStart(8) + '  ' + Object.entries(P.per).map(([t, a]) => t + ' ' + avg(a).toFixed(1)).join(', '));
}
const all = samples.filter((s) => s.t < tEnter);
console.log(`\nwhole load: cpu cores avg ${avg(all.map((s) => s.cpuCores)).toFixed(1)} max ${mx(all.map((s) => s.cpuCores)).toFixed(1)} of ${samples[0]?.cores}; gpu3d avg ${avg(all.map((s) => s.gpu3d)).toFixed(0)}% max ${mx(all.map((s) => s.gpu3d)).toFixed(0)}% (machine 3D max ${mx(all.map((s) => s.gpuAll3d)).toFixed(0)}%); peak RAM ${mx(samples.map((s) => s.privMB))} MB, peak VRAM ${mx(samples.map((s) => s.vramMB))} MB + shared ${mx(samples.map((s) => s.sharedMB))} MB`);
writeFileSync(`data/load-impact/${tag}.json`, JSON.stringify({ url, gpuName, tStart, tReady, tEnter, loadSeconds, bytesIn, errs, boot, rows, samples, heapRows, inv }, null, 0));
if (prof) writeFileSync(`data/load-impact/${tag}.cpuprofile`, JSON.stringify(prof));
console.log('GPU allocations waiting at Pronto:', JSON.stringify(allocWait));
console.log('2D canvases alive at Pronto+WAIT:', JSON.stringify(canvWait));
console.log('GPU allocations after play       :', JSON.stringify(allocPlay));
console.log('JS heap (MB used / ArrayBuffers) peak:', Math.max(0, ...heapRows.map((h) => h.used)), '/', Math.max(0, ...heapRows.map((h) => h.ab)));
console.log('process RAM by type at peak:', JSON.stringify(samples.reduce((b, s) => (s.privMB > (b?.privMB ?? 0) ? s : b), null)?.mem));
if (errs.length) console.log('page errors:', errs.slice(0, 5));
console.log('console errors / trim reads:', warns.length ? [...new Set(warns)].slice(0, 12).join(' || ') : 'none');
process.exit(0);

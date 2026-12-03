// After the reveal: time every subsystem's update/step/render per frame; print what spiked in frames > 45 ms.
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const url = process.env.URL ?? 'http://localhost:5300/';
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'vila-sp-')), { headless: true, viewport: { width: 1600, height: 900 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const run of (process.env.RUNS ?? 'cold,warm').split(',')) {
  const p = await ctx.newPage();
  if (process.env.THROTTLE) { const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 2.5e6, uploadThroughput: 1e6 }); }
  await p.goto(url, { waitUntil: 'commit', timeout: 120000 });
  await p.waitForFunction(() => window.__vila, null, { timeout: 240000 });
  const r = await p.evaluate(async () => {
    const v = window.__vila, T = {}, names = ['sky', 'lamps', 'peds', 'player', 'hud', 'post', 'grass', 'green', 'vegInteract', 'trees', 'life', 'phys', 'wfx', 'sfx', 'rain', 'traffic', 'radio', 'landmarks', 'footCam'];
    for (const n of names) { const o = v[n]; if (!o) continue; let proto = o; const seen = new Set();
      while (proto && proto !== Object.prototype) { for (const k of Object.getOwnPropertyNames(proto)) { if (seen.has(k) || k === 'constructor') continue; seen.add(k); let d; try { d = Object.getOwnPropertyDescriptor(proto, k); } catch { continue; } if (!d || typeof d.value !== 'function' || !/update|step|render|tick|paint|sync|draw/i.test(k)) continue; const f = o[k]; const key = n + '.' + k; o[k] = function (...a) { const t = performance.now(); const res = f.apply(this, a); T[key] = (T[key] || 0) + performance.now() - t; return res; }; } proto = Object.getPrototypeOf(proto); } }
    const out = [], t0 = performance.now(); let last = t0;
    await new Promise((res) => { const f = () => { const n = performance.now(), d = n - last; last = n; if (d > 45) { const top = Object.entries(T).filter(([, x]) => x > 3).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, x]) => k + ':' + x.toFixed(0)); out.push([+((n - t0) / 1000).toFixed(2), +d.toFixed(0), top.join(' ')]); } for (const k in T) T[k] = 0; if (n - t0 < 30000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    return out;
  });
  console.log(run, JSON.stringify(r));
  await p.close();
}
await ctx.close();

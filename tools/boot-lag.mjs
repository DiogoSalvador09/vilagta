// First-boot lag probe: COLD profile, load, enter, record every frame for 30 s with what changed that frame
// (new shader programs, new textures, geometries). Prints the >50 ms frames and a summary. RUNS=cold,warm.
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const url = process.env.URL ?? 'http://localhost:5199/';
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'vila-boot-')), { headless: true, viewport: { width: 1600, height: 900 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const run of (process.env.RUNS ?? 'cold,warm').split(',')) {
  const p = await ctx.newPage();
  if (process.env.THROTTLE) {   // mimic GitHub Pages: ~20 Mbps down, 40 ms latency
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 2.5e6, uploadThroughput: 1e6 });
  }
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url, { waitUntil: 'commit', timeout: 120000 });
  await p.waitForFunction(() => document.getElementById('loading')?.classList.contains('done') || !document.getElementById('loading'), null, { timeout: 240000 });
  const r = await p.evaluate(async () => {
    const v = window.__vila, R = v.renderer;
    const out = [], t0 = performance.now(); let last = t0, pp = R.info.programs.length, pt = R.info.memory.textures, pg = R.info.memory.geometries;
    await new Promise((res) => {
      const f = () => {
        const n = performance.now(), d = n - last; last = n;
        const P = R.info.programs.length, T = R.info.memory.textures, G = R.info.memory.geometries;
        out.push([+((n - t0) / 1000).toFixed(2), +d.toFixed(1), P - pp, T - pt, G - pg]); pp = P; pt = T; pg = G;
        if (n - t0 < 30000) requestAnimationFrame(f); else res();
      };
      requestAnimationFrame(f);
    });
    const long = out.filter((x) => x[1] > 50);
    const ds = out.map((x) => x[1]).sort((a, b) => a - b);
    return { frames: out.length, worst: ds[ds.length - 1], p95: ds[Math.floor(ds.length * 0.95)], n50: long.length, long, boot: (window.__bootLog || []).slice(-5) };
  });
  console.log(run, JSON.stringify({ ...r, errs: errs.slice(0, 3) }));
  await p.close();
}
await ctx.close();

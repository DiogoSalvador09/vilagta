// Frame time at fixed street-level views across the town (vsync off): avg / p95 ms, draw calls, triangles.
// Usage: node tools/spots-bench.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(8000);
const spots = { grid: [[-60, 1.8, -20], [-60, 1.8, -90]], praca: [[30, 6, 40], [0, 2, 0]], north: [[-300, 2, -400], [-300, 2, -470]], west: [[-500, 2, 200], [-430, 2, 200]], river: [[200, 3, 40], [190, 3, -80]] };
const out = {};
for (const [k, [pos, look]] of Object.entries(spots)) {
  out[k] = await p.evaluate(async ([pos, look]) => {
    const v = window.__vila; v.view(pos, look, 60);
    await new Promise((r) => setTimeout(r, 1500));
    return await new Promise((res) => { const ts = []; let last = performance.now(); const t0 = last;
      const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (n - t0 < 3000) requestAnimationFrame(f); else { const s = [...ts].sort((a, c) => a - c);
        res({ avg: +(ts.reduce((a, c) => a + c, 0) / ts.length).toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), calls: v.renderer.info.render.calls, tris: Math.round(v.renderer.info.render.triangles / 1e5) / 10 + 'M' }); } };
      requestAnimationFrame(f); });
  }, [pos, look]);
}
console.log(JSON.stringify(out));
await b.close();

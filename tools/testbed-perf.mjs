// Test ground performance probe: ride flat out on test.html and record frame intervals plus where the time goes
// (physics step, bike updates, rider, render). Usage: node tools/testbed-perf.mjs [url-base] [seconds]
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:5391/', secs = +(process.argv[3] ?? 8);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(base + 'test.html'); await p.waitForFunction(() => window.__test, null, { timeout: 120000 }); await p.waitForTimeout(1500);
await p.evaluate(() => {
  const T = window.__test, W = window, times = { phys: 0, render: 0, n: 0 };
  const ps = T.phys.step.bind(T.phys); T.phys.step = (dt, cb) => { const a = performance.now(); const r = ps(dt, cb); times.phys += performance.now() - a; return r; };
  const R = T.renderer ?? null;
  W.__perf = { frames: [], times, last: performance.now() };
  const f = () => { const n = performance.now(); W.__perf.frames.push(n - W.__perf.last); W.__perf.last = n; times.n++; requestAnimationFrame(f); }; requestAnimationFrame(f);
});
await p.keyboard.down('KeyW'); await p.waitForTimeout(secs * 1000); await p.keyboard.up('KeyW');
const r = await p.evaluate(() => { const F = window.__perf.frames.slice(5).sort((a, c) => a - c), t = window.__perf.times, bk = window.__test.riding;
  return { frames: F.length, avg: +(F.reduce((a, c) => a + c, 0) / F.length).toFixed(2), p95: +F[Math.floor(F.length * 0.95)].toFixed(1), p99: +F[Math.floor(F.length * 0.99)].toFixed(1), worst: +F.at(-1).toFixed(1), over25: F.filter((x) => x > 25).length, physMsPerFrame: +(t.phys / t.n).toFixed(2), kmh: Math.round(bk.speed() * 3.6) }; });
console.log(JSON.stringify(r));
await b.close();

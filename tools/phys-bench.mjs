// Physics/feel benchmark (headless, vsync off): load time, then frame times (avg / p95 / max / hitches > 33 ms)
// idle on foot, with 6 ragdolls falling at once, and while driving. Used before/after every physics change.
// Usage: node tools/phys-bench.mjs [url]   (default http://localhost:5391/)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const t0 = Date.now();
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
const load = ((Date.now() - t0) / 1000).toFixed(1);
await p.click('#game').catch(() => {});
await p.waitForTimeout(8000);
const sample = (ms) => p.evaluate((ms) => new Promise((res) => {
  const ts = []; let last = performance.now(); const t0 = last;
  const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (n - t0 < ms) requestAnimationFrame(f); else {
    const s = [...ts].sort((a, c) => a - c);
    res({ avg: +(ts.reduce((a, c) => a + c, 0) / ts.length).toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), max: +s[s.length - 1].toFixed(1), hitches: ts.filter((x) => x > 33).length, n: ts.length });
  } };
  requestAnimationFrame(f);
}), ms);
const r = { load, game: await p.evaluate(() => window.__vila.loadSeconds.toFixed(1)) };
r.idle = await sample(5000);
r.rags = await p.evaluate(() => {
  const v = window.__vila, pl = v.player.position();
  const list = v.peds.list.filter((q) => q.down <= 0 && q.mesh.visible).sort((a, c) => a.pos.distanceTo(pl) - c.pos.distanceTo(pl)).slice(0, 6);
  list.forEach((q, i) => v.peds.hit(q, new (q.pos.constructor)(i % 2 ? 9 : -9, 0, 6)));
  return list.length;
});
r.ragFall = await sample(4000);
r.ragRest = await sample(3000);
// drive: enter the car if possible (F), then hold W
await p.keyboard.press('KeyF'); await p.waitForTimeout(1500);
await p.keyboard.down('KeyW');
r.drive = await sample(5000);
await p.keyboard.up('KeyW');
r.errors = errors.length;
console.log(JSON.stringify(r));
await b.close();

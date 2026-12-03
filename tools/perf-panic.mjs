// Panic perf: frame time + peds CPU at the praça, crowd idle vs everyone fleeing (repeated panic + alarm).
// URL=http://localhost:5417/ node tools/perf-panic.mjs
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(process.env.URL ?? 'http://localhost:5417/');
await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.waitForTimeout(8000);
console.log(JSON.stringify(await p.evaluate(async () => {
  const v = window.__vila; const wait = (t) => new Promise((r) => setTimeout(r, t));
  let pc = 0, rc = 0, sc = 0; const o = v.peds.update.bind(v.peds); v.peds.update = (...a) => { const t = performance.now(); o(...a); pc += performance.now() - t; };
  const orr = v.post.render.bind(v.post); v.post.render = (...a) => { const t = performance.now(); orr(...a); rc += performance.now() - t; };
  const os = v.phys.step?.bind(v.phys); if (os) v.phys.step = (...a) => { const t = performance.now(); const r = os(...a); sc += performance.now() - t; return r; };
  const sample = (ms, tick) => new Promise((res) => { pc = 0; rc = 0; sc = 0; const ts = []; let last = performance.now(); const t0 = last;
    const f = () => { const n = performance.now(); ts.push(n - last); last = n; tick?.(n - t0); if (n - t0 < ms) requestAnimationFrame(f); else { const N = ts.length; ts.sort((a, c) => a - c);
      res({ avg: +(ts.reduce((a, x) => a + x, 0) / N).toFixed(2), p95: +ts[Math.floor(N * 0.95)].toFixed(1), peds: +(pc / N).toFixed(2), render: +(rc / N).toFixed(2), phys: +(sc / N).toFixed(2), n: N, vis: v.peds.group.children.filter((c) => c.visible).length, all: v.peds.group.children.length }); } };
    requestAnimationFrame(f); });
  const P = v.player.position().clone(); P.set(0, v.terrain.heightAt(0, 0) + 1, 0);
  v.player.spawnAt(P, 0); await wait(1500);
  v.view([8, P.y + 1, 14], [-10, P.y, -20], 62); await wait(5000);
  const out = { idle: [], panic: [] };
  for (let i = 0; i < 3; i++) out.idle.push(await sample(2500));
  for (let i = 0; i < 3; i++) { let k = -1;
    out.panic.push(await sample(2500, (t) => { const s = Math.floor(t / 600); if (s !== k) { k = s; v.peds.panic(P, 80); v.peds.alarm(P, 80, undefined, false); } })); }
  return out;
})));
await b.close();

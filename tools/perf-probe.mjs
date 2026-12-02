// Headless perf probe: frame times (avg + worst) at several spots, then the cost of each system.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.waitForTimeout(12000);
const out = await p.evaluate(async () => {
  const v = window.__vila;
  const sample = (ms) => new Promise((res) => { const ts = []; let last = performance.now(); const t0 = last;
    const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (n - t0 < ms) requestAnimationFrame(f); else { ts.sort((a, c) => a - c); res({ avg: +(ts.reduce((a, c) => a + c, 0) / ts.length).toFixed(1), p95: +ts[Math.floor(ts.length * 0.95)].toFixed(1), max: +ts[ts.length - 1].toFixed(1), calls: v.renderer.info.render.calls, tris: Math.round(v.renderer.info.render.triangles / 1000) + 'k' }); } };
    requestAnimationFrame(f); });
  const r = {};
  const spots = { start: null, praca: [[30, 6, 40], [0, 2, 0]], grid: [[-60, 1.8, -20], [-60, 2, -90]], river: [[200, 3, 40], [190, 3, -80]], aerial: [[90, 45, 100], [-10, 0, -10]] };
  for (const [k, s] of Object.entries(spots)) { if (s) v.view(s[0], s[1], 60); else v.debug.cam = null; await new Promise((x) => setTimeout(x, 1500)); r[k] = await sample(3000); }
  v.view([-60, 1.8, -20], [-60, 2, -90], 60); await new Promise((x) => setTimeout(x, 1000));
  const groups = v.scene.children.filter((o) => o.name || o.type === 'Group');
  const cost = {};
  const base = (await sample(2500)).avg;
  for (const o of v.scene.children) {
    const n = o.name || o.type; if (!o.visible || ['Scene', 'DirectionalLight', 'HemisphereLight', 'AmbientLight', 'PointLight'].includes(o.type) && !o.name) continue;
    o.visible = false; await new Promise((x) => setTimeout(x, 300)); const t = (await sample(1200)).avg; o.visible = true;
    const d = +(base - t).toFixed(1); if (d > 0.6) cost[n] = (cost[n] || 0) + d;
  }
  return { r, base, cost, shadows: v.renderer.shadowMap.enabled, dpr: v.renderer.getPixelRatio() };
});
console.log(JSON.stringify(out, null, 1));
await b.close();

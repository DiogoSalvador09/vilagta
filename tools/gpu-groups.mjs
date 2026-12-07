// Which part of the town costs the GPU: the main pass's GPU time with each top-level scene group hidden in turn
// (the 'hide groups one by one' method), plus its draw calls / triangles. Usage: node tools/gpu-groups.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:5481/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => (window.__bootLog || []).some((s) => /Pronto/.test(s)), null, { timeout: 240000 });
await p.waitForTimeout(1500); await p.mouse.click(800, 450); await p.keyboard.press('Enter'); await p.waitForTimeout(4000);
await p.evaluate(() => {
  const r = window.__vilaR, gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), S = window.__vila.scene;
  const G = window.__gpu = { open: [], ms: [], info: null };
  const orig = r.render.bind(r);
  r.render = (s, c) => {
    if (s !== S || c !== window.__vila.camera && r.getRenderTarget()?.width === 512) return orig(s, c);
    const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); orig(s, c); gl.endQuery(ext.TIME_ELAPSED_EXT);
    if (r.getRenderTarget()?.width !== 512) { G.open.push(q); G.info = [r.info.render.calls, r.info.render.triangles]; } else gl.deleteQuery(q);
  };
  const tick = () => { G.open = G.open.filter((q) => { if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { G.ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); return false; } return true; }); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const med = async () => { await p.waitForTimeout(600); await p.evaluate(() => { window.__gpu.ms = []; }); await p.waitForTimeout(1800); return p.evaluate(() => { const a = window.__gpu.ms.slice().sort((x, y) => x - y); return [a[a.length >> 1], window.__gpu.info]; }); };
const [base, bi] = await med();
console.log('main pass GPU', base.toFixed(2), 'ms', bi[0], 'calls', (bi[1] / 1e6).toFixed(2), 'M tris');
if (process.argv.includes('base')) { await b.close(); process.exit(0); }
const groups = await p.evaluate(() => window.__vila.scene.children.map((c, i) => { let n = 0; c.traverse((o) => { if (o.isMesh) n++; }); return [i, c.name || c.type, n, c.visible]; }).filter((g) => g[3] && g[2] > 0));
const rows = [];
for (const [i, name, n] of groups) {
  await p.evaluate((i) => { window.__vila.scene.children[i].visible = false; }, i);
  const [ms, info] = await med();
  await p.evaluate((i) => { window.__vila.scene.children[i].visible = true; }, i);
  rows.push([base - ms, name, n, bi[0] - info[0], (bi[1] - info[1]) / 1e3]);
}
rows.sort((a, b) => b[0] - a[0]);
for (const [d, name, n, calls, ktris] of rows.slice(0, 18)) console.log(`${d.toFixed(2).padStart(6)} ms  ${String(calls).padStart(4)} calls ${ktris.toFixed(0).padStart(6)}k tris  ${n} meshes  ${name}`);
await b.close();

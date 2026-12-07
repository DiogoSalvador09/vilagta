// GPU cost per frame in the town game: a timer query around every renderer.render (the main pass, the river mirror,
// shadows, post passes) summed per frame; then with systems switched off one at a time.
// Usage: node tools/gpu-probe-game.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:5481/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => (window.__bootLog || []).some((s) => /Pronto/.test(s)), null, { timeout: 240000 });
await p.waitForTimeout(1500); await p.mouse.click(800, 450); await p.keyboard.press('Enter'); await p.waitForTimeout(4000);
console.log(await p.evaluate(() => {
  const r = window.__vilaR, gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return 'no timer query';
  const G = window.__gpu = { open: [], frames: [], cur: 0, calls: 0, n: 0 };
  const orig = r.render.bind(r);
  r.render = (s, c) => { const q = gl.createQuery(); const rt = r.getRenderTarget(); const lab = (s === window.__vila.scene ? 'SCENE' : (s.children.length === 1 && s.children[0].material ? 'post:' + (s.children[0].material.name || s.children[0].material.type) : 'scene(' + s.children.length + ')')) + (rt ? '->' + (rt.texture?.name || rt.width + 'x' + rt.height) : '->screen') + ' cam:' + (c.type === 'OrthographicCamera' ? 'ortho' : c === window.__vila.camera ? 'main' : 'other'); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); orig(s, c); gl.endQuery(ext.TIME_ELAPSED_EXT); G.open.push([q, G.n, lab]); };
  const tick = () => {
    G.open = G.open.filter(([q, f, lab]) => { if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; G.frames[f] = (G.frames[f] || 0) + ms; (G.by ??= {}); const k = lab; G.by[k] = G.by[k] || [0, 0]; G.by[k][0] += ms; G.by[k][1]++; gl.deleteQuery(q); return false; } return true; });
    G.n++; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return 'ok ' + r.domElement.width + 'x' + r.domElement.height + ' pr ' + r.getPixelRatio();
}));
const measure = async (label, setup, undo) => {
  if (setup) await p.evaluate(setup); await p.waitForTimeout(1200);
  const n0 = await p.evaluate(() => window.__gpu.n); await p.waitForTimeout(2500);
  const r = await p.evaluate((n0) => { const G = window.__gpu; const ms = G.frames.slice(n0, G.n - 5).filter((x) => x > 0).sort((a, b) => a - b); return { med: ms[ms.length >> 1], p90: ms[Math.floor(ms.length * 0.9)], n: ms.length, calls: window.__vilaR.info.render.calls, tris: window.__vilaR.info.render.triangles, progs: window.__vilaR.info.programs.length }; }, n0);
  console.log(label.padEnd(24), 'GPU/frame median', r.med?.toFixed(2), 'ms p90', r.p90?.toFixed(2), `(${r.n} frames, last pass ${r.calls} calls ${(r.tris / 1000).toFixed(0)}k tris)`);
  if (undo) await p.evaluate(undo);
};
await p.evaluate(() => { window.__gpu.by = {}; });
await measure('on foot, start');
console.log(await p.evaluate(() => { const G = window.__gpu, by = G.by, tot = Object.values(by).reduce((a, [ms]) => a + ms, 0); return Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).slice(0, 14).map(([k, [ms, n]]) => `  ${(ms / tot * 100).toFixed(0).padStart(3)}%  ${(ms / n).toFixed(2)} ms x${(n / (G.n || 1) * 1).toFixed(2)}/frame  ${k}`).join(String.fromCharCode(10)); }));
await measure('no river mirror', '(() => { const s = window.__vila.scene; s.traverse((o) => { if (o.userData?.prerender) { o.userData.__pr = o.userData.prerender; o.userData.prerender = null; } }); })()', '(() => { window.__vila.scene.traverse((o) => { if (o.userData?.__pr) o.userData.prerender = o.userData.__pr; }); })()');
await measure('no shadows', '(() => { window.__vilaR.shadowMap.autoUpdate = false; })()', '(() => { window.__vilaR.shadowMap.autoUpdate = true; })()');
await p.keyboard.down('KeyF'); await p.waitForTimeout(80); await p.keyboard.up('KeyF'); await p.waitForTimeout(1500);
await measure('in the car');
await p.keyboard.down('KeyW'); await measure('driving'); await p.keyboard.up('KeyW');
await b.close();

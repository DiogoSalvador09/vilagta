// Exactly what the town draws in one frame: every draw call counted (Object3D.onAfterRender fires per draw) by
// top-level scene group and by pass (the main camera, the sun's shadow map, the river mirror), with its triangles.
// Usage: node tools/draw-census.mjs [url] [x,z,heading]   (default: the start spot)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:5481/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => (window.__bootLog || []).some((s) => /Pronto/.test(s)), null, { timeout: 240000 });
await p.waitForTimeout(1500); await p.mouse.click(800, 450); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
console.log(await p.evaluate(async () => {
  const S = window.__vila.scene, main = window.__vila.camera, r = window.__vilaR;
  const top = new Map(); for (const c of S.children) c.traverse((o) => top.set(o, c.name || c.type));
  const sun = []; S.traverse((o) => { if (o.isLight && o.shadow?.camera) sun.push(o.shadow.camera); });
  const tally = new Map(); let on = false;
  const hook = function (rr, sc, cam, geo) {
    if (!on) return;
    const pass = cam === main ? 'main' : sun.includes(cam) ? 'shadow' : (rr.getRenderTarget()?.width === 512 ? 'mirror' : 'other');
    const n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * (this.isInstancedMesh ? this.count : 1);
    const k = pass + '|' + (top.get(this) ?? '?');
    const t = tally.get(k) ?? [0, 0]; t[0]++; t[1] += n; tally.set(k, t);
  };
  S.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { const prev = o.onAfterRender; o.onAfterRender = function (...a) { hook.apply(this, a); prev?.apply(this, a); }; const ps = o.onAfterShadow; o.onAfterShadow = function (rr, obj, cam, scam, geo) { if (on) { const n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * (this.isInstancedMesh ? this.count : 1); const k = 'shadow|' + (top.get(this) ?? '?'); const t = tally.get(k) ?? [0, 0]; t[0]++; t[1] += n; tally.set(k, t); } ps?.apply(this, arguments); }; } });
  await new Promise((res) => requestAnimationFrame(() => { on = true; requestAnimationFrame(() => requestAnimationFrame(() => { on = false; res(); })); }));
  // two frames counted (the mirror runs every other frame): per frame = /2
  const passes = {}; for (const [k, [c, t]] of tally) { const [pass] = k.split('|'); passes[pass] = passes[pass] || [0, 0]; passes[pass][0] += c / 2; passes[pass][1] += t / 2; }
  let out = 'per frame by pass: ' + Object.entries(passes).map(([k, [c, t]]) => `${k} ${c.toFixed(0)} calls ${(t / 1e6).toFixed(2)} M tris`).join(' | ') + '\n';
  out += [...tally].sort((a, b) => b[1][0] - a[1][0]).slice(0, 26).map(([k, [c, t]]) => `  ${(t / 2 / 1e6).toFixed(2).padStart(6)} M  ${String(c / 2).padStart(5)} calls  ${k}`).join('\n');
  return out;
}));
await b.close();

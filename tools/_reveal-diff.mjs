// What gets created on the first frames after the reveal: new program names/keys, texture + geometry counts.
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const url = process.env.URL ?? 'http://localhost:5300/';
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'vila-rd-')), { headless: true, viewport: { width: 1600, height: 900 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await ctx.newPage();
await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
await p.goto(url, { waitUntil: 'commit', timeout: 120000 });
await p.waitForFunction(() => document.getElementById('ld-status')?.textContent.startsWith('Pronto'), null, { timeout: 240000 });
await p.waitForTimeout(1500);
const before = await p.evaluate(() => { const R = window.__vilaR; window.__rdKeys = new Set(R.info.programs.map((q) => q.cacheKey)); return { progs: R.info.programs.length, tex: R.info.memory.textures, geo: R.info.memory.geometries }; });
await p.keyboard.press('Enter');
const after = await p.evaluate(async () => {
  const R = window.__vilaR, out = []; let last = performance.now();
  for (let i = 0; i < 90; i++) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); if (n - last > 40) out.push([i, Math.round(n - last), R.info.programs.length, R.info.memory.textures, R.info.memory.geometries]); last = n; }
  const fresh = R.info.programs.filter((q) => !window.__rdKeys.has(q.cacheKey)).map((q) => (q.name || '?') + ' | ' + q.cacheKey.slice(0, 90));
  return { long: out, progs: R.info.programs.length, tex: R.info.memory.textures, geo: R.info.memory.geometries, fresh };
});
console.log(JSON.stringify({ before, after }, null, 1));
await ctx.close();

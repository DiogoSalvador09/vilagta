// Cold then warm load in one persistent profile (HTTP + GPU shader caches survive between the two loads).
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const url = process.env.URL ?? 'http://localhost:5199/';
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'vila-')), { headless: true, viewport: { width: 1920, height: 1080 }, args: ['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'] });
for (const run of ['cold', 'warm']) {
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto(url);
  await p.waitForFunction(() => !document.getElementById('loading') || document.getElementById('loading').classList.contains('done'), null, { timeout: 240000 });
  console.log(run, ((Date.now() - t0) / 1000).toFixed(1) + ' s', JSON.stringify(await p.evaluate(() => window.__bootLog.slice(-7))));
  await p.close();
}
await ctx.close();

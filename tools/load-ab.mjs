// Load-time A/B: alternate two builds N times, print the game's own load seconds for each.
// Usage: node tools/load-ab.mjs <urlA> <urlB> [n]
import { chromium } from 'playwright';
const [A, B, n = 3] = process.argv.slice(2);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const res = { A: [], B: [] };
for (let i = 0; i < +n; i++) for (const [k, url] of [['A', A], ['B', B]]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
  res[k].push(+(await p.evaluate(() => window.__vila.loadSeconds)).toFixed(1)); await p.close();
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log(`A ${res.A.join(' ')} avg ${avg(res.A)} | B ${res.B.join(' ')} avg ${avg(res.B)}`);
await b.close();

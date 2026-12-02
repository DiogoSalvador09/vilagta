// Several headless screenshots from one page load (ground/roads review).
// Camera/look heights are relative to the terrain under them.
// Usage: node tools/ground-shots.mjs <prefix> [sky=2] [names...]
import { chromium } from 'playwright';
const [prefix = 'data/playtest/ground', sky = '2', ...only] = process.argv.slice(2);
const VIEWS = {
  praca: [[30, 25, 30], [0, 0, 0]],
  pracaEye: [[25, 1.7, 5], [0, 1, 0]],
  pracaLow: [[14, 1.2, 12], [2, 0, 2]],
  street: [[113, 1.6, 150], [125, 1.0, 195]],
  ped: [[50, 1.7, -85], [58, 1.2, -50]],
  river: [[200, 1.7, 0], [200, 1.5, -80]],
  prom: [[150, 12, 60], [160, 0, 0]],
  salinas: [[-600, 40, -900], [-900, 0, -1200]],
  fields: [[-700, 30, 300], [-900, 0, 450]],
  junction: [[98, 5, 122], [112, 0, 142]],
  kerb: [[108, 0.9, 165], [118, 0.2, 180]],
  stadium: [[60, 60, 800], [0, 0, 650]],
};
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', (m) => { const t = m.text(); if (m.type() !== 'debug' && !/X4000|PCFSoft/.test(t) && (m.type() !== 'log' || /\[ground\]/.test(t))) logs.push(`${m.type()}: ${t.slice(0, 600)}`); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 180000 }).catch(() => logs.push('never loaded'));
await page.evaluate(async (s) => { await window.__vila.setSky(Number(s)); }, sky).catch((e) => logs.push('sky ' + e.message));
for (const [name, [pos, look]] of Object.entries(VIEWS)) {
  if (only.length && !only.includes(name)) continue;
  await page.waitForFunction(() => window.__vila, null, { timeout: 180000 });
  await page.evaluate(([p, l]) => { const v = window.__vila, h = (x, z) => v.terrain.heightAt(x, z); v.view([p[0], p[1] + h(p[0], p[2]), p[2]], [l[0], l[1] + h(l[0], l[2]), l[2]], 55); }, [pos, look]);
  await page.waitForTimeout(1800);
  const info = await page.evaluate(() => JSON.stringify(window.__vila?.info?.() ?? {}));
  await page.screenshot({ path: `${prefix}_${name}.png` });
  console.log(name, info);
}
console.log(logs.slice(0, 25).join('\n') || 'no errors');
await browser.close();

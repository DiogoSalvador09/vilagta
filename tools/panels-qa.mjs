// Panel damage QA: stop the car, bend the bonnet and the front-right door, knock the front-left door and front
// bumper off, screenshot from the front-left quarter. Usage: node tools/panels-qa.mjs [url] -> data/panels.png
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(4000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.evaluate(() => { const v = window.__vila, c = v.car; const q = c.position.clone(), h = c.heading; v.goto(q.x, q.z, h);
  c.damagePanel('bonnet', 0.6); c.damagePanel('doorFR', 0.6); c.damagePanel('doorFL', 1); c.damagePanel('bumperF', 1);
  const f = { x: Math.sin(h), z: Math.cos(h) }, l = { x: Math.cos(h), z: -Math.sin(h) };
  v.view([q.x + f.x * 4.5 + l.x * 3.5, q.y + 1.6, q.z + f.z * 4.5 + l.z * 3.5], [q.x, q.y + 0.2, q.z], 50); });
await p.waitForTimeout(2500);
await p.screenshot({ path: 'data/panels.png' });
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

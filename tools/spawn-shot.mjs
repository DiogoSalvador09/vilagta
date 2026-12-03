// Screenshot of the start area (the player's car + the two bikes) -> data/spawn-area.png. Usage: node tools/spawn-shot.mjs [url]
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
await p.goto(process.argv[2] ?? 'http://localhost:5391/'); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(6000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
console.log(await p.evaluate(() => { const v = window.__vila, bk = v.bikes[0].pos, h = v.bikes[0].h; const s = { x: Math.cos(h), z: -Math.sin(h) };
  v.view([bk.x - s.x * 5 - Math.sin(h) * 3, bk.y + 1.8, bk.z - s.z * 5 - Math.cos(h) * 3], [bk.x + s.x * 2, bk.y + 0.5, bk.z + s.z * 2], 60);
  return JSON.stringify(v.bikes.map((x) => +x.pos.y.toFixed(2)).concat([+v.terrain.heightAt(bk.x, bk.z).toFixed(2)])); }));
await p.waitForTimeout(1500);
await p.screenshot({ path: 'data/spawn-area.png' });
await b.close();

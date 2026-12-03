// Flat-tyre QA: drive straight (W only, no steering) for 3 s from the start, intact vs front-left burst; report how
// far the car drifts off its starting line and its heading change, plus speed. Also screenshots a smoking engine.
// Usage: node tools/tyre-qa.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(4000);
await p.keyboard.press('KeyF'); await p.waitForTimeout(1200);
await p.evaluate(() => { const v = window.__vila; window.__home = { p: v.car.position.clone(), h: v.car.heading }; });
const run = async (flat) => {
  await p.evaluate((flat) => { const v = window.__vila, H = window.__home; v.goto(H.p.x, H.p.z, H.h); if (flat) v.car.burstTyre(0); }, flat);
  await p.waitForTimeout(900);
  await p.keyboard.down('KeyW'); await p.waitForTimeout(3000); await p.keyboard.up('KeyW');
  return p.evaluate(() => { const v = window.__vila, H = window.__home, c = v.car.position; const f = { x: Math.sin(H.h), z: Math.cos(H.h) };
    const dx = c.x - H.p.x, dz = c.z - H.p.z; const side = dx * f.z - dz * f.x; let dh = v.car.heading - H.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    return { kmh: +(Math.abs(v.car.speed) * 3.6).toFixed(0), along: +(dx * f.x + dz * f.z).toFixed(1), offLine: +side.toFixed(2), headingDeg: +(dh * 57.3).toFixed(1), flat: v.car.tyreFlat.map(Number).join('') }; });
};
const ok = await run(false), flat = await run(true);
console.log(JSON.stringify({ ok, flat }));
await p.evaluate(() => { const v = window.__vila; const c0 = v.car.position.clone(), h = v.car.heading; v.goto(c0.x, c0.z, h); v.car.engineHealth = 80; const c = v.car.position; v.view([c.x + Math.cos(h) * 6 + Math.sin(h) * 2, c.y + 1.8, c.z - Math.sin(h) * 6 + Math.cos(h) * 2], [c.x + Math.sin(h) * 1.2, c.y + 1.2, c.z + Math.cos(h) * 1.2], 50); for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.waitForTimeout(2500);
await p.screenshot({ path: 'data/engine-smoke.png' });
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

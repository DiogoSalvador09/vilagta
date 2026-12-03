// Surface grip QA: car on the straight riverfront road, accelerate to 60 km/h, brake (S) to a stop; dry vs soaked.
// Prints the stopping distance and the grip multiplier under the wheels. Real (ABS) from 60 km/h: dry ~14 m,
// wet ~19 m. Usage: node tools/grip-qa.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(4000);
await p.keyboard.press('KeyF'); await p.waitForTimeout(1200);
const run = async (wet) => {
  await p.evaluate((wet) => { const v = window.__vila; v.rain.raining = wet > 0; v.rain.soak(wet); const s = v.car.position; window.__start = s.clone(); }, wet);
  // drive back to the start line each time: teleport to the same spot / heading
  await p.evaluate(() => { const v = window.__vila; if (!window.__home) window.__home = { p: v.car.position.clone(), h: v.car.heading }; v.goto(window.__home.p.x, window.__home.p.z, window.__home.h); });
  await p.waitForTimeout(800);
  await p.keyboard.down('KeyW');
  for (let i = 0; i < 200; i++) { if (await p.evaluate(() => Math.abs(window.__vila.car.speed) * 3.6) >= 60) break; await p.waitForTimeout(30); }
  await p.keyboard.up('KeyW');
  const s0 = await p.evaluate(() => { const v = window.__vila; window.__b = v.car.position.clone(); return { kmh: +(v.car.speed * 3.6).toFixed(1), grip: +v.car.gripMul.toFixed(2) }; });
  await p.keyboard.down('KeyS');
  for (let i = 0; i < 200; i++) { if (await p.evaluate(() => Math.abs(window.__vila.car.speed)) < 0.3) break; await p.waitForTimeout(20); }
  await p.keyboard.up('KeyS');
  const d = await p.evaluate(() => +window.__vila.car.position.distanceTo(window.__b).toFixed(1));
  return { wet, ...s0, stopM: d };
};
const dry = await run(0), wet = await run(1);
await p.evaluate(() => { const v = window.__vila; v.rain.raining = false; v.rain.soak(0); });
console.log(JSON.stringify({ dry, wet, ratio: +(wet.stopM / dry.stopM).toFixed(2), realRatio: +(19 / 14).toFixed(2) }));
await b.close();

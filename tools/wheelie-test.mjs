// Wheelie / stoppie probe: rides at a speed, holds Shift+W (wheelie) or Shift+S (stoppie), logs pitch, and
// screenshots the bike from the side at the highest pitch (checks the wheel on the ground doesn't sink).
// Usage: node tools/wheelie-test.mjs wheelie|stoppie <startKmh> <holdSeconds>
import { chromium } from 'playwright';
const BIKE = Number(process.env.BIKE ?? 0);   // which parked bike (0 = red sport, 1 = dirt)
const mode = process.argv[2] ?? 'wheelie', kmh = Number(process.argv[3] ?? 25), holdS = Number(process.argv[4] ?? 2);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction(() => window.__vila && window.__vila.bikes?.length, null, { timeout: 120000 });
await p.waitForTimeout(6000);
await p.click('#game');
// put a bike on the riverfront avenue pointing north (long straight)
await p.evaluate((bi) => { const v = window.__vila; const bk = v.bikes[bi]; if (bi > 0) { const b0 = v.bikes[0], q0 = b0.pos, h0 = b0.h; b0.place(q0.clone().add(new q0.constructor(0, 0, 40)), h0); bk.place(q0, h0); } const q = bk.pos; v.player.spawnAt(new q.constructor(q.x + 1.2, q.y, q.z), 0); }, BIKE);
await p.waitForTimeout(400);
await p.keyboard.press('KeyF');
await p.waitForTimeout(800);
const st = () => p.evaluate(() => { const v = window.__vila; const r = v.riding(); return r ? { kmh: +(Math.abs(r.speed()) * 3.6).toFixed(1), pitchDeg: +((r.pitch || 0) * 57.3).toFixed(1), gear: r.gear, crash: r.crash > 0 } : null; });
for (let i = 0; i < 200; i++) { const s = await st(); if (!s) break; if (s.kmh < kmh) await p.keyboard.down('KeyW'); else { await p.keyboard.up('KeyW'); break; } await p.waitForTimeout(50); }
const log = []; let best = -1;
if (mode === 'wheelie') { await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); }
else { await p.keyboard.up('KeyW'); await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyS'); }
const t0 = Date.now();
while (Date.now() - t0 < holdS * 1000) {
  const s = await st(); if (!s) break; log.push({ t: ((Date.now() - t0) / 1000).toFixed(2), ...s });
  if (Math.abs(s.pitchDeg) > best) {
    best = Math.abs(s.pitchDeg);
    await p.evaluate(() => { const v = window.__vila; const r = v.riding(); const q = r.root.position, h = r.h; v.view([q.x + Math.cos(h) * 4.5, q.y + 0.9, q.z - Math.sin(h) * 4.5], [q.x, q.y + 0.6, q.z], 45); });
    await p.waitForTimeout(30);
    await p.screenshot({ path: `data/playtest/${mode}.png` });
    await p.evaluate(() => { window.__vila.debug.cam = null; });
  }
  await p.waitForTimeout(80);
}
await p.keyboard.up('KeyW'); await p.keyboard.up('KeyS'); await p.keyboard.up('ShiftLeft');
const t1 = Date.now();
while (Date.now() - t1 < 1500) { const s = await st(); if (s) log.push({ t: 'rel+' + ((Date.now() - t1) / 1000).toFixed(2), ...s }); await p.waitForTimeout(120); }
for (const l of log) console.log(JSON.stringify(l));
await b.close();

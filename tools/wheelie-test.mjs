// Wheelie / stoppie probe. Rides at a speed, runs a scenario, logs pitch over time, saves side-view frames.
// Usage: node tools/wheelie-test.mjs <scenario> [startKmh] [seconds]
//   scenarios: steady  = pop it (Shift+W) to ~20 deg, then hold W alone (steady throttle): must loop or fall, not hold
//              chop    = pop it, then let go of everything: the front must come down
//              hold    = pop it, then hold ~30 deg by modulating W / S (bang-bang rider): must be possible
//              chophand = pop it, then let go and hold Space (rear brake)
//              over    = keep Shift+W held: loops over (crash)
//              stoppie = Shift+S at speed (legacy)
//   env: BIKE=0 sport, 1 dirt; URL; SHOTS=0 to skip frames; OUT=data/wheelie
import { chromium } from 'playwright';
import fs from 'node:fs';
const BIKE = Number(process.env.BIKE ?? 0);
const mode = process.argv[2] ?? 'steady', kmh = Number(process.argv[3] ?? 25), runS = Number(process.argv[4] ?? 4);
const OUT = process.env.OUT ?? 'data/wheelie', TAG = process.env.TAG ?? '';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
await p.goto(process.env.URL ?? 'http://localhost:5414/');
await p.waitForFunction(() => window.__vila && window.__vila.bikes?.length, null, { timeout: 180000 });
await p.waitForTimeout(6000);
await p.click('#game');
await p.evaluate((bi) => { const v = window.__vila; const bk = v.bikes[bi]; if (bi > 0) { const b0 = v.bikes[0], q0 = b0.pos, h0 = b0.h; b0.place(q0.clone().add(new q0.constructor(0, 0, 40)), h0); bk.place(q0, h0); } const q = bk.pos; v.player.spawnAt(new q.constructor(q.x + 1.2, q.y, q.z), 0); }, BIKE);
await p.waitForTimeout(400);
await p.keyboard.press('KeyF');
await p.waitForTimeout(800);
const st = () => p.evaluate(() => { const v = window.__vila; const r = v.riding(); return r ? { kmh: +(Math.abs(r.speed()) * 3.6).toFixed(1), pitch: +((r.pitch || 0) * 57.3).toFixed(1), gear: r.gear, aL: +(r.aLong||0).toFixed(1), pv: +(r.pv||0).toFixed(2), crash: r.crash > 0 || !!r.downed } : null; });
const down = new Set();
const key = async (k, on) => { if (on && !down.has(k)) { down.add(k); await p.keyboard.down(k); } else if (!on && down.has(k)) { down.delete(k); await p.keyboard.up(k); } };
for (let i = 0; i < 300; i++) { const s = await st(); if (!s) break; if (s.kmh < kmh) await key('KeyW', true); else break; await p.waitForTimeout(40); }
const log = []; let shotN = 0, lastShot = -1;
const shot = async (t) => {
  if (process.env.SHOTS === '0' || t - lastShot < 0.35 || shotN >= 12) return; lastShot = t;
  await p.evaluate(() => { const v = window.__vila; const r = v.riding() || v.bikes[0]; const q = r.root.position, h = r.h; v.view([q.x + Math.cos(h) * 5, q.y + 1.0, q.z - Math.sin(h) * 5], [q.x, q.y + 0.8, q.z], 45); });
  await p.waitForTimeout(20);
  await p.screenshot({ path: `${OUT}/${TAG}${mode}_${String(shotN++).padStart(2, '0')}.png` });
  await p.evaluate(() => { window.__vila.debug.cam = null; });
};
// phase 1 (all wheelie scenarios): pop it up to ~20 deg with Shift+W
const t0 = Date.now(); const T = () => (Date.now() - t0) / 1000;
let phase = mode === 'stoppie' ? 'stoppie' : 'pop';
if (phase === 'stoppie') { await key('KeyW', false); await key('ShiftLeft', true); await key('KeyS', true); }
while (T() < runS + 3) {
  const s = await st(); if (!s) { log.push({ t: +T().toFixed(2), ev: 'CRASH(off bike)' }); break; } const t = T();
  log.push({ t: +t.toFixed(2), ph: phase, ...s });
  if (s.crash) { log.push({ t: +t.toFixed(2), ev: 'CRASH' }); break; }
  if (phase === 'pop') {
    await key('ShiftLeft', true); await key('KeyW', true);
    if (mode !== 'over' && s.pitch >= Number(process.env.POPTO ?? 20)) { phase = mode; }
    if (mode !== 'over' && t > 3) { phase = mode; }
  }
  if (phase === 'steady') { await key('ShiftLeft', false); await key('KeyS', false); await key('KeyW', true); }
  if (phase === 'chophand') { await key('ShiftLeft', false); await key('KeyW', false); await key('Space', true); if (s.pitch <= 0 && log.filter(l => l.ph === 'chophand').length > 3) { log.push({ t: +t.toFixed(2), ev: 'DOWN' }); break; } }
  if (phase === 'chop') { await key('ShiftLeft', false); await key('KeyW', false); await key('KeyS', false); if (s.pitch <= 0 && log.filter(l => l.ph === 'chop').length > 3) { log.push({ t: +t.toFixed(2), ev: 'DOWN' }); break; } }
  if (phase === 'hold') {   // a rider holding ~30 deg: gas when it sags, off when it climbs, rear brake when it gets away
    const e = s.pitch - 30 + s.pv * 57.3 * 0.3;   // rider reads angle + where it is heading (~0.3 s ahead)
    await key('ShiftLeft', e < -6); await key('KeyW', e < 0); await key('KeyS', e > 6);
  }
  if (phase !== 'hold' || ((t * 1000) | 0) % 1500 < 40) await shot(t);
  if (t > runS + (phase === 'pop' ? 3 : 0)) break;
  await p.waitForTimeout(30);
}
for (const k of [...down]) await key(k, false);
const t1 = T();
while (T() - t1 < 1.5) { const s = await st(); if (s) log.push({ t: +T().toFixed(2), ph: 'rel', ...s }); await p.waitForTimeout(100); }
// compact pitch curve: one sample per ~0.2 s
let lt = -1; const curve = [];
for (const l of log) { if (l.ev) { curve.push(l.ev + '@' + l.t); continue; } if (l.t - lt >= 0.2) { lt = l.t; curve.push(`${l.t}s:${l.pitch}°${l.ph[0]}${l.gear} a${l.aL} w${l.pv}`); } }
console.log(`${TAG}${mode} bike=${BIKE} start=${kmh}km/h`); console.log(curve.join('  '));
fs.writeFileSync(`${OUT}/${TAG}${mode}_bike${BIKE}.json`, JSON.stringify(log));
await b.close();

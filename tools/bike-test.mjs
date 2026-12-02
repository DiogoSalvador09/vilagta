// Bike behaviour probe (headless): gets on the nearest bike, holds a speed, then a turn, and logs
// speed / lean / roll rate / rider hang-off / knee-out / tuck over time; screenshots from the side.
// Usage: node tools/bike-test.mjs <targetKmh> <steerSeconds> [tag] [bikeIndex]   (env KIND=dirt forces the type)
import { chromium } from 'playwright';
const kmh = Number(process.argv[2] ?? 10), steerS = Number(process.argv[3] ?? 2), tag = process.argv[4] ?? `k${kmh}`;
const BIKE = Number(process.argv[5] ?? process.env.BIKE ?? 0);   // which parked bike (0 = red sport bike)
const KIND = process.env.KIND || '';                          // test hook: force bike.kind ('dirt') before getting on
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split(String.fromCharCode(10)).slice(0, 3).join(' | ')));
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction(() => window.__vila && window.__vila.bikes?.length, null, { timeout: 120000 });
await p.waitForTimeout(6000);
await p.click('#game');
// walk to the nearest bike and get on
await p.evaluate(([bi, kind]) => { const v = window.__vila; const bk = v.bikes[bi]; if (kind) bk.kind = kind; if (bi > 0) { const b0 = v.bikes[0], q0 = b0.pos, h0 = b0.h; b0.place(q0.clone().add(new q0.constructor(0, 0, 40)), h0); bk.place(q0, h0); } const q = bk.pos; v.player.spawnAt(new q.constructor(q.x + 1.2, q.y, q.z), 0); }, [BIKE, KIND]);
await p.waitForTimeout(400);
await p.keyboard.press('KeyF');
await p.waitForTimeout(800);
const state = () => p.evaluate(() => { const v = window.__vila; const r = v.riding(); if (!r) return null; const rd = v.rider?.rd ?? {}; const fr = window.__vilaFrames = (window.__vilaFrames || 0); return { f: v.fps.frames, val: Math.round(v.fps.value), dbg: !!v.debug.cam, paused: v.hud.paused, kmh: +(Math.abs(r.speed()) * 3.6).toFixed(1), leanDeg: +(r.leanA * 57.3).toFixed(1), rollRate: +((r.rollV || 0) * 57.3).toFixed(0), hang: +(rd.hang || 0).toFixed(2), hold: +(rd.hold || 0).toFixed(2), tuck: +(rd.tuck || 0).toFixed(2), turnR: +(Math.abs(r.speed()) / Math.max(1e-3, Math.abs(r.w || 0))).toFixed(1) }; });
// reach target speed with throttle taps
for (let i = 0; i < 200; i++) {
  const s = await state(); if (!s) { console.log('not riding'); break; }
  if (s.kmh < kmh) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW');
  if (i > 30 && Math.abs(s.kmh - kmh) < 2) break;
  await p.waitForTimeout(50);
}
const log = [];
await p.keyboard.down('KeyA');
const t0 = Date.now();
while (Date.now() - t0 < steerS * 1000) {
  const s = await state(); if (s) log.push({ t: ((Date.now() - t0) / 1000).toFixed(2), ...s });
  if (s && s.kmh < kmh) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW');
  await p.waitForTimeout(100);
}
await p.evaluate(() => { const v = window.__vila; const r = v.riding(); const q = r.root.position; const h = r.h; v.view([q.x - Math.sin(h) * 4 + Math.cos(h) * 1.5, q.y + 1.6, q.z - Math.cos(h) * 4 - Math.sin(h) * 1.5], [q.x, q.y + 0.8, q.z], 45); });
await p.waitForTimeout(150);
await p.screenshot({ path: `data/playtest/bike_${tag}.png` });
await p.keyboard.up('KeyA');
// release: how the bike stands back up (momentum / overshoot)
const t1 = Date.now();
while (Date.now() - t1 < 1200) { const s = await state(); if (s) log.push({ t: 'rel+' + ((Date.now() - t1) / 1000).toFixed(2), ...s }); await p.waitForTimeout(100); }
await p.keyboard.up('KeyW');
for (const l of log) console.log(JSON.stringify(l));
console.log('errors:', errs.length ? errs.slice(0, 3).join(' || ') : 'none');
await b.close();

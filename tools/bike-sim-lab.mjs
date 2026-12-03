// Handling lab for the rigid-body bike (?bike=sim): a 2 x 2 km flat slab 200 m up (no kerbs, no traffic), the bike and
// rider put on it, then measured manoeuvres: 0-100, steady turns (lean vs tan^-1(v^2/gR)), braking (g), wheelie.
// Usage: node tools/bike-sim-lab.mjs [url] [sport|dirt]
import { chromium } from 'playwright';
const url = (process.argv[2] ?? 'http://localhost:5391/') + '?bike=sim', kind = process.argv[3] ?? 'sport';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 240 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(3000);
await p.evaluate((kind) => {
  const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(1000, 0.5, 1000).setTranslation(0, 199.5, 0).setFriction(1));
  bk.place(new T(0, 200, 0), 0); window.__bk = bk;
  V.player.spawnAt(new T(1.0, 200.1, 0), 0);
}, kind);
await p.waitForTimeout(800); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const st = () => p.evaluate(() => { const bk = window.__bk, lv = bk.body.linvel(), av = bk.body.angvel(), v = Math.hypot(lv.x, lv.z);
  return { t: performance.now(), v, kmh: v * 3.6, roll: (bk.roll || 0) * 57.3, pitch: (bk.pitch || 0) * 57.3, wy: av.y, down: !!bk.downed, y: bk.pos.y }; });
const run = async (keys, ms) => { const out = []; for (const k of keys) await p.keyboard.down(k); const t0 = Date.now(); while (Date.now() - t0 < ms) { out.push(await st()); await p.waitForTimeout(40); } for (const k of keys) await p.keyboard.up(k); return out; };
const res = {};
// 0-100
let a = await run(['KeyW'], 4000); const i100 = a.findIndex((s) => s.kmh >= 100);
res.zeroTo100 = i100 > 0 ? ((a[i100].t - a[0].t) / 1000).toFixed(2) + ' s' : `not reached (max ${Math.max(...a.map((s) => s.kmh)).toFixed(0)})`;
res.launchMaxPitch = Math.max(...a.map((s) => s.pitch)).toFixed(1);
// brake from current speed
let v0 = (await st()).kmh; a = await run(['KeyS'], 5000); const stop = a.findIndex((s) => s.kmh < 2);
res.brakeTrace = a.filter((_, i) => i % 6 === 0).map((s) => `${s.kmh.toFixed(0)}/${s.pitch.toFixed(0)}/${s.roll.toFixed(0)}${s.down ? 'D' : ''}`).join(' ');
res.brake = stop > 0 ? `${v0.toFixed(0)}->0 in ${((a[stop].t - a[0].t) / 1000).toFixed(2)} s = ${((v0 / 3.6) / ((a[stop].t - a[0].t) / 1000) / 9.81).toFixed(2)} g, max pitch ${Math.min(...a.map((s) => s.pitch)).toFixed(1)}` : 'did not stop';
// steady turns at three speeds: get to speed, then hold A with throttle to keep speed
for (const target of [25, 45, 75]) {
  a = await run(['KeyW'], 200); let s = await st(); let n = 0;
  while (s.kmh < target && n++ < 80) { await p.keyboard.down('KeyW'); await p.waitForTimeout(50); s = await st(); }
  await p.keyboard.up('KeyW');
  a = await run(process.env.COAST ? ['KeyA'] : ['KeyA', 'KeyW'], 2200); const tail = a.slice(-12).filter((x) => Math.abs(x.wy) > 0.05);
  const m = (f) => tail.reduce((q, x) => q + f(x), 0) / Math.max(1, tail.length);
  const vv = m((x) => x.v), wy = m((x) => Math.abs(x.wy)), Rr = vv / wy;
  res['turn' + target] = `v ${(vv * 3.6).toFixed(0)} km/h R ${Rr.toFixed(1)} m lean ${m((x) => Math.abs(x.roll)).toFixed(1)} need ${(Math.atan(vv * vv / (9.81 * Rr)) * 57.3).toFixed(1)} lat ${(vv * wy / 9.81).toFixed(2)} g down ${a.some((x) => x.down)}`;
  await run(['KeyS'], 2500);
  if ((await st()).down) { res['turn' + target] += ' CRASHED'; break; }
}
// wheelie: from ~40 km/h, Shift+W 2 s, then release
a = await run(['KeyW'], 700); a = await run(['ShiftLeft', 'KeyW'], 2000); const up = a; a = await run([], 1500);
res.wheelie = `max ${Math.max(...up.map((s) => s.pitch)).toFixed(1)} deg, after release ${a.at(-1).pitch.toFixed(1)} deg, down ${a.some((x) => x.down)}`;
console.log(JSON.stringify(res, null, 1));
console.log('errors:', errors.length ? errors.slice(0, 5).join('\n') : 'none');
await b.close();

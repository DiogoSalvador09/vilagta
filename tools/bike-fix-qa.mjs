// Quick numeric checks for the 5 Dec bike fixes, on the test ground, frame-exact (rAF pumped at 60 Hz):
// burnout D direction vs riding D, Shift+W wheelie at speed (sport), 100-0 braking (sport), Space+W rev and dump,
// dirt bike top speed vs its limiter. Usage: node tools/bike-fix-qa.mjs <url-to-test.html>
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5395/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 480, height: 320 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 180000 });
await p.click('canvas').catch(() => {});
await p.evaluate(() => { const q = []; let t = performance.now(); window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; }; window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } }; });
await p.waitForTimeout(400);
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
const st = (bi) => p.evaluate((bi) => { const bk = window.__test.bikes[bi]; return { kmh: bk.speed() * 3.6, h: bk.h, pitch: bk.pitch || 0, rpm: bk.rpm, red: bk.P.red, gear: bk.gear, cut: !!bk.limCut, spin: bk._spinOut || 0, heat: bk.tyreHeat || 0, rear: bk.rearSpin || 0, z: bk.root.position.z, down: !!bk.downed }; }, bi);
const place = (bi, x, z) => p.evaluate(([bi, x, z]) => { const T = window.__test, bk = T.bikes[bi]; if (T.riding) T.putBack(T.riding); bk.place(new T.V3(x, 0, z), 0); T.mount(bk, false); }, [bi, x, z]);
const keys = async (down, up = []) => { for (const k of up) await p.keyboard.up(k); for (const k of down) await p.keyboard.down(k); };
const until = async (bi, f, max = 3000) => { for (let i = 0; i < max; i += 10) { await pump(10); const s = await st(bi); if (f(s)) return s; } return st(bi); };

// 1. burnout direction vs riding direction with D (sport)
await place(0, 200, -800); await pump(90);
await keys(['KeyW', 'KeyS']); await pump(150); let s0 = await st(0); await keys(['KeyD']); await pump(60); let s1 = await st(0); await keys([], ['KeyD', 'KeyW', 'KeyS']);
const burnDh = s1.h - s0.h;
await place(0, 200, -800); await pump(90); await keys(['KeyW']); await until(0, (s) => s.kmh > 20); await keys([], ['KeyW']); s0 = await st(0); await keys(['KeyD']); await pump(60); s1 = await st(0); await keys([], ['KeyD']);
const rideDh = s1.h - s0.h;
console.log(`1 burnout: heading change with D ${burnDh.toFixed(2)} rad, riding with D ${rideDh.toFixed(2)} rad -> ${Math.sign(burnDh) === Math.sign(rideDh) ? 'SAME way (ok)' : 'OPPOSITE'}`);

// 2. Shift+W wheelie at speed (sport): max pitch within 1.5 s from ~120 and ~160 km/h
for (const v of [120, 160]) {
  await place(0, 260, -800); await pump(90); await keys(['KeyW']); let s = await until(0, (s) => s.kmh > v, 6000);
  await keys(['ShiftLeft']); let mx = 0; for (let i = 0; i < 9; i++) { await pump(10); mx = Math.max(mx, (await st(0)).pitch); } await keys([], ['ShiftLeft', 'KeyW']);
  console.log(`2 wheelie: Shift+W at ${s.kmh.toFixed(0)} km/h (gear ${s.gear}) -> front up to ${(mx * 57.3).toFixed(0)} deg in 1.5 s`);
  await pump(200);
}

// 3. sport 100-0
await place(0, 320, -800); await pump(90); await keys(['KeyW']); await until(0, (s) => s.kmh > 100, 4000); await keys(['KeyS'], ['KeyW']);
s0 = await st(0); s1 = await until(0, (s) => s.kmh < 1, 2000); await keys([], ['KeyS']);
console.log(`3 brakes: ${s0.kmh.toFixed(0)}-0 km/h in ${(s1.z - s0.z).toFixed(1)} m${s1.down ? ' (CRASHED)' : ''}`);

// 4. Space + W: rev to the limiter, then dump it
await place(0, 380, -800); await pump(90); await keys(['Space', 'KeyW']); let mxr = 0; for (let i = 0; i < 9; i++) { await pump(10); const s = await st(0); mxr = Math.max(mxr, s.rpm / s.red); }
s0 = await st(0); await keys([], ['Space']); let spinT = 0, mxHeat = 0, ratio = 0;
for (let i = 0; i < 9; i++) { await pump(10); const s = await st(0); if (s.spin > 0) spinT += 10 / 60; mxHeat = Math.max(mxHeat, s.heat); }
s1 = await st(0); await keys([], ['KeyW']);
console.log(`4 rev+dump: revs reached ${(mxr * 100).toFixed(0)}% of the limiter while held (${s0.kmh.toFixed(0)} km/h); after letting go of Space: spinning ${spinT.toFixed(2)} s, smoke heat ${mxHeat.toFixed(2)}, ${s1.kmh.toFixed(0)} km/h after 1.5 s`);

// 5. dirt top speed
await place(1, 440, -800); await pump(90); await keys(['KeyW']); let cuts = 0, last = null;
for (let i = 0; i < 2100; i += 30) { await pump(30); last = await st(1); if (last.gear === 5 && last.cut) cuts++; }
await keys([], ['KeyW']);
console.log(`5 dirt top speed: ${last.kmh.toFixed(0)} km/h in gear ${last.gear}, revs ${(last.rpm / last.red * 100).toFixed(0)}% of the limiter, limiter cuts seen in 5th: ${cuts}`);
console.log('errors:', errors.length ? errors.slice(0, 4) : 'none');
await b.close();

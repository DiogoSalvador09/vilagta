// Bike metrics on the test ground (test.html): drives each bike through fixed tests and prints numbers to compare
// with GTA V (docs/GTA_BIKE_REFERENCE.md): acceleration / top speed, braking from 100, steady full-lock turns, ramp
// jumps at set speeds (air time, height, distance, gravity seen, landing), the crash wall, and getting on.
// Usage: node tools/bike-metrics.mjs [url] [sport|dirt|both] [tests]   tests: accel,brake,turn,jump,crash,mount
// Writes data/bike-metrics/<bike>.json (per-frame traces) and prints a summary.
import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const which = (process.argv[3] ?? 'both') === 'both' ? ['sport', 'dirt'] : [process.argv[3]];
const tests = (process.argv[4] ?? 'accel,brake,turn,jump,crash,mount').split(',');
fs.mkdirSync('data/bike-metrics', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 });
await p.waitForTimeout(1500);
// per-frame recorder
await p.evaluate(() => {
  const T = window.__test; window.__rec = null;
  let lastH = null;
  const f = () => {
    const bk = T.riding ?? T.bikes[window.__bi ?? 0];
    if (window.__rec && bk) {
      const r = bk.root.position, t = performance.now() / 1000;
      const yr = lastH === null ? 0 : ((bk.h - lastH + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      window.__rec.push([+t.toFixed(4), +(bk.speed() * 3.6).toFixed(2), +r.x.toFixed(3), +r.y.toFixed(3), +r.z.toFixed(3), +(bk.roll || 0).toFixed(3), +(bk.pitch || 0).toFixed(3),
        bk.air ? 1 : 0, bk.downed ? 1 : 0, +bk.h.toFixed(4), bk.gear || 0, Math.round(bk.rpm || 0), T.riding ? 1 : 0, T.rider?.busy ? 1 : 0, +yr.toFixed(5), +T.player.position().x.toFixed(2), +T.player.position().z.toFixed(2), T.player.downed ? 1 : 0, T.walking ? 1 : 0]);
    }
    lastH = bk?.h ?? null;
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
});
const C = { t: 0, v: 1, x: 2, y: 3, z: 4, roll: 5, pitch: 6, air: 7, down: 8, h: 9, gear: 10, rpm: 11, riding: 12, busy: 13, dh: 14, px: 15, pz: 16, pdown: 17, walking: 18 };
const state = () => p.evaluate(() => { const T = window.__test, bk = T.riding ?? T.bikes[window.__bi ?? 0]; return { v: bk.speed() * 3.6, x: bk.root.position.x, z: bk.root.position.z, down: !!bk.downed, riding: !!T.riding, busy: !!T.rider?.busy, air: !!bk.air }; });
const rec = (on) => p.evaluate((on) => { const r = window.__rec; window.__rec = on ? [] : null; return r; }, on);
const place = async (bi, x, z, h) => { await p.waitForFunction(() => !window.__test.player.downed, null, { timeout: 15000 }).catch(() => {}); return placeNow(bi, x, z, h); };
const placeNow = (bi, x, z, h) => p.evaluate(([bi, x, z, h]) => { const T = window.__test; window.__bi = bi; const bk = T.bikes[bi]; T.drop(); bk.place(new T.V3(x, 0, z), h); T.mount(bk, false); }, [bi, x, z, h]);
const keys = new Set();
const key = async (k, down) => { if (down && !keys.has(k)) { keys.add(k); await p.keyboard.down(k); } else if (!down && keys.has(k)) { keys.delete(k); await p.keyboard.up(k); } };
const allUp = async () => { for (const k of [...keys]) await key(k, false); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** hold W until the speed reaches `kmh` (or `maxMs`), then keep it there with throttle taps while `extra` keys are held */
const cruise = async (kmh, ms, extra = [], stop = null) => {
  for (const k of extra) await key(k, true);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const s = await state(); if (s.down || !s.riding || (stop && stop(s))) break; await key('KeyW', s.v < kmh - 1.5); await sleep(25); }
};
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await state(); if (fn(s)) return s; await sleep(20); } return null; };
const first = (R, fn) => R.find(fn);
const out = {};
for (const bike of which) {
  const bi = bike === 'sport' ? 0 : 1, res = (out[bike] = {}), traces = {};
  if (tests.includes('accel')) {
    await place(bi, 900, 300, -Math.PI / 2); await sleep(800);
    await rec(true); await key('KeyW', true);
    await until((s) => s.x < -880 || s.down, 30000); await allUp();
    const R = await rec(false); traces.accel = R; const t0 = R.find((r) => r[C.v] > 0.5)?.[C.t] ?? R[0][C.t];
    const tTo = (k) => { const r = first(R, (r) => r[C.v] >= k); return r ? +(r[C.t] - t0).toFixed(2) : null; };
    const vmax = Math.max(...R.map((r) => r[C.v]));
    res.accel = { t0_50: tTo(50), t0_100: tTo(100), t0_150: tTo(150), t0_200: tTo(200), topKmh: +vmax.toFixed(1), t_to_95pct_top: tTo(vmax * 0.95), wheelieMaxPitchDeg: +(Math.max(...R.map((r) => r[C.pitch])) * 57.3).toFixed(1), gearsUsed: Math.max(...R.map((r) => r[C.gear])), fellOff: R.some((r) => r[C.down]) };
  }
  if (tests.includes('brake')) {
    await place(bi, 900, 360, -Math.PI / 2); await sleep(800);
    await cruise(100, 15000); const s0 = await state(); await key('KeyW', false);
    await rec(true); await key('KeyS', true); await until((s) => s.v < 0.5 || s.down, 10000); await allUp(); const R = await rec(false); traces.brake = R;
    const a = R[0], z = R.find((r) => r[C.v] < 0.5) ?? R.at(-1);
    res.brake = { fromKmh: +s0.v.toFixed(1), stopM: +Math.hypot(z[C.x] - a[C.x], z[C.z] - a[C.z]).toFixed(1), stopS: +(z[C.t] - a[C.t]).toFixed(2), stoppieMaxDeg: +(Math.min(...R.map((r) => r[C.pitch])) * -57.3).toFixed(1), fellOff: R.some((r) => r[C.down]) };
  }
  if (tests.includes('turn')) {
    res.turn = {};
    for (const kmh of [50, 100]) {
      await place(bi, 0, 600, -Math.PI / 2); await sleep(800);
      await cruise(kmh, 15000); await rec(true); await cruise(kmh, 5000, ['KeyA']); await allUp(); const R = await rec(false); traces['turn' + kmh] = R;
      const steady = R.slice(Math.floor(R.length * 0.5));
      const dt = steady.at(-1)[C.t] - steady[0][C.t]; let dh = 0; for (const r of steady) dh += r[C.dh];
      const yaw = dh / dt, v = steady.reduce((a, r) => a + r[C.v], 0) / steady.length / 3.6;
      res.turn[kmh] = { kmh: +(v * 3.6).toFixed(1), radiusM: +Math.abs(v / yaw).toFixed(1), yawDegS: +(Math.abs(yaw) * 57.3).toFixed(1), leanDeg: +(steady.reduce((a, r) => a + Math.abs(r[C.roll]), 0) / steady.length * 57.3).toFixed(1), fellOff: R.some((r) => r[C.down]) };
    }
  }
  if (tests.includes('jump')) {
    res.jump = {};
    for (const [label, x, kmh] of [['medium@80', 0, 80], ['medium@120', 0, 120], ['big@110', 30, 110], ['big@150', 30, 150]]) {
      await place(bi, x, x === 0 ? -30 : -150, 0); await sleep(800);   // (the kerbs sit in the x=0 lane from z=-40 back)
      await rec(true); await cruise(kmh, 20000, [], (s) => s.z > 190); await sleep(1500);   // up to the ramp, over it, and a bit after
      const R0 = await rec(false); const startZ = R0?.[0]?.[C.z];
      // re-run with recording from the ramp: simpler: keep the whole trace and cut
      const R = R0; traces['jump-' + label] = R;
      const i0 = R.findIndex((r) => r[C.air]); if (i0 < 0) { res.jump[label] = { noAir: true, maxKmh: Math.max(...R.map((r) => r[C.v])) }; await allUp(); continue; }
      let i1 = i0; while (i1 < R.length && R[i1][C.air]) i1++;
      const A = R.slice(i0, i1), top = Math.max(...A.map((r) => r[C.y])), y0 = R[i0][C.y];
      // gravity seen: fit y(t) = a + b t + c t^2 over the flight
      const n = A.length, ts = A.map((r) => r[C.t] - A[0][C.t]); let S = [0, 0, 0, 0, 0], Y = [0, 0, 0];
      for (let k = 0; k < n; k++) { const t = ts[k], y = A[k][C.y]; S[0] += 1; S[1] += t; S[2] += t * t; S[3] += t ** 3; S[4] += t ** 4; Y[0] += y; Y[1] += y * t; Y[2] += y * t * t; }
      const M = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
      const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const D = det(M), Mc = M.map((row, i) => [row[0], row[1], Y[i]]), c = det(Mc) / D;
      const pitches = A.map((r) => r[C.pitch] * 57.3);
      const after = R.slice(i1, i1 + 90);
      res.jump[label] = { takeoffKmh: +R[i0][C.v].toFixed(1), airS: +(A.at(-1)[C.t] - A[0][C.t]).toFixed(2), heightM: +(top - y0).toFixed(2), distM: +Math.hypot(A.at(-1)[C.x] - A[0][C.x], A.at(-1)[C.z] - A[0][C.z]).toFixed(1), gravitySeen: +(-2 * c).toFixed(2), airPitchRangeDeg: [+Math.min(...pitches).toFixed(1), +Math.max(...pitches).toFixed(1)], crashedOnLanding: after.some((r) => r[C.down]), bounces: R.slice(i1, i1 + 120).filter((r, k, a) => k && r[C.air] && !a[k - 1][C.air]).length };
      await allUp();
    }
  }
  if (tests.includes('crash')) {
    res.crash = {};
    for (const kmh of [40, 80, 130]) {
      await place(bi, 15, -10, Math.PI); await sleep(800);
      await rec(true); await cruise(kmh, 25000); await allUp(); await sleep(1000); const R = await rec(false); traces['crash' + kmh] = R;
      await sleep(4000); const R2 = await rec(false) || []; R.push(...R2);
      const hit = R.findIndex((r, k) => k > 5 && r[C.v] < R[k - 3][C.v] - 15);
      const offAt = R.findIndex((r) => !r[C.riding]);
      const downs = R.filter((r) => r[C.pdown]), upAt = offAt >= 0 ? R.findIndex((r, k) => k > offAt && !r[C.pdown] && R[k - 1][C.pdown]) : -1;
      const o2 = offAt >= 0 ? R.slice(offAt + 2) : [], thrown = o2.length ? Math.max(...o2.map((r) => Math.hypot(r[C.px] - o2[0][C.px], r[C.pz] - o2[0][C.pz]))) : 0;
      res.crash[kmh] = { impactKmh: hit > 0 ? +R[hit - 3][C.v].toFixed(1) : null, riderOff: offAt >= 0, ragdoll: downs.length > 0, thrownM: +thrown.toFixed(1), secondsDown: upAt > 0 ? +(R[upAt][C.t] - R[offAt][C.t]).toFixed(2) : null, bikeDowned: R.some((r) => r[C.down]) };
      await rec(true);
    }
  }
  if (tests.includes('mount')) {
    await place(bi, 2.5 - bi * 5, -4, 0); await sleep(600);
    // get off with F (the calm get-off), step 1.5 m away, then F again: walk up + get on
    let t0 = Date.now(); await p.keyboard.press('KeyF');
    await until(() => false, 200); const off = await p.waitForFunction(() => !window.__test.riding && !window.__test.offBike && window.__test.player.active, null, { timeout: 6000 }).then(() => (Date.now() - t0) / 1000).catch(() => null);
    await key('KeyS', true); await sleep(450); await allUp(); await sleep(400);
    await rec(true); t0 = Date.now(); await p.keyboard.press('KeyF');
    const s1 = await until((s) => s.riding && !s.busy, 8000); const R = await rec(false); traces.mount = R;
    const walkEnd = R.findIndex((r, k) => k && !r[C.walking] && R[k - 1][C.walking]);
    res.mount = { getOffS: off === null ? null : +off.toFixed(2), getOnTotalS: s1 ? +((Date.now() - t0) / 1000).toFixed(2) : null, walkUpS: walkEnd > 0 ? +(R[walkEnd][C.t] - R[0][C.t]).toFixed(2) : 0 };
  }
  fs.writeFileSync(`data/bike-metrics/${bike}.json`, JSON.stringify(traces));
}
await b.close();
console.log(JSON.stringify(out, null, 1));
if (errs.length) console.log('page errors:', errs.slice(0, 3));

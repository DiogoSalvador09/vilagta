// Car handling metrics on the test ground (as tools/bike-metrics.mjs for the bikes): numbers to tune the player's
// car against GTA V (docs/GTA_CAR_REFERENCE.md). On open ground south of the start, each run from a fresh teleport:
//   accel   0-100 km/h and top speed (full throttle up to 30 s)
//   brake   100-0 km/h distance
//   lock30/60/100  full lock with the throttle off from 30 / 60 / 100 km/h: peak yaw rate, lateral g, slip, speed left
//   power50 full throttle + full lock from 50 km/h for 3 s: does the tail come round, and is it held or a spin
//   hand60  handbrake + full lock from 60 km/h for 1 s, then let go: peak slip, speed kept, time to straighten
// Usage: node tools/car-metrics.mjs [url] [only=accel,brake,...]   (test.html on a dev server or a preview)
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://127.0.0.1:5480/test.html';
const only = (process.argv.find((a) => a.startsWith('only=')) ?? '').slice(5).split(',').filter(Boolean);
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.car, null, { timeout: 120000 });
await p.waitForTimeout(1000);
const key = async (k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
await key('Digit5'); await p.waitForTimeout(500);

// in-page sampler: every frame, the car's state
await p.evaluate(() => {
  const T = window.__test, car = T.car, V = T.V3;
  window.__s = { rec: false, log: [] };
  const loop = () => {
    const q = car.root.quaternion, f = new V(0, 0, 1).applyQuaternion(q), side = new V(1, 0, 0).applyQuaternion(q);
    const lv = car.body.linvel(), av = car.body.angvel(), vel = new V(lv.x, 0, lv.z);
    const fw = vel.dot(f), lat = vel.dot(side), sp = vel.length();
    const slip = sp > 1.5 ? Math.atan2(lat, Math.abs(fw)) * 57.3 : 0;
    // the body's lean you see: the chassis's own roll / pitch on its springs + the visual body spring (sync())
    const e = new T.THREE.Euler().setFromQuaternion(q, 'YXZ'), vb = car.visualBody?.rotation;
    const roll = (e.z + (vb ? vb.z : 0)) * 57.3, pitch = (e.x + (vb ? vb.x : 0)) * 57.3;
    const w = car.ray?.wheels ?? [];
    const spin = w.length ? Math.max(w[2].ws - w[2].ws * 0 - fw, w[3].ws - fw) : 0;
    const s = { t: performance.now() / 1000, x: car.root.position.x, z: car.root.position.z, y: car.root.position.y, kmh: sp * 3.6, fw, yaw: av.y * 57.3, latg: Math.abs(sp * av.y) / 9.81, slip, roll, pitch, gear: car.gear, spin, air: w.length ? w.every((x) => !x.contact) : false, pr: av.x * f.z - av.z * f.x,
      // the rear axle's own slide (deg): the CoM's slip angle grows with the steering at low speed with nothing sliding
      rslip: sp > 1.5 ? Math.atan2(lat - av.y * 1.31 * Math.sign(1), Math.abs(fw)) * 57.3 : 0 };
    window.__s.now = s;
    if (window.__s.rec) window.__s.log.push(s);
    requestAnimationFrame(loop);
  };
  loop();
});
const start = () => p.evaluate(() => { const T = window.__test; T.car.teleport(new T.V3(-990, 0.6, -600), Math.PI / 2); window.__s.log = []; window.__s.rec = true; });
const stop = () => p.evaluate(() => { window.__s.rec = false; return window.__s.log; });
const now = () => p.evaluate(() => window.__s.now);
const upTo = async (kmh, max = 20000) => { await p.keyboard.down('KeyW'); try { await p.waitForFunction((v) => window.__s.now.kmh >= v, kmh, { timeout: max, polling: 16 }); } catch { /* never got there */ } };
const settle = async () => { await start(); await p.waitForTimeout(800); };
const out = {};
const want = (k) => !only.length || only.includes(k);

if (want('accel')) {
  await settle();
  await p.evaluate(() => { window.__s.log = []; });   // (the clock starts at the throttle, not at the teleport 0.8 s earlier)
  await p.keyboard.down('KeyW');
  await p.waitForTimeout(60000);   // (a full minute: the top speed has to level off)
  await p.keyboard.up('KeyW');
  const L = await stop(), t0 = L[0].t;
  const hit = (v) => L.find((s) => s.kmh >= v);
  out.accel = { '0-60 s': hit(60) ? +(hit(60).t - t0).toFixed(2) : null, '0-100 s': hit(100) ? +(hit(100).t - t0).toFixed(2) : null, 'top km/h': +Math.max(...L.map((s) => s.kmh)).toFixed(0), 'km/h at 30 s': +(L.find((s) => s.t - t0 >= 30)?.kmh ?? 0).toFixed(0), 'km/h at 45 s': +(L.find((s) => s.t - t0 >= 45)?.kmh ?? 0).toFixed(0) };
}
if (want('brake')) {
  await settle(); await upTo(100); await p.keyboard.up('KeyW');
  await p.evaluate(() => { window.__s.log = []; });
  const a = await now(); await p.keyboard.down('KeyS');
  await p.waitForFunction(() => window.__s.now.kmh < 1, null, { timeout: 15000, polling: 16 }).catch(() => {});
  const z = await now(); await p.keyboard.up('KeyS'); await stop();
  const BL = await p.evaluate(() => window.__s.log);
  out.brake = { 'from km/h': +a.kmh.toFixed(0), '100-0 m': +Math.hypot(z.x - a.x, z.z - a.z).toFixed(1), 's': +(z.t - a.t).toFixed(2), 'nose dive deg': +Math.max(...BL.map((q) => Math.abs(q.pitch))).toFixed(1) };
}
for (const v of [30, 60, 100]) {
  if (!want('lock' + v)) continue;
  await settle(); await upTo(v); await p.keyboard.up('KeyW');
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.waitForTimeout(2000); await p.keyboard.up('KeyD');
  const L = await stop();
  const at1 = L.find((s) => s.t - L[0].t >= 1) ?? L[L.length - 1];
  const roll = +Math.max(...L.map((s) => Math.abs(s.roll))).toFixed(1);
  // how fast it turns in: the time to 90% of its steady yaw rate (the 1.5-2 s mean)
  const yS = L.filter((s) => s.t - L[0].t > 1.5).map((s) => Math.abs(s.yaw)), ySteady = yS.reduce((a, b) => a + b, 0) / Math.max(1, yS.length);
  const t90 = L.find((s) => Math.abs(s.yaw) >= 0.9 * ySteady);
  out['lock' + v] = { 'max rear slide deg': +Math.max(...L.map((s) => Math.abs(s.rslip))).toFixed(0), 'body roll deg': roll, 'to 90% yaw s': t90 ? +(t90.t - L[0].t).toFixed(2) : null, 'peak yaw deg/s': +Math.max(...L.map((s) => Math.abs(s.yaw))).toFixed(0), 'lat g @1s': +at1.latg.toFixed(2), 'max lat g': +Math.max(...L.map((s) => s.latg)).toFixed(2), 'max slip deg': +Math.max(...L.map((s) => Math.abs(s.slip))).toFixed(0), 'km/h after 2s': +L[L.length - 1].kmh.toFixed(0) };
}
if (want('power50')) {
  await settle(); await upTo(50);
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.waitForTimeout(3000); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyW');
  const L = await stop(), sl = L.map((s) => Math.abs(s.slip));
  out.power50 = { 'max slip deg': +Math.max(...sl).toFixed(0), 'slip at end': +sl[sl.length - 1].toFixed(0), 'spun (>90)': Math.max(...sl) > 90, 'peak yaw deg/s': +Math.max(...L.map((s) => Math.abs(s.yaw))).toFixed(0), 'km/h end': +L[L.length - 1].kmh.toFixed(0) };
}
if (want('powerturn60')) {
  // turning while accelerating vs coasting, from 60 km/h for 1.5 s (Diogo: "it doesn't turn very well when it's
  // accelerating"): peak / mean yaw rate and the slip, each way
  for (const gas of [false, true]) {
    await settle(); await upTo(60); if (!gas) await p.keyboard.up('KeyW');
    await p.evaluate(() => { window.__s.log = []; });
    await p.keyboard.down('KeyD'); await p.waitForTimeout(1500); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyW');
    const L = await stop(), y = L.map((s) => Math.abs(s.yaw));
    out[gas ? 'turn60 on gas' : 'turn60 coasting'] = { 'mean yaw deg/s': +(y.reduce((a, b) => a + b, 0) / y.length).toFixed(0), 'peak yaw': +Math.max(...y).toFixed(0), 'max slip': +Math.max(...L.map((s) => Math.abs(s.slip))).toFixed(0), 'km/h end': +L[L.length - 1].kmh.toFixed(0) };
  }
}
if (want('drift')) {
  // a handbrake flick into a turn at 70 km/h, then throttle held with the lock on for 3 s: is the slide held (slip
  // over 15 deg for how long) or does it snap straight / spin
  await settle(); await upTo(70);
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await p.waitForTimeout(600); await p.keyboard.up('Space');
  await p.waitForTimeout(3000); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyW');
  const L = await stop(), sl = L.map((s) => Math.abs(s.slip));
  const held = L.filter((s) => Math.abs(s.slip) > 15).length / Math.max(1, L.length) * 3.35;
  out.drift = { 'max slip': +Math.max(...sl).toFixed(0), 'spun (>110)': Math.max(...sl) > 110, 'seconds over 15 deg': +held.toFixed(2), 'km/h end': +L[L.length - 1].kmh.toFixed(0) };
}
if (want('clip90')) {
  // Diogo's clip: ~90 km/h, throttle held, full lock 2.5 s: the slide and the tyre marks it leaves (front / rear)
  await settle(); await p.evaluate(() => { window.__test.skids.marks.count = 0; });
  await upTo(90);
  await p.evaluate(() => { window.__s.log = []; window.__test.skids.marks.count = 0; });
  await p.keyboard.down('KeyD'); await p.waitForTimeout(2500); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyW');
  const L = await stop(), y = L.map((s) => Math.abs(s.yaw));
  out.clip90 = { 'mean yaw deg/s': +(y.reduce((a, b) => a + b, 0) / y.length).toFixed(0), 'max slip': +Math.max(...L.map((s) => Math.abs(s.slip))).toFixed(0), 'tyre marks laid': await p.evaluate(() => window.__test.skids.marks.count), 'km/h end': +L[L.length - 1].kmh.toFixed(0) };
}
if (want('drift2')) {
  // a driver's drift: handbrake + lock for 0.5 s at 70 km/h, then the steering let go (the assist counter-steers),
  // throttle held 3 s: the held angle, how long, the speed kept, and whether the heading went past 120 deg (a spin)
  await settle(); await upTo(70);
  const h0 = await p.evaluate(() => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); });
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await p.waitForTimeout(500); await p.keyboard.up('Space'); await p.keyboard.up('KeyD');
  await p.waitForTimeout(3000); await p.keyboard.up('KeyW');
  const L = await stop(), sl = L.map((s) => Math.abs(s.slip));
  const h1 = await p.evaluate(() => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); });
  let turned = Math.abs(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0))) * 57.3;
  out.drift2 = { 'max slip': +Math.max(...sl).toFixed(0), 'seconds over 15 deg': +(L.filter((s) => Math.abs(s.slip) > 15).length / Math.max(1, L.length) * 3.5).toFixed(2), 'km/h end': +L[L.length - 1].kmh.toFixed(0), 'heading turned deg': +turned.toFixed(0) };
}
if (want('drift3')) {
  // a player's drift: 70 km/h, D + a handbrake tap (TAP ms), D held a moment (HOLD), counter-steer A (CS ms), then
  // hands off on full throttle
  await settle(); await upTo(70);
  const h0 = await p.evaluate(() => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); });
  await p.evaluate(() => { window.__s.log = []; });
  const tap = +(process.env.TAP || 250);
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await p.waitForTimeout(tap); await p.keyboard.up('Space');
  await p.waitForTimeout(+(process.env.HOLD || 200)); await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyA'); await p.waitForTimeout(+(process.env.CS || 600)); await p.keyboard.up('KeyA'); await p.waitForTimeout(2400); await p.keyboard.up('KeyA'); await p.keyboard.up('KeyW');
  const L = await stop(), sl = L.map((s) => Math.abs(s.slip));
  const h1 = await p.evaluate(() => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); });
  const rpm = await p.evaluate(() => Math.round(window.__test.car.rpm));
  out.drift3 = { 'max slip': +Math.max(...sl).toFixed(0), 'seconds over 15 deg': +(L.filter((s) => Math.abs(s.slip) > 15).length / Math.max(1, L.length) * 3.5).toFixed(2), 'km/h end': +L[L.length - 1].kmh.toFixed(0), 'heading turned deg': +(Math.abs(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0))) * 57.3).toFixed(0), 'rpm end': rpm };
}
if (want('launch')) {
  // full throttle from a standstill: GTA spins the rears a little off the line (fLowSpeedTractionLossMult)
  await settle();
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyW'); await p.waitForTimeout(3000); await p.keyboard.up('KeyW');
  const L = await stop();
  const hit = (v) => L.find((s) => s.kmh >= v);
  out.launch = { 'max rear wheelspin m/s': +Math.max(...L.map((s) => s.spin)).toFixed(1), 'spin > 1 m/s for s': +(L.filter((s) => s.spin > 1).length / Math.max(1, L.length) * 3).toFixed(2), '0-50 s': hit(50) ? +(hit(50).t - L[0].t).toFixed(2) : null, 'squat deg': +Math.max(...L.map((s) => Math.abs(s.pitch))).toFixed(1), 'gears': [...new Set(L.map((s) => s.gear))].join('') };
}
if (want('hand180')) {
  // a handbrake 180 from 50 km/h (hold Space + D until the heading turned 180): time and the distance it took
  await settle(); await upTo(50); await p.keyboard.up('KeyW');
  const h0 = await p.evaluate(() => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); });
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space');
  let turned = 0, t = 0;
  for (; t < 4000 && turned < 170; t += 50) { await p.waitForTimeout(50); turned = await p.evaluate((h0) => { const q = window.__test.car.root.quaternion, T = window.__test; const f = new T.V3(0, 0, 1).applyQuaternion(q); const h = Math.atan2(f.x, f.z); return Math.abs(Math.atan2(Math.sin(h - h0), Math.cos(h - h0))) * 57.3; }, h0); }
  await p.keyboard.up('Space'); await p.keyboard.up('KeyD');
  const L = await stop();
  out.hand180 = { 'turned deg': +turned.toFixed(0), 's': +(t / 1000).toFixed(2), 'slid m': +Math.hypot(L[L.length - 1].x - L[0].x, L[L.length - 1].z - L[0].z).toFixed(1), 'km/h end': +L[L.length - 1].kmh.toFixed(0) };
}
if (want('air')) {
  // off the test ground's big ramp at 90 km/h, W held in the air: does the nose come down (GTA's mid-air control)?
  await p.evaluate(() => { const T = window.__test, c = T.car; c.teleport(new T.V3(30, 0.6, 30), 0); const v = 25; c.body.setLinvel({ x: 0, y: 0, z: v }, true); c.prevVel.set(0, 0, v); window.__s.log = []; window.__s.rec = true; });
  await p.keyboard.down('KeyW');
  // (truly in flight: 1.5 m up off the ramp's lip, not a hop at its foot)
  const y0 = await p.evaluate(() => window.__test.car.position.y);
  await p.waitForFunction((y0) => window.__s.now.air && window.__s.now.y > y0 + 2.5, y0, { timeout: 8000, polling: 16 }).catch(() => {});
  await p.keyboard.up('KeyW');
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyS'); await p.waitForTimeout(700); await p.keyboard.up('KeyS');
  await p.keyboard.down('KeyD'); await p.waitForTimeout(700); await p.keyboard.up('KeyD');
  const L = await stop(), A = L.filter((s) => s.air);
  out.air = { 'airborne frames': A.length, 'pitch change deg (S held 0.7 s)': A.length ? +(Math.max(...A.slice(0, A.length >> 1).map((s) => s.pitch)) - Math.min(...A.slice(0, A.length >> 1).map((s) => s.pitch))).toFixed(0) : null, 'roll change deg (D)': A.length ? +(Math.max(...A.map((s) => s.roll)) - Math.min(...A.map((s) => s.roll))).toFixed(0) : null };
}
if (want('brakesteer')) {
  // brake + steer together at speed (Diogo 7 Dec: "S + D going fast, it goes the opposite direction"): 140 km/h, S and D
  // pressed at once for 1.7 s; it must keep turning right (yaw < 0 throughout) and still brake hard
  await settle();
  await p.evaluate(() => { const T = window.__test, c = T.car, v = 140 / 3.6; const f = new T.V3(0, 0, 1).applyQuaternion(c.root.quaternion); c.body.setLinvel({ x: f.x * v, y: 0, z: f.z * v }, true); c.prevVel.set(f.x * v, 0, f.z * v); window.__s.log = []; });
  await p.waitForTimeout(300);
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyS'); await p.keyboard.down('KeyD'); await p.waitForTimeout(1700); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyS');
  const L = (await stop()).filter((s) => s.kmh > 30), y = L.slice(3).map((s) => s.yaw);
  out.brakesteer = { 'turned the wrong way (yaw > +5 deg/s)': y.some((v) => v > 5), 'min / max yaw deg/s': [+Math.min(...y).toFixed(0), +Math.max(...y).toFixed(0)], 'decel g': +((L[0].kmh - L[L.length - 1].kmh) / 3.6 / (L[L.length - 1].t - L[0].t) / 9.81).toFixed(2), 'max slip deg': +Math.max(...L.map((s) => Math.abs(s.slip))).toFixed(0) };
}
if (want('brake80')) {
  // braking in a turn: lock for 0.5 s at 80 km/h, then the brake with the lock still on (Diogo: "turn + S loses the
  // rear super easily, whiplash"): the peak slip, whether it spun, and the yaw kick (peak yaw rate)
  await settle(); await upTo(80); await p.keyboard.up('KeyW');
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.waitForTimeout(500); await p.keyboard.down('KeyS'); await p.waitForTimeout(1500); await p.keyboard.up('KeyS'); await p.keyboard.up('KeyD');
  await p.waitForTimeout(1000);
  // (only above 30 km/h: near a stop full lock comes back and a slip angle there is the car turning, not sliding)
  const L = (await stop()).filter((s) => s.kmh > 30), sl = L.map((s) => Math.abs(s.slip));
  out.brake80 = { 'max rear slide deg >30km/h': +Math.max(...L.map((s) => Math.abs(s.rslip))).toFixed(0), 'max slip deg >30km/h': +Math.max(...sl).toFixed(0), 'spun (>90)': Math.max(...sl) > 90, 'peak yaw deg/s >30km/h': +Math.max(...L.map((s) => Math.abs(s.yaw))).toFixed(0) };
}
if (want('hand60')) {
  await settle(); await upTo(60); await p.keyboard.up('KeyW');
  await p.evaluate(() => { window.__s.log = []; });
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await p.waitForTimeout(1000); await p.keyboard.up('Space'); await p.keyboard.up('KeyD');
  const tRel = (await now()).t;
  await p.waitForTimeout(3000);
  const L = await stop(), sl = L.map((s) => Math.abs(s.slip));
  const rec = L.find((s) => s.t > tRel + 0.1 && Math.abs(s.slip) < 5);
  out.hand60 = { 'max slip deg': +Math.max(...sl).toFixed(0), 'spun (>90)': Math.max(...sl) > 90, 'km/h at release': +(L.find((s) => s.t >= tRel)?.kmh ?? 0).toFixed(0), 'straight after s': rec ? +(rec.t - tRel).toFixed(2) : null };
}
console.log(JSON.stringify(out, null, 1));
await b.close();

// QA for the E46's body (sim/carShell.ts): the hitbox drawn over the car, the player stood on the hood and the roof,
// crashes into the test ground's wall (head-on at 30 / 60 / 90 km/h, the front corner, a side hit) with renders of
// where it hit, and GTA's flip (on the roof / on its side, D or A held).
//   node tools/car-body-qa.mjs [url] [only=hull,stand,crash,flip]   (renders to ../vila-e46/qa_*.png)
import { chromium } from 'playwright';

const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
const only = (process.argv.find((a) => a.startsWith('only=')) ?? '').slice(5).split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
const OUT = 'C:/Users/diogo/projects/vila-e46/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.car, null, { timeout: 120000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { display: none !important; }' }).catch(() => {});
const key = async (k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
await key('Digit5');
const place = (x, z, h, roll = 0) => p.evaluate(({ x, z, h, roll }) => {
  const T = window.__test, c = T.car; c.teleport(new T.V3(x, 0.6, z), h);
  if (roll) { const q = new T.THREE.Quaternion().setFromEuler(new T.THREE.Euler(0, h, roll, 'YXZ')); c.body.setTranslation({ x, y: Math.abs(Math.abs(roll) - Math.PI / 2) < 0.1 ? 1.0 : 1.6, z }, true); c.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); }
}, { x, z, h, roll });
/** camera in the car's frame: eye, target, fov (or null = the game's own) */
const cam = (v) => p.evaluate((v) => {
  const T = window.__test, car = T.car;
  window.__camHook = v ? (c) => { const r = car.root; c.position.copy(new T.V3(v[0], v[1], v[2]).applyQuaternion(r.quaternion).add(r.position)); c.fov = v[6]; c.updateProjectionMatrix(); c.lookAt(new T.V3(v[3], v[4], v[5]).applyQuaternion(r.quaternion).add(r.position)); } : null;
}, v);
const shot = async (name, v) => { await cam(v); await p.waitForTimeout(350); await p.screenshot({ path: OUT + 'qa_' + name + '.png' }); };
const hullInfo = () => p.evaluate(() => {
  const c = window.__test.car, out = [];
  for (const col of c.shellCols) { const v = col.vertices(); let z0 = 9, z1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < v.length; i += 3) { z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]); y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]); } out.push({ pts: v.length / 3, z: [+z0.toFixed(2), +z1.toFixed(2)], y: [+y0.toFixed(2), +y1.toFixed(2)] }); }
  return out;
});
const res = {};
await p.evaluate(() => { const c = window.__test.car; c.__log = []; const o = c.onCrash; c.onCrash = (pos, dv) => { c.__log.push(+dv.toFixed(1)); o?.(pos, dv); }; });

if (want('hull')) {
  await place(0, -120, 0); await p.waitForTimeout(1500);
  res.hull = await hullInfo();
  // the hulls as orange wireframes over the car
  await p.evaluate(() => {
    const T = window.__test, THREE = T.THREE, car = T.car;
    window.__hullViz = [];
    for (const col of car.shellCols) {
      const v = col.vertices(), ix = col.indices();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); if (ix) g.setIndex(Array.from(ix));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff7a1a, wireframe: true, depthTest: false, transparent: true, opacity: 0.55 }));
      m.renderOrder = 999; car.root.add(m); window.__hullViz.push(m);
    }
  });
  await shot('hull_side', [-6.5, 1.0, 0, 0, 0.7, 0, 38]);
  await shot('hull_front', [2.6, 1.6, 5.4, 0, 0.7, 0, 38]);
  await shot('hull_rear', [-2.6, 1.9, -5.4, 0, 0.7, 0, 38]);
  await shot('hull_top', [0.01, 7.5, 0, 0, 0, 0, 40]);
  await p.evaluate(() => { for (const m of window.__hullViz) m.removeFromParent(); });
}

if (want('stand')) {
  // out of the car, then dropped on the hood and on the roof: how high do his feet settle over the road?
  await place(0, -120, 0); await p.waitForTimeout(800);
  await key('KeyF'); await p.waitForTimeout(800);
  res.stand = {};
  for (const [name, lz] of [['hood', 1.45], ['roof', -0.35], ['boot', -1.85]]) {
    await p.evaluate((lz) => { const T = window.__test, c = T.car; T.player.spawnAt(c.root.localToWorld(new T.V3(0.1, 2.4, lz)), c.heading); }, lz);
    await p.waitForTimeout(1600);
    res.stand[name] = await p.evaluate(() => { const T = window.__test; const f = T.player.mesh.position, g = T.car.root.localToWorld(new T.V3(0, T.car.constructor.GROUND_Y, 0)); return +(f.y - g.y).toFixed(2); });
    await shot('stand_' + name, [-4.5, 2.2, 1.5, 0, 1.0, 0, 40]);
  }
  // Space facing the car's side from 1.2 m: what move does he do?
  await p.evaluate(() => { const T = window.__test, c = T.car; T.player.spawnAt(c.root.localToWorld(new T.V3(2.1, 0.1, 1.1)), c.heading - Math.PI / 2); });
  await p.waitForTimeout(800);
  await key('Space'); await p.waitForTimeout(300);
  res.stand.spaceAtSide = await p.evaluate(() => window.__test.player.trav?.kind ?? 'none');
  await p.waitForTimeout(1800);
  res.stand.afterSpace = await p.evaluate(() => { const T = window.__test; const f = T.player.mesh.position, g = T.car.root.localToWorld(new T.V3(0, T.car.constructor.GROUND_Y, 0)); return +(f.y - g.y).toFixed(2); });
  await shot('stand_space', [-4.5, 2.2, 1.5, 0, 1.0, 0, 40]);
  await key('KeyF'); await p.waitForTimeout(600);   // back in (the crash tests drive)
  if (!(await p.evaluate(() => window.__test.inCar))) { await key('Digit5'); }
}

if (want('crash')) {
  res.crash = {};
  const runs = [['head30', 0, 30, 0], ['head60', 0, 60, 0], ['head90', 0, 90, 0], ['corner60', 0.9, 60, 0.35], ['side60', 0, 60, Math.PI / 2]];
  for (const [name, dx, kmh, yaw] of runs) {
    // repaired, pointed at the wall (z = -160), moving at the speed (sideways for the side hit)
    await p.evaluate(() => window.__test.car.repair());
    await place(dx, yaw === Math.PI / 2 ? -156.3 : -150, Math.PI + yaw); await p.waitForTimeout(600);   // (sideways: 2.6 m out, the tyres scrub it to a stop from further)
    const before = await hullInfo();
    // (the car told its speed was already this: set at once, it read as a crash at the start)
    await p.evaluate(({ kmh }) => { const c = window.__test.car; const v = kmh / 3.6; c.body.setLinvel({ x: 0, y: 0, z: -v }, true); c.prevVel.set(0, 0, -v); c.stepVel?.set(0, 0, -v); }, { kmh });
    await p.waitForTimeout(2200);
    const after = await hullInfo();
    const st = await p.evaluate(() => { const c = window.__test.car; return { engine: Math.round(c.engineHealth), upright: c.upright, endZ: +c.position.z.toFixed(2), bent: (() => { let n = 0; c.visualBody.traverse((o) => { if (o.userData?.ownGeo) n++; }); return n; })() }; });
    const ext = (h) => [Math.min(...h.map((s) => s.z[0])), Math.max(...h.map((s) => s.z[1]))];
    res.crash[name] = { hullZ: [ext(before), ext(after)], ...st, crashes: await p.evaluate(() => { const c = window.__test.car, l = c.__log.slice(); c.__log.length = 0; return l; }) };
    // a close look where it hit: the car's own frame (nose = +z; the side hit's +x side faced the wall)
    if (yaw === Math.PI / 2) { await p.evaluate(() => { const T = window.__test, c = T.car; c.body.setTranslation({ x: 30, y: c.body.translation().y + 0.02, z: -120 }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }); await p.waitForTimeout(500); await shot('crash_' + name, [-4.2, 1.5, 0.4, -0.8, 0.6, 0, 42]); await shot('crash_' + name + 'b', [-1.9, 1.3, 4.2, -0.8, 0.55, 0, 38]); }
    else await shot('crash_' + name, [2.0, 1.5, 4.6, 0, 0.6, 1.6, 40]);
  }
}

if (want('jump')) {
  // the lower hitbox floor (22 cm, was 57): the ramps (medium 1.8 m at x 0, big 3 m at x 30, z 80) at 80 km/h and the
  // 15 cm kerbs (z -40..-100) at 50: does it land and carry on, and does a landing dent it (it mustn't)?
  res.jump = {};
  for (const [name, x, z, h, kmh, ms] of [['medium80', 0, 40, 0, 80, 4500], ['big90', 30, 30, 0, 90, 5000], ['kerbs50', 0, -30, Math.PI, 50, 3000]]) {
    await p.evaluate(() => window.__test.car.repair());
    await place(x, z, h); await p.waitForTimeout(600);
    await p.evaluate(({ kmh, h }) => { const c = window.__test.car; const v = kmh / 3.6, vx = Math.sin(h) * v, vz = Math.cos(h) * v; c.body.setLinvel({ x: vx, y: 0, z: vz }, true); c.prevVel.set(vx, 0, vz); c.stepVel?.set(vx, 0, vz); c.__log.length = 0; }, { kmh, h });
    await p.keyboard.down('KeyW');
    let top = 0, minK = 999; const y0 = await p.evaluate(() => window.__test.car.position.y);
    for (let t = 0; t < ms; t += 100) { await p.waitForTimeout(100); const q = await p.evaluate(() => { const c = window.__test.car; return { y: c.position.y, k: Math.abs(c.speed) * 3.6 }; }); top = Math.max(top, q.y - y0); if (t > 1500) minK = Math.min(minK, q.k); }
    await p.keyboard.up('KeyW');
    res.jump[name] = await p.evaluate(({ top, minK }) => { const c = window.__test.car; let n = 0; c.visualBody.traverse((o) => { if (o.userData?.ownGeo) n++; }); return { airM: +top.toFixed(2), slowestKmhAfterTakeoff: Math.round(minK), endKmh: Math.round(Math.abs(c.speed) * 3.6), upright: c.upright, crashEvents: c.__log.slice(), bentMeshes: n, engine: Math.round(c.engineHealth) }; }, { top, minK });
  }
}

if (want('flip')) {
  res.flip = {};
  for (const [name, roll, k] of [['roofD', Math.PI, 'KeyD'], ['roofA', Math.PI, 'KeyA'], ['sideD', Math.PI / 2, 'KeyD'], ['sideA', -Math.PI / 2, 'KeyA']]) {
    await p.evaluate(() => window.__test.car.repair());
    await place(-30, -120, 0, roll); await p.waitForTimeout(1500);
    const was = await p.evaluate(() => window.__test.car.upright);
    await p.keyboard.down(k);
    let t = 0; for (; t < 6000; t += 250) { await p.waitForTimeout(250); if (await p.evaluate(() => window.__test.car.upright)) break; }
    await p.keyboard.up(k); await p.waitForTimeout(1500);
    res.flip[name] = { startUpright: was, uprightAfterS: t >= 6000 ? 'never' : +(t / 1000).toFixed(2), uprightEnd: await p.evaluate(() => window.__test.car.upright) };
  }
}

console.log(JSON.stringify(res, null, 1));
console.log('ERRORS', JSON.stringify(errs.slice(0, 5)));
await b.close();

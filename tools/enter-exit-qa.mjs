// Get-in / get-out QA: films the car entry + exit and the mount + dismount on both bikes from a side and a 3/4 view,
// ~10 frames per GAME second (slow motion), and logs per frame: hand-to-handle distance, foot heights over the ground, the body's speed.
// Usage: node tools/enter-exit-qa.mjs <tag> [url]   -> data/enter-exit/<tag>/<scene>-<view>/NN.png + <scene>-<view>.png sheets
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const tag = process.argv[2] ?? 'run';
const url = process.argv[3] ?? 'http://localhost:5415/';
const only = process.argv[4] ?? '';
// game time runs at SLOW x while filming (headless frames are slow and other tests share the GPU): ~10 game fps
const SLOW = +(process.argv[5] ?? 0.25);
const out = `data/enter-exit/${tag}`;
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 560, height: 420 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.keyboard.press('Enter').catch(() => {});
await p.click('#game').catch(() => {});
await p.waitForTimeout(4000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.evaluate(() => { const V = window.__vila; V.sky.apply?.(1); });

// vehicle frame helpers in the page: place the player, set the camera in the vehicle's frame
const setup = (kind, view) => p.evaluate(([kind, view]) => {
  const V = window.__vila, P = V.player;
  if (!P.active) { /* make sure we start on foot */ }
  const veh = kind === 'car' ? null : V.bikes[kind === 'sport' ? 0 : 1];
  const T = V.car.root.position.constructor;
  let at, h, loc;
  if (kind === 'car') {
    // the car parked on open ground near the start, away from the bikes
    h = V.car.heading;
    loc = (x, y, z) => V.car.root.localToWorld(new T(x, y, z));
    const g = loc(2.6, 0, -1.4); g.y = V.terrain.heightAt(g.x, g.z);
    at = g;
  } else {
    h = veh.h;
    const fw = new T(Math.sin(h), 0, Math.cos(h)), left = new T(Math.cos(h), 0, -Math.sin(h));   // the bike's real left (see mount.js)
    loc = (x, y, z) => veh.pos.clone().addScaledVector(left, x).addScaledVector(fw, z).setY(veh.pos.y + y);
    at = loc(2.0, 0, -1.0); at.y = V.terrain.heightAt(at.x, at.z);
  }
  P.spawnAt(at, kind === 'car' ? h + Math.PI / 2 + 0.3 : h - 0.6);
  const c = view === 'side' ? loc(kind === 'car' ? 4.6 : 3.6, 1.3, kind === 'car' ? -0.2 : 0.1) : loc(kind === 'car' ? 3.6 : 3.0, 1.6, kind === 'car' ? 4.2 : 3.2);
  const l = loc(kind === 'car' ? 0.9 : 0.3, 0.9, kind === 'car' ? -0.1 : 0);
  V.view([c.x, c.y, c.z], [l.x, l.y, l.z], 50);
  return true;
}, [kind, view]);

const probe = () => p.evaluate(() => {
  const V = window.__vila, P = V.player, m = P.mesh;
  const W = (n) => { const o = m.getObjectByName(n); if (!o) return null; const v = o.getWorldPosition(new V.car.root.position.constructor()); return v; };
  const lf = W('Bip01_L_Foot'), rf = W('Bip01_R_Foot'), rh = W('Bip01_R_Hand'), lh = W('Bip01_L_Hand'), pel = W('Bip01_Pelvis'), head = W('Bip01_Head');
  const g = (v) => v ? +(v.y - V.terrain.heightAt(v.x, v.z)).toFixed(3) : null;
  const hd = V.car.driverHandle(new V.car.root.position.constructor());
  const r = (v) => v ? [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)] : null;
  const bw = V.bikeWalk; return { bw: bw ? +bw.t.toFixed(2) : null, pp: r(P.position()), act: P.active, seq: P.inCarSeq, busy: V.rider?.busy ?? false, riding: !!V.riding(), vis: m.visible, lf: g(lf), rf: g(rf), lfw: r(lf), rfw: r(rf), hand: rh ? +rh.distanceTo(hd).toFixed(3) : null, lhw: r(lh), rhw: r(rh), pel: r(pel), head: r(head), headC: head ? r(V.car.root.worldToLocal(head.clone())) : null, pelC: pel ? r(V.car.root.worldToLocal(pel.clone())) : null };
});

const film = async (name, ms, press) => {
  const dir = `${out}/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const rows = []; let k = 0; const t0 = Date.now();
  await p.evaluate((s) => { window.__vila.debug.timeScale = s; }, SLOW);
  if (press) await p.keyboard.press('KeyF');
  let next = Date.now();
  while (Date.now() - t0 < ms / SLOW) {
    while (Date.now() < next) await p.waitForTimeout(10);
    next += 100 / SLOW;
    const s = await probe();
    rows.push({ t: Math.round((Date.now() - t0) * SLOW), ...s });
    await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` });
  }
  await p.evaluate(() => { window.__vila.debug.timeScale = 0; });
  writeFileSync(`${dir}.json`, JSON.stringify(rows, null, 0));
  const n = k, cols = 8;
  execSync(`ffmpeg -y -loglevel error -framerate 10 -i ${dir}/%02d.png -vf "scale=280:-1,drawtext=text='%{frame_num}':x=4:y=4:fontsize=18:fontcolor=yellow,tile=${cols}x${Math.ceil(n / cols)}" -frames:v 1 ${dir}.png`);
  const dt = rows.length > 1 ? (rows[rows.length - 1].t / (rows.length - 1)).toFixed(0) : 0;
  console.log(name, 'frames', n, 'ms/frame', dt);
};

for (const kind of ['car', 'sport', 'dirt']) {
  if (only && only !== kind) continue;
  await p.evaluate((far) => { const V = window.__vila, T = V.car.root.position.constructor, bp = V.bikes[0].pos, dx = far ? -70 : 14; V.car.teleport(new T(bp.x + dx, V.terrain.heightAt(bp.x + dx, bp.z - 6) + 0.6, bp.z - 6), V.bikes[0].h); }, kind !== 'car');
  await p.waitForTimeout(1500);
  for (const view of ['side', 'q34']) {
    await setup(kind, view);
    await p.waitForTimeout(kind === 'car' ? 1500 : 700);
    await film(`${kind}-in-${view}`, kind === 'car' ? 4200 : 4200, true);
    await p.waitForTimeout(800);
    await film(`${kind}-out-${view}`, kind === 'car' ? 3200 : 2400, true);
    await p.waitForTimeout(600);
  }
}
console.log('errors:', errors.length ? errors.slice(0, 8).join('\n') : 'none');
await b.close();

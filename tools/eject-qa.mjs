// Windscreen ejection QA: aim the car at the nearest building wall 40 m away, floor it, crash; log the crash and
// whether the driver was thrown out; side-camera frames -> data/eject/NN.png, sheet data/eject.png.
// Usage: node tools/eject-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(9000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.keyboard.press('KeyF'); await p.waitForTimeout(1500);
const set = await p.evaluate(() => {
  const v = window.__vila, c = v.car.position.clone(), R = v.phys.R, W = v.phys.world, V = c.constructor;
  let best = null;
  for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, d = new V(Math.sin(a), 0, Math.cos(a));
    const h = W.castRayAndGetNormal(new R.Ray({ x: c.x, y: c.y + 0.6, z: c.z }, d), 120, true, undefined, undefined, undefined, undefined, (cc) => !cc.parent());
    if (h && h.timeOfImpact > 45 && Math.abs(h.normal.y) < 0.3 && h.normal.x * -d.x + h.normal.z * -d.z > 0.85 && (!best || h.timeOfImpact < best.t)) best = { t: h.timeOfImpact, d, a }; }
  if (!best) return null;
  const wall = c.clone().addScaledVector(best.d, best.t), start = wall.clone().addScaledVector(best.d, -42);
  v.goto(start.x, start.z, best.a);
  const s = new V(Math.cos(best.a), 0, -Math.sin(best.a)), mid = wall.clone().addScaledVector(best.d, -6);
  v.view([mid.x + s.x * 11, c.y + 3, mid.z + s.z * 11], [mid.x, c.y + 1, mid.z], 55);
  return { dist: best.t.toFixed(0) };
});
if (!set) { console.log('no wall'); process.exit(1); }
await p.waitForTimeout(800);
const dir = 'data/eject'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
await p.keyboard.down('KeyW');
let k = 0, crashed = false; const log = [];
for (let i = 0; i < 120 && k < 24; i++) {
  const s = await p.evaluate(() => { const v = window.__vila; return { kmh: Math.abs(v.car.speed) * 3.6, out: v.player.active, down: v.player.downed, eh: v.car.engineHealth }; });
  // (a direct hit test: once at speed, fire the car's crash event as a ~65 km/h stop, as the wall would)
  if (!crashed && !s.out && s.kmh > 58 && process.env.DIRECT !== '0') await p.evaluate(() => { const c = window.__vila.car; c.onCrash(c.position.clone(), 18); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); });
  if (!crashed && s.out) crashed = true;
  if (crashed || s.kmh > 45) { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(`${s.kmh.toFixed(0)} ${s.out ? (s.down ? 'THROWN' : 'up') : 'in'} e${Math.round(s.eh)}`); }
  await p.waitForTimeout(crashed ? 150 : 30);
}
await p.keyboard.up('KeyW');
console.log(JSON.stringify(set), log.join(' | '));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x4" -frames:v 1 data/eject.png`);
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

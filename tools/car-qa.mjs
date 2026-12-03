// Car feel QA: enter the car, accelerate, brake hard, release, swerve, handbrake. Logs body pitch/roll (deg),
// speed and camera yaw offset every ~60 ms and saves chase-cam frames -> data/carqa/NN.png + sheet data/carqa.png.
// Usage: node tools/car-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(5000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.keyboard.press('KeyF'); await p.waitForTimeout(2500);
const dir = 'data/carqa'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const rows = []; let k = 0; const t0 = Date.now();
const probe = async (tag, shot) => {
  const r = await p.evaluate(() => { const c = window.__vila.car; return { kmh: +(c.speed * 3.6).toFixed(0), pitch: +(c.pitch * 57.3).toFixed(2), roll: +(c.roll * 57.3).toFixed(2) }; });
  rows.push({ t: Date.now() - t0, tag, ...r });
  if (shot) await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` });
};
const phase = async (keys, ms, tag, every = 4) => {
  for (const x of keys) await p.keyboard.down(x);
  const e = Date.now() + ms; let i = 0;
  while (Date.now() < e) { await probe(tag, i++ % every === 0); await p.waitForTimeout(40); }
  for (const x of keys) await p.keyboard.up(x);
};
await phase(['KeyW'], 4500, 'accel', 8);
await phase(['KeyS'], 1500, 'brake', 3);
await phase([], 1300, 'release', 3);
await phase(['KeyW'], 2000, 'accel2', 8);
await phase(['KeyW', 'KeyA'], 1400, 'turnL', 3);
await phase(['KeyW', 'KeyD', 'Space'], 1400, 'hbR', 3);
await phase([], 1200, 'coast', 4);
writeFileSync('data/carqa.json', JSON.stringify(rows));
const pk = (tag, f) => { const r = rows.filter((x) => x.tag === tag); return r.length ? f(r) : null; };
console.log('max speed', Math.max(...rows.map((r) => r.kmh)), 'km/h');
console.log('accel pitch (squat, negative=nose up):', pk('accel', (r) => Math.min(...r.slice(0, 12).map((x) => x.pitch))));
console.log('brake pitch max (dive):', pk('brake', (r) => Math.max(...r.map((x) => x.pitch))));
console.log('release pitch min (rebound):', pk('release', (r) => Math.min(...r.map((x) => x.pitch))));
console.log('turn L roll range:', pk('turnL', (r) => [Math.min(...r.map((x) => x.roll)), Math.max(...r.map((x) => x.roll))]));
console.log('handbrake R roll range:', pk('hbR', (r) => [Math.min(...r.map((x) => x.roll)), Math.max(...r.map((x) => x.roll))]));
console.log('timeline (t ms, tag, kmh, pitch, roll):\n' + rows.filter((_, i) => i % 3 === 0).map((r) => `${r.t} ${r.tag} ${r.kmh} ${r.pitch} ${r.roll}`).join(' | '));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x6" -frames:v 1 data/carqa.png`);
console.log('frames', k, 'errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

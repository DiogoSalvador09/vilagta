// Records the concept intro cutscene (src/game/intro.ts) frame by frame, headless, at a fixed 30 fps.
//   node tools/intro-record.mjs <url> <outDir> [--probe] [--every N] [--from S] [--to S]
// <url>: a build served somewhere (http://localhost:5474/). The game is opened with ?intro&capture, so it only steps
// when asked: one 1/30 s frame per screenshot, smooth however slow the screenshots are.
//   --probe      log the car / player every 0.5 s and save only every Nth frame (default N = 15) as a contact strip
//   --every N    save every Nth frame (recording: 1)
//   --from/--to  cutscene seconds to save (the pre-roll is negative)
//   (every saved frame's engine state goes to <outDir>/engine.json: tools/intro-engine-audio.mjs renders the car's
//    engine from it offline, since a headless capture can't record the live game sound)
// Then: ffmpeg -framerate 30 -i <outDir>/f%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 16 intro.mp4
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [url, out, ...rest] = process.argv.slice(2);
const flag = (k) => rest.includes(k);
const num = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? Number(rest[i + 1]) : d; };
const probe = flag('--probe');
const every = num('--every', probe ? 15 : 1);
const from = num('--from', -99), to = num('--to', 999);
fs.mkdirSync(out, { recursive: true });

const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('pageerror', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
const u = new URL(url); u.searchParams.set('intro', ''); u.searchParams.set('capture', '');
await p.goto(u.toString().replace(/=(&|$)/g, '$1'));
await p.waitForFunction(() => window.__vila?.intro?.active, null, { timeout: 300000 });
console.log('intro started');

const state = () => p.evaluate(() => {
  const v = window.__vila, c = v.car.position, pl = v.player.position();
  return { t: +v.intro.time.toFixed(2), car: [+c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)], kmh: Math.round(v.car.speed * 3.6), gear: v.car.gear, h: +v.car.heading.toFixed(2), pl: [+pl.x.toFixed(1), +pl.z.toFixed(1)], on: v.player.active, active: v.intro.active, drv: v.intro.drive };
});
const eng = [];
const engState = () => p.evaluate(() => {
  const v = window.__vila, c = v.car, pl = v.player, cam = v.camera, e = cam.matrixWorld.elements;
  const r = (x) => +x.toFixed(3);
  return { on: !pl.active && !pl.inCarSeq ? 1 : 0, rpm: Math.round(c.rpm), thr: r(v.intro.drive.throttle), gear: c.gear, v: r(Math.abs(c.speed)),
    p: [r(c.position.x), r(c.position.y), r(c.position.z)], cam: [r(cam.position.x), r(cam.position.y), r(cam.position.z)], fwd: [r(-e[8]), r(-e[9]), r(-e[10])], up: [r(e[4]), r(e[5]), r(e[6])] };
});
let n = 0, saved = 0, lastLog = -99;
for (;;) {
  const before = await p.evaluate(() => window.__vila.capture.frames);
  await p.evaluate(() => { window.__vila.capture.budget = 1; });
  await p.waitForFunction((f) => window.__vila.capture.frames > f || !window.__vila.intro.active, before, { timeout: 60000, polling: 'raf' });
  const s = await state();
  if (probe && s.t - lastLog >= 0.5) { lastLog = s.t; console.log(JSON.stringify(s)); }
  if (n % every === 0 && s.t >= from && s.t <= to) {
    await p.screenshot({ path: path.join(out, `f${String(saved).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    saved++;
    eng.push(await engState());
  }
  n++;
  if (!s.active) break;
}
fs.writeFileSync(path.join(out, 'engine.json'), JSON.stringify(eng));
fs.writeFileSync(path.join(out, 'talk.json'), JSON.stringify(await p.evaluate(() => window.__vila.intro.talkLines)));   // the voices' times, for the mix
console.log('frames', n, 'saved', saved);
await b.close();

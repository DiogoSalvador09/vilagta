// A video of the E46 on the test ground through the game's chase cam, doing the moves LM670's GTA V handling tests
// do (https://youtu.be/TbnjszSL2Bg?t=388): launch, a hard turn-in at 80, braking in a turn, a handbrake turn, a
// handbrake drift with counter-steer, a jump off the big ramp with mid-air control. For comparing with GTA footage.
//   node tools/car-video.mjs [url] [out dir]   -> <out>/car-run.webm (+ mp4 if ffmpeg is there)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readdirSync, renameSync } from 'node:fs';

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
const out = args.find((a) => !a.startsWith('http')) ?? 'C:/Users/diogo/projects/vila-e46/video';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.car, null, { timeout: 120000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { display: none !important; }' }).catch(() => {});
const tap = async (k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
const place = (x, z, h) => p.evaluate(({ x, z, h }) => { const T = window.__test; T.car.repair?.(); T.car.teleport(new T.V3(x, 0.6, z), h); }, { x, z, h });
const upTo = async (kmh) => { await p.keyboard.down('KeyW'); await p.waitForFunction((v) => Math.abs(window.__test.car.speed) * 3.6 >= v, kmh, { timeout: 15000, polling: 16 }).catch(() => {}); };
await tap('Digit5'); await p.waitForTimeout(800);

// 1. launch from a stop (a little wheelspin) and up to 80, then a hard right at 80
await place(-990, -600, Math.PI / 2); await p.waitForTimeout(1500);
await upTo(80); await p.keyboard.up('KeyW');
await hold(['KeyD'], 1600); await p.waitForTimeout(600);
// 2. braking in a turn at 80
await upTo(80); await p.keyboard.up('KeyW');
await p.keyboard.down('KeyA'); await p.waitForTimeout(400); await hold(['KeyS'], 1400); await p.keyboard.up('KeyA'); await p.waitForTimeout(800);
// 2b. hard braking + steering together at 140 (it must keep turning the way it's steered)
await place(-990, -640, Math.PI / 2); await p.waitForTimeout(1000);
await p.evaluate(() => { const T = window.__test, c = T.car, v = 140 / 3.6; const f = new T.V3(0, 0, 1).applyQuaternion(c.root.quaternion); c.body.setLinvel({ x: f.x * v, y: 0, z: f.z * v }, true); c.prevVel.set(f.x * v, 0, f.z * v); });
await p.waitForTimeout(700);
await hold(['KeyS', 'KeyD'], 1800); await p.waitForTimeout(600);
// 3. a handbrake turn at 50
await place(-990, -560, Math.PI / 2); await p.waitForTimeout(1200);
await upTo(50); await p.keyboard.up('KeyW');
await hold(['KeyD', 'Space'], 1300); await p.waitForTimeout(1000);
// 4. a handbrake drift: 70 km/h, a 0.35 s kick, counter-steer on the throttle
await place(-990, -520, Math.PI / 2); await p.waitForTimeout(1200);
await upTo(70);
await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await p.waitForTimeout(350); await p.keyboard.up('Space'); await p.waitForTimeout(250); await p.keyboard.up('KeyD');
await hold(['KeyA'], 500); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); await p.waitForTimeout(800);
// 5. off the big ramp at 90 with mid-air control (S lifts the nose, then D rolls)
await place(30, 30, 0); await p.evaluate(() => { const c = window.__test.car; c.body.setLinvel({ x: 0, y: 0, z: 25 }, true); c.prevVel.set(0, 0, 25); });
await upTo(95); await p.waitForTimeout(900); await p.keyboard.up('KeyW');
await hold(['KeyS'], 500); await hold(['KeyD'], 500); await p.waitForTimeout(2500);

await ctx.close(); await b.close();
const f = readdirSync(out).filter((n) => n.endsWith('.webm')).map((n) => out + '/' + n).sort().pop();
if (f) {
  renameSync(f, out + '/car-run.webm');
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out + '/car-run.webm', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out + '/car-run.mp4']); console.log('mp4', out + '/car-run.mp4'); } catch { console.log('webm', out + '/car-run.webm'); }
}

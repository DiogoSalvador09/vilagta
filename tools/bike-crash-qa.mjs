// Bike crash QA: get on the sport bike, ride ~3 s, crash (bike.fall()), film the gameplay camera while the rider is
// thrown, tumbles and gets up; then stand by the bike, press F and film it being lifted.
// Frames -> data/bikecrash/NN.png, sheet data/bikecrash.png. Usage: node tools/bike-crash-qa.mjs [url] [rideMs]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const rideMs = +(process.argv[3] ?? 3000);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(5000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
// walk to the sport bike and get on
await p.evaluate(() => { const v = window.__vila, bk = v.bikes[0], q = bk.pos; v.player.spawnAt(q.clone().add(new q.constructor(1, 0, 0)), bk.h); });
await p.waitForTimeout(500);
await p.keyboard.press('KeyF'); await p.waitForTimeout(1500);
console.log('riding:', await p.evaluate(() => { const r = window.__vila.riding(); window.__qaBike = r; return r ? window.__vila.bikes.indexOf(r) : -1; }));
await p.keyboard.down('KeyW');
for (let i = 0; i < rideMs / 500; i++) { await p.waitForTimeout(500); console.log('speed', await p.evaluate(() => (Math.abs(window.__qaBike.speed()) * 3.6).toFixed(0))); }
const dir = 'data/bikecrash'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const st = () => p.evaluate(() => { const v = window.__vila, pl = v.player, r = pl.down, B = window.__qaBike; return `v${B.vel.x.toFixed(1)},${B.vel.y.toFixed(1)} c${B.crash.toFixed(1)} d${+!!B.downed} p${B.pos.x.toFixed(1)},${B.pos.z.toFixed(1)} ${(Math.abs(window.__qaBike.speed()) * 3.6).toFixed(0)}kmh ${r ? (r.rag ? r.rag.mode[0] + r.rag.modeT.toFixed(1) : 'gu' + r.gu.t.toFixed(1)) : pl.active ? 'foot' : 'ride'} lean${window.__qaBike.leanA.toFixed(2)}`; });
let k = 0; const log = [];
const snap = async () => { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(await st()); };
await snap();
await p.evaluate(() => window.__qaBike.fall());
await p.keyboard.up('KeyW');
const t0 = Date.now();
for (let i = 0; i < 26; i++) { await snap(); await p.waitForTimeout(Math.max(0, (i + 1) * 190 - (Date.now() - t0))); }
// standing again: lowest foot vs the ground under it (fixed colliders), and the body's root
console.log('after get-up:', await p.evaluate(() => { const v = window.__vila, m = v.player.mesh, R = v.phys.R, W = v.phys.world;
  const f = ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => m.getObjectByName(n).getWorldPosition(m.position.clone()));
  const lo = f[0].y < f[1].y ? f[0] : f[1];
  const hit = W.castRay(new R.Ray({ x: lo.x, y: lo.y + 1, z: lo.z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, undefined, v.player.collider, undefined, (c) => { const b = c.parent(); return !b || b.isFixed(); });
  const g = hit ? lo.y + 1 - hit.timeOfImpact : NaN;
  return JSON.stringify({ downed: v.player.downed, footAboveGround: +(lo.y - g).toFixed(3), root: +m.position.y.toFixed(3), ground: +g.toFixed(3), body: +(v.player.body.translation().y).toFixed(3) }); }));
// pick the bike up: stand next to it, F
await p.evaluate(() => { const v = window.__vila, bk = window.__qaBike, q = bk.pos; if (!v.player.downed) v.player.spawnAt(q.clone().add(new q.constructor(Math.cos(bk.h) * 1.2, 0, -Math.sin(bk.h) * 1.2)), bk.h); });
await p.waitForTimeout(400);
await p.keyboard.press('KeyF');
const t1 = Date.now();
for (let i = 0; i < 9; i++) { await snap(); await p.waitForTimeout(Math.max(0, (i + 1) * 160 - (Date.now() - t1))); }
console.log(log.join(' | '));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x6" -frames:v 1 data/bikecrash.png`);
console.log('errors:', errors.length ? errors.slice(0, 6).join('\n') : 'none');
await b.close();

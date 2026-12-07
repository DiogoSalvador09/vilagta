// The test ground's fight area, driven and filmed: freeflow strikes across the 3 men (dashing between them), the combo
// count, a counter on a man winding up, a dodge and an evade roll, a knockdown + get-up, finishers, the slow-mo last KO.
// Calls the same functions the keys do (left click = punch, right click = counter, Space / double Space = dodge /
// evade, Q = finisher). Prints what happened; films it through the game camera.
//   node tools/fight-test.mjs [url] [outDir]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readdirSync, renameSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
const out = args.find((a) => !a.startsWith('http')) ?? 'C:/Users/diogo/projects/vila-e46/fight';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' || /fight|dummy/i.test(m.text())) errs.push(m.text()); });
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.arena, null, { timeout: 120000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } body > div[style*="right:28px"] { visibility: visible !important; }' }).catch(() => {});
// the fight moves load a few seconds in (with the climbs); the men with the crowd
await p.waitForFunction(() => window.__test.player.loco?.act?.Fight_highkick && window.__test.arena.dummies.length === 3, null, { timeout: 60000 });
const S = (label) => p.evaluate((label) => { const T = window.__test, P = T.player, A = T.arena; return `${label}: combo ${P.combo} | ` + A.dummies.map((d, i) => `${i}:${d.state} hp${Math.round(d.hp)}`).join(' ') + ` | me ${P.position().x.toFixed(1)},${P.position().z.toFixed(1)}`; }, label);
const log = [];
// start: on the mat's near edge, facing the men; they don't swing yet
// off the bike the test ground starts you on, then on the mat's near edge facing the men; they don't swing yet
await p.evaluate(() => { const T = window.__test; if (T.riding) T.leave(T.riding, false); });
await p.waitForFunction(() => window.__test.player.active && !window.__test.riding && !window.__test.offBike, null, { timeout: 15000 }).catch(() => {});
await p.evaluate(() => { const T = window.__test; T.arena.attacks = false; T.arena.resetAll(); T.player.spawnAt(new T.V3(13, 0, 4.5), 0); T.footCam.behind(0, T.player.camTarget()); });
await p.waitForTimeout(1200);
log.push(await S('start'));
// 1. freeflow: 9 strikes, ~0.4 s apart, the "keys" pointing at each man in turn (dash between them)
const aimAt = (i) => p.evaluate((i) => { const T = window.__test, d = T.arena.dummies[i], me = T.player.position(); T.player.keyYaw = Math.atan2(d.obj.position.x - me.x, d.obj.position.z - me.z); }, i);
for (let k = 0; k < 9; k++) { await aimAt(Math.floor(k / 3) % 3); await p.evaluate(() => window.__test.player.punch()); await p.waitForTimeout(420); }
await p.waitForTimeout(600);
log.push(await S('after 9 strikes'));
// 2. a finisher on whoever is down (if anyone)
for (let k = 0; k < 6; k++) { const ok = await p.evaluate(() => window.__test.player.finisher()); if (ok) { log.push('finisher thrown'); break; } await aimAt(0); await p.evaluate(() => window.__test.player.punch()); await p.waitForTimeout(450); }
await p.waitForTimeout(900);
log.push(await S('after finisher'));
// 3. they swing back: wait for the warning, counter it
await p.evaluate(() => { const T = window.__test; T.arena.resetAll(); T.arena.attacks = true; T.player.spawnAt(new T.V3(12.5, 0, 7.6), 0); T.footCam.behind(0, T.player.camTarget()); });
let countered = false;
for (let t = 0; t < 6000 && !countered; t += 50) {
  await p.waitForTimeout(50);
  if (await p.evaluate(() => window.__test.arena.dummies.some((d) => d.state === 'windup' && d.t > 0.15))) { countered = await p.evaluate(() => window.__test.player.counter()); log.push('warning seen -> counter: ' + countered); }
}
await p.waitForTimeout(800);
log.push(await S('after counter'));
// 4. the next swing: an evade roll (stood in reach of a man who's up)
await p.evaluate(() => { const T = window.__test, d = T.arena.dummies.find((x) => x.state === 'idle') ?? T.arena.dummies[1]; T.player.spawnAt(new T.V3(d.obj.position.x, 0, d.obj.position.z - 1.6), 0); T.footCam.behind(0, T.player.camTarget()); });
for (let t = 0; t < 6000; t += 50) {
  await p.waitForTimeout(50);
  if (await p.evaluate(() => window.__test.arena.dummies.some((d) => d.state === 'windup' && d.t > 0.35))) { const ok = await p.evaluate(() => window.__test.player.evade(null)); log.push('warning -> evade roll: ' + ok); break; }
}
await p.waitForTimeout(1200);
log.push(await S('after evade'));
// 5. take them all out (strikes + finishers): the slow-mo last KO
await p.evaluate(() => { window.__test.arena.attacks = false; });
for (let k = 0; k < 60; k++) {
  const done = await p.evaluate(() => window.__test.arena.allOut); if (done) { log.push('all out at step ' + k); break; }
  const fin = await p.evaluate(() => window.__test.player.finisher());
  if (!fin) {
    const i = await p.evaluate(() => window.__test.arena.dummies.findIndex((d) => d.state === 'idle' || d.state === 'react'));
    if (i >= 0) {
      // (the player would walk up: a man past the strike's reach gets the player placed 4 m from him)
      await p.evaluate((i) => { const T = window.__test, d = T.arena.dummies[i], me = T.player.position(); const dx = d.obj.position.x - me.x, dz = d.obj.position.z - me.z, dd = Math.hypot(dx, dz); if (dd > 6) { T.player.spawnAt(new T.V3(d.obj.position.x - dx / dd * 4, 0, d.obj.position.z - dz / dd * 4), Math.atan2(dx, dz)); T.footCam.behind(Math.atan2(dx, dz), T.player.camTarget()); } }, i);
      await aimAt(i);
    }
    await p.evaluate(() => window.__test.player.punch());
  }
  await p.waitForTimeout(450);
  if (k % 4 === 0) log.push(await S('  k' + k));
}
await p.waitForTimeout(2500);
log.push(await S('end'));
console.log(log.join('\n'));
console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));
await ctx.close(); await b.close();
const f = readdirSync(out).filter((n) => n.endsWith('.webm') && n !== 'fight.webm').map((n) => out + '/' + n).pop();
if (f) { renameSync(f, out + '/fight.webm'); try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out + '/fight.webm', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out + '/fight.mp4']); console.log('mp4', out + '/fight.mp4'); } catch { /* webm only */ } }

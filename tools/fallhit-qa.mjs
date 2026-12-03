// Player knockdown QA: (1) dropped from 12 m: ragdoll mid-air, lands, stays down, gets up; (2) his own car rolled into
// him at ~11 m/s: knocked down. Prints the state over time. Usage: node tools/fallhit-qa.mjs [url]
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(process.argv[2] ?? 'http://localhost:5391/'); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(9000);
const st = () => p.evaluate(() => { const pl = window.__vila.player, d = pl.down; return d ? (d.rag ? `rag:${d.rag.mode[0]}` : 'getup') : (pl.active ? `foot y${pl.position().y.toFixed(1)}` : 'in'); });
// 1) the drop
await p.evaluate(() => { const v = window.__vila, q = v.player.position().clone(); q.y += 12; v.player.spawnAt(q, 0); });
const a = []; for (let i = 0; i < 26; i++) { a.push(await st()); await p.waitForTimeout(250); }
console.log('drop 12 m:', a.join(' | '));
// 2) the car rolled into him (player stands 9 m ahead of it)
await p.evaluate(() => { const v = window.__vila, c = v.car, h = c.heading, f = { x: Math.sin(h), z: Math.cos(h) }, q = c.position.clone();
  v.player.spawnAt(new q.constructor(q.x + f.x * 6, v.terrain.heightAt(q.x + f.x * 6, q.z + f.z * 6) + 0.2, q.z + f.z * 6), h + Math.PI); });
await p.waitForTimeout(2000);
await p.evaluate(() => { const c = window.__vila.car, h = c.heading; c.body.setLinvel({ x: Math.sin(h) * 13, y: 0, z: Math.cos(h) * 13 }, true); });
const c = []; for (let i = 0; i < 12; i++) { c.push((await st()) + ' ' + (await p.evaluate(() => { const v = window.__vila; return 'car' + (Math.abs(v.car.speed) * 3.6).toFixed(0) + '/d' + v.car.position.distanceTo(v.player.position()).toFixed(1); }))); await p.waitForTimeout(200); }
console.log('car at 40 km/h:', c.join(' | '));
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

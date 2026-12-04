// Jump QA: the bike set on the run-up to one of the beach ramps (world/ramps.ts) at a given speed, throttle held;
// logs takeoff speed / vertical speed, air time, max height, distance, and how it lands; side-view frames.
// Usage: node tools/jump-qa.mjs [sport|dirt] [kmh] [rampIndex] [url]  -> data/jump/<kind>_<kmh>_NN.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const kind = process.argv[2] ?? 'sport', kmh = +(process.argv[3] ?? 80), ri = +(process.argv[4] ?? 2), url = process.argv[5] ?? 'http://localhost:5391/';
mkdirSync('data/jump', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.addStyleTag({ content: 'body *{visibility:hidden !important} canvas.__main{visibility:visible !important}' });
await p.evaluate(() => window.__vila.renderer.domElement.classList.add('__main'));
const info = await p.evaluate(([kind, ri]) => { const V = window.__vila, g = V.scene.getObjectByName('beach-ramps'); if (!g) return 'no ramps';
  const r = g.children.filter((o) => o.type === 'Group')[ri], bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor, h = r.rotation.y, fx = Math.sin(h), fz = Math.cos(h);
  const sx = r.position.x - fx * 40, sz = r.position.z - fz * 40;
  const hit = V.phys.world.castRay(new V.phys.R.Ray({ x: sx, y: 60, z: sz }, { x: 0, y: -1, z: 0 }), 200, true); const y = 60 - hit.timeOfImpact;
  bk.place(new T(sx, y, sz), h); V.player.spawnAt(new T(sx + Math.cos(h), y + 0.1, sz - Math.sin(h)), h); window.__bk = bk; window.__ramp = { x: r.position.x, z: r.position.z, h, n: g.children.filter((o) => o.type === 'Group').length };
  return window.__ramp; }, [kind, ri]);
console.log('ramp', JSON.stringify(info));
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
await p.evaluate((kmh) => { const V = window.__vila, bk = window.__bk, f = bk.fwd(); bk.vel.set(f.x * kmh / 3.6, f.y * kmh / 3.6);
  window.__log = []; const t0 = performance.now(); const fr = () => { const t = bk.body.translation(); window.__log.push([+((performance.now() - t0) / 1000).toFixed(3), +t.x.toFixed(2), +t.y.toFixed(2), +t.z.toFixed(2), bk.air ? 1 : 0, +(bk.speed() * 3.6).toFixed(1), +(bk.vy || 0).toFixed(2), !!bk.downed, +((bk.airAtt || 0) * 57.3).toFixed(1), +bk.root.position.y.toFixed(3), +((bk.pitch || 0) * 57.3).toFixed(1), +(bk.compF || 0).toFixed(3), +(bk.compR || 0).toFixed(3), +(bk.pivot.rotation.x * 57.3).toFixed(1)]);
    const q = bk.root.position, r = { x: f.y, y: -f.x }; V.view([q.x - r.x * 14 + f.x * 4, q.y + 2.5, q.z - r.y * 14 + f.y * 4], [q.x + f.x * 4, q.y + 1, q.z + f.y * 4], 50); requestAnimationFrame(fr); }; fr(); }, kmh);
if (process.env.LOOK) { await p.evaluate(() => { const V = window.__vila, r = window.__ramp, fx = Math.sin(r.h), fz = Math.cos(r.h); window.__lookCam = true;
  const loop = () => { V.view([r.x - fx * 9 + fz * 5, 4.5, r.z - fz * 9 - fx * 5], [r.x + fx * 4, 1, r.z + fz * 4], 50); requestAnimationFrame(loop); }; loop(); });
  await p.waitForTimeout(800); await p.screenshot({ path: `data/jump/look_${ri}.png` }); console.log(`data/jump/look_${ri}.png`); await b.close(); process.exit(0); }
await p.keyboard.down('KeyW');
let n = 0; for (let i = 0; i < 16; i++) { await p.waitForTimeout(250); await p.screenshot({ path: `data/jump/${kind}_${kmh}_${String(n++).padStart(2, '0')}.png` }); }
await p.keyboard.up('KeyW');
const L = await p.evaluate(() => window.__log); const land = await p.evaluate(() => JSON.stringify({ landing: window.__bk.landDbg, crash: window.__bk.crashKind })); await b.close(); console.log('landing', land);
const i0 = L.findIndex((r) => r[4]); if (i0 < 0) { console.log('never left the ground; max km/h', Math.max(...L.map((r) => r[5]))); process.exit(0); }
let i1 = i0; while (i1 < L.length && L[i1][4]) i1++;
const A = L[i0 - 1] ?? L[i0], Z = L[Math.min(i1, L.length - 1)];
console.log(`takeoff ${A[5]} km/h, vy ${L[i0][6]} m/s | air ${(Z[0] - A[0]).toFixed(2)} s | max height +${(Math.max(...L.slice(i0, i1).map((r) => r[2])) - A[2]).toFixed(2)} m | distance ${Math.hypot(Z[1] - A[1], Z[3] - A[3]).toFixed(1)} m | landed ${Z[7] ? 'CRASHED' : 'ok'} | att at takeoff ${L[i0][8]} deg`);
{ const R0 = await Promise.resolve(info); const along = (r) => (r[1] - R0.x) * Math.sin(R0.h) + (r[3] - R0.z) * Math.cos(R0.h); console.log('trace (m along ramp : y : air):', L.filter((r) => { const a = along(r); return a > -3 && a < 30; }).filter((_, i) => i % 2 === 0).map((r) => `${along(r).toFixed(1)}:${r[2]}:${r[4]}`).join(' ')); }
{ const air = L.filter((r) => r[4]); let rev = 0; for (let i = 2; i < air.length; i++) { const d1 = air[i - 1][9] - air[i - 2][9], d2 = air[i][9] - air[i - 1][9]; if (Math.sign(d1) !== Math.sign(d2) && Math.abs(d2) > 0.003) rev++; } console.log('drawn height reversals while airborne:', rev, ' sample (rootY/pitch/compF/compR/pivotX):', air.filter((_, i) => i % 6 === 0).map((r) => `${r[9]}/${r[10]}/${r[11]}/${r[12]}/${r[13]}`).join(' ')); }
console.log('later air spells:', (() => { const out = []; let on = null; for (let i = i1; i < L.length; i++) { if (L[i][4] && on === null) on = L[i][0]; if (!L[i][4] && on !== null) { out.push(+(L[i][0] - on).toFixed(2)); on = null; } } return out; })(), 'crashed at end:', L.at(-1)[7], 'errors:', errs.length ? errs.slice(0, 2) : 'none');

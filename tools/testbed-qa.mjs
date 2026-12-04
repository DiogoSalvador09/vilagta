// Test ground QA (test.html): loads it, screenshots, then rides the jump park: ramp jumps at a speed (and with gravity
// x1.5), logs air time / height / distance, the lowest the tyres got under the ramp deck, and frames.
// Usage: node tools/testbed-qa.mjs [url-base] -> data/testbed/*.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const base = process.argv[2] ?? 'http://localhost:5391/';
mkdirSync('data/testbed', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
const t0 = Date.now();
await p.goto(base + 'test.html'); await p.waitForFunction(() => window.__test, null, { timeout: 120000 });
console.log('loaded in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await p.waitForTimeout(1500); await p.screenshot({ path: 'data/testbed/00_start.png' });
const run = async (label, kind, x, kmh, gMul) => {
  await p.evaluate(([kind, x, kmh, gMul]) => { const T = window.__test, bk = T.bikes[kind === 'dirt' ? 1 : 0], V = bk.pos.constructor; T.Bike.G = 9.81 * gMul;
    T.putBack(bk); bk.place(new V(x, 0, 30), 0); const f = bk.fwd(); bk.vel.set(f.x * kmh / 3.6, f.y * kmh / 3.6);
    window.__L = []; const st = performance.now(); const fr = () => { const r = bk.root.position, w = bk.wheels ? null : null; window.__L.push([(performance.now() - st) / 1000, r.x, r.y, r.z, bk.air ? 1 : 0, !!bk.downed, (bk.S ? Math.min(bk.S.yF, bk.S.yR) : r.y)]); if (performance.now() - st < 6000) requestAnimationFrame(fr); }; fr(); }, [kind, x, kmh, gMul]);
  await p.keyboard.down('KeyW');
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(500); if (i === 2 || i === 3) await p.screenshot({ path: `data/testbed/${label}_${i}.png` }); }
  await p.keyboard.up('KeyW'); await p.waitForTimeout(3200);
  const L = await p.evaluate(() => window.__L);
  const a0 = L.findIndex((r) => r[4]); if (a0 < 0) return console.log(label, 'never left the ground');
  let a1 = a0; while (a1 < L.length && L[a1][4]) a1++;
  const A = L[a0 - 1], Z = L[Math.min(a1, L.length - 1)];
  console.log(`${label}: air ${(Z[0] - A[0]).toFixed(2)} s, +${(Math.max(...L.slice(a0, a1).map((r) => r[2])) - A[2]).toFixed(2)} m over the lip, ${Math.hypot(Z[1] - A[1], Z[3] - A[3]).toFixed(1)} m, ${Z[5] ? 'CRASHED' : 'landed ok'}`);
};
await run('sport_big_100', 'sport', 30, 100, 1);
await run('sport_big_100_g15', 'sport', 30, 100, 1.5);
await run('dirt_medium_70', 'dirt', 0, 70, 1);
await run('sport_small_60', 'sport', -30, 60, 1);
console.log('errors:', errs.length ? errs.slice(0, 4) : 'none');
await b.close();

import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [bi, rel] of [[0, 90], [1, 90], [0, 200]]) {
  await p.waitForFunction(() => !window.__test.player.downed, null, { timeout: 20000 }).catch(() => {}); await sleep(400);
  await p.evaluate((bi) => { const T = window.__test, bk = T.bikes[bi]; window.__bi = bi; T.drop(); bk.place(new T.V3(30, 0, -150), 0); T.mount(bk, false);
    window.__tr = []; const f = () => { window.__tr.push([+bk.root.position.x.toFixed(2), +bk.root.position.y.toFixed(2), +bk.root.position.z.toFixed(2), +(bk.speed() * 3.6).toFixed(1), !!bk.air, !!bk.downed, +((bk.airPitch || 0) * 57.3).toFixed(0), !!bk.crashBody]); requestAnimationFrame(f); }; requestAnimationFrame(f); }, bi);
  await sleep(500); let w = false, air = false;
  for (let i = 0; i < 2000; i++) { const s = await p.evaluate((bi) => { const bk = window.__test.bikes[bi]; return [bk.speed() * 3.6, !!bk.air, (bk.airPitch || 0) * 57.3, !!window.__test.riding]; }, bi);
    if (!air && s[1]) { air = true; await p.keyboard.up('KeyW'); await p.keyboard.down('ShiftLeft'); }
    if (air && s[2] > rel) { await p.keyboard.up('ShiftLeft'); }
    if (air && (!s[1] || !s[3])) break; if (!air) { const want = s[0] < 148; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } } await sleep(10); }
  await p.keyboard.up('ShiftLeft'); await sleep(4000);
  const T = await p.evaluate(() => window.__tr);
  const iA = T.findIndex((r) => r[4]), iL = T.findIndex((r, k) => k > iA && !r[4]), L = T[iL], end = T.at(-1);
  const minY = Math.min(...T.slice(iL).map((r) => r[1])), pitchAtLand = T[iL - 1]?.[6];
  console.log(['sport', 'dirt'][bi], `released at ${rel}: landed at ${pitchAtLand} deg, ${L?.[3]} km/h; crashed ${T.slice(iL).some((r) => r[5])}; slid ${Math.hypot(end[0] - L[0], end[2] - L[2]).toFixed(1)} m after touchdown; lowest point after ${minY.toFixed(2)} m`);
}
await b.close();

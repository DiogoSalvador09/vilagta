import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [x, z, kmh] of [[0, -30, 100], [30, -150, 140], [-150, -40, 70]]) {
  await p.evaluate(([x, z]) => { const T = window.__test, bk = T.bikes[0]; T.drop(); bk.place(new T.V3(x, 0, z), 0); T.mount(bk, false);
    window.__cd = []; const f = () => { const c = T.camera.position, r = bk.root.position; window.__cd.push(+Math.hypot(c.x - r.x, c.y - r.y - 1.2, c.z - r.z).toFixed(2)); if (window.__cd.length < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); }, [x, z]);
  await sleep(1500); let w = false;
  for (let i = 0; i < 700; i++) { const s = await p.evaluate(() => { const bk = window.__test.bikes[0]; return [bk.speed() * 3.6, bk.root.position.z]; }); if (s[1] > 170) break; const want = s[0] < kmh - 1.5; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } await sleep(15); }
  await p.keyboard.up('KeyW');
  const D = await p.evaluate(() => window.__cd.slice(60)); console.log(`ramp at x=${x} @${kmh}: camera-to-bike distance min ${Math.min(...D).toFixed(2)} m, median ${D.sort((a, c) => a - c)[D.length >> 1]} m`);
}
await b.close();

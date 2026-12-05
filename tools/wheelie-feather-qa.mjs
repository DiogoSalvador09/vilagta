// How easy is a balance-point wheelie to hold? (Diogo 5 Dec: the superbike 'holds the wheelie by itself'.) Test ground,
// frame-exact: ride at ~70 km/h, pop it with Shift+W to ~45 deg, then a simple rider taps W to hold 55 deg (W on
// below, off above, checked every 2 frames) for 8 s. Reports the swing (min / max / spread) and if it dropped or looped.
// Usage: node tools/wheelie-feather-qa.mjs <url-to-test.html> [bike]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5398/test.html', bi = +(process.argv[3] ?? 0);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 480, height: 320 } });
await p.goto(url);
await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 180000 });
await p.click('canvas').catch(() => {});
await p.evaluate(() => { const q = []; let t = performance.now(); window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; }; window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } }; });
await p.waitForTimeout(400);
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
const st = () => p.evaluate((bi) => { const bk = window.__test.bikes[bi]; return { kmh: bk.speed() * 3.6, deg: (bk.pitch || 0) * 57.3, down: !!bk.downed }; }, bi);
await p.evaluate((bi) => { const T = window.__test, bk = T.bikes[bi]; if (T.riding) T.putBack(T.riding); bk.place(new T.V3(200, 0, -900), 0); T.mount(bk, false); }, bi);
await pump(90);
await p.keyboard.down('KeyW');
for (let i = 0; i < 400; i++) { await pump(10); if ((await st()).kmh > 70) break; }
await p.keyboard.down('ShiftLeft');
for (let i = 0; i < 300; i++) { await pump(2); if ((await st()).deg > 45) break; }
await p.keyboard.up('ShiftLeft');
let w = true, end = 'held 8 s'; const degs = [];
for (let i = 0; i < 240; i++) {
  await pump(2); const s = await st();
  if (s.down) { end = `LOOPED at ${(i / 30).toFixed(1)} s`; break; }
  if (s.deg < 5) { end = `DROPPED at ${(i / 30).toFixed(1)} s`; break; }
  if (i >= 30) degs.push(s.deg);
  const want = s.deg < 55; if (want !== w) { w = want; if (w) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW'); }
}
const mn = Math.min(...degs), mx = Math.max(...degs), mean = degs.reduce((a, x) => a + x, 0) / degs.length;
const sd = Math.sqrt(degs.reduce((a, x) => a + (x - mean) ** 2, 0) / degs.length);
console.log(`bike ${bi}: ${end} | after 1 s: ${mn.toFixed(0)}-${mx.toFixed(0)} deg, spread (sd) ${sd.toFixed(1)} deg`);
await b.close();

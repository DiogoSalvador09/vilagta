// With sound allowed for the site (the browser setting), the theme must start on its own: no click, no key.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  const AC = window.AudioContext; window.AudioContext = function (...a) { const c = new AC(...a); window.__actx = c; return c; };
  const ca = AC.prototype.createAnalyser; AC.prototype.createAnalyser = function () { const n = ca.call(this); window.__an = n; return n; };
});
await p.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'commit' });
await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(() => { const s = document.getElementById('ld-song'); const d = new Uint8Array(window.__an?.frequencyBinCount || 1); window.__an?.getByteFrequencyData(d); return { paused: s.paused, ctx: window.__actx?.state, energy: d.reduce((a, c) => a + c, 0) }; })));
await b.close();

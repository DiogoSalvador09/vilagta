// Real browser autoplay rules (no autoplay flag): before a gesture the hint shows; after one click the theme
// must be AUDIBLE: element playing, AudioContext running, analyser sees signal.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  const AC = window.AudioContext; window.AudioContext = function (...a) { const c = new AC(...a); window.__actx = c; return c; };
  const ca = AC.prototype.createAnalyser; AC.prototype.createAnalyser = function () { const n = ca.call(this); window.__an = n; return n; };
});
await p.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'commit' });
await p.waitForTimeout(4000);
const probe = () => p.evaluate(() => { const s = document.getElementById('ld-song'); let e = 0; if (window.__an) { const d = new Uint8Array(window.__an.frequencyBinCount); window.__an.getByteFrequencyData(d); e = d.reduce((a, c) => a + c, 0); } return { paused: s.paused, ctx: window.__actx?.state, energy: e, hint: document.getElementById('ld-hint')?.classList.contains('on') }; });
const before = await probe();
await p.mouse.click(800, 450);
await p.waitForTimeout(2500);
const after = await probe();
await p.screenshot({ path: 'data/playtest/ld_hint.png' });
console.log(JSON.stringify({ before, after }));
await b.close();

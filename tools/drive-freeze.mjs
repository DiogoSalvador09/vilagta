// Reproduce "I start driving (W) a car or a bike on the test ground and it freezes 5-6 s": fresh load, a real click
// (audio on, as in a browser), get on, W held; every frame over 50 ms with its time, and a CPU profile of the freeze.
// Usage: node tools/drive-freeze.mjs [url] [car|bike]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:5481/test.html', what = process.argv[3] ?? 'car';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const logs = []; p.on('console', (m) => { if (m.type() !== 'log' || /error|warn/i.test(m.text())) logs.push(m.type() + ': ' + m.text().slice(0, 160)); });
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 120000 });
await p.mouse.click(800, 450); await p.waitForTimeout(3000);
const key = async (k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
if (what === 'car') { await key('Digit5'); await p.waitForTimeout(2000); }
await p.evaluate(() => { window.__long = []; const t0 = performance.now(); window.__t0 = t0; let l = t0; const f = (t) => { const d = t - l; l = t; if (d > 50) window.__long.push(((t - t0) / 1000).toFixed(2) + 's:' + d.toFixed(0) + 'ms'); requestAnimationFrame(f); }; requestAnimationFrame(f); });
const cdp = await p.context().newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
await p.keyboard.down('KeyW'); await p.waitForTimeout(8000); await p.keyboard.up('KeyW');
const { profile } = await cdp.send('Profiler.stop');
console.log(what, 'frames over 50 ms after W:', (await p.evaluate(() => window.__long)).join(' ') || 'none');
const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const incl = new Map(), self = new Map();
profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] || 0; const n = byId.get(id); const name = (x) => `${x.callFrame.functionName || '(anon)'} ${x.callFrame.url.split('/').pop().slice(0, 28)}:${x.callFrame.lineNumber}`;
  self.set(name(n), (self.get(name(n)) || 0) + d); const seen = new Set(); let cur = id; while (cur !== undefined) { const m = byId.get(cur), k = name(m); if (!seen.has(k)) { incl.set(k, (incl.get(k) || 0) + d); seen.add(k); } cur = parent.get(cur); } });
console.log('self top:', [...self].filter(([k]) => !/^\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, t]) => `${(t / 1000).toFixed(0)}ms ${k}`).join(' | '));
console.log('inclusive top:', [...incl].filter(([k]) => !/^\((root|idle|program)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, t]) => `${(t / 1000).toFixed(0)}ms ${k}`).join(' | '));
console.log('console:', logs.slice(0, 8).join(' || '));
await b.close();

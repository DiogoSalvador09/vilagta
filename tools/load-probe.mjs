// Load-time probe: boot log steps + the biggest network downloads (cold cache).
import { chromium } from 'playwright';
const url = process.env.URL ?? 'https://diogosalvador09.github.io/vilagta/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const reqs = new Map();
p.on('requestfinished', async (r) => { try { const s = await r.sizes(); const t = r.timing(); reqs.set(r.url(), { kb: Math.round((s.responseBodySize) / 1024), ms: Math.round(t.responseEnd), start: Math.round(t.startTime) }); } catch {} });
const t0 = Date.now();
await p.goto(url);
await p.waitForFunction(() => document.getElementById('loading')?.classList.contains('done') || !document.getElementById('loading'), null, { timeout: 240000 });
const total = (Date.now() - t0) / 1000;
const log = await p.evaluate(() => window.__bootLog);
const top = [...reqs.entries()].sort((a, c) => c[1].kb - a[1].kb).slice(0, 25).map(([u, v]) => `${v.kb} KB  ${v.ms} ms  ${u.replace(/^.*?vilagta\//, '').replace(/^http:\/\/localhost:\d+\//, '')}`);
const totKB = [...reqs.values()].reduce((a, v) => a + v.kb, 0);
console.log(JSON.stringify({ total, totalMB: +(totKB / 1024).toFixed(1), files: reqs.size, log, top }, null, 1));
await b.close();

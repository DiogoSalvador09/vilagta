// Time-of-day / rain hitch probe: two full T cycles (~1.3 s apart) + rain on/off; per press: worst frame and
// new shader programs, with the cache-key parameter that changed (vs the closest existing program).
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'commit', timeout: 120000 });
await p.waitForFunction(() => document.getElementById('loading')?.classList.contains('done') || !document.getElementById('loading'), null, { timeout: 240000 });
await p.waitForTimeout(Number(process.env.SETTLE ?? 4000));
const r = await p.evaluate(async () => {
  const v = window.__vila, R = v.renderer;
  const key = (c, d) => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code: c })), d || 60); };
  const frames = (ms) => new Promise((res) => { let w = 0, l = performance.now(); const t0 = l; const f = () => { const n = performance.now(); w = Math.max(w, n - l); l = n; if (n - t0 < ms) requestAnimationFrame(f); else res(Math.round(w)); }; requestAnimationFrame(f); });
  const diff = (added, before) => added.slice(0, 2).map((pr) => { const a = pr.cacheKey.split(','); let best = null, bd = 1e9; for (const k of before) { const bb = k.split(','); if (bb[0] !== a[0] || bb.length !== a.length) continue; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== bb[i]) d.push(i + ':' + String(bb[i]).slice(0, 16) + '->' + String(a[i]).slice(0, 16)); if (d.length < bd) { bd = d.length; best = d; } } return a[0] + ' ' + JSON.stringify(best ? best.slice(0, 4) : null); });
  const out = [];
  const press = async (code, label) => { const before = R.info.programs.map((x) => x.cacheKey); const t0 = R.info.memory.textures, h0 = performance.memory ? performance.memory.usedJSHeapSize : 0; let hmin = h0; const iv = setInterval(() => { if (performance.memory) hmin = Math.min(hmin, performance.memory.usedJSHeapSize); }, 16); key(code); const w = await frames(1300); clearInterval(iv); const added = R.info.programs.filter((x) => !before.includes(x.cacheKey)); out.push(`${label} ${w}ms +${added.length} tex${R.info.memory.textures - t0 >= 0 ? '+' : ''}${R.info.memory.textures - t0} heapDrop ${Math.round((h0 - hmin) / 1e6)}MB${added.length ? ' ' + diff(added, before).join(' | ') : ''}`); };
  for (let i = 0; i < 16; i++) await press('KeyT', 'T' + (i + 1) + '@' + v.sky.hours.toFixed(1) + 'h');
  await press('KeyR', 'rain-on'); await frames(3000); await press('KeyR', 'rain-off');
  return out;
});
console.log(r.join('\n'));
await b.close();

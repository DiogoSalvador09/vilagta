// Smoothness probe for the FULL game: plays a mixed session (on foot with camera sweeps, the superbike flat out
// through town with turns and camera sweeps, the car) and records every frame: its interval, and what happened in it
// (new shader programs, texture / geometry uploads, JS heap drops = GC, long tasks). A frame over 25 ms at 60 Hz is a
// skip. Usage: node tools/smooth-probe.mjs [url] [label]  -> prints a summary + the worst frames with their cause.
import { chromium } from 'playwright';
import { execFile } from 'node:child_process';
// Other browsers on the PC (other sessions' headless screenshot runs) share the GPU and CPU: the seconds while one
// runs are left out of the results. Polled every ~2.5 s.
const busy = [];
let pollOn = true, before = null;
const mains = () => new Promise((res) => execFile('powershell', ['-NoProfile', '-File', new URL('./browsers-busy.ps1', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')], (e, out) => res(new Set((out || '').split(/\s+/).filter(Boolean).map(Number)))));
before = await mains();
let ours = null;
const poll = async () => { while (pollOn) { const t0 = Date.now(); const ids = await mains(); if (!ours) ours = new Set([...ids].filter((i) => !before.has(i))); const others = [...ids].filter((i) => !ours.has(i)); if (others.length) busy.push([t0 - 3000, Date.now() + 3000]); await new Promise((r) => setTimeout(r, 2500)); } };
const url = process.argv[2] ?? 'http://localhost:5391/', label = process.argv[3] ?? 'run';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-precise-memory-info', ...(process.env.UNCAPPED ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
// time every rAF callback: the game's own JS per frame (CPU), separate from the frame interval (CPU + GPU + whatever
// else the PC is doing: a long frame with short game JS = the PC was busy elsewhere)
await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cpu = 0;
  window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); try { cb(t); } finally { window.__cpu += performance.now() - a; } }); });
poll();
await p.goto(url); await p.waitForFunction(() => window.__vila && (document.getElementById('loading')?.classList.contains('done') || !document.getElementById('loading')), null, { timeout: 240000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(3000);
await p.evaluate(() => {
  const V = window.__vila, R = V.renderer, W = window;
  W.__sp = { rows: [], phase: 'start', long: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) W.__sp.long.push([+(e.startTime / 1000).toFixed(2), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: false }); } catch { /* no longtask */ }
  W.__sp.newProgs = []; const known = new Set(R.info.programs);
  let last = performance.now(), pp = R.info.programs.length, pt = R.info.memory.textures, pg = R.info.memory.geometries, heap = performance.memory?.usedJSHeapSize ?? 0;
  const f = () => {
    const n = performance.now(), P = R.info.programs.length, T = R.info.memory.textures, G = R.info.memory.geometries, H = performance.memory?.usedJSHeapSize ?? 0;
    const bk = V.bikes[0], cpu = W.__cpu; W.__cpu = 0; const ph = V.perfLast ? V.perfLast().map((x) => +x.toFixed(1)) : [];
    W.__sp.rows.push([+(n / 1000).toFixed(3), +(n - last).toFixed(1), P - pp, T - pt, G - pg, +((H - heap) / 1e6).toFixed(1), W.__sp.phase, bk?.crashBody ? 'CRASHBODY' : bk?.downed ? 'down' : V.riding() ? 'ride' : 'foot', Math.round((bk?.speed?.() ?? 0) * 3.6), +cpu.toFixed(1), ph]);
    if (P !== pp) for (const pr of R.info.programs) if (!known.has(pr)) { known.add(pr); { const who = []; V.scene.traverse((o) => { const mm = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of mm) { const pr2 = R.properties.get(m); const progs = pr2.programs ? [...pr2.programs.values()] : []; if (pr2.currentProgram === pr || progs.includes(pr)) { const c = []; let x = o; while (x && x !== V.scene) { c.push(x.name || x.type); x = x.parent; } who.push(m.type + ' ' + m.name + ' side ' + m.side + ' transp ' + m.transparent + ' @ ' + c.reverse().join('/')); } } }); W.__sp.newProgs.push([+(n / 1000).toFixed(2), String(pr.cacheKey).slice(0, 60), who.slice(0, 4)]); } }
    last = n; pp = P; pt = T; pg = G; heap = H; requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
});
const phase = (s) => p.evaluate((s) => { window.__sp.phase = s; }, s);
const hold = async (keys, ms, sweep = 0) => {
  for (const k of keys) await p.keyboard.down(k);
  const t0 = Date.now(); let x = 800;
  while (Date.now() - t0 < ms) { if (sweep) { x += sweep; if (x > 1500 || x < 100) sweep = -sweep; await p.mouse.move(x, 450, { steps: 4 }); } await p.waitForTimeout(40); }
  for (const k of keys) await p.keyboard.up(k);
};
// A: on foot, walking and sweeping the camera round
await phase('foot'); await hold(['KeyW'], 6000, 60); await hold(['KeyW', 'ShiftLeft'], 5000, -80); await hold([], 4000, 120);
// B: the superbike, flat out with turns, camera sweeps
await phase('bike');
let heapProf = null;
if (process.env.ALLOC) { heapProf = await p.context().newCDPSession(p); await heapProf.send('HeapProfiler.enable'); await heapProf.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
await p.evaluate(() => { const V = window.__vila, bk = V.bikes[0], q = bk.pos; V.player.spawnAt(q.clone().add(new q.constructor(1, 0.1, 0)), bk.h); });
await p.waitForTimeout(600); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
await hold(['KeyW'], 6000); await hold(['KeyW', 'KeyA'], 1500, 60); await hold(['KeyW'], 5000, -60); await hold(['KeyW', 'KeyD'], 1500); await hold(['KeyW'], 6000, 90); await hold(['KeyS'], 2000);
await hold(['KeyW'], 5000, 70); await hold(['KeyW', 'KeyA'], 2000); await hold(['KeyW'], 5000);
if (heapProf) {
  const { profile } = await heapProf.send('HeapProfiler.stopSampling');
  const self = new Map();
  const walk = (n, stack) => { const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; const st = [...stack, k];
    if (n.selfSize) { const key = st.slice(-3).join(' < '); self.set(key, (self.get(key) || 0) + n.selfSize); } for (const c of n.children) walk(c, st); };
  walk(profile.head, []);
  console.log('--- allocated MB (sampled, incl. collected) by last 3 frames');
  for (const [k, v] of [...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 30)) console.log((v / 1e6).toFixed(1).padStart(7), k.split(' < ').reverse().join(' < '));
}
const R = await p.evaluate(() => ({ ...window.__sp, origin: performance.timeOrigin }));
pollOn = false;
await b.close();
const rows = R.rows.slice(3).filter((r) => { const w = R.origin + r[0] * 1000; return !busy.some(([a, b]) => w >= a && w <= b); });
console.log(`frames dropped for another headless browser on the PC: ${R.rows.length - 3 - rows.length}`);
const by = {};
for (const r of rows) (by[r[6]] ||= []).push(r);
console.log(`[${label}] errors: ${errs.length ? errs.slice(0, 2).join(' | ') : 'none'}`);
for (const [ph, L] of Object.entries(by)) {
  const d = L.map((r) => r[1]).sort((a, c) => a - c);
  const c = L.map((r) => r[9]).sort((a, b) => a - b);
  const med = (x) => x[Math.floor(x.length / 2)], p90 = (x) => x[Math.floor(x.length * 0.9)];
  console.log(`${ph.padEnd(6)} game JS per frame: median ${med(c).toFixed(2)} p90 ${p90(c).toFixed(2)} ms | frame median ${med(d).toFixed(2)} p90 ${p90(d).toFixed(2)} |`);
  console.log(`${ph.padEnd(6)} game JS per frame: avg ${(c.reduce((a, b) => a + b, 0) / c.length).toFixed(2)} ms  p99 ${c[Math.floor(c.length * 0.99)].toFixed(1)}  worst ${c.at(-1).toFixed(1)}  >12ms: ${c.filter((x) => x > 12).length}`);
  console.log(`${ph.padEnd(6)} frames ${d.length}  avg ${(d.reduce((a, c) => a + c, 0) / d.length).toFixed(2)} ms  p99 ${d[Math.floor(d.length * 0.99)].toFixed(1)}  worst ${d.at(-1).toFixed(1)}  >25ms: ${d.filter((x) => x > 25).length}  >40ms: ${d.filter((x) => x > 40).length}`);
}
// contention: the matrix pass is the same work every frame (~0.5 ms); a frame where it ran 3x slower than its median
// had the CPU taken by something else on the PC (another program, a build): reported apart, not blamed on the game
for (const [ph, L] of Object.entries(by)) {
  const mx = L.map((r) => r[10]?.[6] ?? 0).sort((a, b) => a - b), mmed = mx[Math.floor(mx.length / 2)] || 0.5;
  const clean = L.filter((r) => (r[10]?.[6] ?? 0) < Math.max(1.5, mmed * 3)), d = clean.map((r) => r[1]).sort((a, b) => a - b), c = clean.map((r) => r[9]).sort((a, b) => a - b);
  console.log(`${ph.padEnd(6)} CLEAN ${clean.length}/${L.length} frames: frame p99 ${d[Math.floor(d.length * 0.99)]?.toFixed(1)} worst ${d.at(-1)?.toFixed(1)} >16.7: ${d.filter((x) => x > 16.7).length} >25: ${d.filter((x) => x > 25).length} | game JS p95 ${c[Math.floor(c.length * 0.95)]?.toFixed(1)} p99 ${c[Math.floor(c.length * 0.99)]?.toFixed(1)} >12.5: ${c.filter((x) => x > 12.5).length} >16: ${c.filter((x) => x > 16).length}`);
}
const PH = ['game', 'phys', 'after', 'plants', 'landm', 'hud', 'matrix', 'mirror', 'render'];
for (const [ph, L] of Object.entries(by)) {
  const cols = PH.map((_, k) => L.map((r) => r[10]?.[k] ?? 0).sort((a, b) => a - b));
  console.log(`${ph.padEnd(6)} phase ms median/p95/max: ` + PH.map((n, k) => `${n} ${cols[k][Math.floor(cols[k].length / 2)].toFixed(1)}/${cols[k][Math.floor(cols[k].length * 0.95)].toFixed(1)}/${cols[k].at(-1).toFixed(0)}`).join('  '));
}
const worst = rows.filter((r) => r[1] > (process.env.UNCAPPED ? 14 : 25) || r[9] > 14).sort((a, c) => c[1] - a[1]).slice(0, +(process.env.WORST || 15));
console.log('worst frames [t, ms, +programs, +textures, +geometries, heapMB delta, phase, state, km/h, game JS ms]:');
for (const w of worst) console.log('  ', JSON.stringify(w));
console.log('shaders compiled during play:', JSON.stringify(R.newProgs, null, 0));
console.log('long tasks (>50 ms):', JSON.stringify(R.long.slice(0, 20)));

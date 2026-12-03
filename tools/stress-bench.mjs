// Worst-case stress at the praça: rain on, the whole crowd panicking, automatic gunfire (muzzle flash, sparks, dust,
// bullet holes), people shot into ragdolls. Frame times idle vs chaos + a CPU profile of the chaos (top self time).
// Usage: node tools/stress-bench.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(6000);
await p.evaluate(async () => {
  // the busiest spot: the walker with the most others within 35 m; camera looks at that crowd
  const v = window.__vila, L = v.peds.list; let best = L[0], bn = -1;
  for (const a of L) { let n = 0; for (const c of L) if (a.pos.distanceTo(c.pos) < 35) n++; if (n > bn) { bn = n; best = a; } }
  const P = best.pos.clone(); P.x += 6; P.y = v.terrain.heightAt(P.x, P.z) + 1;
  v.player.spawnAt(P, 0); v.view([P.x + 10, P.y + 2.5, P.z + 10], [best.pos.x, best.pos.y, best.pos.z], 62);
  window.__crowd = bn;
  await new Promise((r) => setTimeout(r, 4000));
  window.__stress = { P: window.__vila.peds.list.length ? P : P };
});
const sample = (ms, chaos) => p.evaluate(([ms, chaos]) => new Promise((res) => {
  const v = window.__vila, T = v.renderer.info, P = window.__stress.P, V = P.constructor;
  const ts = []; let last = performance.now(); const t0 = last; let k = -1, shots = 0;
  const f = () => {
    const n = performance.now(); ts.push(n - last); last = n; const t = n - t0;
    if (chaos) {
      const s = Math.floor(t / 100);
      if (s !== k) { k = s;
        if (s % 6 === 0) { v.peds.panic(P, 80); v.peds.alarm(P, 80, undefined, false); }
        // automatic fire: flash + 3 impacts per 100 ms on the ground / walls around the praça
        const dir = new V(Math.random() - 0.5, -0.2, -1).normalize();
        v.wfx.muzzleFlash(P.clone().setY(P.y + 0.4), dir);
        for (let j = 0; j < 3; j++) v.wfx.impact({ point: new V(P.x + (Math.random() - 0.5) * 20, P.y - 0.9, P.z - 5 - Math.random() * 15), normal: new V(0, 1, 0), kind: Math.random() < 0.3 ? 'ped' : 'world' }, dir);
        // every 400 ms shoot someone in view into a ragdoll
        if (s % 4 === 0) { const ps = v.peds.peds ?? v.peds.list ?? []; for (let i = 0; i < ps.length; i++) { const q = ps[(i + shots * 7) % ps.length]; if (q && q.pos && q.pos.distanceTo(P) < 30 && !(q.down > 0)) { try { v.peds.shoot((i + shots * 7) % ps.length, q.pos.clone().sub(P).normalize(), q.pos.clone().setY(q.pos.y + 1.2)); } catch {} shots++; break; } } }
      }
    }
    if (t < ms) requestAnimationFrame(f);
    else { const N = ts.length; const s2 = [...ts].sort((a, c) => a - c);
      const vis = v.peds.group.children.filter((c) => c.visible).length;
      res({ vis, crowd: window.__crowd, avg: +(ts.reduce((a, x) => a + x, 0) / N).toFixed(2), p95: +s2[Math.floor(N * 0.95)].toFixed(1), max: +s2[N - 1].toFixed(0), over33: ts.filter((x) => x > 33).length, n: N, calls: T.render.calls, shots }); }
  };
  requestAnimationFrame(f);
}), [ms, chaos]);
const idle = await sample(4000, false);
await p.evaluate(() => { const v = window.__vila; if (!v.rain.raining) v.rain.toggle(); v.rain.soak(1); });
await p.waitForTimeout(2500);
const rain = await sample(4000, false);
const cdp = await p.context().newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
const chaos = await sample(8000, true);
const { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map();
profile.samples.forEach((id, i) => { const cf = byId.get(id).callFrame, d = (profile.timeDeltas[i] ?? 0) / 1000; const key = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber}`; self.set(key, (self.get(key) ?? 0) + d); });
console.log(JSON.stringify({ idle, rain, chaos }));
console.log('chaos CPU, ms per frame (self):');
for (const [k, v] of [...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 25)) console.log('  ' + (v / chaos.n).toFixed(3), k);
console.log('errors:', errors.length ? errors.slice(0, 5).join('\n') : 'none');
await b.close();

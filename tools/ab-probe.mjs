// A/B cost probe for the FULL game, robust to whatever else the PC is doing: at fixed camera poses it switches one
// thing on/off in alternating 40-frame blocks (many cycles) inside the same page and compares the median game-JS time
// per frame and the median frame interval of the two states. Slow drift and background load hit both halves alike.
// Usage: node tools/ab-probe.mjs [url] [toggle,...]   toggles: matrix mirror shadow velocity ao ssr post
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const which = (process.argv[3] ?? 'matrix,mirror,shadow,velocity,ao').split(',');
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cpu = 0;
  window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); try { cb(t); } finally { window.__cpu += performance.now() - a; } }); });
await p.goto(url); await p.waitForFunction(() => window.__vila && (document.getElementById('loading')?.classList.contains('done') || !document.getElementById('loading')), null, { timeout: 240000 });
await p.waitForTimeout(3000);
const poses = { praca: [[30, 6, 40], [0, 3, 0]], river: [[150, 8, 60], [260, 1, -40]], avenue: [[120, 4, 30], [120, 2, -120]] };
for (const t of which) {
  const res = await p.evaluate(async ([t, poses]) => {
    const V = window.__vila, S = V.scene, R = V.renderer, water = S.getObjectByName ? null : null;
    let w = null; S.traverse((o) => { if (!w && o.userData?.prerender) w = o; });
    const pre = w?.userData.prerender;
    const set = (on) => {   // on = the thing is ON (its normal state); off = removed / changed
      if (t === 'matrix') S.matrixWorldAutoUpdate = !on;          // 'on' = the once-per-frame update (auto off)
      if (t === 'mirror' && w) w.userData.prerender = on ? pre : undefined;
      if (t === 'shadow') R.shadowMap.autoUpdate = on;
      if (t === 'velocity' && V.post?.taa) V.post.taa.enabled = on;
      if (t === 'ao' && V.post) V.post.aoEnabled = on;
      if (t === 'ssr' && V.post?.ssr) V.post.ssr.enabled = on;
      if (t === 'mirrorcull' && w) w.userData.mirrorK = on ? 45 : 0;
      if (t === 'shadowcull' && V.shadowCull) V.shadowCull.on = on;
    };
    const frames = (n) => new Promise((res) => { const cpu = [], fr = []; let last = performance.now(); const f = () => { const now = performance.now(); fr.push(now - last); last = now; cpu.push(window.__cpu); window.__cpu = 0; if (cpu.length < n) requestAnimationFrame(f); else res({ cpu, fr }); }; requestAnimationFrame(f); });
    const out = {};
    for (const [name, [pos, look]] of Object.entries(poses)) {
      V.view(pos, look, 56); await frames(30);
      const A = { cpu: [], fr: [] }, B = { cpu: [], fr: [] };
      for (let c = 0; c < 8; c++) {
        if (t === 'shadowcull') { set(true); await frames(20); }
        set(true); await frames(6); const a = await frames(40); A.cpu.push(...a.cpu.slice(1)); A.fr.push(...a.fr.slice(1));
        set(false); await frames(6); const bb = await frames(40); B.cpu.push(...bb.cpu.slice(1)); B.fr.push(...bb.fr.slice(1));
      }
      set(true);
      const med = (x) => { const s = [...x].sort((p, q) => p - q); return +s[Math.floor(s.length / 2)].toFixed(2); };
      out[name] = { onJS: med(A.cpu), offJS: med(B.cpu), onFrame: med(A.fr), offFrame: med(B.fr) };
    }
    V.debug.cam = null; return out;
  }, [t, poses]).catch((e) => ({ error: e.message }));
  console.log(t.padEnd(9), JSON.stringify(res));
}
await b.close();

// First-panic hitch: fresh page, gunshot-style panic at the praça (reportable: phones, police), then the worst
// frames of the next 8 s with what each cost (peds / render / physics / programs compiled).
// URL=http://localhost:5417/ node tools/perf-panic-hitch.mjs
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(process.env.URL ?? 'http://localhost:5417/');
await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.waitForTimeout(8000);
console.log(JSON.stringify(await p.evaluate(async () => {
  const v = window.__vila; const wait = (t) => new Promise((r) => setTimeout(r, t)); const R = v.renderer;
  let pc = 0, rc = 0, sc = 0;
  const o = v.peds.update.bind(v.peds); v.peds.update = (...a) => { const t = performance.now(); o(...a); pc += performance.now() - t; };
  const orr = v.post.render.bind(v.post); v.post.render = (...a) => { const t = performance.now(); orr(...a); rc += performance.now() - t; };
  const os = v.phys.step.bind(v.phys); v.phys.step = (...a) => { const t = performance.now(); const r = os(...a); sc += performance.now() - t; return r; };
  const P = v.player.position().clone(); P.set(0, v.terrain.heightAt(0, 0) + 1, 0);
  v.player.spawnAt(P, 0); await wait(1500);
  v.view([8, P.y + 1, 14], [-10, P.y, -20], 62); await wait(6000);
  const frames = []; let last = performance.now(); const t0 = last; let prog = R.info.programs.length;
  await new Promise((res) => { const f = () => { const n = performance.now(); const pr = R.info.programs.length;
    frames.push({ t: +(n - t0).toFixed(0), ms: +(n - last).toFixed(1), peds: +pc.toFixed(1), render: +rc.toFixed(1), phys: +sc.toFixed(1), newProg: pr - prog });
    prog = pr; pc = rc = sc = 0; last = n; if (n - t0 < 9000) requestAnimationFrame(f); else res(); };
    setTimeout(() => { const s = performance.now(); v.peds.panic(P, 80); v.peds.alarm(P, 80); frames.push({ t: +(s - t0).toFixed(0), panicCall: +(performance.now() - s).toFixed(1) }); }, 1000);
    requestAnimationFrame(f); });
  const pre = frames.filter((f) => f.ms && f.t < 1000), post = frames.filter((f) => f.ms && f.t >= 1000);
  const avg = (a) => +(a.reduce((s, f) => s + f.ms, 0) / a.length).toFixed(2);
  return { before: avg(pre), after: avg(post), worst: [...post].sort((a, c) => c.ms - a.ms).slice(0, 8), panicCall: frames.find((f) => f.panicCall !== undefined), wanted: v.police?.wanted ?? v.game?.wanted };
})));
await b.close();

// Town-facing perf probe (dusk, on foot): per pose frame time, draw calls/tris, CPU ms per system (wrapped
// update methods) and GPU ms per composer pass (EXT_disjoint_timer_query_webgl2), then system toggles.
// URL=http://localhost:5417/ node tools/perf-town.mjs [label] [--toggles] [--shots]
import { chromium } from 'playwright';
import fs from 'node:fs';
const label = process.argv[2] ?? 'run';
const toggles = process.argv.includes('--toggles'), shots = process.argv.includes('--shots');
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.error('pageerror', e.message));
await p.goto(process.env.URL ?? 'http://localhost:5417/');
await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.waitForTimeout(8000);
// Poses: [player x,z], camera pos, look. Eye ~1.7 m above ground (y filled in page from terrain).
const POSES = {
  promenade: [[205, 30], [206, 1.7, 34], [175, 1.2, -60]],   // Diogo's slow view: along the calçada, town on the left
  river:     [[205, 30], [206, 1.7, 34], [400, 0, 20]],      // same spot, facing the Guadiana
  praca:     [[10, 20], [12, 1.7, 30], [-10, 2, -30]],
  grid:      [[-60, -20], [-60, 1.7, -20], [-60, 2, -90]],
  outer:     [[-250, 150], [-250, 1.7, 150], [-150, 2, 80]],
  marina:    [[180, -180], [185, 1.7, -175], [100, 2, -230]],
};
const res = await p.evaluate(async ({ POSES, toggles }) => {
  const v = window.__vila, R = v.renderer, gl = R.getContext();
  const wait = (t) => new Promise((r) => setTimeout(r, t));
  await v.setSky(5); await wait(1500);   // dusk ('Anoitecer')
  // ---- CPU wrappers ----
  const cpu = {};
  const wrap = (name, obj, fn = 'update') => { if (!obj || typeof obj[fn] !== 'function') return; const o = obj[fn].bind(obj); cpu[name] = 0;
    obj[fn] = (...a) => { const t = performance.now(); const r = o(...a); cpu[name] += performance.now() - t; return r; }; };
  wrap('peds', v.peds); wrap('traffic', v.traffic); wrap('trees', v.trees); wrap('life', v.life); wrap('lamps', v.lamps);
  wrap('signs', v.signs); wrap('landmarks', v.landmarks); wrap('grass', v.grass); wrap('shrubs', v.shrubs); wrap('ponta', v.ponta);
  wrap('vegInteract', v.vegInteract); wrap('player', v.player); wrap('footCam', v.footCam); wrap('hud', v.hud); wrap('police', v.police);
  wrap('rain', v.rain); wrap('relief', v.world?.relief); wrap('physStep', v.phys, 'step');
  wrap('postRender', v.post, 'render');
  // ---- GPU per composer pass ----
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpu = {}, pending = [];
  if (ext) for (const [i, pass] of v.post.composer.passes.entries()) {
    const name = (pass.constructor.name || 'pass') + i; const o = pass.render.bind(pass); gpu[name] = [0, 0];
    pass.render = (...a) => { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); try { return o(...a); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push([name, q]); } };
  }
  const poll = () => { for (let i = pending.length - 1; i >= 0; i--) { const [n, q] = pending[i];
    if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { gpu[n][0] += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gpu[n][1]++; } gl.deleteQuery(q); pending.splice(i, 1); } } };
  const sample = (ms) => new Promise((res) => { for (const k in cpu) cpu[k] = 0; for (const k in gpu) gpu[k] = [0, 0];
    const ts = []; let last = performance.now(); const t0 = last; let calls = 0, tris = 0;
    const f = () => { const n = performance.now(); ts.push(n - last); last = n; calls += R.info.render.calls; tris += R.info.render.triangles; if (ext) poll();
      if (n - t0 < ms) requestAnimationFrame(f); else { const N = ts.length; ts.sort((a, c) => a - c);
        const c = {}; for (const k in cpu) if (cpu[k] / N > 0.05) c[k] = +(cpu[k] / N).toFixed(2);
        const g = {}; for (const k in gpu) if (gpu[k][1]) g[k] = +(gpu[k][0] / gpu[k][1]).toFixed(2);
        res({ avg: +(ts.reduce((a, x) => a + x, 0) / N).toFixed(2), p95: +ts[Math.floor(N * 0.95)].toFixed(1), calls: Math.round(calls / N), ktris: Math.round(tris / N / 1000), cpu: c, gpu: g }); } };
    requestAnimationFrame(f); });
  const out = { ext: !!ext, programs: 0, poses: {} };
  const goPose = async ([pz, cam, look]) => {
    const y = v.terrain.heightAt(pz[0], pz[1]);
    try { v.player.spawnAt(new v.camera.position.constructor(pz[0], y + 1, pz[1]), 0); } catch { v.goto(pz[0], pz[1]); }
    v.view([cam[0], v.terrain.heightAt(cam[0], cam[2]) + cam[1], cam[2]], [look[0], v.terrain.heightAt(cam[0], cam[2]) + look[1], look[2]], 62);
    await wait(2500);
  };
  for (const [k, pose] of Object.entries(POSES)) {
    await goPose(pose);
    const runs = []; for (let i = 0; i < 3; i++) runs.push(await sample(2500));
    out.poses[k] = runs;
  }
  if (toggles) {
    out.toggles = {};
    for (const k of ['promenade', 'river']) {
      await goPose(POSES[k]);
      const t = {}; t.base = (await sample(2500)).avg;
      const tog = async (name, off, on) => { off(); await wait(400); t[name] = +(t.base - (await sample(2000)).avg).toFixed(2); on(); await wait(300); };
      const find = (n) => v.scene.children.filter((o) => o.name === n);
      for (const o of v.scene.children) { if (!o.visible || o.isLight) continue; const n = o.name || o.type;
        await tog('obj:' + n, () => (o.visible = false), () => (o.visible = true)); }
      await tog('sunShadow', () => (v.sky.sun.castShadow = false), () => (v.sky.sun.castShadow = true));
      await tog('post', () => (v.post.directRender = true), () => (v.post.directRender = false));
      const water = find('water')[0];
      if (water) { const ob = water.onBeforeRender; await tog('waterReflection', () => (water.onBeforeRender = () => {}), () => (water.onBeforeRender = ob)); }
      const pr = R.getPixelRatio(); await tog('halfRes', () => { R.setPixelRatio(pr * 0.5); v.post.setSize(innerWidth, innerHeight); }, () => { R.setPixelRatio(pr); v.post.setSize(innerWidth, innerHeight); });
      out.toggles[k] = t;
    }
  }
  out.programs = R.info.programs.length;
  return out;
}, { POSES, toggles });
console.log(JSON.stringify(res, null, 1));
fs.mkdirSync('C:/Users/diogo/projects/vila/data/perf-town', { recursive: true });
fs.writeFileSync(`C:/Users/diogo/projects/vila/data/perf-town/${label}.json`, JSON.stringify(res, null, 1));
if (shots) {
  for (const k of Object.keys(POSES)) {
    await p.evaluate(async ([pose]) => { const v = window.__vila; const [pz, cam, look] = pose;
      v.view([cam[0], v.terrain.heightAt(cam[0], cam[2]) + cam[1], cam[2]], [look[0], v.terrain.heightAt(cam[0], cam[2]) + look[1], look[2]], 62);
      await new Promise((r) => setTimeout(r, 1500)); }, [POSES[k]]);
    await p.screenshot({ path: `C:/Users/diogo/projects/vila/data/perf-town/${label}-${k}.png` });
  }
}
await b.close();

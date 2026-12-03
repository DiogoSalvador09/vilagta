// Per-pass cost at the busiest crowd spot: every renderer.render() in a frame (main, river mirror, AO, post...) with
// its draw calls, triangles and CPU ms, plus shadow-map work. Usage: node tools/pass-probe.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(6000);
console.log(await p.evaluate(async () => {
  const v = window.__vila, L = v.peds.list, r = v.renderer; let best = L[0], bn = -1;
  for (const a of L) { let n = 0; for (const c of L) if (a.pos.distanceTo(c.pos) < 35) n++; if (n > bn) { bn = n; best = a; } }
  const P = best.pos.clone(); P.x += 6; P.y = v.terrain.heightAt(P.x, P.z) + 1;
  v.player.spawnAt(P, 0); v.view([P.x + 10, P.y + 2.5, P.z + 10], [best.pos.x, best.pos.y, best.pos.z], 62);
  await new Promise((res) => setTimeout(res, 4000));
  const stats = new Map(); let frames = 0;
  const orig = r.render.bind(r); r.autoReset = false;
  r.render = (sc, cam) => { const c0 = r.info.render.calls, t0 = r.info.render.triangles, a = performance.now(); orig(sc, cam); const dt = performance.now() - a;
    const rt = r.getRenderTarget(); const key = (sc.overrideMaterial ? 'override:' + sc.overrideMaterial.type : sc.isScene && sc === v.scene ? 'SCENE' : 'other') + ' -> ' + (rt ? rt.width + 'x' + rt.height : 'screen');
    const s = stats.get(key) ?? { n: 0, calls: 0, tris: 0, ms: 0 }; s.n++; s.calls += r.info.render.calls - c0; s.tris += r.info.render.triangles - t0; s.ms += dt; stats.set(key, s); };
  const sm = r.shadowMap, orsm = sm.render.bind(sm); let shMs = 0, shN = 0; sm.render = (...a) => { const t = performance.now(); orsm(...a); shMs += performance.now() - t; shN++; };
  const by = new Map(); const orbd = r.renderBufferDirect.bind(r); let inShadow = false, depth = 0;
  r.renderBufferDirect = (cam, sc, geo, mat, obj, grp) => { let top = obj, path = obj.name; while (top.parent && top.parent !== v.scene) { top = top.parent; } const key = (depth > 1 ? 'mirror: ' : '') + (top.name || top.type) + ' / ' + (obj.name || obj.type) + (obj.isInstancedMesh ? ' [inst ' + obj.count + ']' : '') + (obj.isSkinnedMesh ? ' [skin]' : '');
    const e = by.get(key) ?? { calls: 0, tris: 0 }; e.calls++; const n = geo.index ? geo.index.count : geo.attributes.position.count; e.tris += n / 3 * (obj.isInstancedMesh ? obj.count : 1); by.set(key, e); return orbd(cam, sc, geo, mat, obj, grp); };
  const orender2 = r.render; r.render = (sc, cam) => { depth++; try { return orender2(sc, cam); } finally { depth--; } };
  const opeds = v.peds.update.bind(v.peds); let pedMs = 0; v.peds.update = (...a) => { const t = performance.now(); opeds(...a); pedMs += performance.now() - t; };
  await new Promise((res) => { const t0 = performance.now(); const f = () => { frames++; r.info.reset(); if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  const out = [`crowd ${bn}, people drawn ${v.peds.group.children.filter((c) => c.visible).length}, frames ${frames}`];
  for (const [k, s] of [...stats.entries()].sort((a, c) => c[1].ms - a[1].ms)) out.push(`${(s.ms / frames).toFixed(2)} ms  ${(s.n / frames).toFixed(2)}x/frame  calls ${(s.calls / s.n).toFixed(0)}  tris ${(s.tris / s.n / 1000).toFixed(0)}k  ${k}`);
  const groups = new Map(); for (const [k, e] of by) { const g = k.split(' / ')[0]; const x = groups.get(g) ?? { calls: 0, tris: 0 }; x.calls += e.calls; x.tris += e.tris; groups.set(g, x); }
  out.push('--- by top-level group (per frame, incl. shadow + mirror passes)');
  for (const [g, e] of [...groups.entries()].sort((a, c) => c[1].calls - a[1].calls).slice(0, 22)) out.push(`  calls ${(e.calls / frames).toFixed(0).padStart(4)}  tris ${(e.tris / frames / 1000).toFixed(0).padStart(6)}k  ${g}`);
  out.push('--- top meshes by triangles');
  for (const [k, e] of [...by.entries()].sort((a, c) => c[1].tris - a[1].tris).slice(0, 15)) out.push(`  tris ${(e.tris / frames / 1000).toFixed(0).padStart(6)}k calls ${(e.calls / frames).toFixed(1)}  ${k}`);
  out.push(`shadow map ${(shMs / frames).toFixed(2)} ms/frame (inside SCENE), peds.update ${(pedMs / frames).toFixed(2)} ms`);
  return out.join('\n');
}));
await b.close();

// Hitch hunter: play ~70 s (drive around with turns, then walk and punch), log every frame > 50 ms with what changed
// that frame: new shader programs (compiles), new textures/geometries (uploads), heap jumps (GC), and the scene state.
// Usage: node tools/hitch-hunt.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(3000);
// frame monitor in the page
await p.evaluate(() => {
  const v = window.__vila, r = v.renderer, log = []; let last = performance.now(), prev = null; const t0 = last;
  const counts = () => { const c = {}; for (const g of v.scene.children) { let n = 0; g.traverse(() => n++); c[g.name || g.uuid.slice(0, 4)] = n; } return c; };
  let cPrev = counts();
  window.__diffs = [];
  setInterval(() => { const c = counts(), d = []; for (const k of new Set([...Object.keys(c), ...Object.keys(cPrev)])) if ((c[k] || 0) !== (cPrev[k] || 0)) d.push(k + ':' + ((c[k] || 0) - (cPrev[k] || 0))); if (d.length) window.__diffs.push(((performance.now() - t0) / 1000).toFixed(1) + ' ' + d.join(' ')); cPrev = c; }, 250);
  const snap = () => ({ prog: r.info.programs?.length ?? 0, tex: r.info.memory.textures, geo: r.info.memory.geometries, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 });
  const f = () => {
    const n = performance.now(), dt = n - last; last = n; const s = snap();
    if (dt > 50 && prev) log.push({ t: +((n - t0) / 1000).toFixed(1), ms: Math.round(dt), dProg: s.prog - prev.prog, dTex: s.tex - prev.tex, dGeo: s.geo - prev.geo, dHeap: s.heap - prev.heap, where: window.__phase || '', riding: !!v.riding(), foot: v.player.active, kmh: Math.round(Math.abs(v.car.speed) * 3.6) });
    prev = s; requestAnimationFrame(f);
  };
  const casters0 = new Set(); v.scene.traverseVisible((o) => { if (o.castShadow && o.isMesh) casters0.add(o); });
  window.__newCasters = []; let pc = r.info.programs.length;
  setInterval(() => { const n = r.info.programs.length; if (n === pc) return; pc = n; const out = [];
    v.scene.traverseVisible((o) => { if (o.castShadow && o.isMesh && !casters0.has(o)) { casters0.add(o); let path = o.name || o.type; for (let q = o.parent, i = 0; q && i < 4; q = q.parent, i++) path = (q.name || q.type) + '/' + path; const m = Array.isArray(o.material) ? o.material[0] : o.material; out.push(path + ' [' + m.type + ' alphaTest' + m.alphaTest + ' map' + !!m.map + ' skin' + !!o.isSkinnedMesh + ' inst' + !!o.isInstancedMesh + ' cdm' + !!o.customDepthMaterial + ']'); } });
    window.__newCasters.push(((performance.now() - t0) / 1000).toFixed(1) + ': ' + out.slice(0, 6).join(' ; ')); }, 16);
  requestAnimationFrame(f); window.__hitch = log; window.__t0 = t0;
  window.__prog0 = new Set((r.info.programs || []).map((q) => q.cacheKey));
});
const phase = (n) => p.evaluate((n) => { window.__phase = n; }, n);
const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
await phase('enter car'); await p.keyboard.press('KeyF'); await p.waitForTimeout(2500);
await phase('drive'); await hold(['KeyW'], 6000); await hold(['KeyW', 'KeyA'], 2500); await hold(['KeyW'], 5000); await hold(['KeyW', 'KeyD'], 2500); await hold(['KeyW'], 6000);
await phase('brake'); await hold(['KeyS'], 2500);
await phase('drive2'); await hold(['KeyW', 'KeyA'], 3000); await hold(['KeyW'], 7000); await hold(['KeyW', 'Space', 'KeyD'], 2000); await hold(['KeyW'], 5000);
await phase('exit car'); await hold(['KeyS'], 3000); await p.keyboard.press('KeyF'); await p.waitForTimeout(2500);
await phase('walk'); await hold(['KeyW'], 4000); await hold(['KeyW', 'ShiftLeft'], 4000);
await phase('punch'); for (let i = 0; i < 6; i++) { await p.evaluate(() => window.__vila.player.punch()); await p.waitForTimeout(300); }
await phase('walk2'); await hold(['KeyW', 'KeyA'], 3000); await hold(['KeyW', 'ShiftLeft'], 4000);
const out = await p.evaluate(() => ({ log: window.__hitch, secs: ((performance.now() - window.__t0) / 1000).toFixed(0), prog: window.__vila.renderer.info.programs?.length,
  fresh: (() => { const v = window.__vila, r = v.renderer, fresh = (r.info.programs || []).filter((q) => !window.__prog0.has(q.cacheKey));
    const users = new Map(fresh.map((q) => [q, []]));
    v.scene.traverse((o) => { const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of mats) { const pr = r.properties.get(m); const prog = pr && pr.currentProgram; if (prog && users.has(prog)) { let path = o.name || o.type, q = o.parent; for (let i = 0; i < 4 && q; i++, q = q.parent) path = (q.name || q.type) + '/' + path; users.get(prog).push(path + ' [' + m.type + (m.name ? ':' + m.name : '') + ']'); } } });
    const old = (r.info.programs || []).filter((q) => window.__prog0.has(q.cacheKey));
    return fresh.map((q) => { const A = q.cacheKey.split(','); let best = null, bd = 1e9;
      for (const o of old) { const B = o.cacheKey.split(','); if (B.length !== A.length || B[0] !== A[0]) continue; let d = 0; const diffs = []; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { d++; if (diffs.length < 8) diffs.push(i + ':' + B[i].slice(0, 30) + '->' + A[i].slice(0, 30)); } if (d < bd) { bd = d; best = diffs; } }
      return A[0] + ' len' + A.length + ' nearest differs at ' + bd + ' -> ' + (best || []).join(' | '); }); })() }));
console.log(`played ${out.secs} s, ${out.log.length} frames > 50 ms, programs now ${out.prog}`);
for (const h of out.log) console.log(JSON.stringify(h));
console.log('scene changes:', JSON.stringify(await p.evaluate(() => window.__diffs.slice(0, 30))));
console.log('new casters at compile:', JSON.stringify(await p.evaluate(() => window.__newCasters), null, 1));
console.log('programs compiled during play:'); for (const f of out.fresh) console.log('  ' + f);
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

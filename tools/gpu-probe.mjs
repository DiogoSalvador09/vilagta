// GPU cost per frame on the test ground (EXT_disjoint_timer_query_webgl2 around every renderer.render), with parts of
// the scene switched off one at a time, so the expensive part is found by measurement, not by guessing.
// Usage: node tools/gpu-probe.mjs [url] [car]     ('car' = measured from inside the car's chase view)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:5481/test.html', inCar = process.argv.includes('car');
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.car, null, { timeout: 120000 });
await p.waitForTimeout(2000);
if (inCar) { await p.keyboard.down('Digit5'); await p.waitForTimeout(60); await p.keyboard.up('Digit5'); await p.waitForTimeout(1500); }
const ok = await p.evaluate(() => {
  const T = window.__test; let r = null; T.scene.onBeforeRender = (x) => { r = x; };
  return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!ext) return res('no timer query');
    window.__gpu = { gl, ext, q: [], ms: [] };
    const orig = r.render.bind(r);
    r.render = (s, c) => { const G = window.__gpu; const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); orig(s, c); gl.endQuery(ext.TIME_ELAPSED_EXT); G.q.push(q);
      G.q = G.q.filter((qq) => { if (gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE)) { G.ms.push(gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(qq); return false; } return true; }); };
    window.__r = r; res('ok ' + r.getPixelRatio() + 'x ' + r.domElement.width + 'x' + r.domElement.height);
  })));
});
console.log('timer:', ok);
const measure = async (label, setup, undo) => {
  if (setup) await p.evaluate(setup); await p.waitForTimeout(700);
  await p.evaluate(() => { window.__gpu.ms = []; }); await p.waitForTimeout(1500);
  const ms = await p.evaluate(() => window.__gpu.ms.slice().sort((a, b) => a - b));
  const med = ms[ms.length >> 1] ?? 0;
  const info = await p.evaluate(() => `${window.__r.info.render.calls} calls ${(window.__r.info.render.triangles / 1000).toFixed(0)}k tris`);
  console.log(label.padEnd(22), 'GPU median', med.toFixed(2), 'ms  p90', (ms[Math.floor(ms.length * 0.9)] ?? 0).toFixed(2), ' ', info);
  if (undo) await p.evaluate(undo);
};
const hide = (pred) => `(() => { const T = window.__test; window.__hid = []; T.scene.traverse((o) => { if (o.visible && (${pred})(o, T)) { o.visible = false; window.__hid.push(o); } }); })()`;
const unhide = `(() => { for (const o of window.__hid) o.visible = true; })()`;
await measure('baseline');
await measure('no shadows', '(() => { window.__r.shadowMap.enabled = false; window.__test.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => m.needsUpdate = true); }); })()', '(() => { window.__r.shadowMap.enabled = true; window.__test.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => m.needsUpdate = true); }); })()');
await measure('no transmission', hide('(o) => o.isMesh && [].concat(o.material).some((m) => m.transmission > 0)'), unhide);
await measure('no car', hide('(o, T) => o === T.car.root'), unhide);
await measure('no bikes', hide('(o, T) => T.bikes.some((b) => b.root === o)'), unhide);
await measure('no player', hide('(o, T) => o === T.player.mesh'), unhide);
await measure('no spot lights', hide('(o) => o.isSpotLight'), unhide);
await measure('no ground/ramps', hide('(o, T) => o.isMesh && o.parent === T.scene && o.geometry?.type === "PlaneGeometry"'), unhide);
await measure('baseline again');
await b.close();

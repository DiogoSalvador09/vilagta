// Ragdoll joint QA on the test ground: knock the player down several ways, record ~3 s frame-exact, and report each
// ball joint's largest swing / twist (deg) from the pose at the hit, plus an mp4 per case (camera follows the pelvis).
// Usage: node tools/rag-twist-qa.mjs <url-to-test.html> <outDir>   (also: elbow = min / max bend, under 0 = backwards)
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5393/test.html', out = process.argv[3] ?? 'data/ragtwist';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 800, height: 520 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 180000 });
await p.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
  const q = []; let t = performance.now();
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } };
  const T = window.__test; if (T.riding) T.leave(T.riding, false);
});
await p.waitForTimeout(400);
await p.evaluate(() => { const T = window.__test; for (let i = 0; i < 600 && (T.offBike || T.riding || !T.player.active); i++) window.__pump(1); window.__pump(30); });
// [name, velocity of the blow, kind]
const cases = [['thrown-fast', [0, 3.5, -16], 'thrown'], ['hit-hard', [9, 1, 0], 'car'], ['shove', [0, 1.5, -4], 'punch']];
for (const [name, vel, kind] of cases) {
  const dir = `${out}/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  await p.evaluate(([vel, kind]) => {
    const T = window.__test, pl = T.player;
    pl.spawnAt(new T.V3(20, 0, 40), Math.PI); window.__pump(30);
    window.__jmax = {};
    pl.knockDown(new T.V3(...vel), true, { kind, lethal: kind !== 'punch' });
    window.__camHook = (cam) => { const r = pl.down?.rag; if (!r) return; const c = r.partPos('pelvis'); cam.position.set(c.x + 4.5, Math.max(1.2, c.y + 1.0), c.z + 1.5); cam.lookAt(c.x, c.y, c.z); cam.fov = 50; cam.updateProjectionMatrix(); };
  }, [vel, kind]);
  for (let k = 0; k < 180; k++) {
    await p.evaluate(() => { window.__pump(1); const r = window.__test.player.down?.rag; if (r?.jointAngles) { const M = window.__jmax; for (const [n, sw, tw] of r.jointAngles()) { const kk = n.replace(/_[lr]$/, ''); M[kk] = [Math.max(M[kk]?.[0] ?? 0, sw), Math.max(M[kk]?.[1] ?? 0, tw)]; } const eb = r.elbowBends?.() ?? []; M.elbow = [Math.min(M.elbow?.[0] ?? 999, ...eb), Math.max(M.elbow?.[1] ?? -999, ...eb)]; } });
    if (k % 2 === 0) await p.screenshot({ path: `${dir}/${String(k / 2).padStart(3, '0')}.png` });
  }
  const m = await p.evaluate(() => window.__jmax);
  console.log(name.padEnd(12), Object.entries(m).map(([k, v]) => `${k} swing ${v[0]} twist ${v[1]}`).join(' | '));
  execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%03d.png -c:v libx264 -pix_fmt yuv420p -crf 24 ${out}/${name}.mp4`);
  execSync(`ffmpeg -y -loglevel error -i ${out}/${name}.mp4 -vf "fps=8,scale=200:-1,tile=12x2" -frames:v 1 -update 1 ${out}/${name}-sheet.jpg`);
  await p.evaluate(() => { const T = window.__test; window.__camHook = null; for (let i = 0; i < 600 && T.player.down; i++) window.__pump(1); });
}
console.log('errors:', errors.length ? errors.slice(0, 5) : 'none');
await b.close();

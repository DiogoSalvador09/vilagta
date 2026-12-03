// Cover QA: (1) 1.2 m from a bench, press Q -> crouched behind it; D -> moves along it; W away -> leaves.
// (2) 1.2 m from a building wall, Q -> stands flush. Side camera; sheets data/cover-<case>.png.
// Usage: node tools/cover-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(9000);   // the crouch clips arrive a few seconds after boot
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
for (const c of ['bench', 'wall']) {
  const ok = await p.evaluate((c) => {
    const v = window.__vila, pl = v.player.position(), V = pl.constructor, R = v.phys.R, W = v.phys.world;
    let at, f;
    if (c === 'bench') {
      const s = v.life.breakables.filter((x) => x.kind === 'bench' && x.collider).sort((a, d) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(d.x - pl.x, d.z - pl.z))[0];
      if (!s) return false;
      f = new V(Math.sin(s.yaw), 0, Math.cos(s.yaw));
      at = new V(s.x, 0, s.z).addScaledVector(f, -1.2);
      const g = v.phys.groundY(at.x, at.z, s.y + 2);
      if (g == null || Math.abs(g - s.y) > 0.3) { f.negate(); at = new V(s.x, 0, s.z).addScaledVector(f, -1.2); }
      at.y = v.phys.groundY(at.x, at.z, s.y + 2) ?? s.y;
    } else {
      // the nearest building wall: rays in 16 directions from the player
      let best = null;
      for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = new V(Math.sin(a), 0, Math.cos(a)); const h = W.castRayAndGetNormal(new R.Ray({ x: pl.x, y: pl.y + 1.6, z: pl.z }, d), 30, true, undefined, undefined, v.player.collider, undefined, (cc) => !cc.parent()); if (h && Math.abs(h.normal.y) < 0.3 && (!best || h.timeOfImpact < best.t)) best = { t: h.timeOfImpact, d }; }
      if (!best) return false;
      f = best.d; at = pl.clone().addScaledVector(f, best.t - 1.2); at.y = v.phys.groundY(at.x, at.z, pl.y + 2) ?? pl.y;
    }
    const hd = Math.atan2(f.x, f.z);
    v.player.spawnAt(at, hd); v.footCam.behind(hd, v.player.camTarget());
    const sx = Math.cos(hd), sz = -Math.sin(hd);
    v.scene.traverse((o) => { if (/tree|veg|green|grass|bush|palm/i.test(o.name)) o.visible = false; });   // QA shots only: nothing in the way
    v.view([at.x - f.x * 3.2 + sx * 2.2, at.y + 2.6, at.z - f.z * 3.2 + sz * 2.2], [at.x + f.x * 0.8, at.y + 0.5, at.z + f.z * 0.8], 50);
    return true;
  }, c);
  if (!ok) { console.log(c, 'no spot'); continue; }
  await p.waitForTimeout(600);
  const dir = `data/cover/${c}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const st = () => p.evaluate(() => { const pl = window.__vila.player, cv = pl.cover, m = pl.mesh.position; return (cv ? `${cv.low ? 'LOW' : 'HIGH'} t${cv.t.toFixed(1)} ph${cv.ph.toFixed(1)}` : 'out') + ` y${m.y.toFixed(2)} n${cv ? cv.n.x.toFixed(2) + ',' + cv.n.z.toFixed(2) : ''}`; });
  const log = []; let k = 0;
  const snap = async () => { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(await st()); };
  await p.keyboard.press('KeyQ');
  for (let i = 0; i < 5; i++) { await snap(); await p.waitForTimeout(120); }
  await p.keyboard.down('KeyD'); for (let i = 0; i < 6; i++) { await snap(); await p.waitForTimeout(150); } await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyA'); for (let i = 0; i < 4; i++) { await snap(); await p.waitForTimeout(150); } await p.keyboard.up('KeyA');
  await p.keyboard.down('KeyS'); for (let i = 0; i < 3; i++) { await snap(); await p.waitForTimeout(150); } await p.keyboard.up('KeyS');
  console.log(c, log.join(' | '));
  execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x3" -frames:v 1 data/cover-${c}.png`);
  await p.evaluate(() => { window.__vila.debug.cam = null; if (window.__vila.player.cover) window.__vila.player.exitCover(); });
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

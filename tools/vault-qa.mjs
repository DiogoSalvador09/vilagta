// Vault / mantle QA: (1) stand 1.4 m from a bench facing it, press Space -> vault; (2) stand 1.2 m beside the car,
// press Space -> climb onto it. Side camera; frames -> data/vault/<case>/NN.png, sheet data/vault-<case>.png.
// Usage: node tools/vault-qa.mjs [url]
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
await p.waitForTimeout(5000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
for (const c of ['bench', 'car']) {
  const ok = await p.evaluate((c) => {
    const v = window.__vila, pl = v.player.position(), V = pl.constructor;
    let at, f;
    if (c === 'bench') {
      const bs = v.life.breakables.filter((s) => s.kind === 'bench' && s.collider).sort((a, d) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(d.x - pl.x, d.z - pl.z));
      const s = bs[0]; if (!s) return null;
      f = new V(Math.sin(s.yaw), 0, Math.cos(s.yaw));   // across the bench (its long side is local x)
      at = new V(s.x, 0, s.z).addScaledVector(f, -1.4);
      // stand on the side with ground (try both)
      const g = v.phys.groundY(at.x, at.z, s.y + 2);
      if (g == null || Math.abs(g - s.y) > 0.3) { f.negate(); at = new V(s.x, 0, s.z).addScaledVector(f, -1.4); }
      at.y = v.phys.groundY(at.x, at.z, s.y + 2) ?? s.y;
    } else {
      const cp = v.car.position, h = v.car.heading;
      f = new V(-Math.cos(h), 0, Math.sin(h));     // from the car's side toward it
      at = cp.clone().addScaledVector(f, -2.1); at.y = v.phys.groundY(at.x, at.z, cp.y + 2) ?? cp.y - 0.5;
    }
    const hd = Math.atan2(f.x, f.z);
    v.player.spawnAt(at, hd);
    const sx = Math.cos(hd), sz = -Math.sin(hd);
    v.view([at.x + f.x * 1.2 + sx * 5.5, at.y + 1.6, at.z + f.z * 1.2 + sz * 5.5], [at.x + f.x * 1.2, at.y + 0.8, at.z + f.z * 1.2], 50);
    return true;
  }, c);
  if (!ok) { console.log(c, 'no spot'); continue; }
  await p.waitForTimeout(700);
  const dir = `data/vault/${c}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const st = () => p.evaluate(() => { const pl = window.__vila.player; const t = pl.trav; return t ? `${t.kind[0]}${(t.t / t.dur).toFixed(2)}` : `y${pl.position().y.toFixed(2)}`; });
  const log = [];
  await p.keyboard.press('Space');
  const t0 = Date.now();
  for (let k = 0; k < 18; k++) { await p.screenshot({ path: `${dir}/${String(k).padStart(2, '0')}.png` }); log.push(await st()); await p.waitForTimeout(Math.max(0, (k + 1) * 90 - (Date.now() - t0))); }
  console.log(c, log.join(' '));
  execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x3" -frames:v 1 data/vault-${c}.png`);
  await p.evaluate(() => { window.__vila.debug.cam = null; });
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

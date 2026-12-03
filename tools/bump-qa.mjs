// Crowd bump QA: stand 3 m ahead of a walker on their line, walk (W) / sprint (Shift+W) into them; log their
// reaction and film from the side. Sheets data/bump-<walk|sprint>.png. Usage: node tools/bump-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(9000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
for (const mode of ['walk', 'sprint']) {
  const ok = await p.evaluate(() => {
    const v = window.__vila, pl = v.player.position();
    const q = v.peds.list.filter((x) => x.down <= 0 && !x.gu && !x.free && !x.fight && x.mesh.visible && x.scared <= 0).sort((a, c) => a.pos.distanceTo(pl) - c.pos.distanceTo(pl))[0];
    if (!q) return false;
    const f = new q.pos.constructor(Math.sin(q.heading), 0, Math.cos(q.heading));
    const at = q.pos.clone().addScaledVector(f, 3.2), h = Math.atan2(-f.x, -f.z);
    v.player.spawnAt(at, h); v.footCam.behind(h, v.player.camTarget());
    const sx = Math.cos(h), sz = -Math.sin(h), mid = q.pos.clone().addScaledVector(f, 1.6);
    v.view([mid.x + sx * 5, mid.y + 1.7, mid.z + sz * 5], [mid.x, mid.y + 0.9, mid.z], 50);
    window.__q = q; return true;
  });
  if (!ok) { console.log(mode, 'no ped'); continue; }
  const dir = `data/bump/${mode}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const st = () => p.evaluate(() => { const q = window.__q, v = window.__vila; return `${q.down > 0 ? 'DOWN' : q.gu ? 'getup' : q.watch > 0 ? 'look' : 'walk'}${q.react ? '/' + q.react.kind : ''} kick${q.kickOff.length().toFixed(2)} pv${Math.hypot(v.player.groundVel.x, v.player.groundVel.z).toFixed(1)}`; });
  const log = []; let k = 0;
  if (mode === 'sprint') await p.keyboard.down('ShiftLeft');
  await p.keyboard.down('KeyW');
  const t0 = Date.now();
  for (let i = 0; i < 18; i++) { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(await st()); if (i === 9) { await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); } await p.waitForTimeout(Math.max(0, (i + 1) * 130 - (Date.now() - t0))); }
  console.log(mode, log.join(' | '));
  execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x3" -frames:v 1 data/bump-${mode}.png`);
  await p.waitForTimeout(3000);
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

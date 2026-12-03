// Fight QA: stand 2.6 m from a walker with a chosen temper, punch in rhythm (lock-on step-in, jab/cross/finisher or
// a rocked fighter answering), film the gameplay camera. Frames -> data/fight/<temper>/NN.png, sheet data/fight-<temper>.png.
// Usage: node tools/fight-qa.mjs [flee|cower|fight] [clicks] [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const temper = process.argv[2] ?? 'fight', clicks = +(process.argv[3] ?? 2), url = process.argv[4] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(9000);   // (the crouch / punch clips arrive a few seconds after boot)
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
const ok = await p.evaluate((temper) => {
  const v = window.__vila, pl = v.player.position();
  const q = v.peds.list.filter((x) => x.down <= 0 && !x.gu && !x.free && x.mesh.visible).sort((a, c) => a.pos.distanceTo(pl) - c.pos.distanceTo(pl))[0];
  if (!q) return false;
  q.temper = temper; q.hurt = 0;
  // stand 2.6 m in front of them (on their walking line, facing them)
  const f = new q.pos.constructor(Math.sin(q.heading), 0, Math.cos(q.heading));
  const at = q.pos.clone().addScaledVector(f, 2.6);
  const h = Math.atan2(-f.x, -f.z);
  v.player.spawnAt(at, h); v.footCam.dist = 2.6; v.footCam.behind(h, v.player.camTarget()); v.footCam.yaw += 1.1;
  q.watch = 6; q.watchAt.copy(at);                    // hold them still for the test (they stop and look)
  window.__qa = q; return true;
}, temper);
if (!ok) { console.log('no ped'); process.exit(1); }
await p.waitForTimeout(600);
const dir = `data/fight/${temper}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const st = () => p.evaluate(() => { const v = window.__vila, q = window.__qa, me = v.player.position();
  return `d${Math.hypot(q.mesh.position.x - me.x, q.mesh.position.z - me.z).toFixed(1)} ${q.down > 0 ? 'DOWN' : q.fight > 0 ? 'fight' + (q.punchT >= 0 ? '*' : '') : q.cower > 0 ? 'cower' : q.stun > 0 ? 'stun' : q.free > 0 ? 'free' : q.watch > 0 ? 'watch' : 'walk'}${q.react ? '/' + q.react.kind : ''} p${v.player.downed ? 'DOWN' : 'ok'}`; });
let k = 0; const log = [];
const snap = async () => { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(await st()); };
const t0 = Date.now();
for (let i = 0; i < 36; i++) {
  if (i === 0) { await p.mouse.move(320, 200); console.log('weapon', await p.evaluate(() => window.__vila.player.weapon)); }
  if (i < clicks * 3 && i % 3 === 0) await p.evaluate(() => window.__vila.player.punch());   // (synthetic mouse events don't reach the game's input headless)
  await snap();
  await p.waitForTimeout(Math.max(0, (i + 1) * 160 - (Date.now() - t0)));
}
console.log(log.join(' | '));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x6" -frames:v 1 data/fight-${temper}.png`);
console.log('errors:', errors.length ? errors.slice(0, 6).join('\n') : 'none');
await b.close();

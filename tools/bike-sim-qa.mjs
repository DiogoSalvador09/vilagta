// QA for the rigid-body bike (?bike=sim): gets on, then throttle / turn / brake / wheelie / crash, logging every
// ~0.1 s: speed, lean, pitch, turn radius, and the deepest point of the hitbox under the ground (clipping);
// chase frames -> data/bikesim/<tag>/NN.png + sheet data/bikesim/<tag>.png.
// Usage: node tools/bike-sim-qa.mjs <tag> [url] [kind: sport|dirt]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const tag = process.argv[2] ?? 'run', url = (process.argv[3] ?? 'http://localhost:5391/') + '?bike=sim', kind = process.argv[4] ?? 'sport';
const dir = `data/bikesim/${tag}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 560, height: 360 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(4000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
// stand beside the bike and get on
await p.evaluate((kind) => {
  const V = window.__vila, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor, h = bk.h;
  window.__bk = bk;
  const L = new T(Math.cos(h), 0, -Math.sin(h)), at = bk.pos.clone().addScaledVector(L, 1.0); at.y = V.terrain.heightAt(at.x, at.z);
  V.player.spawnAt(at, h);
}, kind);
await p.waitForTimeout(500); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const st = () => p.evaluate(() => {
  const V = window.__vila, bk = window.__bk, W = V.phys.world ?? V.phys, R = V.phys.R;
  // deepest hitbox corner under the ground (raycast down from 2 m above each corner, ignoring the bike itself)
  let pen = 0, where = '';
  const cols = [...bk.cols, ...(bk.downed ? bk.discs : [])];
  for (const c of cols) {
    const he = c.halfExtents ? c.halfExtents() : null; const t = c.translation(), r = c.rotation();
    const q = new (V.camera.quaternion.constructor)(r.x, r.y, r.z, r.w), T = bk.pos.constructor;
    const ext = he ? [he.x, he.y, he.z] : [c.radius(), c.halfHeight(), c.radius()];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const v = new T(sx * ext[0], sy * ext[1], sz * ext[2]).applyQuaternion(q).add(new T(t.x, t.y, t.z));
      const hit = W.castRay(new R.Ray({ x: v.x, y: v.y + 2, z: v.z }, { x: 0, y: -1, z: 0 }), 4, true, undefined, undefined, undefined, bk.body, (cc) => !cc.parent() || cc.parent().isFixed());
      if (hit) { const gy = v.y + 2 - hit.timeOfImpact; if (gy - v.y > pen) { pen = gy - v.y; where = c === bk.discs[0] || c === bk.discs[1] ? 'disc' : 'box' + bk.cols.indexOf(c); } }
    }
  }
  const lv = bk.body.linvel(), av = bk.body.angvel();
  const v = Math.hypot(lv.x, lv.z), Rr = Math.abs(av.y) > 0.02 ? v / Math.abs(av.y) : 999;
  return { kmh: +(v * 3.6).toFixed(0), roll: +((bk.roll || 0) * 57.3).toFixed(1), pitch: +((bk.pitch || 0) * 57.3).toFixed(1), R: +Rr.toFixed(1),
    leanNeed: +(Math.atan(v * v / (9.81 * Rr)) * 57.3).toFixed(1), pen: +(pen * 100).toFixed(1), where, air: bk.air, down: !!bk.downed, riding: !!V.riding(), y: +bk.pos.y.toFixed(2) };
});
const log = []; let k = 0;
const film = async (ms, label) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await st(); log.push({ label, ...s }); if (k < 64 && log.length % 2 === 0) await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); await p.waitForTimeout(80); } };
const hold = async (keys, ms, label) => { for (const x of keys) await p.keyboard.down(x); await film(ms, label); for (const x of keys) await p.keyboard.up(x); };
await film(800, 'sit');
await hold(['KeyW'], 2000, 'throttle');
await film(300, 'coast'); await hold(['KeyA'], 2500, 'turnL');
await hold(['KeyW'], 1500, 'straight');
await hold(['KeyS'], 2500, 'brake');
await hold(['KeyW'], 1500, 'go');
await hold(['ShiftLeft', 'KeyW'], 2500, 'wheelie');
await film(1500, 'release');
await hold(['KeyW'], 2500, 'fast');
await hold(['KeyW', 'KeyD', 'KeyS'], 2500, 'crash?');
await film(3000, 'after');
const sum = {};
for (const r of log) { const s = (sum[r.label] ||= { n: 0, kmh: 0, maxRoll: 0, maxPitch: 0, maxPen: 0, where: '', R: [], lean: [] }); s.n++; s.kmh = Math.max(s.kmh, r.kmh); s.maxRoll = Math.max(s.maxRoll, Math.abs(r.roll)); s.maxPitch = Math.max(s.maxPitch, r.pitch); if (r.pen > s.maxPen) { s.maxPen = r.pen; s.where = r.where; } if (r.label === 'turnL' && r.R < 200) { s.R.push(r.R); s.lean.push(`${r.roll}/${r.leanNeed}`); } }
for (const [l, s] of Object.entries(sum)) console.log(l.padEnd(9), `kmh<=${s.kmh} roll<=${s.maxRoll} pitch<=${s.maxPitch} pen<=${s.maxPen}cm ${s.where}`, s.R.length ? `R ${s.R.slice(-4).join(',')} lean/need ${s.lean.slice(-4).join(' ')}` : '');
console.log('down at end:', log.at(-1)?.down, 'riding:', log.at(-1)?.riding);
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=280:-1,tile=8x${Math.ceil(k / 8)}" -frames:v 1 data/bikesim/${tag}.png`);
console.log('errors:', errors.length ? errors.slice(0, 6).join('\n') : 'none');
await b.close();

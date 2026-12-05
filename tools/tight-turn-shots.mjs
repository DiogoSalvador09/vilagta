// Dirt/sport rider in a held full-lock turn (Diogo 5 Dec: 'in really tight turns the leg, arm and torso look weird').
// Flat slab in the sky with tarmac grip; rolls to a speed, then holds W(+/-) and A or D; shots at several moments from
// three views (chase high-left like his screenshot, outside side, front 3/4). Logs legOut / roll / speed per shot.
// Usage: node tools/tight-turn-shots.mjs <url> [dirt|sport] [tag] [kmh] [A|D]  -> data/tight/<tag>_sheet.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2], kind = process.argv[3] ?? 'dirt', tag = process.argv[4] ?? 'now', kmh = +(process.argv[5] ?? 25), key = 'Key' + (process.argv[6] ?? 'A');
mkdirSync('data/tight', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 480 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.evaluate((kind) => { const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(3000, 0.5, 3000).setTranslation(0, 199.5, 0).setFriction(1)); bk.place(new T(0, 200, -1500), 0); V.player.spawnAt(new T(1.0, 200.1, -1500), 0); window.__bk = bk;
  Object.defineProperty(bk, 'gripMul', { get: () => 1, set: () => {}, configurable: true });
  V.setSky?.(0); window.__camMode = null;
  const loop = () => { const m = window.__camMode; if (m) { const bk = window.__bk, q = bk.root.position, f = bk.fwd(), r = { x: f.y, y: -f.x };
      const o = m === 'chase' ? [-f.x * 3.0 - r.x * 1.6, 2.2, -f.y * 3.0 - r.y * 1.6] : m === 'left' ? [-r.x * 3.0, 0.9, -r.y * 3.0] : m === 'right' ? [r.x * 3.0, 0.9, r.y * 3.0] : [f.x * 2.6 - r.x * 1.6, 1.2, f.y * 2.6 - r.y * 1.6];
      V.view([q.x + o[0], q.y + o[1], q.z + o[2]], [q.x, q.y + 0.8, q.z], 42); } requestAnimationFrame(loop); }; loop(); }, kind);
await p.addStyleTag({ content: 'body *{visibility:hidden !important} canvas.__main{visibility:visible !important}' });
await p.evaluate(() => window.__vila.renderer.domElement.classList.add('__main'));
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const views = ['chase', 'left', 'right', 'front'];
const sp = () => p.evaluate(() => window.__bk.speed() * 3.6);
await p.keyboard.down('KeyW'); for (let i = 0; i < 100 && (await sp()) < kmh; i++) await p.waitForTimeout(50); await p.keyboard.up('KeyW');
await p.keyboard.down(key);
const shots = [];
for (const t of [300, 700, 1200, 2000, 3000]) {
  const t0 = Date.now(); while (Date.now() - t0 < (t - (shots.length ? [300, 700, 1200, 2000, 3000][shots.length - 1] : 0))) { const v = await sp(); if (v < kmh - 3) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW'); await p.waitForTimeout(40); }
  await p.keyboard.up('KeyW');
  const info = await p.evaluate(() => { const bk = window.__bk, R = window.__vila.rider?.rd || {}; const P = window.__vila.player.model || window.__vila.player.object || window.__vila.player.root; const B = (n) => { let o = null; (window.__vila.rider?.player?.model || P)?.traverse?.((x) => { if (x.name === n) o = x; }); return o; }; const W = (o) => o ? o.getWorldPosition(new bk.pos.constructor()) : null;
  const sp = W(B('Bip01_Spine')), nk = W(B('Bip01_Neck')), lS = W(B('Bip01_L_UpperArm')), rS = W(B('Bip01_R_UpperArm')), hd = W(B('Bip01_Head')), lH = W(B('Bip01_L_Hand')), rH = W(B('Bip01_R_Hand')), lE = W(B('Bip01_L_Forearm')), rE = W(B('Bip01_R_Forearm')), lF = W(B('Bip01_L_Foot')), rF = W(B('Bip01_R_Foot'));
  const f = bk.fwd(), fw3 = new bk.pos.constructor(f.x, 0, f.y), sd3 = new bk.pos.constructor(f.y, 0, -f.x), q0 = bk.root.position;
  const deg = (r) => +(r * 57.3).toFixed(0);
  const tv = nk && sp ? nk.clone().sub(sp).normalize() : null, sh = lS && rS ? lS.clone().sub(rS) : null;
  const ang = (a, b2, c) => { const u = a.clone().sub(b2).normalize(), v = c.clone().sub(b2).normalize(); return deg(Math.acos(Math.max(-1, Math.min(1, u.dot(v))))); };
  const rel = (p2) => p2 ? [+p2.clone().sub(q0).dot(fw3).toFixed(2), +p2.clone().sub(q0).dot(sd3).toFixed(2), +(p2.y - q0.y).toFixed(2)] : null;
  const dbg = tv ? { bar: deg(bk.barAngle || 0), torsoFwd: deg(Math.atan2(tv.dot(fw3), tv.y)), torsoSide: deg(Math.atan2(tv.dot(sd3), tv.y)), shoulderYaw: deg(Math.atan2(sh.dot(fw3), sh.dot(sd3))), headUp: +(hd.y - q0.y).toFixed(2), elbowL: ang(lS, lE, lH), elbowR: ang(rS, rE, rH), footL: rel(lF), footR: rel(rF), shL: rel(lS), shR: rel(rS), hL: rel(lH), hR: rel(rH), gripL: rel(W(bk.gripL)), gripR: rel(W(bk.gripR)), dL: +lS.distanceTo(lH).toFixed(2), dR: +rS.distanceTo(rH).toFixed(2), upperL: +lS.distanceTo(lE).toFixed(2), foreL: +lE.distanceTo(lH).toFixed(2) } : 'nobones';
  return { reach: globalThis.__reachDbg, dbg, kmh: +(bk.speed() * 3.6).toFixed(0), roll: +((bk.roll || 0) * 57.3).toFixed(0), w: +(bk.w || 0).toFixed(2), legOut: +(R.legOut || 0).toFixed(2), hang: +(R.hang || 0).toFixed(2), stand: +(R.stand || 0).toFixed(2), foot: +(R.foot || 0).toFixed(2) }; });
  for (const v of views) { await p.evaluate((v) => { window.__camMode = v; }, v); await p.waitForTimeout(50); await p.screenshot({ path: `data/tight/${tag}_${t}_${v}.png` }); }
  await p.evaluate(() => { window.__camMode = null; });
  console.log(t + ' ms', JSON.stringify(info)); shots.push(t);
}
await p.keyboard.up(key);
console.log('errors:', errs.length ? errs.slice(0, 3) : 'none'); await b.close();
const files = shots.flatMap((s) => views.map((v) => `data/tight/${tag}_${s}_${v}.png`));
execSync(`ffmpeg -y -loglevel error ${files.map((f) => `-i ${f}`).join(' ')} -filter_complex "${files.map((_, i) => `[${i}:v]scale=320:240[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % views.length) * 320}_${Math.floor(i / views.length) * 240}`).join('|')}" data/tight/${tag}_sheet.png`);
console.log(`data/tight/${tag}_sheet.png`);

// Rider posture contact sheets: on a flat slab 200 m up (the rider against the sky), the bike ridden through each
// state with the camera locked beside / behind / in front of it, a screenshot per state and view.
// Usage: node tools/rider-shots.mjs [sport|dirt] [url] [tag]  -> data/rider/<kind>_<tag>_<state>_<view>.png + sheet
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/', tag = process.argv[4] ?? 'now';
mkdirSync('data/rider', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 480 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.evaluate((kind) => { const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(3000, 0.5, 3000).setTranslation(0, 199.5, 0).setFriction(1)); bk.place(new T(0, 200, -1500), 0); V.player.spawnAt(new T(1.0, 200.1, -1500), 0); window.__bk = bk;
  V.setSky?.(0);
  window.__camMode = null;
  const loop = () => { const m = window.__camMode; if (m) { const bk = window.__bk, q = bk.root.position, f = bk.fwd(), r = { x: f.y, y: -f.x };
      const o = m === 'feet' ? [-r.x * 1.5 + f.x * 0.1, 0.45, -r.y * 1.5 + f.y * 0.1] : m === 'feetR' ? [r.x * 1.5 + f.x * 0.1, 0.45, r.y * 1.5 + f.y * 0.1] : m === 'side' ? [-r.x * 3.2, 0.9, -r.y * 3.2] : m === 'rear' ? [-f.x * 3.6, 1.3, -f.y * 3.6] : m === 'front' ? [f.x * 3.4, 1.1, f.y * 3.4] : [-r.x * 2.4 + f.x * 1.6, 1.1, -r.y * 2.4 + f.y * 1.6];
      V.view([q.x + o[0], q.y + o[1], q.z + o[2]], [q.x, q.y + (m.startsWith('feet') ? 0.4 : 0.75), q.z], 42); } requestAnimationFrame(loop); }; loop(); }, kind);
await p.addStyleTag({ content: 'body *{visibility:hidden !important} canvas.__main{visibility:visible !important}' });
await p.evaluate(() => window.__vila.renderer.domElement.classList.add('__main'));
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const views = (process.env.VIEWS ?? 'side,rear,front').split(',');
const snap = async (state) => { for (const v of views) { await p.evaluate((v) => { window.__camMode = v; }, v); await p.waitForTimeout(60); await p.screenshot({ path: `data/rider/${kind}_${tag}_${state}_${v}.png` }); } await p.evaluate(() => { window.__camMode = null; }); };
const down = (k) => p.keyboard.down(k), up = (k) => p.keyboard.up(k);
const states = [];
// 1 stopped, idling (after a short ride and a stop, the way a rider ends up at a junction)
await down('KeyW'); await p.waitForTimeout(900); await up('KeyW'); await down('KeyS'); await p.waitForTimeout(2500); await up('KeyS'); await p.waitForTimeout(900);
await snap('1stop'); states.push('1stop');
// 2 full throttle (tuck) ~2.5 s, 3 cruise (W released at speed), 4 corner (A held), 5 hard braking
await down('KeyW'); await p.waitForTimeout(2600); await snap('2throttle'); states.push('2throttle');
await up('KeyW'); await p.waitForTimeout(500); await snap('3cruise'); states.push('3cruise');
await down('KeyW'); await down('KeyA'); await p.waitForTimeout(1400); await snap('4corner'); states.push('4corner'); await up('KeyA'); await up('KeyW');
await p.waitForTimeout(900); await down('KeyS'); await p.waitForTimeout(350); await snap('5brake'); states.push('5brake'); await p.waitForTimeout(3000); await up('KeyS');
// 6 slow tight turn (counterweight)
await down('KeyW'); await p.waitForTimeout(700); await up('KeyW'); await down('KeyD'); await p.waitForTimeout(900); await snap('6slowturn'); states.push('6slowturn'); await up('KeyD');
await down('KeyS'); await p.waitForTimeout(2500); await up('KeyS'); await p.waitForTimeout(600);
// 7 wheelie
await down('KeyW'); await p.waitForTimeout(1500); await down('ShiftLeft'); await p.waitForTimeout(1300); await up('ShiftLeft'); await p.waitForTimeout(150); await snap('7wheelie'); states.push('7wheelie'); await up('KeyW');
await p.waitForTimeout(800); await down('KeyS'); await p.waitForTimeout(3500); await up('KeyS'); await p.waitForTimeout(600);
// 8 burnout
await down('KeyS'); await down('KeyW'); await p.waitForTimeout(2200); await snap('8burnout'); states.push('8burnout'); await up('KeyW'); await up('KeyS');
console.log('errors:', errs.length ? errs.slice(0, 3) : 'none');
await b.close();
const files = states.flatMap((s) => views.map((v) => `data/rider/${kind}_${tag}_${s}_${v}.png`));
execSync(`ffmpeg -y -loglevel error ${files.map((f) => `-i ${f}`).join(' ')} -filter_complex "${files.map((_, i) => `[${i}:v]scale=320:240[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % views.length) * 320}_${Math.floor(i / views.length) * 240}`).join('|')}" data/rider/${kind}_${tag}_sheet.png`);
console.log(`data/rider/${kind}_${tag}_sheet.png  (rows: ${states.join(', ')}; columns: ${views.join(', ')})`);

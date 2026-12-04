// Get-on / get-off frame strips: the bike on a slab 200 m up (against the sky), the player standing beside it, F,
// and a screenshot every STEP ms from a fixed camera on the side he gets on (and a 3/4 front view).
// Usage: node tools/mount-shots.mjs [sport|dirt] [url] [tag] [on|off]  -> data/rider/mount_<kind>_<tag>_<view>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/', tag = process.argv[4] ?? 'now', what = process.argv[5] ?? 'on';
const STEP = +(process.env.STEP ?? 120), N = +(process.env.N ?? 18);
mkdirSync('data/rider/mount', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 480, height: 400 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.evaluate((kind) => { const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(3000, 0.5, 3000).setTranslation(0, 199.5, 0).setFriction(1)); bk.place(new T(0, 200, -1500), 0);
  // standing ~1.6 m to the bike's left, a little behind the seat, facing it
  V.player.spawnAt(new T(1.6, 200.05, -1500.3), -Math.PI / 2); window.__bk = bk; window.__cam = null;
  const loop = () => { const m = window.__cam; if (m) { const q = window.__bk.root.position; const o = m === 'side' ? [3.4, 1.0, 0] : m === 'sideR' ? [-3.4, 1.0, 0] : [2.6, 1.3, 2.4]; V.view([q.x + o[0], q.y + o[1], q.z + o[2]], [q.x, q.y + 0.85, q.z], 40); } requestAnimationFrame(loop); }; loop(); }, kind);
await p.addStyleTag({ content: 'body *{visibility:hidden !important} canvas.__main{visibility:visible !important}' });
await p.evaluate(() => window.__vila.renderer.domElement.classList.add('__main'));
await p.waitForTimeout(1200);
if (what === 'off') { await p.keyboard.press('KeyF'); await p.waitForFunction(() => window.__vila.riding() && !window.__vila.rider?.busy, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(800); }
for (const view of (process.env.VIEWS ?? 'side,front3q').split(',')) {
  if (view !== 'side') {   // second view: replay from the start
    await p.evaluate((what) => { const V = window.__vila; if (what === 'on' && V.riding()) { /* get off quick */ } }, what);
  }
}
const views = (process.env.VIEWS ?? 'side,front3q').split(',');
await p.evaluate((v) => { window.__cam = v; }, views[0]);
await p.keyboard.press('KeyF');
const files = [];
for (let i = 0; i < N; i++) { const f = `data/rider/mount/${kind}_${tag}_${what}_${views[0]}_${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f }); files.push(f); await p.waitForTimeout(STEP); }
try { execSync(`ffmpeg -y -loglevel error ${files.map((f) => `-i ${f}`).join(' ')} -filter_complex "${files.map((_, i) => `[${i}:v]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % 6) * 480}_${Math.floor(i / 6) * 400}`).join('|')}" data/rider/mount/${kind}_${tag}_${what}_${views[0]}_sheet.png`); console.log(`data/rider/mount/${kind}_${tag}_${what}_${views[0]}_sheet.png`); } catch (e) { console.log('sheet failed', e.message.slice(0, 200)); }
console.log('errors:', errs.length ? errs.slice(0, 3) : 'none');
await b.close();

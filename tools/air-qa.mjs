// False-takeoff check for the jump physics: ride through town for ~25 s (throttle, steering, braking) and log every
// spell in the air; on flat streets there should be none longer than ~0.15 s. Also screenshots the speedometer
// (gear + revs) on the bike and on foot. Usage: node tools/air-qa.mjs [sport|dirt] [url] -> data/airqa_*.png
import { chromium } from 'playwright';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.screenshot({ path: `data/airqa_foot.png`, clip: { x: 1000, y: 560, width: 280, height: 160 } });
await p.evaluate((kind) => { const V = window.__vila, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor, q = bk.pos; V.player.spawnAt(new T(q.x + 1, q.y + 0.1, q.z), bk.h); window.__bk = bk;
  window.__air = []; let on = null; const f = () => { const t = performance.now() / 1000; if (bk.air && on === null) on = t; if (!bk.air && on !== null) { window.__air.push([+(on).toFixed(2), +(t - on).toFixed(2), Math.round(bk.speed() * 3.6)]); on = null; } requestAnimationFrame(f); }; f(); }, kind);
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const keys = [['KeyW', 3000], ['KeyW+KeyA', 1200], ['KeyW', 2500], ['KeyW+KeyD', 1500], ['KeyW', 3000], ['KeyS', 1500], ['KeyW', 3500], ['KeyW+KeyA', 1000], ['KeyW', 3000]];
let shot = false;
for (const [k, ms] of keys) { const ks = k.split('+'); for (const x of ks) await p.keyboard.down(x); await p.waitForTimeout(ms); if (!shot && k === 'KeyW') { await p.screenshot({ path: `data/airqa_bike_${kind}.png`, clip: { x: 1000, y: 560, width: 280, height: 160 } }); shot = true; } for (const x of ks) await p.keyboard.up(x); }
const r = await p.evaluate(() => ({ air: window.__air, crashed: !!window.__bk.downed, gear: window.__bk.gear, rpm: Math.round(window.__bk.rpm) }));
console.log(JSON.stringify(r)); console.log('air spells > 0.15 s:', r.air.filter((a) => a[1] > 0.15).length, 'errors:', errs.length ? errs.slice(0, 2) : 'none');
await b.close();

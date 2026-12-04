// Burnout QA (docs/MOTORCYCLE_RESEARCH.md §2): on a flat slab, W+S at a standstill -> rev, clutch dump, rear spin,
// D to rotate it round the front wheel, smoke + marks; then let go of S (keep W) -> launch. Saves frames.
// Usage: node tools/burnout-qa.mjs [sport|dirt] [url]  -> data/burnout/<kind>_NN.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/';
mkdirSync('data/burnout', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
// where the bike is parked at the start (on a street)
await p.evaluate((kind) => { const V = window.__vila, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor, q = bk.pos;
  V.player.spawnAt(new T(q.x + 1.0, q.y + 0.1, q.z), bk.h); window.__bk = bk; }, kind);
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
const st = () => p.evaluate(() => { const bk = window.__bk, V = window.__vila, f = bk.fwd(), L = bk.WB * bk.SC; const pos = bk.body.translation();
  let puffs = 0, marks = 0; V.scene.traverse((o) => { if (o.isInstancedMesh && o.parent?.type === 'Group' && o.parent.children.length >= 2 && o.material?.map) puffs = Math.max(puffs, o.count); });
  return { rpm: Math.round(bk.rpm), burn: !!bk.burnout, spin: +(bk.rearSpin * 3.6).toFixed(0), kmh: +(bk.speed() * 3.6).toFixed(1), h: +(bk.h * 57.3).toFixed(0), fx: +(pos.x + f.x * L / 2).toFixed(2), fz: +(pos.z + f.y * L / 2).toFixed(2), heat: +(bk.tyreHeat || 0).toFixed(2), cut: bk.limCut ? 1 : 0, puffs }; });
const shot = async (n) => p.screenshot({ path: `data/burnout/${kind}_${String(n).padStart(2, '0')}.png` });
const log = []; let n = 0;
await p.keyboard.down('KeyS'); await p.keyboard.down('KeyW');
for (let i = 0; i < 12; i++) { log.push(['hold', await st()]); if (i % 3 === 2) await shot(n++); await p.waitForTimeout(200); }
await p.keyboard.down('KeyD');
for (let i = 0; i < 12; i++) { log.push(['rotate', await st()]); if (i % 3 === 2) await shot(n++); await p.waitForTimeout(200); }
await p.keyboard.up('KeyD'); await p.keyboard.up('KeyS');
for (let i = 0; i < 6; i++) { log.push(['launch', await st()]); if (i % 3 === 2) await shot(n++); await p.waitForTimeout(200); }
await p.keyboard.up('KeyW');
for (const [ph, s] of log) console.log(ph.padEnd(7), JSON.stringify(s));
console.log('errors:', errs.length ? errs.slice(0, 3) : 'none');
await b.close();

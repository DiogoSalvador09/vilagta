// Vault a marina quay railing into the water: walk at it, Space; logs the vault, the fall and the swim, saves a sheet.
// Usage: node tools/rail-vault-qa.mjs <url> <outDir>
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5397/', out = process.argv[3] ?? 'data/railvault';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(8000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector?.('canvas')) el.style.visibility = 'hidden';
  const V = window.__vila, P = V.player, v = P.mesh.position.constructor; P.spawnAt(new v(155.5, -0.4, -250), Math.PI / 2); V.footCam.yaw = Math.PI / 2 + Math.PI; });
await p.waitForTimeout(1500);
const st = () => p.evaluate(() => { const P = window.__vila.player, m = P.mesh.position; return `trav ${P.trav?.kind ?? '-'} swim ${P.swimming} down ${!!P.down} x ${m.x.toFixed(1)} y ${m.y.toFixed(2)}`; });
await p.keyboard.down('KeyW'); await p.waitForTimeout(1300); await p.keyboard.press('Space');
let k = 0;
for (let i = 0; i < 20; i++) { await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${String(k++).padStart(3, '0')}.png` }); if (i % 4 === 0) console.log((i * 0.2).toFixed(1) + 's', await st()); }
await p.keyboard.up('KeyW');
console.log('end', await st(), '| errors:', errors.length ? errors.slice(0, 3) : 'none');
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${out}/%03d.png -vf "scale=320:-1,tile=5x4" -frames:v 1 -update 1 ${out}/sheet.jpg`);
await b.close();

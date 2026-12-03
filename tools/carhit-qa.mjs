// Car vs pedestrian QA: a walker stands in the road 16 m ahead of the car (held still), drive into them at a set
// speed, film from the side at the impact point. Sheet data/carhit-<kmh>.png. Usage: node tools/carhit-qa.mjs [kmh] [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const kmh = +(process.argv[2] ?? 35), url = process.argv[3] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(6000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.keyboard.press('KeyF'); await p.waitForTimeout(1500);
await p.evaluate(() => {
  const v = window.__vila, c = v.car.position.clone(), h = v.car.heading, V = c.constructor;
  v.goto(c.x, c.z, h);
  const f = new V(Math.sin(h), 0, Math.cos(h)), s = new V(Math.cos(h), 0, -Math.sin(h));
  const at = c.clone().addScaledVector(f, 16); at.y = v.terrain.heightAt(at.x, at.z);
  const q = v.peds.list.filter((x) => x.down <= 0 && !x.gu && x.mesh.visible)[0] ?? v.peds.list[0];
  q.free = 0; q.fight = 0; q.cower = 0; q.scared = 0; q.dodgeCool = 99;
  q.pos.copy(at); q.mesh.position.copy(at); q.watch = 30; q.watchAt.copy(c); q.mesh.visible = true;
  window.__q = q;
  v.view([at.x - s.x * 6 + f.x * 1.5, at.y + 3.2, at.z - s.z * 6 + f.z * 1.5], [at.x + f.x * 1.5, at.y + 0.8, at.z + f.z * 1.5], 55);
});
const dir = `data/carhit/${kmh}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
await p.keyboard.down('KeyW');
let k = 0; const log = []; const t0 = Date.now(); let hit = false;
for (let i = 0; i < 60 && k < 30; i++) {
  const s = await p.evaluate((kmh) => { const v = window.__vila, q = window.__q; return { kmh: Math.abs(v.car.speed) * 3.6, d: q.pos.distanceTo(v.car.position), rag: !!q.rag, mode: q.rag ? q.rag.mode[0] : '-', pel: q.rag ? q.rag.pelvis.getWorldPosition(q.pos.clone()).y - q.pos.y : 0 }; }, kmh);
  if (s.kmh > kmh) await p.keyboard.up('KeyW');
  if (s.rag) hit = true;
  if (s.d < 9 || hit) { await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` }); log.push(`${s.kmh.toFixed(0)}kmh ${s.mode} pel${s.pel.toFixed(2)}`); }
  await p.waitForTimeout(hit ? 60 : 40);
}
await p.keyboard.up('KeyW');
console.log(kmh, 'km/h:', log.join(' | '));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x5" -frames:v 1 data/carhit-${kmh}.png`);
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

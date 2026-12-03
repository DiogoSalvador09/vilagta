// Phone QA: nearby walkers take a phone out (filming / calling) toward the player who punches someone;
// side + front close-ups of each holder over time. Frames -> data/film-shots/<n>/NN.png, sheets data/film-shots/sheet-<n>.png
// Usage: node tools/film-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5430/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(10000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
const n = await p.evaluate(() => {
  const v = window.__vila, pl = v.player.position();
  const q = v.peds.list.filter((x) => x.down <= 0 && !x.gu && !x.free && x.mesh.visible && x.bones?.Bip01_R_Hand)
    .sort((a, c) => a.pos.distanceTo(pl) - c.pos.distanceTo(pl)).slice(0, 3);
  let reports = 0; v.peds.onReport = () => reports++; window.__rep = () => reports;
  q.forEach((x, i) => { x.watchAt.copy(pl); v.peds.phoneOut(x, i === 1 ? 2 : 1, v.peds.evReport = 999, false); x.watch = 30; });
  window.__qa = q; return q.length;
});
console.log('holders', n);
const shots = [];
for (let i = 0; i < n; i++) for (const side of ['side', 'front']) shots.push([i, side]);
for (const [i, side] of shots) {
  const dir = `data/film-shots/${i}-${side}`; mkdirSync(dir, { recursive: true });
  for (let k = 0; k < 6; k++) {
    await p.evaluate(([i, side]) => {
      const v = window.__vila, q = window.__qa[i], P = q.mesh.position, h = q.heading;
      const F = [Math.sin(h), Math.cos(h)], R = [-Math.cos(h), Math.sin(h)];
      const o = side === 'side' ? [P.x + R[0] * 1.1 + F[0] * 0.4, P.y + 1.65, P.z + R[1] * 1.1 + F[1] * 0.4] : [P.x + F[0] * 1.3 + R[0] * 0.5, P.y + 1.7, P.z + F[1] * 1.3 + R[1] * 0.5];
      v.view(o, [P.x + F[0] * 0.2, P.y + 1.5, P.z + F[1] * 0.2], 45);
    }, [i, side]);
    await p.waitForTimeout(350);
    await p.screenshot({ path: `${dir}/${String(k).padStart(2, '0')}.png` }); if (k === 0) console.log(i, side, 'phones', await p.evaluate(() => window.__vila.peds.phones?.count));
  }
  execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=3x2" -frames:v 1 data/film-shots/sheet-${i}-${side}.png`);
}
console.log('phones drawn', await p.evaluate(() => window.__vila.peds.phones?.count), 'reports', await p.evaluate(() => window.__rep()));
console.log('errors:', errors.length ? errors.slice(0, 6).join('\n') : 'none');
await b.close();



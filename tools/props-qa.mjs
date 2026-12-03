// Breakables QA: put the car 14 m in front of the café chair (with someone sitting on it) nearest the start, drive
// into it at ~35 km/h, film the chase cam, and report what broke loose and who got knocked over.
// Frames -> data/props/NN.png, sheet data/props.png. Usage: node tools/props-qa.mjs [url]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(6000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
await p.keyboard.press('KeyF'); await p.waitForTimeout(1500);   // into the car
const setup = await p.evaluate(async () => {
  const v = window.__vila, c = v.car.position, V = c.constructor;
  const chairs = v.life.breakables.filter((s) => s.kind === 'chair');
  // a chair someone sits on: move the café pool next to it by driving the seating once from there
  chairs.sort((a, d) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(d.x - c.x, d.z - c.z));
  for (const ch of chairs.slice(0, 80)) {
    // approach along the street: from the chair, back 14 m away from the nearest building side is unknown, so try 8 headings
    for (let k = 0; k < 8; k++) {
      const h = k * Math.PI / 4, f = new V(Math.sin(h), 0, Math.cos(h));
      const start = new V(ch.x, 0, ch.z).addScaledVector(f, -14);
      // clear line (no building) between start and chair, start on the ground
      const R = v.phys.R, W = v.phys.world;
      const gy = v.terrain.heightAt(start.x, start.z);
      const hit = W.castRay(new R.Ray({ x: start.x, y: gy + 0.8, z: start.z }, { x: f.x, y: 0, z: f.z }), 13.5, true, undefined, undefined, undefined, undefined, (cc) => { const bb = cc.parent(); return !bb || bb.isFixed(); });
      if (hit) continue;
      v.goto(start.x, start.z, h);
      window.__chair = ch;
      { const sx = Math.cos(h), sz = -Math.sin(h); const cy = v.terrain.heightAt(ch.x, ch.z); v.view([ch.x + sx * 7 - f.x * 2, cy + 2.2, ch.z + sz * 7 - f.z * 2], [ch.x, cy + 0.5, ch.z], 55); }
      return { chair: [ch.x.toFixed(1), ch.z.toFixed(1)], h: h.toFixed(2) };
    }
  }
  return null;
});
if (!setup) { console.log('no approach found'); process.exit(1); }
await p.waitForTimeout(2500);   // café seats refill around the new spot
const before = await p.evaluate(() => { const v = window.__vila, ch = window.__chair; return v.peds.sitters.filter((st) => st.seat >= 0 && Math.hypot(st.obj.position.x - ch.x, st.obj.position.z - ch.z) < 0.7).length; });
const dir = 'data/props'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
let k = 0;
await p.keyboard.down('KeyW');
const t0 = Date.now();
for (let i = 0; i < 30; i++) {
  const kmh = await p.evaluate(() => Math.abs(window.__vila.car.speed) * 3.6);
  if (kmh > 35) await p.keyboard.up('KeyW');
  await p.screenshot({ path: `${dir}/${String(k++).padStart(2, '0')}.png` });
  await p.waitForTimeout(Math.max(0, (i + 1) * 150 - (Date.now() - t0)));
}
await p.keyboard.up('KeyW');
const res = await p.evaluate(() => { const v = window.__vila, br = v.life.breakables;
  const bk = v.scene.getObjectByName('breakables');
  const ch = window.__chair; const moved = bk ? bk.children.map((o) => +Math.hypot(o.position.x - ch.x, o.position.z - ch.z).toFixed(1)) : [];
  return { moved, looseMeshes: bk ? bk.children.length : -1, sittersDown: v.peds.sitters.filter((st) => st.rag).length, idlersDown: v.peds.idlers.filter((e) => e.rag).length, kmh: +(Math.abs(v.car.speed) * 3.6).toFixed(0) }; });
console.log(JSON.stringify({ setup, sitterOnChair: before, ...res }));
execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x5" -frames:v 1 data/props.png`);
console.log('errors:', errors.length ? errors.slice(0, 6).join('\n') : 'none');
await b.close();

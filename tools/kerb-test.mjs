// Kerb climb probe: puts a bike on the road 4 m from the nearest kerb, rides slowly into it, and screenshots
// the front wheel from the side as it climbs (checks the tyre rides up instead of sinking into the kerb).
import { chromium } from 'playwright';
const BIKE = Number(process.env.BIKE ?? 0);   // which parked bike (0 = red sport, 1 = dirt)
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction(() => window.__vila && window.__vila.bikes?.length, null, { timeout: 120000 });
await p.waitForTimeout(6000);
await p.click('#game');
const setup = await p.evaluate((bi) => {
  const v = window.__vila; const bk = v.bikes[bi]; const c = v.car.position;
  if (bi > 0) { const b0 = v.bikes[0]; b0.place(b0.pos.clone().add(new c.constructor(0, 0, 40)), b0.h); }
  const k = v.scene.getObjectByName('kerbs'); const V = c.constructor;
  let best = null, bd = 1e9; const t = new V();
  k.traverse((m) => { if (!m.isMesh) return; const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i += 7) { t.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > 3 && d < bd) { bd = d; best = t.clone(); } } });
  const dir = new V(best.x - c.x, 0, best.z - c.z).normalize();
  const start = best.clone().addScaledVector(dir, -4); start.y = c.y;
  const h = Math.atan2(dir.x, dir.z);
  bk.place(start, h); v.player.spawnAt(start.clone().add(new V(1.2, 0, 0)), 0);
  return { kerb: best.toArray().map((n) => +n.toFixed(2)), h };
}, BIKE);
await p.waitForTimeout(300);
await p.keyboard.press('KeyF');
await p.waitForTimeout(700);
const shots = [];
for (let i = 0; i < 60; i++) {
  const s = await p.evaluate(() => { const v = window.__vila; const r = v.riding(); return r ? { kmh: Math.abs(r.speed()) * 3.6, compF: r.compF, y: r.root.position.y } : null; });
  if (!s) break;
  if (s.kmh < 7) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW');
  if (i % 6 === 5) {
    await p.evaluate(() => { const v = window.__vila; const r = v.riding(); const q = r.root.position, h = r.h; v.view([q.x + Math.cos(h) * 3.2, q.y + 0.5, q.z - Math.sin(h) * 3.2], [q.x + Math.sin(h) * 0.6, q.y + 0.35, q.z + Math.cos(h) * 0.6], 40); });
    await p.waitForTimeout(40);
    const f = `data/playtest/kerb_${shots.length}.png`; await p.screenshot({ path: f }); shots.push(f);
    await p.evaluate(() => { window.__vila.debug.cam = null; });
  }
  await p.waitForTimeout(60);
}
console.log(JSON.stringify({ setup, shots }));
await b.close();

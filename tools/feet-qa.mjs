// NPC feet QA: for every visible walker, lowest foot bone height above the town surface under it (fixed colliders).
// A sole on the ground puts the ankle ~6-11 cm up. Usage: node tools/feet-qa.mjs [url] [spots]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(6000);
const all = [];
for (const spot of [[124, 68], [0, 0], [-60, -60], [150, 30]]) {
  const r = await p.evaluate(async (s) => {
    const v = window.__vila, V = v.player.position().constructor, R = v.phys.R, W = v.phys.world;
    v.player.spawnAt(new V(s[0], v.terrain.heightAt(s[0], s[1]) + 0.3, s[1]), 0);
    await new Promise((r) => setTimeout(r, 2500));
    const out = [];
    for (const q of v.peds.list) {
      if (!q.mesh.visible || q.down > 0 || q.gu) continue;
      const f = ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => q.mesh.getObjectByName(n)?.getWorldPosition(new V()));
      if (!f[0] || !f[1]) continue;
      const lo = f[0].y < f[1].y ? f[0] : f[1];
      const hit = W.castRay(new R.Ray({ x: lo.x, y: lo.y + 1, z: lo.z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, undefined, undefined, undefined, (c) => { const bb = c.parent(); return !bb || bb.isFixed(); });
      if (hit) out.push(+(lo.y - (lo.y + 1 - hit.timeOfImpact)).toFixed(3));
    }
    return out;
  }, spot);
  all.push(...r);
}
all.sort((a, c) => a - c);
console.log(JSON.stringify({ n: all.length, min: all[0], median: all[Math.floor(all.length / 2)], max: all[all.length - 1], over15cm: all.filter((x) => x > 0.15).length, under2cm: all.filter((x) => x < 0.02).length }));
await b.close();

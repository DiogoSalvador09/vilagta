// Foot IK QA: stand the player along a kerb edge (one foot on the kerb, one on the road), photograph the feet
// from the front, then walk across the kerb and measure the planted foot's gap to the ground under it each frame
// (ankle height minus the ankle's height when standing on flat ground; 0 = on the surface, + floating, - sunk).
// Usage: node tools/foot-qa.mjs [url] [tag]   -> data/foot-<tag>.png
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/', tag = process.argv[3] ?? 'mine';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(4000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });
const feet = () => p.evaluate(() => {
  const v = window.__vila, m = v.player.mesh, R = v.phys.R, W = v.phys.world;
  return ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => { const f = m.getObjectByName(n).getWorldPosition(m.position.clone());
    const hit = W.castRay(new R.Ray({ x: f.x, y: f.y + 0.8, z: f.z }, { x: 0, y: -1, z: 0 }), 2, true, undefined, undefined, undefined, undefined, (c) => { const b = c.parent(); return !b || b.isFixed(); });
    return hit ? f.y - (f.y + 0.8 - hit.timeOfImpact) : null; });
});
// ankle height on flat ground (standing still)
await p.evaluate(() => { const v = window.__vila; v.player.spawnAt(v.player.position(), 0); });
await p.waitForTimeout(1200);
const flat = await feet(); const rest = (flat[0] + flat[1]) / 2;
// find a kerb edge near the player and its direction
const set = await p.evaluate(() => {
  const v = window.__vila, c = v.player.position(), V = c.constructor;
  const k = v.scene.getObjectByName('kerbs'); const pts = []; const t = new V();
  k.traverse((m) => { if (!m.isMesh) return; const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i += 3) { t.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > 4 && d < 60) pts.push(t.clone()); } });
  // the top edge: highest vertices near the nearest point; tangent from a neighbour 1-3 m away at the same height
  pts.sort((a, b2) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b2.x - c.x, b2.z - c.z));
  for (const a of pts) {
    const nb = pts.find((q) => { const d = Math.hypot(q.x - a.x, q.z - a.z); return d > 1 && d < 3 && Math.abs(q.y - a.y) < 0.03; });
    if (!nb) continue;
    const tan = new V(nb.x - a.x, 0, nb.z - a.z).normalize(), nrm = new V(-tan.z, 0, tan.x);
    // which side is higher (pavement)?
    const g = (x, z) => v.phys.groundY(x, z, a.y + 2);
    const up = g(a.x + nrm.x * 0.4, a.z + nrm.z * 0.4), dn = g(a.x - nrm.x * 0.4, a.z - nrm.z * 0.4);
    if (up == null || dn == null || Math.abs(up - dn) < 0.06) continue;
    const toPav = up > dn ? nrm : nrm.clone().negate();
    const h = Math.atan2(tan.x, tan.z);
    const pos = a.clone(); pos.y = Math.max(up, dn);
    v.player.spawnAt(pos, h);
    const f = tan;
    v.view([pos.x + f.x * 2.0 - toPav.x * 0.3, pos.y + 0.55, pos.z + f.z * 2.0 - toPav.z * 0.3], [pos.x, pos.y + 0.35, pos.z], 40);
    window.__k = { pos, toPav, tan, h };
    return { step: +(Math.abs(up - dn)).toFixed(3) };
  }
  return null;
});
if (!set) { console.log('no kerb found'); process.exit(1); }
await p.waitForTimeout(1500);
await p.screenshot({ path: `data/foot-${tag}.png` });
const straddle = await feet();
// walk across the kerb (perpendicular), both ways, sampling the lower (planted) foot
const errs = [];
for (const dirSign of [1, -1]) {
  await p.evaluate((s) => { const v = window.__vila, k = window.__k; const st = k.pos.clone().addScaledVector(k.toPav, -1.6 * s); v.player.spawnAt(st, Math.atan2(k.toPav.x * s, k.toPav.z * s)); v.footCam.behind(Math.atan2(k.toPav.x * s, k.toPav.z * s), v.player.camTarget()); window.__vila.debug.cam = null; }, dirSign);
  await p.waitForTimeout(500);
  await p.keyboard.down('KeyW');
  for (let i = 0; i < 25; i++) { const f = await feet(); if (f[0] != null && f[1] != null) errs.push(Math.min(f[0], f[1]) - rest); await p.waitForTimeout(60); }
  await p.keyboard.up('KeyW');
}
const abs = errs.map(Math.abs);
console.log(tag, JSON.stringify({ kerbStep: set.step, restAnkle: +rest.toFixed(3), straddleGap: straddle.map((x) => +(x - rest).toFixed(3)), walkMeanAbs: +(abs.reduce((a, c) => a + c, 0) / abs.length).toFixed(3), walkWorst: +Math.max(...abs).toFixed(3), sunk: errs.filter((e) => e < -0.03).length, floating: errs.filter((e) => e > 0.04).length, n: errs.length }));
await b.close();

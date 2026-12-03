// Ragdoll QA: knock the nearest visible person down in a given way and film it from the side with a fixed camera.
// Frames -> data/ragqa/<case>/NN.png, then a contact sheet data/ragqa/<case>.png (ffmpeg tile).
// Usage: node tools/rag-qa.mjs [cases comma-separated] [url]
//   cases: punch, carslow, carfast, shotleg, shotchest   (default: all)
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const cases = (process.argv[2] ?? 'punch,carslow,carfast,shotleg,shotchest').split(',');
const url = process.argv[3] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 200)); });
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 120000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(9000);   // (the crouch clip arrives a few seconds after boot)
for (const c of cases) {
  const dir = `data/ragqa/${c}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const ok = await p.evaluate((c) => {
    const v = window.__vila, pl = v.player.position();
    const V = pl.constructor;
    const list = v.peds.list.filter((q) => q.down <= 0 && !q.gu && !q.free && q.mesh.visible && q.pos.distanceTo(pl) < 60).sort((a, d) => a.pos.distanceTo(pl) - d.pos.distanceTo(pl));
    const q = list[0]; if (!q) return null;
    const i = v.peds.list.indexOf(q);
    // freeze their walk: stand still facing +heading, camera from their left side 4.5 m away
    const h = q.heading, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
    const at = q.pos.clone();
    // camera on the road side of the pavement (facades and their relief are on the other side)
    const pts = q.road.pts, i0 = q.seg * 2;
    const cx = pts[i0] + (pts[i0 + 2] - pts[i0]) * q.t, cz = pts[i0 + 1] + (pts[i0 + 3] - pts[i0 + 1]) * q.t;
    let tx = cx - at.x, tz = cz - at.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const cam = [at.x + tx * 4.2 + fx * 1.2, at.y + 1.7, at.z + tz * 4.2 + fz * 1.2];
    window.__qaOff = [cam[0] - at.x, cam[1] - at.y, cam[2] - at.z];
    v.view(cam, [at.x, at.y + 0.6, at.z], 50);
    for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden';
    window.__qaPed = q;
    // the blow comes from behind them (pushes them forward) for car/punch, from the front for shots
    const fwd = new V(fx, 0, fz);
    if (c === 'punch') v.peds.hit(q, fwd.clone().multiplyScalar(-3.2).setY(2.5), { kind: 'punch', lethal: false, at: at.clone().addScaledVector(fwd, 0.15).setY(at.y + 1.5) });
    else if (c === 'carslow') v.peds.hit(q, new V(rx * 5.5, 0, rz * 5.5));
    else if (c === 'carfast') v.peds.hit(q, new V(rx * 14, 0, rz * 14));
    else if (c === 'shotleg') v.peds.shoot(i, fwd.clone().negate(), at.clone().addScaledVector(fwd, 0.1).add(new V(rx * 0.1, 0.45, rz * 0.1)));
    else if (c === 'shotchest') v.peds.shoot(i, fwd.clone().negate(), at.clone().add(new V(rx * 0.12, 1.35, rz * 0.12)));
    return { i, h };
  }, c);
  if (!ok) { console.log(c, 'no ped in view'); continue; }
  const t0 = Date.now(); const log = [];
  for (let k = 0; k < 36; k++) {
    await p.screenshot({ path: `${dir}/${String(k).padStart(2, '0')}.png` });
    log.push(await p.evaluate(() => { const q = window.__qaPed;
      { const v = window.__vila, o = window.__qaOff; const c = q.rag ? q.rag.pelvis.getWorldPosition(q.pos.clone()) : q.pos.clone().setY(q.pos.y + 0.6);
        const cur = v.debug.cam; const look = cur ? cur.look : [c.x, c.y, c.z];
        const L = [look[0] + (c.x - look[0]) * 0.5, look[1] + (c.y - look[1]) * 0.5, look[2] + (c.z - look[2]) * 0.5];
        v.view([L[0] + o[0], q.pos.y + o[1], L[2] + o[2]], L, 50); } const r = q.rag; return r ? `${r.mode[0]}${r.modeT.toFixed(1)} t${r.tone.toFixed(2)} c${r.clear.toFixed(2)}` : q.gu ? (() => { const P = new q.pos.constructor(); let pe, he; q.mesh.traverse((o) => { if (o.name === 'Bip01_Pelvis') pe = o.getWorldPosition(P.clone()); if (o.name === 'Bip01_Head') he = o.getWorldPosition(P.clone()); }); return `gu${q.gu.t.toFixed(1)} v${+q.mesh.visible} pe${(pe.y - q.pos.y).toFixed(2)} he${(he.y - q.pos.y).toFixed(2)} d${pe.distanceTo(q.pos).toFixed(1)}`; })() : q.free > 0 ? 'free' : 'walk'; }));
    await p.waitForTimeout(Math.max(0, (k < 14 ? (k + 1) * 110 : 1540 + (k - 13) * 260) - (Date.now() - t0)));
  }
  console.log(c, ((Date.now() - t0) / 36).toFixed(0) + 'ms/frame', log.join(' | '));
  execSync(`ffmpeg -y -loglevel error -framerate 5 -i ${dir}/%02d.png -vf "scale=320:-1,tile=6x6" -frames:v 1 data/ragqa/${c}.png`);
  await p.evaluate(() => { window.__vila.debug.cam = null; });
  await p.waitForTimeout(800);
}
console.log('errors:', errors.length ? errors.slice(0, 8).join('\n') : 'none');
await b.close();

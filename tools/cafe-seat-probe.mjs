// Café seating probe: for every terrace (seat cluster) put the player near it, then measure every seated NPC's
// hips / knees / feet against its chair and table, and (with --shots) take side / front / 3-4 close-ups.
// Needs a build served on :5413. node tools/cafe-seat-probe.mjs <tag> [--shots] [--only=i,j]
import { chromium } from 'playwright';
import fs from 'fs';
const tag = process.argv[2] || 'x';
const shots = process.argv.includes('--shots');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7).split(',').map(Number) : null;
const OUT = 'C:/Users/diogo/projects/vila/data/cafe-seat';
const NAMES = ['F01', 'F03', 'F11', 'F13', 'F15', 'M01', 'M03', 'M04', 'M05', 'M16'];
const b = await chromium.launch({ args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.goto('http://localhost:5413/'); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(8000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector?.('canvas')) el.style.visibility = 'hidden'; document.querySelectorAll('[class*=minimap],[id*=minimap]').forEach((e) => { e.style.visibility = 'hidden'; }); });
const seats = await p.evaluate(() => window.__vila.peds.seats.map((s, i) => ({ ...s, i })));
const cl = []; const done = new Set();
for (const s of seats) {
  if (done.has(s.i)) continue;
  const c = [s]; done.add(s.i);
  for (let k = 0; k < c.length; k++) for (const t of seats) if (!done.has(t.i) && Math.hypot(t.x - c[k].x, t.z - c[k].z) < 7) { done.add(t.i); c.push(t); }
  cl.push(c);
}
console.log('seats', seats.length, 'terraces', cl.length);
const rows = [];
for (const [ci, c] of cl.entries()) {
  if (only && !only.includes(ci)) continue;
  const cx = c.reduce((a, s) => a + s.x, 0) / c.length, cz = c.reduce((a, s) => a + s.z, 0) / c.length;
  await p.evaluate(([x, y, z]) => { const P = window.__vila.player; const v = P.position().clone(); v.set(x + 3, y + 1, z + 3); P.spawnAt(v); }, [cx, c[0].y, cz]);
  await p.evaluate(([x, y, z]) => window.__vila.view([x + 6, y + 4, z + 6], [x, y, z], 60), [cx, c[0].y, cz]);
  await p.waitForTimeout(3500);
  const m = await p.evaluate(([idx]) => {
    const P = window.__vila.peds, out = [];
    const V = (o) => o.getWorldPosition(o.position.clone());
    P.sitters.forEach((st, k) => {
      if (st.seat < 0 || !idx.includes(st.seat)) return;
      const s = P.seats[st.seat];
      st.obj.updateMatrixWorld(true);
      const g = (n) => st.obj.getObjectByName(n);
      const yaw = s.cyaw ?? s.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
      const loc = (v) => ({ f: +((v.x - s.x) * fx + (v.z - s.z) * fz).toFixed(3), side: +((v.x - s.x) * fz - (v.z - s.z) * fx).toFixed(3), y: +(v.y - s.y).toFixed(3) });
      const th = ['L', 'R'].map((q) => V(g(`Bip01_${q}_Thigh`))), kn = ['L', 'R'].map((q) => V(g(`Bip01_${q}_Calf`))), ft = ['L', 'R'].map((q) => V(g(`Bip01_${q}_Foot`)));
      const hip = th[0].clone().add(th[1]).multiplyScalar(0.5), knee = kn[0].clone().add(kn[1]).multiplyScalar(0.5);
      const tdist = (v) => Math.hypot(v.x - s.tx, v.z - s.tz);
      const d = ((st.obj.rotation.y - yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      out.push({ k, seat: st.seat, model: (k + 7) % 10, hip: loc(hip), knee: loc(knee), footY: +(Math.min(ft[0].y, ft[1].y) - s.y).toFixed(3),
        kneeToTable: +Math.min(...kn.map(tdist)).toFixed(3), chairToTable: +Math.hypot(s.x - s.tx, s.z - s.tz).toFixed(3), yawErr: +d.toFixed(3),
        fit: st.fit && { buttY: st.fit.buttY, soleY: st.fit.soleY, rearZ: st.fit.rearZ, legs: st.fit.legs.length }, lift: +(st.obj.position.y - s.y).toFixed(3), pos: [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)], cyaw: yaw, sh: s.sh ?? null });
    });
    return out;
  }, [c.map((s) => s.i)]);
  for (const r of m) { r.cl = ci; r.name = NAMES[r.model]; rows.push(r); }
  console.log(`T${ci} @(${cx.toFixed(0)},${cz.toFixed(0)}) chairs ${c.length} sitters ${m.length}`);
  if (shots && m.length) {
    for (const r of m.slice(0, 2)) {
      const [x, y, z] = r.pos, a = r.cyaw, fx = Math.sin(a), fz = Math.cos(a), sx = fz, sz = -fx;
      const tgt = [x + fx * 0.15, y + 0.7, z + fz * 0.15];
      const views = { side: [x + sx * 2.0, y + 0.9, z + sz * 2.0], front: [x + fx * 2.3 + sx * 0.4, y + 1.3, z + fz * 2.3 + sz * 0.4], q34: [x + (-fx * 0.6 + sx) * 1.6, y + 1.3, z + (-fz * 0.6 + sz) * 1.6] };
      for (const [vn, pos] of Object.entries(views)) {
        await p.evaluate(([a1, b1]) => window.__vila.view(a1, b1, 55), [pos, tgt]);
        await p.waitForTimeout(700);
        await p.screenshot({ path: `${OUT}/${tag}_T${ci}_k${r.k}_${vn}.png` });
      }
    }
  }
}
fs.writeFileSync(`${OUT}/${tag}_measure.json`, JSON.stringify(rows, null, 1));
const bad = rows.filter((r) => Math.abs(r.hip.f) > 0.12 || r.hip.y < 0.47 || r.hip.y > 0.62 || r.footY < -0.04 || r.footY > 0.12 || Math.abs(r.yawErr) > 0.05);
console.log('measured', rows.length, 'bad', bad.length);
for (const r of rows) console.log(`T${r.cl} k${r.k} ${r.name} hipF ${r.hip.f} side ${r.hip.side} hipY ${r.hip.y} kneeF ${r.knee.f} kneeY ${r.knee.y} footY ${r.footY} knee>tbl ${r.kneeToTable} chair>tbl ${r.chairToTable} yawErr ${r.yawErr} butt ${r.fit ? (r.fit.buttY + r.lift - r.sh).toFixed(3) : '-'} sole ${r.fit ? (r.fit.soleY + r.lift).toFixed(3) : '-'}`);
await b.close();

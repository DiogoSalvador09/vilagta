// Vault / mantle QA, frame-exact: the game loop is driven by hand at 60 Hz (rAF replaced by a pump), so frames
// are the same whatever else the machine is doing. Finds real obstacles in town by probing (benches, low walls,
// kerbs, planters, car bonnets, ledges), sorted into height bands, then for each: approach at a run (or walk),
// Space when the probe sees it, and records frames every 0.1 s game time from a side and a 3/4 view, plus a
// per-frame numeric check: hands vs their edge target, bones inside solid colliders, feet sliding after landing,
// floating at the end.
// Usage: node tools/mantle-qa.mjs <url> <outDir> [caseFilter]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5416/';
const out = process.argv[3] ?? 'data/mantle/after';
const only = process.argv[4] ?? '';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 560, height: 420 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.keyboard.press('Enter').catch(() => {});
await p.click('#game').catch(() => {});
await p.waitForTimeout(6000);
await p.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden';
  window.__vila.trees.group.visible = false;   // crowns hid the body in half the views: this QA is about the body
  const q = []; let t = performance.now();
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } };
});
await p.waitForTimeout(300);
await p.evaluate(() => window.__pump(5));

// ---- find obstacles: probe from points around town in 16 directions ----
const spots = await p.evaluate(() => {
  const v = window.__vila, pl = v.player, V = pl.position().constructor;
  const bins = { v1: [], v2: [], m1: [], m2: [], m3: [] };
  const want = (k, h) => k === 'vault' ? (h < 0.8 ? 'v1' : 'v2') : (h < 1.1 ? 'm1' : h < 1.6 ? 'm2' : 'm3');
  const seeds = [];
  for (const s of v.life.breakables) if (s.collider) seeds.push([s.x, s.z]);
  let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2500; i++) seeds.push([(rnd() - 0.5) * 500, (rnd() - 0.5) * 600]);
  const save = pl.mesh.position.clone(), sp = pl.speed;
  pl.speed = 4;
  for (const [sx, sz] of seeds) {
    for (let r = 0; r < 3; r++) {
      const x = sx + (rnd() - 0.5) * 3, z = sz + (rnd() - 0.5) * 3;
      // street level only (from 60 m the ray lands on roofs): from just above the terrain
      const tg = v.terrain.heightAt(x, z), g = v.phys.groundY(x, z, tg + 1.2); if (g == null || Math.abs(g - tg) > 0.6) continue;
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, F = new V(Math.sin(a), 0, Math.cos(a));
        pl.mesh.position.set(x, g, z);
        const tv = pl.probeTraversal(F.clone());
        if (!tv) continue;
        const h = tv.top - g, bin = want(tv.kind, h);
        const d = tv.dh; const ex = x + F.x * tv.dh, ez = z + F.z * tv.dh;
        if (d < 0.9) continue;
        if (bins[bin].length < 12 && !bins[bin].some((o) => Math.hypot(o.x - x, o.z - z) < 25)) bins[bin].push({ x, z, y: g, a, h: +h.toFixed(2), kind: tv.kind, ex, ez });
      }
    }
  }
  pl.mesh.position.copy(save); pl.speed = sp;
  return bins;
});
for (const [k, l] of Object.entries(spots)) console.log(k, l.length, l.slice(0, 4).map((s) => `${s.kind}${s.h}@${s.x.toFixed(0)},${s.z.toFixed(0)}`).join(' '));

const cases = [];
for (const [k, l] of Object.entries(spots)) for (const s of l.slice(0, 2)) cases.push({ name: `${k}-${cases.filter((c) => c.bin === k).length}`, bin: k, s });
const report = [];
for (const c of cases) {
  if (only && !new RegExp(only).test(c.name)) continue;
  for (const view of ['side', 'q34', ...(/-0$/.test(c.name) ? ['walk'] : [])]) {
    const ok = await p.evaluate(({ s, view, run }) => {
      const v = window.__vila, pl = v.player, V = pl.position().constructor;
      const F = new V(Math.sin(s.a), 0, Math.cos(s.a));
      // back off so it's a real approach: 2.6 m from the start point (run) or 1.6 (walk)
      const back = run ? 2.6 : 1.4;
      const at = new V(s.x, 0, s.z).addScaledVector(F, -back);
      at.y = v.phys.groundY(at.x, at.z, s.y + 3) ?? s.y;
      if (Math.abs(at.y - s.y) > 0.25) { at.set(s.x, s.y, s.z); }
      pl.spawnAt(at, s.a);
      v.footCam.yaw = s.a - Math.PI; window.__yaw = s.a - Math.PI;
      const sx = Math.cos(s.a), sz = -Math.sin(s.a);
      const mid = new V(s.ex, s.y, s.ez).addScaledVector(F, 0.35);
      const fw = view === 'side' ? 0 : -0.7;
      const dist = 3.5 + s.h * 0.5;
      const look = [mid.x, s.y + 0.55 + s.h * 0.55, mid.z];
      // the side with a clear line of sight (rays from the look point; tree crowns have no colliders, so also
      // prefer the side with fewer trees close by)
      let best = null;
      for (const sg of [1, -1]) {
        const side = (view === 'side' ? 1 : 0.7) * sg;
        const cam = [mid.x + (sx * side + F.x * fw) * dist, s.y + 1.1 + s.h * 0.5, mid.z + (sz * side + F.z * fw) * dist];
        const d = [cam[0] - look[0], cam[1] - look[1], cam[2] - look[2]], L = Math.hypot(...d);
        const hit = v.phys.world.castRay(new v.phys.R.Ray({ x: look[0], y: look[1], z: look[2] }, { x: d[0] / L, y: d[1] / L, z: d[2] / L }), L, true, undefined, undefined, pl.collider);
        let trees = 0; const tr = v.trees.trunks; for (let i = 0; i < tr.n; i++) for (const k of [0.25, 0.5, 0.75, 1]) { if (Math.hypot(tr.x[i] - (look[0] + d[0] * k), tr.z[i] - (look[2] + d[2] * k)) < 2.2) { trees++; break; } }
        const score = (hit ? 10 : 0) + trees;
        if (!best || score < best.score) best = { score, cam };
      }
      v.view(best.cam, look, 46);
      window.__log = []; window.__edge = [s.ex, s.ez];
      return true;
    }, { s: c.s, view: view === 'walk' ? 'q34' : view, run: view !== 'walk' });
    if (!ok) continue;
    await p.evaluate(() => window.__pump(20));
    const dir = `${out}/${c.name}-${view}`; mkdirSync(dir, { recursive: true });
    await p.keyboard.down('KeyW'); if (view !== 'walk') await p.keyboard.down('ShiftLeft');
    let near = -1, started = -1, ended = -1, n = 0, frames = 0;
    const log = [];
    for (let k = 0; k < 240; k++) {
      await p.evaluate(() => { window.__vila.footCam.yaw = window.__yaw; });
      const st = await p.evaluate(() => {
        const v = window.__vila, pl = v.player, m = pl.model;
        window.__pump(1);
        const P = (n) => { const o = m.getObjectByName(n); return o ? o.getWorldPosition(new (pl.position().constructor)()) : null; };
        const T = pl.trav;
        const bones = ['Bip01_Pelvis', 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0', 'Bip01_L_Calf', 'Bip01_R_Calf', 'Bip01_L_Hand', 'Bip01_R_Hand', 'Bip01_Head', 'Bip01_Spine2', 'Bip01_L_UpperArm', 'Bip01_R_UpperArm'];
        const pos = {}; for (const b of bones) { const q = P(b); if (q) pos[b] = [q.x, q.y, q.z]; }
        // bones inside fixed colliders (not the player's own)
        const R = v.phys.R, W = v.phys.world, inside = [];
        for (const b of bones) { const q = pos[b]; if (!q) continue; let hit = false; W.intersectionsWithPoint({ x: q[0], y: q[1] + (/Toe|Foot/.test(b) ? 0.04 : 0), z: q[2] }, (col) => { const pb = col.parent(); if (col !== pl.collider && (!pb || pb.isFixed())) { hit = true; return false; } return true; }); if (hit) inside.push(b); }
        const hands = T?.hands ? T.hands.map((h) => ({ w: h.w, d: Math.hypot(pos[`Bip01_${h.side}_Hand`][0] - h.at.x, pos[`Bip01_${h.side}_Hand`][1] - h.at.y, pos[`Bip01_${h.side}_Hand`][2] - h.at.z) })) : null;
        const mp = pl.mesh.position;
        const gh = W.castRay(new R.Ray({ x: mp.x, y: mp.y + 0.5, z: mp.z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, undefined, pl.collider);
        const gy = gh ? mp.y + 0.5 - gh.timeOfImpact : null;
        const yw = window.__yaw + Math.PI, Fd = new (pl.position().constructor)(Math.sin(yw), 0, Math.cos(yw));
        const pr = T ? null : pl.probeTraversal(Fd);
        const ed = Math.hypot(window.__edge[0] - mp.x, window.__edge[1] - mp.z);
        return { trav: T ? `${T.kind}${T.v ?? ''} ${(T.K ? (T.t - T.ta) / T.K.dur : 0).toFixed(2)}` : null, p: T && T.K ? (T.t - T.ta) / T.K.dur : -1, pos, inside, hands, my: pl.mesh.position.y, gy, grounded: pl.grounded, speed: pl.speed, can: !!pr, ed, geo: T ? { S: [T.S.x, T.S.y, T.S.z], F: [T.F.x, T.F.z], dh: T.dh, top: T.top, g: T.g, D: T.D, gE: T.gE } : null };
      });
      log.push(st);
      if (st.trav && started < 0) started = k;
      if (!st.trav && started >= 0 && ended < 0) ended = k;
      if (started < 0 && st.can && st.ed < 1.15 && st.grounded) { await p.keyboard.down('Space'); await p.evaluate(() => window.__pump(1)); await p.keyboard.up('Space'); }
      if (started < 0 && k > 150) break;
      if (near < 0 && st.ed < 2.0) near = k;
      const shoot = near >= 0 && (k - near) % 6 === 0;
      if (started >= 0 && k - started === 0) {
        // frames before the start were not kept: grab the start
      }
      if (shoot && (ended < 0 || k - ended <= 30)) { await p.screenshot({ path: `${dir}/${String(frames).padStart(2, '0')}.png` }); frames++; }
      if (ended >= 0 && k - ended > 30) break;
      n++;
    }
    await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
    // numeric defects (only from one of the two runs: they're identical)
    const issues = [];
    if (started < 0) issues.push('NO TRAVERSAL');
    for (let i = 0; i < log.length; i++) {
      const s = log[i];
      if (s.inside.length) issues.push(`f${i - started} p${s.p.toFixed(2)} inside: ${s.inside.join(',')}`);
      if (s.hands) for (const h of s.hands) if (h.w > 0.9 && h.d > 0.06) issues.push(`f${i - started} p${s.p.toFixed(2)} hand off target ${h.d.toFixed(3)} m`);
    }
    // feet skating: after the end, a foot lower than 6 cm above ground moving > 3 cm per frame horizontally is ok
    // while running; we flag only big pops (> 12 cm/frame) of any bone
    // a bone's step relative to the pelvis, per frame; the plain run before the move sets the bar (a sprinting
    // swing foot already moves ~0.15 m a frame relative to the hips)
    const rel = (i, bn) => { const a = log[i - 1].pos[bn], q = log[i].pos[bn], pa = log[i - 1].pos.Bip01_Pelvis, pq = log[i].pos.Bip01_Pelvis; if (!a || !q) return 0; return bn === 'Bip01_Pelvis' ? 0 : Math.hypot(q[0] - a[0] - (pq[0] - pa[0]), q[1] - a[1] - (pq[1] - pa[1]), q[2] - a[2] - (pq[2] - pa[2])); };
    let base = 0.1; for (let i = Math.max(1, started - 40); i < started - 2; i++) for (const bn of Object.keys(log[i].pos)) if (log[i].p < -0.5) base = Math.max(base, rel(i, bn) * 1.15);
    if (started >= 0) issues.push(`(pop bar ${base.toFixed(2)} m/frame from the run before)`);
    for (let i = Math.max(1, started); started >= 0 && i < log.length; i++) for (const bn of Object.keys(log[i].pos)) {
      const a = log[i - 1].pos[bn], q = log[i].pos[bn]; if (!a || !q) continue;
      const d = bn === 'Bip01_Pelvis' ? Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) - 0.13 : rel(i, bn);
      if (d > (bn === 'Bip01_Pelvis' ? 0 : base)) issues.push(`f${i - started} p${log[i].p.toFixed(2)} POP ${bn} ${d.toFixed(2)} m`);
    }
    const last = log[log.length - 1];
    if (last && last.gy != null && Math.abs(last.my - last.gy) > 0.06) issues.push(`end float ${(last.my - last.gy).toFixed(2)}`);
    const footLow = last ? Math.min(last.pos.Bip01_L_Toe0?.[1] ?? 9, last.pos.Bip01_R_Toe0?.[1] ?? 9) - (last.gy ?? 0) : 0;
    if (footLow > 0.12 || footLow < -0.05) issues.push(`end toes vs ground ${footLow.toFixed(2)}`);
    const line = `${c.name} ${view} ${c.s.kind} h${c.s.h} @${c.s.x.toFixed(1)},${c.s.z.toFixed(1)} frames ${ended - started} (${((ended - started) / 60).toFixed(2)} s) ${issues.length ? '\n   ' + issues.slice(0, 25).join('\n   ') : 'clean'}`;
    console.log(line); report.push(line);
    writeFileSync(`${dir}/log.json`, JSON.stringify(log));
    if (frames) execSync(`ffmpeg -y -loglevel error -i ${dir}/%02d.png -vf "scale=372:-1,drawtext=text='%{frame_num}':x=4:y=4:fontsize=14:fontcolor=yellow:start_number=0,tile=6x${Math.ceil(frames / 6)}" -frames:v 1 ${out}/${c.name}-${view}.png`);
  }
}
writeFileSync(`${out}/report.txt`, report.join('\n'));
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

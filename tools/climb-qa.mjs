// Climb QA on the test ground's climb park (src/testbed.ts): frame-exact (rAF replaced by a 60 Hz pump), for each
// block: run (or walk) at the face, Space ~1 m out, record a frame every 0.1 s game time from the side and 3/4,
// plus numeric checks per frame: which move fired, bones inside solid colliders, hands off their edge target while
// planted, bones popping between frames, floating / toes vs ground at the end. The 3.2 m wall must NOT climb.
// Usage: node tools/climb-qa.mjs <url-to-test.html> <outDir> [caseFilter]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const out = process.argv[3] ?? 'data/climb/now';
const only = process.argv[4] ?? '';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const VIDEO = !!process.env.VIDEO;
const p = await b.newPage({ viewport: VIDEO ? { width: 960, height: 600 } : { width: 560, height: 420 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__test, null, { timeout: 180000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(1500);
await p.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
  const q = []; let t = performance.now();
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } };
  const T = window.__test; if (T.riding) T.leave(T.riding, false);
});
await p.waitForTimeout(400);   // one real frame hands the loop to the pump
await p.waitForTimeout(Number(process.env.SETTLE ?? 8000));   // the game's late clip loaders (crouch, aim: 4-7 s) run on real timers: let them finish first
await p.waitForFunction(() => Object.keys(window.__test.player.climbClips ?? {}).length >= 5, null, { timeout: 30000 }).catch(() => console.log('(no climb clips loaded)'));
await p.evaluate(() => { const T = window.__test; for (let i = 0; i < 600 && (T.offBike || T.riding || !T.player.active); i++) window.__pump(1); window.__pump(30); });   // fully off the bike
// [name, block centre x, top height, expected]  (near faces at z = -12.5, approached along -z)
const cases = [['step0.9', -52, 0.9, 'step'], ['vault1.0', -58, 1.0, 'vault'], ['mantle1.6', -16, 1.6, 'mantle'], ['climb2.2', -22, 2.2, 'climb'], ['climb2.5', -28, 2.5, 'climb'], ['climb2.75', -34, 2.75, 'climb'], ['over2.4', -40, 2.4, 'climbOver'], ['wall3.2', -46, 3.2, null]];
const report = [];
for (const [name, x, h, want] of cases) {
  if (only && !new RegExp(only).test(name)) continue;
  for (const view of process.env.PROF ? ['prof'] : VIDEO ? ['side'] : ['side', 'q34', ...(name === 'climb2.5' ? ['walk'] : [])]) {
    const run = view !== 'walk' && !process.env.WALK;
    await p.evaluate(({ x, run }) => {
      const T = window.__test, pl = T.player;
      pl.spawnAt(new T.V3(x + 1.4, 0, -12.5 + (run ? 4.2 : 2.4)), Math.PI);
      T.footCam.yaw = 0;
      window.__pump(60); pl.spawnAt(new T.V3(x + 1.4, 0, -12.5 + (run ? 4.2 : 2.4)), Math.PI); T.footCam.yaw = 0;   // (the first spawn can land mid get-off)
    }, { x, run });
    await p.evaluate(({ x, h, view }) => {
      const T = window.__test;
      const cx = view === 'side' ? x + 3.4 + h * 0.9 : x + 4.6, cz = view === 'side' ? -11.4 : -8.4;
      window.__camHook = view === 'prof'
        // true profile: from the side, square to the wall face, the walls see-through (set below)
        ? (cam) => { cam.position.set(x + 6.2, 0.6 + h * 0.5, -12.9); cam.lookAt(x + 1.4, 0.6 + h * 0.5, -12.9); cam.fov = 48; cam.updateProjectionMatrix(); }
        : (cam) => { cam.position.set(cx, 1.4 + h * 0.3, cz); cam.lookAt(x + 1.4, 0.9 + h * 0.45, -12.7); cam.fov = 46; cam.updateProjectionMatrix(); };
      // profile: only this obstacle shown (the next ones stood between the camera and him), see-through
      if (view === 'prof') T.scene.traverse((o) => { if (!o.isMesh || o.geometry?.type !== 'BoxGeometry' || o.position.y > 5) return; const near = Math.abs(o.position.x - x) < 2.5 && Math.abs(o.position.z + 13) < 3;
        o.visible = near || Math.abs(o.position.z + 13) > 6; if (near) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.4; o.material.depthWrite = false; } });
      void T;
    }, { x, h, view: view === 'walk' ? 'q34' : view });
    await p.evaluate(() => window.__pump(20));
    const dir = `${out}/${name}-${view}`; mkdirSync(dir, { recursive: true });
    await p.keyboard.down('KeyW'); if (run) await p.keyboard.down('ShiftLeft');
    let started = -1, ended = -1, frames = 0, kind = null, pressed = false;
    const log = [];
    for (let k = 0; k < 700; k++) {
      const st = await p.evaluate(() => {
        const T = window.__test, pl = T.player, m = pl.model;
        T.footCam.yaw = 0;
        window.__pump(1);
        const P = (n) => { const o = m.getObjectByName(n); return o ? o.getWorldPosition(new T.V3()) : null; };
        const Tr = pl.trav;
        const bones = ['Bip01_Pelvis', 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0', 'Bip01_L_Calf', 'Bip01_R_Calf', 'Bip01_L_Hand', 'Bip01_R_Hand', 'Bip01_Head', 'Bip01_Spine2', 'Bip01_L_UpperArm', 'Bip01_R_UpperArm', 'Bip01_L_Forearm', 'Bip01_R_Forearm', 'Bip01_L_Thigh', 'Bip01_R_Thigh', 'Bip01_Spine', 'Bip01_Neck'];
        const pos = {}; for (const bn of bones) { const q = P(bn); if (q) pos[bn] = [q.x, q.y, q.z]; }
        const W = T.phys.world, R = T.phys.R, inside = [];
        // how deep each joint is inside solid scenery (m): 0 outside
        const depth = {};
        for (const bn of bones) { const q = pos[bn]; if (!q) continue; const pt = { x: q[0], y: q[1] + (/Toe|Foot/.test(bn) ? 0.04 : 0), z: q[2] }; let hit = null; W.intersectionsWithPoint(pt, (col) => { const pb = col.parent(); if (col !== pl.collider && (!pb || pb.isFixed())) { hit = col; return false; } return true; });
          if (!hit) continue; inside.push(bn);
          const pr = hit.projectPoint ? hit.projectPoint(pt, false) : null;   // to the collider's surface
          depth[bn] = pr ? Math.hypot(pr.point.x - pt.x, pr.point.y - pt.y, pr.point.z - pt.z) : 0.01; }
        const hands = Tr?.hands ? Tr.hands.map((hh) => ({ w: hh.w, d: Math.hypot(pos[`Bip01_${hh.side}_Hand`][0] - hh.at.x, pos[`Bip01_${hh.side}_Hand`][1] - hh.at.y, pos[`Bip01_${hh.side}_Hand`][2] - hh.at.z) })) : null;
        const mp = pl.mesh.position;
        const gh = W.castRay(new R.Ray({ x: mp.x, y: mp.y + 0.5, z: mp.z }, { x: 0, y: -1, z: 0 }), 4, true, undefined, undefined, pl.collider);
        const can = Tr ? null : pl.probeTraversal(new T.V3(0, 0, -1));
        const bip = m.getObjectByName('Bip01'); const acts = pl.loco.mixer._actions.filter((x) => x.getEffectiveWeight() > 0.01).map((x) => x.getClip().name + ':' + x.getEffectiveWeight().toFixed(2)).join(' '); return { dbg: [m.position.y, bip ? bip.position.y : 0, acts], kind: Tr?.kind ?? null, p: Tr && Tr.K ? (Tr.t - Tr.ta) / Tr.K.dur : -1, dur: Tr?.K?.dur ?? 0, pos, inside, depth, hands, my: mp.y, gy: gh ? mp.y + 0.5 - gh.timeOfImpact : null, grounded: pl.grounded, can: can?.kind ?? null, z: mp.z };
      });
      log.push(st);
      if (st.kind && started < 0) { started = k; kind = st.kind; }
      if (!st.kind && started >= 0 && ended < 0) ended = k;
      const dFace = st.z - -12.5;
      if (!pressed && (st.can || dFace < 0.9) && dFace < (run ? 1.7 : 1.2)) { pressed = true; await p.keyboard.down('Space'); await p.evaluate(() => window.__pump(1)); await p.keyboard.up('Space'); }
      if (dFace < (VIDEO ? 4.0 : 2.6) && k % (VIDEO ? 1 : 6) === 0 && (ended < 0 || k - ended <= 36)) { await p.screenshot({ path: `${dir}/${String(frames).padStart(VIDEO ? 3 : 2, '0')}.png` }); frames++; }
      if (ended >= 0 && k - ended > 36) break;
      if (started < 0 && pressed && k > 200) break;
    }
    await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
    const issues = [];
    { // deepest clipping per joint over the move (cm) and when
      const worst = {};
      log.forEach((s, i) => { if (!s.kind) return; for (const [bn, d] of Object.entries(s.depth || {})) if (!worst[bn] || d > worst[bn][0]) worst[bn] = [d, i - started]; });
      const list = Object.entries(worst).filter(([, v]) => v[0] > 0.03).sort((a, b) => b[1][0] - a[1][0]).map(([bn, v]) => `${bn.replace('Bip01_', '')} ${(v[0] * 100).toFixed(0)}cm@f${v[1]}`);
      if (list.length) issues.push('CLIP ' + list.join(', '));
    }
    if (kind !== want) issues.push(`MOVE ${kind ?? 'none'} (wanted ${want ?? 'none'})`);
    for (let i = 0; i < log.length; i++) {
      const s = log[i]; if (!s.kind) continue;
      if (s.inside.length) issues.push(`f${i - started} p${s.p.toFixed(2)} inside: ${s.inside.join(',')}`);
      if (s.hands) for (const hh of s.hands) if (hh.w > 0.9 && hh.d > 0.06) issues.push(`f${i - started} p${s.p.toFixed(2)} hand off target ${hh.d.toFixed(3)} m`);
    }
    for (let i = Math.max(1, started); started >= 0 && i < log.length; i++) for (const bn of Object.keys(log[i].pos)) {
      const a = log[i - 1].pos[bn], q = log[i].pos[bn], pa = log[i - 1].pos.Bip01_Pelvis, pq = log[i].pos.Bip01_Pelvis; if (!a || !q) continue;
      const d = bn === 'Bip01_Pelvis' ? Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) - 0.13 : Math.hypot(q[0] - a[0] - (pq[0] - pa[0]), q[1] - a[1] - (pq[1] - pa[1]), q[2] - a[2] - (pq[2] - pa[2])) - 0.16;
      if (d > 0) issues.push(`f${i - started} p${log[i].p.toFixed(2)} POP ${bn} +${d.toFixed(2)} m`);
    }
    const last = log[log.length - 1];
    if (started >= 0 && last.gy != null && Math.abs(last.my - last.gy) > 0.06) issues.push(`end float ${(last.my - last.gy).toFixed(2)}`);
    const toes = Math.min(last.pos.Bip01_L_Toe0?.[1] ?? 9, last.pos.Bip01_R_Toe0?.[1] ?? 9) - (last.gy ?? 0);
    if (started >= 0 && (toes > 0.12 || toes < -0.05)) issues.push(`end toes vs ground ${toes.toFixed(2)}`);
    const secs = started >= 0 ? ((ended - started) / 60).toFixed(2) : '-';
    const line = `${name} ${view}: ${kind ?? 'none'} ${secs} s, end y ${last.my.toFixed(2)}${issues.length ? '\n   ' + issues.slice(0, 30).join('\n   ') + (issues.length > 30 ? `\n   ... +${issues.length - 30}` : '') : ' clean'}`;
    console.log(line); report.push(line);
    writeFileSync(`${dir}/log.json`, JSON.stringify(log));
    if (VIDEO && frames) execSync(`ffmpeg -y -loglevel error -framerate 60 -i ${dir}/%03d.png -c:v libx264 -pix_fmt yuv420p -crf 24 -preset slow -movflags +faststart ${out}/${name}.mp4`);
    else if (frames) execSync(`ffmpeg -y -loglevel error -i ${dir}/%02d.png -vf "scale=330:-1,tile=6x${Math.ceil(frames / 6)}" -frames:v 1 ${out}/${name}-${view}.png`);
  }
}
writeFileSync(`${out}/report.txt`, report.join('\n'));
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

// Contact check for the fight moves: each move thrown at a fight-area man (stood still, no swinging back) from a
// few distances / angles, the gap measured at every blow between the striking fist / foot / knee and the nearest
// part of him (head, neck, chest, belly, hips, thighs, shins: bone middles, minus their rough radius). Good contact
// is a gap near 0 (a few cm into him at most).
//   node tools/fight-contact.mjs [url]            CAND / GLB as in tools/fight-reel.mjs add candidate moves
import { chromium } from 'playwright';
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
const flags = (f) => ({ kick: f.includes('kick'), zUp: f.includes('z'), auto: f.includes('auto'), knees: f.includes('knees') });
const cand = (process.env.CAND ?? '').split(',').filter(Boolean).map((s) => { const [name, ...f] = s.split(':'); const c = flags(f); const cnt = f.find((x) => /^x\d$/.test(x));
  return { name, M: { file: 'cand_' + name.replace(/[^A-Za-z0-9_]/g, '_'), speed: c.auto ? 1.1 : 1.3, push: 5, knock: false, aim: 'head', stop: 0.1, range: 'close', kick: c.kick || c.knees, zUp: c.zUp, ...(c.knees ? { limb: 'knees' } : {}), ...(cnt ? { count: Number(cnt[1]) } : {}), ...(c.auto ? { hitT: -1 } : {}) } }; });
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(url);
await p.waitForFunction(() => window.__test?.player?.loco?.act?.Fight_highkick && window.__test.arena?.dummies?.length === 3, null, { timeout: 120000 });
await p.evaluate(() => { const T = window.__test; if (T.riding) T.leave(T.riding, false); T.arena.attacks = false; });
await p.waitForTimeout(1500);
for (const c of cand) { const ok = await p.evaluate(async ({ M, n }) => window.__test.player.addFightMove(M, '/lafan/cand/' + n + '.bvh'), { M: c.M, n: c.name }); if (!ok) errs.push('add failed ' + c.name); }
const clips = await p.evaluate(() => window.__test.player.fightClips);
// every blow: the striking point vs the man's body, recorded the moment the game resolves it
await p.evaluate(() => {
  const T = window.__test, A = T.arena, orig = A.strike.bind(A);
  const parts = [['Bip01_Head', 0.09, 0.08], ['Bip01_Neck', 0.06, 0], ['Bip01_Spine2', 0.13, 0], ['Bip01_Spine', 0.13, 0], ['Bip01_Pelvis', 0.13, 0],
    ['Bip01_L_Thigh', 0.08, 0], ['Bip01_R_Thigh', 0.08, 0], ['Bip01_L_Calf', 0.06, 0], ['Bip01_R_Calf', 0.06, 0]];
  window.__hits = [];
  A.strike = (at, ...rest) => {
    let best = 9, part = '';
    for (const d of A.dummies) for (const [n, r, up] of parts) {
      const o = d.obj.getObjectByName(n); if (!o) continue;
      const q = o.getWorldPosition(new T.V3()); q.y += up;
      // (limb bones: along the bone to its child too)
      const kids = o.children.filter((k) => k.isBone);
      let dist = q.distanceTo(at) - r;
      for (const k of kids) { const e = k.getWorldPosition(new T.V3()), seg = e.clone().sub(q), l2 = seg.lengthSq(); const tt = l2 > 0 ? Math.max(0, Math.min(1, at.clone().sub(q).dot(seg) / l2)) : 0; dist = Math.min(dist, q.clone().addScaledVector(seg, tt).distanceTo(at) - r); }
      if (dist < best) { best = dist; part = n.replace('Bip01_', ''); }
    }
    window.__hits.push({ gap: best, part, y: at.y });
    return orig(at, ...rest);
  };
});
const rows = [];
for (const clip of clips) {
  const gaps = [];
  for (const [dist, ang] of [[2.2, 0], [1.4, 0.5], [3.0, -0.4]]) {
    await p.evaluate(({ dist, ang }) => {
      const T = window.__test, d = T.arena.dummies[0]; T.arena.resetAll();
      const tp = d.obj.position, a = Math.PI + ang;   // (from in front of him, a little to the side)
      const me = new T.V3(tp.x + Math.sin(a) * dist, 0, tp.z + Math.cos(a) * dist);
      T.player.spawnAt(me, Math.atan2(tp.x - me.x, tp.z - me.z) + 0.3);
      window.__hits = [];
    }, { dist, ang });
    await p.waitForTimeout(600);
    const dur = await p.evaluate((c) => { const T = window.__test, d = T.arena.dummies[0]; return T.player.demoMove(c, d.obj.position.clone().setY(T.player.position().y)); }, clip);
    await p.waitForTimeout(dur * 1000 + 400);
    gaps.push(...(await p.evaluate(() => window.__hits)));
  }
  const hits = await p.evaluate((c) => window.__test.player.fightHits(c), clip);
  rows.push(`${clip.padEnd(26)} ${hits ? hits.map((h) => `${h.limb.replace('Bip01_', '')} reach ${h.reach.toFixed(2)} lat ${h.lat.toFixed(2)} y ${h.y.toFixed(2)}`).join(' / ') : 'no contacts'}\n     gaps: ${gaps.map((g) => `${(g.gap * 100).toFixed(0)}cm ${g.part}`).join(', ') || 'NONE'}`);
}
console.log(rows.join('\n'));
console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
await b.close();

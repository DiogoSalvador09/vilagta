// Find strikes in BVH fight mocap (LaFAN1 fight1 / fightAndSports1): a hand or foot thrown out fast, in the fighter's
// own frame (relative to the hips, along the way the hips face). One line per candidate: take, peak time, limb, peak
// speed (m/s), reach forward (m), height of the fist / foot at the peak (m over the floor), and a guess at the move.
// Usage: node tools/bvh-strikes.mjs <file.bvh> [...] [--top N]
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';

const args = process.argv.slice(2), files = args.filter((a) => a.endsWith('.bvh'));
const top = Number((args.find((a) => a.startsWith('--top=')) ?? '--top=60').slice(6));
// --dump=file.json: for the shown candidates, the skeleton (fighter's frame: x across, y up, z forward, metres) at 6
// moments around the hit, for tools/strike-sheet.py to draw as stick figures
const dump = (args.find((a) => a.startsWith('--dump=')) ?? '').slice(7);
// --low: kicks down to 0.12 m over the floor too (calf kicks land at shin height; the default floor of 0.45 m is for
// thigh kicks and up)
const kickFloor = args.includes('--low') ? 0.12 : 0.45;
const JOINTS = ['Hips', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToe', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToe'];
const OFFS = [-0.5, -0.3, -0.15, 0, 0.15, 0.35];
const takes = {};
const pick = (bones, re) => bones.find((b) => re.test(b.name));
const out = [];
for (const f of files) {
  const res = new BVHLoader().parse(readFileSync(f, 'utf8'));
  const bones = res.skeleton.bones, root = bones[0];
  const grp = new THREE.Group(); grp.add(root);
  const mix = new THREE.AnimationMixer(root); mix.clipAction(res.clip).play();
  const B = { LH: pick(bones, /^LeftHand$/), RH: pick(bones, /^RightHand$/), LF: pick(bones, /^LeftFoot$/), RF: pick(bones, /^RightFoot$/), HP: pick(bones, /^Hips$/), LS: pick(bones, /^LeftShoulder$|^LeftArm$/), RS: pick(bones, /^RightShoulder$|^RightArm$/), LT: pick(bones, /^LeftToe/), RT: pick(bones, /^RightToe/) };
  const fps = 30, dur = res.clip.duration, n = Math.floor(dur * fps);
  const S = [], v = new THREE.Vector3();
  const JB = JOINTS.map((nm) => pick(bones, new RegExp('^' + nm + '$')));
  for (let k = 0; k < n; k++) {
    mix.setTime(k / fps); grp.updateMatrixWorld(true);
    const hp = B.HP.getWorldPosition(new THREE.Vector3());
    // facing: perpendicular to the shoulder line (left -> right) on the ground, toward the front
    const ls = B.LS.getWorldPosition(new THREE.Vector3()), rs = B.RS.getWorldPosition(new THREE.Vector3());
    const across = rs.clone().sub(ls).setY(0).normalize(), fwd = new THREE.Vector3(across.z, 0, -across.x);
    const g = (b) => b.getWorldPosition(new THREE.Vector3());
    S.push({ hp, fwd, across, LH: g(B.LH), RH: g(B.RH), LF: g(B.LF), RF: g(B.RF), toe: Math.min(g(B.LT ?? B.LF).y, g(B.RT ?? B.RF).y), J: dump ? JB.map((b) => b ? g(b) : null) : null });
  }
  // scale to metres: standing hip height ~0.95 m over the lower foot
  const floor = [...S.map((s) => s.toe)].sort((a, b) => a - b)[Math.floor(S.length * 0.05)];
  const hipStand = [...S.map((s) => s.hp.y - s.toe)].sort((a, b) => a - b)[Math.floor(S.length * 0.6)];
  const m = 0.95 / hipStand;
  // the facing sign: the hands are mostly in front of the chest in a guard; flip if the guess points backward
  const sgn = Math.sign(S.reduce((a, s) => a + s.LH.clone().add(s.RH).multiplyScalar(0.5).sub(s.hp).dot(s.fwd), 0)) || 1;
  takes[f.replace(/^.*[\/]/, '').replace('.bvh', '')] = { S, m, floor, sgn, n, fps };
  for (const limb of ['LH', 'RH', 'LF', 'RF']) {
    const rel = S.map((s) => { const d = s[limb].clone().sub(s.hp); return { f: d.dot(s.fwd) * sgn * m, y: (s[limb].y - floor) * m, d: d.multiplyScalar(m) }; });
    const sp = rel.map((r, i) => i === 0 ? 0 : r.d.distanceTo(rel[i - 1].d) * fps);
    for (let i = 2; i < n - 2; i++) {
      // a peak of speed, then the limb furthest out within 0.2 s after it
      if (!(sp[i] > sp[i - 1] && sp[i] >= sp[i + 1] && sp[i] > (limb[1] === 'H' ? 4 : 3.5))) continue;
      let j = i, best = rel[i].f; for (let k = i; k < Math.min(n, i + 6); k++) if (rel[k].f > best) { best = rel[k].f; j = k; }
      const hand = limb[1] === 'H';
      if (hand ? best < 0.45 : (best < 0.35 || rel[j].y < kickFloor)) continue;
      const y = rel[j].y;
      const kind = hand ? (y > 1.35 ? 'head punch' : y > 0.95 ? 'body punch' : 'low punch') : (y > 1.2 ? 'high kick' : y > 0.7 ? 'mid kick / knee' : y > 0.45 ? 'low kick' : 'calf kick');
      out.push({ f: f.replace(/^.*[\\/]/, '').replace('.bvh', ''), t: j / fps, limb, sp: sp[i], reach: best, y, kind });
    }
  }
}
// one per 0.6 s window (the fastest), then the top N
out.sort((a, b) => b.sp - a.sp);
const kept = [];
for (const c of out) if (!kept.some((k) => k.f === c.f && Math.abs(k.t - c.t) < 0.6)) kept.push(c);
for (const c of kept.slice(0, top).sort((a, b) => a.f.localeCompare(b.f) || a.t - b.t))
  console.log(`${c.f}\t${c.t.toFixed(2)}\t${c.limb}\t${c.sp.toFixed(1)} m/s\treach ${c.reach.toFixed(2)}\ty ${c.y.toFixed(2)}\t${c.kind}`);
console.log(`(${kept.length} candidates, ${Math.min(top, kept.length)} shown)`);
if (dump) {
  const rows = kept.slice(0, top).sort((a, b) => a.kind.localeCompare(b.kind) || b.sp - a.sp).map((c, id) => {
    const T = takes[c.f], k0 = Math.round(c.t * T.fps), ref = T.S[k0];
    const frames = OFFS.map((o) => {
      const s = T.S[Math.max(0, Math.min(T.n - 1, k0 + Math.round(o * T.fps)))];
      return s.J.map((p) => { if (!p) return null; const d = p.clone().sub(ref.hp); return [+(d.dot(ref.across) * T.m).toFixed(3), +((p.y - T.floor) * T.m).toFixed(3), +(d.dot(ref.fwd) * T.sgn * T.m).toFixed(3)]; });
    });
    return { id, f: c.f, t: c.t, limb: c.limb, kind: c.kind, sp: +c.sp.toFixed(1), frames };
  });
  (await import('node:fs')).writeFileSync(dump, JSON.stringify({ joints: JOINTS, offs: OFFS, rows }));
  console.log('dump', dump, rows.length);
}

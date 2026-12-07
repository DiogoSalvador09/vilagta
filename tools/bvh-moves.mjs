// Find a fighter's footwork and head movement in BVH fight mocap (LaFAN1 fight1 / fightAndSports1), in the fighter's
// own frame (forward = the way the chest faces, from the shoulder line):
//  - steps: a short stretch (0.45-0.9 s) moving one way (forward / back / left / right) at 0.5-2 m/s with both hands
//    up in the guard, no strike thrown (hands slow against the hips) and the feet never crossing;
//  - head moves: the head leaving the hips' line fast and coming back with the hands up and the hips nearly still:
//    a slip (sideways), a duck (down), a pull (back).
// One line per candidate: take, time, kind, size, a score (lower = cleaner). --dump=file.json writes the skeleton
// at 6 moments for tools/strike-sheet.py (same format as tools/bvh-strikes.mjs).
// Usage: node tools/bvh-moves.mjs <file.bvh> [...] [--top=N] [--dump=out.json]
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';

const args = process.argv.slice(2), files = args.filter((a) => a.endsWith('.bvh'));
const top = Number((args.find((a) => a.startsWith('--top=')) ?? '--top=12').slice(6));
const dump = (args.find((a) => a.startsWith('--dump=')) ?? '').slice(7);
const JOINTS = ['Hips', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToe', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToe'];
const pick = (bones, re) => bones.find((b) => re.test(b.name));
const found = { step: [], head: [] }, takes = {};

for (const f of files) {
  const name = f.replace(/^.*[\\/]/, '').replace('.bvh', '');
  const res = new BVHLoader().parse(readFileSync(f, 'utf8'));
  const bones = res.skeleton.bones, grp = new THREE.Group(); grp.add(bones[0]);
  const mix = new THREE.AnimationMixer(bones[0]); mix.clipAction(res.clip).play();
  const B = { LH: pick(bones, /^LeftHand$/), RH: pick(bones, /^RightHand$/), HP: pick(bones, /^Hips$/), HD: pick(bones, /^Head$/),
    LS: pick(bones, /^LeftArm$/), RS: pick(bones, /^RightArm$/), LF: pick(bones, /^LeftFoot$/), RF: pick(bones, /^RightFoot$/), LT: pick(bones, /^LeftToe/), RT: pick(bones, /^RightToe/) };
  const JB = JOINTS.map((n) => pick(bones, new RegExp('^' + n + '$')));
  const fps = 30, n = Math.floor(res.clip.duration * fps), S = [];
  const g = (b) => b.getWorldPosition(new THREE.Vector3());
  for (let k = 0; k < n; k++) {
    mix.setTime(k / fps); grp.updateMatrixWorld(true);
    const ls = g(B.LS), rs = g(B.RS), across = rs.clone().sub(ls).setY(0).normalize();
    S.push({ hp: g(B.HP), hd: g(B.HD), lh: g(B.LH), rh: g(B.RH), lf: g(B.LF), rf: g(B.RF), across, fwd: new THREE.Vector3(across.z, 0, -across.x),
      toe: Math.min(g(B.LT ?? B.LF).y, g(B.RT ?? B.RF).y), J: dump ? JB.map((b) => b ? g(b) : null) : null });
  }
  const floor = [...S.map((s) => s.toe)].sort((a, b) => a - b)[Math.floor(n * 0.05)];
  const m = 0.95 / [...S.map((s) => s.hp.y - s.toe)].sort((a, b) => a - b)[Math.floor(n * 0.6)];
  // the facing's sign: the guard's hands sit in front of the chest
  const sgn = Math.sign(S.reduce((a, s) => a + s.lh.clone().add(s.rh).multiplyScalar(0.5).sub(s.hp).dot(s.fwd), 0)) || 1;
  for (const s of S) s.fwd.multiplyScalar(sgn);
  takes[name] = { S, m, floor, n, fps };
  const guard = (s) => { const hy = (s.hd.y - floor) * m; return (s.lh.y - floor) * m > hy - 0.38 && (s.rh.y - floor) * m > hy - 0.38; };
  const handSp = (k) => k < 1 ? 0 : Math.max(S[k].lh.clone().sub(S[k].hp).distanceTo(S[k - 1].lh.clone().sub(S[k - 1].hp)), S[k].rh.clone().sub(S[k].hp).distanceTo(S[k - 1].rh.clone().sub(S[k - 1].hp))) * m * fps;
  // ---- steps
  for (let i = 0; i + 14 < n; i += 3) {
    for (const W of [14, 20, 26]) {
      if (i + W >= n) continue;
      const a = S[i], b = S[i + W], d = b.hp.clone().sub(a.hp).setY(0).multiplyScalar(m), dist = d.length(), sp = dist / (W / fps);
      if (sp < 0.5 || sp > 2.0 || dist < 0.3) continue;
      const f = d.dot(a.fwd) / dist, r = d.dot(a.across) / dist;
      const kind = Math.abs(f) > 0.8 ? (f > 0 ? 'step fwd' : 'step back') : Math.abs(r) > 0.8 ? (r > 0 ? 'step right' : 'step left') : null;
      if (!kind) continue;
      let ok = true, hs = 0, turn = 0, cross = false;
      const side0 = Math.sign(a.rf.clone().sub(a.lf).dot(a.across));
      for (let k = i; k <= i + W; k++) {
        if (!guard(S[k])) { ok = false; break; }
        hs = Math.max(hs, handSp(k));
        if (Math.sign(S[k].rf.clone().sub(S[k].lf).dot(a.across)) !== side0) cross = true;
        turn = Math.max(turn, Math.abs(Math.atan2(S[k].fwd.clone().cross(a.fwd).y, S[k].fwd.dot(a.fwd))));
      }
      if (!ok || hs > 3 || cross || turn > 0.5) continue;
      found.step.push({ f: name, t: i / fps, dur: W / fps, kind, sp, score: hs * 0.3 + turn * 2 + Math.abs(sp - 1.1) });
    }
  }
  // ---- head moves: the head against the hips, in the fighter's frame
  const rel = S.map((s) => { const d = s.hd.clone().sub(s.hp).multiplyScalar(m); return { x: d.dot(s.across), y: d.y, z: d.dot(s.fwd) }; });
  for (let i = 8; i + 12 < n; i++) {
    const a = rel[i - 8], p = rel[i], b = rel[i + 12];
    const dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z, back = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z);
    let kind = null, size = 0;
    if (Math.abs(dx) > 0.16 && Math.abs(dx) > 1.5 * Math.abs(dz) && Math.abs(dx) > 1.2 * Math.abs(dy)) { kind = dx > 0 ? 'slip right' : 'slip left'; size = Math.abs(dx); }
    else if (dy < -0.16 && -dy > 1.2 * Math.hypot(dx, dz)) { kind = 'duck'; size = -dy; }
    else if (dz < -0.14 && -dz > 1.3 * Math.abs(dx)) { kind = 'pull'; size = -dz; }
    if (!kind || back < size * 0.5) continue;   // (it has to come back: a slip, not a lean held)
    let ok = true, hip = 0;
    for (let k = i - 8; k <= i + 12; k++) { if (!guard(S[k]) && kind !== 'duck') { ok = false; break; } if (k > i - 8) hip = Math.max(hip, S[k].hp.clone().sub(S[k - 1].hp).setY(0).length() * m * fps); }
    if (!ok || hip > 1.6) continue;
    found.head.push({ f: name, t: i / fps, dur: 20 / fps, kind, sp: size, score: hip * 0.4 - size * 3 });
  }
}
const lists = {};
for (const key of ['step', 'head']) {
  const all = found[key].sort((a, b) => a.score - b.score), kept = [];
  for (const c of all) if (!kept.some((k) => k.f === c.f && Math.abs(k.t - c.t) < 0.8)) kept.push(c);
  const byKind = {};
  for (const c of kept) (byKind[c.kind] ??= []).push(c);
  for (const [k, l] of Object.entries(byKind)) {
    lists[k] = l.slice(0, top);
    console.log(`== ${k} (${l.length})`);
    for (const c of lists[k]) console.log(`${c.f}\t${c.t.toFixed(2)}\t${c.dur.toFixed(2)} s\t${key === 'step' ? c.sp.toFixed(2) + ' m/s' : (c.sp * 100).toFixed(0) + ' cm'}\tscore ${c.score.toFixed(2)}`);
  }
}
if (dump) {
  const OFFS = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const rows = [];
  for (const [kind, l] of Object.entries(lists)) for (const c of l) {
    const T = takes[c.f], k0 = Math.round(c.t * T.fps), ref = T.S[k0];
    const frames = OFFS.map((o) => { const s = T.S[Math.min(T.n - 1, k0 + Math.round(o * c.dur * T.fps))]; return s.J.map((p) => { if (!p) return null; const d = p.clone().sub(ref.hp); return [+(d.dot(ref.across) * T.m).toFixed(3), +((p.y - T.floor) * T.m).toFixed(3), +(d.dot(ref.fwd) * T.m).toFixed(3)]; }); });
    rows.push({ id: rows.length, f: c.f, t: c.t, limb: 'LH', kind, sp: +c.sp.toFixed(2), frames });
  }
  writeFileSync(dump, JSON.stringify({ joints: JOINTS, offs: OFFS, rows }));
  console.log('dump', dump, rows.length);
}

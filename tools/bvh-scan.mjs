// Scan BVH mocap takes for traversal moves: climbs (both feet go from the floor to a higher level and stay), drops
// (the reverse) and vaults (both feet clear something and come back down to the floor within ~1.5 s).
// Usage: node tools/bvh-scan.mjs <file.bvh> [...]   -> one line per event: file, time, kind, height (m), duration
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';

const files = process.argv.slice(2);
const pick = (bones, re) => bones.find((b) => re.test(b.name));
for (const f of files) {
  let res;
  try { res = new BVHLoader().parse(readFileSync(f, 'utf8')); } catch (e) { console.log(f, 'PARSE FAIL', e.message); continue; }
  const bones = res.skeleton.bones, root = bones[0];
  const grp = new THREE.Group(); grp.add(root);
  const mix = new THREE.AnimationMixer(root); mix.clipAction(res.clip).play();
  const LT = pick(bones, /^Left(Toe|ToeBase|Foot)$/), RT = pick(bones, /^Right(Toe|ToeBase|Foot)$/);
  const LH = pick(bones, /^LeftHand$/), RH = pick(bones, /^RightHand$/), HP = pick(bones, /^Hips$/);
  if (!LT || !RT || !HP) { console.log(f, 'no feet/hips', bones.slice(0, 8).map((b) => b.name)); continue; }
  const dur = res.clip.duration, step = 1 / 15, n = Math.floor(dur / step);
  const v = new THREE.Vector3(), S = [];
  // unit: LaFAN1 is cm; CMU (this port) is in inches-ish: use the leg length to get metres
  for (let k = 0; k < n; k++) {
    mix.setTime(k * step); grp.updateMatrixWorld(true);
    const ly = LT.getWorldPosition(v).y, ry = RT.getWorldPosition(v).y, hp = HP.getWorldPosition(new THREE.Vector3());
    const lh = LH ? LH.getWorldPosition(new THREE.Vector3()).y : 0, rh = RH ? RH.getWorldPosition(new THREE.Vector3()).y : 0;
    S.push({ t: k * step, lo: Math.min(ly, ry), hi: Math.max(ly, ry), hip: hp, hand: Math.min(lh, rh) });
  }
  // scale: hips height when standing on the floor ~0.95 m
  const floor = [...S.map((s) => s.lo)].sort((a, b) => a - b)[Math.floor(S.length * 0.05)];
  const hipStand = [...S.map((s) => s.hip.y - s.lo)].sort((a, b) => a - b)[Math.floor(S.length * 0.6)];
  const m = 0.95 / hipStand;
  const H = S.map((s) => ({ t: s.t, lo: (s.lo - floor) * m, hand: (s.hand - floor) * m, x: s.hip.x * m, z: s.hip.z * m }));
  // level the feet stand on: the lower foot, smoothed over 0.3 s
  const lev = H.map((_, i) => Math.min(...H.slice(Math.max(0, i - 2), i + 3).map((h) => h.lo)));
  const ev = [];
  for (let i = 1; i < H.length; i++) {
    // climb: from <0.12 m to a level >= 0.6 m held >= 0.6 s, reached within 2.5 s
    if (lev[i - 1] < 0.12 && lev[i] >= 0.12) {
      let j = i; while (j < H.length && lev[j] < 0.6 && H[j].t - H[i].t < 2.5) j++;
      if (j < H.length && lev[j] >= 0.6) {
        let k = j; while (k < H.length && lev[k] >= 0.5) k++;
        const held = H[Math.min(k, H.length - 1)].t - H[j].t;
        const lvl = Math.min(...lev.slice(j, Math.min(k, j + 15)));
        if (held >= 0.6) ev.push({ t: H[i].t, kind: 'CLIMB', h: lvl, d: H[j].t - H[i].t + 0.3 });
        else if (k < H.length && lev[k] < 0.12) ev.push({ t: H[i].t, kind: 'VAULT', h: Math.max(...lev.slice(i, k)), d: H[k].t - H[i].t });
        i = k;
      }
    }
    // drop: from a level >= 0.6 held 0.5 s down to <0.12 within 1.5 s
    if (lev[i - 1] >= 0.6 && i > 8 && Math.min(...lev.slice(i - 8, i)) >= 0.5) {
      let j = i; while (j < H.length && lev[j] >= 0.12 && H[j].t - H[i].t < 1.5) j++;
      if (j < H.length && lev[j] < 0.12 && lev[i] < lev[i - 1] - 0.05) { ev.push({ t: H[i].t, kind: 'DROP', h: lev[i - 1], d: H[j].t - H[i].t }); i = j; }
    }
  }
  // vault: both feet off the floor above 0.35 m at once (raw, a vault is quick), with a hand low (on the obstacle,
  // under 1.3 m), and back on the floor within 1.2 s, not having stood on anything (that's a climb)
  for (let i = 1; i < H.length; i++) {
    if (H[i].lo > 0.35 && H[i - 1].lo <= 0.35) {
      let j = i; while (j < H.length && H[j].lo > 0.12 && H[j].t - H[i].t < 1.2) j++;
      const seg = H.slice(Math.max(0, i - 8), j), hiFeet = Math.max(...H.slice(i, j).map((h) => h.lo));
      const handLow = Math.min(...seg.map((h) => h.hand));
      const stood = lev.slice(i, j).some((l) => l >= 0.5);
      if (j < H.length && H[j].lo <= 0.12 && !stood && handLow < 1.3 && handLow > 0.4) ev.push({ t: H[Math.max(0, i - 8)].t, kind: 'VAULT', h: hiFeet, d: H[j].t - H[Math.max(0, i - 8)].t, hand: handLow });
      i = j;
    }
  }
  ev.sort((a, b) => a.t - b.t);
  const name = f.replace(/^.*[\\/]/, '');
  if (!ev.length) console.log(`${name}: none (${dur.toFixed(0)} s)`);
  for (const e of ev) console.log(`${name}\t${e.t.toFixed(1)}s\t${e.kind}\t${e.h.toFixed(2)} m\t${e.d.toFixed(1)} s`);
}

// Animation previews on our character: loads a clip library (glb), retargets the named clips onto a copy of the
// player's Rocketbox rig (src/vrsa/retarget.js, root motion kept), plays each case (one clip or a chain) in the test
// park at 60 Hz frame-exact, and writes an mp4 per case. Test ground only (test.html exposes the hooks).
// Usage: node tools/anim-preview.mjs <url-to-test.html> <outDir> [caseFilter]
// The libraries must be served next to test.html: /ual2.glb (Quaternius UAL2, CC0) and /assets/chars/anims.glb (UAL1).
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5393/test.html';
const out = process.argv[3] ?? 'data/anim-preview';
const only = process.argv[4] ?? '';
mkdirSync(out, { recursive: true });
// x, z of the start spot (faces -z), the camera's side offset; chain = [clip, seconds (0 = its length), lib]
const FACE = -12.5;
const cases = [
  { name: 'ual2-climbup-1m', x: -64, z: FACE + Number(process.env.D ?? 0.6), lib: '/ual2.glb', chain: [['ClimbUp_1m_RM', 0]], root: 'inplace', travel: true },
  { name: 'ual1-roll', x: -76, z: FACE + 3, lib: '/assets/chars/anims.glb', chain: [['Roll', 0]], root: 'inplace', travel: true },
  { name: 'ual2-slide', x: -82, z: FACE + 3, lib: '/ual2.glb', chain: [['Slide_Start', 0], ['Slide_Loop', 0.8], ['Slide_Exit', 0]], root: 'full' },
  { name: 'ual2-ninjajump', x: -88, z: FACE + 3, lib: '/ual2.glb', chain: [['NinjaJump_Start', 0], ['NinjaJump_Idle_Loop', 0.5], ['NinjaJump_Land', 0]], root: 'full' },
];
if (process.env.LIB) {   // e.g. LIB=/assets/chars/climb.glb CLIPS=Climb_Run,Climb_Hang
  cases.length = 0;
  process.env.CLIPS.split(',').forEach((n, k) => cases.push({ name: 'lib-' + n.toLowerCase(), x: -100 - k * 8, z: FACE + 2, lib: process.env.LIB, chain: [[n, 0]], root: process.env.ROOT ?? 'full' }));
}
if (process.env.BVH) {   // BVH="lafan/obstacles2_subject2@169.3+1.0,..." (served under /), cut out of the take
  cases.length = 0;
  process.env.BVH.split(',').forEach((spec, k) => { const [f, r] = spec.split('@'); const [t, d] = r.split('+').map(Number);
    cases.push({ name: 'bvh-' + f.replace(/^.*\//, '') + '-' + t.toFixed(1), x: -100 - k * 8, z: FACE + 3, lib: '/' + f + '.bvh', seg: [Math.max(0, t - 0.5), t + d + 0.7], chain: [['seg', 0]], root: 'still', path: true, turnSign: Number(process.env.TURN ?? 1), noSkel: !!process.env.NOSKEL }); });
}
if (process.env.MIX) {
  cases.length = 0;
  process.env.MIX.split(',').forEach((f, k) => cases.push({ name: 'mx-' + f.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase(), x: -100 - k * 8, z: FACE + 2, lib: '/mixamo/' + encodeURIComponent(f) + '.fbx', chain: [['mixamo.com', 0]], root: process.env.ROOT ?? 'full', travel: process.env.ROOT === 'inplace' }));
}
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 600 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForFunction(() => window.__test, null, { timeout: 180000 });
await p.waitForTimeout(800);
await p.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
  const q = []; let t = performance.now();
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__pump = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const cbs = q.splice(0); for (const c of cbs) c(t); } };
  const T = window.__test; if (T.riding) T.leave(T.riding, false);
});
await p.waitForTimeout(400);
await p.evaluate(() => { const T = window.__test; for (let i = 0; i < 600 && (T.offBike || T.riding || !T.player.active); i++) window.__pump(1); window.__pump(30); T.player.spawnAt(new T.V3(-120, 0, 30), 0); window.__pump(5); });
for (const c of cases) {
  if (only && !new RegExp(only).test(c.name)) continue;
  const info = await p.evaluate(async (c) => {
    const T = window.__test, THREE = T.THREE;
    // a copy of the player's rig in its bind pose, on its own mixer
    const src = T.player.model;
    window.__prev?.parent?.remove(window.__prev);
    const copy = T.SkeletonUtils.clone(src);
    copy.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.pose(); o.frustumCulled = false; } });
    // retargeted at the world origin, as the game does it (the root motion is baked in the rig's parent frame as it
    // stands during the retarget), then moved into the park
    const holder = new THREE.Group(); holder.add(copy);
    copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0);
    T.scene.add(holder); window.__prev = holder; holder.updateMatrixWorld(true);
    window.__libs ||= {};
    let g;
    if (/\.bvh$/i.test(c.lib)) {
      // a BVH take: its first frame (a T-pose) is the rest; the event cut out as 'seg'
      const r = (window.__libs[c.lib] ||= new T.BVHLoader().parse(await (await fetch(c.lib)).text()));
      const src = new THREE.Group(); src.add(r.skeleton.bones[0]);
      const AU = THREE.AnimationUtils;
      g = { scene: src, animations: [AU.subclip(r.clip, 'A_TPose', 0, 2, 30), AU.subclip(r.clip, 'seg', Math.round(c.seg[0] * 30), Math.round(c.seg[1] * 30), 30)] };
      window.__bvhSrc = { r, seg: g.animations[1] };
    } else {
      const g0 = (window.__libs[c.lib] ||= await (/\.fbx$/i.test(c.lib) ? new T.FBXLoader() : new T.GLTFLoader()).loadAsync(c.lib));
      g = g0.scene ? g0 : { scene: g0, animations: g0.animations };   // FBXLoader returns the group itself
    }
    const names = [...new Set(c.chain.map((s) => s[0]))];
    // retarget onto a FRESH, never-animated load of our character (its default node pose is the rest the retarget
    // expects; skeleton.pose() on a copy of the live model gave a bent spine), then play the result on the copy
    if (!window.__fresh) {
      const f = await new T.FBXLoader().loadAsync('/assets/chars/rocketbox/Hero_Vila.fbx');
      const lights = []; f.traverse((o) => { if (o.isLight) lights.push(o); }); for (const l of lights) l.removeFromParent();
      f.getObjectByName('Bip01_Head')?.scale.setScalar(0.94);
      f.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(f); f.scale.multiplyScalar(1.83 / (box.max.y - box.min.y));
      window.__fresh = f;
    }
    const clips = T.retargetClips(g.scene, g.animations, window.__fresh, names, 30, { root: Object.fromEntries(names.map((n) => [n, c.root])) });
    holder.position.set(c.x, 0, c.z); holder.rotation.y = c.rot ?? 0; holder.updateMatrixWorld(true);
    if (c.path) { const rp = clips[names[0]].userData.rootPath; holder.position.y = -rp.feet[0]; holder.rotation.y = -rp.turn * (c.turnSign ?? 1); window.__turn = rp.turn; }
    // forward travel: the source clip's own root (or hips) track, along the way he faces (-z); the retarget's 'full'
    // mode moved him backwards on our rig, so the clip plays in place and the holder carries the travel
    const tracks = Object.fromEntries(names.map((n) => { const sc = g.animations.find((a) => a.name === n); const tr = sc && (sc.tracks.find((t) => /^root\.position$/i.test(t.name)) || sc.tracks.find((t) => /pelvis\.position$/i.test(t.name))); return [n, tr ? tr.createInterpolant() : null]; }));
    const z0 = Object.fromEntries(names.map((n) => [n, tracks[n] ? tracks[n].evaluate(0)[2] : 0]));
    const mixer = new THREE.AnimationMixer(copy);
    // (BVH) the original mocap skeleton beside him, same timing, to tell a conversion bug from real acrobatics
    window.__skel?.parent?.remove(window.__skel); window.__skelMix = null;
    if (window.__bvhSrc && /\.bvh$/i.test(c.lib) && !c.noSkel) {
      const sk = window.__bvhSrc.r.skeleton.bones[0], wrap = new THREE.Group(); wrap.add(sk);
      const box = new THREE.Group(); box.add(wrap); box.scale.setScalar(0.0095); T.scene.add(box); window.__skel = box;
      const helper = new THREE.SkeletonHelper(wrap); helper.material.color = new THREE.Color(0xff2200); helper.material.depthTest = false; T.scene.add(helper); window.__helper?.parent?.remove(window.__helper); window.__helper = helper;
      const sm = new THREE.AnimationMixer(wrap); sm.clipAction(window.__bvhSrc.seg).play(); window.__skelMix = sm;
      sm.setTime(0); wrap.updateMatrixWorld(true);
      // put the skeleton's start hips 1.3 m to his side
      const h0 = sk.getWorldPosition(new THREE.Vector3());
      box.position.set(c.x - 1.3 - h0.x, 0, c.z - h0.z);
      box.updateMatrixWorld(true); const hf = [...window.__bvhSrc.r.skeleton.bones].filter((b) => /Toe/.test(b.name)).map((b) => b.getWorldPosition(new THREE.Vector3()).y);
      box.position.y -= Math.min(...hf) - 0.02;
    }
    const steps = c.chain.map(([n, sec]) => ({ a: mixer.clipAction(clips[n]), d: sec || clips[n].duration }));
    // chain: each one runs its time, the next cross-fades in over 0.12 s; root motion of a step carries into the next
    let i = -1, t = 0, total = 0.5 + steps.reduce((s, x) => s + x.d, 0) + 0.8;
    const next = () => {
      const prev = steps[i]; i++; const st = steps[i]; if (!st) return;
      st.a.reset(); st.a.setLoop(THREE.LoopRepeat, Infinity); st.a.clampWhenFinished = true; st.a.play();
      if (prev) prev.a.crossFadeTo(st.a, 0.12, false);
      if (i === steps.length - 1 && !/Loop/.test(names[names.length - 1])) { st.a.setLoop(THREE.LoopOnce, 1); }
      t = 0;
    };
    mixer.update(0);
    let started = false, held = 0;
    window.__frameHook = (dt) => {
      held += dt;
      if (!started) { if (held < 0.5) { if (i < 0) { next(); steps[0].a.paused = true; mixer.update(0); } return; } started = true; steps[0].a.paused = false; }
      t += dt; mixer.update(dt);
      if (window.__skelMix) {   // the source skeleton follows alongside him (its own travel cancelled sideways), feet on the floor
        window.__skelMix.update(dt); const box = window.__skel, sk = window.__bvhSrc.r.skeleton.bones[0];
        box.updateMatrixWorld(true); const h = sk.getWorldPosition(new THREE.Vector3());
        box.position.x += (c.x - 1.4) - h.x; box.position.z += window.__prev.position.z - h.z; box.updateMatrixWorld(true);
      }
      if (c.path && steps[i]) {   // the game's way: 'still' pose, body moved along the clip's hips path, feet start on the ground
        const rp = clips[c.chain[i][0]].userData.rootPath, at = (v, tt) => { const x = Math.max(0, Math.min(v.length - 1, tt * 30)), j = Math.min(v.length - 2, Math.floor(x)); return v[j] + (v[j + 1] - v[j]) * (x - j); };
        const tt = Math.min(steps[i].a.time, clips[c.chain[i][0]].duration);
        holder.position.z = c.z - at(rp.fwd, tt); holder.position.y = at(rp.up, tt) - rp.feet[0];
      }
      if (c.travel && steps[i]) { const n = c.chain[i][0], it = tracks[n]; if (it) holder.position.z = c.z - (it.evaluate(Math.min(steps[i].a.time, clips[n].duration))[2] - z0[n]); }
      if (steps[i] && t >= steps[i].d && i < steps.length - 1) next();
    };
    const cx = c.x + 4.2, cz = c.z - 0.9;
    window.__camHook = (cam) => { const hz = c.path ? window.__prev.position.z : c.z - 0.9; cam.position.set(cx, 1.6, hz); cam.lookAt(c.x, 0.9, hz); cam.fov = 55; cam.updateProjectionMatrix(); };
    return { total, durs: steps.map((s) => +s.d.toFixed(2)), missing: names.filter((n) => !clips[n]), turn: window.__turn };
  }, c);
  console.log(c.name, JSON.stringify(info));
  const dir = `${out}/${c.name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = Math.round(info.total * 60);
  const track = [];
  for (let k = 0; k < n; k++) {
    track.push(await p.evaluate(() => { window.__pump(1); const T = window.__test, P = (nm) => { const o = window.__prev.getObjectByName(nm); return o ? o.getWorldPosition(new T.V3()) : null; }; const pe = P('Bip01_Pelvis'), lh = P('Bip01_L_Hand'), lf = P('Bip01_L_Foot'), rf = P('Bip01_R_Foot'); return [pe.y, pe.z, lh.y, lh.z, Math.min(lf.y, rf.y), Math.min(lf.z, rf.z)]; }));
    if (!process.env.NOSHOT) await p.screenshot({ path: `${dir}/${String(k).padStart(3, '0')}.png` });
  }
  { const s0 = track[30], s1 = track[track.length - 1], f = (v) => v.toFixed(2);
    const hmax = Math.max(...track.map((t) => t[2])), plo = Math.min(...track.map((t) => t[0]));
    console.log(`  pelvis y ${f(s0[0])} -> ${f(s1[0])} (min ${f(plo)}), z ${f(s0[1])} -> ${f(s1[1])}; hand max y ${f(hmax)}; feet y ${f(s0[4])} -> ${f(s1[4])}`); }
  if (!process.env.NOSHOT) execSync(`ffmpeg -y -loglevel error -framerate 60 -i ${dir}/%03d.png -c:v libx264 -pix_fmt yuv420p -crf 24 -preset slow -movflags +faststart ${out}/${c.name}.mp4`);
  if (!process.env.NOSHOT) execSync(`ffmpeg -y -loglevel error -i ${out}/${c.name}.mp4 -vf "fps=8,scale=240:-1,tile=8x3" -frames:v 1 ${out}/${c.name}-sheet.jpg`);
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await b.close();

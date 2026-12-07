// A reel of every fight move, one short looping clip each, for judging them: the player throws each move on the spot
// (at no one) on the test ground, filmed from a fixed 3/4 front view at game speed; the fight targets' own swing too.
// Candidate moves not in the game yet come in with CAND (cut by tools/bvh-cut.mjs, served by the dev server):
//   CAND="jab_a,calf_a:kick" node tools/fight-reel.mjs [url] [outDir]     (files at /lafan/cand/<name>.bvh)
// Writes <outDir>/<clip>.mp4 (480x480, h264, no sound) and reel.json (name, file, seconds).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readdirSync, renameSync, mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
const out = args.find((a) => !a.startsWith('http')) ?? 'C:/Users/diogo/projects/vila-e46/reel';
mkdirSync(out, { recursive: true });
// (flags after the name: kick = a kick, z = a Z-up BVH from Blender, auto = a library clip: the blow found in it, real
// speed; e.g. "hook:z,roundhouse:kick:z,mf/jab_left:auto")
const flags = (f) => ({ kick: f.includes('kick'), zUp: f.includes('z'), auto: f.includes('auto') });
const cand = (process.env.CAND ?? '').split(',').filter(Boolean).map((s) => { const [name, ...f] = s.split(':'); return { name, ...flags(f) }; });
const moveOf = (file, c) => ({ file: 'cand_' + file.replace(/[^A-Za-z0-9_]/g, '_'), speed: c.auto ? 1 : 1.3, push: 5, knock: false, aim: 'head', stop: 0.1, range: 'close', kick: c.kick, zUp: c.zUp, ...(c.auto ? { hitT: -1, tail: 0.9 } : {}) });

const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
const t0 = Date.now();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('loading') && window.__test?.arena, null, { timeout: 120000 });
await p.waitForFunction(() => window.__test.player.loco?.act?.Fight_highkick && window.__test.arena.dummies.length === 3, null, { timeout: 60000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; }' }).catch(() => {});
await p.evaluate(() => { const T = window.__test; if (T.riding) T.leave(T.riding, false); T.arena.attacks = false; });
await p.waitForTimeout(1500);
for (const c of cand) {
  const ok = await p.evaluate(async ({ M, name }) => window.__test.player.addFightMove(M, '/lafan/cand/' + name + '.bvh'), { M: moveOf(c.name, c), name: c.name });
  if (!ok) errs.push('candidate failed: ' + c.name);
}
// GLB="file=url#Clip[:flags],..." (a clip from a glb library, e.g. Quaternius UAL2's Melee_Hook; relative urls: Git
// Bash rewrites a leading /)
for (const g of (process.env.GLB ?? '').split(',').filter(Boolean)) {
  const [spec, ...f] = g.split(':'), [file, rest] = spec.split('='), [u, clip] = rest.split('#');
  const ok = await p.evaluate(async ({ M, u, clip }) => window.__test.player.addGlbMove(M, u, clip), { M: moveOf(file, { ...flags(f), auto: true }), u, clip });
  if (!ok) errs.push('glb move failed: ' + g);
}
const clips = await p.evaluate(() => window.__test.player.fightClips);
// the spot: open ground west of the mat, facing +x; the camera ahead and to the right of him
const SPOT = { x: 2, z: 8, yaw: Math.PI / 2 };
await p.evaluate((S) => {
  const T = window.__test;
  window.__camHook = (c) => {
    const f = { x: Math.sin(S.yaw), z: Math.cos(S.yaw) }, r = { x: Math.cos(S.yaw), z: -Math.sin(S.yaw) };
    // (front-right, ~60 deg off his front: a straight punch shows its reach; from straight ahead it came at the lens
    // and read as the hand never leaving the face)
    c.position.set(S.x + f.x * 1.6 + r.x * 2.7, 1.3, S.z + f.z * 1.6 + r.z * 2.7);
    c.lookAt(S.x + f.x * 0.45, 1.0, S.z + f.z * 0.45);
  };
  T.player.spawnAt(new T.V3(S.x, 0, S.z), S.yaw);
}, SPOT);
await p.waitForTimeout(800);
const marks = [];
for (const clip of clips) {
  await p.evaluate((S) => { const T = window.__test; T.player.spawnAt(new T.V3(S.x, 0, S.z), S.yaw); }, SPOT);
  await p.waitForTimeout(700);
  const ts = (Date.now() - t0) / 1000;
  const dur = await p.evaluate((c) => window.__test.player.demoMove(c), clip);
  if (!dur) { errs.push('no move: ' + clip); continue; }
  marks.push({ name: clip, ts, dur });
  await p.waitForTimeout(dur * 1000 + 500);
}
// the targets' own swing (after the cyan warning), filmed the same way at the first man
{
  const S = await p.evaluate(() => { const d = window.__test.arena.dummies[0]; return { x: d.obj.position.x, z: d.obj.position.z, yaw: d.yaw }; });
  await p.evaluate((S) => {
    window.__camHook = (c) => {
      const f = { x: Math.sin(S.yaw), z: Math.cos(S.yaw) }, r = { x: Math.cos(S.yaw), z: -Math.sin(S.yaw) };
      c.position.set(S.x + f.x * 2.7 - r.x * 1.5, 1.3, S.z + f.z * 2.7 - r.z * 1.5);
      c.lookAt(S.x + f.x * 0.4, 1.0, S.z + f.z * 0.4);
    };
    const T = window.__test; T.player.spawnAt(new T.V3(2, 0, 2), 0);
  }, S);
  await p.waitForTimeout(900);
  const ts = (Date.now() - t0) / 1000;
  await p.evaluate(() => { const d = window.__test.arena.dummies[0]; d.state = 'windup'; d.t = 0; });
  marks.push({ name: 'Target_swing', ts, dur: 1.5 });
  await p.waitForTimeout(2200);
}
await ctx.close(); await b.close();
const f = readdirSync(out).filter((n) => n.endsWith('.webm') && n !== 'reel.webm').map((n) => out + '/' + n).pop();
if (!f) { console.log('no video'); process.exit(1); }
renameSync(f, out + '/reel.webm');
const list = [], LAG = Number(process.env.LAG ?? 0.5);
for (const m of marks) {
  const file = m.name + '.mp4';
  // (the recording starts ~0.5 s after the page clock: cut by the page's time alone, every clip opened mid-move)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', Math.max(0, m.ts - 0.25 - LAG).toFixed(2), '-t', (m.dur + 0.6).toFixed(2), '-i', out + '/reel.webm',
    '-vf', 'crop=720:720:280:0,scale=480:480,fps=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-an', '-movflags', '+faststart', out + '/' + file]);
  list.push({ name: m.name, file, seconds: +(m.dur + 0.6).toFixed(2), ts: +m.ts.toFixed(2) });
}
writeFileSync(out + '/reel.json', JSON.stringify(list, null, 1));
console.log(list.map((l) => l.name).join(' '));
console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));

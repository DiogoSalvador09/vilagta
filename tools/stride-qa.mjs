// Stride QA: does the player's planted foot stay planted? Walks / sprints / stops / turns the player with the real
// keys and records, on every 60 Hz physics step, each foot's contact point (the ankle while the heel is down, the
// toe once it is up) in world space. While a foot is on the ground its contact point should not move: the mean
// horizontal speed of the planted contact ("slip", m/s) is the foot sliding over the ground (0 = planted; "fwd" is
// the part along the body's travel: + = gliding along with the body, - = skating backwards).
// Optional side-view frame sheets of the walk and the sprint (camera locked beside the body, ground in view).
// Usage: node tools/stride-qa.mjs [url] [tag] [--shots]   -> data/stride-<tag>-<scenario>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5397/', tag = process.argv[3] ?? 'mine', shots = process.argv.includes('--shots');
mkdirSync('data', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
await p.goto(url);
await p.waitForFunction(() => window.__vila?.player?.rig, null, { timeout: 180000 });
await p.click('#game').catch(() => {});
await p.waitForTimeout(3000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'game') el.style.visibility = 'hidden'; });

// recorder on the player's physics step
await p.evaluate(() => {
  const v = window.__vila, P = v.player, R = v.phys.R, W = v.phys.world, V = P.position().constructor;
  const fixed = (c) => { const bb = c.parent(); return !bb || bb.isFixed(); };
  const ground = (x, y, z) => { const h = W.castRay(new R.Ray({ x, y: y + 0.6, z }, { x: 0, y: -1, z: 0 }), 2, true, undefined, undefined, P.collider, undefined, fixed); return h ? y + 0.6 - h.timeOfImpact : null; };
  const m = P.rig.model, bn = ['Bip01_L_Foot', 'Bip01_L_Toe0', 'Bip01_R_Foot', 'Bip01_R_Toe0'].map((n) => m.getObjectByName(n));
  const orig = P.step.bind(P);
  window.__rec = null;
  P.step = (inp, dt) => {
    orig(inp, dt);
    const r = window.__rec; if (!r) return;
    P.mesh.updateMatrixWorld(true);
    const pts = bn.map((o) => o.getWorldPosition(new V()));
    const g = pts.map((q) => ground(q.x, q.y, q.z));
    const L = P.loco;
    r.push({ dt, pts: pts.map((q) => [q.x, q.y, q.z]), g, f: P.facing, sp: P.speed, st: L.state, cur: L.cur, ph: L.phase, body: [P.mesh.position.x, P.mesh.position.z], lk: P.fl?.map((f) => [f.on ? 1 : 0, f.pt, +f.off.length().toFixed(3)]) });
  };
  window.__spot = null;
});

// a clear straight run: from the praça outward, the heading with the longest open, flat line at knee height
const spot = await p.evaluate(() => {
  const v = window.__vila, R = v.phys.R, W = v.phys.world;
  let best = null;
  for (const [x, z] of [[0, 0], [20, 10], [-20, 15], [200, 0], [124, 68]]) {
    const y = v.phys.groundY(x, z, v.terrain.heightAt(x, z) + 5) ?? v.terrain.heightAt(x, z);
    for (let k = 0; k < 16; k++) {
      const h = k / 16 * Math.PI * 2, dx = Math.sin(h), dz = Math.cos(h);
      const hit = W.castRay(new R.Ray({ x, y: y + 0.5, z }, { x: dx, y: 0, z: dz }), 40, true);
      const len = hit ? hit.timeOfImpact : 40;
      let flat = true;
      for (let s = 2; s < len - 2; s += 2) { const gy = v.phys.groundY(x + dx * s, z + dz * s, y + 3); if (gy == null || Math.abs(gy - y) > 0.25 + 0.03 * s) { flat = false; break; } }
      // the turn scenario walks off to the left (A) after ~6 m: that way must be open too
      const lx = Math.cos(h), lz = -Math.sin(h), ox = x + dx * 6, oz = z + dz * 6;
      const side = W.castRay(new R.Ray({ x: ox, y: y + 0.5, z: oz }, { x: lx, y: 0, z: lz }), 14, true);
      if (side && side.timeOfImpact < 14) flat = false;
      for (let s = 2; flat && s < 14; s += 2) { const gy = v.phys.groundY(ox + lx * s, oz + lz * s, y + 3); if (gy == null || Math.abs(gy - y) > 0.4) flat = false; }
      if (flat && (!best || len > best.len)) best = { x, y, z, h, len };
    }
  }
  window.__spot = best;
  return best;
});
console.log('spot', JSON.stringify(spot));

const setup = (weapon) => p.evaluate((wp) => {
  const v = window.__vila, P = v.player, s = window.__spot, V = P.position().constructor;
  P.spawnAt(new V(s.x, s.y + 0.1, s.z), s.h);
  P.setWeapon(wp); P.holdCrouch(false);
  v.footCam.behind(s.h, P.camTarget()); v.debug.cam = null;
}, weapon);
const rec = (on) => p.evaluate((o) => { window.__rec = o ? [] : null; }, on);
const take = () => p.evaluate(() => { const r = window.__rec; window.__rec = null; return r; });

// side camera that follows the body (set each animation frame)
const sideCam = (on) => p.evaluate((o) => {
  const v = window.__vila, P = v.player;
  if (window.__side) cancelAnimationFrame(window.__side);
  window.__side = 0;
  if (!o) { v.debug.cam = null; return; }
  const loop = () => {
    const q = P.mesh.position, s = window.__spot, rx = Math.cos(s.h), rz = -Math.sin(s.h);
    v.debug.cam = { pos: [q.x + rx * 3.2, q.y + 0.6, q.z + rz * 3.2], look: [q.x, q.y + 0.55, q.z], fov: 38 };
    window.__side = requestAnimationFrame(loop);
  };
  loop();
}, on);

async function sheet(name, keys, fixedAt = 0) {
  await setup('fists');
  // fixedAt > 0: a still camera beside the path that far ahead (planted feet stay on their cobbles as he passes)
  if (fixedAt) await p.evaluate((d) => { const v = window.__vila, s = window.__spot, fx = Math.sin(s.h), fz = Math.cos(s.h), rx = Math.cos(s.h), rz = -Math.sin(s.h); const c = [s.x + fx * d, s.y, s.z + fz * d]; v.debug.cam = { pos: [c[0] + rx * 3.4, c[1] + 0.7, c[2] + rz * 3.4], look: [c[0], c[1] + 0.45, c[2]], fov: 40 }; }, fixedAt);
  else await sideCam(true);
  for (const k of keys) await p.keyboard.down(k);
  await p.waitForTimeout(fixedAt ? fixedAt / (keys.includes('ShiftLeft') ? 6.5 : 1.35) * 1000 - 500 : 1800);
  const frames = [];
  for (let i = 0; i < 12; i++) { frames.push((await p.screenshot({ clip: { x: 200, y: 60, width: 240, height: 320 } })).toString('base64')); await p.waitForTimeout(40); }
  for (const k of keys.slice().reverse()) await p.keyboard.up(k);
  await sideCam(false);
  // tile in the page itself (no image deps)
  const png = await p.evaluate(async (fs) => {
    const c = document.createElement('canvas'); c.width = 240 * 6; c.height = 320 * 2; const g = c.getContext('2d');
    for (let i = 0; i < fs.length; i++) { const im = new Image(); im.src = 'data:image/png;base64,' + fs[i]; await im.decode(); g.drawImage(im, (i % 6) * 240, Math.floor(i / 6) * 320); }
    return c.toDataURL('image/png').split(',')[1];
  }, frames);
  const { writeFileSync } = await import('node:fs');
  writeFileSync(`data/stride-${tag}-${name}.png`, Buffer.from(png, 'base64'));
}

// rest heights of ankle and toe above the ground (standing still)
await setup('fists'); await p.waitForTimeout(1500);
await rec(true); await p.waitForTimeout(600);
const idle = await take();
const rest = [0, 1, 2, 3].map((i) => Math.min(...idle.map((s) => s.pts[i][1] - (s.g[i] ?? s.pts[i][1]))));

function analyse(r, from = 0) {
  // contact point of each foot each step: ankle while the heel is down, toe once the heel is up; in stance when
  // that point is within 2.5 cm of its standing height and it is the lower foot (a swinging toe passes ~1 cm up)
  const slip = [], fwd = [], body = [], by = {};
  for (let k = Math.max(1, from); k < r.length; k++) {
    const a = r[k], b0 = r[k - 1];
    if (Math.hypot(a.body[0] - b0.body[0], a.body[1] - b0.body[1]) > 1) continue;   // a join between two runs
    body.push(Math.hypot(a.body[0] - b0.body[0], a.body[1] - b0.body[1]) / a.dt);
    for (const s of [0, 2]) {
      const hA = a.pts[s][1] - (a.g[s] ?? a.pts[s][1]) - rest[s], hT = a.pts[s + 1][1] - (a.g[s + 1] ?? a.pts[s + 1][1]) - rest[s + 1];
      const pA = b0.pts[s][1] - (b0.g[s] ?? b0.pts[s][1]) - rest[s], pT = b0.pts[s + 1][1] - (b0.g[s + 1] ?? b0.pts[s + 1][1]) - rest[s + 1];
      const iNow = hA <= hT ? s : s + 1, iPrev = pA <= pT ? s : s + 1;
      if (iNow !== iPrev || Math.min(hA, hT) > 0.025 || Math.min(pA, pT) > 0.025) continue;
      const o = 2 - s, hO = Math.min(a.pts[o][1] - (a.g[o] ?? a.pts[o][1]) - rest[o], a.pts[o + 1][1] - (a.g[o + 1] ?? a.pts[o + 1][1]) - rest[o + 1]);
      if (Math.min(hA, hT) > hO) continue;   // the other foot is the lower one: this one is the swinging foot
      const dx = a.pts[iNow][0] - b0.pts[iNow][0], dz = a.pts[iNow][2] - b0.pts[iNow][2];
      slip.push(Math.hypot(dx, dz) / a.dt);
      fwd.push((dx * Math.sin(a.f) + dz * Math.cos(a.f)) / a.dt);
      const key = a.st === 'rm' ? a.cur : a.st; (by[key] ??= []).push(slip[slip.length - 1]);
      if (process.argv.includes('--debug') && slip[slip.length - 1] > 0.3) console.log(key, k, s, iNow, +slip[slip.length - 1].toFixed(2), +Math.min(hA, hT).toFixed(3), JSON.stringify(a.lk?.[s / 2]), JSON.stringify(b0.lk?.[s / 2]), +a.sp.toFixed(2));
    }
  }
  const mean = (x) => (x.length ? x.reduce((s, c) => s + c, 0) / x.length : NaN);
  const q = (x, f) => { const y = x.slice().sort((m, n) => m - n); return y[Math.floor(f * (y.length - 1))]; };
  return { slip: +mean(slip).toFixed(3), slipMed: +(q(slip, 0.5) ?? NaN).toFixed(3), slipP90: +(q(slip, 0.9) ?? NaN).toFixed(3), fwd: +mean(fwd).toFixed(3), body: +mean(body).toFixed(2), n: slip.length,
    by: Object.fromEntries(Object.entries(by).map(([k, x]) => [k, `${mean(x).toFixed(2)}/${x.length}`])) };
}

const out = { tag, rest: rest.map((x) => +x.toFixed(3)) }, recs = {};
async function scen(name, weapon, press, ms, fromS = 0, after) {
  await setup(weapon); await p.waitForTimeout(700);
  await rec(true);
  for (const k of press) await p.keyboard.down(k);
  await p.waitForTimeout(ms);
  if (after) await after();
  for (const k of press.slice().reverse()) await p.keyboard.up(k);
  const r = await take();
  const from = r.findIndex((_, i) => r.slice(0, i).reduce((s, c) => s + c.dt, 0) >= fromS);
  out[name] = analyse(r, Math.max(0, from));
  recs[name] = r.slice(Math.max(0, from));
  return r;
}
await scen('start', 'fists', ['KeyW'], 1100);
await scen('walk', 'fists', ['KeyW'], 4500, 1.5);
await scen('sprint', 'fists', ['ShiftLeft', 'KeyW'], 4000, 1.5);
// stops: walk / sprint, let go, record the stop only; four times each, let go at different points of the stride
{
  const ws = [], rs = [];
  for (const extra of [0, 230, 470, 700]) {
    await setup('fists'); await p.waitForTimeout(700);
    await p.keyboard.down('KeyW'); await p.waitForTimeout(2300 + extra); await rec(true); await p.keyboard.up('KeyW'); await p.waitForTimeout(1300);
    ws.push(...(await take()));
    await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); await p.waitForTimeout(2200 + extra); await rec(true); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await p.waitForTimeout(1300);
    rs.push(...(await take()));
  }
  out.walkStop = analyse(ws); out.runStop = analyse(rs);
}
// turning: walking, then A held (the body swings round onto the new heading)
await scen('turn', 'fists', ['KeyW'], 1800, 1.0, async () => { await p.keyboard.down('KeyA'); await p.waitForTimeout(1200); await p.keyboard.up('KeyA'); });
await scen('pistolWalk', 'pistol', ['KeyW'], 4000, 1.5);
await scen('crouchWalk', 'fists', ['ControlLeft', 'KeyW'], 4000, 1.5);
// drawn frames: between two physics steps the body is drawn part way (sync(alpha)); a planted foot must stay put
// on every drawn frame, not ride forward with the body and snap back at the next step
for (const [name, keys] of [['drawnWalk', ['KeyW']], ['drawnSprint', ['ShiftLeft', 'KeyW']]]) {
  await setup('fists'); await p.waitForTimeout(500);
  for (const k of keys) await p.keyboard.down(k);
  await p.waitForTimeout(1800);
  const d = [];
  for (let i = 0; i < 30; i++) {
    d.push(await p.evaluate((rest) => {
      const P = window.__vila.player, m = P.rig.model, V = P.position().constructor;
      const f = ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => m.getObjectByName(n)), t = ['Bip01_L_Toe0', 'Bip01_R_Toe0'].map((n) => m.getObjectByName(n));
      P.sync(1); P.mesh.updateMatrixWorld(true);
      const w = f.map((o) => o.getWorldPosition(new V())), y0 = P.mesh.position.y;
      // in stance: the lower foot, its ankle or toe within 2.5 cm of where it stands (same test as the steps above)
      const h = [0, 1].map((i) => Math.min(w[i].y - y0 - rest[2 * i], t[i].getWorldPosition(new V()).y - y0 - rest[2 * i + 1]));
      const lo = h[0] < h[1] ? 0 : 1;
      if (h[lo] > 0.025) return null;
      let worst = 0;
      for (const a of [0, 0.25, 0.5, 0.75]) { P.sync(a); P.mesh.updateMatrixWorld(true); const q = f[lo].getWorldPosition(new V()); worst = Math.max(worst, Math.hypot(q.x - w[lo].x, q.z - w[lo].z)); }
      P.sync(1); P.mesh.updateMatrixWorld(true);
      return worst;
    }, rest));
    await p.waitForTimeout(37);
  }
  for (const k of keys.slice().reverse()) await p.keyboard.up(k);
  const x = d.filter((q) => q != null);
  out[name] = { planted: x.length, meanShift: +(x.reduce((s2, c) => s2 + c, 0) / Math.max(1, x.length)).toFixed(3), maxShift: +Math.max(0, ...x).toFixed(3) };
}
console.log(JSON.stringify(out, null, 1));
if (shots) {
  await sheet('walk', ['KeyW']); await sheet('sprint', ['ShiftLeft', 'KeyW']); await sheet('walk-fixed', ['KeyW'], 5);
  // foot trails: each foot's contact point along the line of travel against time (1.6 s of the walk, 0.8 s of the
  // sprint). A planted foot is a flat line; a gliding one slopes up while it should be flat.
  for (const [name, secs] of [['walk', 1.6], ['sprint', 0.8]]) {
    const r = recs[name]; if (!r) continue;
    const png = await p.evaluate(({ r, secs, rest, label }) => {
      const W = 900, H = 420, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      const f0 = r[0].f, F = [Math.sin(f0), Math.cos(f0)];
      let t = 0; const T = r.map((s) => (t += s.dt));
      const n = T.findIndex((x) => x > secs); const R = r.slice(0, n > 0 ? n : r.length);
      const along = (q) => q[0] * F[0] + q[2] * F[1];
      const ys = R.flatMap((s) => [along(s.pts[0]), along(s.pts[2])]); const lo = Math.min(...ys), hi = Math.max(...ys);
      const X = (i) => 60 + (T[i] / secs) * (W - 80), Y = (v) => H - 40 - ((v - lo) / (hi - lo || 1)) * (H - 80);
      g.strokeStyle = '#ddd'; g.lineWidth = 1; for (let k = 0; k <= 10; k++) { const y = 40 + k * (H - 80) / 10; g.beginPath(); g.moveTo(60, y); g.lineTo(W - 20, y); g.stroke(); }
      g.fillStyle = '#000'; g.font = '16px sans-serif'; g.fillText(label, 60, 26);
      g.font = '12px sans-serif'; g.fillText(`${(hi - lo).toFixed(2)} m`, 6, 46); g.fillText('0', 6, H - 40); g.fillText(`${secs} s`, W - 50, H - 16);
      for (const [s, col] of [[0, '#1f5fd6'], [2, '#d6431f']]) {
        g.lineWidth = 2; g.strokeStyle = col; g.beginPath();
        R.forEach((q, i) => { const y = Y(along(q.pts[s])); if (i) g.lineTo(X(i), y); else g.moveTo(X(i), y); }); g.stroke();
        // stance (contact point within 2.5 cm of its standing height, lower foot): thick
        g.lineWidth = 6; g.globalAlpha = 0.45;
        for (let i = 1; i < R.length; i++) {
          const h = (q, k) => Math.min(q.pts[k][1] - (q.g[k] ?? q.pts[k][1]) - rest[k], q.pts[k + 1][1] - (q.g[k + 1] ?? q.pts[k + 1][1]) - rest[k + 1]);
          if (h(R[i], s) < 0.025 && h(R[i], s) <= h(R[i], 2 - s)) { g.beginPath(); g.moveTo(X(i - 1), Y(along(R[i - 1].pts[s]))); g.lineTo(X(i), Y(along(R[i].pts[s]))); g.stroke(); }
        }
        g.globalAlpha = 1;
      }
      return c.toDataURL('image/png').split(',')[1];
    }, { r, secs, rest, label: `${tag} ${name}: ankle position along travel (blue L, red R; thick = foot in stance, should be flat)` });
    const { writeFileSync } = await import('node:fs');
    writeFileSync(`data/stride-${tag}-${name}-trail.png`, Buffer.from(png, 'base64'));
  }
}
await b.close();

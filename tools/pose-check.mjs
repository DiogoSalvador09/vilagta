// Rider pose checker: rides each bike through its states and measures where the hands, feet, backside and
// torso actually are, so pose changes are verified with numbers instead of by eye.
// Usage: node tools/pose-check.mjs [all|0|1] [--shots]      (0 = sport Panigale, 1 = dirt YZ450F)
// Exit code 1 when a hard check fails (palm on grip, ball of foot on peg, planted foot above ground, seat gap).
import { chromium } from 'playwright';

const arg = process.argv.slice(2);
const which = arg.find((a) => /^(all|0|1)$/.test(a)) ?? 'all';
const shots = arg.includes('--shots');
const URL = process.env.URL ?? 'http://localhost:5199/';
const bikes = which === 'all' ? [0, 1] : [Number(which)];

const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const t0 = Date.now();
let hardFail = false;
const rows = [];

async function fresh() {
  for (let attempt = 0; attempt < 4; attempt++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    try {
      await p.goto(URL, { waitUntil: 'commit', timeout: 120000 });
      await p.waitForFunction(() => window.__vila && window.__vila.bikes?.length >= 2 && window.__vila.player?.rig, null, { timeout: 120000 });
      await p.waitForTimeout(3000);
      return p;
    } catch (e) { await p.close().catch(() => {}); if (attempt === 3) throw e; }
  }
}

// In-page helpers, installed once per page.
const INSTALL = () => {
  const v = window.__vila;
  const key = (c, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: c }));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const V = v.camera.position.constructor;
  const W = (o) => o.getWorldPosition(new V());
  window.__pc = {
    key, wait,
    async mount(bi) {
      const bk = v.bikes[bi];
      if (bi > 0) { const b0 = v.bikes[0], q0 = b0.pos, h0 = b0.h; b0.place(q0.clone().add(new V(0, 0, 40)), h0); bk.place(q0, h0); }
      const q = bk.pos; v.player.spawnAt(new V(q.x + 1.2, q.y, q.z), 0);
      await wait(300); key('KeyF', 1); key('KeyF', 0); await wait(2500);
      return !!v.riding();
    },
    async speedTo(kmh, hold = false) {
      const r = v.riding(); const t = performance.now();
      key('KeyW', 1);
      while (r && Math.abs(r.speed()) * 3.6 < kmh && performance.now() - t < 9000) await wait(25);
      if (!hold) key('KeyW', 0);
      return Math.abs(v.riding()?.speed() ?? 0) * 3.6;
    },
    release() { for (const c of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']) key(c, 0); },
    measure(state) {
      const r = v.riding(); if (!r) return { state, error: 'not riding (crashed?)' };
      const m = v.player.rig.model; const bone = (n) => m.getObjectByName(n);
      const h = r.h, up = new V(0, 1, 0), fwd = new V(Math.sin(h), 0, Math.cos(h));
      const grips = [W(r.gripL), W(r.gripR)], pegs = [W(r.pegL), W(r.pegR)];
      const near = (p, arr) => Math.min(...arr.map((a) => p.distanceTo(a)));
      const rd = v.rider?.rd ?? {};
      const out = { state, bike: r.kind, kmh: +(Math.abs(r.speed()) * 3.6).toFixed(0), legOut: +(rd.legOut || 0).toFixed(2), stand: +(rd.stand || 0).toFixed(2), foot: +(rd.foot || 0).toFixed(2) };
      const ground = r.root.position.y;
      for (const s of ['L', 'R']) {
        const hand = W(bone(`Bip01_${s}_Hand`)), f2 = bone(`Bip01_${s}_Finger2`);
        const palm = f2 ? hand.clone().lerp(W(f2), 0.55) : hand;
        out['palm' + s] = +(near(palm, grips) * 100).toFixed(1);
        const foot = W(bone(`Bip01_${s}_Foot`)), toe = bone(`Bip01_${s}_Toe0`);
        const ball = toe ? foot.clone().lerp(W(toe), 0.65) : foot;
        out['ball' + s] = +(near(ball, pegs) * 100).toFixed(1);
        out['_footY' + s] = toe ? Math.min(W(toe).y, foot.y - 0.07) - ground : foot.y - 0.07 - ground;
        const fa = W(bone(`Bip01_${s}_Forearm`));
        out['elbow' + s] = +((fa.y - near(fa, grips) * 0 - Math.max(grips[0].y, grips[1].y)) * 100).toFixed(1);
        const th = W(bone(`Bip01_${s}_Thigh`)), ca = W(bone(`Bip01_${s}_Calf`));
        out['knee' + s] = +(th.clone().sub(ca).angleTo(foot.clone().sub(ca)) * 57.3).toFixed(0);
      }
      const pel = W(bone('Bip01_Pelvis')), neck = W(bone('Bip01_Neck'));
      const t = neck.clone().sub(pel);
      out.torso = +(Math.atan2(t.dot(fwd), t.dot(up)) * 57.3).toFixed(0);
      out.seatGap = +((pel.y - W(r.seat).y) * 100).toFixed(1);
      // planted foot = the one lowest when stopped
      out.clearance = +(Math.min(out._footYL, out._footYR) * 100).toFixed(1);
      // which side is the inside of the turn (for leg-out skip): yaw rate sign -> +x(left) side
      out._insideIsL = (r.w || 0) > 0;
      out._lowFootIsL = out._footYL < out._footYR;
      delete out._footYL; delete out._footYR;
      return out;
    },
    cam(bi) {
      const r = v.riding(); if (!r) return; const p = r.root.position, h = r.h;
      v.view([p.x + Math.cos(h) * 1.8 + Math.sin(h) * 1.3, p.y + 1.4, p.z - Math.sin(h) * 1.8 + Math.cos(h) * 1.3], [p.x + Math.sin(h) * 0.3, p.y + 0.95, p.z + Math.cos(h) * 0.3], 45);
    },
    uncam() { v.debug.cam = null; },
  };
  return true;
};

// state drivers: run in-page, return the measurement
const STATES = {
  stopped: async () => { const P = window.__pc; await P.wait(200); return P.measure('stopped'); },
  cruise: async () => { const P = window.__pc; await P.speedTo(42); await P.wait(450); return P.measure('cruise'); },
  throttle: async () => { const P = window.__pc; await P.speedTo(25); P.key('KeyW', 1); await P.wait(500); const m = P.measure('throttle'); P.key('KeyW', 0); return m; },
  turn: async () => { const P = window.__pc; await P.speedTo(22); P.key('KeyA', 1); await P.wait(800); const m = P.measure('turn'); P.key('KeyA', 0); return m; },
  stand: async () => { const P = window.__pc; await P.speedTo(76); P.key('KeyW', 1); await P.wait(600); const m = P.measure('stand'); P.key('KeyW', 0); return m; },
  braking: async () => { const P = window.__pc; await P.speedTo(60); P.key('KeyS', 1); await P.wait(500); const m = P.measure('braking'); P.key('KeyS', 0); return m; },
};

for (const bi of bikes) {
  const list = ['stopped', 'cruise', 'throttle', 'turn', ...(bi === 1 ? ['stand'] : []), 'braking'];
  for (const st of list) {
    let res = null;
    for (let attempt = 0; attempt < 3 && !res; attempt++) {
      const p = await fresh();
      try {
        await p.click('#game').catch(() => {});
        await p.evaluate(INSTALL);
        const ok = await p.evaluate((i) => window.__pc.mount(i), bi);
        if (!ok) throw new Error('could not mount');
        res = await p.evaluate(`(${STATES[st].toString()})()`);
        if (shots) {
          await p.evaluate(() => window.__pc.cam());
          await p.waitForTimeout(60);
          await p.screenshot({ path: `data/playtest/pc_${bi}_${st}.png` });
        }
      } catch (e) {
        if (!/navigat|context was destroyed|Target closed/i.test(String(e))) res = { state: st, error: String(e.message || e).slice(0, 80) };
      }
      await p.close().catch(() => {});
    }
    rows.push({ bi, ...(res || { state: st, error: 'page kept reloading' }) });
  }
}
await b.close();

// ---- verdicts + table ----
const pass = (c) => (c ? 'ok' : 'FAIL');
const lines = [];
const head = 'bike  state     kmh  palmL palmR  ballL ballR  clear  seatGap  elbL elbR  torso kneeL kneeR  verdict';
lines.push(head, '-'.repeat(head.length));
for (const r of rows) {
  if (r.error) { lines.push(`${r.bi}     ${r.state.padEnd(8)}  ERROR ${r.error}`); hardFail = true; continue; }
  const fails = [];
  if (!(r.palmL < 3)) fails.push('palmL'); if (!(r.palmR < 3)) fails.push('palmR');
  const seated = r.stand < 0.5;
  for (const s of ['L', 'R']) {
    const isL = s === 'L';
    const planted = r.state === 'stopped' && r.foot > 0.5 && (isL === r._lowFootIsL);
    const legOut = r.legOut > 0.5 && (isL === r._insideIsL);
    if (planted || legOut) continue;
    if (!(r['ball' + s] < 4)) fails.push('ball' + s);
  }
  if (r.state === 'stopped' && !(r.clearance >= -1)) fails.push('clearance');
  if (seated && !(r.seatGap >= -3 && r.seatGap <= 4)) fails.push('seatGap');
  if (fails.length) hardFail = true;
  const f = (x, w = 5) => String(x).padStart(w);
  lines.push(`${r.bi}${r.bi ? ' dirt' : ' sprt'} ${r.state.padEnd(8)} ${f(r.kmh, 3)}  ${f(r.palmL)} ${f(r.palmR)}  ${f(r.ballL)} ${f(r.ballR)}  ${f(r.clearance)}  ${f(r.seatGap, 7)}  ${f(r.elbowL, 4)} ${f(r.elbowR, 4)}  ${f(r.torso)} ${f(r.kneeL)} ${f(r.kneeR)}  ${fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}`);
}
console.log(lines.join('\n'));
console.log(`\nunits: cm / degrees. palm<3, ball<4 (planted / leg-out foot skipped), clear>=-1 when stopped, seatGap -3..+4 when seated.`);
console.log(`run time ${((Date.now() - t0) / 1000).toFixed(0)} s${shots ? ' (screenshots: data/playtest/pc_<bike>_<state>.png)' : ''}`);
process.exit(hardFail ? 1 : 0);

// The car's engine for the recorded intro (tools/intro-record.mjs), rendered offline: a headless capture can't record
// the live game sound, and it runs far slower than real time anyway. The recorder saves the engine's state for every
// frame (engine.json: running, rpm, throttle, gear, speed, car and camera pose); this replays it through the same
// graph as src/audio/bikeEngine.ts ('car' set: the inline-6 loops, the ladders, idle, tone filter, tyre roll, the
// panner at the car and the listener at the camera) in an OfflineAudioContext, at 1/30 s per frame.
//   node tools/intro-engine-audio.mjs <url of a served build> <outDir with engine.json> [out.wav]
// Keep the numbers below in step with bikeEngine.ts (SETS.car, schedule()).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [url, dir, outWav = path.join(dir, 'engine.wav')] = process.argv.slice(2);
const frames = JSON.parse(fs.readFileSync(path.join(dir, 'engine.json'), 'utf8'));
const b = await chromium.launch({ headless: true });
const p = await b.newPage();
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(new URL('assets/sfx/eng6_car.json', url).toString());
const b64 = await p.evaluate(async ({ frames, base }) => {
  const S = { idleRpm: 850, red: 6800, idle: 0.14, low: 0.55, tone: 0.3, gas: 0.6 }, VOL = 0.8, FPS = 30, SR = 48000;
  const dur = frames.length / FPS + 1.5;
  const c = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
  const man = await (await fetch(base + 'assets/sfx/eng6_car.json')).json();
  const dec = async (f) => c.decodeAudioData(await (await fetch(`${base}assets/sfx/${f}.ogg`).then((r) => r.arrayBuffer())));
  const out = c.createGain(); out.gain.value = 0;
  const pan = c.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 5; pan.rolloffFactor = 1.1;
  const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 12000; tone.Q.value = 0.4;
  const bus = c.createGain();
  bus.connect(tone).connect(out); out.connect(pan).connect(c.destination);
  const mk = async (e) => {
    const buf = await dec(e.file), g = c.createGain(), s = c.createBufferSource();
    g.gain.value = 0; g.connect(bus); s.buffer = buf; s.loop = true; s.connect(g); s.start(0, Math.random() * buf.duration);
    return { rpm: e.rpm, g, s };
  };
  const sort = (es) => es.slice().sort((a, b) => a.rpm - b.rpm);
  const on_ = await Promise.all(sort(man.on).map(mk)), off_ = await Promise.all(sort(man.off).map(mk)), idle = await mk(man.idle);
  // tyre roll
  const n = SR * 2, nb = c.createBuffer(1, n, SR), d = nb.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = 0.97 * last + 0.03 * w; d[i] = w * 0.5 + last * 3; }
  const rs = c.createBufferSource(); rs.buffer = nb; rs.loop = true;
  const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 220; rf.Q.value = 0.7;
  const rg = c.createGain(); rg.gain.value = 0; rs.connect(rf).connect(rg).connect(out); rs.start(0);
  const set = (l, now, rpm, gain) => { l.s.playbackRate.setTargetAtTime(Math.min(3, Math.max(0.3, rpm / l.rpm)), now, 0.008); l.g.gain.setTargetAtTime(gain, now, 0.012); };
  const ladder = (loops, rpm) => {
    const w = loops.map(() => 0), k = loops.length;
    if (rpm <= loops[0].rpm) { w[0] = 1; return w; }
    if (rpm >= loops[k - 1].rpm) { w[k - 1] = 1; return w; }
    let i = 0; while (i < k - 2 && loops[i + 1].rpm < rpm) i++;
    const t = (rpm - loops[i].rpm) / (loops[i + 1].rpm - loops[i].rpm);
    const u = Math.min(1, Math.max(0, (t - 0.3) / 0.4)), s = u * u * (3 - 2 * u);
    w[i] = Math.cos(s * Math.PI / 2); w[i + 1] = Math.sin(s * Math.PI / 2); return w;
  };
  const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1))); return t * t * (3 - 2 * t); };
  const L = c.listener;
  let wasOn = false, startT = 0, load = 0, dip = 0, gear = frames[0].gear;
  frames.forEach((f, i) => {
    const now = i / FPS;
    if (f.on && !wasOn) startT = 0.9;
    if (f.on !== wasOn || i === 0) out.gain.setTargetAtTime(f.on ? VOL : 0, now, f.on ? 0.05 : 0.35);
    wasOn = !!f.on;
    if (f.gear !== gear) { if (f.on) dip = 1; gear = f.gear; }
    const thr = f.thr > 0.05 ? 1 : 0;
    for (let k = 0; k < 2; k++) load += (thr - load) * (thr ? 0.3 : 0.15);   // the game steps it at 60 Hz
    // pose: the panner at the car, the listener at the camera
    pan.positionX.setTargetAtTime(f.p[0], now, 0.02); pan.positionY.setTargetAtTime(f.p[1] + 0.6, now, 0.02); pan.positionZ.setTargetAtTime(f.p[2], now, 0.02);
    L.positionX.setTargetAtTime(f.cam[0], now, 0.02); L.positionY.setTargetAtTime(f.cam[1], now, 0.02); L.positionZ.setTargetAtTime(f.cam[2], now, 0.02);
    L.forwardX.setTargetAtTime(f.fwd[0], now, 0.02); L.forwardY.setTargetAtTime(f.fwd[1], now, 0.02); L.forwardZ.setTargetAtTime(f.fwd[2], now, 0.02);
    L.upX.setTargetAtTime(f.up[0], now, 0.02); L.upY.setTargetAtTime(f.up[1], now, 0.02); L.upZ.setTargetAtTime(f.up[2], now, 0.02);
    if (!f.on) return;
    const blip = startT > 0 ? Math.sin(Math.PI * Math.min(1, (0.9 - startT) / 0.7)) * S.idleRpm * 1.6 : 0;
    startT = Math.max(0, startT - 1 / FPS);
    const rpm = Math.max(S.idleRpm * 0.95, f.rpm + blip), rr = Math.min(1, rpm / S.red);
    const ld = Math.min(1, Math.max(0, load));
    const idleW = 1 - smooth(rpm, S.idleRpm * 1.15, S.idleRpm * 1.6), run = 1 - idleW;
    const wOn = Math.sin(ld * Math.PI / 2) * run, wOff = Math.cos(ld * Math.PI / 2) * run;
    const cut = 1 - 0.5 * dip; dip = Math.max(0, dip - 0.2);
    const gOn = (0.5 * S.low + (1 - 0.5 * S.low) * rr) * cut * (1 - (1 - S.gas) * (1 - rr)), gOff = (0.32 * S.low + 0.3 * rr) * cut, gIdle = S.idle * cut;
    set(idle, now, rpm, idleW * gIdle);
    const lOn = ladder(on_, rpm), lOff = ladder(off_, rpm);
    on_.forEach((l, j) => set(l, now, rpm, lOn[j] * wOn * gOn));
    off_.forEach((l, j) => set(l, now, rpm, lOff[j] * wOff * gOff));
    tone.frequency.setTargetAtTime((5000 + 9000 * ld + 2000 * rr) * S.tone + (1 - S.tone) * 900 * (1 + rr), now, 0.05);
    rg.gain.setTargetAtTime(Math.min(0.05, f.v / 40 * 0.05), now, 0.1);
  });
  const buf = await c.startRendering();
  // 16-bit stereo WAV
  const len = buf.length, ch = [buf.getChannelData(0), buf.getChannelData(1)], ab = new ArrayBuffer(44 + len * 4), v = new DataView(ab);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + len * 4, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, len * 4, true);
  for (let i = 0, o = 44; i < len; i++) for (let k = 0; k < 2; k++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, ch[k][i])) * 32767, true);
  const u8 = new Uint8Array(ab); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}, { frames, base: new URL('./', url).toString() });
fs.writeFileSync(outWav, Buffer.from(b64, 'base64'));
console.log('wrote', outWav, frames.length, 'frames');
await b.close();

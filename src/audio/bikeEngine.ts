// Engine sound for the bikes: GRANULAR playback of real recordings indexed by RPM (the way dedicated engine-sound
// middleware does it), not short loops. Each bank is a real run time-warped by tools/engine-bank.py so every 10 ms of
// it has a measured RPM: an on-throttle pull, an off-throttle decel and an idle. Every ~45 ms a 90 ms grain is taken
// from where the recording was at the bike's RPM (jittered +-40 ms so no two repeat), pitched by the tiny ratio left,
// and faded in / out, overlapping: a continuous real engine at any RPM, with no loop to hear.
//   sport: BMW S1000R road test (Joe.L85, CC0) on / off load + Ducati Panigale V4 idle (rsn267, CC0)
//   dirt:  Yamaha YZ450F on the gas (madmini, CC-BY) + motocross on-board decel and idle (kyles, CC0)
//   pops:  backfiring motorbike pass-by (mudflea2, CC0), the superbike's overrun crackle and quickshifter crack
// Around it: throttle = equal-power crossfade on <-> off load; the shift cut; overrun pops; a start-up blip; wind and
// tyre roar with speed; a panner at the bike so it is heard from where it is.

type Kind = 'sport' | 'dirt';
const BANKS: Record<Kind, { on: string; off: string; idle: string; idleRpm: number; red: number; pops: boolean }> = {
  sport: { on: 'eng2_sport_on', off: 'eng2_sport_off', idle: 'eng2_sport_idle', idleRpm: 1300, red: 11500, pops: true },
  dirt: { on: 'eng2_dirt_on', off: 'eng2_dirt_off', idle: 'eng2_dirt_idle', idleRpm: 1800, red: 12000, pops: false },
};
const BASE = import.meta.env.BASE_URL;

let ctx: AudioContext | null = null;
const cache = new Map<string, Promise<Bank | null>>();
function startCtx() { if (ctx) return; try { ctx = new AudioContext(); } catch { ctx = null; } }
addEventListener('pointerdown', startCtx, { once: true });
addEventListener('keydown', startCtx, { once: true });

class Bank {
  constructor(readonly buf: AudioBuffer, readonly rpm: Float32Array, readonly dt: number) {}
  get min() { return Math.min(this.rpm[0], this.rpm[this.rpm.length - 1]); }
  get max() { return Math.max(this.rpm[0], this.rpm[this.rpm.length - 1]); }
  /** Time (s) in the recording where the engine was at `r` (the bank is monotonic). */
  timeAt(r: number) {
    const a = this.rpm, n = a.length, up = a[n - 1] >= a[0];
    let lo = 0, hi = n - 1;
    if (up ? r <= a[0] : r >= a[0]) return 0;
    if (up ? r >= a[n - 1] : r <= a[n - 1]) return (n - 1) * this.dt;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (up ? a[m] < r : a[m] > r) lo = m; else hi = m; }
    const k = (r - a[lo]) / ((a[hi] - a[lo]) || 1);
    return (lo + k) * this.dt;
  }
  rpmAt(t: number) { const i = Math.max(0, Math.min(this.rpm.length - 1, t / this.dt)); const i0 = Math.floor(i), i1 = Math.min(this.rpm.length - 1, i0 + 1); return this.rpm[i0] + (this.rpm[i1] - this.rpm[i0]) * (i - i0); }
}
function bank(file: string): Promise<Bank | null> {
  if (!ctx) return Promise.resolve(null);
  if (!cache.has(file)) cache.set(file, (async () => {
    try {
      const [a, j] = await Promise.all([fetch(`${BASE}assets/sfx/${file}.ogg`).then((r) => r.arrayBuffer()), fetch(`${BASE}assets/sfx/${file}.json`).then((r) => r.json())]);
      const buf = await ctx!.decodeAudioData(a);
      return new Bank(buf, Float32Array.from(j.rpm ?? []), j.dt ?? 0.01);
    } catch { return null; }
  })());
  return cache.get(file)!;
}
let popsP: Promise<{ buf: AudioBuffer; offs: number[]; len: number } | null> | null = null;
function pops() {
  if (!ctx) return Promise.resolve(null);
  popsP ??= (async () => {
    try {
      const [a, j] = await Promise.all([fetch(`${BASE}assets/sfx/eng2_pops.ogg`).then((r) => r.arrayBuffer()), fetch(`${BASE}assets/sfx/eng2_pops.json`).then((r) => r.json())]);
      return { buf: await ctx!.decodeAudioData(a), offs: j.offsets as number[], len: j.len as number };
    } catch { return null; }
  })();
  return popsP;
}
let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (noiseBuf) return noiseBuf;
  const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = 0.97 * last + 0.03 * w; d[i] = w * 0.5 + last * 3; }   // white + a little brown
  return (noiseBuf = b);
}

const GRAIN = 0.09, HOP = 0.045, JIT = 0.04, AHEAD = 0.12;

export class BikeEngine {
  private out: GainNode | null = null;
  private bus: GainNode | null = null;
  private pan: PannerNode | null = null;
  private tone: BiquadFilterNode | null = null;
  private banks: { on: Bank; off: Bank; idle: Bank } | null = null;
  private popB: { buf: AudioBuffer; offs: number[]; len: number } | null = null;
  private wind: { g: GainNode; f: BiquadFilterNode } | null = null;
  private roll: { g: GainNode } | null = null;
  private building = false;
  private on = false;
  private rpm = 0; private rpmPrev = 0;
  private load = 0;
  private dip = 0;
  private startT = 0;
  private next = 0;
  private popT = 0;
  private speed = 0;
  volume = 0.8;
  constructor(readonly kind: Kind) {
    const B = BANKS[kind];
    for (const f of [B.on, B.off, B.idle]) { void fetch(`${BASE}assets/sfx/${f}.ogg`).catch(() => {}); }
  }
  /** Engine running (being ridden): fades in with a start-up blip / dies down. */
  setRunning(on: boolean) {
    if (on && !this.on) this.startT = 0.9;
    this.on = on;
    if (on) void this.build();
    if (this.out && ctx) this.out.gain.setTargetAtTime(on ? this.volume : 0, ctx.currentTime, on ? 0.05 : 0.35);
  }
  private async build() {
    if (this.out || this.building || !ctx) return;
    this.building = true;
    const B = BANKS[this.kind];
    const [on, off, idle] = await Promise.all([bank(B.on), bank(B.off), bank(B.idle)]);
    if (B.pops) this.popB = await pops();
    this.building = false;
    if (!ctx || !on || !off || !idle || this.out) return;
    const c = ctx;
    this.banks = { on, off, idle };
    this.out = c.createGain(); this.out.gain.value = 0;
    this.pan = c.createPanner(); this.pan.panningModel = 'equalpower'; this.pan.distanceModel = 'inverse'; this.pan.refDistance = 5; this.pan.rolloffFactor = 1.1;
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000; this.tone.Q.value = 0.4;
    this.bus = c.createGain(); this.bus.gain.value = 1;
    this.bus.connect(this.tone).connect(this.out).connect(this.pan).connect(c.destination);
    // wind (band-passed noise, ~v^2) and tyre roar (low rumble, ~v) on the same bus, after the engine's tone filter
    const nb = noise(c);
    const mk = (type: BiquadFilterType, f: number, q: number) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.out!); s.start(c.currentTime, Math.random() * 2); return { g, f: fl }; };
    this.wind = mk('bandpass', 700, 0.6);
    this.roll = mk('lowpass', 220, 0.7);
    this.next = c.currentTime + 0.02;
    this.setRunning(this.on);
  }
  /** Bike speed (m/s), for wind and tyre roar. */
  setSpeed(v: number) { this.speed = Math.abs(v); }
  /** Where the bike and the listener (camera) are, for the panner. */
  setPose(p: { x: number; y: number; z: number }, cam?: { position: { x: number; y: number; z: number }; matrixWorld?: { elements: ArrayLike<number> } }) {
    if (!ctx || !this.pan) return;
    const t = ctx.currentTime;
    this.pan.positionX.setTargetAtTime(p.x, t, 0.02); this.pan.positionY.setTargetAtTime(p.y + 0.6, t, 0.02); this.pan.positionZ.setTargetAtTime(p.z, t, 0.02);
    if (cam) {
      const L = ctx.listener as AudioListener & { positionX?: AudioParam };
      if (L.positionX) {
        L.positionX.setTargetAtTime(cam.position.x, t, 0.02); L.positionY!.setTargetAtTime(cam.position.y, t, 0.02); L.positionZ!.setTargetAtTime(cam.position.z, t, 0.02);
        const e = cam.matrixWorld?.elements, d = e ? { x: -e[8], y: -e[9], z: -e[10] } : { x: 0, y: 0, z: -1 };   // camera looks down its -z
        L.forwardX!.setTargetAtTime(d.x, t, 0.02); L.forwardY!.setTargetAtTime(d.y, t, 0.02); L.forwardZ!.setTargetAtTime(d.z, t, 0.02);
      }
    }
  }
  /** Called by the bike every physics step (drivetrain): RPM, throttle, gear, shifting. */
  update(rpm: number, thr: number, _gear: number, shifting: boolean) {
    if (ctx?.state === 'suspended' && this.on) void ctx.resume();
    this.rpmPrev = this.rpm; this.rpm = rpm;
    this.load += ((thr ? 1 : 0) - this.load) * (thr ? 0.25 : 0.12);
    if (shifting) this.dip = Math.max(this.dip, 0.6);
    this.schedule();
  }
  /** Gear change: the ignition cut (a dip), a quickshifter crack on the way up. */
  shift(d: number) {
    this.dip = 1;
    if (d > 0 && this.kind === 'sport') this.pop(0.35, 1.15);
  }
  private pop(gain: number, rate: number) {
    if (!ctx || !this.popB || !this.bus) return;
    const P = this.popB, c = ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = P.buf; s.playbackRate.value = rate * (0.9 + Math.random() * 0.2);
    g.gain.value = gain * (0.6 + Math.random() * 0.4);
    s.connect(g).connect(this.out!);
    s.start(c.currentTime + Math.random() * 0.03, P.offs[(Math.random() * P.offs.length) | 0], P.len);
  }
  private grain(b: Bank, at: number, rpm: number, gain: number, anywhere = false) {
    if (!ctx || !this.bus || gain < 0.004) return;
    const c = ctx, dur = b.buf.duration;
    let t = anywhere ? Math.random() * (dur - GRAIN) + GRAIN / 2 : b.timeAt(rpm) + (Math.random() * 2 - 1) * JIT;
    t = Math.min(dur - GRAIN / 2 - 0.001, Math.max(GRAIN / 2, t));
    const src = b.rpmAt(t);
    const rate = Math.min(2, Math.max(0.5, rpm / Math.max(1, src)));
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b.buf; s.playbackRate.value = rate;
    // Hann-ish envelope: up over the first half, down over the second (grains overlap 50 %: constant power)
    const len = GRAIN / rate;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + len / 2); g.gain.linearRampToValueAtTime(0, at + len);
    s.connect(g).connect(this.bus);
    s.start(at, t - GRAIN / 2, GRAIN);
  }
  private schedule() {
    if (!ctx || !this.banks || !this.out || !this.on) return;
    const c = ctx, B = BANKS[this.kind], K = this.banks, now = c.currentTime;
    if (this.next < now) this.next = now + 0.005;
    // start-up: a blip from idle up and back as it catches
    const blip = this.startT > 0 ? Math.sin(Math.PI * Math.min(1, (0.9 - this.startT) / 0.7)) * B.idleRpm * 1.6 : 0;
    this.startT = Math.max(0, this.startT - 1 / 60);
    const rpm = Math.max(B.idleRpm * 0.9, this.rpm + blip), red = B.red;
    const lowOn = Math.min(K.on.min, K.off.min);
    // idle bank up to ~1.4x idle, the running banks from there (the low end of a run, pitched down a little)
    const idleW = 1 - smooth(rpm, B.idleRpm * 1.25, Math.max(B.idleRpm * 1.6, lowOn * 0.8));
    const run = 1 - idleW, ld = Math.min(1, Math.max(0, this.load));
    const wOn = Math.sin(ld * Math.PI / 2) * run, wOff = Math.cos(ld * Math.PI / 2) * run;
    const level = (0.55 + 0.45 * Math.min(1, rpm / red)) * (0.72 + 0.28 * ld) * (1 - 0.55 * this.dip);
    this.dip = Math.max(0, this.dip - 0.08);
    while (this.next < now + AHEAD) {
      this.grain(K.idle, this.next, Math.min(rpm, B.idleRpm * 1.6), idleW * level, true);   // idle bank: pitched with the revs, up to 1.6x
      this.grain(K.on, this.next, rpm, wOn * level);
      this.grain(K.off, this.next, rpm, wOff * level * 0.85);
      this.next += HOP;
    }
    // load: open on the gas, duller on the overrun
    this.tone!.frequency.setTargetAtTime(3200 + 6800 * ld + 1500 * Math.min(1, rpm / red), now, 0.06);
    // overrun crackle (superbike): throttle shut, revs high and falling
    if (B.pops && this.popB && ld < 0.2 && rpm > 5000 && this.rpm < this.rpmPrev) {
      this.popT -= 1 / 60;
      if (this.popT <= 0) { this.popT = 0.05 + Math.random() * 0.22; if (Math.random() < 0.55) this.pop(0.18 + 0.25 * Math.min(1, rpm / red), 0.8 + 0.4 * Math.random()); }
    }
    const v = this.speed;
    this.wind?.g.gain.setTargetAtTime(Math.min(0.55, Math.pow(v / 45, 2) * 0.5), now, 0.1);
    this.wind?.f.frequency.setTargetAtTime(500 + v * 18, now, 0.1);
    this.roll?.g.gain.setTargetAtTime(Math.min(0.14, v / 40 * 0.14), now, 0.1);
  }
}
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1))); return t * t * (3 - 2 * t); };

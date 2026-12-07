// Engine sound for the bikes, the way racing games do it: a set of steady, seamless loops, each one the engine held
// at ONE rpm (every 1,000 rpm, on the throttle and off it, plus idle). Every loop plays all the time; the two nearest
// the bike's RPM are faded in and pitched EXACTLY to it (playbackRate = rpm / loop rpm), the on- and off-throttle sets
// blend with the throttle. So the pitch is the drivetrain's RPM at every instant: a gear change drops the sound the
// moment the revs drop, the limiter bounces it, a downshift blips it. (The old banks replayed real road recordings
// whose RPM had been guessed from the audio; the pitch drifted from the gearbox, Diogo: 'not correlating'.)
//   loops: rendered with engine-sim (AngeTheGreat, MIT), a physical engine simulator, held on its dyno:
//          sport = its Suzuki Hayabusa inline-4; dirt = a YZ450F-style 450 single (its TRX520 script re-tuned: 97 x 60.8 mm,
//          12.8:1, race cams, light flywheel, short header, the 'sharp' open-pipe exhaust; the ATV one sounded dead).
//          Scripts + renderer source: tools/engine-sim/.
//          Built by engine-sim-build/render (esrender) + loopify.py (whole engine cycles, crossfaded loop point).
//   pops:  backfiring motorbike pass-by (mudflea2, CC0), the superbike's overrun crackle and quickshifter crack
// Around it: a start-up blip; the shift cut; overrun pops; tyre roll with speed; a panner at the bike.
// In the helmet view (first person on this bike) the panner is crossfaded out for a straight, centred path: the ears
// sit ~0.8 m over the engine there, and that close every lean or turn of the head swung the panner's azimuth from one
// ear to the other (equal-power panning by the direction's sideways part).
import { channelBus } from '../game/settings';
import { onAudioCtx } from './sharedCtx';

type Kind = 'sport' | 'dirt' | 'car';
const SETS: Record<Kind, { man: string; idleRpm: number; red: number; pops: boolean; idle?: number; low?: number; tone?: number; gas?: number }> = {
  sport: { man: 'eng4_sport', idleRpm: 1250, red: 14200, pops: true },    // = the drivetrain's idle / limiter (bike.js)
  dirt: { man: 'eng5_dirt', idleRpm: 2000, red: 11700, pops: false },
  // the BMW: engine-sim's 2JZ inline-6 (a 3.0 straight-six, as the E46's), same loops + logic (Diogo 7 Dec)
  // (idle / low: its idle and low-rev levels; a saloon ticks over quietly, Diogo 7 Dec: 'idle is too loud for car')
  // tone / gas: a muffled road car (its filter well down, less of a jump on the throttle): 'too aggressive for the revs'
  car: { man: 'eng6_car', idleRpm: 850, red: 6800, pops: false, idle: 0.14, low: 0.55, tone: 0.3, gas: 0.6 },
};
const BASE = import.meta.env.BASE_URL;

let ctx: AudioContext | null = null;
onAudioCtx((c) => { ctx = c; });

interface Entry { rpm: number; file: string; len: number }
interface Manifest { on: Entry[]; off: Entry[]; idle: Entry }
const bufs = new Map<string, Promise<AudioBuffer | null>>();
function load(file: string): Promise<AudioBuffer | null> {
  if (!ctx) return Promise.resolve(null);
  if (!bufs.has(file)) bufs.set(file, fetch(`${BASE}assets/sfx/${file}.ogg`).then((r) => r.arrayBuffer()).then((a) => ctx!.decodeAudioData(a)).catch(() => null));
  return bufs.get(file)!;
}
const mans = new Map<string, Promise<Manifest | null>>();
function manifest(name: string) {
  if (!mans.has(name)) mans.set(name, fetch(`${BASE}assets/sfx/${name}.json`).then((r) => r.json()).catch(() => null));
  return mans.get(name)!;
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
  let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = 0.97 * last + 0.03 * w; d[i] = w * 0.5 + last * 3; }
  return (noiseBuf = b);
}

/** One steady loop: always playing, its gain and pitch set every step. */
class Loop {
  readonly g: GainNode; private s: AudioBufferSourceNode;
  constructor(c: AudioContext, buf: AudioBuffer, readonly rpm: number, dest: AudioNode) {
    this.g = c.createGain(); this.g.gain.value = 0; this.g.connect(dest);
    this.s = c.createBufferSource(); this.s.buffer = buf; this.s.loop = true; this.s.connect(this.g);
    this.s.start(c.currentTime, Math.random() * buf.duration);   // random phase: neighbouring loops never line up into a comb
  }
  set(now: number, rpm: number, gain: number) {
    this.s.playbackRate.setTargetAtTime(Math.min(3, Math.max(0.3, rpm / this.rpm)), now, 0.008);
    this.g.gain.setTargetAtTime(gain, now, 0.012);
  }
  stop() { try { this.s.stop(); } catch { /* stopped */ } }
}

/** Weights for a ladder of loops at `rpm`: the nearest one alone across most of the gap, a short equal-power
 *  crossfade around the middle (two pitched loops overlapping for long sounds like two engines). */
function ladder(loops: Loop[], rpm: number): number[] {
  const w = loops.map(() => 0), n = loops.length;
  if (rpm <= loops[0].rpm) { w[0] = 1; return w; }
  if (rpm >= loops[n - 1].rpm) { w[n - 1] = 1; return w; }
  let i = 0; while (i < n - 2 && loops[i + 1].rpm < rpm) i++;
  const t = (rpm - loops[i].rpm) / (loops[i + 1].rpm - loops[i].rpm);
  const u = Math.min(1, Math.max(0, (t - 0.3) / 0.4)), s = u * u * (3 - 2 * u);
  w[i] = Math.cos(s * Math.PI / 2); w[i + 1] = Math.sin(s * Math.PI / 2);
  return w;
}

export class BikeEngine {
  private out: GainNode | null = null;
  private bus: GainNode | null = null;
  private pan: PannerNode | null = null;
  /** The two ways to the bus: through the panner (heard from outside) or straight, centred (riding it in first person). */
  private wet: GainNode | null = null;
  private dry: GainNode | null = null;
  private aboard = -1;
  private tone: BiquadFilterNode | null = null;
  private on_: Loop[] = []; private off_: Loop[] = []; private idle: Loop | null = null;
  private popB: { buf: AudioBuffer; offs: number[]; len: number } | null = null;
  private roll: { g: GainNode; s: AudioBufferSourceNode } | null = null;
  private building = false;
  private on = false;
  private rpm = 0; private rpmPrev = 0;
  private load = 0;
  private dip = 0;
  private startT = 0;
  private popT = 0;
  private speed = 0;
  volume = 0.8;
  constructor(readonly kind: Kind) { void manifest(SETS[kind].man); }
  /** Engine running (being ridden): fades in with a start-up blip / dies down. */
  setRunning(on: boolean) {
    if (on && !this.on) this.startT = 0.9;
    this.on = on;
    if (on) void this.build();
    if (this.out && ctx) this.out.gain.setTargetAtTime(on ? this.volume : 0, ctx.currentTime, on ? 0.05 : 0.35);
    // engine off: once it has died down, stop every loop (rebuilt from the cached buffers when ridden again)
    if (!on) setTimeout(() => { if (!this.on) this.teardown(); }, 2000);
  }
  private teardown() {
    for (const l of [...this.on_, ...this.off_]) l.stop();
    this.idle?.stop(); try { this.roll?.s.stop(); } catch { /* stopped */ } this.on_ = []; this.off_ = []; this.idle = null;
    this.out?.disconnect(); this.wet?.disconnect(); this.dry?.disconnect();
    this.out = null; this.bus = null; this.pan = null; this.wet = null; this.dry = null; this.aboard = -1; this.tone = null; this.roll = null;
  }
  private async build() {
    if (this.out || this.building || !ctx) return;
    this.building = true;
    const S = SETS[this.kind], m = await manifest(S.man);
    if (!m) { this.building = false; return; }
    const all = [...m.on, ...m.off, m.idle];
    const got = await Promise.all(all.map((e) => load(e.file)));
    if (S.pops) this.popB = await pops();
    this.building = false;
    if (!ctx || this.out || got.some((b) => !b)) return;
    const c = ctx, B = new Map(all.map((e, i) => [e.file, got[i]!]));
    this.out = c.createGain(); this.out.gain.value = 0;
    this.pan = c.createPanner(); this.pan.panningModel = 'equalpower'; this.pan.distanceModel = 'inverse'; this.pan.refDistance = 5; this.pan.rolloffFactor = 1.1;
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 12000; this.tone.Q.value = 0.4;
    this.bus = c.createGain(); this.bus.gain.value = 1;
    this.wet = c.createGain(); this.dry = c.createGain(); this.dry.gain.value = 0; this.aboard = -1;
    const vb = channelBus(c, 'vehicles');
    this.bus.connect(this.tone).connect(this.out);
    this.out.connect(this.wet).connect(this.pan).connect(vb);
    this.out.connect(this.dry).connect(vb);
    const mk = (es: Entry[]) => es.slice().sort((a, b) => a.rpm - b.rpm).map((e) => new Loop(c, B.get(e.file)!, e.rpm, this.bus!));
    this.on_ = mk(m.on); this.off_ = mk(m.off); this.idle = new Loop(c, B.get(m.idle.file)!, m.idle.rpm, this.bus);
    // tyre roll: a low rumble growing with speed
    const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 220; fl.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(c.currentTime, Math.random() * 2);
    this.roll = { g, s };
    this.setRunning(this.on);
  }
  /** Bike speed (m/s), for the tyre roll. */
  setSpeed(v: number) { this.speed = Math.abs(v); }
  /** Where the bike and the listener (camera) are, for the panner. `aboard`: the view is the rider's own (first
   *  person on this bike): the engine then comes straight and centred, as level as the panner gives it dead ahead. */
  setPose(p: { x: number; y: number; z: number }, cam?: { position: { x: number; y: number; z: number }; matrixWorld?: { elements: ArrayLike<number> } }, aboard = false) {
    if (!ctx || !this.pan) return;
    const t = ctx.currentTime;
    const k = aboard && cam ? 1 : 0;
    if (k !== this.aboard && this.wet && this.dry) {
      // a short crossfade (the two ways carry the same sound, in phase: no dip, no click); straight in when just built
      const tc = this.aboard < 0 ? 0.001 : 0.03;
      this.aboard = k;
      this.wet.gain.setTargetAtTime(1 - k, t, tc);
      this.dry.gain.setTargetAtTime(k * Math.SQRT1_2, t, tc);   // the panner gives a mono source 0.707 a side dead ahead
    }
    const e = cam?.matrixWorld?.elements, d = e ? { x: -e[8], y: -e[9], z: -e[10] } : { x: 0, y: 0, z: -1 };
    // aboard, the panner's source sits a metre straight ahead of the ears (centred, full level) so its share stays
    // centred while it fades out; from outside it's at the bike
    const s = k && cam ? { x: cam.position.x + d.x, y: cam.position.y + d.y, z: cam.position.z + d.z } : { x: p.x, y: p.y + 0.6, z: p.z };
    this.pan.positionX.setTargetAtTime(s.x, t, 0.02); this.pan.positionY.setTargetAtTime(s.y, t, 0.02); this.pan.positionZ.setTargetAtTime(s.z, t, 0.02);
    if (cam) {
      const L = ctx.listener as AudioListener & { positionX?: AudioParam };
      if (L.positionX) {
        L.positionX.setTargetAtTime(cam.position.x, t, 0.02); L.positionY!.setTargetAtTime(cam.position.y, t, 0.02); L.positionZ!.setTargetAtTime(cam.position.z, t, 0.02);
        L.forwardX!.setTargetAtTime(d.x, t, 0.02); L.forwardY!.setTargetAtTime(d.y, t, 0.02); L.forwardZ!.setTargetAtTime(d.z, t, 0.02);
      }
    }
  }
  /** Called by the bike every physics step (drivetrain): RPM, throttle, gear, shift / limiter cut. */
  update(rpm: number, thr: number, _gear: number, shifting: boolean) {
    if (ctx?.state === 'suspended' && this.on) void ctx.resume();
    this.rpmPrev = this.rpm; this.rpm = rpm;
    this.load += ((thr ? 1 : 0) - this.load) * (thr ? 0.3 : 0.15);
    if (shifting) this.dip = Math.max(this.dip, 0.5);
    this.schedule();
  }
  /** Gear change: the ignition cut (a dip), a quickshifter crack on the way up. */
  shift(d: number) {
    this.dip = 1;
    if (d > 0 && this.kind === 'sport') this.pop(0.3, 1.15);
  }
  private pop(gain: number, rate: number) {
    if (!ctx || !this.popB || !this.out) return;
    const P = this.popB, c = ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = P.buf; s.playbackRate.value = rate * (0.9 + Math.random() * 0.2);
    g.gain.value = gain * (0.6 + Math.random() * 0.4);
    s.connect(g).connect(this.out);
    s.start(c.currentTime + Math.random() * 0.03, P.offs[(Math.random() * P.offs.length) | 0], P.len);
  }
  private schedule() {
    if (!ctx || !this.idle || !this.out || !this.on) return;
    const S = SETS[this.kind], now = ctx.currentTime;
    // start-up: a blip from idle up and back as it catches
    const blip = this.startT > 0 ? Math.sin(Math.PI * Math.min(1, (0.9 - this.startT) / 0.7)) * S.idleRpm * 1.6 : 0;
    this.startT = Math.max(0, this.startT - 1 / 60);
    const rpm = Math.max(S.idleRpm * 0.95, this.rpm + blip), rr = Math.min(1, rpm / S.red);
    const ld = Math.min(1, Math.max(0, this.load));
    // idle loop near idle, the ladders above (off-throttle ladder's bottom rung is the idle itself)
    const idleW = 1 - smooth(rpm, S.idleRpm * 1.15, S.idleRpm * 1.6);
    const run = 1 - idleW;
    const wOn = Math.sin(ld * Math.PI / 2) * run, wOff = Math.cos(ld * Math.PI / 2) * run;
    // loudness: louder with revs and much louder on the gas (the loops are level-matched, the game sets the balance);
    // a dip on the shift / limiter cut
    const cut = 1 - 0.5 * this.dip; this.dip = Math.max(0, this.dip - 0.1);
    const low = S.low ?? 1;
    const gas = S.gas ?? 1;
    const gOn = (0.5 * low + (1 - 0.5 * low) * rr) * cut * (1 - (1 - gas) * (1 - rr)), gOff = (0.32 * low + 0.3 * rr) * cut, gIdle = (S.idle ?? 0.42) * cut;
    this.idle.set(now, rpm, idleW * gIdle);
    const lOn = ladder(this.on_, rpm), lOff = ladder(this.off_, rpm);
    this.on_.forEach((l, i) => l.set(now, rpm, lOn[i] * wOn * gOn));
    this.off_.forEach((l, i) => l.set(now, rpm, lOff[i] * wOff * gOff));
    // open on the gas, a little duller on the overrun
    const tn = S.tone ?? 1;
    this.tone!.frequency.setTargetAtTime((5000 + 9000 * ld + 2000 * rr) * tn + (1 - tn) * 900 * (1 + rr), now, 0.05);
    // overrun crackle (superbike): throttle shut, revs high and falling
    if (S.pops && this.popB && ld < 0.2 && rpm > 6000 && this.rpm < this.rpmPrev) {
      this.popT -= 1 / 60;
      if (this.popT <= 0) { this.popT = 0.06 + Math.random() * 0.25; if (Math.random() < 0.5) this.pop(0.14 + 0.2 * rr, 0.8 + 0.4 * Math.random()); }
    }
    this.roll?.g.gain.setTargetAtTime(Math.min(0.05, this.speed / 40 * 0.05), now, 0.1);
  }
}
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1))); return t * t * (3 - 2 * t); };

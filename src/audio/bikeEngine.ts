// Engine sound for the ridden bike: real recordings (Freesound, CC0 / CC-BY, see public/assets/sfx/credits.json),
// three seamless loops per bike cut from steady stretches (idle / mid / high revs). They crossfade by the simulated
// RPM and pitch only between their own reference revs, so the engine always sounds like a recording, not a synth.
//   sport: Ducati Panigale V4 (rsn267, CC0)        dirt: motocross idle (kyles, CC0) + Yamaha YZ450F on the gas (madmini, CC-BY)
// Throttle on = louder and open; off = engine braking, quieter and duller; a gear change dips it for the shift.

type Kind = 'sport' | 'dirt';
const LAYERS: Record<Kind, { file: string; ref: number }[]> = {
  sport: [{ file: 'eng_sport_idle', ref: 1300 }, { file: 'eng_sport_mid', ref: 4500 }, { file: 'eng_sport_high', ref: 8500 }],
  dirt: [{ file: 'eng_dirt_idle', ref: 1800 }, { file: 'eng_dirt_mid', ref: 6500 }, { file: 'eng_dirt_high', ref: 9500 }],
};
const RED: Record<Kind, number> = { sport: 11500, dirt: 12000 };

let ctx: AudioContext | null = null;
const raw = new Map<string, Promise<ArrayBuffer | null>>();
const decoded = new Map<string, Promise<AudioBuffer | null>>();
function fetchRaw(f: string) {
  if (!raw.has(f)) raw.set(f, fetch(`/assets/sfx/${f}.wav`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  return raw.get(f)!;
}
function buffer(f: string) {
  if (!ctx) return Promise.resolve(null);
  if (!decoded.has(f)) decoded.set(f, fetchRaw(f).then((b) => (b && ctx ? ctx.decodeAudioData(b.slice(0)) : null)).catch(() => null));
  return decoded.get(f)!;
}
// Browsers keep audio off until the player interacts: the context starts on the first key or click.
function startCtx() {
  if (ctx) return;
  try { ctx = new AudioContext(); } catch { ctx = null; }
}
addEventListener('pointerdown', startCtx, { once: true });
addEventListener('keydown', startCtx, { once: true });

export class BikeEngine {
  private out: GainNode | null = null;
  private tone: BiquadFilterNode | null = null;
  private layers: { src: AudioBufferSourceNode; g: GainNode; ref: number }[] = [];
  private building = false;
  private on = false;
  private rpm = 0;
  private thr = 0;
  private dip = 0;
  volume = 0.75;
  constructor(readonly kind: Kind) {
    for (const l of LAYERS[kind]) void fetchRaw(l.file);   // download now, decode once audio is allowed
  }
  /** Engine running (the bike is being ridden): fades in / out. */
  setRunning(on: boolean) {
    this.on = on;
    if (on) void this.build();
    if (this.out && ctx) this.out.gain.setTargetAtTime(on ? this.volume : 0, ctx.currentTime, on ? 0.08 : 0.25);
  }
  private async build() {
    if (this.out || this.building || !ctx) return;
    this.building = true;
    const bufs = await Promise.all(LAYERS[this.kind].map((l) => buffer(l.file)));
    this.building = false;
    if (!ctx || bufs.some((b) => !b) || this.out) return;
    const c = ctx;
    this.out = c.createGain(); this.out.gain.value = 0;
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 6000; this.tone.Q.value = 0.5;
    this.tone.connect(this.out); this.out.connect(c.destination);
    LAYERS[this.kind].forEach((l, i) => {
      const src = c.createBufferSource(); src.buffer = bufs[i]!; src.loop = true;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(g).connect(this.tone!);
      src.start(c.currentTime, Math.random() * bufs[i]!.duration);   // random start: the loops never line up
      this.layers.push({ src, g, ref: l.ref });
    });
    this.setRunning(this.on);
  }
  /** Called by the bike every physics step (bike.audio.update). */
  update(rpm: number, thr: number, _gear: number, shifting: boolean) {
    if (ctx?.state === 'suspended' && this.on) void ctx.resume();
    this.rpm = rpm; this.thr = thr;
    if (shifting) this.dip = 1;
    this.apply();
  }
  /** Gear change: a short dip in the sound (the ignition cut). */
  shift(_d: number) { this.dip = 1; }
  private apply() {
    if (!ctx || !this.out || !this.tone || !this.on) return;
    const t = ctx.currentTime, L = this.layers, rpm = Math.max(L[0].ref * 0.85, this.rpm);
    // crossfade weights on a log-RPM scale between neighbouring layers (equal power)
    const lr = Math.log(rpm);
    const w = L.map(() => 0);
    if (rpm <= L[0].ref) w[0] = 1;
    else if (rpm >= L[L.length - 1].ref) w[L.length - 1] = 1;
    else for (let i = 0; i < L.length - 1; i++) {
      const a = Math.log(L[i].ref), b = Math.log(L[i + 1].ref);
      if (lr >= a && lr <= b) { const k = (lr - a) / (b - a); w[i] = Math.cos(k * Math.PI / 2); w[i + 1] = Math.sin(k * Math.PI / 2); }
    }
    const red = RED[this.kind], load = this.thr ? 1 : 0;
    const level = (0.45 + 0.4 * Math.min(1, rpm / red) + 0.2 * load) * (1 - 0.45 * this.dip);
    L.forEach((l, i) => {
      l.src.playbackRate.setTargetAtTime(Math.min(1.75, Math.max(0.6, rpm / l.ref)), t, 0.03);
      l.g.gain.setTargetAtTime(w[i] * level, t, 0.04);
    });
    // on the gas: open and bright; off the gas (engine braking): muffled
    this.tone.frequency.setTargetAtTime(load ? 9000 : 2600 + 2400 * Math.min(1, rpm / red), t, 0.06);
    this.dip = Math.max(0, this.dip - 0.12);
  }
}

// The rain you hear: real recordings (Freesound, CC0, see public/assets/sfx/credits.json), downloaded the first
// time it rains, looped seamlessly (each file's tail crossfaded into its head).
//   street: hard rain on a paved patio (jongrubbs)   near: drops on concrete close by (DBlover), its share drifting
//   slowly so the two loops (51 s and 30 s) never sound the same twice   roof: hard rain drumming on a car roof,
//   heard from inside (eRobb4)
//   light: light rain in a quiet suburb (PhilllChabbb): a drizzle and ordinary rain are mostly this, the
//   downpour layers come in as it gets heavier
// On foot or on a bike: the street, open. In a car: some roof drumming and a duller street; from the bonnet view
// mostly the roof, the street muffled through the glass. Volume follows the rain's intensity (fades with it).
import { channelBus } from '../game/settings';
import { firstPerson } from '../sim/firstPerson';

type Layer = 'street' | 'near' | 'roof' | 'light';
const FILES: Record<Layer, string> = { street: 'rain_street', near: 'rain_near', roof: 'rain_car_roof', light: 'rain_light' };
// Level trims so the layers sit together (the recordings' RMS: street -31 dB, near -37 dB, roof -34 dB, light ~-39 dB).
const TRIM: Record<Layer, number> = { street: 1, near: 1.9, roof: 1.35, light: 1.6 };
const ss = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let ctx: AudioContext | null = null;
// Browsers keep audio off until the player interacts: the context starts on the first key or click.
function startCtx() {
  if (ctx) return;
  try { ctx = new AudioContext(); } catch { ctx = null; }
}
addEventListener('pointerdown', startCtx, { once: true });
addEventListener('keydown', startCtx, { once: true });
/** The game's audio context once the player has interacted (shared with the thunder, audio/thunder.ts). */
export function audioCtx(): AudioContext | null { return ctx; }

/** A buffer that loops without a seam: the last `fade` seconds are crossfaded (equal power) into the start. */
function loopable(c: AudioContext, b: AudioBuffer, fade = 1.5): AudioBuffer {
  const F = Math.min(Math.floor(fade * b.sampleRate), b.length >> 2), N = b.length - F;
  const out = c.createBuffer(b.numberOfChannels, N, b.sampleRate);
  for (let ch = 0; ch < b.numberOfChannels; ch++) {
    const x = b.getChannelData(ch), y = out.getChannelData(ch);
    y.set(x.subarray(0, N));
    // y[N-1] -> y[0] is x[N-1] -> x[N] (continuous in the recording), then it fades over to the head.
    for (let i = 0; i < F; i++) { const k = (i / F) * Math.PI * 0.5; y[i] = x[i] * Math.sin(k) + x[N + i] * Math.cos(k); }
  }
  return out;
}

export class RainSound {
  volume = 0.6;
  private out: GainNode | null = null;
  private glass: BiquadFilterNode | null = null;
  private g: Partial<Record<Layer, GainNode>> = {};
  private building = false;
  private t = 0;

  /** Every frame. intensity 0..1 (the rain's, eased); inCar: driving a car; inside: from the bonnet view. */
  update(dt: number, intensity: number, inCar: boolean, inside: boolean) {
    inside ||= inCar && firstPerson.k > 0.5;   // first person: the drumming on the roof, the street through the glass
    if (intensity > 0.001) void this.build();
    const c = ctx;
    if (!c || !this.out || !this.glass) return;
    if (c.state === 'suspended' && intensity > 0.01) void c.resume();
    this.t += dt;
    const now = c.currentTime;
    // full downpour (1) as before; lighter rain is the light layer, the downpour's layers fading in over it
    const r = intensity;
    this.out.gain.setTargetAtTime(this.volume * (0.35 + 0.65 * r) * ss(r, 0, 0.06), now, 0.25);
    const drift = 0.5 + 0.5 * Math.sin(this.t * 0.13) * Math.sin(this.t * 0.047 + 1.1);
    const heavy = ss(r, 0.3, 0.85);
    const street = (inside ? 0.55 : inCar ? 0.8 : 1) * heavy;
    const near = (inCar ? 0 : 0.3 + 0.45 * drift) * ss(r, 0.15, 0.6);
    const roof = (inside ? 1 : inCar ? 0.35 : 0) * (0.25 + 0.75 * r);
    const light = (inside ? 0.35 : inCar ? 0.6 : 1) * (1 - 0.75 * ss(r, 0.45, 0.95));
    this.g.street?.gain.setTargetAtTime(street * TRIM.street, now, 0.3);
    this.g.near?.gain.setTargetAtTime(near * TRIM.near, now, inCar ? 0.3 : 1.5);
    this.g.roof?.gain.setTargetAtTime(roof * TRIM.roof, now, 0.3);
    this.g.light?.gain.setTargetAtTime(light * TRIM.light, now, 0.3);
    this.glass.frequency.setTargetAtTime(inside ? 1800 : inCar ? 7000 : 18000, now, 0.2);
  }

  /** Test hook: what is playing. */
  state() {
    return { ctx: ctx?.state ?? 'none', built: !!this.out, out: this.out?.gain.value ?? 0, layers: Object.fromEntries(Object.entries(this.g).map(([k, n]) => [k, +n!.gain.value.toFixed(3)])) };
  }

  private async build() {
    if (this.out || this.building || !ctx) return;
    this.building = true;
    const c = ctx;
    const names = Object.keys(FILES) as Layer[];
    const bufs = await Promise.all(names.map((n) => fetch(`/assets/sfx/${FILES[n]}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => (a ? c.decodeAudioData(a) : null)).catch(() => null)));
    this.building = false;
    if (this.out || bufs.every((b) => !b)) return;
    this.out = c.createGain(); this.out.gain.value = 0;
    this.glass = c.createBiquadFilter(); this.glass.type = 'lowpass'; this.glass.frequency.value = 18000; this.glass.Q.value = 0.4;
    this.glass.connect(this.out); this.out.connect(channelBus(c, 'ambient'));
    names.forEach((n, i) => {
      const b = bufs[i];
      if (!b) return;
      const src = c.createBufferSource(); src.buffer = loopable(c, b); src.loop = true;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(g).connect(n === 'roof' ? this.out! : this.glass!);   // the roof is heard inside: not muffled
      src.start(c.currentTime, Math.random() * src.buffer.duration);
      this.g[n] = g;
    });
  }
}

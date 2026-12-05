// The wipers as heard from the driver's seat: real recordings (Freesound, see public/assets/sfx/credits.json).
//   strokes: wipers wiping, recorded inside a car, quite muffled (RutgerMuller, CC0): the blade's swish and the thump
//     at the end of each stroke
//   motor: a wiper mechanism's whir from inside a Mini Cooper (d.n.audio.uk, CC-BY 4.0)
// Both recordings are cut into single strokes where they really are (the loudness envelope's peaks, one a stroke),
// and every stroke of the wipers on screen plays one, stretched a little to its length: the sound starts and ends
// with the blade. Full in first person; quieter and duller from the chase camera (the wipers are outside the glass).
// The rain drumming on the roof and the muffled town around you are rain.ts's and ambience.ts's (first person
// counts as the inside view there).
import { audioCtx } from './rain';
import { channelBus } from '../game/settings';
import type { Wipers } from '../sim/car/wipers';

interface Cut { buf: AudioBuffer; segs: [number, number][]; next: number }

/** Single strokes in a recording of wipers running: between the dips of its loudness, one peak each. */
function strokesOf(b: AudioBuffer): [number, number][] {
  const sr = b.sampleRate, hop = Math.floor(sr * 0.01), x = b.getChannelData(0), n = Math.floor(x.length / hop);
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) s += x[j] * x[j]; env[i] = Math.sqrt(s / hop); }
  // smooth over ~80 ms
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { s += env[j]; c++; } sm[i] = s / c; }
  let mx = 0; for (const v of sm) mx = Math.max(mx, v);
  const peaks: number[] = [];
  for (let i = 1; i < n - 1; i++) {
    if (sm[i] < 0.45 * mx || sm[i] < sm[i - 1] || sm[i] < sm[i + 1]) continue;
    if (peaks.length && i - peaks[peaks.length - 1] < 35) { if (sm[i] > sm[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = i; continue; }
    peaks.push(i);
  }
  const cuts: number[] = [];
  for (let k = 0; k < peaks.length - 1; k++) {
    let lo = peaks[k], v = Infinity;
    for (let i = peaks[k]; i < peaks[k + 1]; i++) if (sm[i] < v) { v = sm[i]; lo = i; }
    cuts.push(lo);
  }
  const segs: [number, number][] = [];
  for (let k = 0; k < cuts.length - 1; k++) {
    const a = (cuts[k] * hop) / sr, z = (cuts[k + 1] * hop) / sr;
    if (z - a > 0.3 && z - a < 2.5) segs.push([a, z]);
  }
  if (segs.length < 2) for (let t = 0; t + 0.7 < b.duration; t += 0.7) segs.push([t, t + 0.7]);   // no clear strokes: even cuts
  return segs;
}

export class CabinSound {
  volume = 1;
  private strokes: Cut | null = null;
  private motor: Cut | null = null;
  private loading = false;
  private out: GainNode | null = null;
  private tone: BiquadFilterNode | null = null;

  /** Every frame: the wipers (their strokes this frame), how far into first person (0..1), and whether in the car. */
  update(_dt: number, wipers: Wipers | null, inside: number, inCar: boolean) {
    const c = audioCtx();
    if (!c || !wipers || !inCar) return;
    if (wipers.mode !== 'off' && !this.loading) void this.load(c);
    if (!this.out || !this.tone) return;
    this.out.gain.setTargetAtTime(this.volume * (0.22 + 0.78 * inside), c.currentTime, 0.15);
    this.tone.frequency.setTargetAtTime(2600 + 15000 * inside, c.currentTime, 0.15);
    for (const s of wipers.strokes) {
      if (this.strokes) this.play(c, this.strokes, s.seconds, 0.9);
      if (this.motor) this.play(c, this.motor, s.seconds, 0.32);
    }
  }

  private play(c: AudioContext, cut: Cut, seconds: number, gain: number) {
    const [a, z] = cut.segs[cut.next];
    cut.next = (cut.next + 1 + (Math.random() < 0.3 ? 1 : 0)) % cut.segs.length;
    const len = z - a, rate = Math.min(1.2, Math.max(0.85, len / Math.max(0.2, seconds)));
    const src = c.createBufferSource(); src.buffer = cut.buf; src.playbackRate.value = rate;
    const g = c.createGain(), t0 = c.currentTime, dur = len / rate;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.setValueAtTime(gain, t0 + Math.max(0.03, dur - 0.05)); g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(g).connect(this.tone!);
    src.start(t0, a, len + 0.01);
  }

  private async load(c: AudioContext) {
    this.loading = true;
    const get = (n: string) => fetch(`/assets/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => (a ? c.decodeAudioData(a) : null)).catch(() => null);
    const [s, m] = await Promise.all([get('wiper_in_car'), get('wiper_motor')]);
    this.out = c.createGain(); this.out.gain.value = 0;
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 18000; this.tone.Q.value = 0.5;
    this.tone.connect(this.out).connect(channelBus(c, 'vehicles'));
    if (s) this.strokes = { buf: s, segs: strokesOf(s), next: 0 };
    if (m) this.motor = { buf: m, segs: strokesOf(m), next: 0 };
    // (loading stays set: fetched once, whatever came back)
  }

  /** Test hook: the cuts found in each recording. */
  state() { return { strokes: this.strokes?.segs.map(([a, z]) => +(z - a).toFixed(2)) ?? null, motor: this.motor?.segs.map(([a, z]) => +(z - a).toFixed(2)) ?? null }; }
}

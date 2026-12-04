// The town you hear all the time, under everything else: real recordings (Freesound, see
// public/assets/sfx/credits.json; trimmed to loops and re-encoded smaller):
//   day: a café street in Lisbon, people talking in Portuguese, a radio, traffic going by (corkob, CC0)
//   night: a quiet Lisbon street at night, Cais do Sodré (abomfim, CC0)
//   crickets: a summer night's crickets, louder away from the centre (Defelozedd94, CC0)
//   gulls: a harbour's gulls, by the river and the marina (Further_Roman, CC0)
//   wind: a howling wind in a storm (DBlover, CC0)
//   swifts: a screaming flock of swifts passing over, now and then on summer days, most at the golden hour
//     (dobroide, CC-BY 4.0)
// The day and night beds crossfade with the light; rain drowns the town out (and sends people indoors); in a car
// it is muffled through the glass. Every loop starts at a random point and loops without a seam.
import { channelBus } from '../game/settings';
import * as THREE from 'three';
import { audioCtx } from './rain';
import type { Terrain } from '../world/ground';

type Bed = 'day' | 'night' | 'crickets' | 'gulls' | 'wind';
const FILES: Record<Bed, string> = { day: 'amb_day', night: 'amb_night', crickets: 'amb_crickets', gulls: 'amb_gulls', wind: 'amb_wind' };
/** Level trims: each recording's average loudness brought to where it sits in the mix (day -33.5 dB, night -37.7,
 *  crickets -33, gulls -18.9, wind -19.4 dBFS on average). */
const TRIM: Record<Bed, number> = { day: 0.75, night: 0.8, crickets: 0.32, gulls: 0.12, wind: 0.32 };
const ss = THREE.MathUtils.smoothstep;

/** Crossfade the last `fade` seconds into the start: a loop with no seam. */
function loopable(c: AudioContext, b: AudioBuffer, fade = 2): AudioBuffer {
  const F = Math.min(Math.floor(fade * b.sampleRate), b.length >> 2), N = b.length - F;
  const out = c.createBuffer(b.numberOfChannels, N, b.sampleRate);
  for (let ch = 0; ch < b.numberOfChannels; ch++) {
    const x = b.getChannelData(ch), y = out.getChannelData(ch);
    y.set(x.subarray(0, N));
    for (let i = 0; i < F; i++) { const k = (i / F) * Math.PI * 0.5; y[i] = x[i] * Math.sin(k) + x[N + i] * Math.cos(k); }
  }
  return out;
}

export interface AmbienceState {
  /** 0 day .. 1 night. */
  night: number;
  /** The golden hour (0..1): swifts. */
  golden: number;
  /** Rain 0..1, and the wind (1 = a rainy day's, 1.6 a storm's). */
  rain: number; wind: number;
  /** 0 open air, 0.5 in a car, 1 the bonnet view. */
  muffle: number;
}

export class Ambience {
  volume = 1;
  private out: GainNode | null = null;
  private glass: BiquadFilterNode | null = null;
  private g: Partial<Record<Bed, GainNode>> = {};
  private swifts: AudioBuffer | null = null;
  private building = false;
  private failed = false;
  private water = 0;
  private waterAt = 0;
  private town = 1;
  private nextSwifts = 20;
  private high = 0;

  constructor(private terrain: Terrain) {}

  /** Every frame: where you hear from, and the world's state. */
  update(dt: number, eye: THREE.Vector3, s: AmbienceState) {
    void this.build();
    const c = audioCtx();
    if (!c || !this.out || !this.glass) return;
    const now = c.currentTime;
    // How much river is around (sampled a few times a second): 16 points at 40 m and 120 m.
    if ((this.waterAt -= dt) <= 0) {
      this.waterAt = 0.5;
      let w = 0;
      for (let i = 0; i < 16; i++) {
        const a = (i / 8) * Math.PI, r = i % 2 ? 120 : 40;
        if (this.terrain.isWater(eye.x + Math.cos(a) * r, eye.z + Math.sin(a) * r)) w += i % 2 ? 0.6 : 1.4;
      }
      this.water = Math.min(1, w / 6);
      // the town: busy in the grid around the praça, thinner out at the edges and high up
      const d = Math.hypot(eye.x, eye.z);
      const up = eye.y - this.terrain.heightAt(eye.x, eye.z);
      this.high = ss(up, 25, 120);
      this.town = (1 - 0.65 * ss(d, 500, 1600)) * (1 - 0.7 * this.high);
    }
    const dry = 1 - 0.85 * ss(s.rain, 0.05, 0.6);           // people go in, the rain covers the rest
    const day = 1 - s.night;
    const out = this.volume * (s.muffle >= 1 ? 0.35 : s.muffle > 0 ? 0.5 : 1);
    this.out.gain.setTargetAtTime(out, now, 0.4);
    this.glass.frequency.setTargetAtTime(s.muffle >= 1 ? 700 : s.muffle > 0 ? 1400 : 18000, now, 0.25);
    const set = (b: Bed, k: number) => this.g[b]?.gain.setTargetAtTime(Math.max(0, k) * TRIM[b], now, 1.2);
    set('day', day * this.town * dry);
    set('night', s.night * this.town * dry);
    set('crickets', ss(s.night, 0.55, 0.9) * (0.45 + 0.55 * (1 - this.town)) * (1 - ss(s.rain, 0.02, 0.3)));
    set('gulls', this.water * (0.35 + 0.65 * day) * (1 - 0.7 * ss(s.rain, 0.1, 0.7)));
    set('wind', ss(s.wind * s.rain, 0.75, 1.5) + 0.35 * this.high);   // a storm's wind; and up high, the wind
    // swifts: now and then on a dry summer day, most at the golden hour
    if ((this.nextSwifts -= dt) <= 0) {
      this.nextSwifts = 20 + Math.random() * 50 / (1 + 2 * s.golden);
      if (this.swifts && day > 0.5 && s.rain < 0.05 && s.muffle < 1) this.flock(c, 0.18 + 0.15 * Math.random() * (1 + s.golden));
    }
  }

  /** Test hook: what is playing. */
  state() {
    return { built: !!this.out, water: +this.water.toFixed(2), town: +this.town.toFixed(2), beds: Object.fromEntries(Object.entries(this.g).map(([k, n]) => [k, +n!.gain.value.toFixed(3)])) };
  }

  private flock(c: AudioContext, gain: number) {
    const src = c.createBufferSource(); src.buffer = this.swifts;
    src.playbackRate.value = 0.92 + Math.random() * 0.16;
    const g = c.createGain(); g.gain.value = gain;
    const pan = c.createStereoPanner(); pan.pan.value = (Math.random() - 0.5) * 1.4;
    src.connect(g).connect(pan).connect(this.glass!);
    src.start();
  }

  private async build() {
    const c = audioCtx();
    if (this.out || this.building || this.failed || !c) return;
    this.building = true;
    const load = (n: string) => fetch(`/assets/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((a) => (a ? c.decodeAudioData(a) : null)).catch(() => null);
    const names = Object.keys(FILES) as Bed[];
    const bufs = await Promise.all(names.map((n) => load(FILES[n])));
    this.swifts = await load('amb_swifts');
    this.building = false;
    if (bufs.every((b) => !b)) { this.failed = true; return; }   // offline: stay quiet, don't fetch every frame
    if (this.out) return;
    this.out = c.createGain(); this.out.gain.value = 0;
    this.glass = c.createBiquadFilter(); this.glass.type = 'lowpass'; this.glass.frequency.value = 18000; this.glass.Q.value = 0.4;
    this.glass.connect(this.out); this.out.connect(channelBus(c, 'ambient'));
    names.forEach((n, i) => {
      const b = bufs[i];
      if (!b) return;
      const src = c.createBufferSource(); src.buffer = loopable(c, b); src.loop = true;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(g).connect(this.glass!);
      src.start(c.currentTime, Math.random() * src.buffer.duration);
      this.g[n] = g;
    });
  }
}

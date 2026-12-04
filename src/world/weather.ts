// The weather: six levels from a clear sky to a thunderstorm, changing on their own.
//   Céu limpo, Nublado (a grey lid, dry), Chuvisco (fine slow drops, the street only darkens), Chuva, Chuva forte
//   (puddles, distant thunder), Tempestade (the full downpour, gusts, lightning near and far).
// The automatic weather is the same for everyone at the same moment: it is a random walk over the levels in
// 6-minute steps, seeded by the UTC day, so every player in town (and later every client online) sees the same
// rain without asking a server. It favours fair weather (about half the time clear, a storm a few per cent) and
// climbs and falls one level at a time, so a storm builds from rain and clears through it. Y steps through the
// levels by hand and back to automatic.
// A strike: a flash in 1-4 return strokes lighting the clouds (sky.ts) and the town from above (rain.ts), a bolt on
// the sky for the nearer ones (lightning.ts), and its thunder at the speed of sound (audio/thunder.ts).
import * as THREE from 'three';
import type { Rain } from './rain';
import type { SkySystem } from './sky';
import { rainUniforms } from './rain/shared';
import { Bolt } from './lightning';
import { Thunder } from '../audio/thunder';

export interface WeatherLevel {
  id: string;
  /** Shown on screen (pt-PT). */
  name: string;
  rain: number; cloud: number; wind: number;
  /** Lightning strikes a minute, and the share of them close enough to see the bolt. */
  strikes: number; near: number;
}

export const LEVELS: WeatherLevel[] = [
  { id: 'limpo', name: 'Céu limpo', rain: 0, cloud: 0, wind: 1, strikes: 0, near: 0 },
  { id: 'nublado', name: 'Nublado', rain: 0, cloud: 0.6, wind: 1, strikes: 0, near: 0 },
  { id: 'chuvisco', name: 'Chuvisco', rain: 0.22, cloud: 0.82, wind: 0.8, strikes: 0, near: 0 },
  { id: 'chuva', name: 'Chuva', rain: 0.45, cloud: 0.95, wind: 1, strikes: 0, near: 0 },
  { id: 'forte', name: 'Chuva forte', rain: 0.72, cloud: 1, wind: 1.25, strikes: 0.9, near: 0.15 },
  { id: 'tempestade', name: 'Tempestade', rain: 1, cloud: 1, wind: 1.6, strikes: 4, near: 0.5 },
];
const STEP_MS = 6 * 60e3;
/** The walk starts here (clear) and runs on step by step: the same for everyone, never jumping. */
const EPOCH = Date.UTC(2026, 0, 1);
/** The walk: chance to go up a level, down a level (the rest: stay). */
const UP = 0.24, UP_FROM_CLEAR = 0.18, DOWN = 0.38;

/** A stable random number in [0, 1) for a step (one round of mulberry32). */
function hash(n: number): number {
  let t = Math.imul(n ^ 0x5bd1e995, 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let walkStep = -1, walkLv = 0;
/** The automatic level at a moment (ms since 1970, UTC). Walked on from the last call (the first walks ~100k steps,
 *  about a millisecond). */
export function autoLevel(ms: number): number {
  const step = Math.max(0, Math.floor((ms - EPOCH) / STEP_MS));
  if (step < walkStep) { walkStep = -1; walkLv = 0; }
  for (let s = walkStep + 1; s <= step; s++) {
    const r = hash(s);
    if (r < (walkLv === 0 ? UP_FROM_CLEAR : UP)) walkLv = Math.min(LEVELS.length - 1, walkLv + 1);
    else if (r > 1 - DOWN) walkLv = Math.max(0, walkLv - 1);
  }
  walkStep = step;
  return walkLv;
}

interface Strike { t: number; strokes: { at: number; a: number }[]; amp: number; dist: number; bolt: boolean }

export class Weather {
  /** null: automatic; otherwise the level held by hand (Y). */
  manual: number | null = null;
  level = 0;
  readonly thunder = new Thunder();
  readonly bolt: Bolt;
  /** Tests: freeze the strike's clock at this many seconds after it. */
  hold: number | null = null;
  private strike: Strike | null = null;
  private nextStrike = 8;
  private flashDir = new THREE.Vector3();
  private v = new THREE.Vector3();
  private autoAt = -1;
  private autoLv = 0;
  private flash = 0;

  constructor(private rain: Rain, private sky: SkySystem, scene: THREE.Scene, renderer: THREE.WebGLRenderer, private camera: THREE.Camera) {
    this.bolt = new Bolt(scene, renderer);
    const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('tempo');
    const i = LEVELS.findIndex((l) => l.id === q);
    if (i >= 0) this.manual = i;
    this.level = this.manual ?? autoLevel(Date.now());
    this.apply(true);
  }

  get name() { return LEVELS[this.level].name; }

  /** Y: the next level up, held; after the storm, back to automatic. Returns what to show. */
  cycle(): string {
    const cur = this.manual ?? this.level;
    if (this.manual !== null && cur === LEVELS.length - 1) {
      this.manual = null;
      this.level = autoLevel(Date.now());
      this.apply(false);
      return `Tempo automático (${this.name})`;
    }
    this.manual = (cur + 1) % LEVELS.length;
    this.level = this.manual;
    this.apply(false);
    return this.name;
  }

  /** Hold a level (tests / console): index or id; null = automatic. */
  set(lv: number | string | null) {
    this.manual = lv === null ? null : typeof lv === 'number' ? lv : Math.max(0, LEVELS.findIndex((l) => l.id === lv));
    this.level = this.manual ?? autoLevel(Date.now());
    this.apply(true);
  }

  /** Point the rain at the current level; by hand it changes in seconds, on its own over about a minute. */
  private apply(snap: boolean) {
    const L = LEVELS[this.level];
    this.rain.set(L.rain, L.cloud, L.wind);
    this.rain.ease = this.manual !== null ? 0.5 : 0.05;
    if (snap) { this.rain.intensity = L.rain; this.rain.cloud = Math.max(L.cloud, L.rain > 0 ? 0.6 : 0); this.rain.wind = L.wind; this.rain.settle(); }
    if (L.strikes > 0) this.thunder.preload();
  }

  /** Every frame, before rain.update. muffle: 0 outside, 0.5 in a car, 1 the bonnet view. */
  update(dt: number, muffle: number) {
    // automatic: look at the clock now and then
    if (this.manual === null && (this.autoAt -= dt) <= 0) {
      this.autoAt = 5;
      const lv = autoLevel(Date.now());
      if (lv !== this.autoLv || lv !== this.level) { this.autoLv = lv; this.level = lv; this.apply(false); }
    }
    this.thunder.setMuffle(muffle);
    const L = LEVELS[this.level];
    // strikes: a Poisson process at the level's rate, once the storm has really arrived
    const ready = this.rain.intensity > 0.6 * L.rain && L.strikes > 0;
    if (ready && this.hold === null && (this.nextStrike -= dt) <= 0) {
      this.nextStrike = -Math.log(1 - Math.random() * 0.98) * 60 / L.strikes;
      this.fire(Math.random() < L.near ? (Math.random() < 0.35 ? 350 + Math.random() * 900 : 1300 + Math.random() * 2500) : 4000 + Math.random() * 8000);
    }
    this.tickStrike(dt);
    // A rainbow: the sun back out (and under 42 deg, or the bow is below the horizon) within a few minutes of rain.
    if (this.rain.intensity > 0.15) this.bowMem = 1;
    else this.bowMem = Math.max(0, this.bowMem - dt / 150);
    const e = this.sky.sunElev, sun = THREE.MathUtils.smoothstep(e, 1, 6) * (1 - THREE.MathUtils.smoothstep(e, 34, 41));
    const clear = 1 - THREE.MathUtils.smoothstep(this.rain.cloud, 0.35, 0.7);
    const bow = this.bowForce ?? this.bowMem * sun * clear * (1 - THREE.MathUtils.smoothstep(this.rain.intensity, 0.2, 0.5));
    this.sky.setRainbow(bow * (1 - this.sky.preset.night));
  }

  /** Tests: force a rainbow (0..1), null = by the weather. */
  bowForce: number | null = null;
  private bowMem = 0;

  /** A strike `dist` metres away; az: its azimuth (radians, world (cos, 0, sin)); default: mostly ahead of you. */
  fire(dist: number, az?: number) {
    if (az === undefined) {
      this.camera.getWorldDirection(this.v);
      const ahead = Math.atan2(this.v.z, this.v.x);
      az = Math.random() < 0.6 ? ahead + (Math.random() - 0.5) * 2.0 : Math.random() * Math.PI * 2;
    }
    // 1-4 return strokes down the same channel, 40-140 ms apart: the first brightest
    const strokes = [{ at: 0, a: 1 }];
    const n = 1 + Math.floor(Math.random() * 3.5);
    for (let i = 1; i < n; i++) strokes.push({ at: strokes[i - 1].at + 0.04 + Math.random() * 0.1, a: 0.45 + 0.45 * Math.random() });
    // flash on the town (bounce irradiance, linear): a close one whitens the street for a blink, far ones flicker
    const amp = Math.min(0.9, 0.5 * Math.pow(800 / dist, 1.4));
    const bolt = dist < 5000 && Math.random() < 0.85;
    this.strike = { t: 0, strokes, amp, dist, bolt };
    // where the clouds light up: over the strike, at the cloud base
    this.flashDir.set(Math.cos(az) * dist, 1500, Math.sin(az) * dist).normalize();
    if (bolt) this.bolt.grow(dist, az, 1300 + Math.random() * 600);
    this.thunder.strike(dist);
  }

  private tickStrike(dt: number) {
    const s = this.strike;
    let f = 0;
    if (s) {
      s.t = this.hold ?? s.t + dt;
      // each return stroke: instant, gone in ~60 ms
      for (const k of s.strokes) { const u = s.t - k.at; if (u >= 0) f += k.a * Math.exp(-u / 0.055); }
      if (s.t > s.strokes[s.strokes.length - 1].at + 0.6 && this.hold === null) this.strike = null;
    }
    // by day the clouds are already bright: the flash barely shows on them or the town (the bolt still does)
    const day = THREE.MathUtils.lerp(1, 0.3, this.sky.dayK);
    f *= day;
    this.flash = s ? f * s.amp : 0;
    // the rain swallows the farther bolts, but not all of them
    const vis = s ? 0.35 + 0.65 * Math.exp(-Math.pow(s.dist / 4000, 2)) : 0;
    this.bolt.update(s && s.bolt ? Math.min(1.4, f / day) * 26 * vis : 0, s ? THREE.MathUtils.clamp(9 * Math.pow(1000 / s.dist, 0.5), 3, 12) : 5);
    this.sky.setFlash(s ? f * Math.min(0.9, 0.7 * Math.pow(1500 / s.dist, 0.8)) : 0, this.flashDir);
  }

  /** The flash's light on the town this frame (pass to rain.weather) and on the rain streaks. */
  light(): number {
    const f = this.flash;
    if (f > 0 && this.rain.mesh.visible) {   // (rain.update set these this frame)
      const a = rainUniforms.uRainAmb.value;
      a.addScalar(f * 0.35);
      rainUniforms.uRainSkyZ.value.addScalar(f * 0.4);
    }
    return f;
  }
}

// Thunder: real recordings (Freesound, CC0, see public/assets/sfx/credits.json), picked by how far the strike is
//   close (< 1.3 km): a sharp crack and its roll: "Thunder, Close", "Thunderclap" (Fission9), "Closeup Thunder
//     Strike 01" (loganzsound)
//   mid (1.3-3.5 km): a crack and a long roll (TRP)
//   far (> 3.5 km): low rumbles (Fission9's "Distant Thunder" 2-4)
// It arrives at the speed of sound after the flash (3 s a kilometre): each file starts so its first crack lands at
// distance / 343 m/s. Inside a car it is duller and quieter.
import { channelBus } from '../game/settings';
import { audioCtx } from './rain';
import { firstPerson } from '../sim/firstPerson';

type Band = 'close' | 'mid' | 'far';
/** Each recording: where its crack / rumble starts (s, measured) and its loudest 50 ms (dBFS), to level them. */
const FILES: Record<Band, { name: string; on: number; db: number }[]> = {
  close: [
    { name: 'thunder_close_1', on: 0.75, db: -14.7 },
    { name: 'thunder_close_2', on: 0.65, db: -7.4 },
    { name: 'thunder_close_3', on: 0.85, db: -18.5 },
  ],
  mid: [{ name: 'thunder_mid_1', on: 2.85, db: -13.3 }],
  far: [
    { name: 'thunder_far_1', on: 0.55, db: -21.1 },
    { name: 'thunder_far_2', on: 4.45, db: -14.1 },
    { name: 'thunder_far_3', on: 3.0, db: -20.5 },
  ],
};
/** Loudest moment each band is levelled to (dBFS), before the distance within the band. */
const LEVEL: Record<Band, number> = { close: -9, mid: -15, far: -21 };
const SOUND = 343;

export class Thunder {
  volume = 0.9;
  private bufs = new Map<string, AudioBuffer>();
  private loading = false;
  private out: GainNode | null = null;
  private glass: BiquadFilterNode | null = null;
  private last: Record<Band, number> = { close: -1, mid: -1, far: -1 };

  /** Fetch and decode the recordings (call when a storm is coming). */
  preload() {
    const c = audioCtx();
    if (!c || this.loading) return;
    this.loading = true;
    for (const list of Object.values(FILES)) for (const f of list) {
      void fetch(`/assets/sfx/${f.name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((a) => (a ? c.decodeAudioData(a) : null)).then((b) => { if (b) this.bufs.set(f.name, b); }).catch(() => {});
    }
  }

  /** Where you hear it from: open air (0), in a car (0.5), the bonnet view inside (1). */
  setMuffle(k: number) {
    if (k > 0 && firstPerson.k > 0.5) k = 1;   // first person in the car: heard through the roof and the glass
    const c = audioCtx();
    if (!c || !this.glass) return;
    this.glass.frequency.setTargetAtTime(k >= 1 ? 900 : k > 0 ? 2500 : 16000, c.currentTime, 0.2);
    this.out!.gain.setTargetAtTime(this.volume * (k >= 1 ? 0.6 : k > 0 ? 0.75 : 1), c.currentTime, 0.2);
  }

  /** A strike `dist` metres away (heard after dist / 343 s). */
  strike(dist: number) {
    const c = audioCtx();
    if (!c) return;
    this.preload();
    if (c.state === 'suspended') void c.resume();
    if (!this.out) {
      this.out = c.createGain(); this.out.gain.value = this.volume;
      this.glass = c.createBiquadFilter(); this.glass.type = 'lowpass'; this.glass.frequency.value = 16000; this.glass.Q.value = 0.3;
      this.glass.connect(this.out); this.out.connect(channelBus(c, 'ambient'));
    }
    const band: Band = dist < 1300 ? 'close' : dist < 3500 ? 'mid' : 'far';
    const list = FILES[band];
    // not the same recording twice running
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.last[band]) i = (i + 1) % list.length;
    this.last[band] = i;
    const f = list[i], buf = this.bufs.get(f.name);
    if (!buf) return;
    // within the band: farther is quieter (about -6 dB per doubling of distance, eased)
    const ref = band === 'close' ? 600 : band === 'mid' ? 2000 : 5000;
    const db = LEVEL[band] - f.db - 14 * Math.log10(Math.max(dist, 200) / ref);
    const src = c.createBufferSource(); src.buffer = buf;
    src.playbackRate.value = 0.94 + Math.random() * 0.1;   // no two the same
    const g = c.createGain(); g.gain.value = Math.min(4, Math.pow(10, db / 20));
    src.connect(g).connect(this.glass!);
    const at = dist / SOUND - f.on / src.playbackRate.value;
    if (at >= 0) src.start(c.currentTime + at);
    else src.start(c.currentTime, -at * src.playbackRate.value);
  }
}

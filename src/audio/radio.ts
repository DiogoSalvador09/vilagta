// Live radio: real Portuguese stations, plus the Algarve and Huelva (Ayamonte is across the river).
import { channelGain } from '../game/settings';
export interface Station { id: string; name: string; url: string; region?: string }

/** Station logo tile (public/assets/radio), or null where the station publishes none we can use (name tile). */
const LOGOS: Record<string, string> = {
  comercial: 'comercial.jpg', rfm: 'rfm.jpg', cidade: 'cidade.jpg', megahits: 'megahits.jpg', antena3: 'antena3.jpg',
  antena1: 'antena1.jpg', rr: 'rr.jpg', tsf: 'tsf.jpg', horizonte: 'horizonte.jpg', canalsur: 'canalsur.jpg', rua: 'rua.svg',
};
export const stationLogo = (s: Station | null) => (s && LOGOS[s.id] ? import.meta.env.BASE_URL + 'assets/radio/' + LOGOS[s.id] : null);

export const STATIONS: Station[] = [
  { id: 'comercial', name: 'Rádio Comercial', url: 'https://stream-icy.bauermedia.pt/comercial.mp3' },
  { id: 'm80', name: 'M80', url: 'https://stream-icy.bauermedia.pt/m80.mp3' },
  { id: 'rfm', name: 'RFM', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RFM.mp3' },
  { id: 'cidade', name: 'Cidade FM', url: 'https://stream-icy.bauermedia.pt/cidade.mp3' },
  { id: 'megahits', name: 'Mega Hits', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/MEGA_HITSAAC.aac' },
  { id: 'smooth', name: 'Smooth FM', url: 'https://stream-icy.bauermedia.pt/smooth.mp3' },
  { id: 'antena3', name: 'Antena 3', url: 'https://radiocast.rtp.pt/antena380a.mp3' },
  { id: 'antena1', name: 'Antena 1', url: 'https://radiocast.rtp.pt/antena180a.mp3' },
  { id: 'rr', name: 'Renascença', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_RENASCENCAAAC.aac' },
  { id: 'tsf', name: 'TSF', url: 'https://tsfdirecto.tsf.pt/tsfdirecto.aac' },
  { id: 'horizonte', name: 'Horizonte Algarve', url: 'https://centova.radio.com.pt/proxy/458?mp=%2Fstream', region: 'Tavira' },
  { id: 'rua', name: 'RUA FM', url: 'https://centova.radio.com.pt/proxy/037?mp=/stream', region: 'Faro' },
  { id: 'canalsur', name: 'Canal Sur Huelva', url: 'https://rtva-live-radio.flumotion.com/rtva/csrhue.mp3', region: 'Huelva' },
];

export class Radio {
  private audio = new Audio();
  /** -1 = radio off */
  index = -1;
  /** Saved between visits; default ~0.2 (live streams are mastered loud). */
  volume = Math.min(1, Math.max(0, Number(localStorage.getItem('vila.radioVol') ?? 0.2)));
  onChange?: (s: Station | null) => void;

  constructor() {
    this.audio.preload = 'none';
    this.audio.volume = this.volume;
  }

  get station(): Station | null { return this.index >= 0 ? STATIONS[this.index] : null; }

  tune(i: number) {
    this.index = i;
    if (i < 0) { this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); }
    else {
      this.audio.src = STATIONS[i].url;
      if (this.inVehicle) this.audio.play().catch(() => { /* blocked until the first user gesture; retried on next tune */ });
    }
    this.onChange?.(this.station);
  }

  next(dir = 1) {
    const n = STATIONS.length + 1; // includes "off"
    const cur = this.index + 1;
    this.tune(((cur + dir + n) % n) - 1);
  }

  setVolume(v: number) { this.volume = Math.max(0, Math.min(1, v)); localStorage.setItem('vila.radioVol', String(this.volume)); this.apply(); }
  /** Duck when out of the car. */
  setMuffled(m: boolean) { this.duck = m ? 0.25 : 1; this.apply(); }

  // ---- in-vehicle only + map ducking ----
  private inVehicle = false;
  private duck = 1;
  private gain = 1;          // eased toward the target each frame, so changes fade instead of clicking
  /**
   * Call every frame. The radio only plays in a car or on a bike (the stream pauses on foot and picks up
   * live again when you get back in); with the map open it drops to a murmur, as if heard through a door.
   */
  update(dt: number, inVehicle: boolean, mapOpen: boolean) {
    if (inVehicle !== this.inVehicle) {
      this.inVehicle = inVehicle;
      if (this.index >= 0) {
        if (inVehicle) { this.audio.src = STATIONS[this.index].url; this.audio.play().catch(() => {}); }
        else this.audio.pause();
      }
    }
    const target = (inVehicle ? 1 : 0) * (mapOpen ? 0.12 : 1);
    this.gain += (target - this.gain) * Math.min(1, dt * 6);
    this.apply();
  }
  private apply() { this.audio.volume = Math.max(0, Math.min(1, this.volume * this.duck * this.gain * channelGain('radio'))); }
}

// Live radio: real Portuguese stations, plus the Algarve and Huelva (Ayamonte is across the river).
export interface Station { id: string; name: string; url: string; region?: string }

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
  volume = 0.55;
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
      this.audio.play().catch(() => { /* blocked until the first user gesture; retried on next tune */ });
    }
    this.onChange?.(this.station);
  }

  next(dir = 1) {
    const n = STATIONS.length + 1; // includes "off"
    const cur = this.index + 1;
    this.tune(((cur + dir + n) % n) - 1);
  }

  setVolume(v: number) { this.volume = Math.max(0, Math.min(1, v)); this.audio.volume = this.volume; }
  /** Duck when out of the car. */
  setMuffled(m: boolean) { this.audio.volume = m ? this.volume * 0.25 : this.volume; }
}

// Loading screen (Diogo's design, projects/vila-loading): one artwork at a time, full screen, slowly zooming,
// the next one pushing in on a bass hit of the theme; logo bottom left, a tip + the REAL loading progress
// bottom right, volume top right. Opens on a short logo card (~1.8 s, and until the first artwork is in),
// then the slideshow. The theme starts at once where the browser allows autoplay, otherwise on the first
// click / key (browsers block sound until a gesture). When the town is ready: "Pronto · carrega em Enter".
const A = (f: string) => import.meta.env.BASE_URL + 'assets/loading/' + f;

const SLIDES = ['art1.jpg', 'art8.jpg', 'art2.jpg', 'art4.jpg', 'art9.jpg', 'art3.jpg'];
const TIPS = [
  'Carrega em <kbd>Q</kbd> para mudar de rádio.',
  'Viste algo errado no mapa? <kbd>H</kbd> tira uma captura com o sítio exato. Os faróis do carro passaram para o <kbd>L</kbd>.',
  'Perdeste-te? <kbd>M</kbd> abre o mapa da vila.',
  'Caíste da mota? <kbd>B</kbd> endireita-te.',
  '<kbd>T</kbd> muda a hora do dia. A vila à noite vale a pena.',
  'O travão de mão é o <kbd>Espaço</kbd>. As rotundas agradecem.',
  'Cada prédio tem a altura real, medida por laser em 2024.',
  'A calçada da marginal é mesmo assim, ondas pretas e brancas.',
  'O tempo muda sozinho, igual para toda a gente. <kbd>Y</kbd> escolhe: do chuvisco à tempestade.',
  'Pistola na mão: <kbd>R</kbd> recarrega, <kbd>X</kbd> tira ou põe o silenciador.',
  'Na mota: <kbd>Shift</kbd> + <kbd>W</kbd> levanta a frente. Alivia o acelerador antes que vire.',
];

const $ = (id: string) => document.getElementById(id)!;
const root = $('loading'), stage = $('ld-stage'), tip = $('ld-tip'), fill = $('ld-fill'), pct = $('ld-pct');
const status = $('ld-status'), spin = document.getElementById('ld-spin')!, gate = $('ld-gate'), mute = $('ld-mute') as HTMLButtonElement;
const vol = $('ld-vol'), slider = $('ld-volume') as HTMLInputElement;
const song = $('ld-song') as HTMLAudioElement;
(document.getElementById('ld-logo') as HTMLImageElement).src = A('logo.png');
const gl = document.getElementById('ld-gate-logo') as HTMLImageElement;
gl.onload = () => gl.classList.add('in');            // fade in once loaded, never pop
gl.src = A('logo.png');
song.src = A('midnight-jersey.mp3');
const auto = navigator.webdriver;                 // headless tests: no gate, no waiting for Enter

let si = 0, ti = 0, last = performance.now(), shown = 0, target = 0, ready = false, done = false, started = false;
// volume level is remembered; mute is NOT (a mute from one visit must never silently carry into the next)
let level = Number(localStorage.getItem('vila.loadVol') ?? 0.5); if (!(level > 0.02 && level <= 1)) level = 0.5;
let muted = false;
let actx: AudioContext | null = null;
let an: AnalyserNode | null = null, buf: Uint8Array<ArrayBuffer> | null = null, avg = 0, gain: GainNode | null = null;

// Every artwork decoded up front and kept referenced (decoded bitmaps stay cached): a slide switch never
// decodes a 1672 px JPEG on the main thread mid-animation (that was the hitch when images changed).
const decoded = SLIDES.map((f) => { const im = new Image(); im.decoding = 'async'; im.src = A(f); im.decode().catch(() => {}); return im; });
function show() {
  const d = document.createElement('div'); d.className = 'ld-slide';
  const k = si++ % SLIDES.length;
  const a = decoded[k].cloneNode() as HTMLImageElement; a.className = 'ld-art'; a.alt = '';
  d.appendChild(a); stage.appendChild(d);
  const old = [...stage.children].slice(0, -1);
  setTimeout(() => old.forEach((o) => o.remove()), 800);
  tip.innerHTML = TIPS[ti++ % TIPS.length];
  last = performance.now();
}

function listen() {
  try {
    const ctx = (actx = new AudioContext());
    const src = ctx.createMediaElementSource(song);
    an = ctx.createAnalyser(); an.fftSize = 1024;
    gain = ctx.createGain(); gain.gain.value = out();
    src.connect(an); an.connect(gain); gain.connect(ctx.destination);
    buf = new Uint8Array(an.frequencyBinCount);
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { an = null; song.volume = out(); }
}

// next picture on the first bass hit after 4.5 s, never later than 6 s; the bar eases toward the real progress
function tick(now: number) {
  if (done) return;
  const since = now - last; let hit = false;
  if (an && buf) {
    an.getByteFrequencyData(buf);
    let e = 0; for (let k = 1; k < 6; k++) e += buf[k]; e /= 5;
    hit = e > avg * 1.25 && e > 120; avg = avg * 0.95 + e * 0.05;
  }
  if ((hit && since > 4500) || since > 6000) show();
  shown += (target - shown) * 0.08;
  fill.style.transform = `scaleX(${shown.toFixed(4)})`;   // transform, not width: no page layout every frame
  pct.textContent = Math.floor(shown * 100 + 0.5) + '%';
  requestAnimationFrame(tick);
}

/** Song volume: slider 0..1 on a gentle curve, x0.5 so it sits under the game; 0 when muted. */
function out() { return muted ? 0 : 0.5 * level * level; }
function applyVol() {
  if (gain) gain.gain.value = out(); else song.volume = out();
  slider.value = String(Math.round(level * 100));
  slider.style.setProperty('--v', Math.round(level * 100) + '%');
  vol.classList.toggle('muted', muted || level === 0);
  vol.classList.toggle('low', level < 0.45);
  if (level > 0.02) localStorage.setItem('vila.loadVol', String(level));
}
// The song runs through an AudioContext (for the beat sync). A context made before any user gesture stays
// SUSPENDED: the <audio> then "plays" into silence. So every attempt also resumes the context, and the music
// only counts as started once the element is playing AND the context is running.
function startMusic() {
  if (done) return;
  if (started && !song.paused && (!actx || actx.state === 'running')) return;   // already audible
  if (!an) listen();
  void actx?.resume().catch(() => {});        // never settles before a gesture: don't wait on it
  song.play().then(() => true, () => false).then((p) => setTimeout(() => {
    started = p && (!actx || actx.state === 'running');
  }, 250));
}

['pointerdown', 'keydown'].forEach((t) => addEventListener(t, startMusic, { capture: true }));

// Intro card: the logo + ring for ~1.8 s and until the first artwork has loaded, then the slideshow.
function intro() {
  const first = new Image(); first.src = A(SLIDES[0]);
  const shown0 = performance.now();
  let started = false;
  const go = () => {
    if (started) return;           // decode() resolving AND the 6 s fallback both called this: slide 1 showed twice
    started = true;
    const wait = Math.max(0, 1800 - (performance.now() - shown0));
    setTimeout(() => { gate.classList.add('out'); si = 0; show(); setTimeout(() => (gate.hidden = true), 900); }, wait);
  };
  first.decode().then(go, go);
  setTimeout(go, 6000);   // never longer than 6 s, even on a slow connection
}

let enterResolve: (() => void) | null = null;
function enter() {
  if (!ready || done) return;
  done = true;
  // music fades out with the screen
  const t0 = performance.now(), v0 = gain ? gain.gain.value : song.volume;
  const fade = () => {
    const k = Math.max(0, 1 - (performance.now() - t0) / 900);
    if (gain) gain.gain.value = v0 * k; else song.volume = v0 * k;
    if (k > 0) requestAnimationFrame(fade);
    else {
      song.pause();
      song.removeAttribute('src');
      song.load();
      an = null; buf = null; gain = null;
      if (actx) { void actx.close().catch(() => {}); actx = null; }
    }
  };
  fade();
  // Drop the heavy layers at once (big zooming artwork, blur-backed volume pill, tips) and release decoded bitmaps.
  for (const el of [stage, $('ld-shade'), $('ld-hud'), vol, $('credit')]) el.style.display = 'none';
  decoded.length = 0;
  stage.replaceChildren();
  root.style.transition = 'opacity .35s ease';
  enterResolve?.();
  // the game wakes up behind the black sheet (its first frames are the heavy ones); lift it once it runs smooth
  void revealGate.then(() => { root.classList.add('done'); setTimeout(() => root.remove(), 400); });
}
let revealGate: Promise<void> = Promise.resolve();
/** The black sheet lifts only when `p` resolves (the game reports smooth frames), capped at 2 s. */
export function revealAfter(p: Promise<void>) { revealGate = Promise.race([p, new Promise<void>((r) => setTimeout(r, 2000))]); }

root.addEventListener('click', (e) => { if (!vol.contains(e.target as Node) && ready) enter(); });
mute.addEventListener('click', (e) => { e.stopPropagation(); if (level === 0) level = 0.5; else muted = !muted; applyVol(); });
slider.addEventListener('input', () => { level = Number(slider.value) / 100; muted = false; applyVol(); });
vol.addEventListener('pointerdown', (e) => e.stopPropagation());
addEventListener('keydown', (ev) => {
  if (done) return;
  if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (ready) enter(); }
});

applyVol();
if (auto) { gate.hidden = true; show(); } else { intro(); startMusic(); }
requestAnimationFrame(tick);

/** Real progress: 0..1 and the current step's label. */
export function loadingProgress(fraction: number, label: string) {
  target = Math.max(target, Math.min(1, fraction));
  if (!ready) status.textContent = label;
}

/** The town is ready: wait for Enter / a click (immediately in headless tests). */
export function loadingReady(): Promise<void> {
  ready = true; target = 1;
  status.textContent = 'Pronto · carrega em Enter';
  spin.classList.add('off');
  return new Promise<void>((res) => { enterResolve = res; if (auto) enter(); });
}

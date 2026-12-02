// Loading screen (Diogo's design, projects/vila-loading): one artwork at a time, full screen, slowly zooming,
// the next one pushing in on a bass hit of the theme; logo bottom left, a tip + the REAL loading progress
// bottom right. A click-to-enter gate unlocks sound (browsers block audio until a gesture), which also lets
// the car radio start straight away. When the town is ready: "Pronto · carrega em Enter".
const A = (f: string) => import.meta.env.BASE_URL + 'assets/loading/' + f;

const SLIDES = ['art1.jpg', 'art2.jpg', 'art3.jpg'];
const TIPS = [
  'Carrega em <kbd>Q</kbd> para mudar de rádio.',
  'Perdeste-te? <kbd>M</kbd> abre o mapa da vila.',
  'Caíste da mota? <kbd>B</kbd> endireita-te.',
  '<kbd>T</kbd> muda a hora do dia. A vila à noite vale a pena.',
  'O travão de mão é o <kbd>Espaço</kbd>. As rotundas agradecem.',
  'Cada prédio tem a altura real, medida por laser em 2024.',
  'A calçada da marginal é mesmo assim, ondas pretas e brancas.',
  '<kbd>R</kbd> liga a chuva. Raro no Algarve, mas existe.',
  'Na mota: <kbd>Shift</kbd> + <kbd>W</kbd> levanta a frente. Alivia o acelerador antes que vire.',
];

const $ = (id: string) => document.getElementById(id)!;
const root = $('loading'), stage = $('ld-stage'), tip = $('ld-tip'), fill = $('ld-fill'), pct = $('ld-pct');
const status = $('ld-status'), spin = document.getElementById('ld-spin')!, gate = $('ld-gate') as HTMLButtonElement, mute = $('ld-mute') as HTMLButtonElement;
const song = $('ld-song') as HTMLAudioElement;
(document.getElementById('ld-logo') as HTMLImageElement).src = A('logo.png');
const gl = document.getElementById('ld-gate-logo') as HTMLImageElement;
gl.onload = () => gl.classList.add('in');            // fade in once loaded, never pop
gl.src = A('logo.png');
song.src = A('midnight-jersey.mp3');
const auto = navigator.webdriver;                 // headless tests: no gate, no waiting for Enter

let si = 0, ti = 0, last = 0, shown = 0, target = 0, ready = false, gateOpen = !auto, done = false;
let an: AnalyserNode | null = null, buf: Uint8Array<ArrayBuffer> | null = null, avg = 0, gain: GainNode | null = null;

function show() {
  const d = document.createElement('div'); d.className = 'ld-slide';
  const a = document.createElement('div'); a.className = 'ld-art';
  a.style.backgroundImage = `url(${A(SLIDES[si++ % SLIDES.length])})`;
  d.appendChild(a); stage.appendChild(d);
  const old = [...stage.children].slice(0, -1);
  setTimeout(() => old.forEach((o) => o.remove()), 800);
  tip.innerHTML = TIPS[ti++ % TIPS.length];
  last = performance.now();
}

function listen() {
  try {
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(song);
    an = ctx.createAnalyser(); an.fftSize = 1024;
    gain = ctx.createGain(); gain.gain.value = 0.25;
    src.connect(an); an.connect(gain); gain.connect(ctx.destination);
    buf = new Uint8Array(an.frequencyBinCount);
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { an = null; song.volume = 0.25; }
}

// next picture on the first bass hit after 7 s, never later than 10 s; the bar eases toward the real progress
function tick(now: number) {
  if (done) return;
  const since = now - last; let hit = false;
  if (an && buf) {
    an.getByteFrequencyData(buf);
    let e = 0; for (let k = 1; k < 6; k++) e += buf[k]; e /= 5;
    hit = e > avg * 1.25 && e > 120; avg = avg * 0.95 + e * 0.05;
  }
  if ((hit && since > 7000) || since > 10000) show();
  shown += (target - shown) * 0.08;
  fill.style.width = (shown * 100).toFixed(1) + '%';
  pct.textContent = Math.floor(shown * 100 + 0.5) + '%';
  requestAnimationFrame(tick);
}

function openGate() {
  if (!gateOpen) return;
  gateOpen = false; gate.hidden = true; mute.hidden = false;
  song.preload = 'auto';
  listen(); song.play().catch(() => {});
  si = 0; show();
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
    if (k > 0) requestAnimationFrame(fade); else song.pause();
  };
  fade();
  root.classList.add('done');
  setTimeout(() => root.remove(), 900);
  enterResolve?.();
}

gate.addEventListener('click', () => (ready ? (openGate(), enter()) : openGate()));
root.addEventListener('click', (e) => { if (e.target !== mute && ready) enter(); });
mute.addEventListener('click', (e) => { e.stopPropagation(); song.muted = !song.muted; mute.textContent = 'Som: ' + (song.muted ? 'desligado' : 'ligado'); });
addEventListener('keydown', (ev) => {
  if (done) return;
  if (gateOpen && ev.key !== 'm' && ev.key !== 'M') { ev.preventDefault(); openGate(); return; }   // any key starts
  if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (ready) enter(); }
  if (ev.key === 'm' || ev.key === 'M') mute.click();
});

if (auto) { gate.hidden = true; }
show();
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

// Single shared game AudioContext (used by rain, thunder, ambience, cabin, bikeEngine, and weapons SFX)
// so we never spawn 3-4 separate OS audio threads or hit browser concurrent-AudioContext limits.
let ctx: AudioContext | null = null;
const waiters: Array<(c: AudioContext) => void> = [];

function startCtx() {
  if (ctx) return;
  try {
    ctx = new AudioContext();
  } catch {
    ctx = null;
    return;
  }
  const c = ctx;
  const list = waiters.splice(0, waiters.length);
  for (const fn of list) {
    try { fn(c); } catch { /* ignore */ }
  }
}

addEventListener('pointerdown', startCtx, { once: true });
addEventListener('keydown', startCtx, { once: true });

export function sharedAudioCtx(): AudioContext | null { return ctx; }
export function onAudioCtx(cb: (c: AudioContext) => void) {
  if (ctx) cb(ctx);
  else waiters.push(cb);
}

// Records the bike engine as the game plays it: rides on a flat slab in the sky (idle, full-throttle pull through the
// gears, throttle shut, cruise, stop) and taps the engine's audio graph with a MediaRecorder.
// Usage: node tools/engine-sound-qa.mjs <sport|dirt> [url]  ->  data/engine-<kind>.webm + .wav + .rpm.json (game RPM log)
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/';
mkdirSync('data', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 320, height: 240 } }); p.on('console', (m) => { if (m.text().startsWith('{"jumps')) console.log(m.text()); });
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.evaluate((kind) => {
  const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(1500, 0.5, 1500).setTranslation(0, 199.5, 0).setFriction(1));
  bk.place(new T(0, 200, 0), 0); V.player.spawnAt(new T(1.0, 200.1, 0), 0); window.__bk = bk;
}, kind);
await p.waitForTimeout(600); await p.keyboard.press('KeyF'); await p.waitForTimeout(3200);
// tap the engine: its panner output -> a MediaStream recorder (as well as the speakers)
const ok = await p.evaluate(async () => {
  const bk = window.__bk, eng = bk.audio; for (let i = 0; i < 40 && !eng.pan; i++) await new Promise((r) => setTimeout(r, 100));
  if (!eng.pan) return 'engine not built';
  const c = eng.pan.context, dest = c.createMediaStreamDestination(); eng.pan.connect(dest);
  const rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }); const chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data); rec.start(250);
  window.__rec = { rec, chunks, log: [], t0: performance.now() };
  const tick = () => { const R = window.__rec; if (!R) return; R.log.push([+((performance.now() - R.t0) / 1000).toFixed(2), Math.round(bk.rpm || 0), bk.gear, +(bk.speed() * 3.6).toFixed(0), window.__vila.rider?.busy ? 1 : 0, bk.ridden ? 1 : 0]); setTimeout(tick, 50); }; tick();
  return 'ok';
});
console.log('tap:', ok, await p.evaluate(() => ({ riding: !!window.__vila.riding(), busy: window.__vila.rider?.busy })));
const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
await p.waitForTimeout(2000);                 // idle
await hold(['KeyW'], 7000);                   // full throttle through the gears
await p.waitForTimeout(3500);                 // throttle shut: decel, overrun
await hold(['KeyW'], 2500); await p.waitForTimeout(1500);   // pull again, shut
await hold(['KeyS'], 3000); await p.waitForTimeout(1500);   // brake to a stop, idle
const res = await p.evaluate(async () => {
  const R = window.__rec; R.rec.stop(); await new Promise((r) => setTimeout(r, 400));
  const blob = new Blob(R.chunks, { type: 'audio/webm' }), buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const V = window.__bk.audio.voices; console.log('{"jumps":' + JSON.stringify(V ? { on: V.on.jumps, off: V.off.jumps, idle: V.idle.jumps } : null) + '}'); return { b64: btoa(s), log: R.log };
});
writeFileSync(`data/engine-${kind}.webm`, Buffer.from(res.b64, 'base64'));
writeFileSync(`data/engine-${kind}.rpm.json`, JSON.stringify(res.log));
execSync(`ffmpeg -v error -y -i data/engine-${kind}.webm -ac 1 -ar 44100 data/engine-${kind}.wav`);
console.log(`data/engine-${kind}.wav`, (Buffer.from(res.b64, 'base64').length / 1024).toFixed(0), 'KB;', res.log.length, 'rpm samples; max rpm', Math.max(...res.log.map((r) => r[1])), 'max km/h', Math.max(...res.log.map((r) => r[3])));
await b.close();

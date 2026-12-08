// Another program's smoothness while the game loads (perf 8 Dec 2026): tools/victim.mjs runs alone for a baseline,
// then the game loads next to it (tools/load-impact.mjs), and the victim's frame times are compared:
// before the load / while it loads / while it waits at 'Pronto' and plays.
// Usage: URL=http://127.0.0.1:5471/ TAG=old node tools/victim-ab.mjs
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const url = process.env.URL, tag = process.env.TAG ?? 'v';
mkdirSync('data/load-impact', { recursive: true });
const out = resolve(`data/load-impact/victim-${tag}.json`), stop = resolve(`data/load-impact/victim-${tag}.stop`);
for (const f of [out, stop]) if (existsSync(f)) rmSync(f);
const run = (args, env = {}) => new Promise((r) => { const c = spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('exit', () => r(o)); });
const victim = run(['tools/victim.mjs', out, stop]);
await new Promise((r) => setTimeout(r, 20000));   // baseline
const tLoad0 = Date.now();
const log = await run(['tools/load-impact.mjs'], { URL: url, TAG: `with-victim-${tag}`, LOWPRI: '0', WAIT: '6', PLAY: '8' });
await new Promise((r) => setTimeout(r, 4000));
writeFileSync(stop, '1'); await victim;
const T = JSON.parse(readFileSync(out, 'utf8')), L = JSON.parse(readFileSync(`data/load-impact/with-victim-${tag}.json`, 'utf8'));
const win = (a, b) => T.filter(([t]) => t >= a && t < b).map(([, d]) => d);
const stat = (name, d, secs) => {
  const s = [...d].sort((x, y) => x - y), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
  const stall = d.reduce((a, x) => a + Math.max(0, x - 33), 0);
  console.log(name.padEnd(26), `${(d.length / secs).toFixed(0).padStart(4)} fps  median ${q(0.5).toFixed(1).padStart(5)} ms  p99 ${q(0.99).toFixed(0).padStart(4)} ms  worst ${Math.max(0, ...d).toFixed(0).padStart(5)} ms  frames >50 ms: ${String(d.filter((x) => x > 50).length).padStart(3)}  >100 ms: ${String(d.filter((x) => x > 100).length).padStart(3)}  time lost to stalls: ${(stall / 1000).toFixed(1)} s`);
};
console.log(`\n${tag}: the other program's frames (${url})`);
const t0 = T[0][0];
stat('alone (baseline)', win(t0 + 4000, tLoad0), (tLoad0 - t0 - 4000) / 1000);
stat('while the game loads', win(L.tStart, L.tReady), (L.tReady - L.tStart) / 1000);
stat('game at Pronto + playing', win(L.tReady, L.tEnter + 8000), (L.tEnter + 8000 - L.tReady) / 1000);
console.log(log.split('\n').filter((l) => /^ready|whole load|process RAM/.test(l)).join('\n'));

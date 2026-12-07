// Bake the library fight moves (PACK_MOVES in src/sim/player.ts) into public/assets/chars/fight_pack.json: each clip
// loaded from the local pack copy (public/lafan/cand/mf/<src>.bvh: the Motifect BVH with 2 rest frames in front,
// never committed), retargeted onto our rig, fitted, cut to the strike and its contacts measured, by the game itself.
// The game then loads the baked clips (no raw pack files in the repo: the pack's licence forbids redistributing them).
//   node tools/fight-bake.mjs [url]     (needs the dev server and the local pack copy)
import { chromium } from 'playwright';
import { writeFileSync, readFileSync } from 'node:fs';
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5480/test.html';
// PACK_MOVES straight from the source (one array literal of object literals)
const src = readFileSync('src/sim/player.ts', 'utf8');
const lit = src.slice(src.indexOf('export const PACK_MOVES'), src.indexOf('];', src.indexOf('export const PACK_MOVES')) + 1);
const moves = Function('return ' + lit.slice(lit.indexOf('[')))();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(url);
await p.waitForFunction(() => window.__test?.player?.loco?.act?.Fight_highkick, null, { timeout: 120000 });
const out = [];
for (const m of moves) {
  const { src: s, ...M } = m;
  const r = await p.evaluate(async ({ M, s }) => {
    const P = window.__test.player, name = 'Fight_' + M.file;
    if (!P.loco.act[name] && !(await P.addFightMove(M, '/lafan/cand/mf/' + s + '.bvh'))) return null;
    return P.fightBake(name);
  }, { M, s });
  if (!r) { errs.push('bake failed: ' + m.file); continue; }
  out.push({ M, clip: r.clip, hits: r.hits.map((h) => ({ ...h, reach: +h.reach.toFixed(3), lat: +h.lat.toFixed(3), y: +h.y.toFixed(3), t: +h.t.toFixed(4) })) });
  console.log(m.file.padEnd(12), r.hits.map((h) => `${h.limb.replace('Bip01_', '')} @${h.t.toFixed(2)}s reach ${h.reach.toFixed(2)} y ${h.y.toFixed(2)}`).join(' / '));
}
// (the numbers trimmed to 4 decimals: the pack is read once at load)
const json = JSON.stringify({ source: 'Motifect Combat Motion Pack (free, https://motifect.itch.io/motifect-combat-motion-pack), retargeted + fitted + cut by tools/fight-bake.mjs', moves: out },
  (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v));
writeFileSync('public/assets/chars/fight_pack.json', json);
console.log('wrote public/assets/chars/fight_pack.json', (json.length / 1024).toFixed(0) + ' KB', out.length, 'moves');
console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
await b.close();

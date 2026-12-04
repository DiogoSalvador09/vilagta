// Checks for the photo-rebuilt fronts (src/world/landmarks/ref/b_*.ts), run before shipping one:
//   node tools/ref-check.mjs   ids claimed by two ref modules, and ids a ref module claims that another module
//                              draws (suldrive, data.ts, every landmarks/*.ts): docs/NOTES_FOR_DIOGO.md section 2
import { readdirSync, readFileSync } from 'node:fs';

const dir = 'src/world/landmarks/ref';
const owner = new Map();
let bad = 0;
const OK = new Set(['718339954']);   // Mão Amiga: civic3 skips sites a ref module claims (landmarks/civic3.ts)
for (const f of readdirSync(dir).filter((f) => /^b_.*\.ts$/.test(f))) {
  const src = readFileSync(`${dir}/${f}`, 'utf8');
  const m = src.match(/\bids:\s*\[([^\]]*)\]/);
  if (!m) continue;
  for (const id of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
    if (owner.has(id)) { console.log(`id ${id}: ${owner.get(id)} and ${f}`); bad++; } else owner.set(id, f);
  }
}
// the hand-built landmarks a ref module must never claim (docs/NOTES_FOR_DIOGO.md section 3)
// and every other module that draws buildings itself (data.ts LANDMARK_BUILDINGS); a ref module's `own` ids are allowed
// where that module's site skips itself for them (Mão Amiga: civic3 skips sites a ref module claims)
// (food*.ts only names the buildings its shopfronts go on and skips the rebuilt ones; esplanadasFacades only moves or
// drops footprints on the riverfront)
const REFS_ONLY = /^(food|foodData|esplanadasFacades)\.ts$/;
const lm = ['src/world/suldrive.ts', 'src/world/data.ts', ...readdirSync('src/world/landmarks').filter((f) => f.endsWith('.ts') && !REFS_ONLY.test(f)).map((f) => `src/world/landmarks/${f}`)];
for (const f of lm) {
  const src = readFileSync(f, 'utf8');
  // (an id in code, not in a comment)
  const code = src.split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const id of new Set(code.match(/\b\d{7,10}\b/g) ?? [])) if (owner.has(id) && !OK.has(id)) { console.log(`id ${id}: claimed by ${owner.get(id)} but drawn by ${f}`); bad++; }
}
console.log(`${owner.size} ids in ref modules, ${bad} problem(s)`);

process.exitCode = bad ? 1 : 0;

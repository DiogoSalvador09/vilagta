// Buildings clipping into each other (Diogo, 10 Dec): (1) rebuilt outlines (ref modules, data/audit/doubles.json rings)
// against the generic buildings around them; (2) generic buildings against each other. Overlap area by 0.5 m sampling.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { buildings, grid } from './lib.mjs';
const refIds = new Set(JSON.parse(readFileSync('data/audit/doubles.json', 'utf8')).ids ?? []);
if (!refIds.size) for (const f of readdirSync('src/world/landmarks/ref').filter((f) => /^b_.*\.ts$/.test(f))) for (const g of readFileSync('src/world/landmarks/ref/' + f, 'utf8').match(/ids:\s*\[([^\]]*)\]/g) ?? []) for (const id of g.match(/\d{6,}/g) ?? []) refIds.add(+id);
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const bb = (p) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [x0, z0, x1, z1]; };
const area = (a, b) => { const A = bb(a), B = bb(b), x0 = Math.max(A[0], B[0]), z0 = Math.max(A[1], B[1]), x1 = Math.min(A[2], B[2]), z1 = Math.min(A[3], B[3]); if (x1 <= x0 || z1 <= z0) return 0; let n = 0; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (inPoly(a, x, z) && inPoly(b, x, z)) n++; return n * 0.25; };
const gen = buildings.filter((b) => !refIds.has(b.id) && b.p.length >= 6).map((b) => ({ ...b, bb: bb(b.p) }));
const G = grid(gen, 30, (b) => b.bb);
const rings = JSON.parse(readFileSync('data/audit/doubles.json', 'utf8')).rings;
const out = { refVsGen: [], genVsGen: [] };
for (const r of rings) { const B = bb(r.pts), seen = new Set(); for (let x = B[0]; x <= B[2] + 30; x += 30) for (let z = B[1]; z <= B[3] + 30; z += 30) for (const g of G(x, z)) { if (seen.has(g)) continue; seen.add(g); const a = area(r.pts, g.p); if (a > 1) out.refVsGen.push({ mod: r.mod, gen: g.id, src: g.src, a: +a.toFixed(1), at: [+((B[0] + B[2]) / 2).toFixed(1), +((B[1] + B[3]) / 2).toFixed(1)] }); } }
for (let i = 0; i < gen.length; i++) { const b = gen[i], seen = new Set(); for (let x = b.bb[0]; x <= b.bb[2] + 30; x += 30) for (let z = b.bb[1]; z <= b.bb[3] + 30; z += 30) for (const g of G(x, z)) { if (g === b || seen.has(g) || g.id < b.id) continue; seen.add(g); const a = area(b.p, g.p); if (a > 1) out.genVsGen.push({ a1: b.id, s1: b.src, a2: g.id, s2: g.src, a: +a.toFixed(1), at: [+((b.bb[0] + b.bb[2]) / 2).toFixed(1), +((b.bb[1] + b.bb[3]) / 2).toFixed(1)] }); } }
writeFileSync('data/audit/agent/a12.json', JSON.stringify(out, null, 1));
console.log('ref vs generic', out.refVsGen.length, 'generic vs generic', out.genVsGen.length);
console.log(JSON.stringify(out.refVsGen.sort((p, q) => q.a - p.a).slice(0, 12)));
console.log(JSON.stringify(out.genVsGen.sort((p, q) => q.a - p.a).slice(0, 12)));

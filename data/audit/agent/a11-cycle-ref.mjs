// Trunks on cycleways (OSM cls cycleway, and the red EN125 lane: 0.3-2.3 m outside the EN125's south edge, x -3115..-809)
// and inside ref-module building rings (data/audit/doubles.json rings, from ?audit). 10 Dec 2026, Diogo: "trees in the
// middle of roads and ciclovias, trees bugged inside buildings".
import { writeFileSync } from 'node:fs';
import { dump2, roads, segsOf, segGrid, segDist, grid } from './lib.mjs';
import { readFileSync } from 'node:fs';
const T = dump2.trunks;
const cyc = segsOf((r) => r.c === 'cycleway');
const CQ = segGrid(cyc, 20);
const out = { cycle: [], lane: [], ref: [] };
for (let k = 0; k < T.length; k++) {
  const [x, z] = T[k];
  for (const s of CQ(x, z)) { const d = segDist(s, x, z); if (d < s.hw + 0.3) { out.cycle.push({ k, x, z, d: +d.toFixed(2), n: s.r.n, src: s.r.src }); break; } }
}
// the EN125 lane: south side of the primary named Av. Fernando Salgueiro Maia (and unnamed primaries) in x -3115..-809
const en = segsOf((r) => r.d && r.c === 'primary' && !r.ra && (r.n === 'Avenida Fernando Salgueiro Maia' || r.n == null));
const lane = [];
for (const s of en) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz) || 1; let nx = -dz / L, nz = dx / L; if (nz < 0) { nx = -nx; nz = -nz; }
  const mx = (s.ax + s.bx) / 2; if (mx < -3115 || mx > -809) continue;
  const o0 = s.hw + 0.3, o1 = s.hw + 2.3;
  lane.push({ ax: s.ax + nx * (o0 + o1) / 2, az: s.az + nz * (o0 + o1) / 2, bx: s.bx + nx * (o0 + o1) / 2, bz: s.bz + nz * (o0 + o1) / 2, hw: 1.0, r: s.r });
}
const LQ = segGrid(lane, 20);
for (let k = 0; k < T.length; k++) { const [x, z] = T[k]; for (const s of LQ(x, z)) { const d = segDist(s, x, z); if (d < 1.0) { out.lane.push({ k, x, z }); break; } } }
// ref rings
const rings = JSON.parse(readFileSync('data/audit/doubles.json', 'utf8')).rings;
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const RG = grid(rings.map((r) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < r.pts.length; i += 2) { x0 = Math.min(x0, r.pts[i]); x1 = Math.max(x1, r.pts[i]); z0 = Math.min(z0, r.pts[i + 1]); z1 = Math.max(z1, r.pts[i + 1]); } return { ...r, bb: [x0, z0, x1, z1] }; }), 20, (r) => r.bb);
for (let k = 0; k < T.length; k++) { const [x, z] = T[k]; for (const r of RG(x, z)) if (inPoly(r.pts, x, z)) { out.ref.push({ k, x, z, mod: r.mod }); break; } }
writeFileSync('data/audit/agent/a11.json', JSON.stringify(out));
console.log('cycle', out.cycle.length, 'lane', out.lane.length, 'ref', out.ref.length);
const by = (a, f) => Object.entries(a.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {})).sort((p, q) => q[1] - p[1]).slice(0, 12);
console.log('cycle by name', JSON.stringify(by(out.cycle, (x) => x.n ?? '-')));
console.log('ref by module', JSON.stringify(by(out.ref, (x) => x.mod)));

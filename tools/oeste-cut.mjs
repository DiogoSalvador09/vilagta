// Monte Gordo stays out (Diogo, 8 Dec 2026: "finish the road that takes you to Monte Gordo ... don't build Monte
// Gordo"; then "build the rest of EN125 until Monte Gordo": the line moved to the EN125's western roundabout
// Gordo"): public/world/oeste-world.json cut along the line through its two roundabouts (the EN125's eastern one and
// Estrada da Mata's): buildings / areas / pois / props whose middle lies west of it go, roads are clipped at it, the
// two roundabouts are kept whole. Run after bake.mjs (BAKE_IN=data/raw/oeste-osm.json ...).
import { readFileSync, writeFileSync } from 'node:fs';
export const CUT = [[-3133, -2000], [-3133, 829], [-2540, 1710], [-2540, 4000]];
const limit = (z) => { for (let i = 0; i + 1 < CUT.length; i++) { const [x0, z0] = CUT[i], [x1, z1] = CUT[i + 1]; if (z >= z0 && z <= z1) return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); } return CUT[0][0]; };
const east = (x, z) => x > limit(z);
const F = 'public/world/oeste-world.json', W = JSON.parse(readFileSync(F, 'utf8'));
const mid = (p) => { let x = 0, z = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x += p[i * 2]; z += p[i * 2 + 1]; } return [x / n / 10, z / n / 10]; };
const nb = W.buildings.length, na = W.areas.length, nr = W.roads.length;
W.buildings = W.buildings.filter((b) => east(...mid(b.p)));
W.areas = W.areas.filter((a) => east(...mid(a.p)));
W.pois = W.pois.filter((p) => east(p.x / 10, p.z / 10)); W.shops = W.shops.filter((p) => east(p.x / 10, p.z / 10));
W.props = W.props.filter(([, x, z]) => east(x / 10, z / 10));
const END = [[-3133, 829], [-2367, 623], [-2540, 1710]];
const roads = [];
for (const r of W.roads) {
  if (r.ra && END.some(([x, z]) => { const [mx, mz] = mid(r.p); return Math.hypot(mx - x, mz - z) < 25; })) { roads.push(r); continue; }
  // runs of points east of the line (the crossing point added where a segment crosses it)
  let cur = [];
  const flush = () => { if (cur.length >= 4) roads.push({ ...r, p: cur }); cur = []; };
  for (let i = 0; i < r.p.length; i += 2) {
    const x = r.p[i] / 10, z = r.p[i + 1] / 10, e = east(x, z);
    if (i > 0) { const px = r.p[i - 2] / 10, pz = r.p[i - 1] / 10, pe = east(px, pz);
      if (pe !== e) { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, mx = px + (x - px) * m, mz = pz + (z - pz) * m; if (east(mx, mz) === pe) lo = m; else hi = m; }
        const t = (lo + hi) / 2, c = [Math.round((px + (x - px) * t) * 10), Math.round((pz + (z - pz) * t) * 10)];
        if (pe) { cur.push(...c); flush(); } else cur.push(...c); } }
    if (e) cur.push(r.p[i], r.p[i + 1]);
  }
  flush();
}
W.roads = roads;
writeFileSync(F, JSON.stringify(W));
console.log(`cut at Monte Gordo: buildings ${nb} -> ${W.buildings.length}, areas ${na} -> ${W.areas.length}, roads ${nr} -> ${W.roads.length}`);

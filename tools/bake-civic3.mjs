// Bakes src/world/landmarks/civic3Data.ts: the public buildings civic3.ts draws (schools, the health centre, Santa
// Casa...) with their OSM footprint ids, the machine-detected footprints folded in, the grounds outline from OSM
// (school / health-centre areas) and where the gate goes: the middle of the grounds edge nearest a street.
// Source: data/raw/osm.json (ODbL, already the map's source) + public/world/*. Run: node tools/bake-civic3.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/world.json'), 'utf8'));
const extras = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/extra-buildings.json'), 'utf8'));
const heights = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/heights.json'), 'utf8'));
const roofs = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/roofs.json'), 'utf8'));
const osm = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/raw/osm.json'), 'utf8')).elements;
const O = world.origin, KX = 111320 * Math.cos((O.lat * Math.PI) / 180), KZ = 111320;
const nodes = new Map(osm.filter((e) => e.type === 'node').map((e) => [e.id, e]));
const way = (id) => osm.find((e) => e.type === 'way' && e.id === id);
const ring = (w) => { const p = w.nodes.map((n) => nodes.get(n)).filter(Boolean).map((n) => [(n.lon - O.lon) * KX, -(n.lat - O.lat) * KZ]); if (p.length > 2 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.01) p.pop(); return p; };
const r1 = (v) => Math.round(v * 10) / 10;
const extraList = extras.buildings ?? Object.values(extras).filter((v) => v && typeof v === 'object' && v.p);
const extraPts = (id) => { const b = extraList.find((x) => x.id === id); const p = []; for (let i = 0; i < b.p.length; i += 2) p.push([b.p[i] / 10, b.p[i + 1] / 10]); return { id, h: b.h, pts: p }; };

// streets people drive / walk along (for the gate)
const roads = world.roads.filter((r) => !['footway', 'path', 'steps', 'track', 'cycleway'].includes(r.c)).map((r) => { const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] / 10, r.p[i + 1] / 10]); return p; });
const segDist = ([x, z], [a, b]) => { const ex = b[0] - a[0], ez = b[1] - a[1], L = ex * ex + ez * ez || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L)); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
const roadDist = (pt) => { let d = Infinity; for (const r of roads) for (let i = 0; i + 1 < r.length; i++) d = Math.min(d, segDist(pt, [r[i], r[i + 1]])); return d; };

// style: how it looks (civic3.ts); each from the photos where we have them (data/refs/civic3), else the type
const SITES = [
  { key: 'secundaria', name: 'Escola Secundária de Vila Real de Santo António', sign: 'ESCOLA SECUNDÁRIA', kind: 'school', named: true, grounds: null,   // its fence and gates: fence.ts
    blocks: { 686637422: 'modern', 686637424: 'modern', 686637426: 'modern', 9526006: 'classic', 686637417: 'classic', 686637421: 'classic' } },
  { key: 'domjose', name: 'Escola Básica Dom José I', sign: 'ESCOLA BÁSICA D. JOSÉ I', kind: 'school', named: true, grounds: null,   // fence + gatehouse: fence.ts
    blocks: { 465114508: 'domjose', 537764789: 'domjose', 537765036: 'domjose', 537765096: 'domjose' } },
  { key: 'santoantonio', name: 'Escola Básica Santo António', sign: 'ESCOLA BÁSICA SANTO ANTÓNIO', kind: 'school', named: true, grounds: 705781926,
    blocks: { 705781925: 'school80y' } },
  { key: 'caldeira', name: 'Escola Básica Prof. Caldeira Alexandre', sign: null, kind: 'school', grounds: null,   // the main block, wall and gate are in civic.ts
    blocks: { 537742472: 'caldeira', 537765517: 'caldeira' } },
  // OSM's unnamed school 263080951 by the Bairro do Lazareto is the EB1/JI António Aleixo (official school list: Bairro do
  // Lazareto; the Mapillary frames show the two-storey school with its playground there)
  { key: 'aleixo', name: 'Escola Básica António Aleixo', sign: 'ESCOLA BÁSICA ANTÓNIO ALEIXO', kind: 'school', named: true, grounds: 263080951, blocks: { 263080950: 'aleixo' } },
  { key: 'saude', name: 'Centro de Saúde de Vila Real de Santo António', sign: 'CENTRO DE SAÚDE', kind: 'health', named: true, grounds: 472976826,
    blocks: { 1348059361: 'health', 1348059362: 'health', 1348059363: 'health' } },
  { key: 'santacasa', name: 'Santa Casa da Misericórdia', sign: null, kind: 'care', grounds: null, blocks: { 17732017: 'care' } },
  { key: 'centrodia', name: 'Centro de Dia', sign: null, kind: 'care', grounds: null, blocks: { 1031040224: 'care' } },
  { key: 'maoamiga', name: 'Mão Amiga', sign: null, kind: 'care', grounds: null, blocks: { 718339954: 'care' } },
  { key: 'hotelaria', name: 'Escola de Hotelaria e Turismo', sign: 'ESCOLA DE HOTELARIA E TURISMO', kind: 'school', named: true, grounds: 373904588,
    blocks: {}, extraBlocks: { [-474]: 'hotelaria', [-475]: 'hotelaria', [-476]: 'hotelaria', [-477]: 'hotelaria' } },
];

// the wall facing the street (entrance + sign): of the walls >= 4 m, the one whose outside is nearest a street
const inPoly = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
function doorEdge(p) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 4) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let n = [-tz, tx]; if (inPoly([m[0] + n[0] * 0.5, m[1] + n[1] * 0.5], p)) n = [tz, -tx];
    const d = roadDist([m[0] + n[0] * 3, m[1] + n[1] * 3]) - L * 0.05;   // nearer the street, longer walls a little favoured
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
const out = [];
for (const s of SITES) {
  const g = s.grounds ? ring(way(s.grounds)) : null;
  let gate = null;
  if (g) {
    let best = null;
    for (let i = 0; i < g.length; i++) {
      const a = g[i], b = g[(i + 1) % g.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 6) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = roadDist(m);
      if (!best || d < best.d) best = { d, edge: i, t: 0.5 };
    }
    gate = best && { edge: best.edge, t: best.t };
  }
  out.push({
    key: s.key, name: s.name, sign: s.sign, kind: s.kind, named: !!s.named,
    blocks: Object.entries(s.blocks).map(([id, style]) => {
      const b = world.buildings.find((x) => x.id === +id), p = [];
      for (let i = 0; i < b.p.length; i += 2) p.push([r1(b.p[i] / 10), r1(b.p[i + 1] / 10)]);
      const hh = heights[id] ?? [b.h, b.h], rf = roofs[id] ?? null;
      return { id: +id, style, pts: p, h: hh[0], ridge: hh[1], roof: rf ? rf.k : 'flat', roofC: rf ? rf.c : '#a69989', door: doorEdge(p) };
    }),
    extra: Object.entries(s.extraBlocks ?? {}).map(([id, style]) => { const e = extraPts(+id); return { id: +id, style, h: e.h, pts: e.pts.map((q) => q.map(r1)) }; }),
    grounds: g && g.map((q) => q.map(r1)), gate,
  });
}
const ts = `// GENERATED by tools/bake-civic3.mjs from OpenStreetMap (ODbL) + public/world: do not edit by hand.
export interface Civic3Site {
  key: string; name: string; sign: string | null; kind: 'school' | 'health' | 'care' | 'hall';
  /** Entrance canopy + name on the main block (false where the name is already up: shop signs, civic.ts). */
  named: boolean;
  /** OSM footprints: world x/z ring, LiDAR eave / ridge height (m), aerial roof kind and colour. */
  blocks: { id: number; style: string; pts: [number, number][]; h: number; ridge: number; roof: string; roofC: string; door: number }[];
  /** Machine-detected footprints (extra-buildings.json) drawn here instead: world x/z ring, height. */
  extra: { id: number; style: string; h: number; pts: [number, number][] }[];
  /** The grounds outline (OSM area), and the gate: on edge \`edge\` at fraction \`t\` (the edge nearest a street). */
  grounds: [number, number][] | null; gate: { edge: number; t: number } | null;
}
export const CIVIC3_SITES: Civic3Site[] = ${JSON.stringify(out)};
`;
fs.writeFileSync(path.join(ROOT, 'src/world/landmarks/civic3Data.ts'), ts);
console.log(out.map((s) => `${s.key}: ${s.blocks.length + s.extra.length} blocks, grounds ${s.grounds ? s.grounds.length + ' pts, gate edge ' + s.gate?.edge : '-'}`).join('\n'));

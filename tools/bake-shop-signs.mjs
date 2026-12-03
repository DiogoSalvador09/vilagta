// Bake public/world/shop-signs.json: every establishment of Diogo's VRSA place list (OSM-derived: name, type,
// lat/lon) matched to the street wall of its building, so the game can letter a fascia over its shopfront.
//   node tools/bake-shop-signs.mjs [path/to/VRSA-places.csv]
// Match: the building whose footprint contains the point, else the nearest building edge within 12 m; on that
// building, the edge nearest the point (the shopfront). Only name, type and position are used.
import fs from 'node:fs';

const CSV = process.argv[2] ?? 'C:/Users/diogo/projects/vrsa-museum/VRSA-places.csv';
const world = JSON.parse(fs.readFileSync('public/world/world.json', 'utf8'));
const toLocal = (lat, lon) => [(lon + 7.41563) * 88708, -(lat - 37.19463) * 110985];
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const h = rows[0].map((s) => s.replace(/^\uFEFF/, ''));
  return rows.slice(1).filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}

const B = world.buildings.map((b) => ({ id: b.id, p: b.p.map((v) => v / 10) }));
const grid = new Map(); const C = 30;
for (const b of B) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); }
  for (let gx = Math.floor(x0 / C); gx <= Math.floor(x1 / C); gx++) for (let gz = Math.floor(z0 / C); gz <= Math.floor(z1 / C); gz++) {
    const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
  }
}
const pip = (x, z, p) => { let s = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) s = !s; } return s; };
const edgeDist = (x, z, p, i) => {
  const n = p.length / 2, j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az;
  const L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
  return { d: Math.hypot(x - ax - dx * t, z - az - dz * t), t, len: Math.sqrt(L2) };
};

const rows = parseCsv(fs.readFileSync(CSV, 'utf8'));
const known = new Set(world.shops.map((s) => norm(s.name)).concat(world.pois.map((p) => norm(p.name))));
const signs = [], extraShops = [];
let unmatched = 0;
for (const r of rows) {
  const lat = +r.lat, lon = +r.lon; if (!lat || !lon || !r.name) continue;
  const [x, z] = toLocal(lat, lon);
  if (!known.has(norm(r.name))) extraShops.push({ name: r.name, k: r.type || 'shop', x: Math.round(x * 10), z: Math.round(z * 10) });
  const near = new Map();
  for (let gx = Math.floor(x / C) - 1; gx <= Math.floor(x / C) + 1; gx++) for (let gz = Math.floor(z / C) - 1; gz <= Math.floor(z / C) + 1; gz++) for (const b of grid.get(gx + ',' + gz) ?? []) near.set(b.id, b);
  let best = null;
  for (const b of near.values()) {
    const inside = pip(x, z, b.p), n = b.p.length / 2;
    for (let i = 0; i < n; i++) {
      const e = edgeDist(x, z, b.p, i);
      if (e.len < 2.5) continue;
      const score = e.d - (inside ? 100 : 0);
      if (!best || score < best.score) best = { score, d: e.d, id: b.id, edge: i, t: e.t, len: e.len, inside };
    }
  }
  if (!best || (!best.inside && best.d > 12)) { unmatched++; continue; }
  signs.push({ id: best.id, edge: best.edge, t: +best.t.toFixed(3), text: r.name.trim(), kind: (r.type || '').trim() });
}
fs.writeFileSync('public/world/shop-signs.json', JSON.stringify({ note: 'Establishments of VRSA (OSM-derived list): building id, street edge, position along it (0..1), name, kind. tools/bake-shop-signs.mjs', signs, extraShops }));
console.log(`signs ${signs.length}, unmatched ${unmatched}, new shops (not in OSM) ${extraShops.length}`);

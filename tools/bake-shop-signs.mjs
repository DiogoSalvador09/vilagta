// Bake public/world/shop-signs.json: every establishment of Diogo's VRSA place list (OSM-derived: name, type,
// lat/lon) matched to the street wall of its building, so the game can letter a fascia over its shopfront.
//   node tools/bake-shop-signs.mjs [path/to/VRSA-places.csv]
//   node tools/bake-shop-signs.mjs --rewall      (no CSV: keep the list's names and buildings, re-pick the walls)
// Match: the building whose footprint contains the point, else the nearest building edge within 12 m. On that
// building the sign goes on its frontage: the walls that aren't shared with a neighbour and look onto a street
// (or square, or footpath) close by; of those, the one nearest the point. Big stores set back behind their car
// park (supermarkets, petrol stations, retail sheds) take the long wall facing the car park, else the road.
// The ones checked on street-level views carry their real wall, size, height and any second sign in
// tools/shop-sign-fixes.json. Only name, type and position are used.
import fs from 'node:fs';

const REWALL = process.argv.includes('--rewall');
const CSV = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'C:/Users/diogo/projects/vrsa-museum/VRSA-places.csv';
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

// ------------------------------------------------------------------------------------------------- the frontage
const byId = new Map(B.map((b) => [b.id, b]));
const nearBuildings = (x, z) => {
  const out = new Map();
  for (let gx = Math.floor(x / C) - 1; gx <= Math.floor(x / C) + 1; gx++) for (let gz = Math.floor(z / C) - 1; gz <= Math.floor(z / C) + 1; gz++) for (const b of grid.get(gx + ',' + gz) ?? []) out.set(b.id, b);
  return out.values();
};
const inBuilding = (x, z, except) => { for (const b of grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []) if (b.id !== except && pip(x, z, b.p)) return b; return null; };
// streets, squares and footpaths a shopfront can look onto (not tracks, cycle tracks, steps)
const SG = 20, segGrid = new Map();
for (const r of world.roads) {
  if (['track', 'ferry', 'steps', 'cycleway'].includes(r.c)) continue;
  const p = r.p.map((v) => v / 10), hw = (r.w || 4) / 2;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const s = { ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw, c: r.c };
    for (let gx = Math.floor(Math.min(s.ax, s.bx) / SG); gx <= Math.floor(Math.max(s.ax, s.bx) / SG); gx++)
      for (let gz = Math.floor(Math.min(s.az, s.bz) / SG); gz <= Math.floor(Math.max(s.az, s.bz) / SG); gz++) {
        const k = gx + ',' + gz; if (!segGrid.has(k)) segGrid.set(k, []); segGrid.get(k).push(s);
      }
  }
}
const onStreet = (x, z) => {
  for (const s of segGrid.get(Math.floor(x / SG) + ',' + Math.floor(z / SG)) ?? []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.hw + 0.8) return s;
  }
  return null;
};
const parkings = world.areas.filter((a) => a.k === 'parking' || a.k === 'plaza').map((a) => {
  const p = a.p.map((v) => v / 10); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  return { k: a.k, p, x0, x1, z0, z1 };
});
const inParking = (x, z) => parkings.some((a) => a.k === 'parking' && x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && pip(x, z, a.p));
/** What a wall looks onto: shared with a neighbour (party), how far the street is straight out from it (m, through
 *  open ground only), and whether a car park is in front. */
function frontOf(b, i) {
  const p = b.p, n = p.length / 2, j = (i + 1) % n;
  let a2 = 0; for (let k = 0; k < n; k++) { const l = (k + 1) % n; a2 += p[k * 2] * p[l * 2 + 1] - p[l * 2] * p[k * 2 + 1]; }
  const ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, len = Math.hypot(dx, dz);
  const sg = a2 > 0 ? 1 : -1, nx = (dz / len) * sg, nz = (-dx / len) * sg;
  let blocked = 0, road = Infinity, park = false, cls = null;
  for (const f of [0.2, 0.5, 0.8]) {
    const px = ax + dx * f, pz = az + dz * f;
    if (inBuilding(px + nx * 0.6, pz + nz * 0.6, b.id) || pip(px + nx * 0.6, pz + nz * 0.6, p)) { blocked++; continue; }
    for (let s = 1; s <= 45; s++) {
      const qx = px + nx * s, qz = pz + nz * s;
      if (inBuilding(qx, qz, b.id) || pip(qx, qz, p)) break;
      if (!park && inParking(qx, qz)) park = true;
      const st = onStreet(qx, qz);
      if (st) { if (s < road) { road = s; cls = st.c; } break; }
    }
  }
  return { party: blocked >= 2, road, park, cls, len, nx, nz };
}
const BIG = /supermarket|department store|doityourself|hardware|furniture|^car$|fuel|car wash|wholesale|mall/;
const area = (p) => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return Math.abs(a) / 2; };
/** The wall of building b a sign for the place at (x, z) goes on: { edge, t }. */
function pickWall(b, x, z, kind) {
  const n = b.p.length / 2, walls = [];
  for (let i = 0; i < n; i++) { const e = edgeDist(x, z, b.p, i); if (e.len >= 2.5) walls.push({ i, ...e, f: frontOf(b, i) }); }
  if (!walls.length) return null;
  const big = BIG.test(kind) && area(b.p) > 250;
  const open = walls.filter((w) => !w.f.party);
  const street = open.filter((w) => w.f.road <= (big ? 45 : 15));
  const pool = street.length ? street : open.length ? open : walls;
  let best;
  if (big) {
    // a set-back store: the long wall onto its car park, else onto the road; the place point only breaks ties
    const score = (w) => (w.f.park ? -25 : 0) + Math.min(w.f.road, 45) * 0.4 - Math.min(w.len, 40) * 0.6 + w.d * 0.15;
    best = pool.reduce((a, w) => (score(w) < score(a) ? w : a));
  } else {
    // a shopfront: the nearest wall onto the street (a closer street wins a near-tie: corner buildings)
    const score = (w) => w.d + Math.min(w.f.road, 15) * 0.15;
    best = pool.reduce((a, w) => (score(w) < score(a) ? w : a));
  }
  return { edge: best.i, t: +best.t.toFixed(3) };
}

// ------------------------------------------------------------------------------------------------- the list
const known = new Set(world.shops.map((s) => norm(s.name)).concat(world.pois.map((p) => norm(p.name))));
let signs = [], extraShops = [];
let unmatched = 0, moved = 0;
if (!REWALL) {
  const rows = parseCsv(fs.readFileSync(CSV, 'utf8'));
  for (const r of rows) {
    const lat = +r.lat, lon = +r.lon; if (!lat || !lon || !r.name) continue;
    const [x, z] = toLocal(lat, lon);
    if (!known.has(norm(r.name))) extraShops.push({ name: r.name, k: r.type || 'shop', x: Math.round(x * 10), z: Math.round(z * 10) });
    let best = null;
    for (const b of nearBuildings(x, z)) {
      const inside = pip(x, z, b.p), n = b.p.length / 2;
      for (let i = 0; i < n; i++) {
        const e = edgeDist(x, z, b.p, i);
        if (e.len < 2.5) continue;
        const score = e.d - (inside ? 100 : 0);
        if (!best || score < best.score) best = { score, d: e.d, id: b.id, inside };
      }
    }
    if (!best || (!best.inside && best.d > 12)) { unmatched++; continue; }
    const kind = (r.type || '').trim(), w = pickWall(byId.get(best.id), x, z, kind);
    signs.push({ id: best.id, edge: w.edge, t: w.t, text: r.name.trim(), kind });
  }
} else {
  // No CSV here: the list's own entries keep their name and building; the place point comes back from the map's
  // shops and the list's extra shops (the same name nearest the old wall when a name repeats).
  const old = JSON.parse(fs.readFileSync('public/world/shop-signs.json', 'utf8'));
  extraShops = old.extraShops ?? [];
  const pts = new Map();
  for (const s of [...world.shops, ...world.pois, ...extraShops]) { const k = norm(s.name); if (!pts.has(k)) pts.set(k, []); pts.get(k).push([s.x / 10, s.z / 10]); }
  for (const sg of old.signs.filter((s) => !s.extra)) {
    const b = byId.get(sg.id);
    if (!b) { signs.push(sg); continue; }
    const n = b.p.length / 2, i = sg.edge, j = (i + 1) % n;
    const ox = b.p[i * 2] + (b.p[j * 2] - b.p[i * 2]) * sg.t, oz = b.p[i * 2 + 1] + (b.p[j * 2 + 1] - b.p[i * 2 + 1]) * sg.t;
    const cand = pts.get(norm(sg.text)) ?? [[ox, oz]];
    const [x, z] = cand.reduce((a, c) => (Math.hypot(c[0] - ox, c[1] - oz) < Math.hypot(a[0] - ox, a[1] - oz) ? c : a));
    const w = pickWall(b, x, z, sg.kind);
    if (w.edge !== sg.edge) moved++;
    signs.push({ id: sg.id, edge: w.edge, t: w.t, text: sg.text, kind: sg.kind });
  }
}
// Hand fixes (street-level views): the real wall, size and height of the big ones, and their second signs.
const FIX_FILE = 'tools/shop-sign-fixes.json';
let fixed = 0, added = 0;
for (const fx of fs.existsSync(FIX_FILE) ? JSON.parse(fs.readFileSync(FIX_FILE, 'utf8')).fixes : []) {
  const k = signs.findIndex((s) => s.id === fx.id && norm(s.text) === norm(fx.text));
  if (k < 0) { console.warn('fix: no sign', fx.id, fx.text); continue; }
  const base = signs[k];
  const [first, ...more] = fx.walls;
  signs[k] = { ...base, ...first, fix: 1 };
  fixed++;
  for (const w of more) { signs.push({ ...base, ...w, fix: 1, extra: 1 }); added++; }
}
fs.writeFileSync('public/world/shop-signs.json', JSON.stringify({ note: 'Establishments of VRSA (OSM-derived list): building id, street edge, position along it (0..1), name, kind; fix = wall/size/height checked on street-level views (tools/shop-sign-fixes.json: w, h m; y m above the ground to the middle; bg, fg; label = the lettering when it differs from the name). tools/bake-shop-signs.mjs', signs, extraShops }));
console.log(`signs ${signs.length}, unmatched ${unmatched}, new shops (not in OSM) ${extraShops.length}${REWALL ? `, moved to another wall ${moved}` : ''}, hand-fixed ${fixed} (+${added} second signs)`);

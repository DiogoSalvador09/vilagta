// Merge photo-review findings (data/refs/museum/findings_*.json) into public/world/facade-specs.json.
// Usage: node tools/merge-findings.mjs [--dry] [--data <dir with refs/museum>]
// Rules (docs/CITY_REALISM_AUDIT.md WP3):
//  - a spec must name a building id that exists in world.json / extra-buildings.json, else skipped;
//  - fields are validated against what src/world/buildings.ts reads (FacadeSpec); bad fields are dropped;
//  - a building with no spec yet gets the finding; one that has a spec is replaced only when the
//    finding's conf >= the current conf (its edges are kept if the finding has none);
//  - the same id in several findings files: the highest conf wins;
//  - a sure spec (conf >= 0.5) with no `edges` gets them derived: footprint edges >= 3 m whose outside
//    faces a road centreline within 14 m (without edges the game draws no bays / shopfront / sign);
//  - `fixes` and `new` entries are geometry/code work, not data: listed, never applied.
// shop-signs.json: findings carry no establishment list entries (names live in spec.sign), so it is only checked.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const di = args.indexOf('--data');
const DATA = di >= 0 ? args[di + 1] : fs.existsSync(path.join(ROOT, 'data/refs/museum')) ? path.join(ROOT, 'data') : 'C:/Users/diogo/projects/vila/data';
const FILES = ['old', 'river', 'outer', 'nogeo', 'extra'];

const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const specsPath = path.join(ROOT, 'public/world/facade-specs.json');
const signsPath = path.join(ROOT, 'public/world/shop-signs.json');
const specs = rd(specsPath);
const world = rd(path.join(ROOT, 'public/world/world.json'));
const extra = rd(path.join(ROOT, 'public/world/extra-buildings.json'));

const foot = new Map();   // id -> Float64Array pts (m)
for (const b of world.buildings) foot.set(String(b.id), b.p.map((v) => v / 10));
for (const b of Array.isArray(extra) ? extra : extra.buildings ?? []) if (!foot.has(String(b.id))) foot.set(String(b.id), b.p.map((v) => v / 10));

const segs = [];
for (const r of world.roads) { const p = r.p; for (let i = 0; i + 3 < p.length; i += 2) segs.push([p[i] / 10, p[i + 1] / 10, p[i + 2] / 10, p[i + 3] / 10]); }
function nearestRoad(x, z) {
  let best = Infinity, bq = null;
  for (const [ax, az, bx, bz] of segs) {
    if (Math.abs(ax - x) > 60 && Math.abs(bx - x) > 60) continue;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x, qz - z);
    if (d < best) { best = d; bq = [qx, qz]; }
  }
  return { d: best, q: bq };
}
function deriveEdges(pts, maxD = 14) {
  const n = pts.length / 2; let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += pts[i * 2]; cz += pts[i * 2 + 1]; }
  cx /= n; cz /= n;
  const out = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1];
    const len = Math.hypot(bx - ax, bz - az); if (len < 3) continue;
    let nx = (bz - az) / len, nz = -(bx - ax) / len;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    const { d, q } = nearestRoad(mx, mz);
    if (!q || d > maxD) continue;
    const ux = (q[0] - mx) / (d || 1), uz = (q[1] - mz) / (d || 1);
    if (nx * ux + nz * uz > 0.6) out.push(i);
  }
  return out;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const ENUMS = { ground: ['shop', 'house', 'mixed'], roof: ['tile', 'flat', 'unknown'], balcType: ['french', 'continuous', 'none'] };
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
function clean(id, s, why) {
  const n = foot.get(id).length / 2, o = {};
  const drop = (k) => why.push(`dropped ${k}=${JSON.stringify(s[k])}`);
  for (const [k, v] of Object.entries(s)) {
    switch (k) {
      case 'edges': if (Array.isArray(v) && v.every((e) => int(e, 0, n - 1))) o.edges = [...new Set(v)]; else drop(k); break;
      case 'floors': if (int(v, 1, 14)) o.floors = v; else drop(k); break;
      case 'bays': if (int(v, 0, 30)) o.bays = v; else drop(k); break;
      case 'dormers': if (int(v, 0, 12)) o.dormers = v; else drop(k); break;
      case 'balc': if (Array.isArray(v) && v.every((f) => int(f, 0, 6))) o.balc = v; else drop(k); break;
      case 'ground': case 'roof': case 'balcType': if (ENUMS[k].includes(v)) o[k] = v; else drop(k); break;
      case 'wall_colour': case 'trim_colour': if (HEX.test(v)) o[k] = v.toLowerCase(); else drop(k); break;
      case 'conf': if (typeof v === 'number' && v >= 0 && v <= 1) o.conf = v; else drop(k); break;
      case 'sign':
        if (v && typeof v.text === 'string' && v.text.trim()) {
          o.sign = { text: v.text.trim() };
          if (HEX.test(v.bg ?? '')) o.sign.bg = v.bg; if (HEX.test(v.fg ?? '')) o.sign.fg = v.fg;
        } else drop(k);
        break;
      case 'notes': case 'photo': o[k] = v; break;
      default: drop(k);
    }
  }
  if (o.conf === undefined) o.conf = 0;
  return o;
}

// gather, best conf per id
const cand = new Map();
const deferred = [];
for (const f of FILES) {
  const j = rd(path.join(DATA, `refs/museum/findings_${f}.json`));
  for (const [id, s] of Object.entries(j.specs ?? {})) {
    const prev = cand.get(id);
    if (!prev || (s.conf ?? 0) > (prev.s.conf ?? 0)) cand.set(id, { f, s });
  }
  for (const x of j.fixes ?? []) deferred.push({ f, type: 'fix', what: x.what?.slice(0, 110), file: x.file ?? '' });
  for (const x of j.new ?? []) deferred.push({ f, type: 'new', what: `${x.kind}: ${x.name}`, file: JSON.stringify(x.where) });
}

const log = { added: [], changed: [], skipped: [] };
for (const [id, { f, s }] of cand) {
  if (!foot.has(id)) { log.skipped.push(`${id} (${f}): no such building in world data`); continue; }
  const why = [];
  const o = clean(id, s, why);
  o.src = `museum/findings_${f}`;
  const cur = specs[id];
  if (cur && (cur.conf ?? 0) > o.conf) { log.skipped.push(`${id} (${f}): current spec conf ${cur.conf} > finding ${o.conf}`); continue; }
  if (!o.edges && cur?.edges) o.edges = cur.edges;
  if (!o.edges && o.conf >= 0.5) { let e = deriveEdges(foot.get(id)); if (!e.length) e = deriveEdges(foot.get(id), 24); if (e.length) { o.edges = e; why.push(`edges derived ${JSON.stringify(e)}`); } else why.push('no road-facing edge found'); }
  const ordered = {}; for (const k of ['edges', 'floors', 'bays', 'balc', 'balcType', 'ground', 'dormers', 'roof', 'wall_colour', 'trim_colour', 'sign', 'conf', 'photo', 'src', 'notes']) if (o[k] !== undefined) ordered[k] = o[k];
  specs[id] = ordered;
  (cur ? log.changed : log.added).push(`${id} (${f}) conf ${o.conf}${cur ? ` (was ${cur.conf})` : ''}${why.length ? ' | ' + why.join('; ') : ''}`);
}

// shop-signs: validate only
const signs = rd(signsPath); let badSigns = 0;
for (const sg of signs.signs) if (!foot.has(String(sg.id)) || !(sg.t >= 0 && sg.t <= 1)) badSigns++;

for (const k of ['added', 'changed', 'skipped']) { console.log(`\n${k.toUpperCase()} ${log[k].length}`); for (const l of log[k]) console.log('  ' + l); }
console.log(`\nNOT APPLIED (geometry/code, for other packages) ${deferred.length}`);
for (const d of deferred) console.log(`  [${d.f}] ${d.type} ${d.what} -> ${d.file}`);
console.log(`\nshop-signs.json: ${signs.signs.length} entries, ${badSigns} invalid; no sign entries in findings (names ship via spec.sign)`);
console.log(`facade-specs.json: ${Object.keys(specs).length} specs`);
if (!DRY) fs.writeFileSync(specsPath, JSON.stringify(specs));

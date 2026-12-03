// Public buildings of VRSA (schools, the health centre, CTT, market, pools, community centres...): which OSM
// footprints they are, and which reference photos show them. Writes data/refs/civic3/inventory.json and copies the
// photos into data/refs/civic3/<slug>/ (local reference only: data/ is gitignored, nothing here ships).
//  - Mapillary: the repo's own cache (data/raw/mapillary), a frame counts only if a ray along its camera heading
//    (or within +-25 deg of it) hits one of the site's footprints FIRST, 4-50 m away.
//  - Wikimedia Commons: files geotagged within 120 m (1280 px thumbs), checked by eye afterwards.
// Usage: node tools/civic-refs.mjs [--no-commons]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data/refs/civic3');
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/world.json'), 'utf8'));
const heights = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/heights.json'), 'utf8'));
const roofs = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/roofs.json'), 'utf8'));
const osm = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/raw/osm.json'), 'utf8')).elements;
const O = world.origin, KX = 111320 * Math.cos((O.lat * Math.PI) / 180), KZ = 111320;
const toXZ = (lon, lat) => [(lon - O.lon) * KX, -(lat - O.lat) * KZ];
const toLL = (x, z) => [O.lat - z / KZ, O.lon + x / KX];

// ---- footprints (metres)
const B = world.buildings.map((b) => { const p = []; for (let i = 0; i < b.p.length; i += 2) p.push([b.p[i] / 10, b.p[i + 1] / 10]); return { id: b.id, t: b.t, p }; });
const inside = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const cen = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
const area = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

// ---- the public sites: OSM amenities (areas, buildings and points) in the town (not Ayamonte: x < 600 m)
const nodes = new Map(osm.filter((e) => e.type === 'node').map((e) => [e.id, e]));
const KINDS = new Set(['school', 'kindergarten', 'college', 'clinic', 'hospital', 'doctors', 'townhall', 'marketplace', 'social_facility', 'social_centre',
  'community_centre', 'post_office', 'bus_station', 'courthouse', 'police', 'fire_station', 'library']);
const LEISURE = new Set(['sports_centre', 'swimming_pool']);
const DONE = new Set([173661316, 173661434, 315873741, 686639719, 537766032, 686639720, 282061291, 257640151, 264634676, 288484408, 263129387, 263077464]);
const sites = [];
for (const e of osm) {
  const t = e.tags || {};
  const kind = KINDS.has(t.amenity) ? t.amenity : LEISURE.has(t.leisure) ? t.leisure : null;
  if (!kind) continue;
  let poly = null, pt = null;
  if (e.type === 'way') poly = e.nodes.map((n) => nodes.get(n)).filter(Boolean).map((n) => toXZ(n.lon, n.lat));
  else if (e.type === 'node') pt = toXZ(e.lon, e.lat);
  else continue;
  const c = poly ? cen(poly) : pt;
  if (c[0] > 600 || c[0] < -1700 || c[1] < -1500 || c[1] > 1600) continue;   // the town only
  let fps;
  if (t.building && poly) fps = B.filter((b) => b.id === e.id);
  else if (poly) fps = B.filter((b) => inside(cen(b.p), poly));
  else { const hit = B.find((b) => inside(pt, b.p)); fps = hit ? [hit] : []; }
  if (!fps.length && pt) { let best = null, bd = 25; for (const b of B) { const d = Math.hypot(cen(b.p)[0] - pt[0], cen(b.p)[1] - pt[1]); if (d < bd) { bd = d; best = b; } } if (best) fps = [best]; }
  const name = t.name || `${kind} ${e.id}`;
  sites.push({ name, kind, osm: `${e.type}/${e.id}`, slug: slug(name), centre: c.map((v) => +v.toFixed(1)), grounds: poly && !t.building ? poly.map((q) => q.map((v) => +v.toFixed(2))) : null,
    footprints: fps.map((b) => ({ id: b.id, t: b.t, area: Math.round(area(b.p)), h: heights[b.id] ?? null, roof: roofs[b.id] ?? null, done: DONE.has(b.id) })) });
}
// one entry per footprint set (a point inside an area already listed is folded into it)
const keep = [];
for (const s of sites.sort((a, b) => (b.grounds ? 1 : 0) - (a.grounds ? 1 : 0))) {
  const ids = new Set(s.footprints.map((f) => f.id));
  const same = keep.find((k) => k.footprints.some((f) => ids.has(f.id)) || (k.grounds && inside(s.centre, k.grounds)));
  if (same) { same.also = [...(same.also || []), s.name]; continue; }
  keep.push(s);
}
console.log(`${keep.length} sites`);

// ---- Mapillary frames that show each site
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/raw/mapillary/meta.json'), 'utf8'));
const imgDir = path.join(ROOT, 'data/raw/mapillary/img');
const have = new Set(fs.readdirSync(imgDir).map((f) => f.replace('.jpg', '')));
const frames = meta.filter((m) => have.has(m.id) && m.computed_geometry).map((m) => {
  const [x, z] = toXZ(...m.computed_geometry.coordinates);
  return { id: m.id, x, z, head: m.computed_compass_angle ?? m.compass_angle, date: m.captured_at, cam: m.camera_type };
});
// a ray from (x, z) along compass heading h (deg, 0 = north = -z): first footprint edge it crosses, and its distance
const near = (x, z, r) => B.filter((b) => { const c = cen(b.p); return Math.abs(c[0] - x) < r + 60 && Math.abs(c[1] - z) < r + 60; });
function firstHit(x, z, h, list) {
  const dx = Math.sin((h * Math.PI) / 180), dz = -Math.cos((h * Math.PI) / 180);
  let best = null, bt = 60;
  for (const b of list) for (let i = 0; i < b.p.length; i++) {
    const [ax, az] = b.p[i], [bx, bz] = b.p[(i + 1) % b.p.length], ex = bx - ax, ez = bz - az;
    const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - x) * ez - (az - z) * ex) / den, u = ((ax - x) * dz - (az - z) * dx) / den;
    if (t > 0.5 && t < bt && u >= 0 && u <= 1) { bt = t; best = b.id; }
  }
  return best ? { id: best, d: bt } : null;
}
for (const s of keep) {
  const ids = new Set(s.footprints.map((f) => f.id));
  if (!ids.size) { s.mapillary = []; continue; }
  const c = s.centre, list = near(c[0], c[1], 120);
  const cands = [];
  for (const f of frames) {
    if (Math.hypot(f.x - c[0], f.z - c[1]) > 110 || f.head == null) continue;
    let score = 0, dist = 0;
    for (const off of [-25, -12, 0, 12, 25]) {
      const h = firstHit(f.x, f.z, f.head + off, list);
      if (h && ids.has(h.id) && h.d > 4 && h.d < 50) { score += off === 0 ? 2 : 1; dist = h.d; }
    }
    if (score >= 2) cands.push({ ...f, score, dist });
  }
  // the best few, spread out (at least 8 m between cameras), newest first among equals
  cands.sort((a, b) => b.score - a.score || (b.date ?? 0) - (a.date ?? 0));
  const pick = [];
  for (const f of cands) { if (pick.length >= 6) break; if (pick.every((p) => Math.hypot(p.x - f.x, p.z - f.z) > 8)) pick.push(f); }
  s.mapillary = pick.map((f) => ({ file: `mly-${f.id}.jpg`, id: f.id, dist_m: +f.dist.toFixed(1), date: f.date ? new Date(f.date).toISOString().slice(0, 10) : null, licence: 'CC BY-SA 4.0 (Mapillary)' }));
  fs.mkdirSync(path.join(OUT, s.slug), { recursive: true });
  for (const f of pick) fs.copyFileSync(path.join(imgDir, f.id + '.jpg'), path.join(OUT, s.slug, `mly-${f.id}.jpg`));
}

// ---- Wikimedia Commons: geotagged files near each site
const UA = { 'User-Agent': 'vila-refs/1.0 (local reference collection; no redistribution)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url) { for (let k = 0; k < 4; k++) { const r = await fetch(url, { headers: UA }); if (r.ok) return r.json(); await sleep(2000 * (k + 1)); } return null; }
if (!process.argv.includes('--no-commons')) {
  for (const s of keep) {
    s.commons = [];
    const [lat, lon] = toLL(...s.centre);
    const j = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=120&ggsnamespace=6&ggslimit=30&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280`);
    const pages = Object.values(j?.query?.pages ?? {});
    for (const p of pages) {
      const ii = p.imageinfo?.[0]; if (!ii?.thumburl || !/\.(jpe?g|png)$/i.test(p.title)) continue;
      const file = 'commons-' + slug(p.title.replace(/^File:/, '')) + '.jpg';
      const dst = path.join(OUT, s.slug, file);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      if (!fs.existsSync(dst)) { const r = await fetch(ii.thumburl, { headers: UA }); if (!r.ok) continue; fs.writeFileSync(dst, Buffer.from(await r.arrayBuffer())); await sleep(700); }
      const md = ii.extmetadata || {};
      s.commons.push({ file, page: ii.descriptionurl, author: (md.Artist?.value || '').replace(/<[^>]+>/g, '').slice(0, 80), licence: md.LicenseShortName?.value || '?' });
    }
    await sleep(500);
  }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'inventory.json'), JSON.stringify(keep, null, 1));
for (const s of keep) console.log(`${s.name} [${s.kind}] fp=${s.footprints.length}${s.footprints.some((f) => f.done) ? ' (some done)' : ''} mly=${s.mapillary.length} commons=${s.commons?.length ?? '-'}${s.also ? '  +' + s.also.join(', ') : ''}`);

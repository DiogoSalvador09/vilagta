// Every place to eat or drink in town: its building, the wall its shopfront is on, where along it, and the street
// photos that show that shopfront. Writes data/refs/food/inventory.json and, per place, crops of the best Mapillary
// frames centred on the shopfront (data/refs/food/<slug>/), plus one contact sheet per 12 places to read the signs,
// awnings and colours by eye. Local reference only (data/ is gitignored).
//   node tools/food-refs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data/refs/food');
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/world.json'), 'utf8'));
const signs = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/shop-signs.json'), 'utf8')).signs;
const O = world.origin, KX = 111320 * Math.cos((O.lat * Math.PI) / 180), KZ = 111320;
const toXZ = (lon, lat) => [(lon - O.lon) * KX, -(lat - O.lat) * KZ];
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const slug = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const FOOD = /cafe|restaurant|bar|pub|bakery|pastry|ice.?cream|confectionery|fast.?food|food court|biergarten/;
const B = new Map(world.buildings.map((b) => { const p = []; for (let i = 0; i < b.p.length; i += 2) p.push([b.p[i] / 10, b.p[i + 1] / 10]); return [b.id, p]; }));
const inside = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

// ---- the list: the place list's food signs (they already have a wall), then OSM's food places it lacks
const places = [];
for (const s of signs) {
  if (!FOOD.test(s.kind) || s.extra) continue;
  const p = B.get(s.id); if (!p) continue;
  const a = p[s.edge], b = p[(s.edge + 1) % p.length];
  const pt = [a[0] + (b[0] - a[0]) * s.t, a[1] + (b[1] - a[1]) * s.t];
  places.push({ name: s.text, kind: s.kind, id: s.id, edge: s.edge, t: s.t, at: pt, signed: true });
}
const have = new Set(places.map((p) => norm(p.name)));
for (const s of world.shops) {
  const k = s.k.replace(/_/g, ' ');
  if (!FOOD.test(k) || (s.name && have.has(norm(s.name)))) continue;
  const x = s.x / 10, z = s.z / 10;
  if (x > 600 || x < -1700 || z < -1500 || z > 1600) continue;
  // the nearest wall (inside a footprint: its walls; else any within 12 m)
  let best = null;
  for (const [id, p] of B) {
    const c = p[0]; if (Math.abs(c[0] - x) > 60 || Math.abs(c[1] - z) > 60) continue;
    const inn = inside([x, z], p);
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      if (L < 2.5) continue;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (L * L))), d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
      const score = d - (inn ? 100 : 0);
      if (!best || score < best.score) best = { score, d, id, edge: i, t, inn };
    }
  }
  if (!best || (!best.inn && best.d > 12)) continue;
  const p = B.get(best.id), a = p[best.edge], b = p[(best.edge + 1) % p.length];
  places.push({ name: s.name || null, kind: k, id: best.id, edge: best.edge, t: +best.t.toFixed(3), at: [a[0] + (b[0] - a[0]) * best.t, a[1] + (b[1] - a[1]) * best.t], signed: false });
}
places.forEach((p, i) => { p.slug = `${String(i).padStart(3, '0')}-${slug(p.name || p.kind)}`; });
console.log(`${places.length} food places (${places.filter((p) => p.signed).length} already signed)`);

// ---- Mapillary frames aimed at each shopfront: 5-35 m away, the shopfront within 25 deg of the camera heading
// (any bearing for 360 panoramas), and the first wall the line of sight meets is that building's
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/raw/mapillary/meta.json'), 'utf8'));
const imgDir = path.join(ROOT, 'data/raw/mapillary/img');
const haveImg = new Set(fs.readdirSync(imgDir).map((f) => f.replace('.jpg', '')));
const frames = meta.filter((m) => haveImg.has(m.id) && m.computed_geometry).map((m) => {
  const [x, z] = toXZ(...m.computed_geometry.coordinates);
  return { id: m.id, x, z, head: m.computed_compass_angle ?? m.compass_angle, pano: m.camera_type === 'spherical' || m.camera_type === 'equirectangular', date: m.captured_at };
});
function firstHit(x, z, tx, tz, maxD) {
  let bid = null, bt = maxD;
  for (const [id, p] of B) {
    const c = p[0]; if (Math.abs(c[0] - x) > maxD + 60 || Math.abs(c[1] - z) > maxD + 60) continue;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], ex = bx - ax, ez = bz - az;
      const den = tx * ez - tz * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - x) * ez - (az - z) * ex) / den, u = ((ax - x) * tz - (az - z) * tx) / den;
      if (t > 0.3 && t < bt && u >= 0 && u <= 1) { bt = t; bid = id; }
    }
  }
  return { id: bid, d: bt };
}
const PY = 'py';
for (const pl of places) {
  const [px, pz] = pl.at, cands = [];
  for (const f of frames) {
    const dx = px - f.x, dz = pz - f.z, d = Math.hypot(dx, dz);
    if (d < 5 || d > 35 || f.head == null) continue;
    const bear = (Math.atan2(dx, -dz) * 180) / Math.PI;           // compass bearing to the shopfront (0 = north = -z)
    const off = ((bear - f.head + 540) % 360) - 180;
    if (!f.pano && Math.abs(off) > 25) continue;
    const h = firstHit(f.x, f.z, dx / d, dz / d, d + 1.5);
    if (h.id !== pl.id) continue;
    cands.push({ ...f, d, off, score: d * 0.6 + Math.abs(off) * (f.pano ? 0.05 : 0.25) - (f.date ?? 0) / 3e11 });
  }
  cands.sort((a, b) => a.score - b.score);
  pl.frames = cands.slice(0, 3).map((f) => ({ id: f.id, d: +f.d.toFixed(1), off: +f.off.toFixed(1), pano: f.pano, date: f.date ? new Date(f.date).toISOString().slice(0, 10) : null }));
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'inventory.json'), JSON.stringify(places, null, 1));
// crops centred on the shopfront + contact sheets (python / pillow)
fs.writeFileSync(path.join(OUT, '_crop.py'), `
import json, os, sys
from PIL import Image, ImageDraw
out, img = sys.argv[1], sys.argv[2]
P = json.load(open(os.path.join(out, 'inventory.json'), encoding='utf-8'))
sheet_items = []
for p in P:
    crops = []
    for f in p['frames'][:2]:
        try: im = Image.open(os.path.join(img, f['id'] + '.jpg')).convert('RGB')
        except Exception: continue
        W, H = im.size
        if f['pano']:
            cx = int((0.5 + f['off'] / 360.0) * W) % W; half = W // 10
            im = Image.fromarray(__import__('numpy').roll(__import__('numpy').asarray(im), W // 2 - cx, axis=1))
            box = (W // 2 - half, int(H * 0.40), W // 2 + half, int(H * 0.70))
        else:
            fov = 100.0; cx = int((0.5 + f['off'] / fov) * W); half = int(W * 0.22)
            box = (max(0, cx - half), int(H * 0.38), min(W, cx + half), int(H * 0.95))
        c = im.crop(box); c.thumbnail((420, 300)); crops.append(c)
    os.makedirs(os.path.join(out, p['slug']), exist_ok=True)
    for i, c in enumerate(crops): c.save(os.path.join(out, p['slug'], f'crop{i}.jpg'), quality=85)
    sheet_items.append((p, crops))
with_ph = [s for s in sheet_items if s[1]]
for k in range(0, len(with_ph), 12):
    part = with_ph[k:k + 12]
    S = Image.new('RGB', (860 * 2, 330 * 6), (20, 20, 20)); d = ImageDraw.Draw(S)
    for i, (p, crops) in enumerate(part):
        x, y = (i % 2) * 860, (i // 2) * 330
        for j, c in enumerate(crops[:2]): S.paste(c, (x + j * 430, y + 24))
        d.text((x + 4, y + 4), p['slug'] + '  [' + p['kind'] + ']', fill=(255, 220, 0))
    S.save(os.path.join(out, f'sheet{k // 12:02d}.png'))
print(len(with_ph), 'places with frames')
`);
console.log(execFileSync(PY, [path.join(OUT, '_crop.py'), OUT, imgDir], { encoding: 'utf8' }).trim());
console.log(`no frame: ${places.filter((p) => !p.frames.length).length}`);

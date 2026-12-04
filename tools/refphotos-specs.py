# Merge facade specs read off the reference photos (tools/refphotos-compare.mjs sheets) into
# public/world/facade-specs.json. The spec's main wall ("edges") is found here: the wall of that building the photo's
# camera ray (position + heading) hits first, on the LiDAR-corrected outline (align.json; same vertex order as OSM).
#   py tools/refphotos-specs.py <photoDir> <batch.json>
# batch.json: { "<buildingId>": { floors, bays, balc, balcType, ground, dormers, roof, wall_colour, trim_colour, sign, notes, conf } }
import json, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D, BATCH = sys.argv[1], sys.argv[2]
idx = json.load(open(os.path.join(D, 'index.json'), encoding='utf-8'))
w = json.load(open(os.path.join(ROOT, 'public/world/world.json'), encoding='utf-8'))
try: al = json.load(open(os.path.join(ROOT, 'public/world/align.json'), encoding='utf-8'))
except Exception: al = {'b': {}}
B = {str(b['id']): b for b in w['buildings']}
specs_path = os.path.join(ROOT, 'public/world/facade-specs.json')
specs = json.load(open(specs_path, encoding='utf-8'))
batch = json.load(open(BATCH, encoding='utf-8'))

def best(lst):
    for f in (lambda p: 6 <= p['dist'] <= 30 and p['src'] == 'Google Street View', lambda p: True):
        c = [p for p in lst if f(p)]
        if c: return c[0]

def main_edge(bid):
    b = B[bid]; p = al['b'].get(bid, b['p']); n = len(p) // 2
    pts = [(p[i * 2] / 10, p[i * 2 + 1] / 10) for i in range(n)]
    ph = best(idx[bid]); a = math.radians(ph['heading']); dx, dz = math.sin(a), -math.cos(a)
    ox, oz = ph['cx'], ph['cz']
    hit, ht = None, 1e9
    for i in range(n):
        (ax, az), (bx, bz) = pts[i], pts[(i + 1) % n]
        ex, ez = bx - ax, bz - az; den = dx * ez - dz * ex
        if abs(den) < 1e-9: continue
        t = ((ax - ox) * ez - (az - oz) * ex) / den; u = ((ax - ox) * dz - (az - oz) * dx) / den
        if 0 < t < ht and 0 <= u <= 1: ht, hit = t, i
    if hit is None:   # ray misses (oblique photo): the wall nearest the camera that faces it
        def dist(i):
            (ax, az), (bx, bz) = pts[i], pts[(i + 1) % n]; L = math.hypot(bx - ax, bz - az) or 1
            t = max(0, min(1, ((ox - ax) * (bx - ax) + (oz - az) * (bz - az)) / L / L))
            return math.hypot(ox - ax - (bx - ax) * t, oz - az - (bz - az) * t) - (0.3 * L if L > 3 else 0)
        hit = min(range(n), key=dist)
    return hit, ph

done = 0
for bid, s in batch.items():
    if bid not in B or bid not in idx: print('skip', bid); continue
    e, ph = main_edge(bid)
    out = {'edges': [e], **{k: v for k, v in s.items() if v is not None}}
    out.setdefault('conf', 0.6)
    out['notes'] = (s.get('notes') or '').strip() + f" [from {ph['src']} {ph['date']}, Diogo's reference set]"
    specs[bid] = out; done += 1
json.dump(specs, open(specs_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=None, separators=(',', ':'))
print(f'merged {done} specs; facade-specs.json now {len(specs)}')

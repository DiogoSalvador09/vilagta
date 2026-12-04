# Index a folder of reference photos of VRSA (one CSV row per photo with the place's and the camera's lat/lng, the
# heading and the distance; e.g. Diogo's "Para_o_Diogo" set, data/refs/sv) against the game's buildings.
#   py tools/refphotos-index.py data/refs/sv
# Writes <dir>/index.json: { "<buildingId>": [ {file, src, date, cx, cz, heading, dist}, ... newest first ] }
# The building is the OSM id in the file name ("prédio w123" -> way 123) when the game has it, else the building
# whose (LiDAR-corrected, public/world/align.json) outline contains the place's point, else the nearest within 8 m.
# Reference only: the photos stay in data/ (gitignored) and never ship.
import csv, json, math, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]
w = json.load(open(os.path.join(ROOT, 'public/world/world.json'), encoding='utf-8'))
try: al = json.load(open(os.path.join(ROOT, 'public/world/align.json'), encoding='utf-8'))
except Exception: al = {'b': {}}
O = w['origin']
def xz(lat, lng): return ((float(lng) - O['lon']) * 88708.0, -(float(lat) - O['lat']) * 110985.0)

rings = {}
for b in w['buildings']:
    p = al['b'].get(str(b['id']), b['p'])
    rings[b['id']] = [(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)]
grid = {}
for bid, r in rings.items():
    xs = [q[0] for q in r]; zs = [q[1] for q in r]
    for gx in range(int(min(xs) // 40), int(max(xs) // 40) + 1):
        for gz in range(int(min(zs) // 40), int(max(zs) // 40) + 1):
            grid.setdefault((gx, gz), []).append(bid)

def inside(x, z, r):
    c = False
    for i in range(len(r)):
        (xi, zi), (xj, zj) = r[i], r[i - 1]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
    return c
def dist(x, z, r):
    best = 1e9
    for i in range(len(r)):
        (ax, az), (bx, bz) = r[i - 1], r[i]
        dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L2)) if L2 else 0
        best = min(best, math.hypot(x - ax - dx * t, z - az - dz * t))
    return best
def locate(x, z):
    cand = set()
    for a in (-1, 0, 1):
        for c in (-1, 0, 1): cand.update(grid.get((int(x // 40) + a, int(z // 40) + c), []))
    for bid in cand:
        if inside(x, z, rings[bid]): return bid
    best = min(cand, key=lambda b: dist(x, z, rings[b]), default=None)
    return best if best is not None and dist(x, z, rings[best]) < 8 else None

rows = list(csv.DictReader(open(os.path.join(D, 'lista_de_fotos.csv'), encoding='utf-8-sig'), delimiter=';'))
idx, how = {}, {'id': 0, 'pos': 0, 'none': 0}
for r in rows:
    m = re.search(r' - prédio [rw](\d+) - ', r['ficheiro'])
    bid = int(m.group(1)) if m and int(m.group(1)) in rings else None
    if bid is not None: how['id'] += 1
    else:
        bid = locate(*xz(r['lat_sitio'], r['lng_sitio']))
        how['pos' if bid is not None else 'none'] += 1
    if bid is None: continue
    cx, cz = xz(r['lat_camera'], r['lng_camera'])
    idx.setdefault(str(bid), []).append({'file': r['ficheiro'], 'src': r['fonte'], 'date': r['data'], 'site': r['sitio'], 'kind': r['parte'],
                                         'cx': round(cx, 2), 'cz': round(cz, 2), 'heading': float(r['direcao_graus'] or 0), 'dist': float(r['distancia_m'] or 0)})
for v in idx.values(): v.sort(key=lambda p: (p['src'] != 'Google Street View', p['date']), reverse=False); v.sort(key=lambda p: p['date'], reverse=True)
json.dump(idx, open(os.path.join(D, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(f"{len(rows)} photos -> {len(idx)} buildings (matched by id {how['id']}, by position {how['pos']}, unmatched {how['none']})")

// Bakes data/raw/osm.json into public/world/world.json: local metres around Praça Marquês de Pombal.
// Axes: x = east, z = south (three.js convention: north is -z). Coordinates stored in decimetres (ints).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Also bakes other regions the same way (tools/bake-norte.mjs runs it for the north), from the environment:
//   BAKE_IN / BAKE_OUT: the raw OSM and the output (defaults: the town's, above)
//   BAKE_PLAY: the region's box in metres as JSON {minx, minz, maxx, maxz} (default: the town's OSM box)
//   BAKE_EXCLUDE: another raw OSM file whose roads and buildings are left out here (they're baked there already)
const IN = process.env.BAKE_IN || 'data/raw/osm.json', OUT = process.env.BAKE_OUT || 'public/world/world.json';
const raw = JSON.parse(readFileSync(IN, 'utf8'));
const ORIGIN = { lat: 37.19463, lon: -7.41563 };

const phi = (ORIGIN.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const proj = (lat, lon) => [(lon - ORIGIN.lon) * M_LON, -(lat - ORIGIN.lat) * M_LAT];

// Playable town (metres) and the wider backdrop that water/land polygons are clipped to.
const PLAY = process.env.BAKE_PLAY ? JSON.parse(process.env.BAKE_PLAY) : bboxM(raw.boxes.town);
const WIDE = { minx: PLAY.minx - 2500, minz: PLAY.minz - 2500, maxx: PLAY.maxx + 2500, maxz: PLAY.maxz + 2500 };
const EXCLUDED = new Set(), EXCLUDED_NODES = new Set();
// areas both regions have (the river, the big marshes) are drawn by the other region inside its wide box: here they
// are clipped to what lies outside it (up to four boxes), so the two worlds' areas never overlap
let SHARED_BOXES = [WIDE];
if (process.env.BAKE_EXCLUDE) {
  const other = JSON.parse(readFileSync(process.env.BAKE_EXCLUDE, 'utf8'));
  for (const e of other.elements) { if (e.type === 'node') { if (e.tags) EXCLUDED_NODES.add(e.id); } else EXCLUDED.add(`${e.type}/${e.id}`); }
  const op = bboxM(other.boxes.town), T = { minx: op.minx - 2500, minz: op.minz - 2500, maxx: op.maxx + 2500, maxz: op.maxz + 2500 }, W = WIDE;
  const zLo = Math.max(W.minz, T.minz), zHi = Math.min(W.maxz, T.maxz);
  SHARED_BOXES = [
    T.minz > W.minz && { minx: W.minx, maxx: W.maxx, minz: W.minz, maxz: Math.min(W.maxz, T.minz) },
    T.maxz < W.maxz && { minx: W.minx, maxx: W.maxx, minz: Math.max(W.minz, T.maxz), maxz: W.maxz },
    T.minx > W.minx && zHi > zLo && { minx: W.minx, maxx: Math.min(W.maxx, T.minx), minz: zLo, maxz: zHi },
    T.maxx < W.maxx && zHi > zLo && { minx: Math.max(W.minx, T.maxx), maxx: W.maxx, minz: zLo, maxz: zHi },
  ].filter(Boolean);
}
/** The boxes an area is clipped to: the whole wide box, or (shared with the other region) only what's outside its. */
const areaBoxes = (key) => (EXCLUDED.has(key) ? SHARED_BOXES : [WIDE]);
function bboxM([minLon, minLat, maxLon, maxLat]) {
  const [x0, z0] = proj(maxLat, minLon);
  const [x1, z1] = proj(minLat, maxLon);
  return { minx: x0, minz: z0, maxx: x1, maxz: z1 };
}

const nodes = new Map();
const ways = new Map();
const rels = [];
for (const e of raw.elements) {
  if (e.type === 'node') nodes.set(e.id, e);
  else if (e.type === 'way') ways.set(e.id, e);
  else rels.push(e);
}
const pt = (id) => { const n = nodes.get(id); return n ? proj(n.lat, n.lon) : null; };
const wayPts = (w) => { const out = []; for (const id of w.nodes) { const p = pt(id); if (!p) return null; out.push(p); } return out; };

// ---------- helpers ----------
const names = [];
const nameIdx = new Map();
const nm = (s) => { if (!s) return -1; if (!nameIdx.has(s)) { nameIdx.set(s, names.length); names.push(s); } return nameIdx.get(s); };
const dm = (v) => Math.round(v * 10);
const flat = (pts) => pts.flatMap(([x, z]) => [dm(x), dm(z)]);
function hash(n) { let h = n | 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function area(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]); return a / 2; }
function open(pts) { const a = pts[0], b = pts[pts.length - 1]; return a[0] === b[0] && a[1] === b[1] ? pts.slice(0, -1) : pts; }
function inside(p, b) { return p[0] >= b.minx && p[0] <= b.maxx && p[1] >= b.minz && p[1] <= b.maxz; }
// Sutherland–Hodgman against an axis-aligned box.
function clip(pts, b) {
  const edges = [
    (p) => p[0] >= b.minx, (p) => p[0] <= b.maxx, (p) => p[1] >= b.minz, (p) => p[1] <= b.maxz,
  ];
  const cut = [
    (a, c) => lerpAt(a, c, 0, b.minx), (a, c) => lerpAt(a, c, 0, b.maxx), (a, c) => lerpAt(a, c, 1, b.minz), (a, c) => lerpAt(a, c, 1, b.maxz),
  ];
  let out = pts;
  for (let k = 0; k < 4 && out.length; k++) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      const ci = edges[k](cur), pi = edges[k](prev);
      if (ci) { if (!pi) out.push(cut[k](prev, cur)); out.push(cur); } else if (pi) out.push(cut[k](prev, cur));
    }
  }
  return out;
}
function lerpAt(a, c, axis, v) { const t = (v - a[axis]) / (c[axis] - a[axis]); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; }

// Join a relation's member ways into closed rings.
function rings(memberWays) {
  const segs = memberWays.map((w) => w.nodes.slice()).filter((s) => s.length > 1);
  const out = [];
  while (segs.length) {
    let ring = segs.shift();
    let guard = 0;
    while (ring[0] !== ring[ring.length - 1] && guard++ < 10000) {
      const end = ring[ring.length - 1];
      const i = segs.findIndex((s) => s[0] === end || s[s.length - 1] === end);
      if (i < 0) break;
      const s = segs.splice(i, 1)[0];
      ring = ring.concat(s[0] === end ? s.slice(1) : s.reverse().slice(1));
    }
    if (ring[0] === ring[ring.length - 1]) {
      const pts = ring.map(pt);
      if (pts.every(Boolean)) out.push(open(pts));
    }
  }
  return out;
}

// ---------- classify ----------
const ROAD = {
  motorway: [12, 2], motorway_link: [6.5, 1], trunk: [10, 2], trunk_link: [6.5, 1], primary: [9, 2], primary_link: [6, 1], secondary: [8, 2], secondary_link: [6, 1],
  tertiary: [7.5, 2], tertiary_link: [6, 1], residential: [6.5, 2], unclassified: [6, 2], living_street: [5, 1],
  service: [4.5, 1], pedestrian: [5, 0], footway: [2.4, 0], cycleway: [2.4, 0], path: [1.6, 0], track: [3.2, 0], steps: [2, 0],
};
const DRIVABLE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street', 'service', 'track']);

function areaKind(t) {
  if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'basin' || t.landuse === 'reservoir' || t.leisure === 'swimming_pool' || t.landuse === 'salt_pond') return t.leisure === 'swimming_pool' ? 'pool' : 'water';
  if (t.natural === 'wetland') return t.wetland === 'tidalflat' ? 'mud' : 'marsh';
  if (t.natural === 'wood' || t.landuse === 'forest') return 'forest';
  if (t.natural === 'scrub' || t.natural === 'heath') return 'scrub';
  if (t.natural === 'beach' || t.natural === 'sand') return 'sand';
  if (t.leisure === 'pitch') return t.surface === 'grass' || t.surface === 'artificial_turf' || !t.surface ? 'pitch' : 'court';
  if (t.leisure === 'track') return 'track';
  if (t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'grass' || t.landuse === 'village_green' || t.landuse === 'recreation_ground') return 'park';
  if (t.landuse === 'farmland' || t.landuse === 'meadow' || t.landuse === 'orchard' || t.natural === 'grassland') return 'field';
  if (t.amenity === 'parking' && t.parking !== 'underground' && t.parking !== 'multi-storey') return 'parking';
  if (t.highway === 'pedestrian' && (t.area === 'yes' || t.place === 'square')) return 'plaza';
  if (t.place === 'square') return 'plaza';
  if (t.landuse === 'industrial' || t.landuse === 'railway' || t.landuse === 'construction' || t.landuse === 'brownfield') return 'industrial';
  return null;
}

function buildingInfo(t, id, pts) {
  const type = t.building === 'yes' ? (t.amenity || t.shop ? 'commercial' : 'yes') : t.building;
  let levels = parseFloat(t['building:levels']);
  const fp = Math.abs(area(pts));
  if (!(levels >= 0)) {
    const r = hash(id);
    if (type === 'house' || type === 'detached' || type === 'terrace' || type === 'semidetached_house') levels = r < 0.6 ? 1 : 2;
    else if (type === 'apartments' || type === 'residential') levels = 3 + Math.floor(r * 3);
    else if (type === 'industrial' || type === 'warehouse' || type === 'hangar') levels = 1;
    else if (type === 'hut' || type === 'shed' || type === 'garage' || type === 'garages' || type === 'kiosk') levels = 1;
    else levels = fp > 400 ? 2 + Math.floor(r * 2) : 1 + Math.floor(r * 2);
  }
  levels = Math.max(levels, 0);
  let h = parseFloat(t.height);
  const floorH = type === 'industrial' || type === 'warehouse' || type === 'hangar' ? 6 : 3.2;
  if (!(h > 0)) h = levels === 0 ? 3 : levels * floorH + 0.6;
  let minH = parseFloat(t.min_height) || (parseFloat(t['building:min_level']) || 0) * 3.2;
  if (type === 'roof') { minH = Math.max(minH, 3.6); h = Math.max(h, 4.2); }
  return { type, levels: Math.round(levels), h, minH, roof: t['roof:shape'] || null, colour: t['building:colour'] || null, roofColour: t['roof:colour'] || null };
}

// OSM buildings that are not there: checked on the 2023 DGT ortho (30 cm, RGB + infrared) and oblique 3D imagery.
//  - 1348052518: a 7 m "building=yes" circle in the pine wood west of the stadium (mapped 2025): only a pale sandy
//    clearing, no roof, no shadow (it came out as a 7 m box in the game).
const NOT_REAL = new Set([1348052518]);
// OSM nodes that sit a few metres off the real object: id -> [x, z] in metres, measured on the 2023 DGT ortho.
//  - 5751196701..05, the five kiosks round Praça Marquês de Pombal: all mapped ~2.9 m north of the real white
//    canopies (out in the street); the real ones stand on the edge of the square by the trees and benches.
const MOVED_NODES = new Map([
  [5751196701, [-15.92, -18.47]], [5751196702, [11.81, -25.74]], [5751196703, [30.26, -15.22]],
  [5751196704, [37.65, 12.28]], [5751196705, [27.19, 29.11]],
]);
// Roads that OSM runs on past where the real road ends: way id -> metres cut off the end of the way.
//  - 120602584 Rua Camilo Castelo Branco is joined to the centreline of the pedestrian Rua Dr. Teófilo Braga, so
//    its asphalt, kerbs and sidewalks covered the north half of the avenida's paving. The real road stops at the
//    avenida's north building line (2023 ortho), 4.6 m short of that node; the paving runs on unbroken.
const TRIM_END = new Map([[120602584, 4.6]]);
// One road in reality, two ways in OSM only because the pedestrian street starts at the bend: joined so the
// asphalt, kerbs and sidewalks bend round as one road instead of two flat road ends with a notch between them.
//  - 77389496 + 618771267, Rua Dr. Teófilo Braga where it turns south at the west end of the pedestrian street.
const JOIN_WAYS = [[77389496, 618771267]];
function trimEnd(pts, m) {
  const out = pts.slice();
  while (out.length > 2 && m > 0) {
    const [ax, az] = out[out.length - 2], [bx, bz] = out[out.length - 1], L = Math.hypot(bx - ax, bz - az);
    if (L > m + 0.5) { out[out.length - 1] = [bx - ((bx - ax) * m) / L, bz - ((bz - az) * m) / L]; break; }
    out.pop(); m -= L;
  }
  return out;
}

// ---------- collect ----------
const roads = [];
const buildings = [];
const areas = [];
const pois = [];
const shops = [];
const props = [];
const usedAsBuildingOuter = new Set();

for (const r of rels) {
  const t = r.tags || {};
  if (t.type !== 'multipolygon') continue;
  const outerWays = r.members.filter((m) => m.type === 'way' && m.role !== 'inner').map((m) => ways.get(m.ref)).filter(Boolean);
  const innerWays = r.members.filter((m) => m.type === 'way' && m.role === 'inner').map((m) => ways.get(m.ref)).filter(Boolean);
  if (!outerWays.length) continue;
  const outers = rings(outerWays);
  const inners = rings(innerWays);
  if (t.building) {
    if (EXCLUDED.has(`relation/${r.id}`)) { for (const w of outerWays) usedAsBuildingOuter.add(w.id); continue; }
    for (const o of outers) {
      if (!o.some((p) => inside(p, WIDE))) continue;
      const info = buildingInfo(t, r.id, o);
      buildings.push({ id: r.id, pts: o, info, name: t.name });
    }
    for (const w of outerWays) usedAsBuildingOuter.add(w.id);
    continue;
  }
  const kind = areaKind(t);
  if (!kind) continue;
  for (const B of areaBoxes(`relation/${r.id}`)) for (const o of outers) {
    const c = clip(o, B);
    if (c.length < 3) continue;
    const holes = inners.filter((h) => h.some((p) => inside(p, B))).map((h) => clip(h, B)).filter((h) => h.length >= 3);
    areas.push({ k: kind, p: flat(c), h: holes.map(flat) });
  }
}

for (const [a, b] of JOIN_WAYS) {
  const wa = ways.get(a), wb = ways.get(b);
  if (wa && wb && wa.nodes[wa.nodes.length - 1] === wb.nodes[0]) { ways.set(a, { ...wa, nodes: wa.nodes.concat(wb.nodes.slice(1)) }); ways.delete(b); }
}

for (const w of ways.values()) {
  const t = w.tags;
  if (!t) continue;
  const pts = wayPts(w);
  if (!pts || pts.length < 2) continue;
  const closed = w.nodes[0] === w.nodes[w.nodes.length - 1];
  // baked in the other region already: its roads and buildings only (areas are clipped per region anyway)
  if (EXCLUDED.has(`way/${w.id}`) && (t.building || t.highway || t.route === 'ferry')) continue;

  if (t.building && closed && !usedAsBuildingOuter.has(w.id)) {
    const p = open(pts);
    if (p.length >= 3 && p.some((q) => inside(q, WIDE)) && !NOT_REAL.has(w.id)) buildings.push({ id: w.id, pts: p, info: buildingInfo(t, w.id, p), name: t.name });
    continue;
  }
  if (t.building === undefined && t['building:part']) continue;

  if (t.highway && ROAD[t.highway] && t.area !== 'yes') {
    if (!pts.some((q) => inside(q, WIDE))) continue;
    const [defW, defLanes] = ROAD[t.highway];
    const lanes = parseInt(t.lanes) || defLanes;
    const width = parseFloat(t.width) || (lanes > 2 ? lanes * 3.2 : defW);
    roads.push({
      n: nm(t.name), c: t.highway, w: Math.round(width * 10) / 10, l: lanes,
      o: t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout' ? 1 : t.oneway === '-1' ? -1 : 0,
      d: DRIVABLE.has(t.highway) ? 1 : 0,
      ra: t.junction === 'roundabout' ? 1 : 0,
      br: t.bridge && t.bridge !== 'no' ? 1 : 0,
      s: t.surface || null,
      p: flat(TRIM_END.has(w.id) ? trimEnd(pts, TRIM_END.get(w.id)) : pts),
    });
  }
  if (t.highway === 'pedestrian' || t.place === 'square' || !t.highway) {
    const kind = areaKind(t);
    if (kind && closed) for (const B of areaBoxes(`way/${w.id}`)) {
      const c = clip(open(pts), B);
      if (c.length >= 3) areas.push({ k: kind, p: flat(c), h: [] });
    }
  }
  if (t.natural === 'tree_row' && pts.some((q) => inside(q, PLAY))) {
    // Trees every ~8 m along the row.
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < len; s += 8) props.push(['tree', dm(ax + ((bx - ax) * s) / len), dm(az + ((bz - az) * s) / len)]);
    }
  }
  if (t.waterway === 'river' || t.waterway === 'stream' || t.waterway === 'canal') {
    // line features only used for the map; water surfaces come from polygons
  }
  if ((t.name && (t.amenity || t.tourism || t.leisure || t.historic || t.man_made)) && closed && !EXCLUDED.has(`way/${w.id}`)) {
    const c = open(pts).reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((v) => v / (pts.length - 1));
    if (inside(c, WIDE)) pois.push({ name: t.name, k: t.amenity || t.tourism || t.leisure || t.historic || t.man_made, x: dm(c[0]), z: dm(c[1]) });
  }
  if (t.route === 'ferry') roads.push({ n: nm(t.name), c: 'ferry', w: 0, l: 0, o: 0, d: 0, ra: 0, br: 0, s: null, p: flat(pts) });
}

const PROP_NODES = { bench: 'bench', waste_basket: 'bin', recycling: 'recycling', street_lamp: 'lamp', tree: 'tree', bicycle_parking: 'bikerack', fountain: 'fountain', telephone: 'phone', post_box: 'postbox', bollard: 'bollard', traffic_signals: 'signal', bus_stop: 'busstop' };
for (const n of nodes.values()) {
  const t = n.tags;
  if (!t || EXCLUDED_NODES.has(n.id)) continue;
  const p = MOVED_NODES.get(n.id) || proj(n.lat, n.lon);
  if (!inside(p, WIDE)) continue;
  const pk = PROP_NODES[t.amenity] || PROP_NODES[t.highway] || PROP_NODES[t.natural] || PROP_NODES[t.barrier];
  if (pk && inside(p, PLAY)) props.push([pk, dm(p[0]), dm(p[1])]);
  if (t.shop || ['cafe', 'restaurant', 'bar', 'pub', 'fast_food', 'bank', 'pharmacy', 'ice_cream', 'pastry'].includes(t.amenity)) {
    shops.push({ name: t.name || null, k: t.shop || t.amenity, x: dm(p[0]), z: dm(p[1]) });
  } else if (t.name && (t.amenity || t.tourism || t.historic || t.man_made || t.place || t.leisure)) {
    pois.push({ name: t.name, k: t.amenity || t.tourism || t.historic || t.man_made || t.place || t.leisure, x: dm(p[0]), z: dm(p[1]), h: parseFloat(t.height) || undefined });
  }
}

// ---------- emit ----------
const world = {
  v: 1,
  made: new Date().toISOString(),
  origin: ORIGIN,
  attribution: 'Map data © OpenStreetMap contributors (ODbL)',
  play: [PLAY.minx, PLAY.minz, PLAY.maxx, PLAY.maxz].map(Math.round),
  wide: [WIDE.minx, WIDE.minz, WIDE.maxx, WIDE.maxz].map(Math.round),
  names,
  roads,
  buildings: buildings.map((b) => {
    let p = b.pts;
    if (area(p) < 0) p = p.slice().reverse(); // consistent winding
    const i = b.info;
    return { id: b.id, t: i.type, lv: i.levels, h: Math.round(i.h * 10) / 10, mh: i.minH || 0, rs: i.roof, c: i.colour, rc: i.roofColour, n: b.name ? nm(b.name) : -1, p: flat(p) };
  }),
  areas,
  pois,
  shops,
  props,
};
mkdirSync('public/world', { recursive: true });
const json = JSON.stringify(world);
writeFileSync(OUT, json);
const count = (arr, key) => arr.reduce((m, x) => ((m[x[key]] = (m[x[key]] || 0) + 1), m), {});
console.log(`${OUT} ${(json.length / 1e6).toFixed(2)} MB`);
console.log('play box (m):', world.play, 'wide:', world.wide);
console.log('roads', roads.length, 'buildings', buildings.length, 'areas', areas.length, count(areas, 'k'));
console.log('pois', pois.length, 'shops', shops.length, 'props', props.length, count(props.map((p) => ({ k: p[0] })), 'k'));

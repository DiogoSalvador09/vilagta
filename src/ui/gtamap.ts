// GTA-style map of the real VRSA: land, building blocks, streets sized by class (main roads wider), water,
// parks, spaced uppercase district labels, blips, the player arrow and a soft pink GPS route along the real road
// network. Drawn as vectors (Path2D in metres), so it is sharp at every zoom; the same renderer feeds the pause
// map and the minimap, both in the minimap's palette (pale by day, navy-violet at night: miniPalette).
import type { Box, Road, World } from '../world/data';

export const C = {
  bg: '#1d2025',        // beyond the map
  land: '#2b2d31',
  block: '#3a3d42',     // building footprints
  blockEdge: '#45484e',
  park: '#2c3a2e',
  field: '#353628',
  sand: '#4a4535',
  water: '#253645',
  waterEdge: '#2f4556',
  road: '#d8cfb8',      // local streets
  roadMain: '#f0d79a',  // primary / secondary / tertiary
  path: '#5d5b55',
  route: '#ff7ab6',     // GPS: soft pink
  // place names (the pause map): text and the halo round it
  label: '#ebe8e0', labelNature: '#aac8a0', labelWater: '#96b9d2', halo: '#101214',
};

/** The minimap's palette: light and faded (pale ground, grey blocks, near-white streets, soft water), so the
 *  GPS line and the blips read at a glance over it. The pause map uses it too (the friend, 4 Dec). */
export const C_MINI: typeof C = {
  ...C,
  bg: '#a9a7a1', land: '#c3c1ba', block: '#a6a8ad', blockEdge: '#9c9ea3', park: '#afbca4', field: '#bfbba5',
  sand: '#d3cbb0', water: '#93a8b6', waterEdge: '#8a9fad', road: '#e2dfd8', roadMain: '#eeebe3', path: '#b6b3ab',
  route: '#ff7ab6',
  label: '#4a4b51', labelNature: '#56694c', labelWater: '#3f5d70', halo: '#ebe9e3',
};

/** The minimap at night: deep navy-violet ground, lilac-grey streets (the pink route glows over it). */
export const C_MINI_NIGHT: typeof C = {
  ...C_MINI,
  bg: '#15142a', land: '#1f1e36', block: '#2e2c4a', blockEdge: '#363455', park: '#1f2a33', field: '#25243a',
  sand: '#2c2a40', water: '#141b33', waterEdge: '#1c2442', road: '#56537a', roadMain: '#6a6790', path: '#34324f',
  label: '#d8d5ee', labelNature: '#a2bcab', labelWater: '#97abdc', halo: '#121126',
};

const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
let palMemo: { k: number; p: typeof C } | null = null;
/** The minimap's colours for how dark it is (0 day .. 1 night), blended key by key (memoised on k). */
export function miniPalette(k: number): typeof C {
  if (palMemo && palMemo.k === k) return palMemo.p;
  const p = { ...C_MINI } as Record<string, string>;
  for (const key of Object.keys(C_MINI) as (keyof typeof C)[]) {
    const a = C_MINI[key], b = C_MINI_NIGHT[key];
    if (a === b || !a.startsWith('#') || !b.startsWith('#')) continue;
    const A = hexRgb(a), B = hexRgb(b);
    p[key] = '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  palMemo = { k, p: p as typeof C };
  return palMemo.p;
}
/** `hex` (#rrggbb) at alpha `a`. */
export const rgba = (hex: string, a: number) => { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };

interface Label { name: string; x: number; z: number; kind: string }
export interface Blip { x: number; z: number; kind: 'fuel' | 'marina' | 'ferry' | 'stadium' | 'lighthouse' | 'police' | 'health' | 'monument' }

type Layer = 'water' | 'parks' | 'fields' | 'sand' | 'blocks' | 'paths' | 'streets' | 'mains';
const TILE = 250;
const tileKey = (tx: number, tz: number) => (tx + 1000) * 4096 + (tz + 1000);

const MAIN = new Set(['trunk', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);

export class GtaMap {
  readonly box: Box;
  /**
   * Geometry is bucketed into 250 m tiles (plus a 'big' bucket for areas wider than ~2 tiles, drawn once), so a
   * frame only strokes what is on screen: the minimap went from ~12 ms per redraw (whole 7x8 km region) to <1 ms.
   */
  private tiles = new Map<number, Partial<Record<Layer, Path2D>>>();
  private big: Partial<Record<Layer, Path2D>> = {};
  labels: Label[] = [];
  blips: Blip[] = [];
  readonly router: Router;

  constructor(world: World) {
    this.box = world.wide;
    const poly = (p: Path2D, pts: Float32Array) => { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); };
    const line = (p: Path2D, pts: Float32Array) => { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); };
    // Put one shape into every tile its bounding box touches (or the big bucket); `add` writes its path.
    const put = (layer: Layer, pts: Float32Array, add: (p: Path2D) => void) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
      if (x1 - x0 > TILE * 2 || z1 - z0 > TILE * 2) { add((this.big[layer] ??= new Path2D())); return; }
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
        for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) {
          const k = tileKey(tx, tz); let t = this.tiles.get(k); if (!t) this.tiles.set(k, (t = {}));
          add((t[layer] ??= new Path2D()));
        }
    };
    for (const a of world.areas) {
      const layer: Layer | null = a.kind === 'water' ? 'water'
        : ['park', 'forest', 'scrub', 'pitch', 'marsh', 'track', 'court'].includes(a.kind) ? 'parks'
        : ['field', 'mud'].includes(a.kind) ? 'fields'
        : a.kind === 'sand' ? 'sand' : null;
      if (!layer) continue;
      put(layer, a.pts, (p) => { poly(p, a.pts); for (const h of a.holes) poly(p, h); });
    }
    for (const b of world.buildings) if (b.pts.length >= 6) put('blocks', b.pts, (p) => poly(p, b.pts));
    for (const r of world.roads) {
      if (r.cls === 'ferry') continue;
      const layer: Layer | null = !r.drivable ? 'paths' : MAIN.has(r.cls) ? 'mains' : r.cls !== 'track' ? 'streets' : null;
      if (layer) put(layer, r.pts, (p) => line(p, r.pts));
    }
    // Blips from the real points of interest.
    for (const p of world.pois) {
      const k = p.kind;
      const blip: Blip['kind'] | null = k === 'fuel' ? 'fuel' : k === 'marina' ? 'marina' : k === 'ferry_terminal' ? 'ferry'
        : k === 'stadium' ? 'stadium' : k === 'police' ? 'police' : k === 'hospital' || k === 'clinic' ? 'health' : null;
      if (blip && !this.blips.some((b) => b.kind === blip && Math.hypot(b.x - p.x, b.z - p.z) < 120)) this.blips.push({ x: p.x, z: p.z, kind: blip });
    }
    this.blips.push({ x: -57, z: 865, kind: 'lighthouse' }, { x: 6, z: 4, kind: 'monument' });
    fetch('/world/labels.json').then((r) => (r.ok ? r.json() : [])).then((l: Label[]) => { this.labels = l; }).catch(() => {});
    this.router = new Router(world.roads);
  }

  /**
   * Draw the map into `g` (canvas pixels W x H) centred on (cx, cz) metres, `ppm` pixels per metre, rotated
   * by `rot` radians (0 = north up). Labels/blips are drawn upright.
   */
  draw(g: CanvasRenderingContext2D, W: number, H: number, cx: number, cz: number, ppm: number, rot = 0, opts: {
    labels?: boolean; blips?: boolean; route?: number[] | null; waypoint?: { x: number; z: number } | null; dpr?: number; anchorY?: number;
    /** colours (default: the dark pause-map look) */ pal?: typeof C; /** multiply wash over the ground */ tint?: string;
    /** GPS line width in screen px (default 4.2), and the radius in px round the anchor over which it fades in */ routePx?: number; routeFade?: [number, number];
  } = {}) {
    const dpr = opts.dpr ?? 1, ay = opts.anchorY ?? 0.5, P = opts.pal ?? C;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H * ay); g.rotate(rot); g.scale(ppm, ppm); g.translate(-cx, -cz);
    // Radius (metres) from the anchor to the farthest screen corner: everything the rotated view can show.
    const rad = Math.hypot(W / 2, H * Math.max(ay, 1 - ay)) / ppm;
    this.drawLayers(g, ppm, dpr, cx - rad, cz - rad, cx + rad, cz + rad, P);
    if (opts.tint) {   // a colour wash over the ground only (multiply), under the route and blips
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = opts.tint; g.fillRect(0, 0, W, H); g.restore();
    }
    const px = (w: number, minPx: number) => Math.max(w, (minPx * dpr) / ppm);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (opts.route && opts.route.length >= 4) {
      const r = new Path2D(); r.moveTo(opts.route[0], opts.route[1]);
      for (let i = 2; i < opts.route.length; i += 2) r.lineTo(opts.route[i], opts.route[i + 1]);
      let stroke: string | CanvasGradient = P.route;
      if (opts.routeFade) {
        // transparent under the player, full a little ahead (gradient in metres: the canvas maps metres here)
        const gr = g.createRadialGradient(cx, cz, (opts.routeFade[0] * dpr) / ppm, cx, cz, (opts.routeFade[1] * dpr) / ppm);
        gr.addColorStop(0, rgba(P.route, 0)); gr.addColorStop(1, P.route);
        stroke = gr;
      }
      g.strokeStyle = stroke; g.lineWidth = px(5, opts.routePx ?? 4.2); g.stroke(r);
    }
    g.restore();
    const toScreen = (x: number, z: number) => {
      const dx = (x - cx) * ppm, dz = (z - cz) * ppm, c = Math.cos(rot), s = Math.sin(rot);
      return [W / 2 + dx * c - dz * s, H * ay + dx * s + dz * c];
    };
    if (opts.labels) {
      // spaced capitals in the HUD's condensed face, each in a halo of the ground's colour (dark on the pale day
      // map, light at night: the palette's)
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = P.halo; g.lineWidth = 3.2 * dpr;
      for (const l of this.labels) {
        const [x, y] = toScreen(l.x, l.z);
        if (x < -200 || y < -50 || x > W + 200 || y > H + 50) continue;
        const big = l.kind === 'town' || l.kind === 'water', t = l.name.toUpperCase();
        g.font = `${big ? 800 : 600} ${(big ? 17 : 14) * dpr}px VilaUi, Bahnschrift, 'Arial Narrow', sans-serif`;
        g.letterSpacing = `${(big ? 4 : 2.4) * dpr}px`;
        g.fillStyle = l.kind === 'nature' ? P.labelNature : l.kind === 'water' ? P.labelWater : P.label;
        g.strokeText(t, x, y); g.fillText(t, x, y);
      }
      g.restore();
    }
    if (opts.blips) for (const b of this.blips) { const [x, y] = toScreen(b.x, b.z); drawBlip(g, b.kind, x, y, (opts.labels ? 13 : 10) * dpr); }
    if (opts.waypoint) { const [x, y] = toScreen(opts.waypoint.x, opts.waypoint.z); drawWaypoint(g, x, y, 9 * dpr); }
    return toScreen;
  }

  /** Vector layers for the world rect [x0,x1]x[z0,z1]; `g` already maps metres to pixels at `ppm`. */
  private drawLayers(g: CanvasRenderingContext2D, ppm: number, dpr: number, x0: number, z0: number, x1: number, z1: number, C: typeof C_MINI) {
    // land inside the data box, background beyond it (no grey bands)
    g.fillStyle = C.land; g.fillRect(this.box.minx, this.box.minz, this.box.maxx - this.box.minx, this.box.maxz - this.box.minz);
    const vt: Partial<Record<Layer, Path2D>>[] = [this.big];
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
      for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) { const t = this.tiles.get(tileKey(tx, tz)); if (t) vt.push(t); }
    const fill = (l: Layer, rule?: CanvasFillRule) => { for (const t of vt) { const p = t[l]; if (p) rule ? g.fill(p, rule) : g.fill(p); } };
    const stroke = (l: Layer) => { for (const t of vt) { const p = t[l]; if (p) g.stroke(p); } };
    g.fillStyle = C.field; fill('fields', 'evenodd');
    g.fillStyle = C.sand; fill('sand', 'evenodd');
    g.fillStyle = C.park; fill('parks', 'evenodd');
    g.fillStyle = C.water; fill('water', 'evenodd');
    g.lineWidth = 1.5 / ppm * dpr; g.strokeStyle = C.waterEdge; stroke('water');
    g.lineCap = 'round'; g.lineJoin = 'round';
    const px = (w: number, minPx: number) => Math.max(w, (minPx * dpr) / ppm);
    if (ppm > 0.6) { g.strokeStyle = C.path; g.lineWidth = px(1.8, 0.8); stroke('paths'); }
    g.fillStyle = C.block; fill('blocks');
    if (ppm > 1.2) { g.lineWidth = 0.6 / ppm * dpr; g.strokeStyle = C.blockEdge; stroke('blocks'); }
    g.strokeStyle = C.road; g.lineWidth = px(6.5, 1.3); stroke('streets');
    g.strokeStyle = C.roadMain; g.lineWidth = px(10, 2.2); stroke('mains');
  }
}

/** Player arrow (white, dark outline unless `bare`), pointing along `heading` on screen. */
export function drawPlayer(g: CanvasRenderingContext2D, x: number, y: number, screenAngle: number, s: number, bare = false) {
  g.save(); g.translate(x, y); g.rotate(screenAngle);
  g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.72, s * 0.85); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.72, s * 0.85); g.closePath();
  g.fillStyle = '#ffffff'; g.fill(); if (!bare) { g.lineWidth = s * 0.16; g.strokeStyle = '#111'; g.stroke(); }
  g.restore();
}

/** Waypoint: a pink dot in a white ring (as on the minimap). */
export function drawWaypoint(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = s * 0.6;
  g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  g.shadowBlur = 0;
  g.beginPath(); g.arc(x, y, s * 0.74, 0, Math.PI * 2); g.fillStyle = C.route; g.fill();
  g.restore();
}

/** Round blips with a simple pictogram (fuel pump, anchor, boat, ...), GTA-style dark disc with a light glyph. */
function drawBlip(g: CanvasRenderingContext2D, kind: Blip['kind'], x: number, y: number, r: number) {
  const col: Record<Blip['kind'], string> = { fuel: '#e6c15a', marina: '#6fb8e8', ferry: '#6fb8e8', stadium: '#e8e4da', lighthouse: '#f2e9c9', police: '#5a8cff', health: '#ff6b6b', monument: '#e8e4da' };
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = 'rgba(14,16,18,0.88)'; g.fill();
  g.lineWidth = r * 0.14; g.strokeStyle = col[kind]; g.stroke();
  g.strokeStyle = g.fillStyle = col[kind]; g.lineWidth = r * 0.16; g.lineCap = 'round';
  const k = r * 0.5;
  g.beginPath();
  switch (kind) {
    case 'fuel': g.fillRect(-k * 0.7, -k * 0.8, k * 0.9, k * 1.6); g.moveTo(k * 0.3, -k * 0.4); g.lineTo(k * 0.8, -k * 0.1); g.lineTo(k * 0.8, k * 0.6); break;
    case 'marina': case 'ferry': g.moveTo(0, -k); g.lineTo(0, k); g.moveTo(-k * 0.5, -k * 0.5); g.lineTo(k * 0.5, -k * 0.5); g.moveTo(-k * 0.8, k * 0.2); g.quadraticCurveTo(0, k * 1.4, k * 0.8, k * 0.2); break;
    case 'stadium': g.ellipse(0, 0, k, k * 0.62, 0, 0, Math.PI * 2); g.moveTo(-k * 0.5, 0); g.lineTo(k * 0.5, 0); break;
    case 'lighthouse': g.moveTo(-k * 0.35, k); g.lineTo(-k * 0.2, -k * 0.5); g.lineTo(k * 0.2, -k * 0.5); g.lineTo(k * 0.35, k); g.moveTo(-k * 0.3, -k * 0.75); g.lineTo(k * 0.3, -k * 0.75); break;
    case 'police': g.moveTo(0, -k); g.lineTo(k * 0.8, -k * 0.5); g.lineTo(k * 0.6, k * 0.5); g.lineTo(0, k); g.lineTo(-k * 0.6, k * 0.5); g.lineTo(-k * 0.8, -k * 0.5); g.closePath(); break;
    case 'health': g.moveTo(0, -k); g.lineTo(0, k); g.moveTo(-k, 0); g.lineTo(k, 0); break;
    case 'monument': g.moveTo(0, -k); g.lineTo(k * 0.25, k * 0.6); g.lineTo(-k * 0.25, k * 0.6); g.closePath(); g.moveTo(-k * 0.6, k * 0.8); g.lineTo(k * 0.6, k * 0.8); break;
  }
  g.stroke();
  g.restore();
}

/** Road graph over the drivable network (OSM ways share their junction nodes) + A* shortest route. */
export class Router {
  private nodes: { x: number; z: number; edges: { to: number; len: number; pts: number[] }[] }[] = [];
  private key = new Map<string, number>();
  /** Distinct roads meeting at each node (3+ = a junction where the GPS may call a turn). */
  private deg: Uint8Array;
  /** Whether the route vertex at (x, z) is a junction (route points are node positions). */
  junction(x: number, z: number) { const i = this.key.get(`${Math.round(x * 2)},${Math.round(z * 2)}`); return i !== undefined && this.deg[i] >= 3; }
  constructor(roads: Road[]) {
    const id = (x: number, z: number) => {
      const k = `${Math.round(x * 2)},${Math.round(z * 2)}`;
      let i = this.key.get(k);
      if (i === undefined) { i = this.nodes.length; this.nodes.push({ x, z, edges: [] }); this.key.set(k, i); }
      return i;
    };
    const nb: Set<number>[] = [];
    for (const r of roads) {
      if (!r.drivable || r.cls === 'track') continue;
      const n = r.pts.length / 2;
      // every OSM vertex is a node, so routes can turn at any junction
      for (let i = 0; i < n - 1; i++) {
        const a = id(r.pts[i * 2], r.pts[i * 2 + 1]), b = id(r.pts[i * 2 + 2], r.pts[i * 2 + 3]);
        const len = Math.hypot(r.pts[i * 2 + 2] - r.pts[i * 2], r.pts[i * 2 + 3] - r.pts[i * 2 + 1]);
        const pts = [r.pts[i * 2 + 2], r.pts[i * 2 + 3]];
        if (r.oneway !== -1) this.nodes[a].edges.push({ to: b, len, pts });
        if (r.oneway !== 1) this.nodes[b].edges.push({ to: a, len, pts: [r.pts[i * 2], r.pts[i * 2 + 1]] });
        if (a !== b) { (nb[a] ??= new Set()).add(b); (nb[b] ??= new Set()).add(a); }
      }
    }
    this.deg = new Uint8Array(this.nodes.length);
    nb.forEach((s, i) => { this.deg[i] = Math.min(255, s.size); });
  }
  nearest(x: number, z: number): number {
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.nodes.length; i++) { const d = (this.nodes[i].x - x) ** 2 + (this.nodes[i].z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  /** The nearest node within 40 m that lies ahead along `facing` (heading: forward = (sin h, cos h)), else the
   *  nearest: a car re-planning mid-street must not be routed back to the corner it just passed. */
  private nearestAhead(x: number, z: number, facing: number): number {
    const fx = Math.sin(facing), fz = Math.cos(facing);
    let best = -1, bd = 1600;
    for (let i = 0; i < this.nodes.length; i++) {
      const dx = this.nodes[i].x - x, dz = this.nodes[i].z - z, d = dx * dx + dz * dz;
      if (d < bd && dx * fx + dz * fz > 0.5) { bd = d; best = i; }
    }
    return best >= 0 ? best : this.nearest(x, z);
  }
  /** Flat [x,z,...] polyline from (ax,az) to (bx,bz) along roads, or null. `facing`: start ahead of it. */
  route(ax: number, az: number, bx: number, bz: number, facing?: number): number[] | null {
    const s = facing === undefined ? this.nearest(ax, az) : this.nearestAhead(ax, az, facing), t = this.nearest(bx, bz);
    if (s < 0 || t < 0) return null;
    const N = this.nodes.length, g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const tx = this.nodes[t].x, tz = this.nodes[t].z;
    const open: [number, number][] = [[0, s]]; g[s] = 0;
    const push = (f: number, i: number) => { open.push([f, i]); let k = open.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (open[p][0] <= open[k][0]) break; [open[p], open[k]] = [open[k], open[p]]; k = p; } };
    const pop = () => { const top = open[0], last = open.pop()!; if (open.length) { open[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === k) break; [open[m], open[k]] = [open[k], open[m]]; k = m; } } return top; };
    while (open.length) {
      const [, i] = pop();
      if (done[i]) continue; done[i] = 1;
      if (i === t) break;
      for (const e of this.nodes[i].edges) {
        const ng = g[i] + e.len;
        if (ng < g[e.to]) { g[e.to] = ng; prev[e.to] = i; push(ng + Math.hypot(this.nodes[e.to].x - tx, this.nodes[e.to].z - tz), e.to); }
      }
    }
    if (prev[t] < 0 && s !== t) return null;
    const path: number[] = [];
    for (let i = t; i >= 0; i = prev[i]) { path.push(this.nodes[i].z, this.nodes[i].x); if (i === s) break; }
    path.reverse();
    return [ax, az, ...path, bx, bz];
  }
}

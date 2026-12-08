// GTA-style map of the real VRSA: land, building blocks, streets sized by class (main roads wider), water,
// parks, spaced uppercase place names, blips, the player arrow and a GPS route along the real road network. Drawn
// as vectors (Path2D in metres), so it is sharp at every zoom. The same renderer feeds the minimap (its palette:
// pale by day, navy-violet at night, miniPalette) and the pause map (PAUSE_LOOK: GTA VI's colours, tilted, the
// buildings raised to their LiDAR heights).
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

/** How the pause map is drawn: palette, shallows, raised buildings, the route's glow. */
export interface MapLook {
  pal: typeof C;
  /** water filled in pal.waterEdge (the shallows) with pal.water laid over it away from every shore */
  shallows?: boolean;
  /** buildings raised as blocks seen from the south: metres drawn north per metre of height; walls in these two */
  extrude?: number; wall?: string; wallLit?: string;
  /** a soft wide glow under the GPS line */
  glow?: boolean;
}

/** "Leonida": the colours of GTA VI's map, measured off a launch screenshot (dark navy ground, slate-blue blocks,
 *  grey streets, violet water paler along the shores, deep teal greens, a cyan route). */
export const C_NAVY: typeof C = {
  ...C,
  bg: '#0b0e24', land: '#121732', block: '#46527a', blockEdge: '#5b6890', park: '#05453f', field: '#151c38',
  sand: '#332f2a', water: '#2a2c63', waterEdge: '#4d4f8a', road: '#666a82', roadMain: '#878a9f', path: '#232946',
  route: '#38e6c6', label: '#a9acd0', labelNature: '#63b3a0', labelWater: '#9a9de0', halo: '#0d1130',
};
/** The pause map (the friend's pick of four, 4 Dec: "b leonida 3d ... i love it"): GTA VI's colours, the buildings
 *  raised (drawn for a view tilted 38°: tan 38° = 0.78, x1.35 so the blocks read), seen tilted (hud.ts drawPause). */
export const PAUSE_LOOK: MapLook = { pal: C_NAVY, shallows: true, glow: true, extrude: 1.05, wall: '#2b3459', wallLit: '#36406a' };
/** Place names shown on the pause map: only the river's for now (the friend, 4 Dec: the districts "we'll add later"). */
const LABEL_KINDS = new Set(['water']);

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
/** Buildings the game draws that OSM doesn't have (ref modules with no id): the maps draw them too. */
const MAP_EXTRA: World['buildings'] = [
  // the Bombeiros annex, nº 62 (landmarks/ref/b_bombeiros_annex.ts), 8 m + its hipped roof
  { id: -62, type: 'yes', levels: 2, height: 9, minHeight: 0, roofShape: 'hipped', colour: null, roofColour: null, name: null, pts: new Float32Array([-475.7, 309.5, -453.0, 304.7, -448.8, 321.6, -470.9, 327.1]) } as World['buildings'][number],
];

export interface Blip { x: number; z: number; kind: 'fuel' | 'marina' | 'ferry' | 'stadium' | 'lighthouse' | 'police' | 'health' | 'monument' | 'bank' }

type Layer = 'water' | 'parks' | 'fields' | 'sand' | 'blocks' | 'paths' | 'streets' | 'mains' | 'bridges';
const TILE = 250;
const tileKey = (tx: number, tz: number) => (tx + 1000) * 4096 + (tz + 1000);

const MAIN = new Set(['trunk', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
/** The layer an area kind is drawn on (null: not drawn). */
const areaLayer = (k: string): Layer | null => (k === 'water' ? 'water'
  : ['park', 'forest', 'scrub', 'pitch', 'marsh', 'track', 'court'].includes(k) ? 'parks'
  : ['field', 'mud'].includes(k) ? 'fields'
  : k === 'sand' ? 'sand' : null);
/** The cells (m) of the grid of where the map has something drawn (GtaMap.nearestDrawn). */
const DRAWN_CELL = 50;

export class GtaMap {
  /** The data box (the land colour's rectangle): the town's, grown by addWorld's. */
  box: Box;
  /**
   * Geometry is bucketed into 250 m tiles (plus a 'big' bucket for areas wider than ~2 tiles, drawn once), so a
   * frame only strokes what is on screen: the minimap went from ~12 ms per redraw (whole 7x8 km region) to <1 ms.
   */
  private tiles = new Map<number, Partial<Record<Layer, Path2D>>>();
  private big: Partial<Record<Layer, Path2D>> = {};
  labels: Label[] = [];
  blips: Blip[] = [];
  router: Router;
  private roads: Road[];
  /** Set by the HUD: called when the LiDAR heights have come in, to redraw. */
  onData: (() => void) | null = null;
  private bs: World['buildings'];
  // the raised buildings, built on the pause map's first draw
  private bTiles: Map<number, number[]> | null = null;          // building indices per tile
  private bSouth: Float32Array | null = null;                    // each building's southmost z (drawing order)
  private bRoof: (Path2D | undefined)[] = [];                    // footprint (drawn lifted: the roof)
  private bWalls: ([Path2D, Path2D] | undefined)[] = [];         // south-facing walls: lit (to the SW), shaded (SE)
  private bLift: Float32Array | null = null;                     // metres the roof is drawn north of the footprint
  private hts: Record<string, [number, number]> | null = null;   // heights.json: [wall, ridge] m
  private stamp: Uint32Array | null = null;
  private stampN = 0;
  private wm: [HTMLCanvasElement, HTMLCanvasElement] | null = null;

  /** Where the map has land drawn on it (buildings, fields, forest, marsh: not the water, whose Guadiana runs on 1.2 km
   *  out to sea, nor the roads leading off the region), inside the data box. The pause map never shows past it. */
  extent: Box;
  /** Per DRAWN_CELL cell of the extent, the index of the nearest cell on the map (land, water or a building drawn on
   *  it or around it; built on first use). */
  private drawn: Int32Array | null = null;
  private drawnW = 0;

  /** Where a world's land is drawn (buildings, fields, forest...: not water), clipped to its data box. */
  private static landOf(world: World): Box {
    const e = { minx: Infinity, minz: Infinity, maxx: -Infinity, maxz: -Infinity }, w = world.wide;
    const grow = (p: Float32Array) => { for (let i = 0; i < p.length; i += 2) { e.minx = Math.min(e.minx, p[i]); e.maxx = Math.max(e.maxx, p[i]); e.minz = Math.min(e.minz, p[i + 1]); e.maxz = Math.max(e.maxz, p[i + 1]); } };
    for (const b of world.buildings) grow(b.pts);
    for (const a of world.areas) { const l = areaLayer(a.kind); if (l && l !== 'water') grow(a.pts); }
    return Number.isFinite(e.minx)
      ? { minx: Math.max(w.minx, e.minx), minz: Math.max(w.minz, e.minz), maxx: Math.min(w.maxx, e.maxx), maxz: Math.min(w.maxz, e.maxz) }
      : w;
  }

  constructor(world: World) {
    this.box = world.wide;
    this.bs = [...world.buildings, ...MAP_EXTRA];
    this.roads = world.roads;
    this.extent = GtaMap.landOf(world);
    // the LiDAR heights for the raised blocks (75 kB; buildings.ts loads it too, so it comes from the cache)
    fetch('/world/heights.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j) return;
      this.hts = j as Record<string, [number, number]>;
      this.bWalls = []; this.bLift = null;   // rebuilt with the real heights
      this.onData?.();
    }).catch(() => {});
    this.addShapes(world, this.bs);
    this.blips.push({ x: -57, z: 865, kind: 'lighthouse' }, { x: 6, z: 4, kind: 'monument' }, { x: -163, z: 416, kind: 'bank' });   // the Banco Montepio
    fetch('/world/labels.json').then((r) => (r.ok ? r.json() : [])).then((l: Label[]) => { this.labels = l; }).catch(() => {});
    this.router = new Router(world.roads);
  }

  /**
   * Another world on the same map: the north (world/norte.ts: the A22, the Ponte, Castro Marim, Ayamonte). Drawn,
   * its land in the extent (the pause map pans and zooms out over it), its blips, and the GPS routes over its roads
   * (the user, 6 Dec: "also update map").
   */
  addWorld(world: World, extraRoads: Road[] = []) {
    // (roads the world itself leaves out, drawn and routed over: the Ponte across to Spain)
    if (extraRoads.length) world = { ...world, roads: world.roads.concat(extraRoads) };
    const u = (a: Box, b: Box): Box => ({ minx: Math.min(a.minx, b.minx), minz: Math.min(a.minz, b.minz), maxx: Math.max(a.maxx, b.maxx), maxz: Math.max(a.maxz, b.maxz) });
    this.box = u(this.box, world.wide);
    this.extent = u(this.extent, GtaMap.landOf(world));
    this.drawn = null;
    this.bs = this.bs.concat(world.buildings);
    this.bTiles = null; this.bSouth = null; this.bBox = null; this.bRoof = []; this.bWalls = []; this.bLift = null; this.stamp = null;
    this.addShapes(world, world.buildings);
    this.roads = this.roads.concat(world.roads);
    this.router = new Router(this.roads);
    this.onData?.();
  }

  /** A world's areas, `buildings` (its own, plus MAP_EXTRA for the town) and roads into the tiles; its points of
   *  interest as blips. */
  private addShapes(world: World, buildings: World['buildings']) {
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
    // A hole only a metre or two thick (2 x area / perimeter) is a seam left where the data stitched a polygon's
    // pieces together, not a place: the Guadiana's one is a 2.8 m x 800 m sliver mid-river, drawn as a hairline of land.
    const sliver = (h: Float32Array) => {
      let a = 0, per = 0; const n = h.length / 2;
      for (let j = 0; j < n; j++) { const m = (j + 1) % n; a += h[j * 2] * h[m * 2 + 1] - h[m * 2] * h[j * 2 + 1]; per += Math.hypot(h[m * 2] - h[j * 2], h[m * 2 + 1] - h[j * 2 + 1]); }
      return Math.abs(a) / (per || 1) < 3;
    };
    for (const a of world.areas) {
      const layer = areaLayer(a.kind);
      if (!layer) continue;
      put(layer, a.pts, (p) => { poly(p, a.pts); for (const h of a.holes) if (!sliver(h)) poly(p, h); });
    }
    for (const b of buildings) if (b.pts.length >= 6) put('blocks', b.pts, (p) => poly(p, b.pts));
    for (const r of world.roads) {
      if (r.cls === 'ferry') continue;
      const layer: Layer | null = !r.drivable ? 'paths' : MAIN.has(r.cls) ? 'mains' : r.cls !== 'track' ? 'streets' : null;
      if (layer) put(layer, r.pts, (p) => line(p, r.pts));
      // road bridges once more on top, cased, so they read over the water (the Ponte was a hairline across the
      // Guadiana: "dont see the bridge on map", the user 5 Dec)
      if (r.bridge && layer && layer !== 'paths') put('bridges', r.pts, (p) => line(p, r.pts));
    }
    // Blips from the real points of interest.
    for (const p of world.pois) {
      const k = p.kind;
      const blip: Blip['kind'] | null = k === 'fuel' ? 'fuel' : k === 'marina' ? 'marina' : k === 'ferry_terminal' ? 'ferry'
        : k === 'stadium' ? 'stadium' : k === 'police' ? 'police' : k === 'hospital' || k === 'clinic' ? 'health' : null;
      if (blip && !this.blips.some((b) => b.kind === blip && Math.hypot(b.x - p.x, b.z - p.z) < 120)) this.blips.push({ x: p.x, z: p.z, kind: blip });
    }
  }

  /** The nearest spot (a cell's centre) on the map, or null if (x, z) is: the pause map keeps its centre near one, so
   *  it can't be zoomed in on a screenful of nothing in the data box's empty corners. */
  nearestDrawn(x: number, z: number): [number, number] | null {
    const e = this.extent, C = DRAWN_CELL;
    if (!this.drawn) {
      // the drawn layers' own paths, rasterised one pixel per cell (any coverage counts: a lone house marks its cell)
      const W = Math.ceil((e.maxx - e.minx) / C), H = Math.ceil((e.maxz - e.minz) / C);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      g.setTransform(1 / C, 0, 0, 1 / C, -e.minx / C, -e.minz / C);
      g.fillStyle = '#fff';
      const fill = (t: Partial<Record<Layer, Path2D>>) => { for (const l of ['water', 'parks', 'fields', 'sand', 'blocks'] as const) { const p = t[l]; if (p) g.fill(p); } };
      fill(this.big);
      for (const t of this.tiles.values()) fill(t);
      const px = g.getImageData(0, 0, W, H).data, near = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H);
      // on the map: the drawn cells and the gaps among them (a fifth of the cells within 250 m drawn: the strip
      // between a river and its quays, a town's squares), so panning close in never hits a wall; not the data box's
      // empty corners. S: the drawn cells' summed-area table.
      const R = 5, S = new Int32Array((W + 1) * (H + 1)), on = (i: number) => px[i * 4 + 3] > 0;
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++)
        S[(z + 1) * (W + 1) + x + 1] = (on(z * W + x) ? 1 : 0) + S[z * (W + 1) + x + 1] + S[(z + 1) * (W + 1) + x] - S[z * (W + 1) + x];
      let qh = 0, qt = 0;
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), z0 = Math.max(0, z - R), z1 = Math.min(H, z + R + 1), i = z * W + x;
        const n = S[z1 * (W + 1) + x1] - S[z0 * (W + 1) + x1] - S[z1 * (W + 1) + x0] + S[z0 * (W + 1) + x0];
        if (on(i) || n >= 0.2 * (x1 - x0) * (z1 - z0)) { near[i] = i; q[qt++] = i; }
      }
      // every cell off the map learns its nearest one on it, spreading out from them all at once
      while (qh < qt) {
        const i = q[qh++], ix = i % W, iz = (i - ix) / W;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const jx = ix + dx, jz = iz + dz;
          if (jx < 0 || jz < 0 || jx >= W || jz >= H) continue;
          const j = jz * W + jx;
          if (near[j] < 0) { near[j] = near[i]; q[qt++] = j; }
        }
      }
      this.drawn = near; this.drawnW = W;
    }
    const W = this.drawnW, H = this.drawn.length / W;
    const ix = Math.min(W - 1, Math.max(0, Math.floor((x - e.minx) / C))), iz = Math.min(H - 1, Math.max(0, Math.floor((z - e.minz) / C)));
    const i = iz * W + ix, n = this.drawn[i];
    if (n === i || n < 0) return null;
    const nx = n % W;
    return [e.minx + (nx + 0.5) * C, e.minz + ((n - nx) / W + 0.5) * C];
  }

  /**
   * Draw the map into `g` (canvas pixels W x H) centred on (cx, cz) metres, `ppm` pixels per metre, rotated
   * by `rot` radians (0 = north up). Labels/blips are drawn upright.
   */
  draw(g: CanvasRenderingContext2D, W: number, H: number, cx: number, cz: number, ppm: number, rot = 0, opts: {
    labels?: boolean; blips?: boolean; route?: number[] | null; waypoint?: { x: number; z: number } | null; dpr?: number; anchorY?: number;
    /** colours (default: the dark pause-map look) */ pal?: typeof C; /** multiply wash over the ground */ tint?: string;
    /** GPS line width in screen px (default 4.2), and the radius in px round the anchor over which it fades in */ routePx?: number; routeFade?: [number, number];
    /** a full-screen look (palette and how the ground is drawn), in place of pal */ look?: MapLook;
  } = {}) {
    const dpr = opts.dpr ?? 1, ay = opts.anchorY ?? 0.5, look = opts.look, P = look?.pal ?? opts.pal ?? C;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H * ay); g.rotate(rot); g.scale(ppm, ppm); g.translate(-cx, -cz);
    // What the view can show: north up, the canvas's own rectangle; rotated, the circle out to its farthest corner.
    if (rot === 0) this.drawLayers(g, ppm, dpr, cx - W / 2 / ppm, cz - (H * ay) / ppm, cx + W / 2 / ppm, cz + (H * (1 - ay)) / ppm, P, look);
    else {
      const rad = Math.hypot(W / 2, H * Math.max(ay, 1 - ay)) / ppm;
      this.drawLayers(g, ppm, dpr, cx - rad, cz - rad, cx + rad, cz + rad, P, look);
    }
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
      const lw = px(5, opts.routePx ?? 4.2);
      if (look?.glow) { g.strokeStyle = rgba(P.route, 0.16); g.lineWidth = lw * 3.6; g.stroke(r); g.strokeStyle = rgba(P.route, 0.3); g.lineWidth = lw * 2; g.stroke(r); }
      g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(r);
    }
    g.restore();
    const toScreen = (x: number, z: number) => {
      const dx = (x - cx) * ppm, dz = (z - cz) * ppm, c = Math.cos(rot), s = Math.sin(rot);
      return [W / 2 + dx * c - dz * s, H * ay + dx * s + dz * c];
    };
    this.marks(g, toScreen, P, opts.labels, opts.blips, opts.waypoint, dpr);
    return toScreen;
  }

  /** Place names, blips and the waypoint, upright, each at toScreen(its spot): the tilted pause map draws them on a
   *  flat canvas over itself. */
  marks(g: CanvasRenderingContext2D, toScreen: (x: number, z: number) => number[], P: typeof C, labels?: boolean, blips?: boolean, waypoint?: { x: number; z: number } | null, dpr = 1) {
    const W = g.canvas.width, H = g.canvas.height;
    if (labels) {
      // spaced capitals in the HUD's condensed face, each in a halo of the ground's colour (dark on the pale day
      // map, light at night: the palette's)
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = P.halo; g.lineWidth = 3.2 * dpr;
      for (const l of this.labels) {
        if (!LABEL_KINDS.has(l.kind)) continue;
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
    if (blips) for (const b of this.blips) { const [x, y] = toScreen(b.x, b.z); drawBlip(g, b.kind, x, y, (labels ? 13 : 10) * dpr); }
    if (waypoint) { const [x, y] = toScreen(waypoint.x, waypoint.z); drawWaypoint(g, x, y, 9 * dpr); }
  }

  /** Vector layers for the world rect [x0,x1]x[z0,z1]; `g` already maps metres to pixels at `ppm`. */
  private drawLayers(g: CanvasRenderingContext2D, ppm: number, dpr: number, x0: number, z0: number, x1: number, z1: number, C: typeof C_MINI, look?: MapLook) {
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
    if (look?.shallows) { g.fillStyle = C.waterEdge; fill('water', 'evenodd'); this.deepWater(g, vt, C.water, ppm); }
    else { g.fillStyle = C.water; fill('water', 'evenodd'); g.lineWidth = 1.5 / ppm * dpr; g.strokeStyle = C.waterEdge; stroke('water'); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const px = (w: number, minPx: number) => Math.max(w, (minPx * dpr) / ppm);
    if (ppm > 0.6) { g.strokeStyle = C.path; g.lineWidth = px(1.8, 0.8); stroke('paths'); }
    const streets = () => {
      g.strokeStyle = C.road; g.lineWidth = px(6.5, 1.3); stroke('streets');
      g.strokeStyle = C.roadMain; g.lineWidth = px(10, 2.2); stroke('mains');
      g.lineCap = 'butt';
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = px(18, 5.5); stroke('bridges');
      g.strokeStyle = C.roadMain; g.lineWidth = px(12, 3.2); stroke('bridges');
      g.lineCap = 'round';
    };
    if (look?.extrude) {
      streets();   // under the buildings: at a tilt the blocks stand over the street edges
      this.drawRaised(g, C, look, x0, z0, x1, z1, ppm);
      return;
    }
    g.fillStyle = C.block; fill('blocks');
    if (ppm > 1.2) { g.lineWidth = 0.6 / ppm * dpr; g.strokeStyle = C.blockEdge; stroke('blocks'); }
    streets();
  }

  /** The shallows: the water is already filled in its shore colour; the deep colour goes over it with an alpha that
   *  grows away from every shore (the water mask blurred and squared, at half resolution, with a margin so the
   *  screen's edges don't read as shores). */
  private deepWater(g: CanvasRenderingContext2D, vt: Partial<Record<Layer, Path2D>>[], deep: string, ppm: number) {
    const cv = g.canvas as HTMLCanvasElement;
    const blur = Math.min(36, Math.max(2, (34 * ppm) / 2));   // ~34 m of shallows, in half-resolution px
    const M = Math.ceil(blur * 2.5), W = (cv.width >> 1) + 2 * M, H = (cv.height >> 1) + 2 * M;
    const [ca, cb] = (this.wm ??= [document.createElement('canvas'), document.createElement('canvas')]);
    for (const c of [ca, cb]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const a = ca.getContext('2d', { willReadFrequently: false })!, b = cb.getContext('2d', { willReadFrequently: false })!;   // on screen: GPU drawing (core/cpuCanvas.ts)
    const m = g.getTransform();
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H);
    a.setTransform(m.a / 2, m.b / 2, m.c / 2, m.d / 2, m.e / 2 + M, m.f / 2 + M);
    a.fillStyle = '#fff'; for (const t of vt) { const p = t.water; if (p) a.fill(p, 'evenodd'); }
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'copy'; b.filter = `blur(${blur.toFixed(1)}px)`; b.drawImage(ca, 0, 0); b.filter = 'none';
    b.globalCompositeOperation = 'destination-in'; b.drawImage(cb, 0, 0); b.drawImage(ca, 0, 0);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = deep; b.fillRect(0, 0, W, H);
    b.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(cb, M, M, W - 2 * M, H - 2 * M, 0, 0, cv.width, cv.height);
    g.restore();
  }

  /** Building indices per tile (each in every tile its box touches), each one's box and southmost z. */
  private bBox: Float32Array | null = null;
  private buildingIndex() {
    if (this.bTiles) return;
    const t = new Map<number, number[]>(), n = this.bs.length, south = new Float32Array(n), box = new Float32Array(n * 4);
    this.bs.forEach((b, i) => {
      const p = b.pts; if (p.length < 6) return;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); }
      south[i] = z1; box.set([x0, z0, x1, z1], i * 4);
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
        for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) { const k = tileKey(tx, tz); let a = t.get(k); if (!a) t.set(k, (a = [])); a.push(i); }
    });
    this.bTiles = t; this.bSouth = south; this.bBox = box; this.stamp = new Uint32Array(n);
  }
  /** Each building's lift: its LiDAR height (the mean of wall and ridge) x k; and the biggest (bReach). */
  private bReach = 0;
  private lifts(k: number) {
    if (this.bLift) return this.bLift;
    const hs = this.hts, L = new Float32Array(this.bs.length);
    let top = 0;
    this.bs.forEach((b, i) => {
      const hh = hs?.[b.id];
      L[i] = (hh ? (hh[0] + hh[1]) / 2 : b.heights ? (b.heights[0] + b.heights[1]) / 2 : b.height || 6) * k;
      top = Math.max(top, L[i]);
    });
    this.bReach = top;
    return (this.bLift = L);
  }
  private roofPath(i: number) {
    let p = this.bRoof[i];
    if (!p) { p = new Path2D(); const q = this.bs[i].pts; p.moveTo(q[0], q[1]); for (let k = 2; k < q.length; k += 2) p.lineTo(q[k], q[k + 1]); p.closePath(); this.bRoof[i] = p; }
    return p;
  }
  /** The south-facing walls of building i raised d metres (north-facing ones are behind its roof; east / west ones are
   *  edge-on): lit when they face south-west, shaded south-east. */
  private wallPaths(i: number, d: number): [Path2D, Path2D] {
    let w = this.bWalls[i];
    if (w) return w;
    const q = this.bs[i].pts, n = q.length / 2;
    let area = 0;   // the rings are counter-clockwise, but don't trust every one
    for (let j = 0; j < n; j++) { const m = (j + 1) % n; area += q[j * 2] * q[m * 2 + 1] - q[m * 2] * q[j * 2 + 1]; }
    const sg = area >= 0 ? 1 : -1, lit = new Path2D(), dark = new Path2D();
    for (let j = 0; j < n; j++) {
      const m = (j + 1) % n, ax = q[j * 2], az = q[j * 2 + 1], bx = q[m * 2], bz = q[m * 2 + 1];
      const nx = (bz - az) * sg, nz = -(bx - ax) * sg;   // outward normal
      if (nz <= 0) continue;
      const p = nx < 0 ? lit : dark;
      p.moveTo(ax, az); p.lineTo(bx, bz); p.lineTo(bx, bz - d); p.lineTo(ax, az - d); p.closePath();
    }
    return (this.bWalls[i] = w = [lit, dark]);
  }

  /** Buildings as blocks seen from the south (the tilted pause map): the south-facing walls and the roof lifted north
   *  by its LiDAR height (heights.json) x look.extrude, northmost first so nearer blocks cover the ones behind. Only
   *  what reaches the view rect [x0,x1]x[z0,z1] (blocks just south of it still reach in with their lifted roofs);
   *  paths are built once per building. */
  private drawRaised(g: CanvasRenderingContext2D, C: typeof C_MINI, look: MapLook, x0: number, z0: number, x1: number, z1: number, ppm: number) {
    this.buildingIndex();
    const L = this.lifts(look.extrude!), B = this.bBox!, S = this.bSouth!, seen = this.stamp!, st = ++this.stampN, vis: number[] = [];
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
      for (let tz = Math.floor(z0 / TILE); tz <= Math.floor((z1 + this.bReach) / TILE); tz++)
        for (const i of this.bTiles!.get(tileKey(tx, tz)) ?? []) {
          if (seen[i] === st) continue;
          seen[i] = st;
          const o = i * 4;
          if (B[o + 2] >= x0 && B[o] <= x1 && B[o + 3] >= z0 && B[o + 1] - L[i] <= z1) vis.push(i);
        }
    vis.sort((a, b) => S[a] - S[b]);
    for (const i of vis) {
      const d = L[i], roof = this.roofPath(i);
      if (d * ppm >= 0.6) {   // under ~half a pixel of wall (far out) it's just the roof
        const [lit, dark] = this.wallPaths(i, d);
        g.fillStyle = look.wallLit!; g.fill(lit);
        g.fillStyle = look.wall!; g.fill(dark);
      }
      g.translate(0, -d); g.fillStyle = C.block; g.fill(roof); g.translate(0, d);
    }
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
  const col: Record<Blip['kind'], string> = { fuel: '#e6c15a', marina: '#6fb8e8', ferry: '#6fb8e8', stadium: '#e8e4da', lighthouse: '#f2e9c9', police: '#5a8cff', health: '#ff6b6b', monument: '#e8e4da', bank: '#7fd67f' };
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
    case 'bank': g.moveTo(-k * 0.8, -k * 0.35); g.lineTo(0, -k); g.lineTo(k * 0.8, -k * 0.35); g.closePath(); for (const c of [-0.5, 0, 0.5]) { g.moveTo(k * c, -k * 0.2); g.lineTo(k * c, k * 0.6); } g.moveTo(-k * 0.85, k * 0.85); g.lineTo(k * 0.85, k * 0.85); break;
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
    // a road's end a hair off another road's point (the town's and the north's data meeting, the A22's ends moved
    // where its carriageways are pushed apart): joined, so the GPS crosses the seam
    {
      const C = 2.5, cell = new Map<string, number[]>(), ck = (x: number, z: number) => `${Math.floor(x / C)},${Math.floor(z / C)}`;
      this.nodes.forEach((n, i) => { const k = ck(n.x, n.z); let l = cell.get(k); if (!l) cell.set(k, (l = [])); l.push(i); });
      this.nodes.forEach((n, i) => {
        if ((nb[i]?.size ?? 0) > 1) return;
        const cx = Math.floor(n.x / C), cz = Math.floor(n.z / C);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const j of cell.get(`${cx + dx},${cz + dz}`) ?? []) {
          const m = this.nodes[j], d = Math.hypot(m.x - n.x, m.z - n.z);
          if (j === i || d > C || nb[i]?.has(j)) continue;
          n.edges.push({ to: j, len: d, pts: [m.x, m.z] }); m.edges.push({ to: i, len: d, pts: [n.x, n.z] });
          (nb[i] ??= new Set()).add(j); (nb[j] ??= new Set()).add(i);
        }
      });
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

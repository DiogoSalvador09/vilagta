// The town drawn from above (white blocks, grey streets, deep river) once, then cropped for the
// minimap every frame and shown whole on the pause map.
import type { Box, Road, World } from '../world/data';

export const MAP_COLOURS = {
  water: '#13262b',
  land: '#25343a',
  park: '#2f4637',
  pitch: '#33503a',
  sand: '#5a5648',
  street: '#3f4e53',
  path: '#33434a',
  main: '#d8a23e',
  block: '#e8e4da',
  blockShade: '#c9c3b6',
  plaza: '#4a585b',
};

export class TownMap {
  readonly canvas: HTMLCanvasElement;
  readonly box: Box;
  readonly ppm: number; // pixels per metre

  constructor(world: World, ppm = 1) {
    const m = 220;
    this.box = { minx: world.play.minx - m, minz: world.play.minz - m, maxx: world.play.maxx + m, maxz: world.play.maxz + m };
    this.ppm = ppm;
    const cv = (this.canvas = document.createElement('canvas'));
    cv.width = Math.ceil((this.box.maxx - this.box.minx) * ppm);
    cv.height = Math.ceil((this.box.maxz - this.box.minz) * ppm);
    const g = cv.getContext('2d')!;
    g.setTransform(ppm, 0, 0, ppm, -this.box.minx * ppm, -this.box.minz * ppm);
    g.fillStyle = MAP_COLOURS.land;
    g.fillRect(this.box.minx, this.box.minz, this.box.maxx - this.box.minx, this.box.maxz - this.box.minz);
    const poly = (p: Float32Array) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
    const area = (kinds: string[], colour: string) => {
      g.fillStyle = colour;
      for (const a of world.areas) if (kinds.includes(a.kind)) { g.beginPath(); poly(a.pts); for (const h of a.holes) poly(h); g.fill('evenodd'); }
    };
    area(['park', 'forest', 'scrub', 'field', 'marsh'], MAP_COLOURS.park);
    area(['pitch', 'court', 'track'], MAP_COLOURS.pitch);
    area(['sand', 'mud'], MAP_COLOURS.sand);
    area(['plaza', 'parking'], MAP_COLOURS.plaza);
    area(['water'], MAP_COLOURS.water);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (r: Road) => { g.beginPath(); g.moveTo(r.pts[0], r.pts[1]); for (let i = 2; i < r.pts.length; i += 2) g.lineTo(r.pts[i], r.pts[i + 1]); };
    for (const r of world.roads) {
      if (r.cls === 'ferry') continue;
      if (!r.drivable) { g.strokeStyle = MAP_COLOURS.path; g.lineWidth = Math.max(1.5, r.width); line(r); g.stroke(); }
    }
    for (const r of world.roads) {
      if (!r.drivable) continue;
      g.strokeStyle = MAP_COLOURS.street; g.lineWidth = r.width + 2; line(r); g.stroke();
    }
    // Buildings: whitewash blocks with a 1 m shadow edge so the grid reads.
    g.fillStyle = MAP_COLOURS.blockShade;
    g.save(); g.translate(0.8, 0.8);
    for (const b of world.buildings) { g.beginPath(); poly(b.pts); g.fill(); }
    g.restore();
    g.fillStyle = MAP_COLOURS.block;
    for (const b of world.buildings) { g.beginPath(); poly(b.pts); g.fill(); }
    // Main roads in barra ochre, drawn thin on top so the network reads at a glance.
    g.strokeStyle = MAP_COLOURS.main;
    for (const r of world.roads) {
      if (!['primary', 'trunk', 'secondary', 'tertiary'].includes(r.cls)) continue;
      g.lineWidth = 2.2; line(r); g.stroke();
    }
    // Ferry line, dashed.
    g.setLineDash([6, 6]); g.strokeStyle = '#7fa6b3'; g.lineWidth = 1.5;
    for (const r of world.roads) if (r.cls === 'ferry') { line(r); g.stroke(); }
    g.setLineDash([]);
  }

  /** Draws the map around (x,z), rotated so `heading` points up, into a square context. */
  drawMini(g: CanvasRenderingContext2D, size: number, x: number, z: number, heading: number, metresAcross: number) {
    const s = size / metresAcross; // px per metre on the minimap
    g.save();
    g.clearRect(0, 0, size, size);
    g.fillStyle = MAP_COLOURS.land; g.fillRect(0, 0, size, size);
    g.translate(size / 2, size * 0.62);
    g.rotate(Math.PI + heading);
    g.scale(s / this.ppm, s / this.ppm);
    g.drawImage(this.canvas, -(x - this.box.minx) * this.ppm, -(z - this.box.minz) * this.ppm);
    g.restore();
  }
}

/** Spatial lookup for "which named street am I on". */
export class StreetIndex {
  private cells = new Map<string, { r: Road; i: number }[]>();
  private static C = 40;
  constructor(world: World) {
    for (const r of world.roads) {
      if (!r.name || r.cls === 'ferry') continue;
      for (let i = 0; i < r.pts.length / 2 - 1; i++) {
        const x0 = r.pts[i * 2], z0 = r.pts[i * 2 + 1], x1 = r.pts[i * 2 + 2], z1 = r.pts[i * 2 + 3];
        const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / StreetIndex.C) + 1;
        const seen = new Set<string>();
        for (let s = 0; s <= steps; s++) {
          const k = this.key(x0 + ((x1 - x0) * s) / steps, z0 + ((z1 - z0) * s) / steps);
          if (seen.has(k)) continue; seen.add(k);
          let a = this.cells.get(k); if (!a) this.cells.set(k, (a = [])); a.push({ r, i });
        }
      }
    }
  }
  private key(x: number, z: number) { return `${Math.floor(x / StreetIndex.C)},${Math.floor(z / StreetIndex.C)}`; }

  nearest(x: number, z: number, maxDist = 18, preferDrivable = true): Road | null {
    let best: Road | null = null, bestD = maxDist;
    const cx = Math.floor(x / StreetIndex.C), cz = Math.floor(z / StreetIndex.C);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const { r, i } of this.cells.get(`${cx + dx},${cz + dz}`) ?? []) {
        const ax = r.pts[i * 2], az = r.pts[i * 2 + 1], bx = r.pts[i * 2 + 2], bz = r.pts[i * 2 + 3];
        const ex = bx - ax, ez = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
        let d = Math.hypot(x - ax - ex * t, z - az - ez * t) - r.width / 2;
        if (preferDrivable && !r.drivable) d += 6;
        if (d < bestD) { bestD = d; best = r; }
      }
    }
    return best;
  }
}

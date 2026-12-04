// Registry of the buildings rebuilt one by one from Diogo's reference photos. Every file landmarks/ref/b_*.ts is a
// module that default-exports { name, ids, build } and is picked up here automatically (so several people/agents can
// each add their own building file without touching a shared list). ids = the OSM ways the module replaces: data.ts
// makes them landmarks (the generic building pass skips them).
// A module draws what the photos show (the fronts). Every building volume it makes (house() or its own cb.mass, over
// 2.5 m tall) is handed to buildings.ts refShells, which draws its other walls and its aerial-photo roof the way the
// rest of the town is drawn; the volume itself only collides. (Before, those were bare plaster boxes under flat grey
// decks: docs/NOTES_FOR_DIOGO.md.)
import * as THREE from 'three';
import { mergeStatic } from '../mergeStatic';
import type { Terrain } from '../../ground';
import type { Physics } from '../../../sim/physics';
import { CB } from '../civicKit';
import type { RefShell } from '../../buildings';
import { book, HIDDEN, colourOf } from './facade';

/** dropExtras: machine-detected footprints (extra-buildings.json) the photos show are not buildings, e.g. a row of
 *  balconies and awnings read off the aerial photo as a block standing in the street in front of a rebuilt front. */
export interface RefModule { name: string; ids: number[]; dropExtras?: number[]; build: (cb: CB) => void }

const mods = import.meta.glob<RefModule>('./b_*.ts', { eager: true, import: 'default' });
export const REF_MODULES: RefModule[] = Object.values(mods);
export const REF_BUILDINGS: number[] = REF_MODULES.flatMap((m) => m.ids);
export const REF_DROPPED_EXTRAS: number[] = REF_MODULES.flatMap((m) => m.dropExtras ?? []);

const inRing = (x: number, z: number, p: [number, number][]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
};

/** The walls of a module's volumes that the module drew on itself (its windows, doors, plaques straight on the mass):
 *  refShells draws those plain, in the house's colour, as the mass was; the town's own windows only go on the sides
 *  the module left bare. (They landed on the photographed fronts, a door behind a window: the friend, 4 Dec.)
 *  An edge counts as drawn on when 4+ of the module's vertices sit within 0.35 m behind / 0.6 m in front of it,
 *  0.2 m in from its ends, between 0.3 m up (not the paving, kerbs and steps in front) and 0.6 m under its top (a
 *  cornice or eaves alone don't count: the town's windows go under them as anywhere). */
function markDrawnWalls(grp: THREE.Group, items: RefShell[]) {
  const C = 2, cells = new Map<number, number[]>(), P: number[] = [];
  const key = (ix: number, iz: number) => (ix + 32768) * 65536 + (iz + 32768);
  const v = new THREE.Vector3();
  grp.updateMatrixWorld(true);
  grp.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material === HIDDEN) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const k = key(Math.floor(v.x / C), Math.floor(v.z / C));
      let a = cells.get(k); if (!a) cells.set(k, (a = []));
      a.push(P.length); P.push(v.x, v.y, v.z);
    }
  });
  if (!P.length) return;
  for (const it of items) {
    if (it.noWalls) continue;
    const n = it.pts.length;
    let a2 = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += it.pts[i][0] * it.pts[j][1] - it.pts[j][0] * it.pts[i][1]; }
    const sgn = a2 > 0 ? 1 : -1;   // (as refShells: n = (tz, -tx) * sgn points out)
    for (let i = 0; i < n; i++) {
      const [ax, az] = it.pts[i], [bx, bz] = it.pts[(i + 1) % n];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.6) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz * sgn, nz = -ux * sgn;
      const x0 = Math.min(ax, bx) - 0.6, x1 = Math.max(ax, bx) + 0.6, z0 = Math.min(az, bz) - 0.6, z1 = Math.max(az, bz) + 0.6;
      let hits = 0;
      for (let gx = Math.floor(x0 / C); gx <= Math.floor(x1 / C) && hits < 4; gx++) for (let gz = Math.floor(z0 / C); gz <= Math.floor(z1 / C) && hits < 4; gz++) {
        for (const q of cells.get(key(gx, gz)) ?? []) {
          const dx = P[q] - ax, dz = P[q + 2] - az, y = P[q + 1];
          const t = dx * ux + dz * uz, d = dx * nx + dz * nz;
          if (t > 0.2 && t < len - 0.2 && d > -0.35 && d < 0.6 && y > it.ground + 0.3 && y < it.top - 0.6 && ++hits >= 4) break;
        }
      }
      if (hits >= 4) (it.drawn ??= new Set()).add(i);
    }
  }
}

export function buildRefBuildings(terrain: Terrain, phys: Physics, shells?: (items: RefShell[]) => THREE.Mesh | null): THREE.Group {
  const g = new THREE.Group(); g.name = 'ref-builds';
  const all: RefShell[] = [];
  for (const m of REF_MODULES) {
    const cb = new CB(terrain, phys);   // one batch per module, so a failing build can't take the others with it
    const bk = book(cb), mass = cb.mass.bind(cb), own: RefShell[] = [];
    // the module's own building volumes: walls (and a flat aerial roof) from refShells; small parts stay as drawn
    cb.mass = (mat, pts, y0, y1, collide = true) => {
      if (mat === HIDDEN || y1 - y0 < 2.5) return mass(mat, pts, y0, y1, collide);
      own.push({ pts, ground: y0 + 0.5, top: y1, col: colourOf(mat), roof: 'flat', fronts: bk.fronts });
      return mass(HIDDEN, pts, y0, y1, collide);
    };
    try {
      m.build(cb);
      const grp = cb.build('ref-' + m.name);
      g.add(grp);
      // a volume under a roof house() already gives the aerial roof gets walls only
      const roofs = bk.items.filter((it) => it.noWalls);
      for (const it of own) {
        const cx = it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, cz = it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length;
        if (roofs.some((r) => inRing(cx, cz, r.pts))) it.roof = false;
      }
      markDrawnWalls(grp, [...bk.items, ...own]);
      all.push(...bk.items, ...own);
    } catch (e) { console.error(`ref build ${m.name} failed`, e); }
  }
  console.info('ref walls drawn on by their own modules (plain shells there)', all.reduce((n, it) => n + (it.drawn?.size ?? 0), 0), 'of', all.reduce((n, it) => n + (it.noWalls ? 0 : it.pts.length), 0));
  const sh = shells?.(all);
  // ~140 modules came to ~8600 meshes (a batch each, a material per paint colour): merged at load (mergeStatic.ts).
  // The volumes' HIDDEN collider stand-ins are dropped (their colliders already exist).
  const merged = mergeStatic(g, { drop: (m) => m.material === HIDDEN });
  if (sh) merged.add(sh);
  return merged;
}

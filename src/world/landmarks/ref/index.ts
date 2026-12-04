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
      m.build(cb); g.add(cb.build('ref-' + m.name));
      // a volume under a roof house() already gives the aerial roof gets walls only
      const roofs = bk.items.filter((it) => it.noWalls);
      for (const it of own) {
        const cx = it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, cz = it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length;
        if (roofs.some((r) => inRing(cx, cz, r.pts))) it.roof = false;
      }
      all.push(...bk.items, ...own);
    } catch (e) { console.error(`ref build ${m.name} failed`, e); }
  }
  const sh = shells?.(all);
  // ~140 modules came to ~8600 meshes (a batch each, a material per paint colour): merged at load (mergeStatic.ts).
  // The volumes' HIDDEN collider stand-ins are dropped (their colliders already exist).
  const merged = mergeStatic(g, { drop: (m) => m.material === HIDDEN });
  if (sh) merged.add(sh);
  return merged;
}

// Registry of the buildings rebuilt one by one from Diogo's reference photos. Every file landmarks/ref/b_*.ts is a
// module that default-exports { name, ids, build } and is picked up here automatically (so several people/agents can
// each add their own building file without touching a shared list). ids = the OSM ways the module replaces: data.ts
// makes them landmarks (the generic building pass skips them).
import * as THREE from 'three';
import type { Terrain } from '../../ground';
import type { Physics } from '../../../sim/physics';
import { CB } from '../civicKit';

export interface RefModule { name: string; ids: number[]; build: (cb: CB) => void }

const mods = import.meta.glob<RefModule>('./b_*.ts', { eager: true, import: 'default' });
export const REF_MODULES: RefModule[] = Object.values(mods);
export const REF_BUILDINGS: number[] = REF_MODULES.flatMap((m) => m.ids);

export function buildRefBuildings(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'ref-builds';
  for (const m of REF_MODULES) {
    const cb = new CB(terrain, phys);   // one batch per module, so a failing build can't take the others with it
    try { m.build(cb); g.add(cb.build('ref-' + m.name)); } catch (e) { console.error(`ref build ${m.name} failed`, e); }
  }
  return g;
}

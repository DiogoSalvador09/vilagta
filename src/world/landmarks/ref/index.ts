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
import { book, HIDDEN, colourOf, AUDIT } from './facade';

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

/** A volume whose roof was left to the module ('flat': refShells only draws one when the aerial photo says flat; false:
 *  none) but over which the module drew no roof stood open to the sky, its walls round an empty box (Ricardo, 5 Dec:
 *  "demasiados prédios sem telhado"). Such a volume gets the aerial-photo roof (tiles, flat or metal, the photo's
 *  colour). "Drew a roof" = at least half of a few points inside the outline lie under one of the module's own
 *  triangles near the volume's top. */
function giveMissingRoofs(grp: THREE.Group, items: RefShell[], aerial: RefShell[]) {
  const T: number[] = [];   // x0 z0 x1 z1 x2 z2 ymin ymax
  const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3();
  grp.updateMatrixWorld(true);
  grp.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material === HIDDEN) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const idx = m.geometry.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      v.fromBufferAttribute(pos, a).applyMatrix4(m.matrixWorld); w.fromBufferAttribute(pos, b).applyMatrix4(m.matrixWorld); u.fromBufferAttribute(pos, c).applyMatrix4(m.matrixWorld);
      const ar = Math.abs((w.x - v.x) * (u.z - v.z) - (u.x - v.x) * (w.z - v.z));
      if (ar < 0.02) continue;   // walls (vertical) and slivers
      T.push(v.x, v.z, w.x, w.z, u.x, u.z, Math.min(v.y, w.y, u.y), Math.max(v.y, w.y, u.y));
    }
  });
  const under = (x: number, z: number, top: number) => {
    for (let i = 0; i < T.length; i += 8) {
      if (T[i + 7] < top - 0.4 || T[i + 6] < top - 2.5) continue;
      const d1 = (x - T[i + 2]) * (T[i + 1] - T[i + 3]) - (T[i] - T[i + 2]) * (z - T[i + 3]);
      const d2 = (x - T[i + 4]) * (T[i + 3] - T[i + 5]) - (T[i + 2] - T[i + 4]) * (z - T[i + 5]);
      const d3 = (x - T[i]) * (T[i + 5] - T[i + 1]) - (T[i + 4] - T[i]) * (z - T[i + 1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
  for (const it of items) {
    if (it.roof === 'aerial' || it.top - it.ground < 2.5) continue;
    const n = it.pts.length, cx = it.pts.reduce((s, p) => s + p[0], 0) / n, cz = it.pts.reduce((s, p) => s + p[1], 0) / n;
    if (aerial.some((r) => r !== it && inRing(cx, cz, r.pts))) continue;   // under a roof house() gives already
    const pts: [number, number][] = [[cx, cz]];
    for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 8))) pts.push([cx + (it.pts[i][0] - cx) * 0.6, cz + (it.pts[i][1] - cz) * 0.6]);
    const inside = pts.filter(([x, z]) => inRing(x, z, it.pts));
    if (!inside.length) continue;
    const hit = inside.filter(([x, z]) => under(x, z, it.top)).length;
    if (hit * 2 < inside.length) { it.roof = 'aerial'; MISSING_ROOFS.n++; }
  }
}
export const MISSING_ROOFS = { n: 0 };

/** One roof per building, the module's own if it drew one (Diogo, 10 Dec: "you just built on top of the others...
 *  that's why it's overlapping the roofs"). A volume that would get the aerial roof, while the module drew its own
 *  pitched / flat roof over it (a rangeRoof, a hip, a deck), keeps only the module's: the aerial roof is dropped.
 *  "Drew a roof" = at least half of the inner samples (the centre and halfway to each corner; not the edge band, where
 *  cornices and parapets sit) lie under one of the module's own triangles reaching the volume's top. */
function oneRoof(grp: THREE.Group, items: RefShell[]) {
  const T: number[] = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3();
  grp.updateMatrixWorld(true);
  grp.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material === HIDDEN) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const idx = m.geometry.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      v.fromBufferAttribute(pos, a).applyMatrix4(m.matrixWorld); w.fromBufferAttribute(pos, b).applyMatrix4(m.matrixWorld); u.fromBufferAttribute(pos, c).applyMatrix4(m.matrixWorld);
      if (Math.abs((w.x - v.x) * (u.z - v.z) - (u.x - v.x) * (w.z - v.z)) < 0.02) continue;
      T.push(v.x, v.z, w.x, w.z, u.x, u.z, Math.min(v.y, w.y, u.y), Math.max(v.y, w.y, u.y));
    }
  });
  if (!T.length) return;
  const under = (x: number, z: number, top: number) => {
    for (let i = 0; i < T.length; i += 8) {
      if (T[i + 7] < top - 0.3) continue;
      const d1 = (x - T[i + 2]) * (T[i + 1] - T[i + 3]) - (T[i] - T[i + 2]) * (z - T[i + 3]);
      const d2 = (x - T[i + 4]) * (T[i + 3] - T[i + 5]) - (T[i + 2] - T[i + 4]) * (z - T[i + 5]);
      const d3 = (x - T[i]) * (T[i + 5] - T[i + 1]) - (T[i + 4] - T[i]) * (z - T[i + 1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
  for (const it of items) {
    if (it.roof !== 'aerial') continue;
    const n = it.pts.length, cx = it.pts.reduce((s, p) => s + p[0], 0) / n, cz = it.pts.reduce((s, p) => s + p[1], 0) / n;
    const S: [number, number][] = [[cx, cz]];
    for (let i = 0; i < n; i++) S.push([cx + (it.pts[i][0] - cx) * 0.5, cz + (it.pts[i][1] - cz) * 0.5]);
    const inside = S.filter(([x, z]) => inRing(x, z, it.pts));
    if (inside.length && inside.filter(([x, z]) => under(x, z, it.top)).length * 2 >= inside.length) { it.roof = false; OWN_ROOFS.n++; }
  }
}
export const OWN_ROOFS = { n: 0 };
/** Every rebuilt building's outline as the module drew it (often 1-3 m off the OSM footprint): trees.ts keeps trunks
 *  out of these too (a11: 3 trunks stood inside them). */
export const REF_RINGS: Float32Array[] = [];

/** One aerial roof per building. A corner house's second front (house() with mass: false and no roof: false) asks for
 *  the aerial roof over the whole outline again, on top of the roof its volume already gets: two roofs a few cm apart,
 *  or one standing proud of the other (Diogo, 9 Dec: "roofs on top of roofs"). A volume's roof wins; of several
 *  front-only roofs over the same building only the first stays. Across modules too. */
function dedupeRoofs(all: RefShell[]) {
  const box = (it: RefShell) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of it.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, x1, z0, z1]; };
  const mid = (it: RefShell): [number, number] => [it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length];
  const kept: { it: RefShell; b: number[]; m: [number, number] }[] = [];
  const overlaps = (it: RefShell, b: number[], m: [number, number]) => kept.some((k) => b[0] < k.b[1] && b[1] > k.b[0] && b[2] < k.b[3] && b[3] > k.b[2] && (inRing(m[0], m[1], k.it.pts) || inRing(k.m[0], k.m[1], it.pts)));
  for (const it of all) if (it.roof === 'aerial' && !it.noWalls) kept.push({ it, b: box(it), m: mid(it) });
  for (const it of all) {
    if (it.roof !== 'aerial' || !it.noWalls) continue;
    const b = box(it), m = mid(it);
    if (overlaps(it, b, m)) { it.roof = false; DROPPED_ROOFS.n++; } else kept.push({ it, b, m });
  }
}
export const DROPPED_ROOFS = { n: 0 };

/** ?audit only (records, changes nothing): for one module's build, (1) roof on roof: a volume that gets the aerial roof
 *  while the module also drew sloped / flat pieces at its eave over the same outline; (2) walls off the edge: a shell
 *  edge the module didn't draw on (so refShells puts the town's windows there) with the module's own wall standing
 *  0.6-2.5 m in front of it, a second facade over the first (Diogo, 10 Dec: "you built on top of the others"). */
export const REF_AUDIT: { roofs: { mod: string; c: [number, number]; top: number; hits: number }[]; walls: { mod: string; a: [number, number]; b: [number, number]; n: number }[]; rings: { mod: string; pts: number[] }[] } = { roofs: [], walls: [], rings: [] };
function auditShells(mod: string, grp: THREE.Group, items: RefShell[]) {
  const V: number[] = [], T: number[] = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3();
  grp.updateMatrixWorld(true);
  grp.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material === HIDDEN) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); V.push(v.x, v.y, v.z); }
    const idx = m.geometry.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      v.fromBufferAttribute(pos, a).applyMatrix4(m.matrixWorld); w.fromBufferAttribute(pos, b).applyMatrix4(m.matrixWorld); u.fromBufferAttribute(pos, c).applyMatrix4(m.matrixWorld);
      if (Math.abs((w.x - v.x) * (u.z - v.z) - (u.x - v.x) * (w.z - v.z)) < 0.02) continue;
      T.push(v.x, v.z, w.x, w.z, u.x, u.z, Math.min(v.y, w.y, u.y), Math.max(v.y, w.y, u.y));
    }
  });
  const under = (x: number, z: number, top: number) => {
    for (let i = 0; i < T.length; i += 8) {
      if (T[i + 7] < top - 0.3) continue;
      const d1 = (x - T[i + 2]) * (T[i + 1] - T[i + 3]) - (T[i] - T[i + 2]) * (z - T[i + 3]);
      const d2 = (x - T[i + 4]) * (T[i + 3] - T[i + 5]) - (T[i + 2] - T[i + 4]) * (z - T[i + 5]);
      const d3 = (x - T[i]) * (T[i + 5] - T[i + 1]) - (T[i + 4] - T[i]) * (z - T[i + 1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
  for (const it of items) {
    if (!it.noWalls) REF_AUDIT.rings.push({ mod, pts: it.pts.flatMap(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]) });
    const n = it.pts.length, cx = it.pts.reduce((s, p) => s + p[0], 0) / n, cz = it.pts.reduce((s, p) => s + p[1], 0) / n;
    if (it.roof === 'aerial') {
      // sample the outline's inside and its edge band (eave pieces sit there)
      const S: [number, number][] = [[cx, cz]];
      for (let i = 0; i < n; i++) for (const f of [0.5, 0.85, 0.95]) S.push([cx + (it.pts[i][0] - cx) * f, cz + (it.pts[i][1] - cz) * f]);
      const hits = S.filter(([x, z]) => inRing(x, z, it.pts) && under(x, z, it.top)).length;
      if (hits >= 3) REF_AUDIT.roofs.push({ mod, c: [+cx.toFixed(1), +cz.toFixed(1)], top: +it.top.toFixed(1), hits });
    }
    if (it.noWalls) continue;
    let a2 = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += it.pts[i][0] * it.pts[j][1] - it.pts[j][0] * it.pts[i][1]; }
    const sgn = a2 > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      if (it.drawn?.has(i)) continue;
      const [ax, az] = it.pts[i], [bx, bz] = it.pts[(i + 1) % n], len = Math.hypot(bx - ax, bz - az);
      if (len < 2) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz * sgn, nz = -ux * sgn;
      // a front the module drew (house()) parallel to this edge, 0.6-2.5 m out, covering over half of it: a second
      // facade standing in front of the shell's own windowed wall
      let k = 0;
      for (const [fx0, fz0, fx1, fz1] of it.fronts ?? []) {
        const fl = Math.hypot(fx1 - fx0, fz1 - fz0); if (fl < 1) continue;
        if (Math.abs(((fx1 - fx0) * ux + (fz1 - fz0) * uz) / fl) < 0.96) continue;
        const d0 = (fx0 - ax) * nx + (fz0 - az) * nz, d1 = (fx1 - ax) * nx + (fz1 - az) * nz;
        if (Math.min(d0, d1) < 0.6 || Math.max(d0, d1) > 2.5) continue;
        const t0 = (fx0 - ax) * ux + (fz0 - az) * uz, t1 = (fx1 - ax) * ux + (fz1 - az) * uz;
        k += Math.max(0, Math.min(len, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)));
      }
      void V;
      if (k > len * 0.5) REF_AUDIT.walls.push({ mod, a: [+ax.toFixed(1), +az.toFixed(1)], b: [+bx.toFixed(1), +bz.toFixed(1)], n: +k.toFixed(1) });
    }
  }
}

/** Async: yields every ~40 ms between modules, so the loading screen keeps moving (perf 7 Dec 2026). */
export async function buildRefBuildings(terrain: Terrain, phys: Physics, shells?: (items: RefShell[]) => THREE.Mesh | null): Promise<THREE.Group> {
  const g = new THREE.Group(); g.name = 'ref-builds';
  const all: RefShell[] = [];
  let tY = performance.now();
  for (const m of REF_MODULES) {
    if (performance.now() - tY > 40) { await new Promise((r) => setTimeout(r, 0)); tY = performance.now(); }
    const cb = new CB(terrain, phys);   // one batch per module, so a failing build can't take the others with it
    const bk = book(cb), mass = cb.mass.bind(cb), own: RefShell[] = [];
    // the module's own building volumes: walls (and a flat aerial roof) from refShells; small parts stay as drawn
    cb.mass = (mat, pts, y0, y1, collide = true) => {
      if (mat === HIDDEN || y1 - y0 < 2.5) return mass(mat, pts, y0, y1, collide);
      own.push({ pts, ground: y0 + 0.5, top: y1, col: colourOf(mat), roof: 'flat', fronts: bk.fronts });
      return mass(HIDDEN, pts, y0, y1, collide);
    };
    try {
      AUDIT.mod = m.name;
      m.build(cb);
      const grp = cb.build('ref-' + m.name);
      g.add(grp);
      // a volume under a roof house() already gives the aerial roof gets walls only
      const roofs = bk.items.filter((it) => it.noWalls && it.roof === 'aerial');
      for (const it of own) {
        const cx = it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, cz = it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length;
        if (roofs.some((r) => inRing(cx, cz, r.pts))) it.roof = false;
      }
      giveMissingRoofs(grp, [...bk.items, ...own], roofs);
      oneRoof(grp, [...bk.items, ...own]);
      markDrawnWalls(grp, [...bk.items, ...own]);
      if (AUDIT.on) auditShells(m.name, grp, [...bk.items, ...own]);
      all.push(...bk.items, ...own);
      for (const it of [...bk.items, ...own]) if (!it.noWalls) REF_RINGS.push(new Float32Array(it.pts.flat()));
    } catch (e) { console.error(`ref build ${m.name} failed`, e); }
  }
  dedupeRoofs(all);
  if (AUDIT.on) (globalThis as unknown as { __refAudit: unknown }).__refAudit = { ...REF_AUDIT, openings: AUDIT.openings, lines: AUDIT.lines, ids: REF_BUILDINGS };
  console.info('ref volumes given the aerial roof they lacked', MISSING_ROOFS.n, '; second roofs dropped', DROPPED_ROOFS.n);
  console.info('ref walls drawn on by their own modules (plain shells there)', all.reduce((n, it) => n + (it.drawn?.size ?? 0), 0), 'of', all.reduce((n, it) => n + (it.noWalls ? 0 : it.pts.length), 0));
  const sh = shells?.(all);
  // ~140 modules came to ~8600 meshes (a batch each, a material per paint colour): merged at load (mergeStatic.ts).
  // The volumes' HIDDEN collider stand-ins are dropped (their colliders already exist).
  // (perf 7 Dec, measured: a facade's frames / rails / lettering drew to the horizon, 3.5 M triangles a frame:
  // triangles under 0.08 m^2 go with the detail, drawn within 110 m. Tiles stay big: the town is bound by draw calls
  // (CPU), not triangles, and 120 m tiles tripled this module's calls)
  const merged = mergeStatic(g, { drop: (m) => m.material === HIDDEN, tile: 240, detailTile: 120, detailDist: 110, smallTri: 0.08, sameMat: true });
  if (sh) merged.add(sh);
  return merged;
}

// The walls and fences OpenStreetMap maps in town (barrier=wall / fence; data/raw/osm.json, baked by
// data/en125/bake-walls.mjs) that the game never drew, each checked on Google Street View aimed at it (2026-05, reference
// only; data/sv-look wall_*, 9 Dec 2026): most close the gaps between old-centre houses or the backs of yards, where
// the game had open paving or sand. Left out: two that are house fronts already built, one that is a building, and the
// military perimeter (its street side is b_audit_walls' white wall with the red railing).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { mats } from './facade';
import { gardenWall, lineFrame } from './en125Kit';

type W = { p: P[]; h: number; c: string; worn?: boolean; base?: string; gate?: [number, number, string]; hedge?: boolean; rail?: string };
const WALLS: W[] = [
  { p: [[54.7, 179.6], [60.5, 203.3]], h: 2.0, c: '#efebe2', worn: true },                                     // 285240705
  { p: [[15.8, 299.4], [13.7, 290.6]], h: 2.0, c: '#f2f0ea', base: '#e8c25a', gate: [3.6, 4.8, '#2f5a3a'] },   // 287889306
  { p: [[10.0, 291.6], [13.7, 290.6]], h: 2.4, c: '#dcc48e', worn: true },                                     // 287889307
  { p: [[13.7, 290.6], [11.2, 280.3]], h: 2.4, c: '#dcc48e', worn: true },                                     // 732973818
  { p: [[-79.7, 432.6], [-78.0, 439.0]], h: 2.0, c: '#f2f0ea', gate: [1.4, 3.8, '#f4f4f1'] },                  // 377324462
  { p: [[-472.8, -83.1], [-463.6, -85.5]], h: 2.0, c: '#f2f0ea' },                                             // 377956953
  { p: [[107.6, 265.6], [109.4, 272.0]], h: 2.5, c: '#e6dcc4', worn: true },                                   // 870908816
  { p: [[111.8, 280.6], [113.9, 288.3]], h: 3.0, c: '#d8ceb8', worn: true },                                   // 870908817
  { p: [[-968.7, -147.8], [-962.9, -145.9], [-954.0, -129.1], [-988.8, -112.8]], h: 0.6, c: '#f2f0ea', hedge: true, rail: '#1f2022' },   // 1210009191
  { p: [[-987.4, -154.3], [-993.5, -156.2]], h: 0.6, c: '#f2f0ea', hedge: true },                              // 1210009192
];
type F = { p: P[]; h: number; screen?: string; sheet?: boolean };
const FENCES: F[] = [
  { p: [[114.7, 291.5], [129.0, 343.3]], h: 2.0, screen: '#2f5a43' },   // 870908818: a building site, green screen on chain-link
  { p: [[15.0, 264.3], [26.1, 303.7]], h: 2.4, sheet: true },           // 870908820: corrugated galvanised hoarding
  { p: [[-86.9, 835.9], [-92.7, 838.1], [-91.0, 842.7], [-85.1, 840.5], [-86.9, 835.9]], h: 2.0 },   // 1414352467: the weather station
];

function build(cb: CB) {
  for (const w of WALLS) for (let i = 0; i + 1 < w.p.length; i++) {
    const a = w.p[i], b = w.p[i + 1];
    if (w.hedge) { gardenWall(cb, a, b, { h: w.h, c: w.c, rail: w.rail ? 1.6 : 1.5, ...(w.rail ? { railC: w.rail } : { screen: '#3d5f2c' }) });
      const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)); cb.box(paintMat('#3d5f2c', 0.95, 0), F, 0, L, w.rail ? 0.2 : -0.35, w.rail ? 0.8 : 0.35, g, g + 1.5); continue; }
    gardenWall(cb, a, b, { h: w.h, c: w.c, t: 0.25, ...(w.base ? { base: w.base } : {}), ...(w.gate && i === 0 ? { gaps: [w.gate] } : {}) });
    if (w.worn) { const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), m = mats.weathered(w.c);
      for (const o of [-0.135, 0.135]) cb.box(m, F, 0.02, L - 0.02, o - 0.005, o + 0.005, g, g + w.h - 0.05); }
  }
  const post = paintMat('#8a8e90', 0.5, 0.6), mesh = new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.25, roughness: 0.6, side: THREE.DoubleSide });
  const sheet = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#a9adb0' : '#c9cdd0'; x.fillRect(i * 8, 0, 8, 64); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }); })();
  for (const f of FENCES) for (let i = 0; i + 1 < f.p.length; i++) {
    const { F, L } = lineFrame(f.p[i], f.p[i + 1]), g = Math.min(cb.ground(f.p[i]), cb.ground(f.p[i + 1]));
    for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + f.h);
    cb.box(f.sheet ? sheet : f.screen ? paintMat(f.screen, 0.9, 0) : mesh, F, 0, L, -0.01, 0.01, g + 0.02, g + f.h - 0.05);
    cb.box(post, F, 0, L, -0.02, 0.02, g + f.h - 0.05, g + f.h); cb.solid(F, 0, L, -0.05, 0.05, g, g + f.h);
  }
}

const mod: RefModule = { name: 'osm-walls', ids: [], build };
export default mod;

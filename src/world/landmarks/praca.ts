// The four sides of the Praça Marquês de Pombal: the Câmara Municipal (camara.ts) on the east, the north, south
// and west rows (pracaRows.ts), all in the square's own frame (obelisk.ts PRACA: x along the Pombaline grid,
// z south). The OSM ways listed in PRACA_BUILDINGS are drawn here instead of by the generic building pass; the
// parts of their footprints behind the modelled ranges (back wings, yards built over) are kept as plain masses
// at their LiDAR height, so nothing the data has is lost.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, prism, tileMat, trs } from './kit';
import { PRACA } from './obelisk';
import { Face, lit, palette, roofColour } from './pombaline';
import { CAMARA_BUILDINGS, camara } from './camara';
import { buildRow, roofSet, wallSign, type Bay, type Collider } from './pracaRows';

const NORTH = [285873598, 285873606, 285873607, 285873600, 285873599, 285873601, 285873603, 285873604, 285873605];
const SOUTH = [282320645, 285873608, 285873609, 285873610, 285873611, 282320669, 285873908, 285873910, 282320671,
  285876315, 285876316, 285876317, 285876318];
const WEST = [282223541, 282223539, 289893679, 293293754, 293293755, 289893678, 289893677, 289890907, 289890908,
  289890906, 289890544, 289890543, 293293753, 293293744, 293293745];
/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const PRACA_BUILDINGS = [...CAMARA_BUILDINGS, ...NORTH, ...SOUTH, ...WEST];

/** Roof colours from the 2023 aerial photo (public/world/roofs.json), for the ways each range stands on. */
const ROOF = {
  camara: '#9d806e', nw: '#937762', ne1: '#a28c79', ne: '#b9967c',
  sE: '#856c59', sM: '#99725b', sW: '#8d786a', wS: '#866856', wN: '#b19882',
};

/** Back parts of the footprints (praça frame, clipped behind the front ranges) and their LiDAR heights. */
const REAR: { id: number; keep: (e: number, s: number) => number; h: number }[] = [
  { id: 282320645, keep: (_e, s) => s - (38.75 + 7.9 - 0.3), h: 9.3 },
  { id: 282320669, keep: (_e, s) => s - (38.75 + 13.3 - 0.3), h: 6.2 },
  { id: 282320671, keep: (_e, s) => s - (38.75 + 7.9 - 0.3), h: 3.4 },
  { id: 282223541, keep: (e) => -(38.6 + 5.9 - 0.3) - e, h: 7.1 },
  { id: 282223539, keep: (e) => -(38.6 + 5.9 - 0.3) - e, h: 7.1 },
];

export function buildPraca(terrain: Terrain, phys: Physics, footprints: Map<number, Float32Array>): THREE.Group {
  const b = new Batch();
  const pal = palette(b);
  const c = Math.cos(PRACA.rot), s = Math.sin(PRACA.rot);
  const toWorld = (e: number, ss: number) => new THREE.Vector2(PRACA.x + e * c + ss * s, PRACA.z - e * s + ss * c);
  const toLocal = (x: number, z: number) => [(x - PRACA.x) * c - (z - PRACA.z) * s, (x - PRACA.x) * s + (z - PRACA.z) * c];
  const ground = (e: number, ss: number) => { const w = toWorld(e, ss); return terrain.heightAt(w.x, w.y); };
  const R_ = phys.R;
  const colliders: [number, number, number, number, number, number, number][] = [];
  const hulls: Float32Array[] = [];
  const collider = (gy: number): Collider => (e, ss, y, hx, hy, hz, rot = 0) => colliders.push([e, ss, gy + y, hx, hy, hz, rot]);
  const tile = (col: THREE.Color) => tileMat(col);
  // the procedural tile map averages ~0.8 grey: lift the photo colour so the roofs read like the generic ones
  const roofs = (hex: string) => { const c = roofColour(hex), hsl = c.getHSL({ h: 0, s: 0, l: 0 }); return roofSet(b, tile, c.setHSL(hsl.h, Math.min(0.8, hsl.s * 1.15), Math.min(0.62, hsl.l * 1.2))); };

  // ---------------- east: the Câmara ----------------
  {
    const gy = ground(37.6, 1.15);
    const r = roofs(ROOF.camara);
    camara(b, pal, r.roof, r.caps, gy, collider(gy));
  }

  // ---------------- north (u = e, facing south) ----------------
  {
    const gy = ground(0, -36.65);
    const F = new Face(b, 0, -36.65, 1, 0, gy);
    const nw = roofs(ROOF.nw), ne1 = roofs(ROOF.ne1), ne = roofs(ROOF.ne);
    const bays: Bay[] = [];
    const nwU = [-26.2, -23.5, -20.8, -18.0, -15.3, -12.6, -9.9];
    const nwG: Bay['g'][] = ['shop', 'shop', 'door', 'arch', 'shop', 'door', 'gdoor'];
    nwU.forEach((u, i) => bays.push({ u, g: nwG[i], up: 'win', dorm: i % 2 === 1, awn: nwG[i] === 'shop' ? 'cream' : undefined, jn: i === 6 ? 'green' : 'white' }));
    bays.push({ u: 8.1, g: 'gdoor', up: 'win', jn: 'green' });
    const neU = [11.55, 14.7, 17.85, 21.0, 24.15, 27.3];
    neU.forEach((u, i) => bays.push({ u, g: i === 0 ? 'gdoor' : 'shop', up: 'sacada', awn: i === 0 ? undefined : 'cream', jn: 'white' }));
    buildRow(b, pal, {
      F, G: 3.7, upW: 1.1, upH: 1.75, upY: 4.55, sacH: 2.45, plinth: 0.45, ears: false,
      sections: [
        { u0: -29.2, u1: -8.8, D: 7.85, eave: 7.0, ridge: 10.2, ...nw, hipL: true, hipR: false, endL: true, chimneys: [[-11.2, -5.4], [-21.9, -5.6]] },
        { u0: 6.3, u1: 9.9, D: 7.8, eave: 7.0, ridge: 9.3, ...ne1, hipL: false, hipR: false },
      ],
      bays: bays.filter((x) => x.u < 10), quoins: true,
    }, collider(gy));
    buildRow(b, pal, {
      F, G: 4.05, upW: 1.15, upH: 1.9, upY: 4.9, sacH: 2.55, plinth: 0.5, ears: true, balconyBelly: true,
      sections: [{ u0: 9.9, u1: 29.0, D: 8.1, eave: 8.0, ridge: 10.7, ...ne, hipL: false, hipR: true, endR: true, parapet: true }],
      bays: bays.filter((x) => x.u > 10), quoins: true,
    }, collider(gy));
  }

  // ---------------- south (u = -e, facing north) ----------------
  {
    const gy = ground(0, 38.75);
    const F = new Face(b, 0, 38.75, -1, 0, gy);
    const sE = roofs(ROOF.sE), sM = roofs(ROOF.sM), sW = roofs(ROOF.sW);
    const bays: Bay[] = [];
    const add = (us: number[], gs: Bay['g'][], dorm: number[], jn: Bay['jn'] = 'white') => us.forEach((u, i) => bays.push({ u, g: gs[i], up: 'win', dorm: dorm.includes(i), jn }));
    add([-25.7, -21.4, -17.1, -12.8, -8.5], ['shop', 'shop', 'door', 'door', 'door'], [1, 3]);
    add([-3.9, 0.15, 4.2], ['door', 'big', 'door'], [0, 2]);
    add([8.97, 13.3, 17.55, 21.8, 26.05], ['door', 'shop', 'door', 'shop', 'shop'], [1, 3]);
    buildRow(b, pal, {
      F, G: 3.75, upW: 1.15, upH: 1.8, upY: 4.55, sacH: 2.4, plinth: 0.45,
      sections: [
        { u0: -28.25, u1: -5.9, D: 7.9, eave: 7.2, ridge: 10.0, ...sE, hipL: true, hipR: false, endL: true, chimneys: [[-17.0, -5.6]] },
        { u0: -5.9, u1: 6.6, D: 13.3, eave: 7.2, ridge: 10.7, ...sM, hipL: false, hipR: false },
        { u0: 6.6, u1: 28.45, D: 7.9, eave: 7.2, ridge: 10.1, ...sW, hipL: false, hipR: true, endR: true, chimneys: [[17.5, -5.6]] },
      ],
      bays, fire: [-5.9, 6.6],
    }, collider(gy));
    wallSign(b, F, 'Caixa Geral de Depósitos', 0.15, 3.55, 4.4, 0.42, '#1f2a36', '600 118px Arial, sans-serif');
  }

  // ---------------- west (u = -s, facing east) ----------------
  {
    const gy = ground(-38.6, 0);
    const F = new Face(b, -38.6, 0, 0, -1, gy);
    const wS = roofs(ROOF.wS), wN = roofs(ROOF.wN);
    const bays: Bay[] = [];
    const us = [-27.15, -22.8, -18.45, -14.1, -9.75, -5.4, -1.05, 3.3, 7.65, 12.0, 16.35, 20.7, 25.05];
    const gs: Bay['g'][] = ['shop', 'door', 'shop', 'shop', 'door', 'shop', 'shop', 'door', 'shop', 'shop', 'door', 'shop', 'shop'];
    us.forEach((u, i) => bays.push({ u, g: gs[i], up: 'sacada', dorm: i % 2 === 1, jn: 'white' }));
    buildRow(b, pal, {
      F, G: 3.6, upW: 1.1, upH: 1.75, upY: 4.5, sacH: 2.35, plinth: 0.4, balconyBelly: false,
      sections: [
        { u0: -30.3, u1: -3.2, D: 5.9, eave: 7.0, ridge: 9.75, ...wS, hipL: true, hipR: false, endL: true, chimneys: [[-12.0, -4.2]] },
        { u0: -3.2, u1: 28.4, D: 5.9, eave: 7.0, ridge: 9.5, ...wN, hipL: true, hipR: true, endR: true, chimneys: [[18.5, -4.3]] },
      ],
      bays, fire: [-3.2], canopy: { out: 3.0, y: 2.35 },
    }, collider(gy));
  }

  // ---------------- back parts of the footprints, at their LiDAR height ----------------
  {
    const flat = lit(new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 0.95 }));
    for (const r of REAR) {
      const p = footprints.get(r.id);
      if (!p) continue;
      const loc: [number, number][] = [];
      for (let i = 0; i < p.length; i += 2) { const [e, ss] = toLocal(p[i], p[i + 1]); loc.push([e, ss]); }
      const kept = clip(loc, r.keep);
      if (kept.length < 3) continue;
      let ce = 0, cs = 0; for (const [e, ss] of kept) { ce += e; cs += ss; } ce /= kept.length; cs /= kept.length;
      const gy = ground(ce, cs);
      const flatPts = kept.flatMap(([e, ss]) => [e, ss]);
      b.add(pal.wall, prism(flatPts, gy - 1.5, gy + r.h - 0.02));
      b.add(flat, prism(flatPts, gy + r.h - 0.02, gy + r.h + 0.04));
      // collider: convex hull of the kept part (it never reaches past the block's straight street fronts)
      const hp = new Float32Array(kept.length * 6);
      kept.forEach(([e, ss], i) => { const w = toWorld(e, ss); hp.set([w.x, gy - 1, w.y, w.x, gy + r.h, w.y], i * 6); });
      hulls.push(hp);
    }
  }

  const grp = b.build('praca');
  grp.position.set(PRACA.x, 0, PRACA.z);
  grp.rotation.y = PRACA.rot;

  for (const [e, ss, y, hx, hy, hz, rot] of colliders) {
    const w = toWorld(e, ss);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PRACA.rot + rot);
    phys.world.createCollider(R_.ColliderDesc.cuboid(Math.max(0.05, hx), Math.max(0.05, hy), Math.max(0.05, hz)).setTranslation(w.x, y, w.y).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }
  for (const h of hulls) { const d = R_.ColliderDesc.convexHull(h); if (d) phys.world.createCollider(d); }
  void trs;
  return grp;
}

/** Sutherland-Hodgman against one half-plane: keeps points where f(e, s) >= 0. */
function clip(poly: [number, number][], f: (e: number, s: number) => number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], c = poly[(i + 1) % poly.length];
    const fa = f(a[0], a[1]), fc = f(c[0], c[1]);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fc >= 0)) { const t = fa / (fa - fc); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); }
  }
  return out;
}

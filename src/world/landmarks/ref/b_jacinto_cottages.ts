// Rua Jacinto José de Andrade: the row of whitewashed single-storey cottages (OSM 377168812-817, 377271849/850), from Ricardo's photo
// folder (Street View 2026-05); east fronts, the viewer's left is the south end. Pantiled roofs with the ridge along
// the street and a chimney here and there; each cottage a door between two windows; the door and window surrounds and
// the dado line painted bright blue or red (812 in plain stone frames with grilles); white louvred shutters and a
// white panelled door with a small glazed grille.
import * as THREE from 'three';
import { paintMat, glassMat, front, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type C = { id: number; a: P; b: P; ring: P[]; col: string | null; chim?: number; sh?: string };
const CS: C[] = [
  { id: 377168812, a: [-23.5, 461.7], b: [-21.4, 469.3], ring: [[-23.5, 461.7], [-21.4, 469.3], [-29.4, 471.5], [-41.4, 474.9], [-42.1, 472.6], [-43.6, 467.2]], col: null, chim: 0.3 },
  { id: 377168813, a: [-21.4, 469.3], b: [-19.6, 475.4], ring: [[-21.4, 469.3], [-19.6, 475.4], [-27.7, 477.7], [-29.4, 471.5]], col: '#d03a30' },
  { id: 377168814, a: [-19.6, 475.4], b: [-18.5, 479.4], ring: [[-19.6, 475.4], [-18.5, 479.4], [-26.7, 481.5], [-27.7, 477.7]], col: '#1f4aa8', chim: 0.8 },
  { id: 377168815, a: [-18.5, 479.4], b: [-17.5, 482.9], ring: [[-18.5, 479.4], [-17.5, 482.9], [-25.6, 485.1], [-26.7, 481.5]], col: null },
  { id: 377168816, a: [-17.5, 482.9], b: [-15.6, 489.5], ring: [[-17.5, 482.9], [-15.6, 489.5], [-23.7, 491.7], [-24.8, 487.7], [-28.0, 488.5], [-28.6, 485.9], [-25.6, 485.1]], col: '#1f4aa8', chim: 0.5 },
  { id: 377168817, a: [-15.6, 489.5], b: [-14.6, 493.4], ring: [[-15.6, 489.5], [-14.6, 493.4], [-22.6, 495.6], [-23.7, 491.7]], col: '#1f4aa8' },
  { id: 377271849, a: [-29.8, 439.4], b: [-28.0, 446.0], ring: [[-29.8, 439.4], [-28.0, 446.0], [-36.0, 448.2], [-37.7, 441.5]], col: '#2a5aa8', chim: 0.4, sh: '#5a3a22' },
  { id: 377271850, a: [-28.0, 446.0], b: [-25.9, 453.5], ring: [[-28.0, 446.0], [-25.9, 453.5], [-34.0, 455.7], [-36.0, 448.2]], col: '#2a5aa8', chim: 0.7, sh: '#5a3a22' },
];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
let DS: THREE.Material | null = null;

function build(cb: CB) {
  if (!DS) { DS = (tileMat('#b9705a') as THREE.Material).clone(); DS.side = THREE.DoubleSide; }
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), stone = paintMat('#b8b4aa', 0.7, 0), white = paintMat('#f4f4f0', 0.6, 0);
  const E = 3.0;
  for (const c of CS) {
    const { F, L } = fr(c.a, c.b, c.ring), g = cb.base(c.ring), Y = (v: number) => g + v, D = 7.8;
    const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
    const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, Y(y0), Y(y1)); };
    const frm = c.col ? paintMat(c.col, 0.6, 0) : stone;
    cb.mass(paintMat('#f6f6f2', 0.9, 0), c.ring, Y(-0.5), Y(E));
    box(mats.plaster('#f7f7f3'), 0, L, -0.02, 0.02, -0.3, E);
    box(c.col ? frm : paintMat('#d8d4cc', 0.8, 0), 0, L, 0, 0.04, -0.3, 0.12);
    box(white, -0.05, L + 0.05, 0, 0.15, E - 0.15, E);
    {
      const P3 = (sv: number, o: number, y: number) => { const [x, z] = F.W(sv, o); return [x, Y(y), z]; }, R = 1.7;
      const pos = [...P3(-0.1, 0.35, E - 0.1), ...P3(L + 0.1, 0.35, E - 0.1), ...P3(L + 0.1, -D / 2, E + R), ...P3(-0.1, -D / 2, E + R),
        ...P3(-0.1, -D - 0.2, E - 0.1), ...P3(L + 0.1, -D - 0.2, E - 0.1)];
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, 4, 0, 4, 0, 0, L, 0], 2));
      geo.setIndex([0, 1, 2, 0, 2, 3, 4, 3, 2, 4, 2, 5]); geo.computeVertexNormals(); cb.b.add(DS!, geo);
    }
    const opening = (cE: number, w: number, y0: number, y1: number, door: boolean) => {
      box(frm, cE - w / 2 - 0.16, cE + w / 2 + 0.16, 0, 0.05, y0 - (door ? 0 : 0.16), y1 + 0.16);
      if (door) { box(wp, cE - w / 2, cE + w / 2, 0.04, 0.08, y0, y1); box(gl, cE - 0.2, cE + 0.2, 0.08, 0.1, 1.3, 1.9); for (let e = cE - 0.2; e <= cE + 0.2; e += 0.1) box(paintMat('#3a3a3a', 0.5, 0.3), e, e + 0.015, 0.1, 0.11, 1.3, 1.9); }
      else if (c.col) { box(c.sh ? paintMat(c.sh, 0.7, 0) : wp, cE - w / 2, cE + w / 2, 0.03, 0.07, y0, y1); for (let y = y0 + 0.08; y < y1; y += 0.1) box(c.sh ? paintMat('#3a2616', 0.7, 0) : paintMat('#dcdcd6', 0.6, 0), cE - w / 2, cE + w / 2, 0.07, 0.08, y, y + 0.03); box(wp, cE - 0.02, cE + 0.02, 0.07, 0.09, y0, y1); }
      else { box(gl, cE - w / 2, cE + w / 2, 0.03, 0.06, y0, y1); for (let e = cE - w / 2; e <= cE + w / 2; e += 0.13) box(paintMat('#3a3a3a', 0.5, 0.3), e, e + 0.02, 0.07, 0.1, y0, y1); }
    };
    const m = L / 2;
    opening(m, 0.9, 0, 2.3, true);
    for (const e of [m - Math.min(2.2, L / 2 - 0.9), m + Math.min(2.2, L / 2 - 0.9)]) opening(e, 1.0, 1.0, 2.2, false);
    if (c.chim !== undefined) { const [x, z] = F.W(S(L * c.chim), -1.2); cb.b.add(white, new THREE.BoxGeometry(0.5, 1.2, 0.6), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(E + 1.2), z)); }
  }
}

const mod: RefModule = { name: 'jacinto-cottages', ids: CS.map((c) => c.id), build };
export default mod;

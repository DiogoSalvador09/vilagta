// The big block across from Ricardo's building, between Rua Reinaldo Manuel dos Santos and the river (OSM 264634672).
// It was drawn as the row of coloured houses on Rua Reinaldo (reinaldo.ts) plus the rest of the outline as two generic
// beige blocks with balconies. The drone photos of the Imovirtual listing (RE/MAX, 2025) and the Street View / Look
// Around of Av. da República show one perimeter block round a courtyard: four floors in slices of blue, yellow, red,
// white and orange render with white floor bands and black-railed balconies, shops and cafés on the river, and over it
// all a steep red-tiled mansard with rows of white dormers. reinaldo.ts keeps its coloured row; this module draws the
// rest (its outline as data.ts trims it; that record is a landmark now, so the generic walls go). The café on the
// river front, Pastelaria Guadiana Foz (foodData.ts), stood on that record: its front is drawn here.
import * as THREE from 'three';
import { paintMat, textTex, Fr } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, HIDDEN, insetRing, type Opening, type Balcony, type Band } from './facade';
import { phMat } from './phTex';
import { tileMat } from '../kit';

const RING: P[] = [[263.5, 658.2], [265, 657.8], [264.5, 656.2], [271.2, 654.6], [271.5, 656.1], [275.7, 655], [282.2, 679.8], [280.9, 680], [284.9, 695.1], [250.3, 704.3], [225.5, 611.1], [262.5, 601.4], [265, 610.9], [259.5, 612.3], [262.3, 623], [267.8, 621.7], [273.1, 641.8], [259.6, 645.3], [257.7, 638.1], [255, 638.8], [251.7, 626.4], [253.8, 625.8], [251.7, 617.7], [248.9, 618.5], [249.4, 620.3], [246.8, 621], [247.3, 622.9], [234, 626.4], [233.4, 624.4], [231.8, 624.8], [231.2, 622.5], [228.8, 623.1], [246.8, 690.3], [251.3, 689.1], [250.8, 687.2], [253.9, 686.3], [254.3, 688], [260.1, 686.4], [259.7, 684.6], [263, 683.7], [263.5, 685.9], [266.7, 685.1], [267.5, 687.8], [272.5, 686.5], [271.6, 682.8], [270, 683.2], [268.5, 677.7], [266.1, 678.3], [262.7, 665.5], [265.4, 664.9]];
/** The edge against reinaldo.ts's coloured row (o = -18.6 behind the road): a party wall, no front. */
const PARTY = 9;
const FH = 2.9, N = 4, EAVE = 13.4, MANS = 2.5, IN = 0.9;
const PALETTE = ['#8fb3d9', '#f0c24f', '#c64a35', '#f3f1ea', '#f2a65a', '#9fc1e0', '#e9b94a', '#f3f1ea'];

function inPoly(p: P, R: P[]) {
  let c = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > p[1]) !== (zj > p[1]) && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
function inside(p: P) {
  let c = false;
  for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) { const [xi, zi] = RING[i], [xj, zj] = RING[j]; if ((zi > p[1]) !== (zj > p[1]) && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
/** An edge's frame with o > 0 outside. */
function frameOf(a: P, b: P): { F: Fr; L: number; flip: boolean } {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let F = Fr.on(a, b), flip = false;
  if (inside(F.W(L / 2, 0.3))) { F = Fr.on(b, a); flip = true; }
  return { F, L, flip };
}

/** A steep tiled mansard on a footprint: skirt from the wall heads in IN m to a flat tiled top MANS m up. */
function mansard(cb: CB, ring: P[], y0: number, tile: THREE.Material) {
  const n = ring.length, top = insetRing(ring, IN), y1 = y0 + MANS, pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = ring[i], B = ring[j], C = top[j], D = top[i];
    pos.push(A[0], y0, A[1], B[0], y0, B[1], C[0], y1, C[1], A[0], y0, A[1], C[0], y1, C[1], D[0], y1, D[1]);
  }
  const tri = THREE.ShapeUtils.triangulateShape(top.map(([x, z]) => new THREE.Vector2(x, z)), []);
  for (const [p, q, r] of tri) for (const v of [p, q, r]) pos.push(top[v][0], y1, top[v][1]);
  // (every roof face looks up: wind each triangle so its normal has y > 0)
  for (let t = 0; t < pos.length; t += 9) {
    const ux = pos[t + 3] - pos[t], uz = pos[t + 5] - pos[t + 2], vx = pos[t + 6] - pos[t], vz = pos[t + 8] - pos[t + 2];
    if (uz * vx - ux * vz < 0) for (let c = 0; c < 3; c++) { const tmp = pos[t + 3 + c]; pos[t + 3 + c] = pos[t + 6 + c]; pos[t + 6 + c] = tmp; }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  cb.b.add(tile, geo);
}
/** Dormers along the outward side of a frame, every 3.4 m. */
function dormers(cb: CB, F: Fr, s0: number, s1: number, yb: number, white: THREE.Material, glass: THREE.Material, tile: THREE.Material) {
  for (let s = s0 + 1.6; s < s1 - 1.2; s += 3.4) {
    cb.box(white, F, s - 0.7, s + 0.7, -IN, -0.25, yb, yb + 1.5);
    cb.box(glass, F, s - 0.42, s + 0.42, -0.27, -0.22, yb + 0.25, yb + 1.25);
    cb.box(tile, F, s - 0.8, s + 0.8, -IN - 0.1, -0.15, yb + 1.5, yb + 1.68);
  }
}

function build(cb: CB) {
  const g = cb.base(RING), n = RING.length;
  const wall = (c: string) => phMat('plastered_wall', 1, { color: c });
  const tile = tileMat('#e0754a');
  const white = paintMat('#f6f5f1', 0.8, 0), glass = new THREE.MeshStandardMaterial({ color: '#33424e', roughness: 0.1, metalness: 0.3 });
  let seg = 0;
  for (let i = 0; i < n; i++) {
    if (i === PARTY) continue;
    const a = RING[i], b = RING[(i + 1) % n], { F, L } = frameOf(a, b);
    if (L < 0.3) continue;
    const nx = F.W(0, 1)[0] - F.W(0, 0)[0];
    const river = nx > 0.6 && L > 6;   // fronts facing the avenida and the river: shops below
    // long edges in slices of ~11 m, each its own colour
    const k = L < 4 ? 1 : Math.max(1, Math.round(L / 11));
    for (let j = 0; j < k; j++) {
      const s0 = (j * L) / k, s1 = ((j + 1) * L) / k, l = s1 - s0, col = PALETTE[seg++ % PALETTE.length];
      const pa = F.W(s0, 0) as P, pb = F.W(s1, 0) as P;
      const ops: Opening[] = [], balc: Balcony[] = [], bands: Band[] = [];
      if (l >= 2.6) {
        const bays = Math.max(1, Math.round(l / 3.2));
        for (let q = 0; q < bays; q++) {
          const s = ((q + 0.5) * l) / bays;
          if (river) ops.push(q % 3 === 1 ? { kind: 'door', s, w: 1.2, y0: 0.05, h: 2.5, col: '#2b2b2b', fill: 'glass', rows: 2, frame: { c: '#e9e6df', w: 0.12 } }
            : { kind: 'win', s, w: Math.min(2.6, l / bays - 0.5), y0: 0.4, h: 2.3, col: '#2b2b2b', fill: 'glass', cols: 2, frame: { c: '#e9e6df', w: 0.12 } });
          else ops.push({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: { c: '#f3f1ea', w: 0.1, p: 0.03, sill: true } });
          for (let f = 1; f < N; f++) {
            if (q % 2 === 0) {
              ops.push({ kind: 'french', s, w: 1.2, y0: f * FH + 0.05, h: 2.15, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.4, frame: { c: '#f3f1ea', w: 0.1, p: 0.03 } });
              balc.push({ s0: s - 0.95, s1: s + 0.95, y: f * FH, d: 0.6, rail: '#232527', edge: '#f3f1ea' });
            } else ops.push({ kind: 'win', s, w: 1.1, y0: f * FH + 0.9, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: { c: '#f3f1ea', w: 0.1, p: 0.03, sill: true } });
          }
        }
        for (let f = 1; f < N; f++) bands.push({ y0: f * FH - 0.2, y1: f * FH + 0.05, c: '#f3f1ea', p: 0.04 });
      }
      try {
        house(cb, { a: pa, b: pb, ring: RING, eave: EAVE, wall: wall(col), wallUV: 2, base: { y: 0.5, m: phMat('marble_01', 0.6, { color: '#c9c7c0', rough: 0.5 }) },
          cornice: '#f3f1ea', bands, openings: ops, balconies: balc, mass: false, roof: false });
      } catch (e) { if (l > 2) console.warn('rio-bloco front', i, j, (e as Error).message); }
      // dormers on the mansard, one over every other bay
      if (l >= 3) dormers(cb, F, s0, s1, g + EAVE + 0.25, white, glass, tile);
    }
    void PARTY;
  }
  mansard(cb, RING, g + EAVE, tile);

  // a white slab under the mansard's foot, and the volume's collider
  cb.mass(white, RING, (g + EAVE) - 0.05, (g + EAVE) + 0.05, false);
  cb.mass(HIDDEN, RING, g - 0.5, (g + EAVE), true);

  // the coloured row on Rua Reinaldo (reinaldo.ts draws its walls, 13.4 m, flat): the same mansard and dormers over it
  {
    const R2: P[] = [[213.3, 614.2], [225.5, 611.0], [250.3, 704.3], [238.2, 707.5]], y = cb.base(R2) + 13.4;
    mansard(cb, R2, y, tile);
    for (const [a, b] of [[R2[3], R2[0]], [R2[0], R2[1]], [R2[2], R2[3]]] as [P, P][]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let F = Fr.on(a, b); if (inPoly(F.W(L / 2, 0.3), R2)) F = Fr.on(b, a);
      dormers(cb, F, 0, L, y + 0.25, white, glass, tile);
    }
  }

  // Pastelaria Guadiana Foz (its shopfront on edge 15 of this outline, t 0.19): a cream awning and the name board
  {
    const { F, L } = frameOf(RING[15], RING[16]), s = 0.19 * L;
    const sign = textTex(512, 96, (x) => { x.fillStyle = '#f4efe2'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#5a3a24'; x.font = 'bold 44px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Pastelaria Guadiana Foz', 256, 50); });
    cb.box(new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 }), F, s - 2.6, s + 2.6, 0.05, 0.12, g + 2.75, g + 3.2);
    cb.box(paintMat('#e9dcae', 0.9, 0), F, s - 2.8, s + 2.8, 0.1, 2.0, g + 2.45, g + 2.55);
    cb.box(paintMat('#cdbb85', 0.9, 0), F, s - 2.8, s + 2.8, 1.95, 2.05, g + 2.1, g + 2.55);
  }
}

const mod: RefModule = { name: 'rio-bloco', ids: [], build };
export default mod;

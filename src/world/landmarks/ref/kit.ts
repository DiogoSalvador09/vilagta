// Shared pieces for the buildings rebuilt one by one from Diogo's reference photos (landmarks/ref/b_*.ts).
// MANDATORY (Diogo, 5 Dec 2026): every commit that adds or changes a building must include a game screenshot of it in
// docs/building-changes/ + an entry in docs/BUILDING_CHANGES.md, in the same commit (CLAUDE.md, "Buildings: one-to-one").
// The frame convention is civicKit's: Fr.on(a, b) runs s from a to b, n = the outward normal (out to the street) when
// a -> b keeps the building on the left... check each front: o > 0 must be OUTSIDE the wall. y values are absolute.
import * as THREE from 'three';
import { CB, Fr, type P, glassMat, paintMat, textTex } from '../civicKit';
import { hipRoof, tileMat } from '../kit';

export { CB, Fr, glassMat, paintMat, textTex, hipRoof, tileMat };
export type { P };
export { plasterMat, stoneMat } from '../civicKit';

/** Counter-clockwise in x/z (positive shoelace), as the OSM rings are (cb.mass expects it). */
export const ccw = (r: P[]): P[] => { let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return a < 0 ? [...r].reverse() : r; };

/** A front's frame with its outward normal checked against the outline: s runs from `a` to `b`, o > 0 is outside. */
/** Every wall line a ref module builds on (ax, az, bx, bz, ...): street signs and name plates snap to these instead
 *  of the map outlines those modules replace (signs.ts; built after the landmarks). */
export const REF_WALLS: number[] = [];
export function front(a: P, b: P, ring: P[]): { F: Fr; L: number } {
  const inside = ([x, y]: P) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const F = Fr.on(a, b);
  if (inside(F.W(L / 2, 0.3))) throw new Error('front(a, b): the outward side is inside the outline; swap a and b');
  REF_WALLS.push(a[0], a[1], b[0], b[1]);
  return { F, L };
}

let scrollM: THREE.Material | null = null;
/** Wrought-iron scroll panel (transparent), shared. */
export function ironScroll(): THREE.Material {
  if (scrollM) return scrollM;
  const t = textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.strokeStyle = '#1d1f21'; x.lineCap = 'round';
    x.lineWidth = 10; x.strokeRect(6, 6, 500, 244);
    x.lineWidth = 5; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * 51, 10); x.lineTo(i * 51, 246); x.stroke(); }
    x.lineWidth = 4;
    for (let i = 0; i < 5; i++) { const cx = 51 + i * 102; x.beginPath(); x.arc(cx, 70, 26, 0, Math.PI * 1.7); x.stroke(); x.beginPath(); x.arc(cx, 186, 26, Math.PI, Math.PI * 2.7); x.stroke(); }
  });
  scrollM = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  return scrollM;
}

/** A small wrought-iron balcony at floor level y: slab, scroll front and sides, handrail, two corbels under it. */
export function ironBalcony(cb: CB, F: Fr, s: number, y: number, w: number, d: number, slab: THREE.Material, corbel: THREE.Material | null) {
  const iron = paintMat('#1d1f21', 0.5, 0.55), sc = ironScroll();
  cb.box(slab, F, s - w / 2, s + w / 2, 0, d, y - 0.1, y);
  cb.solid(F, s - w / 2, s + w / 2, 0, d, y - 0.1, y + 0.9);
  if (corbel) for (const e of [-1, 1]) { const c = s + e * (w / 2 - 0.16); cb.box(corbel, F, c - 0.05, c + 0.05, 0, d - 0.08, y - 0.22, y - 0.1); cb.box(corbel, F, c - 0.05, c + 0.05, 0, d * 0.45, y - 0.36, y - 0.22); }
  cb.box(iron, F, s - w / 2, s + w / 2, d - 0.04, d - 0.01, y + 0.86, y + 0.9);
  cb.plane(sc, F, s, d - 0.025, y + 0.44, w - 0.04, 0.8);
  for (const e of [-1, 1]) cb.plane(sc, F.sub(s + e * (w / 2 - 0.02), d / 2, e > 0 ? 3 : 1), 0, 0, y + 0.44, d - 0.04, 0.8);
}

export type DoorKind = 'panels' | 'double-panels' | 'glazed' | 'double-glazed' | 'shutter';
export interface DoorOpts {
  kind: DoorKind;
  leaf: string;              // leaf colour
  surround?: THREE.Material | null;   // jambs + lintel standing proud of the wall (null = plain reveal in the wall colour)
  wall?: THREE.Material;     // used for a plain reveal when there's no surround
  sw?: number;               // surround width (0.16)
  depth?: number;            // how far the leaf sits back behind the surround face (0.14)
  fanlight?: number;         // height of a glazed fanlight over the leaf (0 = none)
  threshold?: THREE.Material | null;
}
/** A door the way real ones sit: jambs and lintel stand proud, the leaf sits back between them (it reads recessed),
 *  panels or glazing are set INTO the leaf (never stuck on), a step at the foot. (s = centre, y = floor, w x h = the
 *  clear opening.) */
export function door(cb: CB, F: Fr, s: number, y: number, w: number, h: number, o: DoorOpts) {
  const sw = o.sw ?? 0.16, dp = o.depth ?? 0.14, fan = o.fanlight ?? 0;
  const surround = o.surround ?? o.wall ?? paintMat('#f0efea', 0.8, 0);
  const s0 = s - w / 2, s1 = s + w / 2, top = y + h;
  // jambs and lintel (their inner faces are the reveal), proud of the wall by dp
  cb.box(surround, F, s0 - sw, s0, 0, dp, y, top + sw);
  cb.box(surround, F, s1, s1 + sw, 0, dp, y, top + sw);
  cb.box(surround, F, s0 - sw, s1 + sw, 0, dp, top, top + sw);
  if (o.threshold !== null) cb.box(o.threshold ?? paintMat('#d8d5cd', 0.8, 0), F, s0 - sw, s1 + sw, 0, dp + 0.18, y - 0.04, y + 0.03);
  // the dark gap round the leaf, then the leaf just in front of it
  cb.box(paintMat('#1a1b1c', 0.9, 0), F, s0, s1, 0, 0.005, y, top);
  const leafM = paintMat(o.leaf, o.kind === 'glazed' || o.kind === 'double-glazed' ? 0.4 : 0.62, o.kind.includes('glazed') ? 0.45 : 0.05);
  const panelM = paintMat(shade(o.leaf, 1.18), 0.62, 0.05), mouldM = paintMat(shade(o.leaf, 0.62), 0.7, 0.05);
  const lh = h - fan;                          // leaf height under any fanlight
  const leaves = o.kind.startsWith('double') ? 2 : 1;
  const gap = 0.01, lw = (w - gap * (leaves + 1)) / leaves;
  for (let k = 0; k < leaves; k++) {
    const a0 = s0 + gap + k * (lw + gap), a1 = a0 + lw, c = (a0 + a1) / 2;
    if (o.kind === 'shutter') {
      cb.box(leafM, F, a0, a1, 0.005, 0.03, y, y + lh);
      for (let yy = 0.08; yy < lh - 0.04; yy += 0.08) cb.box(panelM, F, a0, a1, 0.03, 0.034, y + yy, y + yy + 0.012);
      continue;
    }
    if (o.kind.includes('glazed')) {
      // stiles and rails, glass set in between, a solid kick panel at the foot
      const st = 0.07;
      cb.box(leafM, F, a0, a0 + st, 0.005, 0.045, y, y + lh); cb.box(leafM, F, a1 - st, a1, 0.005, 0.045, y, y + lh);
      cb.box(leafM, F, a0, a1, 0.005, 0.045, y + lh - st, y + lh); cb.box(leafM, F, a0, a1, 0.005, 0.045, y, y + 0.5);
      cb.box(glassMat('#2f373d'), F, a0 + st, a1 - st, 0.005, 0.02, y + 0.5, y + lh - st);
      cb.box(leafM, F, a0 + st, a1 - st, 0.005, 0.03, y + 0.5 + (lh - 0.5) * 0.48, y + 0.5 + (lh - 0.5) * 0.48 + 0.04);   // mid bar
    } else {
      // panelled wood: the leaf, and raised panels set into it (2 x 3 on a single leaf, 1 x 3 each on a pair)
      cb.box(leafM, F, a0, a1, 0.005, 0.035, y, y + lh);
      const cols = leaves === 1 && lw > 0.7 ? 2 : 1, rows = 3, mg = 0.09;
      const pw = (lw - mg * (cols + 1)) / cols, ph = (lh - mg * (rows + 1)) / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const p0 = a0 + mg + i * (pw + mg), q0 = y + mg + j * (ph + mg) + (j === 2 ? 0 : 0);
        const ph2 = ph * (j === 1 ? 1.25 : j === 2 ? 0.85 : 0.9);
        cb.box(mouldM, F, p0 - 0.025, p0 + pw + 0.025, 0.035, 0.042, q0 - 0.025, q0 + ph2 + 0.025);   // the moulding round it
        cb.box(panelM, F, p0, p0 + pw, 0.042, 0.056, q0, q0 + ph2);
      }
    }
    // handle on the meeting side
    const hs = leaves === 2 ? (k === 0 ? a1 - 0.08 : a0 + 0.08) : a1 - 0.1;
    cb.box(paintMat('#b8b9b6', 0.3, 0.9), F, hs - 0.015, hs + 0.015, 0.045, 0.08, y + 1.0, y + 1.16);
    void c;
  }
  if (fan > 0) {
    cb.box(leafM, F, s0, s1, 0.005, 0.045, y + lh, y + lh + 0.06);
    cb.box(glassMat('#2f373d'), F, s0 + 0.05, s1 - 0.05, 0.005, 0.02, y + lh + 0.06, top - 0.05);
  }
}

/** Darker / lighter version of a hex colour. */
export function shade(hex: string, k: number): string {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString();
}

/** A terracotta hip roof over a front range: L along the front, `depth` back from it, rising `rise` from height y. */
export function rangeRoof(cb: CB, F: Fr, L: number, depth: number, y: number, rise: number, over = 0.35, colour = '#b9705a') {
  cb.geo(tileMat(colour), hipRoof(L, depth, rise, over), F, L / 2, -depth / 2, y);
}

// Rua Almirante Cândido dos Reis, west side, nº 123 down to nº 109 and the corner with Rua Conselheiro Frederico
// Ramirez (the run of facades north of Casa Coroa's block, across the street from it), from Diogo's photos (Street
// View 2026-05, Look Around 2019-04) on the LiDAR-registered outlines (align.json; the LiDAR wall lines agree to
// ~0.5 m). Fronts run nearly straight NNE; s runs south -> north along each front (left -> right in the photos).
//  - nº 123 (281266984): the long white two-storey on the corner of the street north of it; sage-grey string course,
//    window surrounds, plinth and pilaster; dark wooden windows, the upper ones French windows behind flat iron
//    railings; telha eave, hipped roof, an Algarve chimney. Its Cândido end: pilaster, a door and a French window.
//  - nº 121 (281266992): single storey, white over a grey plinth, wide grey surrounds round a honey-wood door and
//    window, grey eave band, telha eave, tiled roof with a grey-cheeked dormer; two-storey back wing behind.
//  - nº 119 (281266993): the eclectic single storey with the high ornamented parapet: stone plinth, salmon-pink dado,
//    stone quoin pilasters, a twin arched window, a tall double door with an iron fanlight, two arched windows, all in
//    eared stone surrounds; orange-trimmed entablature and parapet (panels, roundels, the centre motif).
//  - nº 117 (281266994): low white house, dark grey plinth and eave band, telha eave, hipped roof; white glazed door
//    and a shuttered window in granite surrounds.
//  - nº 115 (281266995): three storeys; blue-and-white stepped tiles over a grey marble plinth on the ground floor, a
//    full-width balcony with a blue-edged slab, tiled solid front and a thin railing; an overhang with a blue fascia.
//  - nº 113 (281266996): the pale-pink single storey with grey pilasters, ochre arched surrounds, a red double door,
//    a white entablature and a balustrade of iron panels between pedestals carrying urns; a mirante behind.
//  - nº 111 (281266997): small white house, dark plinth, honey-wood double door in a granite surround, telha eave,
//    a dormer.
//  - nº 109 (279790498 + the notch 281357997): the derelict corner house: peeling single storey with a telha eave on
//    both fronts, a set-back upper storey over its east part; on Frederico Ramirez a shop window, a barred window and
//    two doors. 279790497 (Frederico Ramirez 42): the flat-roofed parapet house at the José Guimarães corner with
//    its barred garage door.
// Faces not in any photo (the back walls, 109's Cândido face, 123's north end on Cândido) get the walls, bands and
// roofs only, no invented openings.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, hipRoof, ironScroll, paintMat, plasterMat, rangeRoof, textTex, tileMat } from './kit';
import type { RefModule } from './index';

// ======================================================================= shared bits
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Sutherland-Hodgman: keep the part of a ring where dot(p - o, n) <= -m. */
function clip(ring: P[], o: P, n: P, m: number): P[] {
  const f = (p: P) => (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1] + m;
  const out: P[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
/** The ring part more than m behind front F (inside), i.e. o < -m. */
const behind = (ring: P[], F: Fr, m: number) => ccw(clip(ring, F.W(0, 0), [F.nx, F.nz], m));

/** Pavement level in front of a front (lowest of three points just outside it). */
const groundAt = (cb: CB, F: Fr, L: number) => Math.min(cb.ground(F.W(0.4, 0.8)), cb.ground(F.W(L / 2, 0.8)), cb.ground(F.W(L - 0.4, 0.8)));

/** A flat quad between two lines along the front: (s0..s1, o0, y0) and (s0..s1, o1, y1). */
function slab(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, o0: number, y0: number, o1: number, y1: number) {
  const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, y, z]; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, o0, y0), ...p(s1, o0, y0), ...p(s1, o1, y1), ...p(s0, o1, y1)], 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); g.computeVertexNormals();
  cb.b.add(m, g);
}

const white = () => plasterMat('#f5f4f0');
const dark = () => paintMat('#1c1d1e', 0.9, 0);

/** The Algarve telha eave: a row of canal tiles (capa up) over a white lime bed, their ends out past the wall. */
const halfPipe = lazy(() => { const g = new THREE.CylinderGeometry(0.085, 0.075, 0.46, 8, 1, true, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); return g; });
function beira(cb: CB, F: Fr, s0: number, s1: number, y: number, colour = '#c27a5e') {
  const t = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, side: THREE.DoubleSide });
  cb.box(paintMat('#f3f2ec', 0.9, 0), F, s0, s1, -0.05, 0.27, y - 0.1, y - 0.01);           // the lime bed (white scallops)
  const n = Math.max(1, Math.round((s1 - s0) / 0.21)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) cb.geo(t, halfPipe(), F, s0 + (i + 0.5) * w, 0.1, y);
  cb.geo(t, halfPipe(), F, s0 + 0.08, 0.1, y);
}

/** A French window ("janela de sacada"): tall two-leaf window down to the floor, a flat iron railing across its foot. */
function sacada(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frame: THREE.Material, surround: THREE.Material, sw: number) {
  cb.win(F, s, y, w, h, { frame, glass: glassMat('#2a3137'), cols: 2, rows: 3, ft: 0.06, surround, sw, sp: 0.05, reveal: dark() });
  cb.plane(ironScroll(), F, s, 0.11, y + 0.47, w - 0.04, 0.86, { transparent: true });
  const iron = paintMat('#1d1f21', 0.5, 0.55);
  cb.box(iron, F, s - w / 2, s + w / 2, 0.08, 0.14, y + 0.9, y + 0.94);
  cb.box(iron, F, s - w / 2, s + w / 2, 0.09, 0.12, y + 0.04, y + 0.07);
  for (let a = s - w / 2 + 0.06; a < s + w / 2 - 0.03; a += 0.11) cb.box(iron, F, a - 0.008, a + 0.008, 0.095, 0.115, y + 0.05, y + 0.9);
}

/** Copy a texture with its own repeat (one per surface, so the pattern keeps its real size). */
function rep(t: THREE.Texture, sx: number, sy: number, rough = 0.6, metal = 0.05) {
  const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(sx, sy); c.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: c, roughness: rough, metalness: metal });
}

/** A band along the front with gaps left for the openings (so a plinth or dado never covers a door or a window). */
function strip(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, o1: number, y0: number, y1: number, holes: [number, number][] = []) {
  let a = s0;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { if (h0 > a) cb.box(m, F, a, h0, 0, o1, y0, y1); a = Math.max(a, h1); }
  if (s1 > a) cb.box(m, F, a, s1, 0, o1, y0, y1);
}

/** A strip faced with a pattern (tiles, stone) whose texture stays on one grid across the gaps: each piece gets its
 *  own repeat and offset (`unit` = metres per texture tile; y measured from yRef). */
function texStrip(cb: CB, t: THREE.Texture, unit: number, F: Fr, s0: number, s1: number, o1: number, y0: number, y1: number, yRef: number, holes: [number, number][] = [], rough = 0.35) {
  const piece = (a: number, b: number) => {
    const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set((b - a) / unit, (y1 - y0) / unit); c.offset.set(a / unit, (y0 - yRef) / unit); c.needsUpdate = true;
    cb.box(new THREE.MeshStandardMaterial({ map: c, roughness: rough, metalness: 0.05 }), F, a, b, 0, o1, y0, y1);
  };
  let a = s0;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { if (h0 > a) piece(a, h0); a = Math.max(a, h1); }
  if (s1 > a) piece(a, s1);
}

/** Any quad given in frame coordinates [s, o, y] (double-sided). */
function quad(cb: CB, m: THREE.Material, F: Fr, q: [number, number, number][]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([s, o, y]) => { const [x, z] = F.W(s, o); return [x, y, z]; }), 3));
  g.setIndex(q.length === 4 ? [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 1]); g.computeVertexNormals();
  cb.b.add(m, g);
}

/** Hip roof over a front range with a long ridge: the hips at the two ends run in only `inset` (steeper than the
 *  front slope), as on the small terraced houses here. Eaves at y, front eave `over` past the wall. */
function longHip(cb: CB, F: Fr, L: number, D: number, y: number, rise: number, inset: number, over: number, colour: string) {
  const m = tileMat(colour), H = rise * (D / 2 + over) / (D / 2);
  const a: [number, number, number] = [-over * 0.3, over, y], b: [number, number, number] = [L + over * 0.3, over, y];
  const c: [number, number, number] = [L + over * 0.3, -D - over, y], d: [number, number, number] = [-over * 0.3, -D - over, y];
  const r0: [number, number, number] = [inset, -D / 2, y + H], r1: [number, number, number] = [L - inset, -D / 2, y + H];
  quad(cb, m, F, [a, b, r1, r0]); quad(cb, m, F, [c, d, r0, r1]); quad(cb, m, F, [b, c, r1]); quad(cb, m, F, [d, a, r0]);
}

/** Segmental (flat-arched) head over an opening whose straight jambs end at y: glass, frame arc, optional surround arc. */
function segHead(cb: CB, F: Fr, s: number, y: number, w: number, rise: number, frame: THREE.Material, glass: THREE.Material, surround?: THREE.Material, sw = 0.15, sp = 0.05) {
  const half = w / 2, R = (half * half + rise * rise) / (2 * rise), cy = y + rise - R, th = Math.asin(half / R);
  const t0 = Math.PI / 2 - th, tl = 2 * th;
  cb.geo(glass, new THREE.CircleGeometry(R, 24, t0, tl), F, s, 0.012, cy);
  cb.geo(frame, new THREE.RingGeometry(R - 0.07, R, 24, 1, t0, tl), F, s, 0.07, cy);
  if (surround) {
    const th2 = Math.asin(Math.min(0.999, (half + sw) / (R + sw)));
    cb.geo(surround, new THREE.RingGeometry(R, R + sw, 24, 1, Math.PI / 2 - th2, 2 * th2), F, s, sp, cy);
    // fill the spandrels between the arc and the jambs' tops
    for (const e of [-1, 1]) cb.box(surround, F, s + e * (half + sw / 2) - sw / 2, s + e * (half + sw / 2) + sw / 2, 0, sp, y, y + rise * 0.55);
  }
}

// ======================================================================= the fronts (align.json)
const N123: P = [-128.9, -116.4], S123: P = [-127.3, -110.8], S121: P = [-125.9, -105.6], S119: P = [-123.2, -95.7];
const S117: P = [-121.8, -90.8], S115: P = [-120.3, -85.2], S113: P = [-117.6, -75.5], S111: P = [-116.5, -71.4];
const SE109: P = [-114.7, -65.0], SW109: P = [-131.4, -60.4], SW97: P = [-136.8, -58.9];

// ======================================================================= nº 123 (281266984)
function n123(cb: CB) {
  const ring: P[] = [[-151.2, -110.3], N123, S123, [-140.2, -107.2], [-141.6, -106.9], [-149.7, -104.7], [-149.9, -105.5], [-145.7, -106.7], [-146.8, -110.6], [-151.0, -109.4]];
  const { F: FN, L: LN } = front(N123, [-151.2, -110.3], ring);          // north face, s from the Cândido corner
  const { F: FC, L: LC } = front(S123, N123, ring);                      // Cândido end, s from 121
  const g = groundAt(cb, FN, 18), gc = groundAt(cb, FC, LC), g0 = cb.base(ring);
  const EAVE = 6.0, SC = 3.3;
  const sage = paintMat('#c9cfc2', 0.8, 0), sageW = plasterMat('#cdd3c6');
  const frame = paintMat('#4a3022', 0.6, 0.05), glass = glassMat('#2a3137');
  cb.mass(white(), ccw(ring), g0 - 0.6, g + EAVE);
  cb.mass(paintMat('#cdc8bd', 0.95, 0), ccw(ring), g + EAVE - 0.02, g + EAVE, false);
  // bands: base, string course (the upper floor's sills sit on it), the moulding under the eave
  const dress = (F: Fr, s0: number, s1: number, y: number) => {
    cb.box(paintMat('#dfe1db', 0.85, 0), F, s0, s1, 0, 0.03, y - 0.3, y + 0.42);
    cb.box(sage, F, s0, s1, 0, 0.06, y + SC - 0.12, y + SC + 0.1);
    cb.box(sage, F, s0, s1, 0, 0.1, y + EAVE - 0.22, y + EAVE - 0.08);
  };
  dress(FN, 0, LN, g); dress(FC, 0, LC, gc);
  // north face: three bays seen (ground: two-leaf windows; upstairs: French windows behind iron railings)
  for (const s of [3.7, 8.3, 12.9]) {
    cb.win(FN, s, g + 1.0, 0.82, 1.4, { frame, glass, cols: 2, rows: 2, ft: 0.06, surround: sageW, sw: 0.22, sp: 0.04, reveal: dark() });
    sacada(cb, FN, s, g + SC + 0.12, 0.9, 2.0, frame, sageW, 0.22);
  }
  // Cândido end: sage pilaster at 121, a panelled door, the French window over it
  cb.box(sageW, FC, 0, 0.55, 0, 0.06, gc + 0.45, gc + EAVE - 0.22);
  door(cb, FC, 1.45, gc, 0.9, 2.3, { kind: 'panels', leaf: '#5a3a28', surround: sageW, sw: 0.22, depth: 0.1 });
  sacada(cb, FC, 1.45, gc + SC + 0.12, 0.9, 2.0, frame, sageW, 0.22);
  // roof: hip over the range as far as José Guimarães 14, the telha eave along the street
  rangeRoof(cb, FN, 18.6, 5.8, g + EAVE - 0.02, 1.8, 0.3, '#bf7458');
  beira(cb, FN, 0, 18.6, g + EAVE + 0.04);
  beira(cb, FC, 0, LC, g + EAVE + 0.04);
  // the chimney: white shaft, an open crown of little arches, a pyramid cap
  const cw = white(), cs = 3.6, co = -2.2;
  cb.box(cw, FN, cs - 0.35, cs + 0.35, co - 0.35, co + 0.35, g + EAVE, g + EAVE + 2.6);
  cb.box(cw, FN, cs - 0.42, cs + 0.42, co - 0.42, co + 0.42, g + EAVE + 2.6, g + EAVE + 2.68);
  for (const e of [-1, 1]) for (const k of [-1, 0, 1]) {
    cb.box(cw, FN, cs + k * 0.25 - 0.06, cs + k * 0.25 + 0.06, co + e * 0.35 - 0.05, co + e * 0.35 + 0.05, g + EAVE + 2.68, g + EAVE + 3.0);
    cb.box(cw, FN, cs + e * 0.35 - 0.05, cs + e * 0.35 + 0.05, co + k * 0.25 - 0.06, co + k * 0.25 + 0.06, g + EAVE + 2.68, g + EAVE + 3.0);
  }
  cb.box(dark(), FN, cs - 0.28, cs + 0.28, co - 0.28, co + 0.28, g + EAVE + 2.68, g + EAVE + 3.0);
  cb.box(cw, FN, cs - 0.42, cs + 0.42, co - 0.42, co + 0.42, g + EAVE + 3.0, g + EAVE + 3.08);
  cb.geo(cw, new THREE.ConeGeometry(0.36, 0.4, 4, 1).rotateY(Math.PI / 4), FN, cs, co, g + EAVE + 3.28);
}

// ======================================================================= nº 121 (281266992)
function n121(cb: CB) {
  const ring: P[] = [S123, S121, [-128.1, -105.0], [-128.8, -107.5], [-133.8, -106.2], [-133.0, -103.6], [-135.6, -102.9], [-136.7, -102.6], [-138.8, -102.0], [-140.2, -107.2]];
  const { F, L } = front(S121, S123, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 3.0;
  const grey = paintMat('#7f8584', 0.75, 0), greyP = plasterMat('#878d8c');
  const wood = paintMat('#b9773a', 0.55, 0.05);
  cb.mass(white(), ccw(ring), g0 - 0.6, g + EAVE);
  // the two-storey back wing (seen over the roof)
  const back = behind(ring, F, 4.4);
  cb.mass(white(), back, g + EAVE - 0.1, g + 6.0);
  cb.mass(paintMat('#cdc8bd', 0.95, 0), back, g + 5.98, g + 6.0, false);
  strip(cb, grey, F, 0, L, 0.04, g - 0.3, g + 0.55, [[0.79, 1.71]]);                  // plinth
  cb.box(grey, F, 0, L, 0, 0.12, g + EAVE - 0.32, g + EAVE - 0.04);                    // eave band
  // the door: wide grey surround, honey-coloured boarded leaf
  door(cb, F, 1.25, g, 0.92, 2.1, { kind: 'glazed', leaf: '#b8773a', surround: greyP, sw: 0.3, depth: 0.08 });
  cb.box(paintMat('#c08245', 0.6, 0.02), F, 0.8, 1.7, 0.03, 0.05, g + 0.02, g + 2.06);         // the boarded leaf over it
  for (let k = 1; k < 6; k++) cb.box(paintMat('#8d5a2c', 0.6, 0), F, 0.8 + k * 0.15 - 0.007, 0.8 + k * 0.15 + 0.007, 0.05, 0.056, g + 0.08, g + 2.0);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#3b3d3f'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#e8e6e0'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('121', 64, 34); }), F, 1.25, 0.02, g + 2.62, 0.24, 0.12);
  // the window: grey surround carried down to the plinth, honey frame, boarded inner shutters behind the glass
  cb.box(greyP, F, 3.93 - 0.93, 3.93 + 0.93, 0, 0.045, g + 0.55, g + 0.8);
  cb.win(F, 3.93, g + 0.8, 1.27, 1.35, { frame: wood, glass: paintMat('#a96f3c', 0.7, 0), cols: 2, rows: 1, ft: 0.08, surround: greyP, sw: 0.3, sp: 0.04, sill: paintMat('#e9e8e3', 0.7, 0) });
  for (let k = 1; k < 8; k++) { const s = 3.93 - 0.63 + k * 0.158; cb.box(paintMat('#7f5129', 0.7, 0), F, s - 0.006, s + 0.006, 0.03, 0.035, g + 0.86, g + 2.1); }
  // roof and dormer
  longHip(cb, F, L, 4.4, g + EAVE - 0.02, 2.3, 0.8, 0.28, '#c4785b');
  beira(cb, F, 0, L, g + EAVE + 0.06);
  const ds = 2.48, dw = 1.7, dO = -0.22, dy = g + 2.95, dh = 2.0;
  cb.box(greyP, F, ds - dw / 2, ds + dw / 2, dO - 1.8, dO, dy, dy + dh);
  cb.box(grey, F, ds - dw / 2 - 0.02, ds - dw / 2 + 0.24, dO, dO + 0.04, dy, dy + dh);        // grey cheeks and head
  cb.box(grey, F, ds + dw / 2 - 0.24, ds + dw / 2 + 0.02, dO, dO + 0.04, dy, dy + dh);
  cb.box(grey, F, ds - dw / 2, ds + dw / 2, dO, dO + 0.04, dy + dh - 0.3, dy + dh);
  cb.box(grey, F, ds - dw / 2, ds + dw / 2, dO, dO + 0.04, dy, dy + 0.12);
  cb.win(F.sub(0, dO, 0), ds, dy + 0.3, 1.0, 1.15, { frame: wood, glass: glassMat('#4a5156'), cols: 2, rows: 1, ft: 0.06, reveal: dark() });
  cb.geo(tileMat('#c4785b'), hipRoof(dw + 0.1, 1.9, 0.55, 0.12), F, ds, dO - 0.9, dy + dh);
  beira(cb, F.sub(0, dO - 0.12, 0), ds - dw / 2 - 0.1, ds + dw / 2 + 0.1, dy + dh + 0.04);
}

// ======================================================================= nº 119 (281266993)
const parapet119 = lazy(() => textTex(1024, 128, (x) => {
  // 1 px = 1 cm over s 0..10.24, y 4.85 (bottom) .. 6.13 (top); orange (#df7a5d) trim on transparent
  x.clearRect(0, 0, 1024, 128);
  const Y = (y: number) => (6.13 - y) * 100, S = (s: number) => s * 100;
  x.strokeStyle = '#d9714f'; x.fillStyle = '#d9714f'; x.lineWidth = 6;
  const line = (s0: number, s1: number, y: number) => { x.beginPath(); x.moveTo(S(s0), Y(y)); x.lineTo(S(s1), Y(y)); x.stroke(); };
  // side parts: an outlined panel over a line
  for (const [a, b] of [[0.7, 2.72], [7.66, 9.6]]) { x.strokeRect(S(a), Y(5.52), S(b - a), 42); line(a - 0.15, b + 0.1, 4.98); }
  // centre: a line under the top, a line with roundels, the arc and the diamond medallion
  line(3.15, 7.25, 5.86); line(3.15, 4.75, 5.57); line(5.6, 7.25, 5.57);
  for (const s of [3.45, 6.95]) { x.beginPath(); x.arc(S(s), Y(5.57), 13, 0, Math.PI * 2); x.fill(); }
  x.lineWidth = 10; x.beginPath(); x.arc(S(5.16), Y(5.38), 40, 0.05 * Math.PI, 0.95 * Math.PI); x.stroke();
  x.lineWidth = 6; line(4.55, 4.8, 5.35); line(5.52, 5.78, 5.35);
  x.beginPath(); x.moveTo(S(5.16), Y(5.68)); x.lineTo(S(5.4), Y(5.44)); x.lineTo(S(5.16), Y(5.2)); x.lineTo(S(4.92), Y(5.44)); x.closePath(); x.fill();
  x.fillStyle = '#f1e7df'; x.beginPath(); x.arc(S(5.16), Y(5.44), 6, 0, Math.PI * 2); x.fill();
  // the side pilasters' sunk strips with a ring
  x.strokeStyle = '#d9714f'; x.lineWidth = 4;
  for (const s of [2.96, 7.43]) { x.strokeRect(S(s) - 7, Y(6.02), 14, 85); x.beginPath(); x.arc(S(s), Y(5.62), 7, 0, Math.PI * 2); x.stroke(); }
}));
/** The door's fanlight grille: cream-painted scrolls (transparent). */
const fanScroll = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(256, 112, (x) => {
  x.clearRect(0, 0, 256, 112); x.strokeStyle = '#e7e2d6'; x.lineWidth = 5; x.lineCap = 'round';
  x.strokeRect(4, 4, 248, 104);
  for (const e of [-1, 1]) {
    x.beginPath(); x.moveTo(128, 100); x.bezierCurveTo(128 + e * 30, 20, 128 + e * 90, 20, 128 + e * 100, 60); x.stroke();
    x.beginPath(); x.arc(128 + e * 84, 66, 16, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(128 + e * 20, 100); x.lineTo(128 + e * 60, 30); x.stroke();
    for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(128 + e * (30 + k * 18), 100); x.lineTo(128 + e * (70 + k * 12), 40 + k * 8); x.stroke(); }
  }
}), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));
/** An eared stone surround with a crown and keystone over a (segmental-)arched opening, and a corbelled sill. */
function stoneFrame(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, m: THREE.Material, sill: boolean) {
  const sw = 0.18;
  cb.box(m, F, s0 - sw, s0, 0, 0.06, y0, y1);
  cb.box(m, F, s1, s1 + sw, 0, 0.06, y0, y1);
  cb.box(m, F, s0 - sw - 0.05, s1 + sw + 0.05, 0, 0.08, y1, y1 + 0.32);                 // crown
  cb.box(m, F, s0 - sw - 0.1, s1 + sw + 0.1, 0, 0.11, y1 + 0.32, y1 + 0.4);
  const c = (s0 + s1) / 2;
  cb.box(m, F, s0, s1, 0, 0.008, y1 - 0.34, y1);                                        // the stone round the arched head
  cb.box(m, F, c - 0.11, c + 0.11, 0, 0.12, y1 - 0.08, y1 + 0.45);                     // keystone
  for (const e of [s0 - sw / 2, s1 + sw / 2]) cb.box(m, F, e - 0.06, e + 0.06, 0.06, 0.1, y1 + 0.08, y1 + 0.2);   // rosettes
  if (sill) {
    cb.box(m, F, s0 - sw - 0.08, s1 + sw + 0.08, 0, 0.12, y0 - 0.1, y0);
    for (const e of [s0 - 0.05, s1 + 0.05]) cb.box(m, F, e - 0.06, e + 0.06, 0, 0.08, y0 - 0.28, y0 - 0.1);
  }
}
/** A dark wooden window: arched head, top light, two leaves of small panes; optionally one leaf behind a louvred shutter. */
function archWin(cb: CB, F: Fr, s: number, y: number, w: number, h: number, shutter: boolean) {
  const fr = paintMat('#4f3324', 0.6, 0.05);
  const rise = 0.3, hr = h - rise, glass = glassMat('#3b3f40');
  cb.win(F, s, y, w, hr, { frame: fr, glass, cols: 2, rows: 3, ft: 0.07, reveal: dark() });
  segHead(cb, F, s, y + hr, w, rise, fr, glass);
  cb.box(fr, F, s - w / 2, s + w / 2, 0, 0.07, y + hr - 0.42, y + hr - 0.35);            // transom under the top light
  cb.box(paintMat('#ece6da', 0.9, 0), F, s - w / 2 + 0.08, s + w / 2 - 0.08, 0.01, 0.02, y + 0.2, y + hr - 0.5);   // lace curtains
  if (shutter) {
    cb.box(fr, F, s, s + w / 2 - 0.04, 0.03, 0.06, y + 0.04, y + hr - 0.42);
    for (let yy = y + 0.12; yy < y + hr - 0.47; yy += 0.07) cb.box(paintMat('#3d281c', 0.6, 0.05), F, s + 0.03, s + w / 2 - 0.07, 0.06, 0.075, yy, yy + 0.025);
  }
}
function n119(cb: CB) {
  const ring: P[] = [S121, S119, [-128.5, -94.2], [-132.9, -93.1], [-135.6, -102.9], [-133.0, -103.6], [-128.1, -105.0]];
  const { F, L } = front(S119, S121, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring);
  const CORN = 4.45, TOP = 5.75, TOPC = 6.05;
  const pink = plasterMat('#ec8f78'), stone = plasterMat('#ddd6c8'), stoneP = paintMat('#d9d2c3', 0.7, 0);
  const orange = paintMat('#df7656', 0.75, 0), w = white();
  cb.mass(w, ccw(ring), g0 - 0.6, g + CORN);
  cb.mass(paintMat('#cdc8bd', 0.95, 0), ccw(ring), g + CORN - 0.02, g + CORN, false);
  // plinth of stone slabs, the pink dado, quoin pilasters at both party lines
  const dH: [number, number] = [4.02, 5.24], wH: [number, number][] = [[0.88, 2.79], [6.375, 7.425], [8.665, 9.735]];
  strip(cb, stone, F, 0, L, 0.05, g - 0.3, g + 0.55, [dH]);
  for (let s = 0.9; s < L; s += 0.9) if (s < dH[0] - 0.2 || s > dH[1] + 0.2) cb.box(paintMat('#bfb7a8', 0.8, 0), F, s - 0.006, s + 0.006, 0.05, 0.055, g, g + 0.55);
  strip(cb, pink, F, 0, L, 0.035, g + 0.55, g + 1.3, [dH]);
  strip(cb, pink, F, 0, L, 0.035, g + 1.3, g + 2.75, [dH, ...wH]);
  for (const [a, b] of [[0, 0.5], [L - 0.5, L]]) {
    cb.box(stone, F, a, b, 0, 0.07, g, g + CORN - 0.05);
    for (let y = 0.55; y < CORN - 0.2; y += 0.42) cb.box(paintMat('#c3bcad', 0.8, 0), F, a, b, 0.07, 0.075, g + y, g + y + 0.012);
  }
  // the twin window (one surround, a pier between), the door, two single windows
  stoneFrame(cb, F, 0.88, 2.79, g + 1.4, g + 3.34, stoneP, true);
  cb.box(stoneP, F, 1.76, 1.96, 0, 0.06, g + 1.4, g + 3.34);
  archWin(cb, F, 1.32, g + 1.4, 0.88, 1.94, false);
  archWin(cb, F, 2.375, g + 1.4, 0.83, 1.94, true);
  for (const [s, ww] of [[6.9, 1.05], [9.2, 1.07]]) { stoneFrame(cb, F, s - ww / 2, s + ww / 2, g + 1.4, g + 3.34, stoneP, true); archWin(cb, F, s, g + 1.4, ww, 1.94, s > 8); }
  // the door: tall panelled pair with lattice-glazed upper panels, an iron fanlight, in a stone frame with a step
  stoneFrame(cb, F, 4.02, 5.24, g, g + 3.38, stoneP, false);
  door(cb, F, 4.63, g, 1.22, 2.84, { kind: 'double-panels', leaf: '#4a2f22', surround: null, wall: stoneP, sw: 0.0001, depth: 0.1, threshold: stoneP });
  const lattice = lazy(() => textTex(64, 192, (x) => { x.fillStyle = '#26292b'; x.fillRect(0, 0, 64, 192); x.strokeStyle = '#d9d6cf'; x.lineWidth = 2; for (let i = -192; i < 256; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 192, 192); x.stroke(); x.beginPath(); x.moveTo(i + 192, 0); x.lineTo(i, 192); x.stroke(); } }))();
  for (const s of [4.32, 4.94]) cb.plane(lattice, F, s, 0.065, g + 1.95, 0.24, 1.05);
  cb.box(glassMat('#2c3236'), F, 4.02, 5.24, 0.0, 0.02, g + 2.84, g + 3.38);
  cb.plane(fanScroll(), F, 4.63, 0.05, g + 3.1, 1.16, 0.5, { transparent: true });
  cb.box(paintMat('#4a2f22', 0.6, 0.05), F, 4.02, 5.24, 0, 0.06, g + 2.82, g + 2.9);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#4b4f52'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ece9e2'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('119', 64, 34); }), F, 5.75, 0.02, g + 3.25, 0.26, 0.13);
  // entablature: orange band, white moulded cornice; the parapet (raised centre) with its orange trim
  cb.box(orange, F, 0.5, L - 0.5, 0, 0.05, g + CORN - 0.12, g + CORN + 0.02);
  cb.box(w, F, 0, L, 0, 0.14, g + CORN + 0.02, g + CORN + 0.22);
  cb.box(w, F, -0.02, L, 0, 0.2, g + CORN + 0.22, g + CORN + 0.32);
  const P0 = g + CORN + 0.32;
  cb.box(w, F, 0, L, -0.2, 0.02, P0, g + TOP);
  cb.box(w, F, 3.05, 7.3, -0.2, 0.04, g + TOP, g + TOPC);
  cb.box(w, F, 0, L, -0.24, 0.07, g + TOP, g + TOP + 0.05);
  cb.box(w, F, 3.0, 7.35, -0.24, 0.08, g + TOPC, g + TOPC + 0.05);
  cb.plane(parapet119(), F, 5.12, 0.075, g + 5.49, 10.24, 1.28, { transparent: true });
  // pilasters on the parapet with orange capitals under them and orange caps on top; the corner capitals and crosses
  for (const s of [2.95, 7.43]) {
    cb.box(w, F, s - 0.15, s + 0.15, -0.2, 0.06, P0, g + TOPC + 0.1);
    cb.box(orange, F, s - 0.2, s + 0.2, 0, 0.12, g + CORN - 0.3, g + CORN + 0.02);
    cb.box(orange, F, s - 0.13, s + 0.13, 0, 0.09, g + CORN - 0.45, g + CORN - 0.3);
    cb.box(orange, F, s - 0.17, s + 0.17, -0.22, 0.09, g + TOPC + 0.1, g + TOPC + 0.24);
  }
  for (const [a, b] of [[0, 0.55], [L - 0.55, L]]) {
    cb.box(orange, F, a, b, 0, 0.14, g + CORN - 0.35, g + CORN + 0.02);
    const c = (a + b) / 2;
    cb.box(w, F, a, b, -0.2, 0.08, P0, g + TOP + 0.05);
    cb.box(orange, F, c - 0.06, c + 0.06, 0.08, 0.11, g + 5.05, g + 5.55);
    cb.box(orange, F, c - 0.17, c + 0.17, 0.08, 0.11, g + 5.25, g + 5.36);
  }
  // roof behind the parapet
  rangeRoof(cb, F, L, 5.4, g + CORN - 0.02, 1.5, 0, '#b8735a');
}

// ======================================================================= nº 117 (281266994)
function n117(cb: CB) {
  const ring: P[] = [S119, S117, [-127.2, -89.3], [-128.5, -94.2]];
  const { F, L } = front(S117, S119, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 3.2;
  const grey = paintMat('#646a68', 0.75, 0), granite = plasterMat('#c2baa8');
  cb.mass(white(), ccw(ring), g0 - 0.6, g + EAVE);
  strip(cb, grey, F, 0, L, 0.04, g - 0.3, g + 0.75, [[0.91, 1.91]]);
  cb.box(grey, F, 0, L, 0, 0.12, g + EAVE - 0.28, g + EAVE - 0.02);
  // white aluminium glazed door with a two-light fanlight, granite surround
  door(cb, F, 1.41, g, 1.0, 2.62, { kind: 'glazed', leaf: '#e6e6e1', surround: granite, sw: 0.22, depth: 0.1, fanlight: 0.24 });
  const bar = paintMat('#e6e6e1', 0.45, 0.4);
  cb.box(bar, F, 1.39, 1.43, 0.02, 0.05, g + 0.5, g + 2.38);                         // sidelight bar and grid of the leaf
  for (const y of [1.0, 1.45, 1.9]) cb.box(bar, F, 0.98, 1.84, 0.02, 0.05, g + y, g + y + 0.035);
  cb.box(bar, F, 1.39, 1.43, 0.02, 0.05, g + 2.38, g + 2.62);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#3e4143'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ece9e2'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('117', 64, 34); }), F, 1.41, 0.02, g + 2.98, 0.24, 0.12);
  for (const [y, h] of [[2.28, 0.26], [1.82, 0.3]]) cb.box(paintMat('#efefec', 0.6, 0), F, 0.18, 0.62, 0, 0.02, g + y, g + y + h);   // the two plaques
  // the window: roller shutter right down, its white box at the head, in a granite surround
  cb.win(F, 3.86, g + 1.36, 0.92, 1.28, { frame: paintMat('#efefec', 0.5, 0.1), glass: glassMat('#2d3337'), cols: 1, rows: 1, surround: granite, sw: 0.22, sp: 0.04, blind: paintMat('#ecebe7', 0.6, 0.05), blindFrac: 0.999 });
  cb.box(paintMat('#efefec', 0.5, 0.1), F, 3.4, 4.32, 0, 0.12, g + 2.46, g + 2.64);
  longHip(cb, F, L, 5.4, g + EAVE - 0.02, 2.2, 1.2, 0.28, '#cf896b');
  beira(cb, F, 0, L, g + EAVE + 0.06, '#cf896b');
}

// ======================================================================= nº 115 (281266995)
const tilesTex = lazy(() => textTex(240, 240, (x) => {
  // 1.2 m square: 8 x 8 tiles of 15 cm; blue tiles in stepped diagonal bands, shaded dark at one edge
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const k = (i + j) % 4, X = i * 30, Y = j * 30;
    if (k < 2) {
      const gr = x.createLinearGradient(X, Y, X + 30, Y + 30);
      gr.addColorStop(0, k === 0 ? '#3d5fb0' : '#7f98cf'); gr.addColorStop(1, k === 0 ? '#9fb2dc' : '#c9d4ec');
      x.fillStyle = gr;
    } else x.fillStyle = '#f2f2ee';
    x.fillRect(X, Y, 30, 30);
  }
  x.fillStyle = 'rgba(160,160,160,0.6)'; for (let i = 0; i <= 8; i++) { x.fillRect(i * 30 - 1, 0, 1, 240); x.fillRect(0, i * 30 - 1, 240, 1); }
}));
const marbleTex = lazy(() => textTex(256, 128, (x) => {
  const r = rng(11); x.fillStyle = '#9ea4a8'; x.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 40; k++) { const v = 120 + r() * 110; x.strokeStyle = `rgba(${v},${v + 3},${v + 6},0.6)`; x.lineWidth = 1 + r() * 3; x.beginPath(); const x0 = r() * 256; x.moveTo(x0, 0); x.bezierCurveTo(x0 + 40 - r() * 80, 40, x0 + 40 - r() * 80, 90, x0 + 50 - r() * 100, 128); x.stroke(); }
  x.fillStyle = 'rgba(70,74,78,0.5)'; x.fillRect(127, 0, 2, 128);
}));
const railTex = lazy(() => textTex(512, 64, (x) => { x.clearRect(0, 0, 512, 64); x.fillStyle = '#d8dadb'; for (let i = 4; i < 512; i += 16) x.fillRect(i, 0, 3, 64); x.fillStyle = '#26282a'; x.fillRect(0, 30, 512, 4); }));
function n115(cb: CB) {
  const ring: P[] = [S115, [-126.3, -83.6], [-129.5, -82.7], [-131.0, -88.3], [-127.2, -89.3], S117];
  const { F, L } = front(S115, S117, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), TOPH = 9.1;
  const blue = paintMat('#2f5fbf', 0.5, 0.05), alu = paintMat('#d4d6d7', 0.35, 0.5), w = white();
  cb.mass(w, ccw(ring), g0 - 0.6, g + TOPH);
  cb.mass(paintMat('#cdc8bd', 0.95, 0), ccw(ring), g + TOPH - 0.02, g + TOPH, false);
  // ground floor: grey marble plinth, the tiles to the balcony
  const dH: [number, number] = [0.31, 1.15], wH: [number, number] = [2.51, 4.45], TU = 1.76;   // 8 tiles of 22 cm
  texStrip(cb, marbleTex(), 2.4, F, 0, L, 0.05, g - 0.3, g + 0.65, g - 0.3, [dH]);
  texStrip(cb, tilesTex(), TU, F, 0, L, 0.03, g + 0.65, g + 0.85, g, [dH], 0.3);
  texStrip(cb, tilesTex(), TU, F, 0, L, 0.03, g + 0.85, g + 2.1, g, [dH, wH], 0.3);
  texStrip(cb, tilesTex(), TU, F, 0, L, 0.03, g + 2.1, g + 2.2, g, [wH], 0.3);
  texStrip(cb, tilesTex(), TU, F, 0, L, 0.03, g + 2.2, g + 2.95, g, [], 0.3);
  // door: narrow aluminium, glazed head with brown slats inside, solid foot
  door(cb, F, 0.73, g, 0.72, 2.1, { kind: 'glazed', leaf: '#d2d3d3', surround: paintMat('#8f9496', 0.5, 0.1), sw: 0.06, depth: 0.06 });
  for (let k = 0; k < 4; k++) cb.box(paintMat('#6e4a31', 0.7, 0), F, 0.47 + k * 0.155, 0.47 + k * 0.155 + 0.1, 0.012, 0.018, g + 1.2, g + 1.95);
  cb.box(paintMat('#e2d6a6', 0.6, 0), F, 1.32, 1.6, 0.03, 0.15, g + 1.42, g + 1.72);   // letterbox
  cb.win(F, 3.48, g + 0.85, 1.86, 1.35, { frame: alu, glass: paintMat('#e9e7e1', 0.9, 0), cols: 2, rows: 1, ft: 0.06, surround: paintMat('#9a9fa1', 0.5, 0.2), sw: 0.04, sp: 0.06 });
  // the balcony: slab with a blue fascia, solid tiled front and sides, thin railing on top
  const D = 0.85, yb = g + 2.95;
  cb.box(w, F, 0, L, 0, D, yb, yb + 0.2);
  cb.solid(F, 0, L, 0, D, yb, yb + 1.5);
  cb.box(blue, F, 0, L, D - 0.01, D + 0.025, yb, yb + 0.1);
  cb.box(blue, F, 0, L, 0, D + 0.025, yb - 0.015, yb);
  const tl = rep(tilesTex(), L / TU, 0.75 / TU, 0.3);
  cb.box(tl, F, 0, L, D - 0.12, D - 0.02, yb + 0.2, yb + 0.95);
  for (const [a, b] of [[0.0, 0.1], [L - 0.1, L]]) cb.box(tl, F, a, b, 0, D - 0.02, yb + 0.2, yb + 0.95);
  cb.box(w, F, 0, L, D - 0.14, D - 0.0, yb + 0.95, yb + 0.99);
  const rail = new THREE.MeshStandardMaterial({ map: railTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5 });
  cb.plane(rail, F, L / 2, D - 0.07, yb + 1.22, L, 0.46);
  cb.box(paintMat('#1f2123', 0.5, 0.5), F, 0, L, D - 0.1, D - 0.04, yb + 1.45, yb + 1.5);
  for (const s of [0.05, L / 2, L - 0.05]) cb.box(paintMat('#1f2123', 0.5, 0.5), F, s - 0.02, s + 0.02, D - 0.09, D - 0.05, yb + 0.99, yb + 1.47);
  // first floor: the big window (pink curtains), two slit windows, a little ceramic lantern
  cb.win(F, 3.37, g + 4.15, 1.77, 1.45, { frame: paintMat('#f1f1ee', 0.4, 0.2), glass: glassMat('#8c4a66'), cols: 2, rows: 1, ft: 0.06, surround: paintMat('#b9bcbd', 0.5, 0.2), sw: 0.05, sp: 0.04 });
  for (const s of [0.77, 1.07]) cb.win(F, s, g + 4.6, 0.14, 0.5, { frame: paintMat('#9a9d9e', 0.5, 0.2), glass: glassMat('#25292c'), cols: 1, rows: 1, ft: 0.03 });
  cb.box(paintMat('#ece9e2', 0.6, 0), F, 4.68, 4.84, 0, 0.12, g + 5.45, g + 5.78);
  // the overhang with its blue fascia, the top floor's small window
  const yo = g + 6.0;
  cb.box(w, F, 0, L, 0, D, yo, yo + 0.32);
  cb.box(blue, F, 0, L, D - 0.02, D + 0.02, yo + 0.04, yo + 0.32);
  cb.box(blue, F, 0, L, 0, D + 0.02, yo + 0.32, yo + 0.36);
  cb.win(F, 1.25, g + 6.55, 0.62, 0.9, { frame: paintMat('#a7aaab', 0.5, 0.2), glass: glassMat('#2a3035'), cols: 1, rows: 1, ft: 0.05, reveal: dark() });
  cb.box(w, F, -0.02, L, -0.1, 0.06, g + TOPH - 0.25, g + TOPH + 0.05);
}

// ======================================================================= nº 113 (281266996)
const balRail = lazy(() => textTex(512, 128, (x) => {
  // iron balustrade: bars with a loop near the top, top and bottom rails, a running ring frieze
  x.clearRect(0, 0, 512, 128); x.strokeStyle = '#1e2022'; x.fillStyle = '#1e2022'; x.lineCap = 'round';
  x.fillRect(0, 2, 512, 7); x.fillRect(0, 118, 512, 7);
  x.lineWidth = 3; for (let i = 8; i < 512; i += 21) { x.beginPath(); x.moveTo(i, 8); x.lineTo(i, 120); x.stroke(); }
  x.lineWidth = 2.5; for (let i = 18; i < 512; i += 21) { x.beginPath(); x.arc(i, 26, 9, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(i, 104, 6, 0, Math.PI * 2); x.stroke(); }
}));
const ironDoorPanel = lazy(() => textTex(96, 256, (x) => {
  x.fillStyle = '#2b2d30'; x.fillRect(0, 0, 96, 256); x.strokeStyle = '#c94a3c'; x.lineWidth = 4; x.lineCap = 'round';
  x.strokeRect(6, 6, 84, 244);
  x.beginPath(); x.moveTo(48, 240); x.lineTo(48, 30); x.stroke();
  for (const y of [60, 120, 180]) for (const e of [-1, 1]) { x.beginPath(); x.moveTo(48, y + 40); x.bezierCurveTo(48 + e * 40, y + 30, 48 + e * 40, y - 10, 48 + e * 12, y - 20); x.stroke(); }
  x.beginPath(); x.arc(48, 24, 12, 0, Math.PI * 2); x.stroke();
}));
const urnGeo = lazy(() => new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.14, 0.05], [0.07, 0.08], [0.06, 0.14], [0.13, 0.22], [0.15, 0.3], [0.13, 0.38], [0.07, 0.44], [0.05, 0.5], [0.025, 0.56], [0, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 12));
function n113(cb: CB) {
  const ring: P[] = [S113, S115, [-126.3, -83.6], [-123.6, -73.8]];
  const { F, L } = front(S113, S115, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring);
  const pink = plasterMat('#f6d0ca'), pil = plasterMat('#d3d8dc'), ochre = paintMat('#d2b06f', 0.75, 0), w = white();
  const ENT = 4.29, CORN = 4.97;
  cb.mass(pink, ccw(ring), g0 - 0.6, g + ENT);
  cb.mass(w, ccw(ring), g + ENT, g + CORN);
  strip(cb, paintMat('#dedcd6', 0.8, 0), F, 0, L, 0.05, g - 0.3, g + 0.75, [[5.54, 7.42]]);           // plinth
  strip(cb, paintMat('#c9ccce', 0.7, 0), F, 0, L, 0.08, g + 0.73, g + 0.77, [[5.54, 7.42]]);
  // grey pilasters with fluting
  for (const [a, b] of [[0, 0.44], [2.13, 2.44], [7.53, 8.02], [L - 0.44, L]]) {
    cb.box(pil, F, a, b, 0, 0.07, g + 0.75, g + ENT);
    for (const f of [0.3, 0.7]) { const s = a + (b - a) * f; cb.box(paintMat('#b9c0c6', 0.8, 0), F, s - 0.012, s + 0.012, 0.07, 0.074, g + 0.9, g + ENT - 0.15); }
  }
  // arched windows: white frames, a fanlight, in ochre eared surrounds
  const wf = paintMat('#f4f4f1', 0.45, 0.1);
  for (const [s, ww] of [[1.03, 0.95], [3.57, 1.18], [9.2, 0.95]]) {
    const gl = glassMat('#3c4448'), top = g + 2.6;
    cb.win(F, s, g + 1.18, ww, top - g - 1.18, { frame: wf, glass: gl, cols: 2, rows: 3, ft: 0.07, sill: ochre, reveal: dark() });
    for (const e of [-1, 1]) cb.box(ochre, F, s + e * (ww / 2 + 0.075) - 0.075, s + e * (ww / 2 + 0.075) + 0.075, 0, 0.05, g + 1.18, top);
    segHead(cb, F, s, top, ww, 0.33, wf, gl, ochre, 0.15, 0.05);
    cb.box(wf, F, s - ww / 2, s + ww / 2, 0, 0.07, top - 0.08, top);
    cb.box(paintMat('#e8e4dc', 0.9, 0), F, s - ww / 2 + 0.08, s + ww / 2 - 0.08, 0.01, 0.02, g + 1.3, top - 0.12);
    cb.box(ochre, F, s - ww / 2 - 0.22, s + ww / 2 + 0.22, 0, 0.08, g + 1.08, g + 1.18);
  }
  // the red double door: iron-glazed upper panels, a segmental head, ochre surround and step
  door(cb, F, 6.48, g + 0.12, 1.48, 2.8, { kind: 'double-panels', leaf: '#bb3a2e', surround: ochre, sw: 0.2, depth: 0.12, threshold: paintMat('#d9d4c8', 0.8, 0) });
  for (const s of [6.12, 6.84]) cb.plane(ironDoorPanel(), F, s, 0.07, g + 2.05, 0.3, 0.95);
  segHead(cb, F, 6.48, g + 2.92, 1.48, 0.24, paintMat('#9e2f26', 0.6, 0.05), paintMat('#bb3a2e', 0.6, 0.05), ochre, 0.2, 0.12);
  cb.box(paintMat('#ece9e2', 0.6, 0), F, 7.15, 7.42, 0.02, 0.04, g + 1.95, g + 2.12);   // the 'AL' plate
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#3e4143'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ece9e2'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('113', 64, 34); }), F, 7.42, 0.02, g + 3.0, 0.26, 0.13);
  // entablature, cornice, the balustrade between pedestals with urns
  cb.box(w, F, 0, L, 0, 0.06, g + ENT, g + 4.84);
  cb.box(paintMat('#e9e8e4', 0.7, 0), F, 0, L, 0.06, 0.1, g + 4.5, g + 4.56);
  cb.box(w, F, 0, L, 0, 0.18, g + 4.78, g + 4.86);
  cb.box(w, F, 0, L, 0, 0.24, g + 4.86, g + CORN);
  const rail = new THREE.MeshStandardMaterial({ map: balRail(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.5 });
  cb.box(w, F, 0, L, -0.25, 0.08, g + CORN, g + 5.32);                               // solid base of the balustrade
  const peds: [number, number][] = [[0, 0.5], [2.05, 2.52], [7.5, 8.05], [L - 0.5, L]];
  for (const [a, b] of peds) {
    cb.box(w, F, a, b, -0.3, 0.1, g + 5.32, g + 5.92);
    cb.box(w, F, a - 0.03, b + 0.03, -0.33, 0.13, g + 5.92, g + 6.0);
    cb.geo(paintMat('#d9d3c4', 0.7, 0), urnGeo(), F, (a + b) / 2, -0.1, g + 6.0);
  }
  for (let i = 0; i < peds.length - 1; i++) { const a = peds[i][1], b = peds[i + 1][0]; cb.plane(rail, F, (a + b) / 2, -0.05, g + 5.6, b - a, 0.56); cb.box(paintMat('#1e2022', 0.5, 0.5), F, a, b, -0.09, -0.01, g + 5.86, g + 5.9); }
  cb.solid(F, 0, L, -0.3, 0.1, g + CORN, g + 6.0);
  // roof behind the balustrade, the mirante on it
  rangeRoof(cb, F, L, 6.0, g + CORN - 0.02, 2.0, 0, '#b37a62');
  const m0 = 3.85, m1 = 5.35, o0 = -1.3, o1 = -2.9, my = g + CORN + 0.3, mt = g + 7.05;
  cb.box(w, F, m0, m1, o1, o0, my, mt);
  const green = paintMat('#28463a', 0.6, 0.05);
  cb.win(F.sub(0, o0, 0), (m0 + m1) / 2, my + 0.35, 0.8, 1.3, { frame: wf, glass: glassMat('#3d5f9a'), cols: 2, rows: 3, ft: 0.05, surround: green, sw: 0.08, sp: 0.04 });
  cb.box(green, F, m0 - 0.05, m1 + 0.05, o1 - 0.05, o0 + 0.05, mt - 0.14, mt);
  cb.box(w, F, m0 - 0.1, m1 + 0.1, o1 - 0.1, o0 + 0.1, mt, mt + 0.06);
  cb.geo(paintMat('#2d4a3d', 0.7, 0.05), hipRoof(m1 - m0 + 0.1, o0 - o1 + 0.1, 0.5, 0.1), F, (m0 + m1) / 2, (o0 + o1) / 2, mt + 0.06);
}

// ======================================================================= nº 111 (281266997)
function n111(cb: CB) {
  const ring: P[] = [S111, S113, [-123.6, -73.8], [-127.6, -72.7], [-126.5, -68.7]];
  const { F, L } = front(S111, S113, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 3.25;
  const grey = paintMat('#5d6261', 0.75, 0), granite = plasterMat('#b9b1a1'), w = white();
  cb.mass(w, ccw(ring), g0 - 0.6, g + EAVE);
  const back = behind(ring, F, 4.4);
  cb.mass(w, back, g + EAVE - 0.1, g + 5.0);
  cb.mass(paintMat('#cdc8bd', 0.95, 0), back, g + 4.98, g + 5.0, false);
  strip(cb, grey, F, 0, L, 0.04, g - 0.3, g + 0.6, [[2.545, 3.495]]);
  cb.box(paintMat('#6f7473', 0.75, 0), F, 0, L, 0, 0.12, g + EAVE - 0.3, g + EAVE - 0.03);
  // honey-wood double door, iron grilles in its glazed upper panels, granite surround with an ochre lintel
  door(cb, F, 3.02, g, 0.95, 2.35, { kind: 'double-panels', leaf: '#b98146', surround: granite, sw: 0.24, depth: 0.12 });
  for (const s of [2.8, 3.25]) { cb.box(glassMat('#2b3136'), F, s - 0.13, s + 0.13, 0.055, 0.06, g + 1.35, g + 2.15); cb.plane(ironScroll(), F, s, 0.065, g + 1.75, 0.26, 0.8, { transparent: true }); }
  cb.box(paintMat('#c9a467', 0.75, 0), F, 3.02 - 0.72, 3.02 + 0.72, 0, 0.15, g + 2.35, g + 2.6);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#3e4143'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ece9e2'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('111', 64, 34); }), F, 3.9, 0.02, g + 2.55, 0.24, 0.12);
  longHip(cb, F, L, 4.4, g + EAVE - 0.02, 2.4, 0.7, 0.28, '#cf8a68');
  beira(cb, F, 0, L, g + EAVE + 0.06, '#cf8a68');
  // the dormer: white cheeks, grey head band, wooden window, little hip roof
  const ds = 2.15, dw = 1.5, dO = -0.6, dy = g + EAVE, dh = 1.65;
  cb.box(w, F, ds - dw / 2, ds + dw / 2, dO - 1.7, dO, dy, dy + dh);
  cb.box(paintMat('#6f7473', 0.75, 0), F, ds - dw / 2, ds + dw / 2, dO, dO + 0.05, dy + dh - 0.22, dy + dh);
  cb.win(F.sub(0, dO, 0), ds, dy + 0.4, 0.66, 0.9, { frame: paintMat('#b3773e', 0.55, 0.05), glass: glassMat('#4a5156'), cols: 1, rows: 1, ft: 0.06, surround: plasterMat('#d6d8d6'), sw: 0.08, sp: 0.03 });
  cb.geo(tileMat('#cf8a68'), hipRoof(dw + 0.1, 1.8, 0.55, 0.14), F, ds, dO - 0.85, dy + dh);
  beira(cb, F.sub(0, dO - 0.14, 0), ds - dw / 2 - 0.12, ds + dw / 2 + 0.12, dy + dh + 0.04, '#cf8a68');
}

// ======================================================================= nº 109 (279790498 + 281357997) and 279790497
const peelTex = lazy(() => textTex(2048, 384, (x) => {
  // derelict render: ochre flecks where it has peeled, grey streaks, faded blue at the foot (transparent elsewhere)
  x.clearRect(0, 0, 2048, 384); x.scale(2, 2); const r = rng(23);
  for (let k = 0; k < 520; k++) {
    const big = r() < 0.08, cx = r() * 1024, cy = 15 + r() * 160, rx = big ? 5 + r() * 9 : 0.8 + r() * 3, ry = big ? 3 + r() * 6 : 0.6 + r() * 2;
    x.fillStyle = r() < 0.7 ? `rgba(${208 + r() * 20},${168 + r() * 25},${110 + r() * 25},0.95)` : 'rgba(176,170,156,0.9)';
    x.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.6) { const q = 0.6 + r() * 0.6; x.lineTo(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); } x.closePath(); x.fill();
  }
  for (let k = 0; k < 10; k++) { const cx = r() * 1024; x.fillStyle = 'rgba(110,108,102,0.7)'; x.fillRect(cx, 40 + r() * 60, 0.8, 20 + r() * 50); }
  for (let k = 0; k < 140; k++) { const cx = r() * 1024; x.fillStyle = `rgba(${140 + r() * 40},${160 + r() * 25},${185 + r() * 25},0.95)`; x.fillRect(cx, 170 + r() * 10, 2 + r() * 12, 4 + r() * 14); }
}));
/** The peeling-render overlay over a wall, in pieces between the openings (never over a door or a window). */
function peel(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, holes: [number, number][] = []) {
  let a = s0;
  const put = (p: number, q: number) => { if (q - p > 0.3) cb.plane(peelTex(), F, (p + q) / 2, 0.025, (y0 + y1) / 2, q - p, y1 - y0, { transparent: true }); };
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { put(a, h0); a = Math.max(a, h1); }
  put(a, s1);
}
function n109(cb: CB) {
  const ring: P[] = [[-133.2, -66.8], [-128.3, -68.2], [-126.5, -68.7], S111, SE109, SW109];
  const { F: FC, L: LC } = front(SE109, S111, ring);          // Cândido face, s from the corner north
  const { F: FS, L: LS } = front(SW109, SE109, ring);         // Frederico Ramirez face, s from the west end to the corner
  const g = Math.min(groundAt(cb, FS, LS), groundAt(cb, FC, LC)), g0 = cb.base(ring), EAVE = 3.3;
  const wall = plasterMat('#efeadf'), upper = plasterMat('#d9d2c0'), grey = paintMat('#9b978d', 0.85, 0);
  const stoneF = plasterMat('#cdc6b6');
  cb.mass(wall, ccw(ring), g0 - 0.6, g + EAVE);
  cb.mass(paintMat('#bdb4a3', 0.95, 0), ccw(ring), g + EAVE - 0.02, g + EAVE, false);
  // the set-back upper storey over the east part (LiDAR ~5.4 m there)
  let up = clip(ring, FS.W(0, 0), [FS.nx, FS.nz], 0.6);
  up = clip(up, FC.W(0, 0), [FC.nx, FC.nz], 0.5);
  up = clip(up, FS.W(LS - 10.5, 0), [-FS.tx, -FS.tz], 0);
  const UE = 4.0, UR = 5.9, sa = LS - 10.5, sb = LS - 0.5, sr = LS - 5.5, Dp = 6.65;
  cb.mass(upper, ccw(up), g + EAVE - 0.1, g + UE);
  // its roof: a gable, the ridge running back from the street, the gable ends facing south and north
  const ut = tileMat('#ad8a74');
  for (const [o0, o1] of [[-0.6, -Dp]]) {
    quad(cb, upper, FS, [[sa, o0, g + UE], [sb, o0, g + UE], [sr, o0, g + UR]]);
    quad(cb, upper, FS, [[sa, o1, g + UE], [sb, o1, g + UE], [sr, o1, g + UR]]);
    quad(cb, ut, FS, [[sb + 0.25, o0 + 0.2, g + UE - 0.07], [sb + 0.25, o1, g + UE - 0.07], [sr, o1, g + UR + 0.05], [sr, o0 + 0.2, g + UR + 0.05]]);
    quad(cb, ut, FS, [[sa - 0.25, o0 + 0.2, g + UE - 0.07], [sa - 0.25, o1, g + UE - 0.07], [sr, o1, g + UR + 0.05], [sr, o0 + 0.2, g + UR + 0.05]]);
  }
  const FU = FS.sub(0, -0.6, 0);
  for (const d of [3.25, 7.0]) cb.win(FU, LS - d, g + 4.05, 0.6, 0.8, { frame: paintMat('#8c877c', 0.7, 0), glass: glassMat('#202325'), cols: 1, rows: 1, ft: 0.05, surround: stoneF, sw: 0.1, sp: 0.03 });
  // eaves: grey band, the telha row, a tiled strip up to the upper wall; west of it a tiled lean-to
  for (const [F, L] of [[FS, LS], [FC, LC]] as [Fr, number][]) {
    cb.box(grey, F, 0, L, 0, 0.12, g + EAVE - 0.3, g + EAVE - 0.05);
    beira(cb, F, 0, L, g + EAVE + 0.04, '#b9876c');
    cb.box(paintMat('#c3d0d8', 0.9, 0), F, 0, L, 0, 0.02, g - 0.3, g + 0.4);            // faded blue plinth
    const holes: [number, number][] = F === FS ? [[LS - 4.35, LS - 2.45], [LS - 9.15, LS - 7.85], [LS - 12.75, LS - 11.85], [LS - 15.45, LS - 14.55]] : [];
    peel(cb, F, 0, L, g + 0.1, g + EAVE - 0.3, holes);
  }
  slab(cb, tileMat('#b9876c'), FS, LS - 10.5, LS - 0.5, 0.1, g + EAVE + 0.04, -0.6, g + EAVE + 0.4);
  slab(cb, tileMat('#b9876c'), FC, 0.5, LC, 0.1, g + EAVE + 0.04, -0.5, g + EAVE + 0.36);
  rangeRoof(cb, FS, LS - 10.5, 5.4, g + EAVE - 0.02, 1.0, 0.28, '#b9876c');
  // Frederico Ramirez face, measured from the corner (d): the shop window, the barred window, two doors
  const s = (d: number) => LS - d;
  cb.win(FS, s(3.4), g + 0.95, 1.3, 1.6, { frame: paintMat('#3a3027', 0.6, 0.05), glass: glassMat('#3a4246'), cols: 1, rows: 1, ft: 0.06, surround: stoneF, sw: 0.24, sp: 0.04, reveal: dark() });
  cb.win(FS, s(8.5), g + 1.0, 0.8, 1.5, { frame: paintMat('#8a8579', 0.7, 0), glass: glassMat('#2c3a30'), cols: 1, rows: 1, ft: 0.05, surround: stoneF, sw: 0.2, sp: 0.04, reveal: dark() });
  for (let k = 1; k < 5; k++) cb.box(paintMat('#2d2f30', 0.5, 0.5), FS, s(8.5) - 0.4 + k * 0.16 - 0.008, s(8.5) - 0.4 + k * 0.16 + 0.008, 0.035, 0.05, g + 1.0, g + 2.5);
  door(cb, FS, s(12.3), g, 0.8, 2.1, { kind: 'shutter', leaf: '#a9a69b', surround: null, wall, sw: 0.0001, depth: 0.08 });
  door(cb, FS, s(15.0), g, 0.8, 2.1, { kind: 'panels', leaf: '#8f8b80', surround: null, wall, sw: 0.0001, depth: 0.08 });
}
function n97(cb: CB) {
  const ring: P[] = [[-133.2, -66.8], SW109, SW97, [-138.5, -65.4]];
  const { F, L } = front(SW97, SW109, ring);                  // Frederico Ramirez face, s from the José Guimarães corner
  const { F: FW, L: LW } = front([-138.5, -65.4], SW97, ring);  // José Guimarães face
  const g = Math.min(groundAt(cb, F, L), groundAt(cb, FW, LW)), g0 = cb.base(ring), H = 3.85;
  const wall = plasterMat('#ece7dc'), stone = paintMat('#a9aaa6', 0.85, 0), cope = plasterMat('#d6d2c6');
  cb.mass(wall, ccw(ring), g0 - 0.6, g + H);
  cb.mass(paintMat('#a8a397', 0.95, 0), ccw(ring), g + 3.45, g + 3.47, false);
  for (const [Fx, Lx] of [[F, L], [FW, LW]] as [Fr, number][]) {
    cb.box(stone, Fx, 0, Lx, 0, 0.04, g - 0.3, g + 0.5);
    cb.box(cope, Fx, -0.04, Lx, -0.2, 0.08, g + H - 0.15, g + H + 0.05);
    peel(cb, Fx, 0, Lx, g + 0.1, g + 3.6, Fx === F ? [[0.4, 2.55]] : []);
  }
  // the barred garage door near the corner: a grid over glass, a sheet-steel lower panel, a barred wicket
  const d0 = 0.55, d1 = 2.4, dh = 2.35;
  for (const [a, b] of [[d0 - 0.1, d0], [d1, d1 + 0.1]]) cb.box(paintMat('#d7d3c9', 0.8, 0), F, a, b, 0, 0.09, g, g + dh + 0.1);
  cb.box(paintMat('#d7d3c9', 0.8, 0), F, d0 - 0.1, d1 + 0.1, 0, 0.09, g + dh, g + dh + 0.1);
  cb.box(paintMat('#2a2c2e', 0.9, 0), F, d0, d1, 0, 0.012, g, g + dh);
  cb.box(paintMat('#c8c7c1', 0.5, 0.4), F, d0, d0 + 1.25, 0.012, 0.03, g, g + 0.95);
  const bars = paintMat('#2f3133', 0.5, 0.5);
  for (let x = d0 + 0.05; x <= d1 - 0.04; x += 0.115) cb.box(bars, F, x - 0.012, x + 0.012, 0.03, 0.055, g + 0.95, g + dh);
  for (const y of [0.95, 1.5, 2.0, dh - 0.03]) cb.box(bars, F, d0, d1, 0.03, 0.055, g + y - 0.02, g + y + 0.02);
  for (let x = d0 + 1.33; x <= d1 - 0.04; x += 0.115) cb.box(bars, F, x - 0.012, x + 0.012, 0.03, 0.055, g, g + 0.95);
  cb.box(bars, F, d0 + 1.25, d0 + 1.29, 0.03, 0.055, g, g + 0.95);
}

const mod: RefModule = {
  name: 'c3-candido-1',
  ids: [281266984, 281266992, 281266993, 281266994, 281266995, 281266996, 281266997, 279790498, 281357997, 279790497],
  build: (cb) => { n123(cb); n121(cb); n119(cb); n117(cb); n115(cb); n113(cb); n111(cb); n109(cb); n97(cb); },
};
export default mod;

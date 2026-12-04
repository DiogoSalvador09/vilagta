// Rua Dr. José Guimarães, the street behind round 1's block (b_c3_candido_1.ts): its whole east side, nº 2 up to nº
// 14 at the corner of the street north of nº 123, and nº 9 and 11 across from nº 10-12; from Diogo's photos (Street View
// 2026-05) on the LiDAR-registered outlines (align.json). East-side fronts face west and s runs north -> south (left
// -> right in the photos); west-side fronts face east and s runs south -> north (again left -> right).
//  - nº 14 (281266998): narrow white two-storey on the corner: a small wood window and a brown glazed double door in a
//    raised white surround, a moulded string course, a French window with a roller shutter and iron railing over the
//    door, telha eave and hip roof; an ochre pilaster strip at nº 12.
//  - nº 12 (281266985): ground floor in dark maroon relief tiles over a grey marble plinth, a wide aluminium window,
//    a narrow white glazed door, a green letterbox; a full-width balcony with a wood-lined soffit, a front of dark
//    violet tiles, a bronze railing with flower boxes; the cream upper floor with brown louvred shutters; tiled roof.
//  - nº 10 (281266986): long white single storey: maroon plinth, a maroon band under the coping, a maroon corner
//    strip at nº 12; brown louvred shutters, a door behind a brown iron grille; a potted shrub by the door.
//  - nº 8 (281266987): small white house, pale plinth, a white door in a granite surround, telha eave, tiled roof.
//  - nº 6 (281266988): three storeys; blue-and-white stepped tiles over a grey marble plinth, an aluminium door and a
//    shuttered window, a balcony with a blue edge, a tiled front and a white railing with a blue handrail.
//  - nº 4 (281266991 + 281266990, one house): pale pink with pale grey pilasters and plinth, a red plank door in a
//    limestone surround, a white moulded cornice, a raised parapet over the south bay.
//  - nº 2 (281266989): white, dark grey plinth, a wood door in a dark grey surround, telha eave, tiled roof.
//  - Frederico Ramirez 42 (279790497, built in round 1): its José Guimarães face gets the barred window and the stone
//    slab plinth seen here (added from this file; the house itself stays in b_c3_candido_1.ts).
//  - nº 9 (279734687): tan tiles with a circle pattern, a grey marble plinth, two roller-shuttered windows and an
//    aluminium door with a fanlight; a white band, a tiled parapet with a white coping and white urn planters.
//  - nº 11 (279734685): white, grey surrounds round a brown barred door and a shuttered window, a grey cornice line,
//    a stained white parapet, a green pipe railing on the roof terrace behind.
// Upper floors not visible in any photo (nº 6) get walls and bands only, no invented openings.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, paintMat, plasterMat, rangeRoof, textTex, tileMat } from './kit';
import type { RefModule } from './index';

// ======================================================================= shared bits (as in round 1)
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const groundAt = (cb: CB, F: Fr, L: number) => Math.min(cb.ground(F.W(0.4, 0.8)), cb.ground(F.W(L / 2, 0.8)), cb.ground(F.W(L - 0.4, 0.8)));
const white = () => plasterMat('#f5f4f0');
const dark = () => paintMat('#1c1d1e', 0.9, 0);
const flat = (cb: CB, ring: P[], y: number) => cb.mass(paintMat('#cdc8bd', 0.95, 0), ccw(ring), y - 0.02, y, false);

/** A band along the front with gaps left for the openings. */
function strip(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, o1: number, y0: number, y1: number, holes: [number, number][] = []) {
  let a = s0;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { if (h0 > a) cb.box(m, F, a, h0, 0, o1, y0, y1); a = Math.max(a, h1); }
  if (s1 > a) cb.box(m, F, a, s1, 0, o1, y0, y1);
}
/** A patterned strip (tiles, stone) on one texture grid across the gaps (unit = metres per texture tile). */
function texStrip(cb: CB, t: THREE.Texture, unit: number, F: Fr, s0: number, s1: number, o1: number, y0: number, y1: number, yRef: number, holes: [number, number][] = [], rough = 0.35) {
  const piece = (a: number, b: number) => {
    const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set((b - a) / unit, (y1 - y0) / unit); c.offset.set(a / unit, (y0 - yRef) / unit); c.needsUpdate = true;
    cb.box(new THREE.MeshStandardMaterial({ map: c, roughness: rough, metalness: 0.05 }), F, a, b, 0, o1, y0, y1);
  };
  let a = s0;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { if (h0 > a) piece(a, h0); a = Math.max(a, h1); }
  if (s1 > a) piece(a, s1);
}
/** The telha eave: canal tiles (capa up) over a white lime bed. */
const halfPipe = lazy(() => { const g = new THREE.CylinderGeometry(0.085, 0.075, 0.46, 8, 1, true, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); return g; });
function beira(cb: CB, F: Fr, s0: number, s1: number, y: number, colour = '#c27a5e') {
  const t = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, side: THREE.DoubleSide });
  cb.box(paintMat('#f3f2ec', 0.9, 0), F, s0, s1, -0.05, 0.27, y - 0.1, y - 0.01);
  const n = Math.max(1, Math.round((s1 - s0) / 0.21)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) cb.geo(t, halfPipe(), F, s0 + (i + 0.5) * w, 0.1, y);
}
/** Any quad (or triangle) in frame coordinates [s, o, y], double-sided. */
function quad(cb: CB, m: THREE.Material, F: Fr, q: [number, number, number][]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([s, o, y]) => { const [x, z] = F.W(s, o); return [x, y, z]; }), 3));
  g.setIndex(q.length === 4 ? [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 1]); g.computeVertexNormals();
  cb.b.add(m, g);
}
/** Hip roof with a long ridge (short steep hips at the ends) over a front range. */
function longHip(cb: CB, F: Fr, L: number, D: number, y: number, rise: number, inset: number, over: number, colour: string) {
  const m = tileMat(colour), H = rise * (D / 2 + over) / (D / 2);
  const a: [number, number, number] = [0, over, y], b: [number, number, number] = [L, over, y];
  const c: [number, number, number] = [L, -D - over, y], d: [number, number, number] = [0, -D - over, y];
  const r0: [number, number, number] = [inset, -D / 2, y + H], r1: [number, number, number] = [L - inset, -D / 2, y + H];
  quad(cb, m, F, [a, b, r1, r0]); quad(cb, m, F, [c, d, r0, r1]); quad(cb, m, F, [b, c, r1]); quad(cb, m, F, [d, a, r0]);
}
/** A planked leaf (vertical boards) in a door opening with a surround (jambs + lintel proud, leaf set back). */
function plankDoor(cb: CB, F: Fr, s: number, y: number, w: number, h: number, leaf: string, surround: THREE.Material, sw: number, boards: number) {
  door(cb, F, s, y, w, h, { kind: 'glazed', leaf, surround, sw, depth: 0.1 });
  cb.box(paintMat(leaf, 0.62, 0.03), F, s - w / 2 + 0.01, s + w / 2 - 0.01, 0.03, 0.05, y + 0.01, y + h - 0.01);
  const groove = paintMat(new THREE.Color(leaf).multiplyScalar(0.62).getStyle(), 0.7, 0);
  for (let k = 1; k < boards; k++) { const a = s - w / 2 + (k * w) / boards; cb.box(groove, F, a - 0.007, a + 0.007, 0.05, 0.056, y + 0.03, y + h - 0.03); }
}
/** An aluminium window with a roller shutter pulled down `frac`, its box at the head. */
function rollerWin(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frac: number, frame: string, surround?: THREE.Material, sw = 0.05) {
  cb.win(F, s, y, w, h, { frame: paintMat(frame, 0.4, 0.4), glass: glassMat('#2c3237'), cols: 2, rows: 1, ft: 0.05, surround, sw, sp: 0.04, blind: paintMat('#ecebe6', 0.6, 0.05), blindFrac: frac });
}
const plate = (cb: CB, F: Fr, s: number, y: number, n: string) => cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#3e4143'; x.beginPath(); x.ellipse(64, 32, 60, 28, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ece9e2'; x.font = '600 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 34); }), F, s, 0.02, y, 0.22, 0.11);
/** A grey marble plinth texture. */
const marble = (base: string, lo: number, hi: number) => textTex(256, 128, (x) => {
  const r = rng(11); x.fillStyle = base; x.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 40; k++) { const v = lo + r() * (hi - lo); x.strokeStyle = `rgba(${v},${v + 3},${v + 6},0.6)`; x.lineWidth = 1 + r() * 3; x.beginPath(); const x0 = r() * 256; x.moveTo(x0, 0); x.bezierCurveTo(x0 + 40 - r() * 80, 40, x0 + 40 - r() * 80, 90, x0 + 50 - r() * 100, 128); x.stroke(); }
  x.fillStyle = 'rgba(70,74,78,0.5)'; x.fillRect(127, 0, 2, 128);
});
const marbleTex = lazy(() => marble('#cfd3d5', 120, 235)), darkMarble = lazy(() => marble('#4d5256', 150, 240));
/** Blue-and-white stepped tiles, 8 x 8 tiles of 22 cm per repeat (as on Cândido dos Reis 115). */
const blueTiles = lazy(() => textTex(240, 240, (x) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const k = (((i - j) % 4) + 4) % 4, X = i * 30, Y = j * 30;
    if (k < 2) { const gr = x.createLinearGradient(X, Y, X + 30, Y); gr.addColorStop(0, k === 0 ? '#3656ad' : '#8ea6da'); gr.addColorStop(1, k === 0 ? '#8ea6da' : '#e2e8f5'); x.fillStyle = gr; } else x.fillStyle = '#f4f4f0';
    x.fillRect(X, Y, 30, 30);
  }
  x.fillStyle = 'rgba(160,160,160,0.6)'; for (let i = 0; i <= 8; i++) { x.fillRect(i * 30 - 1, 0, 1, 240); x.fillRect(0, i * 30 - 1, 240, 1); }
}));
/** Dark maroon relief tiles (nº 12), 15 cm, each with a raised diamond of dots. */
const maroonTiles = lazy(() => textTex(128, 128, (x) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const X = i * 32, Y = j * 32; x.fillStyle = (i + j) % 2 ? '#80423f' : '#743b39'; x.fillRect(X, Y, 32, 32);
    x.fillStyle = 'rgba(215,170,160,0.45)'; for (const [a, b] of [[16, 6], [26, 16], [16, 26], [6, 16], [16, 16]]) { x.beginPath(); x.arc(X + a, Y + b, 2.4, 0, Math.PI * 2); x.fill(); }
  }
  x.fillStyle = 'rgba(40,20,20,0.7)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 32 - 1, 0, 1.5, 128); x.fillRect(0, i * 32 - 1, 128, 1.5); }
}));
const violetTiles = lazy(() => textTex(128, 128, (x) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#54485a' : '#4a3f50'; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(200,185,205,0.3)'; x.fillRect(i * 32 + 10, j * 32 + 10, 12, 12); }
  x.fillStyle = 'rgba(20,18,30,0.7)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 32 - 1, 0, 1.5, 128); x.fillRect(0, i * 32 - 1, 128, 1.5); }
}));
/** Tan tiles with a printed circle (nº 9), 15 cm; `dark` = the parapet band's browner version. */
const circleTiles = (darker: boolean) => textTex(128, 128, (x) => {
  const r = rng(darker ? 7 : 3);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const X = i * 32, Y = j * 32; x.fillStyle = darker ? '#a08466' : '#b9a383'; x.fillRect(X, Y, 32, 32);
    x.strokeStyle = darker ? (r() < 0.35 ? '#4b3a2c' : '#7b6248') : '#8a7357'; x.lineWidth = 2.2; x.beginPath(); x.arc(X + 16, Y + 16, 9, 0, Math.PI * 2); x.stroke();
    x.fillStyle = darker ? '#6b5440' : '#9c8566'; x.beginPath(); x.arc(X + 16, Y + 16, 3, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = 'rgba(90,75,60,0.5)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 32 - 1, 0, 1.2, 128); x.fillRect(0, i * 32 - 1, 128, 1.2); }
});
const tanTiles = lazy(() => circleTiles(false)), tanTilesDark = lazy(() => circleTiles(true));

/** A wall air-conditioner unit (white box, round dark fan grille) centred at s, bottom y. */
function acUnit(cb: CB, F: Fr, s: number, y: number) {
  cb.box(paintMat('#efefec', 0.4, 0.2), F, s - 0.4, s + 0.4, 0.03, 0.3, y, y + 0.55);
  const [x, z] = F.W(s - 0.08, 0.305);
  cb.b.add(paintMat('#55595b', 0.6, 0.3), new THREE.CircleGeometry(0.2, 18), new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.28, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, F.face, 0)), new THREE.Vector3(1, 1, 1)));
}
/** Leafy clumps (a potted shrub or a flower box's plants) around (x, y, z). */
function greenery(cb: CB, F: Fr, s: number, o: number, y: number, r: number, n: number, flowers: string | null, seed: number) {
  const leaf = paintMat('#4c7a36', 0.9, 0), fl = flowers ? paintMat(flowers, 0.8, 0) : null, q = rng(seed);
  for (let k = 0; k < n; k++) {
    const [x, z] = F.W(s + (q() - 0.5) * r * 1.6, o + (q() - 0.5) * r);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + q() * r * 1.6, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(q() * 3, q() * 3, q() * 3)), new THREE.Vector3(r * 0.22, r * 0.2, r * 0.22));
    cb.b.add(leaf, new THREE.IcosahedronGeometry(1, 0), m);
    if (fl && k % 2 === 0) cb.b.add(fl, new THREE.SphereGeometry(0.05, 6, 4), new THREE.Matrix4().makeTranslation(x, y + r * 0.9 + q() * 0.15, z));
  }
}

// ======================================================================= the fronts (align.json)
const N14: P = [-151.0, -109.4], N12: P = [-149.7, -104.7], N10: P = [-148.2, -99.5], N8: P = [-145.5, -89.4];
const N6: P = [-143.9, -84.8], N4: P = [-142.4, -79.3], M4: P = [-140.7, -73.1], N2: P = [-139.7, -69.5], S2: P = [-138.5, -65.4];

// ======================================================================= nº 14 (281266998)
function n14(cb: CB) {
  const ring: P[] = [N14, [-146.8, -110.6], [-145.7, -106.7], [-149.9, -105.5]];
  const { F, L } = front(N14, [-149.9, -105.5], ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 6.3, w = white();
  cb.mass(w, ccw(ring), g0 - 0.6, g + EAVE); flat(cb, ring, g + EAVE);
  cb.box(paintMat('#dcdcd7', 0.8, 0), F, 0, L, 0, 0.03, g - 0.3, g + 0.18);
  cb.box(paintMat('#ecebe6', 0.7, 0), F, 0, L - 0.25, 0, 0.09, g + 2.95, g + 3.1);            // string course
  cb.box(paintMat('#ecebe6', 0.7, 0), F, 0, L - 0.25, 0, 0.06, g + 2.88, g + 2.95);
  cb.box(paintMat('#d8c79b', 0.8, 0), F, L - 0.25, L, 0, 0.05, g, g + 2.85);                  // ochre strip at nº 12
  // ground: small wood window in a grey reveal; the brown double door in a raised white panel
  cb.win(F, 1.05, g + 1.0, 0.68, 1.1, { frame: paintMat('#9a6a3f', 0.6, 0.05), glass: glassMat('#3a3a36'), cols: 2, rows: 1, ft: 0.06, surround: paintMat('#9a9c9b', 0.7, 0), sw: 0.07, sp: 0.03, reveal: dark() });
  cb.box(w, F, 2.15, 3.45, 0, 0.04, g, g + 2.85);
  door(cb, F, 2.8, g, 0.82, 2.25, { kind: 'double-panels', leaf: '#4a3326', surround: w, sw: 0.12, depth: 0.1 });
  for (const a of [2.6, 3.0]) cb.box(glassMat('#3a4044'), F, a - 0.05, a + 0.05, 0.058, 0.062, g + 1.25, g + 1.95);
  plate(cb, F, 2.8, g + 2.55, '14');
  // upstairs: French window, roller shutter half down, iron railing across its foot
  cb.win(F, 2.8, g + 3.35, 0.85, 2.05, { frame: paintMat('#f2f2ee', 0.45, 0.1), glass: glassMat('#2a3137'), cols: 2, rows: 2, ft: 0.06, surround: paintMat('#e6e5e0', 0.7, 0), sw: 0.1, sp: 0.04, blind: paintMat('#e9e8e2', 0.6, 0.05), blindFrac: 0.55 });
  const iron = paintMat('#1d1f21', 0.5, 0.55);
  cb.box(iron, F, 2.37, 3.23, 0.08, 0.13, g + 4.25, g + 4.29);
  for (let a = 2.42; a < 3.2; a += 0.09) cb.box(iron, F, a - 0.008, a + 0.008, 0.09, 0.11, g + 3.4, g + 4.25);
  // telha eave and hip roof
  rangeRoof(cb, F, L, 5.0, g + EAVE - 0.02, 1.2, 0.28, '#c07658');
  beira(cb, F, 0, L, g + EAVE + 0.05);
}

// ======================================================================= nº 12 (281266985)
function n12(cb: CB) {
  const ring: P[] = [N12, [-141.6, -106.9], [-140.2, -101.7], N10];
  const { F, L } = front(N12, N10, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 5.9;
  const cream = plasterMat('#ece1c2');
  cb.mass(cream, ccw(ring), g0 - 0.6, g + EAVE); flat(cb, ring, g + EAVE);
  // ground floor: marble plinth, maroon relief tiles to the balcony
  const dH: [number, number] = [4.55, 5.35], wH: [number, number] = [0.42, 2.18];
  texStrip(cb, marbleTex(), 2.4, F, 0, L, 0.05, g - 0.3, g + 0.85, g - 0.3, [dH]);
    texStrip(cb, maroonTiles(), 0.6, F, 0, L, 0.03, g + 0.85, g + 1.0, g, [dH], 0.4);
  texStrip(cb, maroonTiles(), 0.6, F, 0, L, 0.03, g + 1.0, g + 2.1, g, [dH, wH], 0.4);
  texStrip(cb, maroonTiles(), 0.6, F, 0, L, 0.03, g + 2.35, g + 2.8, g, [], 0.4);
  texStrip(cb, maroonTiles(), 0.6, F, 0, L, 0.03, g + 2.1, g + 2.35, g, [wH], 0.4);
  cb.win(F, 1.3, g + 1.0, 1.65, 1.35, { frame: paintMat('#c9cccd', 0.35, 0.5), glass: glassMat('#d9d8d2'), cols: 2, rows: 1, ft: 0.06, surround: paintMat('#b7bbbd', 0.4, 0.4), sw: 0.05, sp: 0.06 });
  door(cb, F, 4.95, g, 0.68, 2.1, { kind: 'glazed', leaf: '#efefec', surround: paintMat('#9fa3a5', 0.5, 0.2), sw: 0.08, depth: 0.06 });
  for (const y of [1.25, 1.65]) cb.box(paintMat('#efefec', 0.45, 0.3), F, 4.68, 5.22, 0.02, 0.05, g + y, g + y + 0.03);
  cb.box(paintMat('#2f6a46', 0.5, 0.2), F, 4.3, 4.56, 0.03, 0.15, g + 1.35, g + 1.65);     // green letterbox
  plate(cb, F, 4.95, g + 2.3, '12');
  acUnit(cb, F, 3.4, g + 2.15);
  // the balcony: wood-lined soffit and fascia, dark violet tiled front, bronze railing with flower boxes
  const D = 0.95, yb = g + 2.8, wood = paintMat('#b0703f', 0.6, 0.05);
  cb.box(wood, F, 0, L, 0, D, yb, yb + 0.25);
  cb.solid(F, 0, L, 0, D, yb, yb + 1.55);
  const vt = (a: number, b: number, o0: number, o1: number) => { const t = violetTiles().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((b - a) / 0.6, 0.75 / 0.6); t.needsUpdate = true; cb.box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.1 }), F, a, b, o0, o1, yb + 0.25, yb + 1.0); };
  vt(0, L, D - 0.12, D); vt(0, 0.1, 0, D - 0.12); vt(L - 0.1, L, 0, D - 0.12);
  const bronze = paintMat('#6e5236', 0.45, 0.5);
  cb.box(bronze, F, 0, L, D - 0.09, D - 0.04, yb + 1.5, yb + 1.55);
  for (let a = 0.05; a < L; a += 0.12) cb.box(bronze, F, a - 0.01, a + 0.01, D - 0.08, D - 0.05, yb + 1.0, yb + 1.5);
  const box = paintMat('#b8663d', 0.8, 0);
  for (const [s, fl] of [[1.2, '#d8506a'], [2.9, '#e8c048'], [4.4, '#d8506a']] as [number, string][]) {
    cb.box(box, F, s - 0.35, s + 0.35, D - 0.05, D + 0.2, yb + 1.25, yb + 1.45);
    greenery(cb, F, s, D + 0.08, yb + 1.42, 0.26, 14, fl, Math.round(s * 10));
  }
  // upper floor: brown louvred shutters (a balcony door and a window)
  const shut = paintMat('#6a4a30', 0.65, 0.05), slat = paintMat('#583c26', 0.65, 0.05);
  for (const [s, w, y, h] of [[2.75, 1.0, 3.05, 2.2], [4.45, 0.9, 3.95, 1.25]] as [number, number, number, number][]) {
    cb.box(paintMat('#e4dcc4', 0.7, 0), F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.04, g + y - 0.04, g + y + h + 0.08);
    cb.box(shut, F, s - w / 2, s + w / 2, 0.04, 0.07, g + y, g + y + h);
    for (let yy = y + 0.1; yy < y + h - 0.05; yy += 0.08) cb.box(slat, F, s - w / 2 + 0.05, s + w / 2 - 0.05, 0.07, 0.085, g + yy, g + yy + 0.03);
    cb.box(slat, F, s - 0.01, s + 0.01, 0.07, 0.09, g + y, g + y + h);
  }
  cb.box(paintMat('#e9e1c8', 0.7, 0), F, 0, L, 0, 0.12, g + EAVE - 0.2, g + EAVE);
  rangeRoof(cb, F, L, 5.4, g + EAVE - 0.02, 2.0, 0.3, '#b8705a');
  beira(cb, F, 0, L, g + EAVE + 0.05);
}

// ======================================================================= nº 10 (281266986)
function n10(cb: CB) {
  const ring: P[] = [N10, [-140.2, -101.7], [-138.8, -102.0], [-136.7, -102.6], [-135.4, -97.7], [-141.0, -96.2], [-139.5, -91.1], N8];
  const { F, L } = front(N10, N8, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), TOP = 3.75, w = white();
  const maroon = paintMat('#943330', 0.7, 0);
  cb.mass(w, ccw(ring), g0 - 0.6, g + TOP); flat(cb, ring, g + TOP - 0.15);
  const D = 5.9, wins = [1.4, 3.6, 8.2];
  strip(cb, maroon, F, 0, L, 0.04, g - 0.3, g + 0.85, [[D - 0.48, D + 0.48]]);
  cb.box(maroon, F, 0, 0.2, 0, 0.05, g + 0.85, g + TOP - 0.13);                                  // corner strip at nº 12
  cb.box(maroon, F, 0, L, 0, 0.07, g + TOP - 0.13, g + TOP);                                // the maroon coping band
  // windows: closed brown louvred shutters in a thin pale surround
  const shut = paintMat('#6b4b31', 0.65, 0.05), slat = paintMat('#5a3d27', 0.65, 0.05);
  for (const s of wins) {
    cb.box(paintMat('#dcdbd6', 0.7, 0), F, s - 0.53, s + 0.53, 0, 0.03, g + 1.08, g + 2.28);
    cb.box(shut, F, s - 0.45, s + 0.45, 0.03, 0.06, g + 1.15, g + 2.2);
    for (let y = 1.22; y < 2.15; y += 0.075) cb.box(slat, F, s - 0.41, s + 0.41, 0.06, 0.075, g + y, g + y + 0.028);
    cb.box(slat, F, s - 0.01, s + 0.01, 0.06, 0.08, g + 1.15, g + 2.2);
    cb.box(paintMat('#e5e4df', 0.7, 0), F, s - 0.55, s + 0.55, 0, 0.1, g + 1.08, g + 1.15);
  }
  // the door: lace-curtained glazing behind a brown iron grille, thin pale surround, a step
  door(cb, F, D, g, 0.82, 2.2, { kind: 'glazed', leaf: '#4b3526', surround: paintMat('#d6d5cf', 0.7, 0), sw: 0.08, depth: 0.08 });
  cb.box(paintMat('#efe9e0', 0.9, 0), F, D - 0.32, D + 0.32, 0.046, 0.05, g + 0.55, g + 2.05);
  const grille = paintMat('#4a3222', 0.6, 0.1);
  for (let a = D - 0.33; a <= D + 0.34; a += 0.11) cb.box(grille, F, a - 0.01, a + 0.01, 0.05, 0.07, g + 0.5, g + 2.1);
  for (const y of [0.5, 1.0, 1.5, 2.08]) cb.box(grille, F, D - 0.36, D + 0.36, 0.05, 0.07, g + y - 0.015, g + y + 0.015);
  plate(cb, F, D, g + 2.45, '10');
  cb.box(paintMat('#2f6a46', 0.5, 0.2), F, D + 0.5, D + 0.72, 0.03, 0.14, g + 1.5, g + 1.78);   // letterbox
  // the potted shrub left of the door
  const [px, pz] = F.W(D - 0.95, 0.45);
  cb.b.add(paintMat('#b4643c', 0.8, 0), new THREE.CylinderGeometry(0.3, 0.22, 0.38, 14), new THREE.Matrix4().makeTranslation(px, g + 0.19, pz));
  greenery(cb, F, D - 0.95, 0.45, g + 0.4, 0.7, 40, '#d0507a', 3);
}

// ======================================================================= nº 8 (281266987)
function n8(cb: CB) {
  const ring: P[] = [N8, [-139.5, -91.1], [-135.2, -92.2], [-133.9, -87.6], [-143.9, -84.8], [-144.2, -84.7]];
  const { F, L } = front(N8, [-144.2, -84.7], ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 2.95;
  cb.mass(white(), ccw(ring), g0 - 0.6, g + EAVE); flat(cb, ring, g + EAVE);
  strip(cb, paintMat('#d7d8d6', 0.8, 0), F, 0, L, 0.04, g - 0.3, g + 0.45, [[3.29, 4.63]]);
  cb.box(paintMat('#9fa3a2', 0.7, 0), F, 0, L, 0, 0.1, g + EAVE - 0.25, g + EAVE - 0.03);
  door(cb, F, 3.96, g, 0.9, 2.15, { kind: 'glazed', leaf: '#f0f0ec', surround: plasterMat('#c4bcab'), sw: 0.22, depth: 0.08 });
  cb.box(paintMat('#f0f0ec', 0.5, 0.05), F, 3.52, 4.4, 0.03, 0.05, g + 0.02, g + 2.13);       // smooth white panel leaf
  cb.box(paintMat('#c8c9c6', 0.3, 0.8), F, 3.62, 3.66, 0.05, 0.08, g + 1.0, g + 1.04);
  plate(cb, F, 3.96, g + 2.62, '8');
  cb.b.add(paintMat('#c9ccce', 0.5, 0.2), new THREE.CylinderGeometry(0.04, 0.04, EAVE, 8), new THREE.Matrix4().makeTranslation(...((): [number, number, number] => { const [x, z] = F.W(4.72, 0.08); return [x, g + EAVE / 2, z]; })()));
  for (const [s, y, a, b] of [[0.9, 1.1, 0.5, 0.35], [1.6, 0.6, 0.3, 0.25], [2.6, 1.4, 0.4, 0.2]] as number[][]) cb.box(paintMat('#ddd3c0', 0.9, 0), F, s, s + a, 0.04, 0.045, g + y, g + y + b);
  rangeRoof(cb, F, L, 4.6, g + EAVE - 0.02, 1.4, 0.28, '#c78466');
  beira(cb, F, 0, L, g + EAVE + 0.05, '#c78466');
}

// ======================================================================= nº 6 (281266988)
function n6(cb: CB) {
  const ring: P[] = [[-133.9, -87.6], [-132.5, -87.9], [-131.0, -82.4], N4, N6];
  const { F, L } = front(N6, N4, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), TOPH = 9.2, w = white(), TU = 1.52;
  const blue = paintMat('#2f5fbf', 0.5, 0.05);
  cb.mass(w, ccw(ring), g0 - 0.6, g + TOPH); flat(cb, ring, g + TOPH);
  const dH: [number, number] = [0.92, 1.98], wH: [number, number] = [3.85, 4.95];
  texStrip(cb, marbleTex(), 2.4, F, 0, L, 0.05, g - 0.3, g + 0.75, g - 0.3, [dH]);
  texStrip(cb, blueTiles(), TU, F, 0, L, 0.03, g + 0.75, g + 1.05, g, [dH], 0.3);
  texStrip(cb, blueTiles(), TU, F, 0, L, 0.03, g + 1.05, g + 2.15, g, [dH, wH], 0.3);
  texStrip(cb, blueTiles(), TU, F, 0, L, 0.03, g + 2.15, g + 2.2, g, [wH], 0.3);
  texStrip(cb, blueTiles(), TU, F, 0, L, 0.03, g + 2.2, g + 2.9, g, [], 0.3);
  // aluminium door: glazed upper half with three bars, a solid foot; the shuttered window
  door(cb, F, 1.45, g, 0.95, 2.15, { kind: 'glazed', leaf: '#cdd0d1', surround: paintMat('#9fa3a5', 0.4, 0.4), sw: 0.06, depth: 0.06 });
  for (const a of [1.32, 1.58]) cb.box(paintMat('#cdd0d1', 0.35, 0.5), F, a - 0.02, a + 0.02, 0.02, 0.05, g + 1.0, g + 2.05);
  cb.box(paintMat('#c6c9ca', 0.35, 0.5), F, 1.0, 1.9, 0.02, 0.05, g + 0.05, g + 0.98);
  plate(cb, F, 1.45, g + 2.42, '6');
  rollerWin(cb, F, 4.4, g + 1.05, 1.0, 1.05, 0.62, '#d9dbdc', paintMat('#a7abad', 0.4, 0.4), 0.05);
  acUnit(cb, F, 2.42, g + 2.25);
  // balcony: slab with a blue edge, tiled front and sides, white railing with a blue handrail
  const D = 0.85, yb = g + 2.9;
  cb.box(w, F, 0, L, 0, D, yb, yb + 0.2);
  cb.solid(F, 0, L, 0, D, yb, yb + 1.45);
  cb.box(blue, F, 0, L, D - 0.01, D + 0.025, yb, yb + 0.12);
  cb.box(blue, F, 0, L, 0, D + 0.025, yb - 0.015, yb);
  const tl = (a: number, b: number, o0: number, o1: number) => { const t = blueTiles().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((b - a) / TU, 0.75 / TU); t.needsUpdate = true; cb.box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }), F, a, b, o0, o1, yb + 0.2, yb + 0.95); };
  tl(0, L, D - 0.12, D - 0.02); tl(0, 0.1, 0, D - 0.12); tl(L - 0.1, L, 0, D - 0.12);
  cb.box(w, F, 0, L, D - 0.14, D, yb + 0.95, yb + 0.99);
  const rw = paintMat('#eeeeea', 0.5, 0.2);
  for (let a = 0.06; a < L; a += 0.11) cb.box(rw, F, a - 0.01, a + 0.01, D - 0.08, D - 0.06, yb + 0.99, yb + 1.42);
  cb.box(blue, F, 0, L, D - 0.1, D - 0.04, yb + 1.42, yb + 1.47);
  // upper floors: white walls, a band at each floor, a coping
  cb.box(paintMat('#e9e8e3', 0.7, 0), F, 0, L, 0, 0.06, g + 6.0, g + 6.12);
  cb.box(paintMat('#e9e8e3', 0.7, 0), F, 0, L, -0.05, 0.08, g + TOPH - 0.15, g + TOPH + 0.05);
}

// ======================================================================= nº 4 (281266991 + 281266990)
function n4(cb: CB) {
  const r91: P[] = [M4, N4, [-131.0, -82.4], [-130.6, -81.0], [-132.9, -80.4], [-131.6, -75.5], [-132.4, -75.3]];
  const r90: P[] = [M4, [-132.4, -75.3], [-131.4, -71.8], [-136.4, -70.4], N2];
  const { F, L } = front(N4, N2, r91.concat(r90));
  const g = groundAt(cb, F, L), TOP = 3.65;
  const pink = plasterMat('#fde4e1'), pil = plasterMat('#e2e5ec'), pilP = paintMat('#dfe2ea', 0.75, 0), w = white();
  for (const r of [r91, r90]) { cb.mass(pink, ccw(r), cb.base(r) - 0.6, g + TOP - 0.3); flat(cb, r, g + TOP - 0.3); }
  cb.box(pink, F, 0, L, -0.3, 0, g + TOP - 0.31, g + TOP);                                   // the front stands up as a parapet
  const dS = 7.155, dW = 1.17;
  strip(cb, pilP, F, 0, L, 0.05, g - 0.3, g + 0.65, [[dS - dW / 2 - 0.18, dS + dW / 2 + 0.18]]);
  for (const [a, b] of [[0, 0.35], [2.6, 2.96], [8.22, 8.62], [L - 0.2, L]]) cb.box(pil, F, a, b, 0, 0.07, g + 0.65, g + TOP - 0.38);
  for (const s of [8.42]) cb.b.add(dark(), new THREE.CircleGeometry(0.05, 12), new THREE.Matrix4().compose(new THREE.Vector3(...((): [number, number, number] => { const [x, z] = F.W(s, 0.075); return [x, g + 0.35, z]; })()), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, F.face, 0)), new THREE.Vector3(1, 1, 1)));
  // white moulded cornice with little capitals over the pilasters
  cb.box(w, F, 0, L, 0, 0.1, g + TOP - 0.38, g + TOP - 0.25);
  cb.box(w, F, 0, L, 0, 0.18, g + TOP - 0.25, g + TOP - 0.1);
  cb.box(w, F, 0, L, -0.3, 0.22, g + TOP - 0.1, g + TOP);
  for (const [a, b] of [[0, 0.35], [2.6, 2.96], [8.22, 8.62]]) cb.box(w, F, a - 0.03, b + 0.03, 0, 0.14, g + TOP - 0.52, g + TOP - 0.38);
  // the raised parapet over the south bay, with its own cornice
  cb.box(w, F, 8.22, L, -0.3, 0.02, g + TOP, g + TOP + 0.62);
  cb.box(w, F, 8.18, L, -0.3, 0.12, g + TOP + 0.62, g + TOP + 0.72);
  cb.box(w, F, 8.15, L, -0.32, 0.18, g + TOP + 0.72, g + TOP + 0.8);
  cb.box(pil, F, 8.22, 8.62, 0, 0.07, g + TOP, g + TOP + 0.62);
  // the red plank door in a limestone surround; the number plate; the meter boxes at nº 6
  plankDoor(cb, F, dS, g, dW, 2.5, '#d04e3f', plasterMat('#e6dec9'), 0.18, 8);
  cb.box(paintMat('#a7392d', 0.7, 0), F, dS - 0.01, dS + 0.01, 0.05, 0.06, g + 0.02, g + 2.48);
  plate(cb, F, dS + 0.95, g + 2.75, '4');
  for (const [s, y] of [[0.75, 1.6], [0.75, 1.1]]) cb.box(paintMat('#e4e4e0', 0.6, 0), F, s - 0.15, s + 0.15, 0.02, 0.1, g + y, g + y + 0.35);
}

// ======================================================================= nº 2 (281266989)
function n2(cb: CB) {
  const ring: P[] = [N2, [-136.4, -70.4], [-136.1, -69.3], [-129.2, -71.1], [-128.3, -68.2], [-133.2, -66.8], S2];
  const { F, L } = front(N2, S2, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), EAVE = 3.2;
  const grey = paintMat('#56595b', 0.75, 0), greyP = plasterMat('#5d6163');
  cb.mass(white(), ccw(ring), g0 - 0.6, g + EAVE); flat(cb, ring, g + EAVE);
  strip(cb, grey, F, 0, L, 0.04, g - 0.3, g + 0.75, [[0.67, 1.93]]);
  cb.box(paintMat('#6c7072', 0.75, 0), F, 0, L, 0, 0.1, g + EAVE - 0.25, g + EAVE - 0.03);
  plankDoor(cb, F, 1.3, g, 0.82, 2.15, '#b9844a', greyP, 0.22, 5);
  longHip(cb, F, L, 4.2, g + EAVE - 0.02, 1.5, 0.6, 0.28, '#c27c5f');
  beira(cb, F, 0, L, g + EAVE + 0.05);
}

// ======================================================================= Frederico Ramirez 42's José Guimarães face
function n42west(cb: CB) {
  const ring: P[] = [[-133.2, -66.8], [-131.4, -60.4], [-136.8, -58.9], [-138.5, -65.4]];
  const { F, L } = front([-138.5, -65.4], [-136.8, -58.9], ring);     // s from nº 2 southward
  const g = groundAt(cb, F, L);
  // stone slab plinth (pale limestone, slab joints) in front of round 1's grey one
  cb.box(paintMat('#d3cfc4', 0.8, 0), F, 0.02, L - 0.02, 0, 0.065, g - 0.3, g + 0.62);
  for (let s = 0.62; s < L - 0.1; s += 0.6) cb.box(paintMat('#aaa59a', 0.85, 0), F, s - 0.006, s + 0.006, 0.065, 0.07, g, g + 0.62);
  // the barred window: stone frame and sill, dark inside, a grid of iron bars
  const s = 2.6, w = 1.3, y = 1.0, h = 1.15, stone = paintMat('#d9d5cb', 0.8, 0), bar = paintMat('#2b2d2f', 0.5, 0.5);
  cb.box(stone, F, s - w / 2 - 0.12, s + w / 2 + 0.12, 0, 0.05, g + y - 0.1, g + y + h + 0.12);
  cb.box(stone, F, s - w / 2 - 0.16, s + w / 2 + 0.16, 0, 0.12, g + y - 0.12, g + y - 0.04);
  cb.box(paintMat('#7d8183', 0.9, 0), F, s - w / 2, s + w / 2, 0.05, 0.055, g + y, g + y + h);
  for (let a = s - w / 2 + 0.08; a < s + w / 2; a += 0.13) cb.box(bar, F, a - 0.012, a + 0.012, 0.06, 0.09, g + y, g + y + h);
  for (const yy of [0.35, 0.75]) cb.box(bar, F, s - w / 2, s + w / 2, 0.06, 0.09, g + y + yy, g + y + yy + 0.025);
}

// ======================================================================= west side: nº 9 (279734687) and nº 11 (279734685)
const S9: P = [-153.0, -88.6], N9: P = [-155.1, -96.8], N11: P = [-156.5, -102.2];
function n9(cb: CB) {
  const ring: P[] = [N9, S9, [-163.4, -85.4], [-165.1, -84.9], [-167.2, -92.9]];
  const { F, L } = front(S9, N9, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), TOP = 4.55;
  cb.mass(plasterMat('#efeae0'), ccw(ring), g0 - 0.6, g + TOP - 0.9); flat(cb, ring, g + TOP - 0.9);
  const W1 = 1.69, Dd = 3.96, W2 = 6.0;
  const holes: [number, number][] = [[Dd - 0.5, Dd + 0.5]], winH: [number, number][] = [[W1 - 0.6, W1 + 0.6], [W2 - 0.6, W2 + 0.6]];
  texStrip(cb, darkMarble(), 2.4, F, 0, L, 0.05, g - 0.3, g + 0.7, g - 0.3, holes);
  texStrip(cb, tanTiles(), 0.6, F, 0, L, 0.03, g + 0.7, g + 0.95, g, holes, 0.4);
  texStrip(cb, tanTiles(), 0.6, F, 0, L, 0.03, g + 0.95, g + 2.3, g, [...holes, ...winH], 0.4);
  texStrip(cb, tanTiles(), 0.6, F, 0, L, 0.03, g + 2.3, g + 2.7, g, holes, 0.4);
  texStrip(cb, tanTiles(), 0.6, F, 0, L, 0.03, g + 2.7, g + 3.5, g, [], 0.4);
  // the white band and the tiled parapet (the front stands up past the roof), white coping, urn planters
  cb.box(paintMat('#efefeb', 0.7, 0), F, 0, L, 0, 0.07, g + 3.5, g + 3.62);
  cb.box(plasterMat('#efeae0'), F, 0, L, -0.25, 0, g + TOP - 0.92, g + TOP);
  texStrip(cb, tanTilesDark(), 0.6, F, 0, L, 0.03, g + 3.62, g + TOP - 0.06, g, [], 0.4);
  cb.box(paintMat('#f1f0ec', 0.7, 0), F, 0, L, -0.3, 0.07, g + TOP - 0.06, g + TOP + 0.02);
  const urn = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.1, 0.04], [0.06, 0.07], [0.16, 0.16], [0.2, 0.28], [0, 0.28]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  for (const s of [2.05, 3.7, 5.2, 6.9]) { const [x, z] = F.W(s, -0.12); cb.b.add(paintMat('#efefeb', 0.6, 0), urn, new THREE.Matrix4().makeTranslation(x, g + TOP + 0.02, z)); greenery(cb, F, s, -0.12, g + TOP + 0.26, 0.18, 8, null, Math.round(s * 7)); }
  // two windows with their roller shutters right down, the aluminium door with a fanlight
  for (const s of [W1, W2]) rollerWin(cb, F, s, g + 1.0, 1.08, 1.26, 0.999, '#7a7e80', paintMat('#6f7375', 0.4, 0.4), 0.06);
  door(cb, F, Dd, g, 0.87, 2.25, { kind: 'glazed', leaf: '#d6d8d8', surround: paintMat('#7a7e80', 0.4, 0.4), sw: 0.06, depth: 0.06, fanlight: 0.35 });
  for (const y of [1.55]) cb.box(paintMat('#d6d8d8', 0.4, 0.4), F, Dd - 0.37, Dd + 0.37, 0.02, 0.05, g + y, g + y + 0.04);
  cb.box(paintMat('#d6d8d8', 0.4, 0.4), F, Dd - 0.02, Dd + 0.02, 0.02, 0.05, g + 0.5, g + 1.9);
  plate(cb, F, Dd, g + 2.55, '9');
}
function n11(cb: CB) {
  const ring: P[] = [N11, N9, [-167.2, -92.9], [-168.7, -98.7]];
  const { F, L } = front(N9, N11, ring);
  const g = groundAt(cb, F, L), g0 = cb.base(ring), CORN = 2.85, TOP = 4.0;
  const grey = plasterMat('#a7aaab'), w = white();
  cb.mass(w, ccw(ring), g0 - 0.6, g + CORN + 0.15); flat(cb, ring, g + CORN + 0.15);
  cb.box(w, F, 0, L, -0.25, 0, g + CORN, g + TOP);                                            // the parapet
  cb.box(plasterMat('#e3e2dc'), F, 0, L, 0, 0.04, g + CORN + 0.3, g + TOP - 0.1);            // its stained render
  for (const [a, h] of [[0.7, 0.5], [2.2, 0.35], [3.9, 0.6], [4.9, 0.3]]) cb.box(paintMat('#cfcdc5', 0.9, 0), F, a, a + 0.06, 0.04, 0.045, g + TOP - 0.15 - h, g + TOP - 0.15);
  cb.box(paintMat('#ecebe6', 0.7, 0), F, 0, L, -0.3, 0.06, g + TOP - 0.06, g + TOP + 0.02);
  cb.box(paintMat('#b9bcbc', 0.7, 0), F, 0, L, 0, 0.08, g + CORN - 0.05, g + CORN + 0.1);   // cornice line
  strip(cb, paintMat('#e2e2de', 0.8, 0), F, 0, L, 0.03, g - 0.3, g + 0.35, [[0.58, 1.82]]);
  // brown barred door and shuttered window in grey surrounds
  door(cb, F, 1.2, g, 0.94, 2.1, { kind: 'double-glazed', leaf: '#5d4130', surround: grey, sw: 0.14, depth: 0.08 });
  const bar = paintMat('#6b4a33', 0.6, 0.1);
  for (let a = 0.8; a < 1.62; a += 0.1) cb.box(bar, F, a - 0.012, a + 0.012, 0.05, 0.07, g + 0.9, g + 2.0);
  plate(cb, F, 1.2, g + 2.45, '11');
  rollerWin(cb, F, 4.08, g + 1.0, 1.24, 1.3, 0.999, '#d9dbdc', grey, 0.15);
  // the green pipe railing on the roof terrace behind
  const gr = paintMat('#4f7a52', 0.5, 0.4);
  cb.box(gr, F, 0.3, L - 0.6, -1.6, -1.55, g + TOP + 0.35, g + TOP + 0.4);
  for (const s of [0.3, L / 2, L - 0.6]) cb.box(gr, F, s - 0.025, s + 0.025, -1.6, -1.55, g + CORN + 0.15, g + TOP + 0.4);
}

const mod: RefModule = {
  name: 'c3-guimaraes-1',
  ids: [281266998, 281266985, 281266986, 281266987, 281266988, 281266991, 281266990, 281266989, 279734687, 279734685],
  build: (cb) => { n14(cb); n12(cb); n10(cb); n8(cb); n6(cb); n4(cb); n2(cb); n42west(cb); n9(cb); n11(cb); },
};
export default mod;

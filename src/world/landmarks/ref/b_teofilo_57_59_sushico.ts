// Rua Dr. Teófilo Braga 57 and 59 with the WSZ corner next to them, and the SUSHICO block on Rua 5 de Outubro, from
// Diogo's photos (Street View 2026-05, plus 2018/2019 views down Rua Dr. José Colaço Fernandes), on wall lines the 2024
// LiDAR measures (the OSM ways here are combs of little notches; they are replaced).
//  - nº 57 (376974495, notches 376974496/497): a peach four-storey block set back ~3 m behind nº 59: ground floor in
//    beige stone cladding (Diogo Fernandes Sapatarias with its black fascia, the lobby recess, Raquel Filipa salon behind
//    big glazing); three floors of full-width balconies (thin dark-green bar railings) between grey slab bands and fins;
//    roller-shuttered doors and small casements in white surrounds; low hip roof (LiDAR eave 13, ridge 15.2).
//  - nº 59 (376974494, notches 498/499): single-storey white house, terracotta roof, door/window/door/window/door in
//    light-blue round-cornered surrounds, light-blue base band (the last door boarded up with newspaper).
//  - WSZ (376974493, notch 376974502): single-storey white corner shop with amber pilasters, cornice and a frieze of
//    lozenges; WSZ fascia and blade sign; its side on Colaço Fernandes with two blind-hung shop windows and a frosted bay.
//  - 263129385: cream five-storey block (top floor set back from Rua 5 de Outubro), white slabs, frosted-glass
//    balustrades, dark granite columns at the ground floor; SUSHICO behind big glazing under its white fascia with the red
//    lettering and the red RESTAURANTE end panel; the TINTAS shop on the Colaço Fernandes side.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, paintMat, plasterMat, rangeRoof, textTex, stoneMat } from './kit';
import { panelMat } from '../civicKit';
import type { RefModule } from './index';

const nrm = (d: P): P => { const l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; };
const X = (p1: P, d1: P, p2: P, d2: P): P => {
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
  return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
};
const off = (p: P, d: P, k: number): P => [p[0] + d[0] * k, p[1] + d[1] * k];
const sOf = (F: Fr, p: P) => (p[0] - F.ox) * F.tx + (p[1] - F.oz) * F.tz;

/** A label texture: background (or transparent), lines of text. */
function label(w: number, h: number, bg: string | null, lines: { t: string; font: string; color: string; x?: number; y: number; align?: CanvasTextAlign }[]) {
  return textTex(w, h, (x) => {
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } else x.clearRect(0, 0, w, h);
    for (const l of lines) { x.font = l.font; x.fillStyle = l.color; x.textAlign = l.align ?? 'center'; x.textBaseline = 'middle'; x.fillText(l.t, l.x ?? w / 2, l.y); }
  });
}
const signMat = (t: THREE.Texture, transparent = false) => new THREE.MeshStandardMaterial({ map: t, transparent, alphaTest: transparent ? 0.3 : 0, roughness: 0.55, metalness: 0.05 });

/** Rounded-top surround (outer w x h, corner radius r) with a rectangular hole (iw x ih from the foot), extruded `d` out. */
function archSurround(w: number, h: number, r: number, iw: number, ih: number, i0: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - r);
  s.absarc(w / 2 - r, h - r, r, 0, Math.PI / 2, false); s.lineTo(-w / 2 + r, h);
  s.absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  hole.moveTo(-iw / 2, i0); hole.lineTo(-iw / 2, i0 + ih); hole.lineTo(iw / 2, i0 + ih); hole.lineTo(iw / 2, i0); hole.lineTo(-iw / 2, i0);
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
}

/** Flat-bar balcony railing (nº 57): posts, top rail and five thin horizontal bars, at distance o out of the frame. */
function barRail(cb: CB, F: Fr, s0: number, s1: number, y: number, o: number, m: THREE.Material) {
  cb.box(m, F, s0, s1, o - 0.045, o, y + 0.97, y + 1.02);
  for (const h of [0.1, 0.27, 0.44, 0.61, 0.78]) cb.box(m, F, s0, s1, o - 0.03, o - 0.012, y + h, y + h + 0.02);
  const n = Math.max(1, Math.round((s1 - s0) / 1.45));
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; cb.box(m, F, Math.max(s0, s - 0.02), Math.min(s1, s + 0.02), o - 0.045, o, y, y + 1.0); }
  cb.solid(F, s0, s1, o - 0.06, o, y, y + 1.02);
}

/** Frosted-glass balustrade with a slim metal top rail and posts (the SUSHICO block). */
function glassRail(cb: CB, F: Fr, s0: number, s1: number, y: number, o: number, glass: THREE.Material, metal: THREE.Material) {
  cb.panel(glass, F.sub(0, o - 0.03), s0 + 0.02, s1 - 0.02, y + 0.08, y + 0.95);
  cb.box(metal, F, s0, s1, o - 0.06, o, y + 0.95, y + 1.0);
  const n = Math.max(1, Math.round((s1 - s0) / 1.2));
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; cb.box(metal, F, Math.max(s0, s - 0.025), Math.min(s1, s + 0.025), o - 0.06, o, y, y + 1.0); }
  cb.solid(F, s0, s1, o - 0.06, o, y, y + 1.0);
}

/** Horizontal joints cut into a clad pier (thin darker strips). */
function grooves(cb: CB, F: Fr, s0: number, s1: number, o: number, y0: number, y1: number, m: THREE.Material, step = 0.45) {
  for (let y = y0 + step; y < y1 - 0.05; y += step) cb.box(m, F, s0, s1, o, o + 0.006, y, y + 0.012);
}

/** A wall skin from o0 to o1 with rectangular holes [s0, s1, y0, y1] (absolute y) cut through it. */
function skin(cb: CB, F: Fr, m: THREE.Material, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, holes: [number, number, number, number][]) {
  let s = s0;
  for (const [a, b, ya, yb] of [...holes].sort((p, q) => p[0] - q[0])) {
    if (a > s) cb.box(m, F, s, a, o0, o1, y0, y1);
    if (ya > y0) cb.box(m, F, a, b, o0, o1, y0, ya);
    if (yb < y1) cb.box(m, F, a, b, o0, o1, yb, y1);
    s = b;
  }
  if (s < s1) cb.box(m, F, s, s1, o0, o1, y0, y1);
}

// ------------------------------------------------------------------------------------------------------------- nº 57
function n57(cb: CB) {
  const E: P = [-284.8, 58.1], W: P = [-297.9, 61.6];           // the balcony edge line (LiDAR), east end first
  const ringOut: P[] = [E, [-282.7, 63.8], [-281.1, 70.7], [-294.5, 74.0], [-296.6, 66.7], W];
  const { F, L } = front(E, W, ringOut);                          // s from the east end (left in the photos)
  const WD = 1.1;                                                 // walls stand this far behind the slab edges
  const ring: P[] = [F.W(0, -WD), [-282.7, 63.8], [-281.1, 70.7], [-294.5, 74.0], [-296.6, 66.7], F.W(L, -WD)];
  const GD = WD + 0.75;                                           // the ground floor's shop interiors go this deep
  const ringG: P[] = [F.W(0, -GD), [-282.7, 63.8], [-281.1, 70.7], [-294.5, 74.0], [-296.6, 66.7], F.W(L, -GD)];
  const g0 = cb.base(ringOut);
  const Fw = F.sub(0, -WD);                                       // on the wall face
  const white = plasterMat('#f1eee8'), peach = plasterMat('#fcdfcc'), band = paintMat('#f1efec', 0.85, 0);
  const clad = panelMat('#ffdcc0'), joint = paintMat('#c7aa8f', 0.9, 0);
  const frameW = paintMat('#f4f4f1', 0.4, 0.1), glass = glassMat('#2c3a46'), shutter = paintMat('#ebeae6', 0.55, 0.15);
  const rail = paintMat('#22362e', 0.5, 0.5), alu = paintMat('#3b3e42', 0.4, 0.5);

  const GT = 3.95, BT = 0.5;                                      // ground floor to the slab's underside; slab band thickness
  cb.mass(white, ccw(ringG), g0 - 0.5, g0 + GT + 0.05);
  cb.mass(white, ccw(ring), g0 + GT, g0 + 13.0);
  // peach skin on the upper fronts, grey slab bands (balcony floors), the fins at both ends and the middle pilaster
  const levels = [GT + BT, GT + BT + 2.85, GT + BT + 5.7];
  cb.box(peach, Fw, 0.3, L - 0.39, 0, 0.02, g0 + levels[0], g0 + 13.0 - BT);
  for (const y of [...levels, 13.0]) cb.box(band, F, -0.02, L + 0.02, -WD, 0, g0 + y - BT, g0 + y);
  cb.box(band, F, 0, 0.3, -WD, 0, g0 + GT, g0 + 13.0);
  cb.box(band, F, L - 0.39, L, -WD, 0, g0, g0 + 13.0);
  cb.box(band, F, 7.6, 8.0, -WD, 0, g0 + GT, g0 + 13.0);
  // roof: flat cap and a low terracotta hip over the front range
  cb.mass(paintMat('#c9c3b8', 0.95, 0), ccw(ring), g0 + 12.98, g0 + 13.02, false);
  rangeRoof(cb, F, L, 12.2, g0 + 13.0, 2.2, 0.05, '#b97a5f');

  // ---- upper floors: railings, door-windows with roller shutters, small casements
  const fr = [[0.5, 1.0, 0.55], [0.85, 0.9, 0.45], [0.6, 0.95, 0.7]];   // shutter drop per floor for A, B, D
  levels.forEach((lv, k) => {
    const y = g0 + lv;
    barRail(cb, F, 0.3, 7.6, y, -0.06, rail);
    barRail(cb, F, 8.0, L - 0.39, y, -0.06, rail);
    cb.solid(F, 0.3, L - 0.39, -WD, 0, y - BT, y);
    const dw = (s: number, w: number, f: number) => cb.win(Fw, s, y + 0.02, w, 2.1, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.06, surround: frameW, sw: 0.12, sp: 0.035, blind: shutter, blindFrac: f });
    dw(2.05, 1.3, fr[k][0]); dw(6.0, 1.5, fr[k][1]); dw(11.35, 1.5, fr[k][2]);
    cb.win(Fw, 8.75, y + 0.95, 1.0, 1.1, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.06, surround: frameW, sw: 0.12, sp: 0.035 });
  });
  // air-conditioning units: on the first-floor balcony and two on the wall by the second-floor west door
  const ac = paintMat('#f0f0ee', 0.5, 0.1), fan = paintMat('#55595d', 0.6, 0.3);
  const acUnit = (s: number, o0: number, y: number) => { cb.box(ac, Fw, s - 0.4, s + 0.4, o0, o0 + 0.3, y, y + 0.55); cb.box(fan, Fw, s - 0.3, s + 0.12, o0 + 0.3, o0 + 0.31, y + 0.08, y + 0.47); };
  acUnit(3.4, 0.02, g0 + levels[0] + 0.02);
  acUnit(12.55, 0.02, g0 + levels[1] + 1.6); acUnit(12.55, 0.02, g0 + levels[1] + 1.0);

  // ---- ground floor (on the wall face), east to west
  const Y = g0, top = g0 + GT;
  const pier = (s0: number, s1: number) => { cb.box(clad, Fw, s0, s1, -0.76, 0.05, Y, top); grooves(cb, Fw, s0, s1, 0.05, Y, top, joint); };
  pier(0, 1.3); pier(4.8, 5.27); pier(6.52, 7.87); pier(12.07, L - 0.39);
  cb.box(paintMat('#f6f6f3', 0.6, 0), Fw, 0.55, 0.8, 0.05, 0.07, Y + 2.2, Y + 2.45);           // little white plaque
  const ceil = paintMat('#ece8e2', 0.8, 0);
  // Diogo Fernandes Sapatarias: glazed shopfront in a dark frame, open glazed door at its east end, shoe shelves inside
  cb.box(paintMat('#cfc8bd', 0.9, 0), Fw, 1.3, 4.8, -0.76, -0.72, Y, top);
  cb.box(ceil, Fw, 1.3, 4.8, -0.76, 0, top - 0.5, top);
  const clear = new THREE.MeshStandardMaterial({ color: '#a9b8c0', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.3, depthWrite: false });
  const shelf = paintMat('#f2f2ef', 0.6, 0);
  for (const yy of [0.5, 0.95, 1.4, 1.85, 2.3]) cb.box(shelf, Fw, 2.4, 4.6, -0.5, -0.2, Y + yy, Y + yy + 0.04);
  for (const ss of [2.4, 3.5, 4.58]) cb.box(shelf, Fw, ss - 0.02, ss + 0.02, -0.5, -0.2, Y + 0.25, Y + 2.4);
  for (let i = 0; i < 21; i++) cb.box(paintMat(['#5a3a2a', '#1f1f22', '#b58a5a', '#8a2f2a'][i % 4], 0.7, 0), Fw, 2.5 + (i % 7) * 0.3, 2.68 + (i % 7) * 0.3, -0.45, -0.25, Y + 0.55 + Math.floor(i / 7) * 0.45, Y + 0.65 + Math.floor(i / 7) * 0.45);
  cb.win(Fw, 1.78, Y + 0.02, 0.9, 2.88, { frame: alu, glass: clear, cols: 1, rows: 1, ft: 0.05 });
  cb.win(Fw, 3.5, Y + 0.25, 2.55, 2.65, { frame: alu, glass: clear, cols: 2, rows: 1, ft: 0.05 });
  cb.box(alu, Fw, 2.23, 4.79, 0, 0.05, Y, Y + 0.25);
  cb.box(alu, Fw, 1.3, 4.8, 0, 0.05, Y + 2.9, Y + 2.98);
  const df = label(1024, 160, '#141516', [{ t: 'Diogo Fernandes', font: '600 92px Arial, sans-serif', color: '#ffffff', x: 40, y: 70, align: 'left' }, { t: 'Sapatarias', font: '600 46px Arial, sans-serif', color: '#ffffff', x: 990, y: 128, align: 'right' }]);
  cb.box(paintMat('#141516', 0.6, 0.1), Fw, 1.95, 4.78, 0.02, 0.06, Y + 2.98, Y + 3.44);
  cb.plane(signMat(df), Fw, 3.365, 0.065, Y + 3.21, 2.8, 0.44);
  const calc = label(1024, 80, '#141516', [{ t: 'CALÇADO PORTUGUÊS', font: '700 54px Arial, sans-serif', color: '#ffffff', y: 42 }]);
  cb.plane(signMat(calc), Fw, 3.5, 0.075, Y + 2.66, 2.45, 0.2);
  // its white awning, pulled out a little under the slab
  const awn = paintMat('#f4f4f1', 0.85, 0);
  cb.box(paintMat('#dcdcd8', 0.6, 0.2), Fw, 1.25, 4.85, 0.02, 0.2, Y + 3.5, Y + 3.72);
  { const P0 = Fw.W(1.25, 0.15), P1 = Fw.W(4.85, 0.15), Q1 = Fw.W(4.85, 0.75), Q0 = Fw.W(1.25, 0.75), ya = Y + 3.6, yb = Y + 3.42;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([P0[0], ya, P0[1], P1[0], ya, P1[1], Q1[0], yb, Q1[1], Q0[0], yb, Q0[1]], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    cb.b.add(new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.85, side: THREE.DoubleSide }), geo); }
  cb.box(awn, Fw, 1.25, 4.85, 0.73, 0.77, Y + 3.3, Y + 3.44);
  // the lobby recess: white door with a dark glazed upper panel, vent grille over it, louvred service door, mailboxes
  cb.box(clad, Fw, 5.27, 6.52, -0.76, -0.7, Y, top);
  cb.box(ceil, Fw, 5.27, 6.52, -0.76, 0, top - 0.3, top);
  cb.box(paintMat('#dcd7cf', 0.8, 0), Fw, 5.27, 6.52, -0.76, 0, Y, Y + 0.03);
  const Fr2 = Fw.sub(0, -0.7);
  door(cb, Fr2, 5.73, Y, 0.82, 2.35, { kind: 'glazed', leaf: '#f1f1ee', surround: paintMat('#f1f1ee', 0.5, 0.1), sw: 0.05, depth: 0.05, threshold: null });
  cb.box(paintMat('#efefec', 0.5, 0.1), Fr2, 5.3, 6.16, 0, 0.04, Y + 2.48, Y + 2.88);
  for (let yy = 2.52; yy < 2.86; yy += 0.05) cb.box(paintMat('#c8c8c4', 0.6, 0.1), Fr2, 5.34, 6.12, 0.04, 0.05, Y + yy, Y + yy + 0.012);
  door(cb, Fr2, 6.29, Y, 0.38, 2.3, { kind: 'shutter', leaf: '#f0f0ee', surround: paintMat('#f0f0ee', 0.5, 0.1), sw: 0.03, depth: 0.03, threshold: null });
  cb.box(paintMat('#9a9c9e', 0.5, 0.4), Fw, 6.44, 6.52, -0.6, -0.15, Y + 1.05, Y + 1.6);
  // electrical cabinet standing on the pavement in front of the pier
  cb.box(paintMat('#dedfdb', 0.6, 0.1), Fw, 6.95, 7.75, 0.05, 0.38, Y, Y + 1.15);
  // Raquel Filipa: big window with curtains, the glazed door, white lettering on the glass; light salon inside
  cb.box(paintMat('#ddd6cc', 0.9, 0), Fw, 7.87, 12.07, -0.76, -0.72, Y, top);
  cb.box(ceil, Fw, 7.87, 12.07, -0.76, 0, top - 0.7, top);
  cb.box(paintMat('#2a2a2c', 0.6, 0.2), Fw, 8.6, 10.2, -0.7, -0.45, Y, Y + 0.85);                  // a salon chair / counter
  cb.box(paintMat('#c9c3bb', 0.4, 0.3), Fw, 8.7, 10.1, -0.72, -0.7, Y + 1.0, Y + 2.0);              // the mirror
  cb.win(Fw, 9.41, Y + 0.08, 3.08, 3.17, { frame: alu, glass: clear, cols: 1, rows: 1, ft: 0.05 });
  const curtain = paintMat('#dcc5bd', 0.9, 0);
  cb.box(curtain, Fw, 7.95, 8.25, -0.2, -0.05, Y + 0.12, Y + 3.2); cb.box(curtain, Fw, 10.55, 10.88, -0.2, -0.05, Y + 0.12, Y + 3.2);
  cb.win(Fw, 11.5, Y + 0.02, 1.08, 3.23, { frame: alu, glass: clear, cols: 1, rows: 2, ft: 0.05 });
  for (let s = 11.12; s < 11.9; s += 0.12) cb.box(paintMat('#b99a62', 0.8, 0), Fw, s, s + 0.04, -0.12, -0.08, Y + 0.3, Y + 2.4);   // bamboo curtain
  cb.box(alu, Fw, 7.87, 12.07, 0, 0.05, Y + 3.25, Y + 3.33);
  const rq = label(1024, 256, null, [{ t: 'RAQUEL FILIPA', font: '700 128px Bahnschrift, "Arial Narrow", Arial, sans-serif', color: '#ffffff', y: 92 }, { t: 'SALÃO DE CABELEIREIRO - HAIR SALON', font: '600 48px Bahnschrift, "Arial Narrow", Arial, sans-serif', color: '#ffffff', y: 196 }]);
  cb.plane(signMat(rq, true), Fw, 9.25, 0.04, Y + 1.95, 2.6, 0.65);
  // the RF services plaque and the meter box on the west pier
  const rf = label(128, 256, '#f4f4f1', [{ t: 'RF', font: '700 54px Arial, sans-serif', color: '#6d6f73', y: 40 }, ...[90, 116, 142, 168, 194, 220].map((y) => ({ t: '—— ———', font: '400 20px Arial', color: '#9a9ca0', y }))]);
  cb.plane(signMat(rf), Fw, 12.45, 0.07, Y + 2.2, 0.4, 0.8);
  cb.box(paintMat('#f2f2ef', 0.5, 0.1), Fw, 12.25, 12.65, 0.05, 0.1, Y + 0.55, Y + 0.85);
}

// ------------------------------------------------------------------------------------------------------------- nº 59
function n59(cb: CB) {
  const E: P = [-298.8, 58.8], W: P = [-310.8, 62.0];
  const ringOut: P[] = [E, [-298.0, 61.6], [-296.6, 66.7], [-308.8, 69.8], W];
  const { F, L } = front(E, W, ringOut);                          // s from the east end
  const g0 = cb.base(ringOut), EAVE = 4.3, D = 0.25;             // the front is a skin D thick, openings cut through it
  const ring: P[] = [F.W(0, -D), [-298.0, 61.6], [-296.6, 66.7], [-308.8, 69.8], F.W(L, -D)];
  const white = plasterMat('#f5f3ed'), blue = paintMat('#b9d1ee', 0.75, 0), blueBase = paintMat('#b2cbe8', 0.8, 0);
  const frameW = paintMat('#f6f6f3', 0.4, 0.1), pale = glassMat('#c6cfcc'), inside = paintMat('#2d3236', 0.9, 0);
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + EAVE);
  // door 59, window, double door, window, the boarded door (east to west)
  const doors: [number, number, 'glazed' | 'double-glazed' | 'boarded'][] = [[1.6, 0.86, 'glazed'], [5.55, 1.36, 'double-glazed'], [10.6, 1.42, 'boarded']];
  const wins: [number, number][] = [[3.3, 0.95], [8.1, 1.08]];
  const DH = 2.3, WY = 0.95, WH = 1.25;
  const doorHoles = doors.map(([s, w]) => [s - w / 2, s + w / 2, g0 - 0.3, g0 + DH] as [number, number, number, number]);
  const holes = [...doorHoles, ...wins.map(([s, w]) => [s - w / 2, s + w / 2, g0 + WY, g0 + WY + WH] as [number, number, number, number])];
  skin(cb, F, white, 0, L, g0 - 0.3, g0 + EAVE, -D, 0, holes);
  skin(cb, F, blueBase, 0, L, g0 - 0.2, g0 + 0.5, 0, 0.03, doorHoles);                        // light-blue base band
  cb.box(blue, F, 0, 0.22, 0, 0.035, g0, g0 + EAVE - 0.2);                                     // blue corner strip (east)
  cb.box(paintMat('#f3f1ea', 0.8, 0), F, -0.05, L + 0.02, 0, 0.09, g0 + EAVE - 0.22, g0 + EAVE - 0.05);   // eave band
  rangeRoof(cb, F, L, 8.0, g0 + EAVE - 0.06, 2.3, 0.3, '#c8704f');
  const surround = (s: number, w: number, y0: number, h: number) => cb.geo(blue, archSurround(w + 0.44, y0 + h + 0.22, 0.38, w, h, y0, 0.035), F, s, 0, g0);
  const Fi = F.sub(0, -0.12);
  for (const [s, w, k] of doors) {
    surround(s, w, 0, DH);
    cb.box(inside, F, s - w / 2, s + w / 2, -D, -D + 0.02, g0, g0 + DH);
    if (k === 'boarded') {
      const news = textTex(256, 512, (x) => {
        x.fillStyle = '#d9ccad'; x.fillRect(0, 0, 256, 512);
        let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 60; i++) { const v = 80 + r() * 90; x.fillStyle = `rgba(${v},${v},${v - 10},0.55)`; x.fillRect(r() * 236, r() * 500, 8 + r() * 60, 4 + r() * 40); }
        x.strokeStyle = 'rgba(90,80,60,0.6)'; x.lineWidth = 2; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 512); x.stroke(); }
        for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 85); x.lineTo(256, i * 85); x.stroke(); }
        x.fillStyle = '#6f8fb5'; x.fillRect(0, 420, 256, 92);
      });
      cb.plane(signMat(news), F, s, -0.1, g0 + DH / 2, w - 0.02, DH);
      cb.box(paintMat('#cfccc4', 0.85, 0), F, s - w / 2 - 0.1, s + w / 2 + 0.1, -D, 0.25, g0 - 0.05, g0 + 0.06);
    } else {
      // white aluminium door(s), pale glass, a kick rail and handles
      cb.win(Fi, s, g0 + 0.02, w, DH - 0.02, { frame: frameW, glass: pale, cols: k === 'double-glazed' ? 2 : 1, rows: 1, ft: 0.08 });
      cb.box(frameW, Fi, s - w / 2, s + w / 2, 0, 0.07, g0, g0 + 0.25);
      for (const e of k === 'double-glazed' ? [-0.12, 0.12] : [w / 2 - 0.14]) cb.box(paintMat('#b8b9b6', 0.3, 0.9), Fi, s + e - 0.015, s + e + 0.015, 0.07, 0.1, g0 + 0.95, g0 + 1.2);
      cb.box(paintMat('#d4d1ca', 0.8, 0), F, s - w / 2 - 0.05, s + w / 2 + 0.05, -D, 0.2, g0 - 0.05, g0 + 0.04);
    }
  }
  for (const [s, w] of wins) {
    surround(s, w, WY, WH);
    cb.box(inside, F, s - w / 2, s + w / 2, -D, -D + 0.02, g0 + WY, g0 + WY + WH);
    cb.win(Fi, s, g0 + WY, w, WH, { frame: frameW, glass: pale, cols: 2, rows: 1, ft: 0.06 });
    cb.box(blue, F, s - w / 2, s + w / 2, -D, 0.0, g0 + WY - 0.02, g0 + WY);                  // the sill in the reveal
  }
  // service boxes and the cable under the eave near the west end, the downpipe against the WSZ pilaster
  cb.box(paintMat('#1d1e20', 0.5, 0.2), F, 10.75, 11.08, 0, 0.14, g0 + 3.0, g0 + 3.38);
  cb.box(paintMat('#4a1f20', 0.6, 0.1), F, 11.4, 11.66, 0, 0.1, g0 + 3.05, g0 + 3.32);
  cb.box(paintMat('#1d1e20', 0.6, 0.1), F, 6.0, L, 0.02, 0.04, g0 + 3.55, g0 + 3.58);
  cb.cyl(paintMat('#efefec', 0.5, 0.1), F, L - 0.25, 0.08, 0.045, 0.045, g0, g0 + EAVE - 0.1, 8);
}

// ------------------------------------------------------------------------------------------------- WSZ corner shop
function wsz(cb: CB) {
  const E: P = [-310.8, 62.0], C: P = [-322.4, 65.1], S: P = [-319.6, 79.8];
  const backPts: P[] = [[-315.3, 79.3], [-309.3, 77.7], [-310.2, 74.3], [-307.8, 73.7], [-308.8, 69.8]];
  const ringOut: P[] = [E, C, S, ...backPts];
  const { F, L } = front(E, C, ringOut);                          // Teófilo Braga front, s from nº 59
  const { F: Fs, L: Ls } = front(C, S, ringOut);                 // Colaço Fernandes side, s from the corner
  const D = 0.3;
  const C2 = X(F.W(0, -D), [F.tx, F.tz], Fs.W(0, -D), [Fs.tx, Fs.tz]);
  const ring: P[] = [F.W(0, -D), C2, Fs.W(Ls, -D), ...backPts];
  const g0 = cb.base(ringOut), H = 4.45;
  const white = plasterMat('#f6f5f1'), amber = paintMat('#eea64e', 0.7, 0);
  const black = paintMat('#1f2023', 0.5, 0.2);
  const clear = new THREE.MeshStandardMaterial({ color: '#a9b8c0', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.3, depthWrite: false });
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + H);
  rangeRoof(cb, F.sub(0, -0.35), L - 0.6, 7.0, g0 + H - 0.2, 1.6, 0.0, '#bb6d50');
  type H4 = [number, number, number, number];
  const fHoles: H4[] = [[1.0, 2.2, g0 + 0.5, g0 + 2.6], [2.95, 6.2, g0 - 0.3, g0 + 2.57], [7.6, 8.4, g0 - 0.3, g0 + 2.6], [9.55, 11.66, g0 - 0.3, g0 + 2.6]];
  skin(cb, F, white, 0, L, g0 - 0.3, g0 + H, -D, 0, fHoles);
  for (const [a, b, ya, yb] of fHoles) cb.box(paintMat('#2c2d2f', 0.9, 0), F, a, b, -D, -D + 0.02, ya, yb);
  // parapet: amber cornice band, the lozenge frieze, amber coping
  cb.box(white, F, 0, L, -0.25, 0, g0 + H, g0 + 4.75);
  cb.box(amber, F, 0, L + 0.06, 0, 0.12, g0 + 3.18, g0 + 3.38);
  cb.box(amber, F, -0.02, L + 0.06, -0.25, 0.1, g0 + 4.6, g0 + 4.78);
  const frieze = textTex(1024, 192, (x) => {
    x.fillStyle = '#f3f1eb'; x.fillRect(0, 0, 1024, 192);
    for (const cx of [256, 768]) {
      x.beginPath(); x.moveTo(cx - 236, 96); x.lineTo(cx, 18); x.lineTo(cx + 236, 96); x.lineTo(cx, 174); x.closePath();
      x.fillStyle = '#e2e0da'; x.fill(); x.lineWidth = 16; x.strokeStyle = '#eea64e'; x.stroke();
    }
  });
  const fm = signMat(frieze);
  cb.plane(fm, F, (0.45 + 6.5) / 2, 0.04, g0 + 3.99, 6.05, 1.1);
  cb.plane(fm, F, (7.2 + 11.8) / 2, 0.04, g0 + 3.99, 4.6, 1.1);
  // amber pilasters: at nº 59 (with a white lozenge near its top), between the bays, at the corner
  const pil = (s0: number, s1: number) => cb.box(amber, F, s0, s1, 0, 0.08, g0, g0 + 4.6);
  pil(0, 0.45); pil(6.5, 7.2); pil(11.82, L + 0.06);
  const loz = new THREE.Shape(); loz.moveTo(0, -0.32); loz.lineTo(0.13, 0); loz.lineTo(0, 0.32); loz.lineTo(-0.13, 0); loz.lineTo(0, -0.32);
  cb.geo(paintMat('#f6f5f1', 0.8, 0), new THREE.ExtrudeGeometry(loz, { depth: 0.02, bevelEnabled: false }), F, 0.225, 0.08, g0 + 4.0);
  // an amber surround: jambs and head (and a panel under a raised window)
  const surround = (s0: number, s1: number, y0: number, y1: number, sw = 0.16) => {
    cb.box(amber, F, s0 - sw, s0, -D, 0.07, g0, g0 + y1 + sw); cb.box(amber, F, s1, s1 + sw, -D, 0.07, g0, g0 + y1 + sw);
    cb.box(amber, F, s0 - sw, s1 + sw, 0, 0.07, g0 + y1, g0 + y1 + sw);
    if (y0 > 0) cb.box(amber, F, s0, s1, 0, 0.07, g0, g0 + y0);
  };
  const Fi = F.sub(0, -0.15);
  // bay 1: the display window (a mannequin in it)
  surround(1.0, 2.2, 0.5, 2.6);
  cb.box(paintMat('#efe6c4', 0.8, 0), F, 1.4, 1.75, -0.28, -0.2, g0 + 0.5, g0 + 2.0);
  cb.win(Fi, 1.6, g0 + 0.5, 1.2, 2.1, { frame: black, glass: clear, cols: 1, rows: 1, ft: 0.05 });
  // bay 2: the wide shop opening with the WSZ fascia over it, the shop lit inside
  surround(2.95, 6.2, 0, 3.12, 0.18);
  cb.box(paintMat('#d8d4cc', 0.9, 0), F, 2.95, 6.2, -D, 0, g0 + 2.5, g0 + 2.57);
  cb.win(Fi, 3.9, g0 + 0.02, 1.9, 2.5, { frame: black, glass: clear, cols: 1, rows: 1, ft: 0.05 });
  door(cb, Fi, 5.5, g0, 1.36, 2.5, { kind: 'double-glazed', leaf: '#232427', surround: black, sw: 0.04, depth: 0.04, threshold: null });
  cb.box(paintMat('#d3cdc3', 0.9, 0), F, 2.95, 6.2, -D + 0.02, -D + 0.03, g0, g0 + 2.5);
  for (let i = 0; i < 6; i++) cb.box(paintMat(['#e9e4d8', '#2f2c2a', '#d1b26a'][i % 3], 0.8, 0), F, 3.1 + i * 0.3, 3.3 + i * 0.3, -D + 0.03, -D + 0.12, g0 + 0.9, g0 + 1.8);
  const wszT = label(512, 128, '#1c1d20', [{ t: 'wsz', font: '800 104px "Segoe UI", Arial, sans-serif', color: '#ffffff', y: 62 }]);
  cb.box(black, F, 2.95, 6.2, 0, 0.06, g0 + 2.57, g0 + 3.12);
  cb.plane(signMat(wszT), F, 4.575, 0.065, g0 + 2.845, 3.2, 0.53);
  // the blade sign by the pilaster at nº 59, sticking out over the pavement
  const blade = label(128, 256, '#1c1d20', [{ t: 'wsz', font: '800 78px "Segoe UI", Arial, sans-serif', color: '#ffffff', y: 128 }]);
  const Fb = F.sub(0.3, 0.06, 1);
  cb.box(black, Fb, 0, 0.5, -0.02, 0.02, g0 + 2.75, g0 + 3.35);
  cb.plane(signMat(blade), Fb, 0.25, 0.025, g0 + 3.05, 0.48, 0.58);
  cb.plane(signMat(blade), Fb, 0.25, -0.025, g0 + 3.05, 0.48, 0.58, { back: true });
  // bay 3: a narrow glazed door, then a wide glazed front
  surround(7.6, 8.4, 0, 2.6);
  door(cb, Fi, 8.0, g0, 0.8, 2.6, { kind: 'glazed', leaf: '#2a2b2e', surround: black, sw: 0.04, depth: 0.05, threshold: null });
  surround(9.55, 11.66, 0, 2.6);
  cb.box(paintMat('#ece9e2', 0.9, 0), F, 9.55, 11.66, -D + 0.02, -D + 0.03, g0, g0 + 2.6);
  cb.win(Fi, 10.6, g0 + 0.02, 2.11, 2.58, { frame: paintMat('#9a9c9f', 0.4, 0.5), glass: clear, cols: 2, rows: 1, ft: 0.05 });
  cb.box(paintMat('#d6d7d3', 0.6, 0.1), F, 11.9, 12.3, 0.08, 0.4, g0, g0 + 1.05);                  // grey box at the corner

  // ---- the side on Rua Dr. José Colaço Fernandes
  const f0 = Ls - 4.2;                                            // the frosted bay at the south end
  const sHoles: H4[] = [[2.0, 4.6, g0 + 0.28, g0 + 2.9], [7.6, 10.0, g0 + 0.28, g0 + 2.9]];
  skin(cb, Fs, white, 0, f0, g0 - 0.3, g0 + H, -D, 0, sHoles);
  cb.box(white, Fs, f0, Ls, -D, 0, g0 - 0.3, g0 + H);
  cb.box(amber, Fs, 0, 0.2, -D, 0.08, g0, g0 + 4.6);
  cb.box(white, Fs, 0, Ls, -0.25, 0, g0 + H, g0 + 4.62);
  cb.box(paintMat('#efeeea', 0.85, 0), Fs, 0, Ls - 4.0, -0.25, 0.06, g0 + 4.58, g0 + 4.66);
  cb.cyl(paintMat('#efefec', 0.5, 0.1), Fs, 0.62, 0.08, 0.05, 0.05, g0, g0 + 4.4, 8);
  const plaque = label(256, 128, '#ffffff', [{ t: 'RUA', font: '600 22px Arial', color: '#284d8c', y: 26 }, { t: 'DR. JOSÉ', font: '600 24px Arial', color: '#284d8c', y: 58 }, { t: 'COLAÇO FERNANDES', font: '600 24px Arial', color: '#284d8c', y: 92 }]);
  cb.box(paintMat('#284d8c', 0.6, 0), Fs, 0.95, 1.65, 0, 0.02, g0 + 2.38, g0 + 2.74);
  cb.plane(signMat(plaque), Fs, 1.3, 0.025, g0 + 2.56, 0.66, 0.33);
  const blinds = textTex(256, 256, (x) => { x.clearRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 16) { x.fillStyle = i % 32 ? '#f1f1ee' : '#dcdcd8'; x.fillRect(i + 2, 0, 11, 256); } });
  const frameD = paintMat('#2f3134', 0.5, 0.4);
  for (const [a, b, ya, yb] of sHoles) {
    cb.box(paintMat('#3a3c3f', 0.9, 0), Fs, a, b, -D, -D + 0.02, ya, yb);
    for (const m of [0.35, 0.5, 0.65]) cb.box(paintMat('#e8e8e6', 0.8, 0), Fs, a + (b - a) * m - 0.15, a + (b - a) * m + 0.15, -D + 0.02, -D + 0.1, ya + 0.1, ya + 1.75);   // mannequins
    cb.plane(signMat(blinds, true), Fs, (a + b) / 2, -0.16, (ya + yb) / 2, b - a, yb - ya);
    cb.box(clear, Fs, a, b, -0.12, -0.11, ya, yb);
    cb.box(frameD, Fs, a - 0.1, a, -0.12, 0.04, ya - 0.1, yb + 0.1); cb.box(frameD, Fs, b, b + 0.1, -0.12, 0.04, ya - 0.1, yb + 0.1);
    cb.box(frameD, Fs, a, b, -0.12, 0.04, ya - 0.1, ya); cb.box(frameD, Fs, a, b, -0.12, 0.04, yb, yb + 0.1);
  }
  cb.box(black, Fs, 2.0, 4.6, 0, 0.06, g0 + 3.1, g0 + 3.7);
  cb.plane(signMat(wszT), Fs, 3.3, 0.065, g0 + 3.4, 2.0, 0.5);
  const Fb2 = Fs.sub(10.35, 0.0, 1);
  cb.box(black, Fb2, 0, 0.5, -0.02, 0.02, g0 + 2.9, g0 + 3.55);
  cb.plane(signMat(blade), Fb2, 0.25, 0.025, g0 + 3.22, 0.48, 0.62);
  cb.plane(signMat(blade), Fb2, 0.25, -0.025, g0 + 3.22, 0.48, 0.62, { back: true });
  for (const [s, y] of [[6.85, 1.6], [6.85, 1.1], [10.6, 2.0], [10.6, 1.45]] as [number, number][]) cb.box(paintMat('#e2e2de', 0.6, 0.1), Fs, s - 0.18, s + 0.18, 0, 0.08, g0 + y, g0 + y + 0.4);
  // the frosted bay: proud white frame, big frosted panes in a dark frame, a terracotta-edged eave
  cb.box(white, Fs, f0, Ls, 0, 0.15, g0, g0 + 4.25);
  cb.box(paintMat('#8a8d90', 0.4, 0.5), Fs, f0 + 0.5, Ls - 0.15, 0.15, 0.2, g0 + 0.15, g0 + 3.35);
  const frost = new THREE.MeshStandardMaterial({ color: '#eef4f0', roughness: 0.3, metalness: 0.05, emissive: '#c9d4cf', emissiveIntensity: 0.25 });
  cb.box(frost, Fs, f0 + 0.6, Ls - 1.75, 0.2, 0.22, g0 + 0.25, g0 + 3.25);
  cb.box(frost, Fs, Ls - 1.65, Ls - 0.25, 0.2, 0.22, g0 + 0.25, g0 + 3.25);
  cb.box(paintMat('#a8442e', 0.7, 0), Fs, f0 - 0.1, Ls, 0, 0.5, g0 + 4.25, g0 + 4.5);
  cb.box(paintMat('#5a2a20', 0.7, 0), Fs, f0 - 0.1, Ls, 0, 0.5, g0 + 4.5, g0 + 4.56);
}

// ------------------------------------------------------------------------------------------------- SUSHICO block
function sushico(cb: CB) {
  // wall lines from the LiDAR (slab/balcony edges 1 m further out); the OSM ring is ~3 m off on the west
  const dS = nrm([0.966, -0.258]), dSW = nrm([0.876, 0.482]), dW = nrm([0.258, 0.966]);
  const pS: P = [-290.258, 114.034], pSW: P = [-306.518, 112.624], pW: P = [-313.1, 98], pE: P = [-281.0, 108];
  const inS: P = [dS[1], -dS[0]], inSW: P = [dSW[1], -dSW[0]];
  const cS = X(pS, dS, pSW, dSW), cW = X(pSW, dSW, pW, dW), cSE = X(pS, dS, pE, dW);
  const cNW: P = [pW[0] + dW[0] * ((94.8 - pW[1]) / dW[1]), 94.8], cNE: P = [pE[0] + dW[0] * ((100.8 - pE[1]) / dW[1]), 100.8];
  const back: P[] = [[-307.5, 94.6], [-307.0, 92.8], [-301.8, 92.6], [-301.5, 101.8], [-297.0, 104.0], [-293.4, 103.9], cNE];
  const ring: P[] = [cNW, ...back, cSE, cS, cW];
  const pS2 = off(pS, inS, 2.0), pSW2 = off(pSW, inSW, 2.0);
  const cS2 = X(pS2, dS, pSW2, dSW), cW2 = X(pSW2, dSW, pW, dW), cSE2 = X(pS2, dS, pE, dW);
  const ring2: P[] = [cNW, ...back, cSE2, cS2, cW2];
  const g0 = cb.base(ring);
  const { F: FS, L: LS } = front(cS, cSE, ring);                 // Rua 5 de Outubro, s from the west corner
  const { F: FD, L: LD } = front(cW, cS, ring);                  // the cut corner, s from its north end
  const { F: FW, L: LW } = front(cNW, cW, ring);                 // Colaço Fernandes, s from Pastelaria Nice
  const cream = plasterMat('#f7edcb'), slabM = paintMat('#f5f4f0', 0.75, 0), mould = paintMat('#eceae4', 0.75, 0);
  const clad = panelMat('#ece0c8'), joint = paintMat('#bcae94', 0.9, 0), granite = stoneMat('#77726e', false, 0.45);
  const frameW = paintMat('#f4f4f1', 0.4, 0.1), glass = glassMat('#2c3a46'), shutter = paintMat('#ecebe6', 0.55, 0.15);
  const balGlass = new THREE.MeshStandardMaterial({ color: '#b4d3c6', transparent: true, opacity: 0.62, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const metal = paintMat('#c9ccce', 0.35, 0.6), dark = paintMat('#2a2726', 0.9, 0);
  const TOP = 13.0, EAVE = 16.3;
  cb.mass(cream, ccw(ring), g0 - 0.5, g0 + TOP);
  cb.mass(cream, ccw(ring2), g0 + TOP - 0.05, g0 + EAVE);
  cb.mass(paintMat('#cfc9bd', 0.95, 0), ccw(ring), g0 + TOP - 0.02, g0 + TOP + 0.02, false);
  cb.mass(paintMat('#c9c3b8', 0.95, 0), ccw(ring2), g0 + EAVE - 0.02, g0 + EAVE + 0.02, false);
  // hip roofs over the set-back top floor: the Rua 5 de Outubro range and the west wing
  const { F: FS2, L: LS2 } = front(cS2, cSE2, ring2);
  rangeRoof(cb, FS2, LS2, 10.0, g0 + EAVE, 2.7, 0.3, '#b98067');
  rangeRoof(cb, FW, Math.min(10.5, LW - 3), 11.2, g0 + EAVE, 2.7, 0.3, '#b98067');

  // a slab band with its moulded underside (the white balcony slabs), from o0 to o1 on frame F
  const slab = (F: Fr, s0: number, s1: number, o1: number, y: number) => {
    cb.box(slabM, F, s0, s1, -0.02, o1, y - 0.22, y);
    cb.box(mould, F, s0 + 0.06, s1 - 0.06, -0.02, o1 - 0.08, y - 0.34, y - 0.22);
    cb.solid(F, s0, s1, 0, o1, y - 0.3, y);
  };
  const dwin = (F: Fr, s: number, y: number, w: number, frac: number) => cb.win(F, s, y + 0.02, w, 2.2, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.06, surround: frameW, sw: 0.1, sp: 0.03, blind: shutter, blindFrac: frac });
  const fracs = [0.35, 0.8, 0.5, 1.0, 0.6, 0.25, 0.9];
  let fi = 0; const nf = () => fracs[fi++ % fracs.length];

  // ---- Rua 5 de Outubro: granite columns every 5.4 m, SUSHICO round the one the photo looks at
  const cam: P = [-287.41, 116.53], h = (334 * Math.PI) / 180;
  const hit = X(cam, [Math.sin(h), -Math.cos(h)], pS, dS);
  const s0 = sOf(FS, hit);                                        // the granite column in the middle of the photo
  const cols: number[] = [];
  const SP = 5.4;
  for (let s = s0 - SP * 6; s < LS - 0.5; s += SP) if (s > 0.5) cols.push(s);
  const Y = g0;
  // the ground-floor wall (shopfronts sit in it), the columns standing out to the slab edge, beige plinth
  cb.box(clad, FS, 0, LS, -0.02, 0.0, Y, Y + 3.7);
  for (const c of cols) cb.box(granite, FS, c - 0.5, c + 0.5, 0, 0.25, Y, Y + 3.78);
  cb.box(granite, FS, 0, 0.5, 0, 0.25, Y, Y + 3.78);
  cb.box(paintMat('#55524f', 0.9, 0), FS, 0, LS, 0, 1.0, Y + 3.64, Y + 3.66);                // the soffit, in shade
  const bays: [number, number][] = [];
  const edges = [0.5, ...cols.map((c) => c), LS];
  for (let i = 0; i < edges.length - 1; i++) bays.push([edges[i] + (i === 0 ? 0 : 0.5), edges[i + 1] - (i === edges.length - 2 ? 0 : 0.5)]);
  for (const [a, b] of bays) {
    if (b - a < 1.2) continue;
    const isSushi = a > s0 - SP - 0.2 && b < s0 + SP + 0.2;
    const mid = (a + b) / 2;
    const g = isSushi ? glassMat('#6a5a50') : glassMat('#4a5660');
    // two windows split by a thin beige pier, on a low beige plinth
    cb.box(clad, FS, a, b, 0, 0.06, Y, Y + 0.4); grooves(cb, FS, a, b, 0.06, Y - 0.25, Y + 0.4, joint, 0.3);
    cb.box(clad, FS, mid - 0.17, mid + 0.17, 0, 0.06, Y, Y + 2.75);
    cb.box(dark, FS, a, b, -0.4, -0.36, Y + 0.4, Y + 2.75);
    for (const [w0, w1] of [[a, mid - 0.17], [mid + 0.17, b]]) {
      if (!isSushi && w0 > s0 + SP && w1 > LS - 1.0) {   // the lobby door at the east end
        door(cb, FS, (w0 + w1) / 2, Y, Math.min(1.2, w1 - w0 - 0.1), 2.5, { kind: 'glazed', leaf: '#b7a98d', surround: clad, sw: 0.05, depth: 0.08 });
        continue;
      }
      cb.win(FS, (w0 + w1) / 2, Y + 0.4, w1 - w0, 2.35, { frame: paintMat('#e6d8c2', 0.7, 0), glass: g, cols: 1, rows: 1, ft: 0.09 });
      if (isSushi) {
        cb.box(paintMat('#b23c34', 0.6, 0), FS, w0 + 0.04, w1 - 0.04, 0.03, 0.035, Y + 1.56, Y + 1.64);   // the red stripe on the glass
        cb.plane(signMat(sushiBand()), FS, (w0 + w1) / 2, 0.036, Y + 0.99, w1 - w0 - 0.2, 1.05);
      }
    }
    cb.box(clad, FS, a, b, 0, 0.08, Y + 2.75, Y + 2.92);
  }
  // SUSHICO's fascia: the red end panel and the white board with the red lettering, on the slab edge
  const f0 = s0 - 4.7, fr = s0 - 2.6, f1 = s0 + 4.0;               // red panel f0..fr, white board fr..f1
  cb.box(paintMat('#f6f6f4', 0.5, 0.05), FS, fr, f1, 1.0, 1.08, Y + 2.92, Y + 3.85);
  cb.box(paintMat('#cf2f2c', 0.5, 0.05), FS, f0, fr, 1.0, 1.08, Y + 2.92, Y + 3.85);
  const sushT = textTex(2048, 400, (x) => {
    x.clearRect(0, 0, 2048, 400); x.fillStyle = '#e2312f';
    x.font = 'italic 900 330px Impact, "Arial Black", sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
    const k = Math.min(1, 1990 / x.measureText('SUSHICO').width); x.font = `italic 900 ${Math.floor(330 * k)}px Impact, "Arial Black", sans-serif`;
    x.fillText('SUSHICO', 1024, 210);
  });
  cb.plane(signMat(sushT, true), FS, s0 + 0.65, 1.085, Y + 3.385, 4.6, 0.9);
  const rest = label(512, 288, '#cf2f2c', [{ t: 'RESTAURANTE', font: '800 66px Arial, sans-serif', color: '#ffffff', y: 144 }]);
  cb.plane(signMat(rest), FS, (f0 + fr) / 2, 1.085, Y + 3.385, fr - f0 - 0.06, 0.88);
  // upper floors: continuous balconies with frosted-glass balustrades, door-windows behind
  for (const lv of [4.0, 7.0, 10.0]) {
    const y = Y + lv;
    slab(FS, -0.02, LS + 0.02, 1.0, y);
    for (const [a, b] of [[0, cols[0]], ...cols.map((c, i) => [c, cols[i + 1] ?? LS])] as [number, number][]) {
      if (b - a < 0.6) continue;
      glassRail(cb, FS, a + 0.05, b - 0.05, y, 1.0, balGlass, metal);
      const n = Math.max(1, Math.round((b - a) / 2.05));
      for (let i = 0; i < n; i++) { const s = a + ((b - a) * (i + 0.5)) / n; if (b - a > 1.6) dwin(FS, s, y, Math.min(1.35, (b - a) / n - 0.5), nf()); }
    }
    for (const c of cols) cb.box(slabM, FS, c - 0.08, c + 0.08, 0, 1.0, y, y + 2.75);   // white dividing fins
  }
  // the terrace in front of the set-back top floor: low white parapet and glass on the wall line
  cb.box(slabM, FS, 0, LS, -0.05, 0.12, Y + TOP, Y + TOP + 0.3);
  glassRail(cb, FS, 0.1, LS - 0.1, Y + TOP + 0.3, 0.1, balGlass, metal);
  { const F2 = front(cS2, cSE2, ring2).F; const n = Math.round(LS2 / 2.6); for (let i = 0; i < n; i++) dwin(F2, (LS2 * (i + 0.5)) / n, Y + TOP, 1.3, nf()); }

  // ---- the cut corner and the Colaço Fernandes side: dark granite columns, shopfronts, stacked balconies
  const side = (F: Fr, L: number, levels: number[], stacks: [number, number][], wins: number[], shopsAt: [number, number][]) => {
    cb.box(clad, F, 0, L, -0.02, 0, Y, Y + 3.7);
    for (const s of [0.4, ...stacks.flatMap(([a, b]) => [a, b]), L - 0.4]) cb.box(granite, F, s - 0.35, s + 0.35, 0, 0.3, Y, Y + 3.78);
    for (const [a, b] of shopsAt) {
      cb.box(dark, F, a, b, -0.4, -0.36, Y + 0.3, Y + 2.8);
      cb.win(F, (a + b) / 2, Y + 0.3, b - a, 2.5, { frame: paintMat('#c7c5c0', 0.4, 0.5), glass: glassMat('#3b464e'), cols: 2, rows: 1, ft: 0.04 });
      cb.box(granite, F, a, b, 0, 0.08, Y + 2.8, Y + 3.0);
    }
    slab(F, 0, L, 1.0, Y + 4.0);
    for (const lv of levels) {
      const y = Y + lv;
      if (lv > 4) for (const [a, b] of stacks) slab(F, a, b, 1.1, y);
      for (const [a, b] of stacks) {
        glassRail(cb, F, a + 0.05, b - 0.05, y, 1.1, balGlass, metal);
        for (const e of [a, b]) cb.panel(balGlass, F.sub(e, 0.55, 1), -0.5, 0.5, y + 0.08, y + 0.95);
        dwin(F, (a + b) / 2 - 0.85, y, 1.3, nf()); dwin(F, (a + b) / 2 + 0.85, y, 1.3, nf());
      }
      for (const s of wins) cb.win(F, s, y + 0.95, 1.1, 1.25, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.06, surround: frameW, sw: 0.1, sp: 0.03, blind: shutter, blindFrac: 0.4, sill: slabM });
    }
  };
  side(FD, LD, [4.0, 7.0, 10.0], [[0.8, 4.4], [LD - 4.4, LD - 0.8]], [LD / 2], [[0.8, LD / 2 - 0.5], [LD / 2 + 0.5, LD - 0.8]]);
  side(FW, LW, [4.0, 7.0, 10.0, 13.0], [[0.9, 4.5], [LW - 4.6, LW - 1.0]], [6.9, 9.6], [[0.8, 4.6], [5.4, 10.6], [11.4, LW - 0.8]]);
  // the TINTAS fascia over the shop next to Pastelaria Nice
  const tintas = label(512, 128, '#1d3f7c', [{ t: 'TINTAS', font: '800 84px Arial, sans-serif', color: '#ffffff', y: 66 }]);
  cb.box(paintMat('#1d3f7c', 0.5, 0.1), FW, 1.9, 3.5, 1.0, 1.06, Y + 3.0, Y + 3.42);
  cb.plane(signMat(tintas), FW, 2.7, 1.065, Y + 3.21, 1.56, 0.4);
}

let sushiTex: THREE.Texture | null = null;
/** The printed food photos on the lower half of SUSHICO's glass (plates of sushi, noodles, chopsticks). */
function sushiBand(): THREE.Texture {
  if (sushiTex) return sushiTex;
  sushiTex = textTex(512, 256, (x) => {
    x.fillStyle = '#231f1d'; x.fillRect(0, 0, 512, 256);
    let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (const [cx, cy, rx] of [[90, 140, 80], [300, 150, 150], [470, 120, 60]]) {
      x.fillStyle = '#e9e6df'; x.beginPath(); x.ellipse(cx, cy, rx, rx * 0.55, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#1c1a19'; x.beginPath(); x.ellipse(cx, cy, rx * 0.86, rx * 0.45, 0, 0, Math.PI * 2); x.fill();
      for (let i = 0; i < rx / 4; i++) { x.fillStyle = r() < 0.6 ? '#f08a5d' : r() < 0.5 ? '#f4f1ea' : '#5c8a3c'; x.beginPath(); x.ellipse(cx + (r() - 0.5) * rx * 1.4, cy + (r() - 0.5) * rx * 0.6, 10 + r() * 10, 7 + r() * 6, r(), 0, Math.PI * 2); x.fill(); }
    }
    x.strokeStyle = '#c9a36b'; x.lineWidth = 5; x.beginPath(); x.moveTo(160, 40); x.lineTo(240, 230); x.moveTo(175, 36); x.lineTo(255, 226); x.stroke();
  });
  return sushiTex;
}

const mod: RefModule = {
  name: 'teofilo-57-59-sushico',
  ids: [376974495, 376974496, 376974497, 376974494, 376974498, 376974499, 376974493, 376974502, 263129385],
  build: (cb) => { n57(cb); n59(cb); wsz(cb); sushico(cb); },
};
export default mod;

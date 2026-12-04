// The two-storey block on the corner of Av. Ministro Duarte Pacheco (west front) and Rua Dr. Teófilo Braga (the
// pedestrian street, north front): "A Económica" shoe shop on the corner, the stair entrance nº 58 and the MEO shop.
// OSM splits it into 374059539 (the house), 374298999 (A Económica), 374299000 (55-A) and 374299002 (the MEO shop's
// "commercial" piece); all four are replaced by this one model. Built from Diogo's photos (Street View 2023-08,
// 2024-09, 2026-05, Look Around 2019-04) on the wall lines the 2024 LiDAR measures (the OSM outline sits ~1.8 m east
// and ~1 m south of the real walls, and its west front stops 7 m short: the real front runs 20.8 m from the corner
// to the taller yellow-trimmed neighbour).
//  - White render, flat roof behind a parapet with a cobalt-blue coping band; upstairs: flush grey aluminium windows
//    with white roller shutters, each with a blue panel from its head up to the coping; long solid white balconies
//    edged with a blue band (the band carries on along the wall between them).
//  - Ground floor clad in grey veined marble, white fascia above it. West front (corner -> south): A Económica's
//    two-pane window under its fascia sign, a steel double door, the glazed stair door nº 58, then MEO under its
//    dark fascia: a roller-shuttered window, the glass door, the big window. North front: the shop's side window
//    under its second sign, two more shopfronts and a steel door; the street lantern on its scroll bracket at the
//    corner.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, ironScroll, paintMat, plasterMat, textTex } from './kit';
import type { RefModule } from './index';

// ---- the measured outline (LiDAR 2024): NW corner, along the north front to the tall neighbour's party wall, its
// line south, the back, the south party wall with the yellow-trimmed neighbour, back up the west front
const C0: P = [-263.35, 49.19];
const NE: P = [-248.45, 45.18];
const E1: P = [-245.2, 58.0];
const E2: P = [-251.0, 59.5];
const E3: P = [-251.3, 67.5];
const SW: P = [-258.07, 69.3];
const RING: P[] = [C0, NE, E1, E2, E3, SW];

// heights above the floor line (metres): marble top, slab/blue band, balcony parapet, upper windows, coping, top
const MT = 2.3, B0 = 3.25, B1 = 3.5, PT = 4.3, WS = 4.15, WH = 5.5, CB0 = 6.55, CB1 = 6.68, TOP = 6.8;
const INSET = 0.3;   // the ground floor's openings are real recesses: the wall behind them sits this far back

/** Offset a ring inward by d (mitred), for the roof cap and the recessed ground floor. */
function insetRing(r: P[], d: number): P[] {
  let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
  const sg = Math.sign(a), n = r.length, out: P[] = [];
  const line = (i: number) => { const p = r[i], q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; const nx = -dz * sg, nz = dx * sg; return { p: [p[0] + nx * d, p[1] + nz * d] as P, dx, dz }; };
  for (let i = 0; i < n; i++) {
    const A = line((i - 1 + n) % n), B = line(i);
    const den = A.dx * B.dz - A.dz * B.dx;
    if (Math.abs(den) < 1e-6) { out.push(B.p); continue; }
    const t = ((B.p[0] - A.p[0]) * B.dz - (B.p[1] - A.p[1]) * B.dx) / den;
    out.push([A.p[0] + A.dx * t, A.p[1] + A.dz * t]);
  }
  return out;
}

// ---- textures (drawn once) ----
let marbleM: THREE.MeshStandardMaterial | null = null;
/** Grey veined marble cladding, slabs 0.6 x 0.6 m (the texture is 2 x 2 slabs at the batch's 1.2 m tile). */
function marble(): THREE.MeshStandardMaterial {
  if (marbleM) return marbleM;
  const S = 512;
  const t = textTex(S, S, (x) => {
    let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const ox = i * 256, oy = j * 256, v = 200 + r() * 18;
      x.fillStyle = `rgb(${v - 4},${v},${v - 1})`; x.fillRect(ox, oy, 256, 256);
      x.save(); x.beginPath(); x.rect(ox, oy, 256, 256); x.clip();
      // cloudy patches, then long wavy veins running on the diagonal (light and dark)
      for (let k = 0; k < 14; k++) { const g = v - 25 + r() * 50; x.fillStyle = `rgba(${g},${g + 3},${g + 2},0.18)`; x.beginPath(); x.ellipse(ox + r() * 256, oy + r() * 256, 20 + r() * 70, 8 + r() * 30, r() * 3, 0, Math.PI * 2); x.fill(); }
      for (let k = 0; k < 9; k++) {
        const light = r() < 0.7; x.strokeStyle = light ? `rgba(238,240,240,${0.35 + r() * 0.4})` : `rgba(92,98,100,${0.25 + r() * 0.35})`;
        x.lineWidth = 0.8 + r() * (light ? 3.5 : 2);
        const y0 = oy + r() * 256; x.beginPath(); x.moveTo(ox - 10, y0);
        x.bezierCurveTo(ox + 80, y0 - 40 + r() * 80, ox + 170, y0 - 120 + r() * 80, ox + 270, y0 - 160 + r() * 100); x.stroke();
      }
      x.restore();
    }
    x.fillStyle = 'rgba(70,74,76,0.85)';
    for (const k of [0, 256]) { x.fillRect(k, 0, 2, S); x.fillRect(0, k, S, 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  marbleM = new THREE.MeshStandardMaterial({ map: t, color: '#faf8f4', roughness: 0.32, metalness: 0.05 });
  return marbleM;
}

/** A men's shoe in profile, toe to the right, fitted in w x h at (x, y). */
function shoe(x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number) {
  const p = (u: number, v: number): [number, number] => [X + u * w, Y + v * h];
  x.beginPath();
  x.moveTo(...p(0.02, 0.78)); x.lineTo(...p(0.04, 0.3)); x.quadraticCurveTo(...p(0.1, 0.12), ...p(0.24, 0.1));
  x.lineTo(...p(0.4, 0.12)); x.quadraticCurveTo(...p(0.52, 0.34), ...p(0.7, 0.4));
  x.quadraticCurveTo(...p(0.95, 0.46), ...p(0.99, 0.72)); x.lineTo(...p(0.97, 0.86)); x.lineTo(...p(0.24, 0.86));
  x.lineTo(...p(0.2, 1.0)); x.lineTo(...p(0.02, 1.0)); x.closePath(); x.fill();
  x.strokeStyle = '#f7f7f4'; x.lineWidth = Math.max(1.5, h * 0.035);
  for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(...p(0.42 + k * 0.06, 0.2 + k * 0.05)); x.lineTo(...p(0.47 + k * 0.06, 0.34 + k * 0.03)); x.stroke(); }
  x.beginPath(); x.moveTo(...p(0.26, 0.76)); x.lineTo(...p(0.97, 0.76)); x.stroke();
}

function signWest(): THREE.CanvasTexture {
  return textTex(2048, 284, (x) => {
    x.fillStyle = '#f8f8f5'; x.fillRect(0, 0, 2048, 284);
    x.strokeStyle = '#2b3f9e'; x.lineWidth = 12; x.strokeRect(6, 6, 2036, 272);
    x.fillStyle = '#1f2c72'; shoe(x, 90, 36, 260, 120); shoe(x, 1700, 36, 260, 120);
    x.fillStyle = '#c49a22'; x.font = 'italic 700 30px "Bahnschrift", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Faro•Olhão•V.R.St.António', 225, 222); x.fillText('Tavira•S.Brás•Portimão', 1830, 222);
    x.fillStyle = '#1f2c72'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.font = '700 228px "Century Gothic", "Bahnschrift", Arial, sans-serif'; x.fillText('A', 470, 236);
    x.font = '700 150px "Century Gothic", "Bahnschrift", Arial, sans-serif'; x.fillText('ECONÓMICA', 640, 224);
  });
}
function signNorth(): THREE.CanvasTexture {
  return textTex(1024, 236, (x) => {
    x.fillStyle = '#f8f8f5'; x.fillRect(0, 0, 1024, 236);
    x.fillStyle = '#2b3f9e'; x.beginPath(); x.ellipse(0, 118, 52, 118, 0, -Math.PI / 2, Math.PI / 2); x.fill();
    x.strokeStyle = '#2b3f9e'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 226);
    x.fillStyle = '#1f2c72'; shoe(x, 380, 22, 300, 104);
    x.fillStyle = '#c49a22'; x.font = 'italic 700 40px "Bahnschrift", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Moda•Qualidade', 530, 158); x.fillText('Baixo Preço', 530, 204);
  });
}
/** The MEO logo (three slanted bars, three bars, a ring) in light metal on transparent. */
function meoLogo(): THREE.CanvasTexture {
  return textTex(512, 160, (x) => {
    x.clearRect(0, 0, 512, 160); x.fillStyle = '#ecece8';
    for (let k = 0; k < 3; k++) { const X = 30 + k * 38; x.beginPath(); x.moveTo(X + 22, 22); x.lineTo(X + 44, 22); x.lineTo(X + 22, 138); x.lineTo(X, 138); x.closePath(); x.fill(); }
    for (let k = 0; k < 3; k++) x.fillRect(190, 22 + k * 48, 100, 20);
    x.lineWidth = 22; x.strokeStyle = '#ecece8'; x.beginPath(); x.arc(392, 80, 47, 0, Math.PI * 2); x.stroke();
  });
}
function plaqueTex(): THREE.CanvasTexture {
  return textTex(256, 140, (x) => {
    x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, 256, 140);
    x.strokeStyle = '#222'; x.lineWidth = 5; x.strokeRect(10, 10, 236, 120);
    x.fillStyle = '#222'; x.font = '600 24px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('AVENIDA', 128, 40); x.fillText('MINISTRO', 128, 70); x.fillText('DUARTE  PACHECO', 128, 100);
  });
}
/** A shop interior seen through the glass: pale walls, shelving, a counter, a screen and a blue poster. */
function interiorTex(): THREE.CanvasTexture {
  return textTex(512, 256, (x) => {
    // a dim room: grey-beige back wall falling off to the sides, a darker floor, shelving and a counter in shadow
    const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#6f6b65'); g.addColorStop(0.5, '#a39d93'); g.addColorStop(1, '#6f6b65');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#4e4b47'; x.fillRect(0, 206, 512, 50);
    let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4; i++) { x.fillStyle = '#5b5852'; x.fillRect(16, 52 + i * 38, 170, 5); for (let k = 0; k < 9; k++) { const v = 70 + r() * 90; x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(20 + k * 19, 34 + i * 38, 12, 18); } }
    x.fillStyle = '#7a6550'; x.fillRect(230, 150, 140, 56); x.fillStyle = '#b9b3a8'; x.fillRect(230, 146, 140, 6);
    x.fillStyle = '#23272c'; x.fillRect(262, 60, 70, 44);
    x.fillStyle = '#3f6f93'; x.fillRect(420, 50, 46, 92);
    for (let k = 0; k < 6; k++) { const X = 30 + r() * 450; x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(X, 0, 30 + r() * 40, 256); }   // reflections
  });
}

function build(cb: CB) {
  const ring = ccw(RING);
  const { F: FW, L: LW } = front(C0, SW, ring);          // west front: s from the corner southward, o out west
  const { F: FN, L: LN } = front(NE, C0, ring);          // north front: s from the party wall westward to the corner
  const nS = (a: number, b: number): [number, number] => [LN - b, LN - a];   // north front: from-the-corner span -> s
  const F0 = (cb.ground(C0) + cb.ground(SW)) / 2;        // floor line (the pavement falls ~0.2 m from N to S)
  const g0 = cb.base(RING);

  const white = plasterMat('#fbfbf9'), soffit = plasterMat('#f1f0ec'), mar = marble();
  cb.b.setUV(mar, 1.4);   // the marble slabs are ~0.7 m
  const blue = paintMat('#7aa3dc', 0.7, 0), panelBlue = paintMat('#b2cbec', 0.8, 0), coping = paintMat('#e9e9e5', 0.7, 0);
  const frameG = paintMat('#8b908f', 0.5, 0.3), frameW = paintMat('#f2f2ef', 0.5, 0.1), roller = paintMat('#f3f3f0', 0.6, 0.1);
  const alu = paintMat('#b7bbbb', 0.35, 0.55), steel = paintMat('#dcddda', 0.45, 0.35), dark = paintMat('#1b1d1e', 0.9, 0);
  const glass = glassMat('#2a3238');
  const glassT = new THREE.MeshStandardMaterial({ color: '#a8bac4', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.75, depthWrite: false });
  const inside = new THREE.MeshStandardMaterial({ map: interiorTex(), emissive: '#ffffff', emissiveMap: interiorTex(), emissiveIntensity: 0.12, roughness: 0.9 });
  const stair = new THREE.MeshStandardMaterial({ color: '#cdcac3', emissive: '#ffffff', emissiveIntensity: 0.1, roughness: 0.9 });
  const blinds = new THREE.MeshStandardMaterial({ color: '#f4f4f1', emissive: '#ffffff', emissiveIntensity: 0.14, roughness: 0.9 });

  // ---- masses: the upper floor on the full outline, the ground floor set back behind the openings ----
  // pull only the two street fronts back by INSET (the ring holds the same vertex objects, in CCW order)
  const gf: P[] = ring.map((p) => p);
  {
    const iC = ring.indexOf(C0), iNE = ring.indexOf(NE), iSW = ring.indexOf(SW);
    const nW: P = [FW.nx, FW.nz], nN: P = [FN.nx, FN.nz];
    gf[iC] = [C0[0] - (nW[0] + nN[0]) * INSET, C0[1] - (nW[1] + nN[1]) * INSET];
    gf[iNE] = [NE[0] - nN[0] * INSET / 0.97, NE[1] - nN[1] * INSET / 0.97];
    gf[iSW] = [SW[0] - nW[0] * INSET / 0.97, SW[1] - nW[1] * INSET / 0.97];
  }
  cb.mass(white, gf, g0 - 0.5, F0 + MT);
  cb.mass(white, ring, F0 + MT, F0 + TOP);
  cb.mass(paintMat('#b4ada3', 0.95, 0), insetRing(ring, 0.22), F0 + TOP - 0.02, F0 + TOP + 0.005, false);   // roof finish inside the parapet
  cb.solid(FW, 0, LW, -INSET, 0.05, g0 - 0.5, F0 + MT);
  cb.solid(FN, 0, LN, -INSET, 0.05, g0 - 0.5, F0 + MT);

  // The yellow-trimmed neighbour to the south (374059538) is still drawn on its OSM outline, ~1.9 m east of and 1.9 m
  // short of the real party wall, which opened a slot beside MEO that isn't there. Plain filler, 0.15 m behind the
  // front line (a real rebuild of that house on the LiDAR line would cover it), up to that house's measured eave.
  {
    const fr: P[] = [FW.W(LW, -0.15), FW.W(LW + 1.96, -0.15), [-256.2, 71.2], [-247.9, 69.2], E3, SW];
    cb.mass(white, ccw(fr), g0 - 0.5, g0 + 11.4);
  }

  // two plant/stair housings on the roof where the LiDAR has them (2 m over the parapet)
  for (const [s0, s1, o0, o1] of [[3.5, 7.5, -11.3, -8.3], [9.4, 12.4, -7.2, -2.8]]) {
    const r: P[] = [FW.W(s0, o0), FW.W(s1, o0), FW.W(s1, o1), FW.W(s0, o1)];
    cb.mass(white, ccw(r), F0 + TOP - 0.1, F0 + 8.9);
    cb.box(coping, FW, s0 - 0.04, s1 + 0.04, o0 - 0.04, o1 + 0.04, F0 + 8.9, F0 + 8.98);
  }

  // ---- the dressing both street fronts share ----
  const dress = (F: Fr, L: number) => {
    cb.box(blue, F, 0, L, 0, 0.025, F0 + B0, F0 + B1);                       // the blue band at slab level
    cb.box(blue, F, -0.02, L, 0, 0.04, F0 + CB0, F0 + CB1);                  // the coping band
    cb.box(coping, F, -0.03, L, 0, 0.06, F0 + CB1, F0 + TOP + 0.02);         // and the white cap over it
  };
  dress(FW, LW); dress(FN, LN);

  // ---- upstairs ----
  /** A window with its roller shutter down `frac` of the way, and the blue panel up to the coping. */
  const upWin = (F: Fr, s: number, w: number, frac: number, frame = frameG) => {
    cb.win(F, s, F0 + WS, w, WH - WS, { frame, glass, cols: 2, rows: 1, ft: 0.06, blind: roller, blindFrac: frac });
    cb.box(panelBlue, F, s - w / 2, s + w / 2, 0, 0.012, F0 + WH, F0 + CB0);
  };
  /** A solid balcony: white slab edged in blue on its three faces, white parapet with a pale coping. */
  const balcony = (F: Fr, s0: number, s1: number, D: number) => {
    const y0 = F0 + B0, y1 = F0 + B1, yt = F0 + PT, e = 0.012, t = 0.12;
    cb.box(soffit, F, s0 + e, s1 - e, 0, D - e, y0, y1);
    cb.box(blue, F, s0, s1, D - e, D, y0, y1); cb.box(blue, F, s0, s0 + e, 0, D, y0, y1); cb.box(blue, F, s1 - e, s1, 0, D, y0, y1);
    cb.box(white, F, s0, s1, D - t, D, y1, yt); cb.box(white, F, s0, s0 + t, 0, D - t, y1, yt); cb.box(white, F, s1 - t, s1, 0, D - t, y1, yt);
    cb.box(coping, F, s0 - 0.01, s1 + 0.01, D - t - 0.01, D + 0.01, yt, yt + 0.04);
    cb.box(coping, F, s0 - 0.01, s0 + t + 0.01, 0, D - t, yt, yt + 0.04); cb.box(coping, F, s1 - t - 0.01, s1 + 0.01, 0, D - t, yt, yt + 0.04);
    cb.solid(F, s0, s1, 0, D, y0, yt);
  };
  // west: six windows, two long balconies with a gap between them
  for (const [s, w, f, fr] of [[4.4, 1.25, 0.88, 0], [6.45, 1.0, 0.92, 0], [9.4, 1.1, 0.85, 0], [12.25, 1.1, 0.65, 0], [15.65, 1.2, 0.85, 0], [18.85, 1.3, 0.3, 1]] as [number, number, number, number][])
    upWin(FW, s, w, f, fr ? frameW : frameG);
  balcony(FW, 3.15, 10.2, 1.0);
  balcony(FW, 11.45, 20.6, 1.0);
  // north (approximate: only seen at a slant): three balconies with two windows each, a window between them
  for (const [c, f] of [[1.0, 0.9], [3.0, 0.85], [4.9, 0.9], [6.9, 0.8], [8.8, 0.9], [10.8, 0.85], [12.8, 0.9], [14.3, 0.8]] as [number, number][])
    upWin(FN, LN - c, 1.0, f);
  for (const [a, b, D] of [[0.3, 3.9, 1.1], [5.9, 9.7, 1.0], [11.8, 15.1, 1.0]] as [number, number, number][]) { const [s0, s1] = nS(a, b); balcony(FN, s0, s1, D); }

  // ---- ground floor: marble piers between real openings ----
  const pier = (F: Fr, s0: number, s1: number) => cb.box(mar, F, s0, s1, -INSET, 0.05, g0 - 0.3, F0 + MT);
  const lintel = (F: Fr, s0: number, s1: number, top: number) => cb.box(mar, F, s0, s1, -INSET, 0.05, F0 + top, F0 + MT);
  const sill = (F: Fr, s0: number, s1: number, h: number) => cb.box(mar, F, s0, s1, -INSET, 0.05, g0 - 0.3, F0 + h);
  /** Shop window set back in the opening: silver frame, mullions, see-through glass, what's behind it. */
  const shopWin = (F: Fr, s0: number, s1: number, y0: number, y1: number, panes: number, back: THREE.Material | 'blinds') => {
    const o = -0.14, ft = 0.06;
    const Fi = F.sub(0, -INSET + 0.005);
    if (back === 'blinds') cb.box(blinds, F, s0, s1, -INSET, -INSET + 0.01, F0 + y0, F0 + y1);
    else cb.plane(back, Fi, (s0 + s1) / 2, 0, F0 + (y0 + y1) / 2, s1 - s0, y1 - y0);
    cb.box(glassT, F, s0, s1, o - 0.01, o, F0 + y0, F0 + y1);
    cb.box(alu, F, s0, s1, o - 0.03, o + 0.03, F0 + y0, F0 + y0 + ft); cb.box(alu, F, s0, s1, o - 0.03, o + 0.03, F0 + y1 - ft, F0 + y1);
    for (let k = 0; k <= panes; k++) { const s = s0 + ((s1 - s0) * k) / panes; cb.box(alu, F, Math.max(s0, s - ft / 2 - (k === 0 ? 0 : 0)), Math.min(s1, s + ft / 2), o - 0.03, o + 0.03, F0 + y0, F0 + y1); }
  };
  /** A door recessed in the marble (the pier sides are its jambs), the leaf just in front of the back wall, a pale
   *  stone step. Kinds the photos show: a steel double door, a frameless glass door, a framed glass shop door. */
  const recessDoor = (F: Fr, s0: number, s1: number, h: number, kind: 'steel2' | 'glass' | 'shop') => {
    const Fi = F.sub(0, -INSET), y = Math.max(F0, cb.ground(F.W((s0 + s1) / 2, 0.3))) + 0.02;
    lintel(F, s0, s1, h + (y - F0));
    cb.box(paintMat('#dad6cc', 0.8, 0), F, s0, s1, -INSET, 0.08, cb.ground(F.W((s0 + s1) / 2, 0.3)) - 0.1, y);   // step
    cb.box(dark, Fi, s0, s1, 0, 0.004, y, y + h);
    if (kind === 'steel2') {
      const m = (s0 + s1) / 2;
      for (const [a, b] of [[s0 + 0.01, m - 0.005], [m + 0.005, s1 - 0.01]]) {
        cb.box(steel, Fi, a, b, 0.004, 0.04, y, y + h - 0.01);
        cb.box(paintMat('#9fa19e', 0.5, 0.4), Fi, a + 0.03, b - 0.03, 0.04, 0.043, y + 0.5, y + 0.52);     // the kick panel's seam
        cb.box(paintMat('#2a2c2d', 0.4, 0.5), Fi, (a < m ? b - 0.12 : a + 0.06), (a < m ? b - 0.06 : a + 0.12), 0.04, 0.06, y + 1.02, y + 1.1);
      }
    } else {
      const fr = kind === 'shop' ? alu : paintMat('#3a3d3e', 0.4, 0.5), ft = kind === 'shop' ? 0.07 : 0.035;
      cb.plane(kind === 'shop' ? inside : stair, Fi, (s0 + s1) / 2, 0.006, y + h / 2, s1 - s0, h);
      cb.box(glassT, Fi, s0, s1, 0.03, 0.04, y, y + h);
      cb.box(fr, Fi, s0, s0 + ft, 0.01, 0.06, y, y + h); cb.box(fr, Fi, s1 - ft, s1, 0.01, 0.06, y, y + h);
      cb.box(fr, Fi, s0, s1, 0.01, 0.06, y + h - ft, y + h); cb.box(fr, Fi, s0, s1, 0.01, 0.06, y, y + (kind === 'shop' ? 0.12 : 0.05));
      const hs = kind === 'shop' ? s0 + 0.14 : s1 - 0.16;
      cb.box(paintMat('#cfd1cf', 0.25, 0.9), Fi, hs - 0.015, hs + 0.015, 0.07, 0.1, y + 0.55, y + 1.65);       // long bar handle
    }
  };

  // west front, from the corner
  const W = FW;
  pier(W, -0.05, 1.4);
  sill(W, 1.4, 6.7, 0.6); lintel(W, 1.4, 6.7, 2.2); shopWin(W, 1.4, 6.7, 0.6, 2.2, 2, 'blinds');     // A Económica
  pier(W, 6.7, 8.15);
  recessDoor(W, 8.15, 9.3, 2.2, 'steel2');
  pier(W, 9.3, 9.85);
  recessDoor(W, 9.85, 10.8, 2.2, 'glass');                                                          // nº 58, the stairs
  pier(W, 10.8, 11.55);
  cb.box(steel, W, 10.92, 11.06, 0.05, 0.09, F0 + 1.3, F0 + 1.55);                                  // entryphone
  // MEO's roller-shuttered window: a white frame and sill round a grey slatted shutter
  sill(W, 11.55, 14.15, 0.55); lintel(W, 11.55, 14.15, 2.2);
  {
    const s0 = 11.55, s1 = 14.15, Fi = W.sub(0, -INSET + 0.12), y0 = F0 + 0.55, y1 = F0 + 2.2;
    cb.box(frameW, W, s0, s1, -INSET, 0.07, y0 - 0.05, y0);
    cb.box(frameW, Fi, s0, s0 + 0.08, 0, 0.06, y0, y1); cb.box(frameW, Fi, s1 - 0.08, s1, 0, 0.06, y0, y1); cb.box(frameW, Fi, s0, s1, 0, 0.06, y1 - 0.08, y1);
    cb.box(paintMat('#bfc4c0', 0.55, 0.35), Fi, s0 + 0.08, s1 - 0.08, 0, 0.02, y0, y1 - 0.08);
    for (let y = y0 + 0.07; y < y1 - 0.1; y += 0.075) cb.box(paintMat('#a3a8a4', 0.55, 0.35), Fi, s0 + 0.08, s1 - 0.08, 0.02, 0.026, y, y + 0.012);
  }
  pier(W, 14.15, 15.35);
  recessDoor(W, 15.35, 16.4, 2.2, 'shop');                                                          // MEO's door
  pier(W, 16.4, 17.45);
  sill(W, 17.45, 20.15, 0.5); lintel(W, 17.45, 20.15, 2.2); shopWin(W, 17.45, 20.15, 0.5, 2.2, 1, inside);
  pier(W, 20.15, LW);
  // the downpipe beside nº 58, the street plaque near the corner, the house number
  cb.cyl(paintMat('#ecece9', 0.6, 0), W, 11.2, 0.1, 0.05, 0.05, F0, F0 + CB0, 10);
  cb.cyl(paintMat('#5d6061', 0.6, 0.2), W, 1.0, 0.09, 0.035, 0.035, F0, F0 + B0, 8);
  cb.plane(plaqueTex(), W, 1.35, 0.03, F0 + 3.78, 0.6, 0.33);
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#2a2a2a'; x.font = '700 44px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('58', 64, 34); }), W, 10.3, 0.005, F0 + 2.55, 0.2, 0.1);
  // A Económica's fascia sign: a shallow white box with the printed face
  cb.box(paintMat('#2b3f9e', 0.5, 0.1), W, 1.72, 6.48, 0, 0.07, F0 + 2.4, F0 + 2.98);
  cb.plane(signWest(), W, 4.1, 0.072, F0 + 2.69, 4.8, 0.6);
  // MEO's dark fascia with the logo over the door
  cb.box(paintMat('#8e9292', 0.6, 0.15), W, 11.45, 20.6, 0, 0.08, F0 + 2.32, F0 + 3.18);
  cb.plane(new THREE.MeshStandardMaterial({ map: meoLogo(), transparent: true, alphaTest: 0.35, roughness: 0.3, metalness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.15 }), W, 15.9, 0.085, F0 + 2.75, 1.5, 0.47);

  // north front, from the corner (s' -> s = LN - s')
  const N = FN, sp = (a: number, b: number) => nS(a, b);
  { const [a, b] = sp(-0.05, 1.0); pier(N, a, b); }
  { const [a, b] = sp(1.0, 3.4); sill(N, a, b, 0.5); lintel(N, a, b, 2.2); shopWin(N, a, b, 0.5, 2.2, 2, inside); }
  { const [a, b] = sp(3.4, 4.3); recessDoor(N, a, b, 2.2, 'shop'); }
  { const [a, b] = sp(4.3, 4.9); pier(N, a, b); }
  { const [a, b] = sp(4.9, 7.8); sill(N, a, b, 0.5); lintel(N, a, b, 2.2); shopWin(N, a, b, 0.5, 2.2, 2, inside); }
  { const [a, b] = sp(7.8, 8.7); recessDoor(N, a, b, 2.2, 'shop'); }
  { const [a, b] = sp(8.7, 9.3); pier(N, a, b); }
  { const [a, b] = sp(9.3, 13.2); sill(N, a, b, 0.5); lintel(N, a, b, 2.2); shopWin(N, a, b, 0.5, 2.2, 3, inside); }
  { const [a, b] = sp(13.2, 13.8); pier(N, a, b); }
  { const [a, b] = sp(13.8, 14.85); recessDoor(N, a, b, 2.2, 'steel2'); }
  { const [a, b] = sp(14.85, LN); pier(N, a, b); }
  { const [a, b] = sp(1.0, 3.7); cb.box(paintMat('#2b3f9e', 0.5, 0.1), N, a, b, 0, 0.07, F0 + 2.38, F0 + 3.02); cb.plane(signNorth(), N, (a + b) / 2, 0.072, F0 + 2.7, b - a + 0.02, 0.66); }
  cb.cyl(paintMat('#5d6061', 0.6, 0.2), N, LN - 0.25, 0.09, 0.035, 0.035, F0, F0 + B0, 8);

  // the street lantern at the corner: a black scroll bracket out over the pedestrian street, a lantern on its end
  {
    const iron = paintMat('#1a1c1d', 0.5, 0.5), s = LN - 0.12, y = F0 + 3.98;
    cb.box(iron, N, s - 0.06, s + 0.06, 0, 0.03, y - 0.28, y + 0.08);                      // wall plate
    cb.box(iron, N, s - 0.02, s + 0.02, 0, 0.78, y, y + 0.04);                              // arm
    cb.plane(ironScroll(), N.sub(s, 0.36, 1), 0, 0, y - 0.12, 0.66, 0.22);                  // the scroll under it
    const lo = 0.72;
    cb.cyl(iron, N, s, lo, 0.05, 0.1, y + 0.04, y + 0.14, 4);
    cb.cyl(new THREE.MeshStandardMaterial({ color: '#f1ead2', emissive: '#fff3d0', emissiveIntensity: 0.25, roughness: 0.3 }), N, s, lo, 0.1, 0.15, y + 0.14, y + 0.52, 4);
    cb.cyl(iron, N, s, lo, 0.17, 0.05, y + 0.52, y + 0.66, 4);
    cb.cyl(iron, N, s, lo, 0.02, 0.01, y + 0.66, y + 0.76, 6);
  }
}

const mod: RefModule = {
  name: 'teofilo-meo-economica',
  ids: [374059539, 374298999, 374299000, 374299002],
  build,
};
export default mod;

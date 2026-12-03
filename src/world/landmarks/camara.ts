// Câmara Municipal (Paços do Concelho), the whole east side of the Praça Marquês de Pombal (OSM 263077464 and
// its courtyard wing 287017802). Rebuilt 2008 (Walter Rossa) to the 1775 design: "três pisos, o último sobradado",
// white walls, stone pilaster corners, base and cornice all round, evenly spaced rectangular openings with stone
// surrounds, a four-pitch tile roof (SIPA IPA.00009967).
// Measured, not guessed:
//  - 2024 DGT LiDAR (sampled every 0.25 m in the praça frame): the old front wing is 57.5 x 9.4 m, wall plane at
//    e = 37.6, eaves 7.2 m, ridge 10.15 m, hips at both ends; six dormers on the front slope, symmetric about the
//    centre (±4.2, ±12.6, ±21.0 m); behind it a T-shaped modern part: a 14 m wide central wing (zinc hip, ridge
//    11.0 m) and a one-storey ring (ridge 4.7 m) round two 6.3 m high courts, all zinc in the 2023 ortho.
//  - Photos (Commons c047/c048/c049 Vitor Oliveira & Jacl, Mapillary 237672174806227/260304759158189 micmin1972,
//    SIPA fotos 00866491-500): 13 bays; ground floor W W arch W W W entrance W W W arch W W, upper floor all
//    windows; skeleton clock (12/3/6/9) between the 2nd and 3rd upper bays from the south; the steel lettering
//    "CÂMARA MUNICIPAL" north of the plain square entrance; nine white flagpoles on the pavement; dormers with a
//    stone front and long glazed cheeks under small hipped tile roofs; the rear arcade of round arches in Lioz
//    limestone with zinc roofs and dark metal louvres above. End walls have two bays per floor.
import * as THREE from 'three';
import { Batch, trs } from './kit';
import {
  Face, Hole, Palette, RoofOpts, beirado, capTiles, cornice, facet, lit, rangeRoof, rnd, textTex, V3,
} from './pombaline';

export const CAMARA_BUILDINGS = [263077464, 287017802];

// Praça-frame geometry (e = east along the grid, s = south), from the LiDAR.
const E0 = 37.6, E1 = 47.0, SN = -27.6, SS = 29.9, SC = (SN + SS) / 2, HL = (SS - SN) / 2, D = E1 - E0;
const EAVE = 7.2, RIDGE = 10.15, BOT = -1.5, T = 0.3;
const PL = 1.0;                         // plinth top
const GW = { y0: 1.2, h: 1.6 };         // ground-floor windows (SIPA 00866491 scaled: glass 1.23-2.79 m)
const UW = { y0: 4.45, h: 1.78 };       // first-floor windows (glass 4.46-6.20 m)
const WW = 0.82;                        // window opening width (glass 0.79 m)
const SB = { y0: 3.62, y1: 3.86 };      // string course
const BAY = 4.2;
const BAYS = Array.from({ length: 13 }, (_, k) => (k - 6) * BAY);
const ARCH = { w: 1.3, y0: 0.12, crown: 3.35 };
const ENT = { w: 2.3, h: 3.15, depth: 0.95 };
const QW = 0.78;                        // corner pilaster width

export interface Collide { (e: number, s: number, y: number, he: number, hy: number, hs: number): void }

/** Half-annulus (arch band) of inner radius r, width k, extruded `depth` along +z. */
function archBand(r: number, k: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + k, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.absarc(0, 0, r, Math.PI, 0, true);
  s.lineTo(r + k, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 });
}

/** Everything of the town hall, in the praça frame, base at gy. */
export function camara(b: Batch, pal: Palette, roof: THREE.Material, caps: THREE.Material, gy: number, collide: Collide) {
  const zinc = lit(new THREE.MeshStandardMaterial({ color: '#868d90', roughness: 0.42, metalness: 0.55 }));
  const zincSeam = lit(new THREE.MeshStandardMaterial({ color: '#9da4a6', roughness: 0.35, metalness: 0.6 }));
  const louvre = lit(new THREE.MeshStandardMaterial({ color: '#2a2e30', roughness: 0.55, metalness: 0.45 }));
  const liozBlock = pal.quoin;
  const frame = pal.dark;
  const glassOf = (i: number) => (rnd(i, 7) < 0.4 ? pal.glassLit : pal.glass);

  const F = new Face(b, E0, SC, 0, 1, gy);                     // front, u = s - SC (south = +u), n = west
  const S = new Face(b, (E0 + E1) / 2, SS, 1, 0, gy);          // south end, u = e - centre
  const N = new Face(b, (E0 + E1) / 2, SN, -1, 0, gy);         // north end, u = centre - e
  const R = new Face(b, E1, SC, 0, -1, gy);                    // rear (courtyard side)

  // ---------------- body + front skin with real openings ----------------
  const holes: Hole[] = [];
  const archAt = [-2 * BAY * 2, 2 * BAY * 2];                  // bays 3 and 11 (u = ∓16.8)
  BAYS.forEach((u, k) => {
    holes.push({ u0: u - WW / 2, u1: u + WW / 2, y0: UW.y0, y1: UW.y0 + UW.h });
    if (k === 6) holes.push({ u0: -ENT.w / 2, u1: ENT.w / 2, y0: BOT, y1: ENT.h });
    else if (archAt.includes(u)) holes.push({ u0: u - ARCH.w / 2, u1: u + ARCH.w / 2, y0: ARCH.y0, y1: ARCH.crown, arch: true });
    else holes.push({ u0: u - WW / 2, u1: u + WW / 2, y0: GW.y0, y1: GW.y0 + GW.h });
  });
  F.skin(pal.wall, -HL, HL, BOT, EAVE, T, holes);
  // body, split round the deep entrance recess
  F.span(pal.wall, -HL + T, -ENT.w / 2, BOT, EAVE, -D, -T);
  F.span(pal.wall, ENT.w / 2, HL - T, BOT, EAVE, -D, -T);
  F.span(pal.wall, -ENT.w / 2, ENT.w / 2, ENT.h, EAVE, -D, -T);
  F.span(pal.wall, -ENT.w / 2, ENT.w / 2, BOT, ENT.h, -D, -ENT.depth);
  // end skins (two bays each) + their openings
  const endBays = [-2.25, 2.25];
  for (const E of [S, N]) {
    const eh: Hole[] = [];
    for (const u of endBays) {
      eh.push({ u0: u - WW / 2, u1: u + WW / 2, y0: GW.y0, y1: GW.y0 + GW.h });
      eh.push({ u0: u - WW / 2, u1: u + WW / 2, y0: UW.y0, y1: UW.y0 + UW.h });
    }
    E.skin(pal.wall, -D / 2 + T, D / 2, BOT, EAVE, T, eh);
  }

  // ---------------- stonework ----------------
  const doorGaps: [number, number][] = [[-ENT.w / 2, ENT.w / 2], ...archAt.map((u) => [u - ARCH.w / 2 - 0.22, u + ARCH.w / 2 + 0.22] as [number, number])];
  F.band(pal.stone, -HL, HL, BOT, PL, 0.07, doorGaps);
  F.band(pal.stone, -HL, HL, PL, PL + 0.06, 0.1, doorGaps);                        // plinth cap
  for (const E of [S, N]) {
    E.band(pal.stone, -D / 2, D / 2 + 0.07, BOT, PL, 0.07);
    E.span(pal.stone, -D / 2, D / 2 + 0.1, PL, PL + 0.06, -0.05, 0.1);
  }
  // string course between the pilasters
  F.band(pal.stone, -HL + QW, HL - QW, SB.y0, SB.y1, 0.09);
  for (const E of [S, N]) E.band(pal.stone, -D / 2 + QW, D / 2 - QW, SB.y0, SB.y1, 0.09);
  // corner pilasters: coursed blocks on both faces, alternately long and short (as built in 2008)
  const courses = 12, cy0 = PL + 0.06, cy1 = EAVE - 0.5, ch = (cy1 - cy0) / courses;
  for (let c = 0; c < courses; c++) {
    const y = cy0 + c * ch, long = c % 2 === 0;
    for (const s of [-1, 1]) {
      // front face at both ends
      const ex = long ? 0.12 : 0;
      F.span(liozBlock, s > 0 ? HL - QW - ex : -HL - 0.08, s > 0 ? HL + 0.08 : -HL + QW + ex, y + 0.012, y + ch - 0.012, -0.05, 0.08);
      // end faces at the front and rear corners
      for (const E of [S, N]) {
        const front = E === S ? -D / 2 : D / 2;                         // u of the front corner on that face
        const fs = Math.sign(front);
        const ex2 = long ? 0 : 0.12;
        E.span(liozBlock, fs < 0 ? front - 0.08 : front - QW - ex2, fs < 0 ? front + QW + ex2 : front + 0.08, y + 0.012, y + ch - 0.012, -0.05, 0.08);
        const rear = -front, rs = Math.sign(rear);
        E.span(liozBlock, rs < 0 ? rear : rear - QW, rs < 0 ? rear + QW : rear, y + 0.012, y + ch - 0.012, -0.05, 0.06);
      }
    }
  }
  // joints behind the blocks (mortar line colour = stone)
  for (const s of [-1, 1]) F.span(pal.stone, s > 0 ? HL - QW - 0.1 : -HL, s > 0 ? HL : -HL + QW + 0.1, cy0, cy1, -0.05, 0.065);
  for (const E of [S, N]) for (const s of [-1, 1]) E.span(pal.stone, s > 0 ? D / 2 - QW - 0.1 : -D / 2, s > 0 ? D / 2 + 0.07 : -D / 2 + QW + 0.1, cy0, cy1, -0.05, 0.055);
  // cornice all round (wraps the corners)
  cornice(F, pal.stone, -HL - 0.3, HL + 0.3, EAVE);
  for (const E of [S, N]) cornice(E, pal.stone, -D / 2 - 0.3, D / 2 + 0.3, EAVE);
  cornice(R, pal.stone, -HL - 0.3, HL + 0.3, EAVE);

  // ---------------- windows ----------------
  let wi = 0;
  const modernWindow = (G: Face, u: number, y0: number, h: number) => {
    G.surround(pal.stone, u, y0, WW, h, 0.22, 0.05);
    G.window(frame, glassOf(wi++), u, y0, WW, h, { inset: 0.17, sashes: 1, cols: 1, rows: 1, fw: 0.06 });
    G.span(frame, u - WW / 2 + 0.06, u + WW / 2 - 0.06, y0 + 0.06, y0 + 0.1, -0.17, -0.12);   // inner sash rail
    G.span(pal.stone, u - WW / 2, u + WW / 2, y0 - 0.02, y0 + 0.03, -T, 0.0);                  // stone inner sill
  };
  BAYS.forEach((u, k) => {
    modernWindow(F, u, UW.y0, UW.h);
    if (k !== 6 && !archAt.includes(u)) modernWindow(F, u, GW.y0, GW.h);
  });
  for (const E of [S, N]) for (const u of endBays) { modernWindow(E, u, GW.y0, GW.h); modernWindow(E, u, UW.y0, UW.h); }

  // round-arched doors: stone jambs + arch band, glazed door with a fanlight
  for (const u of archAt) {
    const r = ARCH.w / 2, spring = ARCH.crown - r, k = 0.22;
    for (const s of [-1, 1]) F.box(pal.stone, k, spring - ARCH.y0, 0.1, u + s * (r + k / 2), ARCH.y0, 0.025);
    F.add(pal.stone, archBand(r, k, 0.1), u, spring, -0.025);
    F.box(pal.stone, 0.24, 0.3, 0.12, u, ARCH.crown - 0.06, 0.03);                         // keystone
    F.box(pal.stone, ARCH.w + 0.1, 0.12, T + 0.25, u, 0, 0.1 - (T + 0.25) / 2 + 0.06);         // step
    const n = -0.16;
    F.box(frame, ARCH.w, 0.07, 0.08, u, spring - 0.04, n);                                       // transom
    for (const s of [-1, 1]) F.box(frame, 0.07, spring - ARCH.y0, 0.08, u + s * (r - 0.035), ARCH.y0, n);
    F.box(frame, 0.06, spring - ARCH.y0, 0.08, u, ARCH.y0, n);                                   // meeting stiles
    F.box(glassOf(wi++), ARCH.w, spring - ARCH.y0, 0.02, u, ARCH.y0, n - 0.03);
    F.add(pal.glass, new THREE.CircleGeometry(r, 20, 0, Math.PI), u, spring, n - 0.02);
    F.add(frame, new THREE.TorusGeometry(r - 0.03, 0.035, 5, 20, Math.PI), u, spring, n);
    for (const s of [-1, 1]) F.box(frame, 0.02, 0.06, 0.04, u + s * 0.08, 1.05, n + 0.05);   // pulls
  }

  // the entrance: deep plain reveal, glass doors at the back, steel lettering and the town's mark beside it
  {
    const n = -ENT.depth + 0.02;
    F.span(pal.glass, -ENT.w / 2, ENT.w / 2, 0, ENT.h, n, n + 0.02);
    F.span(frame, -ENT.w / 2, ENT.w / 2, ENT.h - 0.5, ENT.h - 0.42, n, n + 0.07);
    for (const u of [-ENT.w / 2 + 0.04, -0.03, 0.03, ENT.w / 2 - 0.04]) F.span(frame, u - 0.04, u + 0.04, 0, ENT.h, n, n + 0.07);
    for (const s of [-1, 1]) F.span(pal.iron, s * 0.15 - 0.015, s * 0.15 + 0.015, 0.8, 1.6, n + 0.07, n + 0.12);
    F.span(pal.stone, -ENT.w / 2, ENT.w / 2, -0.2, 0.04, n, 0.15);                               // threshold
    const tex = textTex(1024, 512, (x) => {
      x.clearRect(0, 0, 1024, 512);
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = '600 205px "Times New Roman", Georgia, serif';
      const line = (t: string, y: number) => {
        x.fillStyle = 'rgba(40,40,40,0.55)'; x.fillText(t, 520, y + 7); // shadow on the wall
        x.fillStyle = '#9c9fa1'; x.fillText(t, 512, y);
        x.lineWidth = 3; x.strokeStyle = '#5f6264'; x.strokeText(t, 512, y);
      };
      x.save(); x.scale(1, 1); line('CÂMARA', 215); x.restore();
      x.save(); x.translate(512, 0); x.scale(0.86, 1); x.translate(-512, 0); line('MUNICIPAL', 450); x.restore();
    });
    const letters = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, roughness: 0.35, metalness: 0.6 });
    b.setUV(letters, 1, true);
    F.add(letters, new THREE.PlaneGeometry(2.25, 1.12), -2.35, 2.78, 0.03, 0);
    const mark = textTex(256, 256, (x) => {
      x.clearRect(0, 0, 256, 256);
      x.fillStyle = '#86898b'; x.font = '700 86px Arial, sans-serif'; x.textAlign = 'center';
      x.fillText('VR', 92, 100); x.fillText('SA', 92, 182);
      x.font = '600 19px Arial, sans-serif'; x.textAlign = 'left';
      x.fillText('VILA REAL', 10, 222); x.fillText('DE SANTO ANTÓNIO', 10, 246);
    });
    const markMat = new THREE.MeshStandardMaterial({ map: mark, transparent: true, alphaTest: 0.25, roughness: 0.4, metalness: 0.5 });
    b.setUV(markMat, 1, true);
    F.add(markMat, new THREE.PlaneGeometry(0.55, 0.55), -2.95, 1.95, 0.03, 0);
  }

  // skeleton clock between the 2nd and 3rd first-floor bays from the south (numerals 12/3/6/9 and two hands)
  {
    const u = (BAYS[11] + BAYS[10]) / 2, y = 5.35, n = 0.03;
    const dial = textTex(512, 512, (x) => {
      x.clearRect(0, 0, 512, 512);
      x.fillStyle = '#1d1e1f'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '500 74px Georgia, "Times New Roman", serif';
      x.fillText('12', 256, 58); x.fillText('3', 456, 256); x.fillText('6', 256, 456); x.fillText('9', 56, 256);
      x.strokeStyle = 'rgba(30,30,30,0.35)'; x.lineWidth = 3; x.beginPath(); x.arc(256, 256, 196, 0, Math.PI * 2); x.stroke();
    });
    const dm = new THREE.MeshStandardMaterial({ map: dial, transparent: true, alphaTest: 0.2, roughness: 0.5, metalness: 0.4 });
    b.setUV(dm, 1, true);
    F.add(dm, new THREE.PlaneGeometry(2.4, 2.4), u, y, n, 0);
    const hand = (len: number, w: number, ang: number, nn: number) => {
      const a: [number, number, number] = [u - Math.sin(ang) * 0.12, y - Math.cos(ang) * 0.12, nn];
      const c: [number, number, number] = [u + Math.sin(ang) * len, y + Math.cos(ang) * len, nn];
      F.beam(pal.iron, a, c, 0.025, w);
    };
    hand(0.6, 0.07, (Math.PI * 2 * 1.6) / 12, 0.06);      // hour hand ~1:40 as photographed
    hand(0.85, 0.05, (Math.PI * 2 * 8) / 12, 0.09);       // minute hand
    F.add(pal.iron, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), u, y, 0.07, 0, 1, 1, 1, Math.PI / 2);
  }

  // ---------------- roof, dormers, weathervane ----------------
  const ro: RoofOpts = { u0: -HL, u1: HL, D, eave: EAVE, ridge: RIDGE, over: 0.45, roof, caps, gable: pal.wall };
  const { k } = rangeRoof(F, ro);
  const dormerU = [-5, -3, -1, 1, 3, 5].map((i) => i * BAY);
  for (const u of dormerU) camaraDormer(F, pal, roof, caps, u, k);
  {
    const u = BAYS[10], n = -D / 2, y = RIDGE + 0.12;
    F.box(pal.iron, 0.05, 1.5, 0.05, u, y, n);
    F.add(pal.iron, new THREE.SphereGeometry(0.07, 8, 6), u, y + 0.55, n);
    F.box(pal.iron, 0.9, 0.025, 0.025, u, y + 0.75, n); F.box(pal.iron, 0.025, 0.025, 0.9, u, y + 0.75, n);
    F.add(pal.iron, new THREE.ConeGeometry(0.08, 0.22, 4), u + 0.42, y + 1.35, n, 0, 1, 1, 1, 0, -Math.PI / 2);
    F.box(pal.iron, 0.8, 0.02, 0.02, u, y + 1.35, n);
    F.box(pal.iron, 0.02, 0.22, 0.2, u - 0.36, y + 1.24, n);
  }

  // ---------------- flagpoles on the pavement ----------------
  const flagCols = ['#f1f1ee', '#8cc63f', '#3f8fcf', '#1f8a43'];
  for (let i = 0; i < 9; i++) {
    const u = 1.6 + i * 1.6, n = 1.4, h = 8.6;
    F.add(pal.white, new THREE.CylinderGeometry(0.04, 0.06, h, 10), u, h / 2, n);
    F.add(pal.white, new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), u, 0.05, n);
    F.add(pal.iron, new THREE.CylinderGeometry(0.09, 0.08, 0.06, 12), u, h + 0.02, n);
    collide(E0 - n, SC + u, 4, 0.08, 4, 0.08);
    const fi = i - 3;
    if (fi >= 0 && fi < 4) {
      const fm = lit(new THREE.MeshStandardMaterial({ color: flagCols[fi], roughness: 0.85, side: THREE.DoubleSide }));
      // no wind in the photos: the cloth hangs limp from the halyard down the pole, its free edge folding in
      const g = new THREE.PlaneGeometry(0.85, 1.7, 8, 8);
      g.translate(0.425, -0.85, 0);
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), y = pos.getY(v), t = x / 0.85, d = -y / 1.7;   // t across, d down
        const sw = 0.55 + 0.45 * (1 - d);                                    // narrower towards the foot
        pos.setXYZ(v, x * sw * 0.8, y - t * t * 0.25, Math.sin(t * 3.2 + d * 2.0 + fi) * 0.1 * t);
      }
      g.computeVertexNormals();
      F.add(fm, g, u + 0.06, h - 0.2, n, -Math.PI / 2 + 0.5 * (fi - 1.5));
    }
  }

  // ---------------- the modern rear: ring arcade, dark louvred courts, central zinc wing ----------------
  const L = (e0: number, e1: number, y0: number, y1: number, s0: number, s1: number, m: THREE.Material) => {
    if (e1 - e0 < 0.001 || s1 - s0 < 0.001 || y1 - y0 < 0.001) return;
    b.add(m, new THREE.BoxGeometry(e1 - e0, y1 - y0, s1 - s0), trs((e0 + e1) / 2, gy + (y0 + y1) / 2, (s0 + s1) / 2));
  };
  const RE = 59.3, RN = SN, RS = SS, CN = -21.6, CS = 23.6, RW = 53.3, CWN = -6.8, CWS = 7.2;
  const ringEave = 3.4, ringRidge = 4.7, courtH = 6.3;
  // ring walls (Lioz ashlar) with the arcade on the outside
  // blind = which end's first arch is only incised in the stone (SIPA 00866496: next to the old wing, and at the
  // corners, the Lioz wall carries the outline of an arch instead of an opening)
  const arcadeFace = (G: Face, u0: number, u1: number, blind: 'L' | 'R' | 'LR' | '' = '') => {
    const span = u1 - u0, n = Math.max(1, Math.round(span / 3.7)), step = span / n, ow = Math.min(2.5, step - 0.9);
    const hs: Hole[] = [];
    for (let i = 0; i < n; i++) {
      const u = u0 + step * (i + 0.5);
      if ((i === 0 && blind.includes('L')) || (i === n - 1 && blind.includes('R'))) {
        const r = ow / 2;
        G.add(pal.dark, archBand(r, 0.025, 0.02), u, 3.05 - r, 0.0);
        for (const sg of [-1, 1]) G.span(pal.dark, u + sg * (r + 0.0125) - 0.0125, u + sg * (r + 0.0125) + 0.0125, 0.1, 3.05 - r, 0.0, 0.02);
        continue;
      }
      hs.push({ u0: u - ow / 2, u1: u + ow / 2, y0: 0.1, y1: 3.05, arch: true });
    }
    G.skin(liozBlock, u0, u1, BOT, ringEave, 0.35, hs);
    for (let k = 1; k < 4; k++) G.span(pal.stone, u0, u1, k * 0.95 - 0.012, k * 0.95 + 0.012, -0.02, 0.003);   // panel joints
    for (const h of hs) {
      const u = (h.u0 + h.u1) / 2, r = ow / 2, spring = h.y1 - r;
      G.span(pal.glass, h.u0, h.u1, h.y0, spring, -0.25, -0.23);
      G.add(pal.glass, new THREE.CircleGeometry(r, 20, 0, Math.PI), u, spring, -0.24);
      G.span(frame, h.u0, h.u1, spring - 0.05, spring + 0.02, -0.26, -0.2);
      G.span(frame, h.u0, h.u1, 0.85, 0.9, -0.26, -0.2);
      for (const s of [-1, 0, 1]) G.span(frame, u + s * (r - 0.03) - 0.03, u + s * (r - 0.03) + 0.03, h.y0, spring, -0.26, -0.2);
      G.add(liozBlock, archBand(r, 0.04, 0.06), u, spring, -0.02);
    }
    G.span(liozBlock, u0, u1, ringEave - 0.18, ringEave, -0.05, 0.08);   // eave band
  };
  const FE = new Face(b, RE, 0, 0, -1, gy);                    // east, u = -s
  arcadeFace(FE, -RS, -RN, 'LR');
  const FN = new Face(b, (E1 + RE) / 2, RN, -1, 0, gy);        // north, u = -(e - mid)
  arcadeFace(FN, -(RE - E1) / 2, (RE - E1) / 2, 'R');
  const FS = new Face(b, (E1 + RE) / 2, RS, 1, 0, gy);         // south
  arcadeFace(FS, -(RE - E1) / 2, (RE - E1) / 2, 'L');
  L(E1, RE - 0.35, BOT, ringEave, RN + 0.35, CN, liozBlock);
  L(E1, RE - 0.35, BOT, ringEave, CS, RS - 0.35, liozBlock);
  L(RW, RE - 0.35, BOT, ringEave, CN, CS, liozBlock);
  // ring roofs: zinc double pitch with standing seams (hips at the outer corners)
  const zincRoof = (G: Face, u0: number, u1: number, d: number, hipL: boolean, hipR: boolean) => {
    rangeRoof(G, { u0, u1, D: d, eave: ringEave, ridge: ringRidge, over: 0.25, hipL, hipR, roof: zinc, caps: zincSeam, gable: liozBlock, beirado: false });
    const kk = (ringRidge - ringEave) / (d / 2);
    for (let u = u0 + (hipL ? d / 2 : 0) + 0.3; u < u1 - (hipR ? d / 2 : 0) - 0.2; u += 0.55) for (const side of [0, 1]) {
      const n0 = side ? -d - 0.2 : 0.2, n1 = -d / 2;
      const y0 = ringEave - 0.2 * kk + 0.02;
      G.beam(zincSeam, [u, y0, n0], [u, ringRidge + 0.02, n1], 0.025, 0.04);
    }
  };
  zincRoof(FE, -CS, -CN, RE - RW, false, false);
  zincRoof(FN, -(RE - E1) / 2, (RE - E1) / 2, CN - RN, true, false);
  zincRoof(FS, -(RE - E1) / 2, (RE - E1) / 2, RS - CS, false, true);
  // dark louvred courts (6.3 m) with a railing round their roof terraces
  for (const [s0, s1] of [[CN, CWN], [CWS, CS]]) {
    L(E1, RW, BOT, courtH, s0, s1, louvre);
    L(E1 - 0.02, RW + 0.02, courtH, courtH + 0.08, s0 - 0.02, s1 + 0.02, zincSeam);
    for (let y = ringRidge - 0.2; y < courtH - 0.1; y += 0.2) {
      L(E1, RW + 0.06, y, y + 0.05, s0 - 0.06, s0, louvre);
      L(E1, RW + 0.06, y, y + 0.05, s1, s1 + 0.06, louvre);
      L(RW, RW + 0.06, y, y + 0.05, s0, s1, louvre);
    }
    const rail = (e0: number, s0_: number, e1: number, s1_: number) => {
      const a = V3(e0, gy + courtH + 1.0, s0_), c = V3(e1, gy + courtH + 1.0, s1_);
      const len = a.distanceTo(c), n = Math.max(1, Math.round(len / 0.13));
      L(Math.min(e0, e1) - 0.02, Math.max(e0, e1) + 0.02, courtH + 0.98, courtH + 1.02, Math.min(s0_, s1_) - 0.02, Math.max(s0_, s1_) + 0.02, louvre);
      for (let i = 0; i <= n; i++) {
        const p = a.clone().lerp(c, i / n);
        L(p.x - 0.012, p.x + 0.012, courtH + 0.08, courtH + 1.0, p.z - 0.012, p.z + 0.012, louvre);
      }
    };
    rail(E1 + 0.2, s0 + 0.15, RW - 0.15, s0 + 0.15); rail(E1 + 0.2, s1 - 0.15, RW - 0.15, s1 - 0.15); rail(RW - 0.15, s0 + 0.15, RW - 0.15, s1 - 0.15);
  }
  // central wing: dark louvred walls, zinc hip from the old roof's ridge to the east wall
  {
    const G = new Face(b, (E0 + E1) / 2, CWS, 1, 0, gy);      // u = e - 42.3, n = +s
    const u0 = 0, u1 = RE - 0.7 - (E0 + E1) / 2, d = CWS - CWN;
    G.span(louvre, (E1 - (E0 + E1) / 2), u1, BOT, 7.3, -d, 0);
    for (let y = courtH + 0.1; y < 7.25; y += 0.2) for (const nn of [0.03, -d - 0.03]) G.span(louvre, E1 - (E0 + E1) / 2, u1, y, y + 0.05, nn - 0.03, nn + 0.03);
    const cw: RoofOpts = { u0, u1, D: d, eave: 7.3, ridge: 11.0, over: 0.3, hipL: false, hipR: true, roof: zinc, caps: zincSeam, gable: zinc, beirado: false };
    rangeRoof(G, cw);
    const kk = (11.0 - 7.3) / (d / 2);
    for (let u = u0 + 4.9; u < u1 - 0.2; u += 0.6) for (const side of [0, 1]) {
      const n0 = side ? -d - 0.25 : 0.25, nm = -d / 2;
      const lim = u1 - u;                                      // hip: seams end on the hip line
      const tEnd = Math.min(1, lim / (d / 2));
      G.beam(zincSeam, [u, 7.3 - 0.3 * kk + 0.02, n0], [u, 7.3 + (11.0 - 7.3) * tEnd + 0.02, n0 + (nm - n0) * tEnd], 0.025, 0.04);
    }
    collide((E1 + RE) / 2, (CWN + CWS) / 2, 5, (RE - E1) / 2, 5, (CWS - CWN) / 2);
  }

  // ---------------- colliders ----------------
  collide((E0 + E1) / 2, SC, EAVE / 2, D / 2, EAVE / 2, HL);
  collide((E0 + E1) / 2, SC, RIDGE - 1.2, D / 4, 1.2, HL - 2);
  collide((E1 + RE) / 2, (RN + CN) / 2, 2.4, (RE - E1) / 2, 2.4, (CN - RN) / 2);
  collide((E1 + RE) / 2, (CS + RS) / 2, 2.4, (RE - E1) / 2, 2.4, (RS - CS) / 2);
  collide((RW + RE) / 2, (CN + CS) / 2, 2.4, (RE - RW) / 2, 2.4, (CS - CN) / 2);
  collide((E1 + RW) / 2, (CN + CWN) / 2, courtH / 2, (RW - E1) / 2, courtH / 2, (CWN - CN) / 2);
  collide((E1 + RW) / 2, (CWS + CS) / 2, courtH / 2, (RW - E1) / 2, courtH / 2, (CS - CWS) / 2);
}

/**
 * The Câmara's rebuilt dormers: a Lioz front with a two-light window, long cheeks glazed in tall panes between
 * dark mullions running back into the slope, and a small tile roof hipped at the front.
 */
function camaraDormer(F: Face, pal: Palette, roof: THREE.Material, caps: THREE.Material, u: number, k: number) {
  const w = 1.8, nf = -0.5;
  const yb = EAVE + -nf * k - 0.05, top = yb + 1.8, dr = 0.62;
  const nb = -((top + dr + 0.15 - EAVE) / k);                // where its ridge dies into the main slope
  const P = (uu: number, y: number, n: number) => F.p(uu, y, n);
  // cheeks: glass with mullions, a dark sill rail along the slope
  for (const s of [-1, 1]) {
    const uc = u + s * (w / 2 - 0.03);
    F.span(pal.glass, uc - 0.03, uc + 0.03, yb - 0.6, top - 0.15, nb, nf - 0.1);
    for (let n = nf - 0.1; n > nb; n -= 0.55) F.span(pal.dark, uc - 0.05, uc + 0.05, yb - 0.6, top - 0.1, n - 0.04, n + 0.04);
    F.span(pal.dark, uc - 0.05, uc + 0.05, top - 0.2, top - 0.08, nb, nf);
  }
  F.span(pal.interior, u - w / 2 + 0.06, u + w / 2 - 0.06, yb - 0.6, top - 0.15, nb, nf - 0.12);
  // Lioz front: piers, sill, lintel, a capping cornice
  const ww = 0.9, wh = 1.3, wy = yb + 0.18;
  F.span(pal.stone, u - w / 2, u - ww / 2, yb - 0.3, top, nf - 0.1, nf + 0.08);
  F.span(pal.stone, u + ww / 2, u + w / 2, yb - 0.3, top, nf - 0.1, nf + 0.08);
  F.span(pal.stone, u - ww / 2, u + ww / 2, yb - 0.3, wy, nf - 0.1, nf + 0.1);
  F.span(pal.stone, u - ww / 2, u + ww / 2, wy + wh, top, nf - 0.1, nf + 0.08);
  F.span(pal.stone, u - w / 2 - 0.08, u + w / 2 + 0.08, top - 0.14, top, nf - 0.1, nf + 0.16);
  F.window(pal.dark, rnd(Math.round(u * 10), 3) < 0.35 ? pal.glassLit : pal.glass, u, wy, ww, wh, { inset: -(nf - 0.02), sashes: 1, leaves: 2, cols: 2, rows: 1, fw: 0.06 });
  // roof: front hip + two long slopes to a ridge running back into the main roof
  const ov = 0.22, ul = u - w / 2 - ov, ur = u + w / 2 + ov, nfo = nf + ov + 0.1;
  const apF = P(u, top + dr, nf - w / 2 + 0.25), apB = P(u, top + dr, nb);
  const ed = P(1, 0, 0).sub(P(0, 0, 0)), sd = P(0, 0, 1).sub(P(0, 0, 0));
  F.b.add(roof, facet([P(ul, top, nfo), P(ur, top, nfo), apF], ed));
  F.b.add(roof, facet([P(ur, top, nfo), P(ur, top, nb), apB, apF], sd));
  F.b.add(roof, facet([P(ul, top, nb), P(ul, top, nfo), apF, apB], sd));
  F.span(pal.stone, ul + 0.05, ur - 0.05, top - 0.06, top, nb, nfo - 0.02);       // soffit
  F.b.add(caps, capTiles(apF.clone().setY(apF.y + 0.03), apB.clone().setY(apB.y + 0.03), 0.09));
  for (const uu of [ul, ur]) F.b.add(caps, capTiles(P(uu, top + 0.04, nfo), apF.clone().setY(apF.y + 0.03), 0.08));
  beirado(F, caps, ul, ur, top, nfo, 1, dr / (w / 2 + ov));
}

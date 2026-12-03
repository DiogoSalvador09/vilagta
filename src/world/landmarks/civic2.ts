// Civic buildings, part 2 (see civic.ts for the sources):
//  - GNR Posto Territorial (282061291): plain white two-storey block with a low hipped tile roof, wooden doors and
//    garage, the 3 x 2 grid of small square windows on the west end, stone plinth, plaque and flag.
//  - Former PSP esquadra (257640151): low white wing with blue pilaster strips and cornice along the street, and the
//    old two-storey peach-painted house behind it, gable facing north, arched blue door and window surrounds.
//  - Conservatório Regional (264634676): yellow eclectic villa: grey rusticated ground floor, projecting cream end
//    bays with balconies, columns and arched windows, moulded surrounds, cornice with brackets, balustrades, banner.
//  - Edifício do Glória (288484408): white block over a dark green mosaic-tiled ground floor, deep cornice.
//  - Hotel Apolo (263129387): five ochre storeys, balcony boxes, glass-railed top floor with teal fins, "Hotel
//    Apolo" script lettering, the "My Auchan" supermarket on the ground floor, flags and solar panels on the roof.
import * as THREE from 'three';
import { hipRoof, gableRoof, beam } from './kit';
import { CB, Fr, type P, glassMat, textTex, mosaicMat, rusticMat, flagTex, paintMat, plasterMat, stoneMat, tileMat } from './civicKit';

export const CIVIC2_BUILDINGS = [282061291, 257640151, 264634676, 288484408, 263129387];

/** Build functions, run by civic.ts into its shared batch. */
export const CIVIC2_PARTS: [string, (cb: CB) => void][] = [
  ['gnr', (cb) => gnr(cb)], ['esquadra', (cb) => esquadra(cb)], ['conservatorio', (cb) => conservatorio(cb)],
  ['gloria', (cb) => gloria(cb)], ['apolo', (cb) => apolo(cb)],
];

const frameW = () => paintMat('#f4f4f1', 0.5, 0.05);
const wood = () => paintMat('#6e4528', 0.7, 0.05);

/** Ring in a frame's (s, v) coordinates -> world points. */
const ringOf = (F: Fr, sv: P[]): P[] => sv.map(([s, v]) => F.W(s, v));

// ================================================================ GNR
function gnr(cb: CB) {
  // s from the east end along the street (WSW), v toward the street side (north): the building lies at v < 0.
  const F = Fr.on([-67.7, -131], [-89.2, -125.3]);
  const sv: P[] = [[0, 0], [0, -5.99], [2.83, -5.98], [2.79, -8.57], [0, -8.59], [0, -17.9], [10.63, -17.87], [10.7, -5.23],
    [13.29, -5.27], [13.32, -12.4], [22.22, -12.42], [22.24, 0]];
  const ring = ringOf(F, sv);
  const g = cb.base(ring);
  const white = plasterMat('#f4f3ee'), stone = stoneMat('#d6cdb6', true), greyTrim = paintMat('#8f9598', 0.6, 0.1);
  const tile = tileMat('#a77e62'), glass = glassMat(), wd = wood(), fw = frameW();
  cb.b.setUV(white, 2.4);
  const H = 6.7;
  cb.mass(white, ring, g - 0.6, g + H);
  // plinth and eaves along the outside
  const inner = F.W(8, -8);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    cb.box(stone, Fe, -0.03, len + 0.03, 0, 0.04, g - 0.2, g + 0.55);
    cb.box(white, Fe, -0.3, len + 0.3, 0, 0.32, g + H - 0.22, g + H);
    cb.box(greyTrim, Fe, -0.3, len + 0.3, 0.3, 0.34, g + H - 0.24, g + H + 0.02);
  }
  // low hipped roofs over the three ranges
  const roof = (s0: number, s1: number, v0: number, v1: number, rot: boolean) => {
    const w = Math.abs(s1 - s0), d = Math.abs(v1 - v0);
    cb.geo(tile, rot ? hipRoof(d, w, 1.3, 0.35) : hipRoof(w, d, 1.3, 0.35), F, (s0 + s1) / 2, (v0 + v1) / 2, g + H, rot ? Math.PI / 2 : 0);
  };
  roof(0, 22.24, 0, -5.6, false); roof(0, 10.66, -5.6, -17.9, true); roof(13.3, 22.23, -5.6, -12.41, true);
  const w12 = { frame: wd, glass, cols: 2, rows: 2, sill: stone } as const;
  // street (north) face: upper row of windows, ground floor with door, garage and small windows
  for (const s of [1.6, 4.6, 7.6, 10.6, 13.6, 16.6, 19.6]) cb.win(F, s, g + 4.1, 0.85, 1.25, w12);
  for (const s of [1.6, 4.6]) cb.win(F, s, g + 1.2, 0.85, 1.25, { ...w12, blind: paintMat('#ece9e0', 0.6, 0.05), blindFrac: 0.4 });
  cb.win(F, 7.6, g + 0.05, 2.7, 2.45, { frame: wd, glass: paintMat('#7a4c2b', 0.75, 0.05), cols: 9, rows: 1, ft: 0.05 });   // wooden garage
  cb.win(F, 11.4, g + 0.05, 1.2, 2.35, { frame: wd, glass: wd, cols: 2, rows: 3, ft: 0.09 });                                // entrance door
  cb.box(stone, F, 10.5, 12.3, 0, 0.35, g - 0.2, g + 0.12);
  for (const s of [15.2, 16.0, 16.8]) cb.win(F, s, g + 1.6, 0.42, 0.95, { frame: wd, glass, cols: 1, rows: 1 });
  cb.win(F, 19.6, g + 1.2, 0.85, 1.25, w12);
  // GNR plaque over the door and the flag on a wall bracket
  const plaque = textTex(1024, 256, (x) => {
    x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#7c6a3b'; x.lineWidth = 8; x.strokeRect(8, 8, 1008, 240);
    x.fillStyle = '#2b2d2f'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 64px "Times New Roman", serif'; x.fillText('GUARDA NACIONAL REPUBLICANA', 512, 92);
    x.font = '600 44px "Times New Roman", serif'; x.fillText('POSTO TERRITORIAL DE VILA REAL DE SANTO ANTÓNIO', 512, 180);
  });
  cb.plane(plaque, F, 11.4, 0.05, g + 2.95, 2.6, 0.65);
  {
    const base = F.W(11.4, 0.05), tip = F.W(11.4, 1.3);
    const steel = paintMat('#8e959b', 0.45, 0.6);
    cb.b.add(steel, beam(new THREE.Vector3(base[0], g + 3.6, base[1]), new THREE.Vector3(tip[0], g + 4.9, tip[1]), 0.05));
    const fg = new THREE.PlaneGeometry(1.2, 0.8); fg.translate(0, -0.4, 0);
    const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: flagTex('pt'), side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(tip[0], g + 4.9, tip[1]); flag.rotation.y = F.face + Math.PI / 2; cb.extras.push(flag);
  }
  // wall lanterns
  const lamp = paintMat('#2a2d2f', 0.5, 0.4);
  for (const s of [5.9, 18.0]) { cb.box(lamp, F, s - 0.03, s + 0.03, 0, 0.45, g + 3.2, g + 3.25); cb.box(lamp, F, s - 0.16, s + 0.16, 0.3, 0.6, g + 2.8, g + 3.2); }
  // west end facing the side street: 3 x 2 small square lights, a window, wooden garage, P sign
  const Wf = F.sub(22.24, 0, 3);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) cb.win(Wf, 1.9 + i * 0.6, g + 4.0 + j * 0.6, 0.38, 0.38, { frame: fw, glass, cols: 1, rows: 1, ft: 0.04 });
  cb.win(Wf, 5.6, g + 4.1, 0.85, 1.25, w12);
  cb.win(Wf, 9.6, g + 0.05, 2.6, 2.45, { frame: wd, glass: paintMat('#7a4c2b', 0.75, 0.05), cols: 8, rows: 1, ft: 0.05 });
  cb.win(Wf, 5.6, g + 1.2, 0.85, 1.25, w12);
  {
    const p = paintMat('#9aa1a6', 0.4, 0.6), sp = Wf.W(3.6, 1.6), yy = cb.ground(sp);
    cb.b.cyl(p, 0.04, 0.04, 2.7, sp[0], yy, sp[1], 8);
    const pt = textTex(256, 384, (x) => { x.fillStyle = '#1d5fb5'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(10, 10, 236, 236); x.fillStyle = '#fff'; x.font = '900 190px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 128, 140); x.fillStyle = '#f4f4f4'; x.fillRect(30, 270, 196, 100); x.fillStyle = '#222'; x.font = '700 40px Arial'; x.fillText('G.N.R.', 128, 302); x.fillText('U.C.C.', 128, 346); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.75), new THREE.MeshStandardMaterial({ map: pt, side: THREE.DoubleSide }));
    m.position.set(sp[0], yy + 2.25, sp[1]); m.rotation.y = Wf.face; cb.extras.push(m);
  }
  // the other sides: a few windows
  const Ef = F.sub(0, -17.9, 1);
  for (const s of [2, 5, 14, 16]) { cb.win(Ef, s, g + 4.1, 0.85, 1.25, w12); cb.win(Ef, s, g + 1.2, 0.85, 1.25, w12); }
}

// ================================================================ former PSP esquadra
function esquadra(cb: CB) {
  // s toward the east (the street), v toward the south.
  const F = Fr.on([-62.7, -181.8], [-58.1, -183.1]);
  const sv: P[] = [[0, 0], [4.78, 0], [15.45, 0.11], [15.46, 0.83], [12.35, 0.79], [12.44, 2.68], [15.45, 2.7], [15.38, 4.04], [13.93, 4.04],
    [13.89, 5.28], [15.44, 5.3], [15.45, 7.48], [12.63, 7.52], [12.58, 9.17], [15.37, 9.23], [15.37, 9.96], [5.96, 9.79], [3.37, 9.78],
    [3.54, 16.9], [-9.73, 16.79], [-9.78, 15.84], [-5.85, 15.91], [-5.86, 13.0], [-9.72, 13.05], [-9.74, 4.31], [-5.47, 4.27],
    [-5.52, 1.14], [-9.67, 1.11], [-9.66, -0.03]];
  const ring = ringOf(F, sv);
  const g = cb.base(ring);
  const white = plasterMat('#f1f0ec'), blue = paintMat('#2f63b0', 0.55, 0.05), greyP = plasterMat('#9a9b9d');
  const peach = plasterMat('#e9c39f'), cornice = plasterMat('#f2ede2'), tile = tileMat('#9f6d52'), glass = glassMat(), fw = frameW();
  const roofFlat = new THREE.MeshStandardMaterial({ color: '#b9b3a8', roughness: 0.95 });
  cb.b.setUV(white, 2.4); cb.b.setUV(peach, 2.4);
  const LOW = 4.5;
  cb.mass(white, ring, g - 0.6, g + LOW);
  const inner = F.W(0, 8);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    cb.box(greyP, Fe, -0.02, len + 0.02, 0, 0.04, g - 0.2, g + 0.85);
    cb.box(white, Fe, -0.06, len + 0.06, 0, 0.12, g + LOW - 0.1, g + LOW + 0.2);           // parapet coping
    cb.box(blue, Fe, -0.04, len + 0.04, 0, 0.08, g + LOW - 0.55, g + LOW - 0.4);           // blue cornice line
  }
  cb.mass(roofFlat, ringOf(F, sv), g + LOW - 0.05, g + LOW + 0.02, false);
  // the old house behind: two storeys, gable facing north (toward the camera of the 2024 photo)
  const S0 = -5.5, S1 = 3.4, V0 = 0, V1 = 16.85, HH = 8.0;
  cb.box(peach, F, S0, S1, V0, V1, g + LOW - 0.2, g + HH); cb.solid(F, S0, S1, V0, V1, g, g + HH);
  cb.box(peach, F, S0 - 0.02, S1 + 0.02, -0.02, 0.01, g, g + LOW);                        // its north front down to the street
  const roofG = gableRoof(V1 - V0, S1 - S0, 3.2, 0.35);
  cb.geo(tile, roofG, F, (S0 + S1) / 2, (V0 + V1) / 2, g + HH, Math.PI / 2);
  // gable end: closed triangle with white raking cornice
  const tri = new THREE.Shape(); const hw = (S1 - S0) / 2;
  tri.moveTo(-hw, 0); tri.lineTo(hw, 0); tri.lineTo(0, 3.2); tri.closePath();
  const N = F.sub(S1, V0, 2);                                                             // north face, s' = S1 - s
  const triG = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }); triG.translate(0, 0, -0.3);
  cb.geo(peach, triG, N, hw, 0, g + HH);
  const rake = (sx: number) => { const len = Math.hypot(hw, 3.2) + 0.3; const bg = new THREE.BoxGeometry(len, 0.28, 0.2); bg.rotateZ(sx * Math.atan2(3.2, hw)); cb.geo(cornice, bg, N, hw - (sx * hw) / 2, 0.1, g + HH + 1.6); };
  rake(1); rake(-1);
  cb.box(cornice, N, -0.3, 2 * hw + 0.3, 0, 0.22, g + HH - 0.25, g + HH + 0.05);
  cb.box(blue, N, 0, 0.3, 0, 0.08, g + LOW, g + HH - 0.25); cb.box(blue, N, 2 * hw - 0.3, 2 * hw, 0, 0.08, g + LOW, g + HH - 0.25);
  // upper window with an arched surround, balcony with railing, arched blue door and medallion below
  const blueFrame = paintMat('#2e5fa8', 0.5, 0.1);
  cb.win(N, hw, g + 5.3, 1.1, 1.6, { frame: blueFrame, glass, cols: 2, rows: 3, arch: true, surround: cornice, sw: 0.18 });
  cb.box(cornice, N, hw - 0.9, hw + 0.9, 0, 0.55, g + 5.05, g + 5.2);
  const rail = paintMat('#2a2c2e', 0.5, 0.5);
  cb.box(rail, N, hw - 0.85, hw + 0.85, 0.5, 0.53, g + 6.0, g + 6.04);
  for (let s = hw - 0.8; s <= hw + 0.81; s += 0.12) cb.box(rail, N, s - 0.01, s + 0.01, 0.5, 0.52, g + 5.2, g + 6.0);
  // the low wing's street (east) face and north face: blue pilaster strips, door, small window with blue surround
  const E = F.sub(15.45, 9.96, 3);                                                        // s' = 9.96 - v, faces east
  for (const s of [0.1, 3.3, 7.0, 9.85]) cb.box(blue, E, s - 0.17, s + 0.17, 0, 0.1, g + 0.85, g + LOW - 0.4);
  cb.win(E, 5.2, g + 0.05, 1.05, 2.3, { frame: fw, glass: paintMat('#e6e6e2', 0.6, 0.05), cols: 2, rows: 1, surround: blue, sw: 0.12 });
  cb.win(E, 1.7, g + 1.5, 0.7, 1.1, { frame: fw, glass, cols: 1, rows: 2, surround: blue, sw: 0.12 });
  const Nw = F.sub(15.45, 0, 2);                                                         // low wing north face, s' = 15.45 - s
  for (const s of [0.1, 4.8, 9.4]) cb.box(blue, Nw, s - 0.17, s + 0.17, 0, 0.1, g + 0.85, g + LOW - 0.4);
  cb.win(Nw, 2.6, g + 1.5, 0.75, 1.15, { frame: fw, glass, cols: 1, rows: 2, surround: blue, sw: 0.12 });
  cb.win(Nw, 7.0, g + 0.05, 1.5, 2.6, { frame: blueFrame, glass: paintMat('#3567b4', 0.6, 0.05), cols: 2, rows: 1, arch: true, surround: cornice, sw: 0.16 });
  const med = new THREE.RingGeometry(0.28, 0.4, 24);
  cb.geo(cornice, med, Nw, 7.0, 0.06, g + 3.9);
  // the house's ground floor on the street: arched blue door
  cb.win(N, hw + 1.6, g + 0.05, 1.2, 2.3, { frame: blueFrame, glass: paintMat('#2e5fa8', 0.6, 0.05), cols: 2, rows: 1, arch: true, surround: cornice, sw: 0.15 });
  cb.win(N, hw - 2.2, g + 1.4, 0.9, 1.3, { frame: fw, glass, cols: 2, rows: 2, surround: blueFrame, sw: 0.12 });
}

// ================================================================ Conservatório Regional
function conservatorio(cb: CB) {
  const C0: P = [221.5, 458], C1: P = [225.8, 474.2], C2: P = [217.3, 476.4], C3: P = [213, 460.3];
  const ring = [C0, C1, C2, C3];
  const inner: P = [219.4, 467.2];
  const g = cb.base(ring);
  const yellow = plasterMat('#e9b43a'), cream = plasterMat('#f3ebd6'), rust = rusticMat('#c9cbc7'), creamR = rusticMat('#fbf1d8');
  const glass = glassMat('#2b3238'), fw = paintMat('#5b3a22', 0.6, 0.05), blind = paintMat('#e8e2d2', 0.6, 0.05), tile = tileMat('#876b55');
  cb.b.setUV(yellow, 2.4); cb.b.setUV(rust, 0.9); cb.b.setUV(creamR, 0.9);
  const TOPW = 11.2, PAR = 12.3;
  cb.mass(yellow, ring, g - 0.6, g + TOPW);
  // front (east) face, runs south -> north (left -> right in the photo)
  const E = Fr.out(C0, C1, inner);
  const L = Math.hypot(C1[0] - C0[0], C1[1] - C0[1]);
  const BAY = [[0, 3.9], [L - 5.0, L]] as const;
  const P0 = 0.25;
  // ground floor rustication across the whole front and the end bays' cream rusticated piers
  cb.box(rust, E, -0.05, L + 0.05, 0, 0.06, g - 0.2, g + 3.75);
  cb.box(cream, E, -0.08, L + 0.08, 0, 0.14, g + 3.75, g + 3.95);                     // string course
  cb.box(cream, E, -0.08, L + 0.08, 0, 0.1, g + 7.25, g + 7.4);
  for (const [s0, s1] of BAY) {
    cb.box(creamR, E, s0, s1, 0, P0, g + 3.95, g + 10.4);
    cb.box(rust, E, s0, s1, 0, P0, g - 0.2, g + 3.75);
  }
  // corner quoins on the central part
  for (const s of [BAY[0][1] + 0.25, BAY[1][0] - 0.25]) cb.box(creamR, E, s - 0.25, s + 0.25, 0, 0.08, g + 3.95, g + 10.4);
  // entablature: cornice with brackets, yellow attic panels, balustrades over the end bays
  cb.box(cream, E, -0.3, L + 0.3, 0, 0.55, g + 10.4, g + 10.95);
  cb.box(cream, E, -0.2, L + 0.2, 0, 0.4, g + 10.25, g + 10.4);
  const brk = paintMat('#e8dfc6', 0.8, 0);
  for (let s = 0.2; s < L; s += 0.55) cb.box(brk, E, s - 0.08, s + 0.08, 0.1, 0.42, g + 9.95, g + 10.25);
  cb.box(cream, E, 0, L, 0, 0.1, g + 10.95, g + 11.75);
  for (let s = BAY[0][1] + 0.4; s < BAY[1][0] - 1.0; s += 2.0) cb.box(yellow, E, s, s + 1.6, 0.1, 0.12, g + 11.08, g + 11.62);
  const bal = (Fe: Fr, s0: number, s1: number, y: number, o0: number, o1: number) => {
    cb.box(cream, Fe, s0, s1, o0, o1, y, y + 0.12);
    cb.box(cream, Fe, s0, s1, o0, o1, y + 0.82, y + 0.94);
    const oc = (o0 + o1) / 2;
    for (let s = s0 + 0.12; s < s1 - 0.05; s += 0.2) cb.cyl(cream, Fe, s, o1 - 0.1, 0.05, 0.07, y + 0.12, y + 0.82, 8);
    void oc;
  };
  for (const [s0, s1] of BAY) bal(E, s0 - 0.1, s1 + 0.1, g + 11.2, -0.1, 0.35);
  // the central three bays: moulded surrounds, the pedimented middle window, iron-grilled ground-floor windows
  const cols = [4.9, 7.8, 10.7].map((s) => Math.min(s, BAY[1][0] - 1.0));
  const surround = { frame: fw, glass, cols: 2, rows: 3, surround: cream, sw: 0.2, sp: 0.08, sill: cream } as const;
  const grilleTex = textTex(128, 256, (x) => {
    x.fillStyle = '#2f2a26'; x.fillRect(0, 0, 128, 256); x.strokeStyle = '#1a1716'; x.lineWidth = 5;
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.stroke(); }
    x.lineWidth = 4; for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(64, 40 + j * 60, 22, 0, Math.PI * 2); x.stroke(); }
  });
  const grille = new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.6, metalness: 0.4 });
  cb.b.setUV(grille, 1, true);
  for (const s of cols) {
    cb.win(E, s, g + 4.45, 1.05, 1.85, surround);
    cb.win(E, s, g + 7.75, 1.05, 1.75, surround);
    cb.box(cream, E, s - 0.75, s + 0.75, 0, 0.16, g + 6.5, g + 6.65);                  // cornice hoods
    cb.box(cream, E, s - 0.7, s + 0.7, 0, 0.12, g + 9.7, g + 9.82);
    cb.win(E.sub(0, 0.06), s, g + 0.7, 1.15, 2.55, { frame: fw, glass: grille, cols: 1, rows: 1, surround: cream, sw: 0.12 });
  }
  {
    // broken pediment with a cartouche over the middle first-floor window
    const s = cols[1];
    const tri = new THREE.Shape(); tri.moveTo(-0.85, 0); tri.lineTo(-0.15, 0.55); tri.lineTo(-0.15, 0.4); tri.lineTo(-0.65, 0); tri.closePath();
    const tri2 = new THREE.Shape(); tri2.moveTo(0.85, 0); tri2.lineTo(0.15, 0.55); tri2.lineTo(0.15, 0.4); tri2.lineTo(0.65, 0); tri2.closePath();
    for (const sh of [tri, tri2]) { const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }); cb.geo(cream, eg, E, s, 0, g + 6.65); }
    cb.geo(cream, new THREE.SphereGeometry(0.22, 12, 8), E, s, 0.08, g + 7.05, 0, 1, 1.3, 0.5);
  }
  // end bays: arched first-floor window on a balcony, second-floor window between two columns on a balcony
  for (const [s0, s1] of BAY) {
    const c = (s0 + s1) / 2, Fb = E.sub(0, P0);
    cb.win(Fb, c, g + 4.45, 1.3, 1.8, { frame: fw, glass, cols: 2, rows: 3, arch: true, surround: cream, sw: 0.22, sp: 0.08, blind, blindFrac: 0.85 });
    bal(Fb, c - 1.05, c + 1.05, g + 3.95, 0, 0.6);
    cb.win(Fb, c, g + 7.75, 1.3, 1.9, { frame: fw, glass, cols: 2, rows: 3, surround: cream, sw: 0.16, blind, blindFrac: 0.55 });
    bal(Fb, c - 1.2, c + 1.2, g + 7.3, 0, 0.5);
    for (const d of [-1.0, 1.0]) {
      cb.cyl(cream, Fb, c + d, 0.25, 0.13, 0.13, g + 7.45, g + 9.85, 12);
      cb.box(cream, Fb, c + d - 0.22, c + d + 0.22, 0.03, 0.47, g + 9.8, g + 10.0);       // capital
      cb.box(cream, Fb, c + d - 0.2, c + d + 0.2, 0.05, 0.45, g + 7.42, g + 7.55);        // base
    }
    cb.box(cream, Fb, c - 1.35, c + 1.35, 0, 0.3, g + 10.0, g + 10.2);
  }
  // main door under the north bay, arched door under the south bay
  const doorTex = textTex(256, 512, (x) => {
    x.fillStyle = '#5a1f1a'; x.fillRect(0, 0, 256, 512); x.strokeStyle = '#f1ece2'; x.lineWidth = 7;
    for (const cx of [64, 192]) { x.beginPath(); x.moveTo(cx, 90); x.lineTo(cx, 420); x.stroke(); for (let j = 0; j < 3; j++) { x.beginPath(); x.ellipse(cx, 150 + j * 100, 30, 44, 0, 0, Math.PI * 2); x.stroke(); } x.beginPath(); x.arc(cx, 70, 26, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = '#2b1210'; x.fillRect(124, 0, 8, 512);
  });
  const doorM = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.55 });
  cb.b.setUV(doorM, 1, true);
  { const c = (BAY[1][0] + BAY[1][1]) / 2; cb.win(E.sub(0, P0), c, g + 0.15, 1.5, 2.9, { frame: paintMat('#3b1a14', 0.5, 0.1), glass: doorM, cols: 1, rows: 1, surround: cream, sw: 0.2 }); cb.box(stoneMat('#d9d4c8'), E, c - 1.1, c + 1.1, 0, P0 + 0.5, g - 0.2, g + 0.15); }
  { const c = (BAY[0][0] + BAY[0][1]) / 2; cb.win(E.sub(0, P0), c, g + 0.15, 1.2, 2.2, { frame: paintMat('#3b1a14', 0.5, 0.1), glass: grille, cols: 1, rows: 1, arch: true, surround: cream, sw: 0.18 }); }
  // vertical banner between the first and second columns
  const ban = textTex(192, 1024, (x) => {
    x.fillStyle = '#3d4246'; x.fillRect(0, 0, 192, 1024);
    x.strokeStyle = '#d9b450'; x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(96, 120, 30 + i * 13, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); }
    x.save(); x.translate(96, 600); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#f2f2f0'; x.font = '400 46px Arial'; x.fillText('conservatório regional', 0, -32); x.fillText('de vila real de sto antónio', 0, 34); x.restore();
  });
  cb.plane(ban, E, (cols[1] + cols[2]) / 2, 0.08, g + 7.6, 0.75, 3.7);
  // north side: yellow wall with quoins, one shuttered window on the second floor, cornice returns
  const N = Fr.out(C3, C0, inner);
  const lenN = Math.hypot(C0[0] - C3[0], C0[1] - C3[1]);
  cb.box(rust, N, -0.05, lenN + 0.05, 0, 0.05, g - 0.2, g + 3.75);
  cb.box(cream, N, -0.3, lenN + 0.3, 0, 0.55, g + 10.4, g + 10.95);
  cb.box(cream, N, 0, lenN, 0, 0.1, g + 10.95, g + 11.75);
  for (const s of [0.3, lenN - 0.3]) cb.box(creamR, N, s - 0.3, s + 0.3, 0, 0.08, g + 3.95, g + 10.4);
  cb.win(N, 2.0, g + 7.75, 1.0, 1.7, { frame: fw, glass: paintMat('#5b3a22', 0.7, 0.05), cols: 2, rows: 4, surround: cream, sw: 0.16, sill: cream });
  cb.win(N, 2.0, g + 4.45, 1.0, 1.7, { frame: fw, glass, cols: 2, rows: 3, surround: cream, sw: 0.16, sill: cream });
  // the other two sides plain yellow with the cornice and a few windows
  for (const [a, b] of [[C1, C2], [C2, C3]] as [P, P][]) {
    const Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    cb.box(rust, Fe, -0.05, len + 0.05, 0, 0.05, g - 0.2, g + 3.75);
    cb.box(cream, Fe, -0.3, len + 0.3, 0, 0.55, g + 10.4, g + 10.95);
    for (let s = 2; s < len - 1; s += 3.2) { cb.win(Fe, s, g + 4.45, 1.0, 1.7, surround); cb.win(Fe, s, g + 7.75, 1.0, 1.7, surround); }
  }
  // low tile roof behind the parapet, chimney
  const Fr0 = Fr.on(C0, C1);
  cb.geo(tile, hipRoof(L - 1.0, 7.8, 1.0, 0), Fr0, L / 2, 4.4, g + TOPW + 0.05);
  cb.box(cream, Fr0, 1.5, 2.1, 5.9, 6.5, g + TOPW, g + PAR + 0.6);
}

// ================================================================ Edifício do Glória
function gloria(cb: CB) {
  const F = Fr.on([-115, 141.8], [-91.5, 135.3]);   // s east along the street, v south (into the block)
  const sv: P[] = [[0, 0], [24.38, 0], [24.4, 1.04], [21.49, 1.07], [21.5, 4.8], [24.38, 4.88], [24.21, 18.63], [15.69, 18.66], [14.77, 18.61],
    [14.7, 16.62], [11.28, 16.61], [11.38, 12.49], [-0.05, 12.54], [-0.1, 10.87], [3.86, 10.82], [3.82, 7.18], [-0.01, 7.16]];
  const ring = ringOf(F, sv);
  const g = cb.base(ring);
  const white = plasterMat('#f2f1ec'), mosaic = mosaicMat('#2f4a42'), marble = stoneMat('#5e6863', false, 0.4);
  const glass = glassMat(), fw = frameW(), cornice = plasterMat('#ecebe4'), soffit = paintMat('#3a3d3c', 0.8, 0);
  const tile = tileMat('#8f7964');
  cb.b.setUV(white, 2.4); cb.b.setUV(mosaic, 0.8);
  const H = 12.1;
  cb.mass(white, ring, g - 0.6, g + H);
  // low-pitched roof over the hall, flat elsewhere
  cb.geo(tile, gableRoof(24.4, 12.5, 0.8, 0.2), F, 12.2, 6.25, g + H);
  cb.mass(paintMat('#b0a597', 0.9, 0), ringOf(F, sv), g + H, g + H + 0.04, false);
  const inner = F.W(12, 8);
  // north face (street) and the west end: mosaic ground floor on a marble plinth, deep cornice
  const N = Fr.out(ring[0], ring[1], inner);                     // runs east -> west
  const W = Fr.out(ring[16], ring[0], inner);                    // west end, short
  const lenN = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]);
  const lenW = Math.hypot(ring[0][0] - ring[16][0], ring[0][1] - ring[16][1]);
  for (const [Fe, len] of [[N, lenN], [W, lenW]] as [Fr, number][]) {
    cb.box(marble, Fe, -0.04, len + 0.04, 0, 0.08, g - 0.2, g + 0.5);
    cb.box(mosaic, Fe, -0.03, len + 0.03, 0, 0.06, g + 0.5, g + 4.3);
    cb.box(marble, Fe, -0.04, len + 0.04, 0, 0.1, g + 4.3, g + 4.42);
    cb.box(cornice, Fe, -0.8, len + 0.8, 0, 0.9, g + H - 0.45, g + H);
    cb.box(soffit, Fe, -0.75, len + 0.75, 0.05, 0.85, g + H - 0.47, g + H - 0.45);
  }
  // north face openings (s from the east end): doors with marble surrounds, narrow ground windows, small upper lights
  const sm = { frame: fw, glass, cols: 2, rows: 1, sill: white } as const;
  for (const s of [3.0, 7.5, 12.0, 16.5, 21.0]) { cb.win(N, s, g + 8.6, 0.85, 0.6, sm); }
  for (const s of [5.2, 14.2, 19.0]) cb.win(N, s, g + 6.0, 0.85, 0.6, sm);
  for (const s of [9.5, 10.4, 11.3]) cb.win(N, s, g + 1.4, 0.5, 1.7, { frame: fw, glass, cols: 1, rows: 2, ft: 0.05 });
  for (const s of [17.8, 22.6]) cb.win(N, s, g + 1.4, 0.55, 1.8, { frame: fw, glass, cols: 1, rows: 2, ft: 0.05 });
  for (const s of [2.2, 20.2]) {
    cb.win(N, s, g + 0.05, 1.4, 2.75, { frame: paintMat('#2a2c2c', 0.5, 0.3), glass: paintMat('#171a1a', 0.8, 0), cols: 1, rows: 1, surround: marble, sw: 0.18, sp: 0.1 });
    cb.box(paintMat('#e9e9e4', 0.7, 0), N, s - 0.7, s + 0.7, 0.02, 0.06, g + 2.85, g + 3.4);     // fanlight panel
  }
  { // air-conditioning unit
    const ac = paintMat('#e9e9e6', 0.5, 0.2);
    cb.box(ac, N, 23.2, 24.0, 0.1, 0.45, g + 4.9, g + 5.55);
  }
  cb.win(W, lenW / 2, g + 1.4, 0.9, 1.3, { frame: fw, glass, cols: 2, rows: 2, ft: 0.06 });
  cb.win(W, lenW / 2, g + 8.6, 0.85, 0.6, sm);
  cb.win(W, lenW / 2, g + 6.0, 0.85, 0.6, sm);
  // the other walls: plain, some small windows
  for (let i = 1; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 5) continue;
    for (let s = 2.5; s < len - 1.5; s += 4.5) cb.win(Fe, s, g + 7.4, 0.85, 0.6, sm);
  }
}

// ================================================================ Hotel Apolo
function apolo(cb: CB) {
  const A0: P = [-409.6, 118.5], A1: P = [-379.6, 110.8], A2: P = [-375.4, 126.9], A3: P = [-405.4, 134.6];
  const ring = [A0, A1, A2, A3];
  const inner: P = [-392.5, 122.7];
  const g = cb.base(ring);
  const ochre = plasterMat('#e3b674'), ochreD = plasterMat('#d6a764'), teal = paintMat('#8fc8c4', 0.4, 0.2);
  const glass = glassMat('#2e3d47'), fw = frameW(), rail = new THREE.MeshStandardMaterial({ color: '#b8d7d6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.4, depthWrite: false });
  const steel = paintMat('#c7ccd0', 0.3, 0.7), roofM = new THREE.MeshStandardMaterial({ color: '#8a8178', roughness: 0.95 });
  cb.b.setUV(ochre, 2.4);
  const FL = [0, 3.8, 6.6, 9.4, 12.2, 15.0];               // floor levels; roof slab 15.0..15.6, parapet to 16.8
  cb.mass(ochre, ring, g - 0.6, g + 16.0);
  cb.mass(roofM, ring, g + 16.0, g + 16.05, false);
  // front (north) face, runs east -> west: s 0 at the east end
  const N = Fr.out(A0, A1, inner);
  const L = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]);
  const B0 = 2.3, BW = 3.0, NB = 8, LET0 = B0 + NB * BW;  // eight balcony bays, then the lettering block
  // deep roof slab and the stepped parapet
  cb.box(ochreD, N, -0.4, L + 0.4, -0.5, 1.5, g + 15.0, g + 15.6); cb.solid(N, -0.4, L + 0.4, 0, 1.5, g + 15.0, g + 15.6);
  cb.box(ochre, N, 0.6, L - 0.6, -2.0, 0.4, g + 15.6, g + 16.8);
  // top floor: continuous balcony with glass railing and teal fins between the rooms
  cb.box(ochreD, N, B0 - 0.2, LET0, 0, 1.35, g + FL[4] - 0.25, g + FL[4]);
  cb.box(rail, N, B0 - 0.2, LET0, 1.25, 1.3, g + FL[4], g + FL[4] + 1.05);
  cb.box(steel, N, B0 - 0.2, LET0, 1.22, 1.33, g + FL[4] + 1.05, g + FL[4] + 1.1);
  for (let k = 0; k <= NB; k++) { const s = B0 + k * BW; cb.box(teal, N, s - 0.17, s + 0.17, 0, 1.2, g + FL[4], g + FL[5]); }
  for (let k = 0; k < NB; k++) cb.win(N, B0 + (k + 0.5) * BW, g + FL[4] + 0.05, 2.2, 2.3, { frame: fw, glass, cols: 3, rows: 1 });
  // floors 1-3: projecting balcony boxes with solid parapets, fins between
  for (let f = 1; f <= 3; f++) {
    const y = g + FL[f];
    for (let k = 0; k < NB; k++) {
      const c = B0 + (k + 0.5) * BW;
      cb.win(N, c - 0.35, y + 0.05, 1.6, 2.2, { frame: fw, glass, cols: 2, rows: 1 });
      cb.box(ochreD, N, c - 1.35, c + 1.35, 0, 1.0, y - 0.18, y + 0.02);                 // slab
      cb.box(ochre, N, c - 1.35, c + 1.35, 0.86, 1.0, y + 0.02, y + 1.0);                // front parapet
      cb.box(ochre, N, c - 1.35, c - 1.23, 0, 1.0, y + 0.02, y + 1.0); cb.box(ochre, N, c + 1.23, c + 1.35, 0, 1.0, y + 0.02, y + 1.0);
      cb.box(steel, N, c - 1.3, c + 1.3, 0.9, 0.96, y + 1.0, y + 1.08);
    }
    for (let k = 0; k <= NB; k++) { const s = B0 + k * BW; cb.box(ochreD, N, s - 0.12, s + 0.12, 0, 0.6, y - 0.18, y + 2.8); }
  }
  // the lettering block on the west end and the script "Hotel Apolo" with two gulls
  cb.box(ochre, N, LET0, L, 0, 0.3, g + FL[1] - 0.2, g + 15.0);
  const script = textTex(1024, 320, (x) => {
    x.clearRect(0, 0, 1024, 320);
    x.font = 'italic 700 160px "Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(70,50,30,0.55)'; x.fillText('Hotel Apolo', 518, 210);
    x.fillStyle = '#eef0f1'; x.strokeStyle = '#8d9296'; x.lineWidth = 3; x.fillText('Hotel Apolo', 512, 200); x.strokeText('Hotel Apolo', 512, 200);
    x.lineWidth = 8; x.strokeStyle = '#eef0f1';
    for (const [cx, cy, sc] of [[400, 60, 1], [700, 40, 0.8]] as [number, number, number][]) { x.beginPath(); x.moveTo(cx - 40 * sc, cy + 6); x.quadraticCurveTo(cx - 18 * sc, cy - 18 * sc, cx, cy + 4); x.quadraticCurveTo(cx + 18 * sc, cy - 18 * sc, cx + 40 * sc, cy + 6); x.stroke(); }
  });
  cb.plane(script, N, (LET0 + L) / 2, 0.32, g + 10.4, 4.4, 1.38, { transparent: true });
  // ground floor: My Auchan shopfront to the east, hotel entrance with the yellow sign, west windows
  const y0 = g;
  const sf = { frame: paintMat('#d8dadb', 0.35, 0.6), glass, cols: 4, rows: 1, ft: 0.08 } as const;
  cb.win(N, 7.5, y0 + 0.1, 12.6, 2.75, sf);
  const auchan = textTex(1024, 192, (x) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#e2001a'; x.fillRect(0, 168, 1024, 24);
    x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillStyle = '#e2001a'; x.font = '700 104px Arial, sans-serif'; x.fillText('My', 180, 92);
    x.fillStyle = '#2b2b2b'; x.font = '700 104px Arial, sans-serif'; x.fillText('Auchan', 360, 92);
    x.fillStyle = '#e2001a'; x.beginPath(); x.moveTo(60, 120); x.quadraticCurveTo(110, 30, 150, 50); x.quadraticCurveTo(110, 70, 100, 130); x.closePath(); x.fill();
    x.fillStyle = '#7ab51d'; x.beginPath(); x.moveTo(100, 130); x.quadraticCurveTo(130, 100, 160, 120); x.quadraticCurveTo(130, 140, 100, 130); x.closePath(); x.fill();
  });
  cb.box(paintMat('#ffffff', 0.5, 0.05), N, 1.0, 14.0, 0, 0.18, y0 + 2.95, y0 + 3.7);
  cb.plane(auchan, N, 7.5, 0.19, y0 + 3.32, 4.2, 0.72);
  cb.win(N, 17.4, y0 + 0.05, 2.8, 2.7, { frame: steel, glass, cols: 2, rows: 1, ft: 0.08 });
  const ys = textTex(1024, 192, (x) => { x.fillStyle = '#f2d21c'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#a8901a'; x.lineWidth = 8; x.strokeRect(4, 4, 1016, 184); x.fillStyle = '#4a3a12'; x.font = 'italic 400 120px "Segoe Script", "Brush Script MT", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Hotel Apolo', 512, 100); });
  cb.plane(ys, N, 17.4, 0.12, y0 + 3.15, 2.8, 0.52);
  cb.box(paintMat('#c9c3b6', 0.8, 0), N, 15.6, 19.2, 0, 1.4, y0 - 0.3, y0 + 0.15);      // entrance step
  for (const s of [21.6, 25.0]) cb.win(N, s, y0 + 0.6, 2.9, 2.2, { frame: fw, glass, cols: 2, rows: 1 });
  cb.win(N, (LET0 + L) / 2, y0 + 0.6, 2.6, 2.2, { frame: fw, glass, cols: 2, rows: 1 });
  // flowerbed with the olive tree's planter in front (the tree itself comes from the tree data)
  // west end face: balconies wrapping round
  const Wf = Fr.out(A3, A0, inner);
  const lenW = Math.hypot(A0[0] - A3[0], A0[1] - A3[1]);
  for (let f = 1; f <= 4; f++) {
    const y = g + FL[f], c = lenW / 2;
    cb.win(Wf, c, y + 0.05, 1.6, 2.2, { frame: fw, glass, cols: 2, rows: 1 });
    cb.box(ochreD, Wf, c - 1.6, c + 1.6, 0, 1.1, y - 0.18, y + 0.02);
    cb.box(ochre, Wf, c - 1.6, c + 1.6, 0.96, 1.1, y + 0.02, y + 1.0);
  }
  for (let f = 1; f <= 4; f++) for (const s of [2.5, lenW - 2.5]) cb.win(Wf, s, g + FL[f] + 0.6, 1.1, 1.4, { frame: fw, glass, cols: 2, rows: 1, sill: ochreD });
  // east end and back (south): rows of windows
  const Ef = Fr.out(A1, A2, inner), lenE = Math.hypot(A2[0] - A1[0], A2[1] - A1[1]);
  for (let f = 1; f <= 4; f++) for (let s = 2.5; s < lenE - 1.5; s += 3.6) cb.win(Ef, s, g + FL[f] + 0.6, 1.1, 1.4, { frame: fw, glass, cols: 2, rows: 1, sill: ochreD });
  const S = Fr.out(A2, A3, inner), lenS = Math.hypot(A3[0] - A2[0], A3[1] - A2[1]);
  for (let f = 1; f <= 4; f++) for (let s = 2; s < lenS - 1; s += 3.0) cb.win(S, s, g + FL[f] + 0.5, 1.5, 1.9, { frame: fw, glass, cols: 2, rows: 1, sill: ochreD });
  for (let s = 2; s < lenS - 1; s += 6) cb.win(S, s, g + 0.6, 2.4, 2.0, { frame: fw, glass, cols: 2, rows: 1 });
  // roof: solar panel rows, lift/stair house, flags along the front edge
  const R = Fr.on(A0, A1);                                                    // s east, v south
  const pv = paintMat('#1a2332', 0.2, 0.55), pvG = new THREE.BoxGeometry(1.0, 0.05, 1.7); pvG.rotateX(-0.35);
  for (let row = 0; row < 3; row++) for (let s = 6; s < 26; s += 1.1) cb.geo(pv, pvG, R, s, 5 + row * 2.6, g + 16.5);
  cb.box(ochre, R, 2.5, 6.5, 6, 11, g + 16.0, g + 19.0); cb.solid(R, 2.5, 6.5, 6, 11, g + 16.0, g + 19.0);
  const kinds: ('pt' | 'red-white' | 'white')[] = ['red-white', 'pt', 'white', 'red-white', 'pt', 'red-white'];
  kinds.forEach((k, i) => {
    const s = 3 + i * 5.0, p = R.W(s, 0.6);
    cb.b.cyl(steel, 0.03, 0.03, 2.2, p[0], g + 16.8, p[1], 6);
    const fg = new THREE.PlaneGeometry(0.6, 0.4); fg.translate(0.3, 0, 0);
    const m = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: flagTex(k), side: THREE.DoubleSide, roughness: 0.8 }));
    m.position.set(p[0], g + 18.75, p[1]); m.rotation.y = R.rot; cb.extras.push(m);
  });
}

// The single-storey shop row on the corner of Rua Camilo Castelo Branco (west) and the pedestrian Rua Dr. Teófilo
// Braga (south): OSM 373901303 ("Teófilo Braga 70") with the little way 373901308 ("68") that sits inside its south-east
// corner (same flat roof, same height in the LiDAR, so it is drawn as one mass). From Diogo's three Street View photos
// (2026-05, all from one spot in Rua Camilo Castelo Branco, looking east at the WEST front), on the LiDAR outline.
// Positions along the front come from a fit of the three photos (hfov 74 deg, rms 1 px), scaled by the camera's
// distance from the wall (4.8 m; the index puts the camera 2 m too close) and pinned on the south corner.
//  - West front, north -> south: a shop window with sage curtains under its own awning, then the LAR unit under a
//    long white fold-out awning with "LAR" on the valance (a narrow white board, an ochre pilaster that runs up to the
//    cornice, a white board, a frameless glass double door on a marble step, a wide white board with a downpipe), then
//    the Estabelecimentos Cipriano unit under a second awning ("ESTºs CIPRIANO"): a display window full of cushions
//    in a marble frame, a narrow white board, the ochre corner pier. The white boards cover old shop windows (they're
//    tagged with graffiti in real life: left off). Ochre-yellow ground floor, white wall above, a moulded cornice on a
//    parapet with ochre breakfronts over the pilaster and at the corner; the street-name plate and a lamp bracket.
//  - The south (Teófilo Braga) front and the north end of the west front are not in any photo: same colours and
//    cornice, no openings invented.
import * as THREE from 'three';
import { CB, Fr, type P, front, paintMat, plasterMat, textTex } from './kit';
import type { RefModule } from './index';

// LiDAR-registered outline (align.json) of 373901303, merged with 373901308 (its notch in the south-east corner)
const N: P = [-242.9, 17.9], SW: P = [-238.7, 34.1], SE: P = [-222.3, 29.5];
const RING: P[] = [SW, SE, [-226.4, 14.9], [-226.8, 13.5], N];     // CCW in x/z (checked by ccw() below anyway)

const T = 0.12;                       // the facade layer: openings sit in a reveal this deep
const Y_GF = 3.3;                     // top of the ochre ground floor (hidden behind the awnings)
const Y_ROOF = 3.5;                   // flat roof (LiDAR 3.3-3.7)
const Y_COR = 4.4;                    // cornice bottom; the parapet cap is at 4.85
const OPEN_TOP = 2.6;                 // heads of the boards / door / windows (hidden behind the valances)

const ccwRing = (r: P[]): P[] => { let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return a < 0 ? [...r].reverse() : r; };

// ---------- canvas pictures for what is seen through the glass
function folds(x: CanvasRenderingContext2D, w: number, h: number, base: [number, number, number], step: number, amp: number) {
  for (let i = 0; i < w; i++) {
    const k = 1 + amp * Math.sin((i / step) * Math.PI * 2) + amp * 0.5 * Math.sin((i / (step * 0.37)) * Math.PI * 2);
    x.fillStyle = `rgb(${Math.min(255, base[0] * k) | 0},${Math.min(255, base[1] * k) | 0},${Math.min(255, base[2] * k) | 0})`;
    x.fillRect(i, 0, 1, h);
  }
}
function pillow(x: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, rot: number, col: string) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.fillStyle = col; x.beginPath();
  x.moveTo(-w / 2, -h / 2); x.quadraticCurveTo(0, -h / 2 + 8, w / 2, -h / 2); x.quadraticCurveTo(w / 2 - 8, 0, w / 2, h / 2);
  x.quadraticCurveTo(0, h / 2 - 8, -w / 2, h / 2); x.quadraticCurveTo(-w / 2 + 8, 0, -w / 2, -h / 2); x.fill();
  const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
  x.fillStyle = g; x.fill(); x.restore();
}
/** The cushion shop's display (Cipriano): beige/pink drapes, red bead garlands, cushions piled on a low platform. */
const cushionTex = () => textTex(512, 512, (x) => {
  folds(x, 512, 512, [206, 186, 172], 30, 0.05);
  x.fillStyle = 'rgba(70,55,45,0.2)'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#b8382c'; x.lineWidth = 5;
  for (const [a, b] of [[20, 250], [250, 470], [120, 360]]) { x.beginPath(); x.moveTo(a, 10); x.quadraticCurveTo((a + b) / 2, 230, b, 10); x.stroke(); }
  x.fillStyle = '#d9d1c6'; x.fillRect(0, 330, 512, 182);
  const P2: [number, number, number, number, number, string][] = [
    [60, 420, 120, 110, -0.2, '#e8e2d6'], [150, 430, 110, 120, 0.15, '#cdb3b8'], [40, 455, 70, 90, 0.1, '#6c2330'],
    [110, 455, 80, 110, -0.25, '#a8c8b4'], [260, 420, 150, 120, 0.1, '#d6bfc6'], [380, 410, 140, 110, -0.15, '#ede8e0'],
    [460, 440, 110, 120, 0.2, '#c9b3c7'], [210, 465, 120, 80, 0.05, '#bca39f'], [330, 470, 130, 80, -0.05, '#f0ebe4'],
  ];
  for (const [cx, cy, w, h, r, c] of P2) pillow(x, cx, cy, w, h, r, c);
});
/** The north shop's window: sage sheer curtains, green and white cushions at the foot. */
const curtainTex = () => textTex(512, 512, (x) => {
  folds(x, 512, 512, [168, 178, 150], 24, 0.06);
  x.fillStyle = 'rgba(40,45,30,0.12)'; x.fillRect(0, 0, 512, 512);
  for (const [cx, cy, w, h, r, c] of [[40, 450, 90, 90, 0.05, '#3e5b46'], [120, 455, 90, 95, -0.1, '#46664f'], [230, 440, 150, 120, 0.12, '#cfdcdc'], [330, 460, 100, 90, 0, '#e6ebe8']] as [number, number, number, number, number, string][]) pillow(x, cx, cy, w, h, r, c);
});
/** White sheer drape behind the LAR door (bluer and pulled back on the right leaf). */
const drapeTex = () => textTex(256, 512, (x) => {
  folds(x, 256, 512, [226, 228, 225], 22, 0.03);
  const g = x.createLinearGradient(128, 0, 256, 0); g.addColorStop(0, 'rgba(90,120,130,0)'); g.addColorStop(0.3, 'rgba(90,120,130,0.45)'); g.addColorStop(1, 'rgba(90,120,130,0.35)');
  x.fillStyle = g; x.fillRect(128, 120, 128, 392);
});

let glassM: THREE.Material | null = null;
const clearGlass = () => glassM ??= new THREE.MeshStandardMaterial({ color: '#c4d0d4', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.3, depthWrite: false });
const pic = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 });

function build(cb: CB) {
  const ring = ccwRing(RING);
  const g0 = cb.base(ring);
  const { F, L } = front(N, SW, ring);                 // west front, s from the north end
  const { F: FS, L: LS } = front(SW, SE, ring);         // south front, s from the corner
  const gF = Math.min(cb.ground(F.W(1, 0.5)), cb.ground(F.W(L / 2, 0.5)), cb.ground(F.W(L - 0.5, 0.5)));
  const gS = Math.min(cb.ground(FS.W(0.5, 0.5)), cb.ground(FS.W(LS / 2, 0.5)), cb.ground(FS.W(LS - 0.5, 0.5)));

  const white = plasterMat('#f6f5f1'), ochre = plasterMat('#f0c57e'), ochreP = paintMat('#eec27a', 0.75, 0);
  const board = paintMat('#efeee9', 0.8, 0), corniceM = paintMat('#f3f2ee', 0.75, 0);
  const marble = paintMat('#e9e3d8', 0.35, 0.05), roofM = paintMat('#c8beb1', 0.95, 0);
  const steel = paintMat('#c3c5c3', 0.25, 0.9);

  // ---- the mass and its flat roof
  cb.mass(white, ring, g0 - 0.5, g0 + Y_ROOF);
  cb.mass(roofM, ring, g0 + Y_ROOF - 0.02, g0 + Y_ROOF + 0.005, false);

  // ---- parapet + cornice on both street fronts (miters overlap at the corner)
  const cornice = (Fx: Fr, s0: number, s1: number, g: number, m: THREE.Material, extra = 0) => {
    const e = extra, d = extra ? 0.005 : 0;          // a breakfront stands a hair proud on every face (no z-fighting)
    const y = g + Y_COR;
    cb.box(m, Fx, s0, s1, 0, T + 0.04 + e, y - d, y + 0.07 + d);
    cb.box(m, Fx, s0, s1, 0, T + 0.015 + e, y + 0.07 - d, y + 0.2 + d);
    cb.box(m, Fx, s0, s1, 0, T + 0.07 + e, y + 0.2 - d, y + 0.26 + d);
    cb.box(m, Fx, s0, s1, 0, T + 0.12 + e, y + 0.26 - d, y + 0.36 + d);
    cb.box(m, Fx, s0, s1, -0.25, T + 0.06 + e, y + 0.36 - d, y + 0.45 + d);
  };
  const upper = (Fx: Fr, len: number, g: number, sA: number, sB: number) => {
    cb.box(white, Fx, sA, sB, 0, T, g + Y_GF, g + Y_COR);                  // white upper skin
    cb.box(white, Fx, 0, len, -0.25, 0, g + Y_ROOF, g + Y_COR + 0.36);      // parapet behind it
  };
  upper(F, L, gF, 0, L);
  upper(FS, LS, gS, -T, LS);
  cornice(F, 0, L + T + 0.16, gF, corniceM);
  cornice(FS, -(T + 0.16), LS, gS, corniceM);
  // ochre breakfront at the corner (the cornice's end block)
  cornice(F, 15.98, L + T + 0.2, gF, ochreP, 0.03);
  cornice(FS, -(T + 0.2), 0.74, gS, ochreP, 0.03);

  // ---- west front, ground floor
  // openings (s0, s1, y0 above the pavement) cut through the ochre layer
  const W_CURT: [number, number, number] = [4.15, 6.46, 0.2];
  const W_DOOR: [number, number, number] = [9.5, 10.8, 0.17];
  const W_CUSH: [number, number, number] = [12.89, 15.02, 0.35];
  const opens = [W_CURT, W_DOOR, W_CUSH];
  let s = 0;
  for (const [a, b, y0] of opens) {
    cb.box(ochre, F, s, a, 0, T, gF - 0.3, gF + Y_GF);                     // full-height ochre between openings
    cb.box(ochre, F, a, b, 0, T, gF - 0.3, gF + y0);                       // under the opening
    cb.box(ochre, F, a, b, 0, T, gF + OPEN_TOP, gF + Y_GF);                // over it
    cb.box(paintMat('#2a2724', 0.9, 0), F, a, b, 0, 0.004, gF + y0, gF + OPEN_TOP);   // dark back of the reveal
    s = b;
  }
  cb.box(ochre, F, s, L, 0, T, gF - 0.3, gF + Y_GF);
  // the pilaster between the narrow board and the LAR board, ochre right up to the cornice, which breaks forward over it
  cb.box(ochre, F, 7.46, 8.06, 0, T + 0.04, gF - 0.3, gF + Y_COR);
  cb.box(ochreP, F, 7.42, 8.1, 0, T + 0.07, gF + Y_COR - 0.12, gF + Y_COR);
  cornice(F, 7.42, 8.1, gF, ochreP, 0.03);

  // white boards over the old shop windows (graffiti left off)
  for (const [a, b] of [[6.64, 7.46], [8.06, 9.33], [11.0, 12.72], [15.22, 15.96]]) cb.box(board, F, a, b, T, T + 0.025, gF + 0.6, gF + OPEN_TOP);
  // white downpipe at the foot of the LAR board
  cb.cyl(paintMat('#eeeeea', 0.5, 0), F, 12.05, T + 0.06, 0.035, 0.035, gF - 0.1, gF + 0.62, 10);

  // display windows: marble frame lining the reveal, a projecting marble sill, the picture behind clear glass
  const showWindow = (a: number, b: number, y0: number, tex: THREE.Texture) => {
    const ft = 0.06, y1 = gF + OPEN_TOP;
    cb.box(marble, F, a, a + ft, -0.02, T + 0.015, gF + y0, y1); cb.box(marble, F, b - ft, b, -0.02, T + 0.015, gF + y0, y1);
    cb.box(marble, F, a, b, -0.02, T + 0.015, y1 - ft, y1);
    cb.box(marble, F, a - 0.06, b + 0.06, 0, T + 0.07, gF + y0 - 0.06, gF + y0 + 0.015);
    cb.plane(pic(tex), F, (a + b) / 2, 0.01, gF + y0 + (OPEN_TOP - y0) / 2, b - a - 2 * ft, OPEN_TOP - y0 - ft);
    cb.plane(clearGlass(), F, (a + b) / 2, 0.06, gF + y0 + (OPEN_TOP - y0) / 2, b - a - 2 * ft, OPEN_TOP - y0 - ft, { transparent: true });
    cb.box(paintMat('#d9d7d0', 0.4, 0.3), F, a + ft, b - ft, 0.05, 0.07, gF + y0 + 0.015, gF + y0 + 0.05);   // glazing bead
  };
  showWindow(W_CURT[0], W_CURT[1], W_CURT[2], curtainTex());
  showWindow(W_CUSH[0], W_CUSH[1], W_CUSH[2], cushionTex());

  // the LAR door: frameless glass pair in a thin marble lining, on a marble step; long steel bar handles, floor patches.
  // (A custom door rather than kit door(): this one has no stiles or kick panel. Same build: lining proud, leaves set
  //  back into the reveal, glass set into it.)
  {
    const [a, b, y0] = W_DOOR, ft = 0.05, top = gF + OPEN_TOP, yb = gF + y0;
    cb.box(marble, F, a - ft, a, -0.02, T + 0.02, yb, top + ft); cb.box(marble, F, b, b + ft, -0.02, T + 0.02, yb, top + ft);
    cb.box(marble, F, a - ft, b + ft, -0.02, T + 0.02, top, top + ft);
    cb.box(marble, F, a - 0.12, b + 0.12, 0, T + 0.2, gF - 0.1, yb);                      // the step
    cb.solid(F, a - 0.12, b + 0.12, 0, T + 0.2, gF - 0.1, yb);
    cb.plane(pic(drapeTex()), F, (a + b) / 2, 0.01, (yb + top) / 2, b - a, top - yb);
    const mid = (a + b) / 2, gap = 0.008;
    for (const [l0, l1] of [[a + gap, mid - gap / 2], [mid + gap / 2, b - gap]]) {
      cb.plane(clearGlass(), F, (l0 + l1) / 2, 0.05, (yb + top) / 2, l1 - l0, top - yb - 0.02, { transparent: true });
      for (const e of [l0 + 0.08, l1 - 0.08]) cb.box(steel, F, e - 0.06, e + 0.06, 0.04, 0.065, yb + 0.005, yb + 0.07);   // patch fittings
      cb.box(steel, F, l0 + 0.02, l1 - 0.02, 0.04, 0.06, top - 0.06, top - 0.01);
    }
    for (const h of [mid - 0.07, mid + 0.07]) {
      cb.cyl(steel, F, h, 0.13, 0.014, 0.014, yb + 0.75, yb + 1.95, 8);
      for (const yy of [yb + 0.85, yb + 1.85]) cb.box(steel, F, h - 0.008, h + 0.008, 0.05, 0.13, yy - 0.008, yy + 0.008);
    }
    cb.box(steel, F, mid - 0.06, mid + 0.06, 0.05, 0.08, yb + 1.12, yb + 1.24);              // the lock patch
  }

  // ---- awnings: wall cassette, sloping cloth on fold arms, front bar and a valance carrying the shop's name
  const cloth = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.9, side: THREE.DoubleSide });
  const arm = paintMat('#e6e6e2', 0.4, 0.4);
  const valTex = (text: string, col: string, px: number, spacing: number) => textTex(2048, 128, (x) => {
    x.fillStyle = '#ecebe6'; x.fillRect(0, 0, 2048, 128);
    for (let i = 0; i < 2048; i += 6) { x.fillStyle = i % 12 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.05)'; x.fillRect(i, 0, 3, 128); }
    x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(0, 118, 2048, 10);
    if (!text) return;
    (x as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
    x.fillStyle = col; x.font = `300 ${px}px "Bahnschrift Light", "Bahnschrift", "Segoe UI Light", Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 1024, 68);
  });
  const awning = (s0: number, s1: number, tex: THREE.Texture) => {
    const yT = gF + 3.62, yF = gF + 2.38, oT = 0.2, oF = 1.78;
    cb.box(paintMat('#efefeb', 0.5, 0.2), F, s0, s1, T, T + 0.2, yT - 0.1, yT + 0.12);          // cassette
    const p = (ss: number, o: number, y: number) => { const [x, z] = F.W(ss, o); return [x, y, z]; };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, T + oT, yT), ...p(s1, T + oT, yT), ...p(s1, T + oF, yF), ...p(s0, T + oF, yF)], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    cb.b.add(cloth, geo);
    cb.box(paintMat('#f0f0ec', 0.45, 0.3), F, s0, s1, T + oF - 0.05, T + oF + 0.02, yF - 0.06, yF + 0.03);   // front bar
    const vm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
    cb.plane(vm, F, (s0 + s1) / 2, T + oF + 0.025, yF - 0.15, s1 - s0, 0.28);
    // two fold arms under the cloth
    const len = Math.hypot(oF - oT - 0.05, yT - yF - 0.12), ang = Math.asin((yT - yF - 0.12) / len);
    for (const sa of [s0 + 0.2, s1 - 0.2]) {
      const g = new THREE.BoxGeometry(0.045, 0.045, len); g.rotateX(ang);
      cb.geo(arm, g, F, sa, T + (oT + oF - 0.05) / 2, (yT - 0.12 + yF) / 2);
    }
  };
  awning(3.95, 6.56, valTex('', '#000', 0, 0));
  awning(6.75, 11.45, valTex('LAR', '#7593ab', 92, 12));
  awning(11.55, 16.6, valTex('ESTºs CIPRIANO', '#7f8d99', 80, 8));

  // ---- the street-name plate near the corner and the little lamp bracket at the corner
  const plate = textTex(512, 320, (x) => {
    x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 512, 320); x.strokeStyle = '#2b2b2b'; x.lineWidth = 10; x.strokeRect(18, 18, 476, 284);
    x.fillStyle = '#262626'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 52px "Bahnschrift", Arial, sans-serif'; x.fillText('RUA', 256, 90);
    x.font = '600 46px "Bahnschrift", Arial, sans-serif'; x.fillText('CAMILO CASTELO', 256, 165); x.fillText('BRANCO', 256, 235);
  });
  cb.box(paintMat('#f2f1ec', 0.5, 0), F, 15.12, 15.62, T, T + 0.02, gF + 3.7, gF + 4.02);
  cb.plane(new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 }), F, 15.37, T + 0.022, gF + 3.86, 0.48, 0.3);
  cb.box(paintMat('#f1f1ed', 0.5, 0.2), F, 16.26, 16.34, T, T + 0.22, gF + 3.66, gF + 3.7);
  cb.box(paintMat('#ededea', 0.4, 0.2), F, 16.22, 16.38, T + 0.14, T + 0.3, gF + 3.5, gF + 3.66);

  // ---- south front (not photographed): the same ochre ground floor, wrapping round the corner pier
  cb.box(ochre, FS, -T, LS, 0, T, gS - 0.3, gS + Y_GF);
}

const mod: RefModule = {
  name: 'teofilo-66-70',
  ids: [373901303, 373901308],
  build,
};
export default mod;

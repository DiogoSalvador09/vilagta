// The west end of Rua do Exército from Diogo's photos (Street View 2026-05 / 2024-09), on the align.json fronts:
//  - w376254820, east front (s from the south): grey marble under the first floor: a curtained window, a small window,
//    the dark double door, a shop window, a louvred window; above, two white balconies whose parapets have a
//    semicircle cut out of the top, dark bars across it, louvred shutters behind.
//  - w376254794, west front (s from the north): white over grey marble: Barbearia da Vila's window under a segmental arch
//    on stepped corbels, the barber's pole, a glazed door under a round fanlight, the Livraria's window under its awning,
//    two glazed doors under the same stepped arches; a projecting balcony over the Livraria.
//  - w376254794, north front (s from the east): the white corner tower: the Retiro dos Caçadores café under its awning,
//    a glazed door under a round fanlight; a projecting bay above (railing, glazed balcony, railing).
//  - w376254797 (Retiro dos Caçadores), north fronts (s from the east): the ochre block: yellow ground floor with a
//    stone pier, the white double door and the café door; full-width ochre balconies with a pierced white frieze (open
//    on the first floor, glazed above); the white recess; the yellow strip with roller windows.
//  - w376064950, east front: a weathered ochre single storey with a big wooden garage door in a moulded surround.
//  - w376064951, east front (s from the south): weathered cream: two white casements and a green iron door.
// (The Barber Shop, nº 38, in the same photos, is Exército 48's front in b_teofilo_90_gothic_arches.ts: w376254801
// behind it has no street front.)
import * as THREE from 'three';
import { type Fr, paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const white = mats.plaster('#f5f4ef'), wf = { c: '#f2f2ee', w: 0.07 }, dk = { c: '#2c2e30', w: 0.06 };
  const marble = mats.stone('#9aa0a4'), dark = '#2c2e30';
  const roller = (s: number, y0: number, w = 1.3, h = 1.3): Opening => ({ kind: 'win', s, w, y0, h, col: '#efefea', frame: wf, shutter: 0.55 });

  // ---- w376254820 (east front, s from the south) ----
  const r820: P[] = [[-367.5, -224.5], [-364.7, -213.5], [-376.4, -210.3], [-379.2, -221.4]];
  const h820 = house(cb, {
    a: [-364.7, -213.5], b: [-367.5, -224.5], ring: r820, eave: 6.6, parapet: 7.0, wall: white, base: { y: 3.0, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5a5e62' },
    openings: [
      { kind: 'win', s: 2.4, w: 1.8, y0: 0.45, h: 1.95, col: dark, cols: 2, rows: 1, frame: dk },
      { kind: 'win', s: 4.3, w: 0.6, y0: 0.6, h: 1.7, col: dark, cols: 1, rows: 3, frame: dk },
      { kind: 'door2', s: 5.3, w: 1.2, y0: 0.05, h: 2.4, col: dark, fill: 'glass', cols: 2, rows: 3, frame: dk },
      { kind: 'win', s: 7.65, w: 1.3, y0: 0.35, h: 2.05, col: '#4a4c4e', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 9.2, w: 1.5, y0: 0.9, h: 1.5, col: '#5a4a38', fill: 'louvres', frame: dk },
      // upstairs: louvred doors behind the two balconies, the small window between them
      { kind: 'french', s: 2.0, w: 1.0, y0: 3.4, h: 2.2, col: '#4c5248', fill: 'louvres', frame: 'none' },
      { kind: 'win', s: 5.0, w: 1.5, y0: 4.5, h: 0.6, col: '#2c2e30', cols: 3, rows: 1, frame: wf },
      { kind: 'french', s: 8.9, w: 1.0, y0: 3.4, h: 2.2, col: '#4c5248', fill: 'louvres', frame: 'none' },
    ],
  });
  for (const [s0, s1] of [[0.2, 3.6], [6.4, 11.3]]) semicircleBalcony(cb, h820.F, h820.g, s0, s1);

  // ---- w376254794: the white corner tower (west front s from the north, north front s from the east) ----
  const r794: P[] = [[-352.4, -238.7], [-361.0, -236.3], [-364.9, -251.3], [-356.5, -253.5], [-353.2, -240.2], [-349.1, -230.2], [-349.9, -230.0]];
  const hw = house(cb, {
    a: [-364.9, -251.3], b: [-361.0, -236.3], ring: r794, eave: 12.8, wall: white, base: { y: 0.6, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5a5e62' },
    openings: [
      { kind: 'win', s: 1.6, w: 2.4, y0: 0.6, h: 2.35, col: '#f2f2ee', cols: 3, rows: 1, frame: wf },
      { kind: 'door', s: 3.9, w: 1.0, y0: 0.05, h: 2.9, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: wf, arch: 0.5 },
      { kind: 'win', s: 6.8, w: 1.9, y0: 0.6, h: 2.2, col: '#f2f2ee', cols: 1, rows: 1, frame: wf },
      { kind: 'door2', s: 9.4, w: 1.6, y0: 0.05, h: 2.95, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'door2', s: 11.9, w: 1.6, y0: 0.05, h: 2.95, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: wf },
      ...[1.6, 6.8, 9.4, 11.9, 14.4].flatMap((s) => [4.2, 7.1, 10.0].map((y0) => roller(s, y0))),
    ],
    balconies: [{ s0: 5.2, s1: 8.4, y: 3.4, d: 1.0, solid: 1.0, front: '#f3f2ee', edge: '#e6e4de' }],
  });
  stepArch(cb, hw.F, hw.g, 1.6, 2.4 + 0.5, 3.3);
  for (const s of [9.4, 11.9]) stepArch(cb, hw.F, hw.g, s, 2.2, 3.35);
  barberWindow(cb, hw.F, hw.g, 1.6);
  awning(cb, hw.F, hw.g, 6.8, 2.2, 'Livraria', '#f2f2ee', '#2f4f72', 'serif');
  // the barber's pole
  cb.cyl(paintMat('#f2f2f2', 0.4, 0), hw.F, 2.95, 0.12, 0.06, 0.06, hw.g + 2.1, hw.g + 2.75, 10);
  for (let k = 0; k < 4; k++) cb.cyl(paintMat(k % 2 ? '#c8282a' : '#2f3f9a', 0.4, 0), hw.F, 2.95, 0.12, 0.062, 0.062, hw.g + 2.17 + k * 0.14, hw.g + 2.23 + k * 0.14, 10);
  const hn = house(cb, {
    a: [-356.5, -253.5], b: [-364.9, -251.3], ring: r794, mass: false, roof: false, eave: 12.8, wall: white, base: { y: 0.6, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5a5e62' },
    openings: [
      { kind: 'win', s: 1.9, w: 2.6, y0: 0.6, h: 2.1, col: '#f2f2ee', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 5.6, w: 1.1, y0: 0.05, h: 2.9, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: wf, arch: 0.55 },
      // the bay: railing, glazed balcony, railing; the window column beside it
      { kind: 'french', s: 2.2, w: 1.0, y0: 3.3, h: 2.2, col: '#eeeeea', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'french', s: 2.2, w: 1.0, y0: 9.1, h: 2.2, col: '#eeeeea', fill: 'glass', cols: 2, rows: 1, frame: wf },
      ...[4.2, 7.1, 10.0].map((y0) => roller(6.9, y0, 1.2, 1.25)),
    ],
    balconies: [
      { s0: 0.4, s1: 4.4, y: 3.25, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' },
      { s0: 0.4, s1: 4.4, y: 6.15, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', glass: true },
      { s0: 0.4, s1: 4.4, y: 9.05, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' },
    ],
  });
  awning(cb, hn.F, hn.g, 1.9, 3.6, 'RETIRO DOS CAÇADORES', '#efe6d2', '#b0302a', 'bold sans-serif');

  // ---- Retiro dos Caçadores, w376254797 (north fronts, s from the east) ----
  const r797: P[] = [[-340.6, -249.3], [-338.8, -244.2], [-351.3, -241.0], [-356.5, -253.5], [-354.4, -254.0], [-353.2, -250.9], [-350.1, -251.8], [-351.0, -254.9], [-343.0, -256.9]];
  const ochre = mats.weathered('#e2c278'), yel = '#e9cf88';
  const hr = house(cb, {
    a: [-343.0, -256.9], b: [-351.0, -254.9], ring: r797, eave: 12.7, wall: ochre, plinth: { y: 0.35, c: '#c9bfa8', stone: true },
    openings: [
      { kind: 'win', s: 0.9, w: 1.1, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.4 },
      { kind: 'door2', s: 3.4, w: 1.3, y0: 0.05, h: 2.55, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'door', s: 5.3, w: 1.1, y0: 0.05, h: 2.55, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 7.1, w: 1.4, y0: 0.6, h: 2.0, col: '#efefea', cols: 1, rows: 1, frame: wf },
      ...[1.6, 4.2, 6.6].flatMap((s) => [3.4, 6.3, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.5, y0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.35 }))),
    ],
  });
  cb.box(mats.stone('#cfc6b0'), hr.F, 4.15, 4.6, -0.01, 0.08, hr.g, hr.g + 2.8);   // the stone pier between the doors
  for (const [k, y] of [[0, 3.05], [1, 5.95], [2, 8.85]] as const) ochreBalcony(cb, hr.F, hr.g, 0.1, 8.15, y, k > 0, yel);
  // the white recess and the yellow strip with roller windows
  const hrec = house(cb, {
    a: [-350.1, -251.8], b: [-353.2, -250.9], ring: r797, mass: false, roof: false, eave: 12.7, wall: white, plinth: { y: 0.35, c: '#c9bfa8', stone: true },
    openings: [{ kind: 'door', s: 1.6, w: 1.0, y0: 0.05, h: 2.4, col: '#efefea', fill: 'glass', cols: 1, rows: 2, frame: wf }, ...[3.4, 6.3, 9.2].map((y0) => roller(1.6, y0, 1.1, 1.3))],
  });
  void hrec;
  const hy = house(cb, {
    a: [-354.4, -254.0], b: [-356.5, -253.5], ring: r797, mass: false, roof: false, eave: 12.7, wall: mats.plaster(yel), plinth: { y: 0.35, c: '#c9bfa8', stone: true },
    openings: [{ kind: 'win', s: 1.1, w: 1.2, y0: 0.7, h: 1.5, col: '#efefea', frame: wf }, ...[3.6, 6.5, 9.4].map((y0) => roller(1.1, y0, 1.2, 1.3))],
  });
  awning(cb, hy.F, hy.g, 1.1, 2.2, '', '#efe6d2', '#b0302a', 'bold sans-serif');

  // ---- w376064950: the old garage (east front, s from the south) ----
  const ow = mats.weathered('#d9b46c');
  const hg = house(cb, {
    a: [-389.6, -152.1], b: [-391.8, -160.8], ring: [[-413.1, -145.8], [-415.3, -154.4], [-415.4, -154.9], [-405.5, -157.4], [-391.8, -160.8], [-389.6, -152.1]],
    eave: 4.7, parapet: 5.0, wall: ow, plinth: { y: 0.3, c: '#b89a62' },
    openings: [{ kind: 'door2', s: 4.6, w: 2.8, y0: 0.05, h: 2.75, col: '#7a5a3a', fill: 'panels', cols: 2, rows: 3, frame: { c: '#d4b878', w: 0.28, p: 0.08 } }],
  });
  // the moulded surround: lintel and jambs standing proud of the wall
  const mo = paintMat('#cdb070', 0.9, 0);
  cb.box(mo, hg.F, 2.75, 6.45, -0.01, 0.1, hg.g + 2.85, hg.g + 3.25);
  for (const [s0, s1] of [[2.75, 3.15], [6.05, 6.45]]) cb.box(mo, hg.F, s0, s1, -0.01, 0.1, hg.g, hg.g + 2.85);

  // ---- w376064951 (east front, s from the south) ----
  const r951: P[] = [[-405.5, -157.4], [-406.8, -162.3], [-401.1, -163.7], [-401.9, -166.8], [-407.6, -165.3], [-409.2, -171.1], [-395.4, -174.7], [-391.8, -160.8]];
  house(cb, {
    a: [-391.8, -160.8], b: [-395.4, -174.7], ring: r951, eave: 7.3, wall: mats.weathered('#e8d6a8'), plinth: { y: 0.3, c: '#c4b48a' }, cornice: '#f0ece2',
    // the paler upper wall above a thin moulding over the openings
    bands: [{ y0: 2.75, y1: 7.3, c: '#efe8d8', p: 0.005 }, { y0: 2.7, y1: 2.82, c: '#f2eee4', p: 0.05 }],
    openings: [
      { kind: 'win', s: 5.0, w: 0.95, y0: 0.95, h: 1.35, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#f2f0ea', w: 0.1 } },
      { kind: 'win', s: 7.4, w: 0.95, y0: 0.95, h: 1.35, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#f2f0ea', w: 0.1 } },
      { kind: 'door', s: 10.4, w: 1.05, y0: 0.05, h: 2.4, col: '#3e6a48', fill: 'iron', frame: { c: '#f2f0ea', w: 0.1 } },
    ],
  });
}

/** A white balcony whose solid parapet has a semicircle cut down from its top edge, two dark bars across the cut. */
function semicircleBalcony(cb: CB, F: Fr, g: number, s0: number, s1: number) {
  const W = paintMat('#f4f3ee', 0.85, 0), y = 3.1, d = 0.9, h = 1.1, w = s1 - s0, r = Math.min(0.95, w * 0.3);
  cb.box(W, F, s0, s1, 0, d, g + y - 0.2, g + y);   // slab
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w, h);
  const c = w * 0.55;
  sh.lineTo(c + r, h); sh.absarc(c, h, r, 0, Math.PI, true); sh.lineTo(0, h); sh.closePath();
  cb.geo(W, new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }), F, s0, d - 0.12, g + y);
  for (const side of [-1, 1]) cb.box(W, F, side < 0 ? s0 : s1 - 0.12, side < 0 ? s0 + 0.12 : s1, 0, d, g + y, g + y + h);   // returns
  const bar = paintMat('#2a2c2e', 0.5, 0.3);
  for (const yy of [h - 0.35, h - 0.05]) cb.box(bar, F, s0 + c - r - 0.05, s0 + c + r + 0.05, d - 0.08, d - 0.03, g + y + yy - 0.04, g + y + yy);
}

/** The ochre balconies of the Retiro block: a solid front with a pierced white frieze on top; glazed above when closed in. */
function ochreBalcony(cb: CB, F: Fr, g: number, s0: number, s1: number, y: number, glazed: boolean, col: string) {
  const O = paintMat(col, 0.9, 0), wht = paintMat('#f2f0e8', 0.8, 0), d = 1.2;
  cb.box(O, F, s0, s1, 0, d, g + y - 0.15, g + y + 0.75);
  cb.box(wht, F, s0, s1, d - 0.02, d + 0.02, g + y + 0.75, g + y + 0.95);
  for (let s = s0 + 0.12; s < s1 - 0.1; s += 0.22) cb.box(paintMat('#8a7a58', 0.9, 0), F, s, s + 0.08, d + 0.021, d + 0.025, g + y + 0.8, g + y + 0.9);
  if (glazed) {
    const gl = new THREE.MeshStandardMaterial({ color: '#b8c8d0', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
    cb.box(gl, F, s0, s1, d - 0.06, d - 0.02, g + y + 0.95, g + y + 2.7);
    for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / 5) cb.box(wht, F, s - 0.03, s + 0.03, d - 0.08, d, g + y + 0.95, g + y + 2.7);
    cb.box(wht, F, s0, s1, d - 0.08, d, g + y + 2.65, g + y + 2.75);
  }
}

/** A segmental arch on stepped corbels framing a shop window or door (the white tower's shopfronts). */
function stepArch(cb: CB, F: Fr, g: number, s: number, w: number, y: number) {
  const W = paintMat('#f4f3ee', 0.85, 0), r = w / 2 + 0.25;
  const sh = new THREE.Shape();
  sh.moveTo(-r, 0); sh.lineTo(-r, 0.25); sh.quadraticCurveTo(0, 0.95, r, 0.25); sh.lineTo(r, 0);
  sh.lineTo(r - 0.2, 0); sh.quadraticCurveTo(0, 0.62, -r + 0.2, 0); sh.closePath();
  cb.geo(W, new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 12 }), F, s, 0, g + y);
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = s + e * (r + 0.05 - k * 0.07);
    cb.box(W, F, x - 0.09, x + 0.09, 0, 0.16 - k * 0.04, g + y - 0.1 - k * 0.12, g + y + 0.02 - k * 0.12);
  }
}

/** Barbearia da Vila: the dark window with its lettering between red-white-blue stripes. */
function barberWindow(cb: CB, F: Fr, g: number, s: number) {
  const stripes = (x: CanvasRenderingContext2D, y: number) => { for (let i = 0; i < 12; i++) { x.fillStyle = ['#c8282a', '#f4f4f4', '#2f3f9a', '#f4f4f4'][i % 4]; x.beginPath(); x.moveTo(i * 24, y); x.lineTo(i * 24 + 24, y); x.lineTo(i * 24 + 14, y + 12); x.lineTo(i * 24 - 10, y + 12); x.fill(); } };
  cb.plane(textTex(256, 180, (x) => {
    x.fillStyle = '#1e2024'; x.fillRect(0, 0, 256, 180); stripes(x, 4); stripes(x, 164);
    x.fillStyle = '#f2f2f2'; x.font = 'bold 22px sans-serif'; const t = 'BARBEARIA DA VILA'; x.fillText(t, 128 - x.measureText(t).width / 2, 100);
    x.beginPath(); x.ellipse(110, 70, 16, 5, 0.2, 0, 7); x.ellipse(146, 70, 16, 5, -0.2, 0, 7); x.fill();
  }), F, s, -0.12, g + 1.6, 2.3, 1.62);
}

/** A slanted fabric awning with a valance, its label in the given colour. */
function awning(cb: CB, F: Fr, g: number, s: number, w: number, label: string, bg: string, fg: string, font: string) {
  const t = textTex(512, 64, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 512, 64); x.fillStyle = fg; x.font = `30px ${font}`; x.fillText(label, 256 - x.measureText(label).width / 2, 44); });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
  cb.geo(new THREE.MeshStandardMaterial({ color: bg, roughness: 0.85, side: THREE.DoubleSide }), new THREE.BoxGeometry(w, 0.03, 1.1).rotateX(0.32).translate(0, 0, 0.52), F, s, 0, g + 2.95);
  cb.plane(m, F, s, 1.06, g + 2.66, w, 0.3);
}

const mod: RefModule = {
  name: 'retiro-cacadores-exercito-west',
  ids: [376254820, 376254794, 376254797, 376064950, 376064951],
  build,
};
export default mod;

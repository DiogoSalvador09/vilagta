// Associação de Pescadores Santo António de Arenilha (OSM 264601559), Rua de Arenilha by the river, rebuilt from
// Street View 2026-05 in Ricardo's photo folder (it was drawn as a corrugated shed). A white single-storey hall,
// everything trimmed in bright blue: on the street two gables side by side, each with stepped shoulders and a blue
// coping; a blue plinth drawn as big blocks with white joints; blue bands at the sills and under the parapet; blue
// window frames with grilles; the door under a blue canopy up three steps with a blue railing; the name plaque
// "ASSOCIAÇÃO DE PESCADORES / SANTO ANTÓNIO DE ARENILHA" over it. Fibre-cement roofs behind the gables.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, textTex, type P } from './civicKit';

export const PESCADORES_BUILDINGS = [264601559];
const A: P = [310.1, 841.6], B: P = [313.4, 860.8], C: P = [285.2, 865.5], D: P = [281.3, 846.6];   // A-B the street (east)
const EAVE = 4.9, PEAK = 7.9, BLUE = '#1f56c8';

function plinthTex() {
  const t = textTex(256, 128, (x) => {
    x.fillStyle = BLUE; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#f2f2ef'; x.fillRect(0, 62, 256, 5); x.fillRect(0, 0, 256, 4);
    for (const [y, o] of [[0, 0], [64, 64]]) for (let c = 0; c < 3; c++) x.fillRect(o + c * 128, y, 5, 64);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function plaqueTex() {
  return textTex(512, 128, (x) => {
    x.fillStyle = '#c9ccce'; x.fillRect(0, 0, 512, 128);
    x.strokeStyle = '#6c7174'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 122);
    x.fillStyle = '#2a3442'; x.textAlign = 'center'; x.font = 'bold 34px Arial, Helvetica, sans-serif';
    x.fillText('ASSOCIAÇÃO DE PESCADORES', 256, 54); x.fillText('SANTO ANTÓNIO DE ARENILHA', 256, 98);
    for (const cx of [34, 478]) { x.strokeStyle = '#2a3442'; x.lineWidth = 3; x.strokeRect(cx - 16, 40, 32, 40); }
  });
}

export function buildPescadores(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'pescadores';
  const cb = new CB(terrain, phys);
  const g = Math.min(...[A, B, C, D].map((p) => cb.ground(p)));
  const Y = (y: number) => g + y;
  const white = new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.88 });
  const blue = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.6 });
  const roofM = new THREE.MeshStandardMaterial({ color: '#b7b3aa', roughness: 0.85, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: '#2a3439', roughness: 0.15, metalness: 0.4 });
  const plinthM = new THREE.MeshStandardMaterial({ map: plinthTex(), roughness: 0.6 });
  const plaqueM = new THREE.MeshStandardMaterial({ map: plaqueTex(), roughness: 0.5, metalness: 0.3 });
  cb.b.setUV(plinthM, 1, true); cb.b.setUV(plaqueM, 1, true); cb.b.setUV(white, 3);

  const ctr: P = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
  const Fs = [Fr.out(A, B, ctr), Fr.out(B, C, ctr), Fr.out(C, D, ctr), Fr.out(D, A, ctr)];
  const Ls = [[A, B], [B, C], [C, D], [D, A]].map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  cb.mass(white, [A, B, C, D], Y(-0.6), Y(EAVE));

  const panel = (m: THREE.Material, F: Fr, s0: number, s1: number, o: number, y0: number, y1: number, cw: number, ch: number) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / cw, (uv.getY(i) * h) / ch);
    const [x, z] = F.W((s0 + s1) / 2, o); cb.b.add(m, pg, trs(x, Y((y0 + y1) / 2), z, F.rot));
  };
  /** The two-gable parapet profile over a wall of length L (local x 0..L, y from EAVE - 0.4). */
  const gableShape = (L: number, drop = 0) => {
    const sh = new THREE.Shape(), half = L / 2, y0 = EAVE - 0.4, top = PEAK - drop, sh1 = EAVE + 0.55 - drop;
    sh.moveTo(0, y0); sh.lineTo(0, sh1);
    for (const k of [0, 1]) {
      const a = k * half, m = a + half / 2;
      sh.lineTo(a + 0.6, sh1); sh.lineTo(a + 0.6, sh1 + 0.3); sh.lineTo(m - 0.35, top); sh.lineTo(m + 0.35, top);
      sh.lineTo(a + half - 0.6, sh1 + 0.3); sh.lineTo(a + half - 0.6, sh1);
    }
    sh.lineTo(L, sh1); sh.lineTo(L, y0); sh.closePath();
    return sh;
  };
  // the street (A-B) and back (C-D) gables: blue coping = the profile in blue behind a slightly lower white one
  for (const i of [0, 2]) {
    const F = Fs[i], L = Ls[i];
    const gb = new THREE.ExtrudeGeometry(gableShape(L), { depth: 0.3, bevelEnabled: false }); gb.translate(-L / 2, 0, -0.25);
    cb.geo(blue, gb, F, L / 2, 0, g);
    const gw = new THREE.ExtrudeGeometry(gableShape(L, 0.16), { depth: 0.3, bevelEnabled: false }); gw.translate(-L / 2, -0.0, -0.22);
    cb.geo(white, gw, F, L / 2, 0, g);
  }
  // roofs: two gabled roofs running back from the street gables
  { const F0 = Fs[0], L = Ls[0], depth = Ls[1], half = L / 2;
    const pos: number[] = [];
    for (const k of [0, 1]) {
      const a = k * half, m = a + half / 2, ye = Y(EAVE + 0.45), yr = Y(PEAK - 0.35);
      const pt = (s: number, d: number, y: number) => { const [x, z] = F0.W(s, -d); return [x, y, z]; };
      const q = (p1: number[], p2: number[], p3: number[], p4: number[]) => pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
      q(pt(a + 0.2, 0.2, ye), pt(m, 0.2, yr), pt(m, depth - 0.2, yr), pt(a + 0.2, depth - 0.2, ye));
      q(pt(m, 0.2, yr), pt(a + half - 0.2, 0.2, ye), pt(a + half - 0.2, depth - 0.2, ye), pt(m, depth - 0.2, yr));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    cb.b.add(roofM, geo);
    // the side walls' parapets up to the eaves of the gables
    for (const i of [1, 3]) cb.box(white, Fs[i], -0.1, Ls[i] + 0.1, -0.25, 0.02, Y(EAVE), Y(EAVE + 0.55));
  }

  // walls: blue block plinth, blue bands, all round
  for (let i = 0; i < 4; i++) {
    const F = Fs[i], L = Ls[i];
    panel(plinthM, F, -0.02, L + 0.02, 0.02, -0.4, 1.25, 2.6, 1.3);
    cb.box(blue, F, -0.04, L + 0.04, 0, 0.08, Y(1.25), Y(1.33));
    cb.box(blue, F, -0.04, L + 0.04, 0, 0.1, Y(EAVE - 0.55), Y(EAVE - 0.42));
  }
  /** A window: blue frame and sill, a grille over dark glass. */
  const win = (F: Fr, s: number, w = 1.5, y0 = 1.55, h = 1.5) => {
    cb.box(glass, F, s - w / 2, s + w / 2, 0, 0.02, Y(y0), Y(y0 + h));
    for (const [a, b] of [[s - w / 2 - 0.1, s - w / 2], [s + w / 2, s + w / 2 + 0.1]]) cb.box(blue, F, a, b, 0, 0.06, Y(y0 - 0.1), Y(y0 + h + 0.1));
    cb.box(blue, F, s - w / 2 - 0.1, s + w / 2 + 0.1, 0, 0.06, Y(y0 + h), Y(y0 + h + 0.1));
    cb.box(blue, F, s - w / 2 - 0.2, s + w / 2 + 0.2, 0, 0.14, Y(y0 - 0.12), Y(y0));
    for (let k = 1; k < 6; k++) cb.box(blue, F, s - w / 2 + (k * w) / 6 - 0.015, s - w / 2 + (k * w) / 6 + 0.015, 0.03, 0.05, Y(y0), Y(y0 + h));
    for (const f of [0.33, 0.66]) cb.box(blue, F, s - w / 2, s + w / 2, 0.03, 0.05, Y(y0 + h * f - 0.015), Y(y0 + h * f + 0.015));
  };
  // the street front: window, door with canopy and steps, window, window
  { const F = Fs[0], L = Ls[0], ds = L * 0.36, dw = 1.6;
    for (const s of [2.0, L * 0.62, L - 2.6]) win(F, s);
    cb.box(glass, F, ds - dw / 2, ds + dw / 2, 0, 0.02, Y(0.75), Y(3.1));
    cb.box(white, F, ds - 0.03, ds + 0.03, 0, 0.05, Y(0.75), Y(3.1));
    for (const [a, b] of [[ds - dw / 2 - 0.1, ds - dw / 2], [ds + dw / 2, ds + dw / 2 + 0.1]]) cb.box(white, F, a, b, 0, 0.06, Y(0.7), Y(3.2));
    // canopy: blue beam, slatted roof
    cb.box(blue, F, ds - 2.4, ds + 2.4, 0, 1.25, Y(3.35), Y(3.5));
    for (let k = 0; k < 9; k++) cb.box(blue, F, ds - 2.3 + k * 0.575, ds - 2.25 + k * 0.575, 0, 1.2, Y(3.5), Y(3.56));
    // steps and railing
    for (let k = 0; k < 3; k++) cb.box(white, F, ds - 1.3, ds + 1.3, 0, 1.6 - k * 0.45, Y(-0.3), Y(0.25 * (k + 1)));
    cb.solid(F, ds - 1.3, ds + 1.3, 0, 1.6, Y(-0.3), Y(0.4));
    for (const sx of [-1, 1]) {
      const s = ds + sx * 1.35;
      for (let k = 0; k <= 4; k++) cb.box(blue, F, s - 0.025, s + 0.025, k * 0.4, k * 0.4 + 0.05, Y(0.25), Y(1.25));
      cb.box(blue, F, s - 0.03, s + 0.03, 0, 1.65, Y(1.22), Y(1.28));
    }
    panel(plaqueM, F, ds - 2.0, ds + 2.0, 0.04, 3.75, 4.55, 4.0, 0.8);
    // two letterboxes by the door
    for (const s of [ds - 1.2, ds + 1.2]) cb.box(new THREE.MeshStandardMaterial({ color: '#b9bcbe', metalness: 0.7, roughness: 0.3 }), F, s - 0.15, s + 0.15, 0, 0.12, Y(1.9), Y(2.2));
  }
  // the sides and back: windows in the white wall
  for (const [i, ss] of [[1, [5, 10.5, 16, 21.5]], [2, [4, 10]], [3, [6, 12, 18, 24]]] as const) for (const s of ss) if (s < Ls[i] - 1) win(Fs[i], s, 1.3);
  // air-con unit on the street gable, high up (as in the photos)
  cb.box(new THREE.MeshStandardMaterial({ color: '#ecedeb', roughness: 0.5 }), Fs[0], Ls[0] - 3.2, Ls[0] - 2.3, 0, 0.35, Y(4.6), Y(5.3));

  grp.add(cb.build('pescadores'));
  return grp;
}

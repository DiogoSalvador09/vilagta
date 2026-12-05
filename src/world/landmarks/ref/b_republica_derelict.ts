// Derelict buildings by the river end of Avenida da República and the fishing harbour, from Ricardo's photo folder
// (Street View 2026-05).
//  - OSM 263269668 (east front): a small abandoned house, its ochre-washed render flaking; a gable over the right-hand
//    part with a boarded door and small windows, a lower flat-topped part on the left; purple tags along the wall.
//  - OSM 665223627 (east front): an old warehouse of three gabled bays in stained cream render, the middle bay with a big
//    double sliding door in a blue surround, a strip window high in the gable, blue downpipes between the bays.
//  - OSM 263269669 (north front): an abandoned two-storey block in grey stained concrete; on the right three rows of
//    broken strip windows between concrete shelves; a red-brick base covered in graffiti.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const R668: P[] = [[3.2, -489.8], [12.8, -492.7], [15.2, -484.7], [5.7, -481.8]];
const R627: P[] = [[86.5, -479.5], [83.0, -504.9], [102.7, -507.7], [106.6, -482.3]];
const R669: P[] = [[-4.3, -727.6], [13.1, -732.2], [9.9, -744.1], [38.4, -751.6], [47.1, -719.0], [1.3, -706.8]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const ds = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide });
  const tex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, sc: number) => { const t = textTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }); cb.b.setUV(m, sc); return m; };
  const stained = (base: string, stain: string[]) => tex(128, 128, (x) => { x.fillStyle = base; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 40; k++) { x.fillStyle = stain[k % stain.length]; x.globalAlpha = 0.18; x.beginPath(); x.ellipse((k * 53) % 128, (k * 31) % 128, 6 + (k * 7) % 18, 3 + (k * 5) % 12, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }, 1.5);
  const tri = (m: THREE.Material, p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1].slice(0, p.length / 3 * 2), 2)); g.computeVertexNormals(); cb.b.add(m, g); };
  const quad = (m: THREE.Material, a: number[], b: number[], c: number[], d: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); cb.b.add(m, g); };
  // a gable over s0..s1 of a front, the ridge running back D, eaves at yE, ridge at yR
  const gable = (F: FF, s0: number, s1: number, D: number, yE: number, yR: number, wall: THREE.Material, roof: THREE.Material) => {
    const m = (s0 + s1) / 2, p = (s: number, o: number) => F.W(s, o);
    const [ax, az] = p(s0, 0.01), [bx, bz] = p(s1, 0.01), [mx, mz] = p(m, 0.01);
    tri(wall, [ax, yE, az, bx, yE, bz, mx, yR, mz]);
    for (const [e0] of [[s0], [s1]]) { const [x0, z0] = p(e0 + (e0 === s0 ? -0.2 : 0.2), 0.2), [x1, z1] = p(e0 + (e0 === s0 ? -0.2 : 0.2), -D), [rx0, rz0] = p(m, 0.2), [rx1, rz1] = p(m, -D); quad(roof, [x0, yE - 0.1, z0], [x1, yE - 0.1, z1], [rx1, yR + 0.1, rz1], [rx0, yR + 0.1, rz0]); }
  };
  const tags = (w: number, h: number, words: string[], col: string) => { const W = Math.round(w * 64), H = Math.round(h * 64); const m = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: textTex(W, H, (x) => { x.clearRect(0, 0, W, H); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 3; words.forEach((t, i) => { x.font = `italic bold ${H * 0.4}px Arial`; x.save(); x.translate((i + 0.1) * W / words.length, H * 0.65); x.rotate(-0.08); x.strokeText(t, 0, 0); x.restore(); }); }) }); cb.b.setUV(m, 1, true); return m; };
  // ---- 668 ----
  {
    const { F, L } = fr([12.8, -492.7], [15.2, -484.7], R668), g = cb.base(R668), Y = (v: number) => g + v;
    const wall = stained('#e8d4a0', ['#c8a870', '#f4ecd8', '#b89c68']), D = 9.6;
    const north = F.W(1, 0)[1] < F.W(0, 0)[1], N = (e: number) => (north ? e : L - e);   // e from the south end (left in the photo, looking west)
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = N(e0), b = N(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#e8d4a0', 0.95, 0), R668, Y(-0.5), Y(2.9));
    box(wall, 0, L, -0.02, 0.02, -0.3, 2.9);
    const gs0 = N(L * 0.4), gs1 = N(L);
    gable(F, Math.min(gs0, gs1), Math.max(gs0, gs1), D, Y(2.9), Y(4.6), wall, ds('#9a6a4a'));
    box(paintMat('#d8c49a', 0.9, 0), 0, L * 0.4, -0.05, 0.1, 2.9, 3.2);
    const dark = paintMat('#3a3632', 0.9, 0), board = paintMat('#c8b890', 0.9, 0);
    for (const e of [L * 0.15, L * 0.5, L * 0.9]) { box(paintMat('#f0e6cc', 0.9, 0), e - 0.45, e + 0.45, 0, 0.05, 1.3, 2.2); box(dark, e - 0.35, e + 0.35, 0.05, 0.06, 1.4, 2.1); }
    box(board, L * 0.68, L * 0.68 + 0.9, 0, 0.06, 0, 2.2);
    const t = tags(L, 0.8, ['ONZE78', 'cortorda', 'ONZE'], '#8a4ac8'); const [tx, tz] = F.W(L / 2, 0.07);
    cb.b.add(t, new THREE.BoxGeometry(L, 0.8, 0.01), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(north ? 1 : -1, 1, 1)).setPosition(tx, Y(0.9), tz));
  }
  // ---- 627 ----
  {
    const { F, L } = fr([106.6, -482.3], [102.7, -507.7], R627), g = cb.base(R627), Y = (v: number) => g + v, E = 5.2, R = 7.2, D = 19.8;
    const wall = stained('#ece0c0', ['#c8a868', '#d8c090', '#a89878', '#f6f0e0']), blue = paintMat('#2a50c0', 0.6, 0);
    cb.mass(paintMat('#ece0c0', 0.95, 0), R627, Y(-0.5), Y(E));
    cb.box(wall, F, 0, L, -0.02, 0.02, Y(-0.3), Y(E));
    const n = 3, w = L / n, roof = ds('#8a8478');
    for (let i = 0; i < n; i++) {
      const s0 = i * w, s1 = s0 + w, m = (s0 + s1) / 2;
      gable(F, s0 + 0.01, s1 - 0.01, D, Y(E), Y(R), wall, roof);
      cb.box(paintMat('#3a4044', 0.3, 0.2), F, m - 1.3, m + 1.3, 0, 0.04, Y(E + 0.3), Y(E + 1.1));
      for (let s = m - 1.3; s <= m + 1.31; s += 0.65) cb.box(paintMat('#d8d4c8', 0.8, 0), F, s - 0.04, s + 0.04, 0.03, 0.06, Y(E + 0.3), Y(E + 1.1));
      if (i === 1) {
        cb.box(blue, F, m - 2.6, m + 2.6, 0, 0.05, Y(-0.3), Y(4.3));
        cb.box(paintMat('#dcdcd4', 0.7, 0.2), F, m - 2.3, m + 2.3, 0.05, 0.08, Y(0), Y(4.0));
        cb.box(paintMat('#a8a8a0', 0.6, 0.3), F, m - 0.03, m + 0.03, 0.08, 0.1, Y(0), Y(4.0));
        cb.box(paintMat('#9a9a94', 0.5, 0.5), F, m - 2.6, m + 2.6, 0.05, 0.12, Y(4.05), Y(4.15));
      } else cb.box(paintMat('#c8b890', 0.9, 0), F, m - 1.4, m + 1.4, 0, 0.05, Y(0), Y(3.2));
      if (i > 0) { cb.box(blue, F, s0 - 0.2, s0 + 0.2, 0, 0.08, Y(-0.3), Y(E)); cb.geo(paintMat('#3a60d0', 0.5, 0.2), new THREE.CylinderGeometry(0.07, 0.07, E, 8), F, s0, 0.15, Y(E / 2)); }
    }
    cb.box(blue, F, 0, L, 0, 0.04, Y(-0.3), Y(0.2));
  }
  // ---- 669 ----
  {
    const { F, L } = fr([9.9, -744.1], [38.4, -751.6], R669), g = cb.base(R669), Y = (v: number) => g + v, H = 7.4;
    const wall = stained('#b8b6ae', ['#8a8880', '#9a9890', '#6a6a66', '#cac8c0']);
    const east = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (east ? L - e : e);   // e from the west end (left in the photo)
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = W(e0), b = W(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#b8b6ae', 0.95, 0), R669, Y(-0.5), Y(H));
    box(wall, 0, L, -0.02, 0.02, -0.3, H);
    box(tex(64, 32, (x) => { x.fillStyle = '#d8c8b8'; x.fillRect(0, 0, 64, 32); for (let j = 0; j < 32; j += 6) for (let i = -(j / 6 % 2) * 6; i < 64; i += 12) { x.fillStyle = ['#b84a3a', '#a84030', '#c85a4a'][(i + j + 24) % 3]; x.fillRect(i + 1, j + 1, 11, 5); } }, 0.6), 0, L, 0, 0.03, -0.3, 1.0);
    const t = tags(L * 0.6, 1.0, ['ORD', '☻ SHG', 'TUFS', 'BDL'], '#5a3ac0'); const [tx, tz] = F.W(W(L * 0.3), 0.05);
    cb.b.add(t, new THREE.BoxGeometry(L * 0.6, 1.0, 0.01), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(east ? 1 : -1, 1, 1)).setPosition(tx, Y(0.6), tz));
    const shelf = paintMat('#a8a49c', 0.9, 0), hole = paintMat('#1e1e1c', 0.95, 0), frameM = paintMat('#5a5650', 0.7, 0.3);
    const a = L * 0.5, b = L * 0.97;
    for (const y of [2.0, 3.8, 5.6]) {
      box(hole, a, b, -0.05, 0.03, y, y + 1.2);
      for (let e = a; e <= b; e += 0.9) box(frameM, e - 0.04, e + 0.04, 0, 0.05, y, y + 1.2);
      box(shelf, a - 0.1, b + 0.1, 0, 0.45, y - 0.15, y);
      box(paintMat('#a85a3a', 0.8, 0), a - 0.1, b + 0.1, 0.44, 0.47, y - 0.15, y);
    }
    box(shelf, a - 0.1, b + 0.1, 0, 0.45, 6.8, 6.95);
    box(paintMat('#9a988e', 0.9, 0), -0.05, L + 0.05, 0, 0.15, H - 0.2, H);
  }
}

const mod: RefModule = { name: 'republica-derelict', ids: [263269668, 665223627, 263269669], build };
export default mod;

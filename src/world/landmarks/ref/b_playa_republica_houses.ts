// From Ricardo's photo folder (Street View 2026-05).
//  - OSM 705776571 (Avenida Município de Playa, north front): a bare grey concrete-block shed with a flat top and a
//    small vent high up.
//  - OSM 1585834951 (Avenida da República, south front): a white single-storey house under a tiled roof with chimneys and
//    solar panels; a terracotta brick-slip dado; a grilled window in a red frame and a small grilled window.
//  - OSM 1585834957 (Avenida da República, north front): cream on the left over a brick-pattern dado, white on the right,
//    small windows in deep-red frames, an air-conditioning unit, a tiled roof.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, hipRoof, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R571: P[] = [[-1082.5, -327.5], [-1076.5, -329.4], [-1072.4, -315.7], [-1078.5, -313.8]];
const R951: P[] = [[922.8, -527.4], [944.2, -522.2], [942.0, -513.2], [920.6, -518.4]];
const R957: P[] = [[935.9, -581.4], [957.4, -576.2], [955.2, -567.2], [933.8, -572.4]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];
// a hip roof drawn from both sides, so that a mirrored front frame cannot turn it inside out
let DS: THREE.Material | null = null;
function rangeRoof(cb: CB, F: FF, L: number, depth: number, y: number, rise: number, over = 0.35) {
  if (!DS) { DS = (tileMat('#b9705a') as THREE.Material).clone(); DS.side = THREE.DoubleSide; }
  cb.geo(DS, hipRoof(L, depth, rise, over), F, L / 2, -depth / 2, y);
}

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), bar = paintMat('#3a3c3e', 0.5, 0.4);
  const tex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, sc: number) => { const t = textTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); cb.b.setUV(m, sc); return m; };
  const slips = (cols: string[], mortar: string) => tex(64, 32, (x) => { x.fillStyle = mortar; x.fillRect(0, 0, 64, 32); for (let j = 0; j < 32; j += 8) for (let i = -(j / 8 % 2) * 8; i < 64; i += 16) { x.fillStyle = cols[((i + 16) * 5 + j * 3) % cols.length]; x.fillRect(i + 1, j + 1, 14, 6); } }, 0.5);
  const grilled = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number, frame: THREE.Material) => {
    cb.box(frame, F, s - w / 2 - 0.12, s + w / 2 + 0.12, 0, 0.05, Y(y0 - 0.12), Y(y1 + 0.12));
    cb.box(gl, F, s - w / 2, s + w / 2, 0.03, 0.05, Y(y0), Y(y1));
    for (let e = s - w / 2 + 0.1; e < s + w / 2; e += 0.12) cb.box(bar, F, e, e + 0.02, 0.06, 0.09, Y(y0), Y(y1));
  };
  // ---- 571 ----
  {
    const { F, L } = fr([-1082.5, -327.5], [-1076.5, -329.4], R571), g = cb.base(R571), Y = (v: number) => g + v, H = 3.6;
    const block = tex(64, 32, (x) => { x.fillStyle = '#9a968e'; x.fillRect(0, 0, 64, 32); for (let k = 0; k < 120; k++) { x.fillStyle = k % 2 ? '#8a867e' : '#aaa69e'; x.fillRect((k * 37) % 64, (k * 13) % 32, 2, 2); } }, 1.5);
    cb.mass(paintMat('#9a968e', 0.95, 0), R571, Y(-0.5), Y(H));
    cb.box(block, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#6a5a48', 0.8, 0), F, L * 0.65, L * 0.65 + 0.3, 0, 0.03, Y(H - 0.7), Y(H - 0.5));
  }
  // ---- 951 ----
  {
    const { F, L } = fr([920.6, -518.4], [942.0, -513.2], R951), g = cb.base(R951), Y = (v: number) => g + v, H = 3.2;
    const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (west ? e : L - e);
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R951, Y(-0.5), Y(H));
    cb.box(mats.plaster('#f6f6f3'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(slips(['#c86a4a', '#b85a3a', '#d88a6a', '#a8503a'], '#e8d8c8'), F, 0, L, 0, 0.03, Y(-0.3), Y(0.9));
    rangeRoof(cb, F, L, 9.2, Y(H), 1.5, 0.4);
    const red = paintMat('#c0503a', 0.6, 0);
    grilled(F, W(3.0), 1.1, 1.0, 2.2, Y, red); grilled(F, W(10.0), 0.6, 1.3, 2.1, Y, wp); grilled(F, W(16.0), 1.1, 1.0, 2.2, Y, red);
    for (const e of [5.5, 14.0]) { const s = W(e); const [x, z] = F.W(s, -3.5); cb.b.add(wp, new THREE.CylinderGeometry(0.15, 0.15, 1.0, 10), new THREE.Matrix4().setPosition(x, Y(H + 1.6), z)); cb.b.add(wp, new THREE.ConeGeometry(0.22, 0.25, 10), new THREE.Matrix4().setPosition(x, Y(H + 2.2), z)); }
    const sol = paintMat('#1a2a44', 0.2, 0.5);
    for (const e of [2.0, 3.2]) { const [x, z] = F.W(W(e), -2.0); cb.b.add(sol, new THREE.BoxGeometry(1.1, 0.05, 1.8), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(0.55)).setPosition(x, Y(H + 1.2), z)); }
  }
  // ---- 957 ----
  {
    const { F, L } = fr([957.4, -576.2], [935.9, -581.4], R957), g = cb.base(R957), Y = (v: number) => g + v, H = 3.2;
    const east = F.W(1, 0)[0] > F.W(0, 0)[0], E = (e: number) => (east ? L - e : e);          // e from the east end (left in the photo)
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = E(e0), b = E(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const m = L * 0.5;
    cb.mass(paintMat('#f4e6c8', 0.9, 0), R957, Y(-0.5), Y(H));
    box(mats.plaster('#f4e6c8'), 0, m, -0.02, 0.02, -0.3, H); box(mats.plaster('#f6f6f3'), m, L, -0.02, 0.02, -0.3, H);
    box(slips(['#c8a888', '#b89070', '#d8b898'], '#ece2d2'), 0, m, 0, 0.03, -0.3, 0.9);
    box(slips(['#d8d0c4', '#c8c0b4', '#e0d8cc'], '#f0ece4'), m, L, 0, 0.03, -0.3, 0.9);
    rangeRoof(cb, F, L, 9.2, Y(H), 1.5, 0.4);
    const red = paintMat('#8a2a2a', 0.6, 0);
    grilled(F, E(0.8), 0.6, 0.9, 2.2, Y, red); grilled(F, E(5.0), 0.6, 1.4, 2.1, Y, red); grilled(F, E(m + 3.5), 0.6, 1.4, 2.1, Y, red);
    const ac = paintMat('#ecece8', 0.4, 0.2); const [ax, az] = F.W(E(2.8), 0.2);
    cb.b.add(ac, new THREE.BoxGeometry(0.8, 0.55, 0.3), new THREE.Matrix4().makeRotationY(F.rot).setPosition(ax, Y(2.5), az));
    box(paintMat('#c0302a', 0.6, 0), 5.5, 6.0, -1.5, -1.0, H + 0.3, H + 1.0);
  }
}

const mod: RefModule = { name: 'playa-republica-houses', ids: [705776571, 1585834951, 1585834957], build };
export default mod;

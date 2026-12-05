// Avenida Município de Playa, from Ricardo's photo folder (Street View 2026-05).
//  - OSM 705776552 (north front): a mint-green two-storey corner house with a deep-green dado; two shop windows with
//    "UMA COR PARA TODOS OS GOSTOS" stickers either side of a grilled white door; a green slab balcony upstairs.
//  - OSM 705776567 / 705776568: roofless ruins of whitewashed brick, the plaster flaking off, with three billboards on
//    green posts in front: the Lidl "Loja mais próxima / Nearest store, V. R. S. ANTÓNIO, 210 lugares, 700 m" board, the
//    white "Hotel Apolo 900 m" board and a big Lidl "Mais para si." board.
import * as THREE from 'three';
import { paintMat, textTex, front, Fr } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R552: P[] = [[-1029.3, -198.2], [-1027.1, -191.4], [-1024.1, -183.7], [-1029.2, -182.5], [-1030.8, -185.8], [-1041.6, -182.0], [-1045.6, -191.9]];
const R567: P[] = [[-1054.9, -328.1], [-1055.7, -321.4], [-1064.5, -322.9], [-1065.1, -324.7], [-1066.4, -324.7], [-1066.2, -328.4]];
const R568: P[] = [[-1054.9, -328.1], [-1047.7, -328.3], [-1050.0, -314.5], [-1055.8, -315.7]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0), grey = paintMat('#b8bcc0', 0.4, 0.3);
  const sign = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => { const W = Math.round(w * 128), H = Math.round(h * 128); const m = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(W, H, (x) => draw(x, W, H)) }); cb.b.setUV(m, 1, true); return m; };
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number) => {
    cb.box(wp, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.05, Y(y0 - 0.08), Y(y1 + 0.08));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.04, 0.07, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, 0.07, 0.08, Y(y), Y(y + 0.02));
  };
  const gdoor = (F: FF, s: number, Y: (v: number) => number) => {
    cb.box(grey, F, s - 0.5, s + 0.5, 0, 0.05, Y(0), Y(2.3));
    for (let e = s - 0.35; e < s + 0.38; e += 0.1) cb.box(paintMat('#6a6c6e', 0.5, 0.4), F, e, e + 0.02, 0.05, 0.08, Y(1.0), Y(2.1));
  };
  const mint = mats.plaster('#86dca8'), deep = paintMat('#18885a', 0.6, 0), mm = paintMat('#86dca8', 0.9, 0);
  const shopWin = sign(1.9, 1.0, (x, W, H) => { x.fillStyle = '#c8d8dc'; x.fillRect(0, 0, W, H); x.fillStyle = '#e8e0d0'; x.fillRect(W * 0.1, H * 0.1, W * 0.3, H * 0.6); x.fillStyle = '#c03030'; x.fillRect(W * 0.6, H * 0.2, W * 0.2, H * 0.5); x.fillStyle = '#ffffff'; x.fillRect(0, H * 0.78, W, H * 0.22); x.fillStyle = '#333'; x.font = `bold ${H * 0.12}px Arial`; x.textAlign = 'center'; x.fillText('UMA COR PARA TODOS OS GOSTOS', W / 2, H * 0.93); });
  // ---- 552 ----
  {
    const { F, L } = fr([-1045.6, -191.9], [-1029.3, -198.2], R552), g = cb.base(R552), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const east = F.W(1, 0)[0] > F.W(0, 0)[0], E = (e: number) => (east ? L - e : e);       // e from the east end
    cb.mass(mm, R552, Y(-0.5), Y(H));
    cb.box(mint, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(deep, F, 0, L, 0, 0.03, Y(-0.3), Y(0.6));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.15), Y(H));
    for (const e of [1.8, 7.8]) { const [sx, sz] = F.W(E(e), 0.05); cb.box(grey, F, E(e) - 1.05, E(e) + 1.05, 0, 0.04, Y(0.75), Y(1.95)); cb.b.add(shopWin, new THREE.BoxGeometry(1.9, 1.0, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, Y(1.35), sz)); }
    gdoor(F, E(4.8), Y);
    const bs = E(1.6);
    cb.box(deep, F, bs - 1.6, bs + 1.6, 0, 1.0, Y(G - 0.1), Y(G + 0.8));
    for (let s = bs - 1.55; s < bs + 1.6; s += 0.15) cb.box(grey, F, s, s + 0.02, 0.9, 0.93, Y(G + 0.8), Y(G + 1.15));
    cb.box(grey, F, bs - 1.6, bs + 1.6, 0.88, 0.95, Y(G + 1.13), Y(G + 1.18));
    for (const e of [1.6, 6.0, 10.5]) roll(F, E(e), 1.1, G + 0.9, G + 2.1, Y);
  }
  // ---- the ruins ----
  const ruinT = textTex(128, 64, (x) => { x.fillStyle = '#ece8de'; x.fillRect(0, 0, 128, 64); const c = ['#a85a3a', '#b8684a', '#985038']; for (let k = 0; k < 4; k++) { const cx = (k * 47) % 128, cy = (k * 29) % 64, w = 14 + (k * 7) % 22, h = 8 + (k * 5) % 14; for (let j = cy; j < cy + h; j += 4) for (let i = cx + (j % 8 ? 0 : 3); i < cx + w; i += 7) { x.fillStyle = c[(i + j) % 3]; x.fillRect(i % 128, j % 64, 6, 3); } } });
  ruinT.wrapS = ruinT.wrapT = THREE.RepeatWrapping;
  const ruin = new THREE.MeshStandardMaterial({ map: ruinT, roughness: 0.95 }); cb.b.setUV(ruin, 3.0);
  for (const R of [R567, R568]) {
    const g = cb.base(R);
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.5) continue;
      const F = Fr.on(a, b);
      const n = Math.max(1, Math.round(L / 2.5));
      for (let k = 0; k < n; k++) { const h = 1.6 + 0.9 * Math.abs(Math.sin(i * 3.1 + k * 1.7)); cb.box(ruin, F, (k * L) / n, ((k + 1) * L) / n, -0.25, 0, g - 0.3, g + h); }
      cb.solid(F, 0, L, -0.25, 0, g, g + 1.6);
    }
  }
  // ---- the billboards on the avenue edge, facing north ----
  const B = Fr.on([-1044, -331.5], [-1066, -331.5]);   // running west, o grows to the north
  const g0 = cb.base(R568), post = paintMat('#2e6a3a', 0.6, 0.3);
  const lidlLogo = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
    x.fillStyle = '#ffe000'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = '#e60a14'; x.lineWidth = r * 0.08; x.beginPath(); x.arc(cx, cy, r * 0.92, 0, 7); x.stroke();
    x.fillStyle = '#0050aa'; x.font = `bold ${r * 0.62}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LIDL', cx, cy + r * 0.04);
    x.fillStyle = '#e60a14'; x.beginPath(); x.arc(cx - r * 0.12, cy - r * 0.33, r * 0.07, 0, 7); x.fill();
  };
  const board = (s0: number, s1: number, y0: number, y1: number, m: THREE.Material) => {
    const w = s1 - s0, h = y1 - y0, [x, z] = B.W((s0 + s1) / 2, 0);
    cb.b.add(m, new THREE.BoxGeometry(w, h, 0.08), new THREE.Matrix4().makeRotationY(B.rot).setPosition(x, g0 + (y0 + y1) / 2, z));
    for (const s of [s0 + w * 0.2, s1 - w * 0.2]) cb.box(post, B, s - 0.05, s + 0.05, -0.1, 0, g0, g0 + y0);
  };
  board(16.0, 20.6, 1.6, 3.6, sign(4.6, 2.0, (x, W, H) => {
    x.fillStyle = '#e8a020'; x.fillRect(0, 0, W, H); x.fillStyle = '#1a4ab0'; x.fillRect(W * 0.025, H * 0.05, W * 0.95, H * 0.9);
    lidlLogo(x, W * 0.12, H * 0.42, H * 0.2);
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `${H * 0.09}px Arial`; x.fillText('Mais para si.', W * 0.04, H * 0.8);
    x.font = `bold italic ${H * 0.1}px Arial`; x.fillText('Loja mais próxima', W * 0.27, H * 0.27); x.font = `${H * 0.09}px Arial`; x.fillText('|  Nearest store', W * 0.66, H * 0.27);
    x.fillStyle = '#ffe000'; x.font = `bold ${H * 0.2}px Arial`; x.fillText('V. R. S. ANTÓNIO', W * 0.27, H * 0.52);
    x.fillStyle = '#fff'; x.font = `${H * 0.1}px Arial`; x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(W * 0.28, H * 0.65, H * 0.1, H * 0.12); x.fillText('P  210 lugares', W * 0.285, H * 0.75);
    x.font = `${H * 0.13}px Arial`; x.fillText('700 m', W * 0.62, H * 0.75);
    x.beginPath(); x.moveTo(W * 0.8, H * 0.6); x.lineTo(W * 0.85, H * 0.68); x.lineTo(W * 0.75, H * 0.68); x.fill(); x.fillRect(W * 0.79, H * 0.68, W * 0.02, H * 0.12);
  }));
  board(6.8, 10.6, 1.4, 3.4, sign(3.8, 2.0, (x, W, H) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1a4ab0'; x.lineWidth = 6; x.strokeRect(4, 4, W - 8, H - 8);
    x.fillStyle = '#1a3a90'; x.font = `italic ${H * 0.22}px Georgia, serif`; x.textAlign = 'left'; x.fillText('Hotel  Apolo', W * 0.06, H * 0.45);
    x.font = `${H * 0.05}px Arial`; x.fillText('V.R. de Santo António  ★★★', W * 0.1, H * 0.58);
    x.fillStyle = '#1a4ab0'; for (let i = 0; i < 6; i++) x.fillRect(W * (0.06 + i * 0.075), H * 0.72, W * 0.06, H * 0.14);
    x.beginPath(); x.moveTo(W * 0.85, H * 0.12); x.lineTo(W * 0.93, H * 0.5); x.lineTo(W * 0.77, H * 0.5); x.fill(); x.fillRect(W * 0.82, H * 0.5, W * 0.06, H * 0.25);
    x.fillStyle = '#1a3a90'; x.font = `${H * 0.09}px Arial`; x.fillText('900 m', W * 0.76, H * 0.9);
  }));
  board(1.2, 5.0, 1.2, 3.8, sign(3.8, 2.6, (x, W, H) => {
    x.fillStyle = '#e8a020'; x.fillRect(0, 0, W, H); x.fillStyle = '#1a4ab0'; x.fillRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94);
    lidlLogo(x, W * 0.5, H * 0.38, H * 0.25);
    x.fillStyle = '#fff'; x.font = `bold ${H * 0.11}px Arial`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('Mais para si.', W / 2, H * 0.85);
  }));
}

const mod: RefModule = { name: 'playa-green-ruins', ids: [705776552, 705776567, 705776568], build };
export default mod;

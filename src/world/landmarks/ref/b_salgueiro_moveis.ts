// Avenida Fernando Salgueiro Maia: the furniture shop "Móveis" (OSM 1300296354, the shop on the corner) and its
// warehouse behind (OSM 1300296360), from Ricardo's photo folder (Street View 2026-05).
//  - 354: two storeys; the long east side in pale blue-grey render over a dark grey tiled dado with small windows; the
//    north front a shop window in dark frames under a black fascia, the "MÓVEIS" A-board by the door; the upper floor
//    white with a band of big windows and a tiled eave at the corner.
//  - 360: a big cream two-storey warehouse with bands of strip windows; a white-framed "MÓVEIS" billboard on the roof
//    and a second sign over the east front.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R354: P[] = [[-1471.1, 242.2], [-1471.4, 250.2], [-1479.6, 249.8], [-1479.3, 241.9]];
const R360: P[] = [[-1490.3, 261.1], [-1479.9, 258.1], [-1474.8, 256.7], [-1474.4, 260.3], [-1479.1, 261.4], [-1479.1, 271.3], [-1488.5, 272.9]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const gl = glassMat(), white = mats.plaster('#f4f4f0'), dark = paintMat('#2a2c2e', 0.5, 0.3);
  const sign = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const W = Math.round(w * 128), H = Math.round(h * 128);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(W, H, (x) => draw(x, W, H)) }); cb.b.setUV(m, 1, true); return m;
  };
  const moveis = (x: CanvasRenderingContext2D, W: number, H: number, bg = '#ffffff') => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = '#2a4aa0'; x.font = `bold italic ${H * 0.62}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MÓVEIS', W / 2, H * 0.55);
  };
  // ---- 354 ----
  {
    const g = cb.base(R354), Y = (v: number) => g + v, G = 3.2, H = 6.4;
    const blue = mats.plaster('#c2d2dc'), tile = paintMat('#4a4e52', 0.35, 0.1);
    cb.mass(paintMat('#cfdbe2', 0.9, 0), R354, Y(-0.5), Y(H));
    const E = fr([-1471.1, 242.2], [-1471.4, 250.2], R354), N = fr([-1479.3, 241.9], [-1471.1, 242.2], R354);
    // east side
    cb.box(blue, E.F, 0, E.L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(tile, E.F, 0, E.L, 0, 0.03, Y(-0.3), Y(1.0));
    for (const s of [E.L * 0.3, E.L * 0.7]) { cb.box(gl, E.F, s - 0.5, s + 0.5, 0.01, 0.04, Y(1.6), Y(2.3)); cb.box(paintMat('#f4f4f0', 0.6, 0), E.F, s - 0.55, s + 0.55, 0, 0.06, Y(1.55), Y(1.62)); }
    for (const s of [E.L * 0.25, E.L * 0.6]) cb.box(gl, E.F, s - 0.7, s + 0.7, 0.01, 0.04, Y(G + 0.8), Y(G + 2.0));
    // north shop front
    const nf = N.F, L = N.L, east = nf.W(1, 0)[0] > nf.W(0, 0)[0], X = (e: number) => (east ? L - e : e);  // e from the east corner
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = X(e0), b = X(e1); cb.box(m, nf, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    box(white, 0, L, -0.02, 0.02, G, H);
    box(dark, 0, L, 0, 0.05, -0.3, G);
    box(gl, 0.3, L - 0.4, 0.05, 0.07, 0.1, G - 0.5);
    for (let e = 0.3; e <= L - 0.3; e += (L - 0.7) / 4) box(dark, e - 0.05, e + 0.05, 0.05, 0.1, 0.1, G - 0.5);
    box(paintMat('#1c1d1f', 0.4, 0.2), -0.05, L + 0.05, 0, 0.3, G - 0.5, G);
    box(gl, 0.4, L - 0.4, 0.01, 0.03, G + 0.6, H - 0.6); for (let e = 0.4; e <= L - 0.4; e += (L - 0.8) / 4) box(dark, e - 0.04, e + 0.04, 0.02, 0.06, G + 0.6, H - 0.6);
    box(paintMat('#f4f4f0', 0.6, 0), -0.1, L + 0.1, 0, 0.5, H - 0.25, H);
    rangeRoof(cb, nf, L, 8.0, Y(H), 1.4, 0.4);
    // the A-board
    const ab = sign(0.7, 1.0, (x, W, H2) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H2); x.fillStyle = '#c0302a'; x.beginPath(); x.moveTo(W * 0.08, H2 * 0.3); x.lineTo(W * 0.22, H2 * 0.2); x.lineTo(W * 0.22, H2 * 0.4); x.fill(); x.fillStyle = '#2a4aa0'; x.font = `bold ${H2 * 0.16}px Arial`; x.textAlign = 'center'; x.fillText('MÓVEIS', W * 0.6, H2 * 0.36); x.font = `${H2 * 0.07}px Arial`; x.fillStyle = '#333'; x.fillText('ABERTO', W / 2, H2 * 0.6); });
    const [bx, bz] = nf.W(X(1.0), 1.2);
    cb.b.add(ab, new THREE.BoxGeometry(0.7, 1.0, 0.04), new THREE.Matrix4().makeRotationY(nf.rot).setPosition(bx, Y(0.6), bz));
    cb.box(paintMat('#555', 0.5, 0.5), nf, X(1.0) - 0.02, X(1.0) + 0.02, 1.18, 1.22, Y(0), Y(0.1));
  }
  // ---- 360 ----
  {
    const g = cb.base(R360), Y = (v: number) => g + v, H = 7.0;
    const cream = mats.plaster('#f0dca8');
    cb.mass(paintMat('#f0dca8', 0.9, 0), R360, Y(-0.5), Y(H));
    const E = fr([-1479.1, 261.4], [-1479.1, 271.3], R360), S = fr([-1479.1, 271.3], [-1488.5, 272.9], R360);
    for (const { F, L } of [E, S]) {
      cb.box(cream, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
      for (const y of [1.2, 4.3]) { cb.box(gl, F, 0.6, L - 0.6, 0.01, 0.04, Y(y), Y(y + 1.3)); for (let s = 0.6; s <= L - 0.6; s += 1.1) cb.box(paintMat('#f4f4f0', 0.6, 0), F, s - 0.04, s + 0.04, 0.02, 0.06, Y(y), Y(y + 1.3)); }
      cb.box(paintMat('#f4f4f0', 0.6, 0), F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
    }
    // the rooftop billboard, facing south-east
    const bb = sign(7.0, 1.4, (x, W, H2) => { moveis(x, W, H2); x.strokeStyle = '#c9c9c4'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H2 - 8); });
    const [cx, cz] = S.F.W(S.L * 0.55, -1.5);
    const rot = Math.atan2(-1465.7 - cx, 281.2 - cz);            // turned towards the avenue to the south-east
    cb.b.add(bb, new THREE.BoxGeometry(7.0, 1.4, 0.08), new THREE.Matrix4().makeRotationY(rot).setPosition(cx, Y(H + 1.6), cz));
    for (const d of [-3, 3]) cb.b.add(paintMat('#9a9a96', 0.5, 0.6), new THREE.BoxGeometry(0.08, 1.0, 0.08), new THREE.Matrix4().setPosition(cx + Math.cos(rot) * d, Y(H + 0.5), cz - Math.sin(rot) * d));
    const s2 = sign(3.0, 0.6, (x, W, H2) => moveis(x, W, H2));
    const [ex, ez] = E.F.W(E.L * 0.5, 0.05);
    cb.b.add(s2, new THREE.BoxGeometry(3.0, 0.6, 0.04), new THREE.Matrix4().makeRotationY(E.F.rot).setPosition(ex, Y(H + 0.4), ez));
  }
}

const mod: RefModule = { name: 'salgueiro-moveis', ids: [1300296354, 1300296360], build };
export default mod;

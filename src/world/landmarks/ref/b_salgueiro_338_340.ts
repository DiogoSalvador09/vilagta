// Avenida Fernando Salgueiro Maia: two arcaded houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296338 (west front, "Vivenda S. José"): a ground-floor arcade of round arches with white-edged piers in
//    yellow render over a crazy-paving dado with green iron railings; brown louvred shutters in white frames; a tiled
//    pent roof along the first floor, peach render above with two elongated hexagonal windows and brown shutters.
//  - OSM 1300296340 (east front): faced in crazy-paving sandstone; a ground-floor arcade, white inside, behind a white
//    balustrade wall; a long first-floor balcony with a white balustrade; ochre-framed windows with brown shutters.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R338: P[] = [[-1390.8, 219.2], [-1388.3, 231.4], [-1389.0, 231.5], [-1397.3, 232.7], [-1399.3, 221.0]];
const R340: P[] = [[-1413.0, 227.0], [-1413.4, 225.6], [-1420.8, 227.1], [-1421.8, 219.0], [-1408.4, 216.5], [-1406.7, 226.5]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const t = textTex(128, 128, (x) => { x.fillStyle = '#b89a70'; x.fillRect(0, 0, 128, 128); let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) { const cx = r() * 128, cy = r() * 128, w = 12 + r() * 18, h = 8 + r() * 12; x.fillStyle = ['#e2c99a', '#d6b67e', '#ecd8b0', '#cfae78'][i % 4]; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + w, cy + r() * 4); x.lineTo(cx + w - r() * 4, cy + h); x.lineTo(cx - r() * 3, cy + h - r() * 3); x.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const stone = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); cb.b.setUV(stone, 0.9);
  const white = paintMat('#f7f6f2', 0.6, 0), brown = paintMat('#4a3022', 0.6, 0), gl = glassMat();
  const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  const setback = (ring: P[], F: FF, L: number, A: number) => ring.map((p): P => (near(p, F.W(0, 0)) ? F.W(0, -A) : near(p, F.W(L, 0)) ? F.W(L, -A) : p));
  const arcade = (F: FF, L: number, Y: (v: number) => number, m: THREE.Material, edge: THREE.Material, y1: number, n: number) => {
    const bw = L / n;
    for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.25, Math.max(0.25, i * bw)); cb.box(m, F, s - 0.25, s + 0.25, -0.4, 0, Y(-0.3), Y(y1)); cb.box(edge, F, s - 0.28, s + 0.28, -0.02, 0.01, Y(0.6), Y(y1 - 0.7)); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
      const s0 = i * bw + 0.25, s1 = (i + 1) * bw - 0.25, r = (s1 - s0) / 2, a = s0 + (k / 12) * (s1 - s0), b = s0 + ((k + 1) / 12) * (s1 - s0), x = (a + b) / 2 - (s0 + s1) / 2;
      const y = y1 - 1.0 + 0.8 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
      cb.box(m, F, a, b, -0.35, 0, Y(y), Y(y1)); cb.box(edge, F, a, b, -0.36, 0.01, Y(y - 0.08), Y(y));
    }
  };
  const shut = (F: FF, s: number, o: number, y0: number, y1: number, w: number, frame: THREE.Material) => {
    cb.box(frame, F, s - w / 2 - 0.12, s + w / 2 + 0.12, o, o + 0.04, Y0(y0 - 0.12), Y0(y1 + 0.12));
    for (let y = y0; y < y1; y += 0.09) cb.box(brown, F, s - w / 2, s + w / 2, o + 0.04, o + 0.07, Y0(y), Y0(y + 0.06));
  };
  let Y0 = (v: number) => v;
  // ---- 338 ----
  {
    const { F, L } = fr([-1399.3, 221.0], [-1397.3, 232.7], R338), g = cb.base(R338), Y = (v: number) => g + v, G = 3.1, H = 6.0, A = 1.8;
    Y0 = Y;
    const yel = mats.plaster('#f2d48a'), ym = paintMat('#f2d48a', 0.8, 0), peach = mats.plaster('#f6d2a4'), green = paintMat('#2f6a4a', 0.5, 0.3);
    const back = setback(R338, F, L, A);
    cb.mass(paintMat('#f2d48a', 0.9, 0), back, Y(-0.5), Y(G));
    cb.mass(paintMat('#f6d2a4', 0.9, 0), R338, Y(G), Y(H));
    cb.box(yel, F, 0, L, -A - 0.02, -A + 0.02, Y(-0.3), Y(G));
    arcade(F, L, Y, ym, white, G, 3);
    cb.box(ym, F, 0, L, -A, 0, Y(G - 0.25), Y(G));
    shut(F, L * 0.18, -A, 0.9, 2.2, 1.1, white); shut(F, L * 0.82, -A, 0.9, 2.2, 1.0, white);
    cb.box(brown, F, L * 0.55 - 0.45, L * 0.55 + 0.45, -A, -A + 0.05, Y(0), Y(2.3));
    rangeRoof(cb, F.sub(0, 0.5, 0), L, 0.5, Y(G + 0.1), 0.3, 0.2);
    cb.box(peach, F, 0, L, -0.02, 0.02, Y(G), Y(H));
    for (const s of [L * 0.32, L * 0.4]) { cb.box(white, F, s - 0.3, s + 0.3, 0, 0.05, Y(G + 0.6), Y(G + 2.3)); cb.box(gl, F, s - 0.15, s + 0.15, 0.05, 0.06, Y(G + 0.8), Y(G + 2.1)); }
    shut(F, L * 0.62, 0, G + 0.7, G + 2.0, 1.2, white); shut(F, L * 0.12, 0, G + 0.7, G + 2.0, 1.0, white);
    cb.box(white, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 10, Y(H), 1.6, 0.4);
    // stone dado wall with green railings at the arcade line
    cb.box(stone, F, 0, L, 0.1, 0.35, Y(-0.3), Y(0.45));
    for (let s = 0.05; s < L; s += 0.13) cb.box(green, F, s, s + 0.02, 0.2, 0.23, Y(0.45), Y(1.1));
    cb.box(green, F, 0, L, 0.19, 0.24, Y(0.8), Y(0.84));
    // the sign
    const sg = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(128, 96, (x) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#2a4aa0'; x.lineWidth = 3; x.strokeRect(4, 4, 120, 88); x.fillStyle = '#2a3a80'; x.font = 'bold 22px Georgia, serif'; x.textAlign = 'center'; x.fillText('VIVENDA', 64, 40); x.fillText('S. JOSÉ', 64, 74); }) });
    cb.b.setUV(sg, 1, true);
    const [sx, sz] = F.W(L * 0.55, -A + 0.03);
    cb.b.add(sg, new THREE.BoxGeometry(0.5, 0.38, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(sx, Y(2.65), sz));
  }
  // ---- 340 ----
  {
    const { F, L } = fr([-1408.4, 216.5], [-1406.7, 226.5], R340), g = cb.base(R340), Y = (v: number) => g + v, G = 3.0, H = 6.0, A = 1.6;
    Y0 = Y;
    const ochre = paintMat('#d9a040', 0.6, 0);
    const back = setback(R340, F, L, A);
    cb.mass(paintMat('#e2c99a', 0.9, 0), back, Y(-0.5), Y(G));
    cb.mass(paintMat('#e2c99a', 0.9, 0), R340, Y(G), Y(H));
    cb.box(white, F, 0, L, -A - 0.02, -A + 0.02, Y(-0.3), Y(G));
    arcade(F, L, Y, stone, stone, G, 4);
    cb.box(stone, F, 0, L, -A, 0, Y(G - 0.25), Y(G));
    for (const s of [L * 0.12, L * 0.38, L * 0.62, L * 0.88]) shut(F, s, -A, 0.9, 2.1, 0.9, ochre);
    cb.box(mats.plaster('#f7f6f2'), F, 0, L, -0.02, 0.02, Y(G), Y(H));
    for (const s of [L * 0.2, L * 0.45, L * 0.7]) shut(F, s, 0, G + 0.3, G + 2.2, 1.0, ochre);
    cb.box(stone, F, -0.1, L + 0.1, 0, 1.0, Y(G - 0.25), Y(G + 0.05));
    cb.box(white, F, -0.1, L + 0.1, 0.85, 1.05, Y(G + 0.85), Y(G + 0.95));
    for (let s = 0.0; s < L; s += 0.17) cb.geo(white, new THREE.CylinderGeometry(0.045, 0.06, 0.75, 8), F, s + 0.08, 0.95, Y(G + 0.45));
    cb.box(white, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 9, Y(H), 1.5, 0.4);
    const O = 1.2;
    cb.box(stone, F, 1.2, L, O, O + 0.3, Y(-0.3), Y(0.3));
    for (let s = 1.3; s < L; s += 0.17) cb.geo(white, new THREE.CylinderGeometry(0.045, 0.06, 0.55, 8), F, s, O + 0.15, Y(0.58));
    cb.box(white, F, 1.2, L, O - 0.02, O + 0.32, Y(0.85), Y(0.95));
    cb.box(paintMat('#1e1e1e', 0.6, 0.3), F, 0.2, 1.1, O + 0.13, O + 0.17, Y(0), Y(1.4));
    cb.solid(F, 0, L, O, O + 0.3, Y(0), Y(0.95));
  }
}

const mod: RefModule = { name: 'salgueiro-338-340', ids: [1300296338, 1300296340], build };
export default mod;

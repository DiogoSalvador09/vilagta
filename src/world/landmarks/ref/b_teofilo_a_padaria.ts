// Rua Doutor Teófilo Braga: the two-storey commercial block with A Padaria and the Apolo / Auchan shop (OSM 376967471
// and the three notches in its south side, 376967475/476/477), from Ricardo's photo folder (Street View 2026-05,
// 2024-09). South front, s from the east. White render under a low terracotta hip roof. East half, A Padaria: a row of
// first-floor windows between pink pilasters over a black steel rail, a red sign box on the west corner; on the ground
// floor dark grey tiles, a black fascia lettered A PADARIA three times over black awnings and the glazed shop. West half,
// Apolo: a continuous white-railed balcony on the first floor, the white Apolo sign with its pink swoosh; the Auchan
// shop below behind a red fascia, white-framed glazing.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const MASS: P[] = [[-453.8, 73.0], [-428.5, 68.9], [-425.7, 79.1], [-450.5, 85.7]];
const G = 3.4, H = 6.6;

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-425.7, 79.1], [-450.5, 85.7], MASS)); } catch { ({ F, L } = front([-450.5, 85.7], [-425.7, 79.1], MASS)); }
  const g = cb.base(MASS), Y = (v: number) => g + v;
  const east = F.W(0, 0)[0] > F.W(1, 0)[0], E = (s: number) => (east ? s : L - s);   // s from the east end
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => { const a = E(s0), b = E(s1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const sign = (w: number, h: number, s: number, o: number, y: number, draw: (x: CanvasRenderingContext2D, W: number, Hh: number) => void) => {
    const W = Math.round(w * 128), Hh = Math.round(h * 128);
    const m = new THREE.MeshStandardMaterial({ map: textTex(W, Hh, (x) => draw(x, W, Hh)), roughness: 0.6 }); cb.b.setUV(m, 1, true);
    const [x, z] = F.W(E(s), o);
    cb.b.add(m, new THREE.BoxGeometry(w, h, 0.04), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(east ? -1 : 1, 1, 1)).setPosition(x, Y(y), z));
  };
  const white = paintMat('#f3f2ee', 0.8, 0), pink = paintMat('#e09a9a', 0.7, 0);
  const tile = paintMat('#55585c', 0.5, 0.1), red = paintMat('#d8262c', 0.6, 0), gl = glassMat(), black = paintMat('#18191b', 0.5, 0.2);
  cb.mass(paintMat('#f3f2ee', 0.9, 0), MASS, Y(-0.5), Y(H));
  cb.box(mats.plaster('#f3f2ee'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
  box(white, -0.05, L + 0.05, 0, 0.35, H - 0.2, H + 0.05);
  rangeRoof(cb, F, L, 13.0, Y(H + 0.05), 1.6, 0.4);
  const P = 12.6;                                     // the padaria / Apolo split
  // ---- A Padaria ----
  box(tile, 0.3, P, 0, 0.05, -0.3, G - 0.4);
  box(black, 0.3, P, 0, 0.12, G - 0.75, G - 0.35);
  for (const s of [2.4, 6.4, 10.4]) {
    sign(3.4, 0.36, s, 0.13, G - 0.55, (x, W, Hh) => { x.fillStyle = '#18191b'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#f2f2ee'; x.font = `${Hh * 0.55}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A PADARIA', W / 2, Hh * 0.55); });
    const [ax, az] = F.W(E(s), 0.6);
    cb.b.add(black, new THREE.BoxGeometry(3.4, 0.04, 1.0), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(0.35)).setPosition(ax, Y(G - 0.9), az));
  }
  box(gl, 1.2, 3.6, 0.05, 0.08, 0.1, G - 0.9); box(paintMat('#5a5d61', 0.5, 0.3), 4.4, 5.4, 0.05, 0.09, 0.0, G - 1.0);
  box(paintMat('#c9c2b0', 0.7, 0), 5.9, 8.2, 0.05, 0.07, 0.0, G - 0.9); box(gl, 6.6, 8.0, 0.07, 0.09, 0.9, G - 1.1);   // the open door bay
  box(gl, 8.8, 11.6, 0.05, 0.08, 0.6, G - 0.9); box(paintMat('#e8e4da', 0.6, 0), 8.8, 11.6, 0.05, 0.1, 0.0, 0.6);     // the counter window
  for (const s of [1.2, 3.6, 8.8, 11.6]) box(black, s - 0.05, s + 0.05, 0.05, 0.1, 0, G - 0.9);
  // first floor: windows between pink pilasters, the steel rail
  for (let i = 0, s = 0.8; s + 1.0 < P; i++, s += 1.25) {
    box(pink, s - 0.12, s + 0.12, 0, 0.1, G + 0.4, H - 0.4);
    if (s + 1.25 < P) { box(gl, s + 0.15, s + 1.1, 0.02, 0.05, G + 1.1, H - 0.7); box(paintMat('#c05a4a', 0.6, 0), s + 0.15, s + 1.1, 0.04, 0.07, G + 1.1, G + 1.2); }
  }
  for (const y of [G + 0.15, G + 1.05]) box(black, 0.3, P, 0.5, 0.55, y, y + 0.05);
  for (let s = 0.5; s < P; s += 1.6) box(black, s - 0.03, s + 0.03, 0.5, 0.55, G + 0.1, G + 1.1);
  box(white, 0.3, P, 0, 0.6, G - 0.3, G + 0.1);
  box(red, P - 0.55, P - 0.35, 0.02, 0.8, H - 1.6, H - 0.4);       // the vertical red sign box
  box(paintMat('#3a3c40', 0.6, 0), P - 0.15, P + 0.15, 0, 0.3, -0.3, H - 0.2);
  // ---- Apolo / Auchan ----
  box(gl, P + 0.6, L - 3.2, 0.05, 0.08, 0.2, G - 0.9);
  for (let s = P + 0.6; s <= L - 3.1; s += 1.6) box(white, s - 0.06, s + 0.06, 0.05, 0.12, 0, G - 0.9);
  box(red, P + 0.3, L - 2.8, 0, 0.18, G - 0.85, G - 0.35);
  sign(3.0, 0.4, P + 3.0, 0.19, G - 0.6, (x, W, Hh) => { x.fillStyle = '#d8262c'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#fff'; x.font = `bold ${Hh * 0.6}px Arial`; x.textBaseline = 'middle'; x.fillText('Auchan', W * 0.06, Hh * 0.55); });
  box(white, P + 0.2, L, 0, 1.0, G - 0.3, G - 0.1);                 // the balcony slab
  for (const y of [G + 0.95]) box(white, P + 0.2, L, 0.92, 1.0, y, y + 0.06);
  for (let s = P + 0.3; s < L; s += 0.13) box(white, s, s + 0.03, 0.94, 0.98, G - 0.1, G + 0.95);
  for (let s = P + 0.9; s + 1.4 < L; s += 2.0) { box(gl, s, s + 1.4, 0.02, 0.05, G + 0.3, H - 0.8); box(white, s - 0.08, s + 1.48, 0.0, 0.08, H - 0.8, H - 0.7); }
  sign(2.4, 0.7, P + 4.2, 0.03, H - 0.6, (x, W, Hh) => { x.fillStyle = '#f6f4f0'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#d24a8a'; x.lineWidth = Hh * 0.12; x.beginPath(); x.moveTo(W * 0.55, Hh * 0.75); x.quadraticCurveTo(W * 0.8, Hh * 0.2, W * 0.97, Hh * 0.15); x.stroke(); x.fillStyle = '#3a3c40'; x.font = `italic ${Hh * 0.55}px Georgia, serif`; x.textBaseline = 'middle'; x.fillText('Apolo', W * 0.08, Hh * 0.55); });
  cb.solid(F, 0, L, -0.1, 0, Y(0), Y(H));
}

const mod: RefModule = { name: 'teofilo-a-padaria', ids: [376967471, 376967475, 376967476, 376967477], build };
export default mod;

// From Ricardo's photo folder (Street View 2026-05).
//  - OSM 291949774, Rua Almirante Cândido dos Reis: the Camarata Room guest house. Two storeys of white render with a
//    grey dado and a grey band between the floors; grey-framed openings; on the ground floor a green panelled door with a
//    half-moon fanlight at the west end, the white "CAMARATA ROOM · Guest House · Bed & Breakfast" panel in a grey frame,
//    then two pale doors; upstairs green louvred shutters with small iron balconies.
//  - OSM 1300728547, Rua António Fernando Santos (Tossan): a derelict white store, the render streaked and falling away,
//    barred windows, a silver-and-blue graffiti piece, and the red "COMERCIALIZAÇÃO DE LOTES  TM.969 825 892" lettering on a pale band high at the east end.
//  - OSM 1300728542: the long low pink shed in the field, doors along its west side, one window in the south end.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R774: P[] = [[-74.5, 130.7], [-67.5, 128.9], [-66.7, 132.2], [-68.4, 132.6], [-67.6, 135.3], [-73.0, 136.6]];
const R547: P[] = [[-737.4, -128.3], [-737.3, -120.0], [-754.0, -119.9], [-754.1, -128.2]];
const R542: P[] = [[-717.7, -138.0], [-713.0, -122.5], [-716.3, -121.5], [-720.9, -137.1]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
// a frame with s measured from the viewer's left when facing the wall
function face(cb: CB, a: P, b: P, r: P[]) {
  const { F, L } = fr(a, b, r);
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, y0, y1); };
  return { F, L, S, box };
}
function sign(cb: CB, F: ReturnType<typeof front>['F'], s: number, o: number, y: number, w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = Math.round(w * 128), H = Math.round(h * 128);
  const m = new THREE.MeshStandardMaterial({ map: textTex(W, H, (x) => draw(x, W, H)), roughness: 0.6, transparent: true }); cb.b.setUV(m, 1, true);
  const [x, z] = F.W(s, o); cb.b.add(m, new THREE.BoxGeometry(w, h, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, y, z));
}

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f4f4f0', 0.6, 0);
  // ---- 774 ----
  {
    const { F, L, S, box } = face(cb, [-74.5, 130.7], [-67.5, 128.9], R774), g = cb.base(R774), Y = (v: number) => g + v, H = 6.6;
    const grey = paintMat('#9a9c9e', 0.7, 0), green = paintMat('#1f4a32', 0.5, 0), iron = paintMat('#2a2c2c', 0.5, 0.4);
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R774, Y(-0.5), Y(H));
    box(mats.plaster('#f4f4f0'), 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    box(grey, 0, L, 0, 0.05, Y(-0.3), Y(0.8));
    box(grey, 0, L, 0, 0.06, Y(3.25), Y(3.45));
    box(wp, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
    // ground floor, from the left (east): two pale doors, the sign, the green door (west)
    for (const e of [0.4, 1.7]) { box(grey, e - 0.12, e + 0.9, 0, 0.06, Y(0), Y(2.6)); box(paintMat('#c8d8d4', 0.4, 0.1), e, e + 0.78, 0.04, 0.08, Y(0), Y(2.45)); }
    box(grey, 3.0, 4.4, 0, 0.07, Y(0.9), Y(2.7));
    const c = S(3.7);
    sign(cb, F, c, 0.08, Y(1.8), 1.15, 1.6, (x, W, Hh) => {
      x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, W, Hh); x.textAlign = 'center';
      x.fillStyle = '#2a3a8a'; x.font = `bold ${W * 0.13}px Arial`; x.fillText('CAMARATA', W / 2, Hh * 0.2);
      x.fillStyle = '#c0282c'; x.font = `bold ${W * 0.2}px Arial`; x.fillText('Room', W / 2, Hh * 0.36);
      x.fillStyle = '#c0282c'; for (const k of [0.08, 0.92]) x.fillRect(W * k - 6, Hh * 0.08, 12, Hh * 0.26);
      x.fillStyle = '#333'; x.font = `${W * 0.09}px Arial`; x.fillText('Guest House', W / 2, Hh * 0.55); x.fillText('Bed & Breakfast', W / 2, Hh * 0.63);
      x.fillStyle = '#2a3a8a'; x.font = `${W * 0.07}px Arial`; x.fillText('Alojamento Local', W / 2, Hh * 0.9);
    });
    box(grey, L - 1.6, L - 0.1, 0, 0.07, Y(0), Y(2.9));
    box(green, L - 1.45, L - 0.25, 0.05, 0.1, Y(0), Y(2.75));
    box(gl, L - 1.25, L - 0.45, 0.09, 0.11, Y(2.15), Y(2.6));
    for (const e of [0.9, 2.9, L - 2.6, L - 0.9]) {
      box(grey, e - 0.55, e + 0.55, 0, 0.06, Y(3.7), Y(5.9));
      box(green, e - 0.45, e + 0.45, 0.05, 0.09, Y(3.75), Y(5.8));
      box(iron, e - 0.6, e + 0.6, 0, 0.4, Y(3.6), Y(3.68)); box(iron, e - 0.6, e + 0.6, 0.36, 0.4, Y(4.4), Y(4.45));
      for (let r = e - 0.55; r <= e + 0.55; r += 0.12) box(iron, r, r + 0.02, 0.37, 0.39, Y(3.68), Y(4.4));
    }
  }
  // ---- 547 ----
  {
    const { F, L, S, box } = face(cb, [-737.3, -120.0], [-754.0, -119.9], R547), g = cb.base(R547), Y = (v: number) => g + v, H = 4.6;
    const grime = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const t = textTex(256, 64, (x) => { x.fillStyle = '#e4e2dc'; x.fillRect(0, 0, 256, 64); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${90 + (i % 40)},${85 + (i % 30)},75,${0.05 + (i % 7) / 60})`; x.fillRect((i * 97) % 256, (i * 37) % 64, 3 + (i % 9), 6 + (i % 23)); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
    cb.b.setUV(grime, 0.25);
    cb.mass(paintMat('#dedcd6', 0.95, 0), R547, Y(-0.5), Y(H));
    box(grime, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    box(paintMat('#d6d4ce', 0.9, 0), -0.05, L + 0.05, 0, 0.12, Y(H - 0.25), Y(H));
    const bars = paintMat('#3a3634', 0.6, 0.4), dark = paintMat('#2a2826', 0.9, 0);
    for (const [e, w, y0, y1] of [[1.4, 2.0, 0.8, 2.3], [5.9, 0.9, 1.6, 2.5], [8.6, 0.6, 1.6, 2.4], [3.9, 0.25, 3.5, 3.85]] as [number, number, number, number][]) {
      box(dark, e - w / 2, e + w / 2, 0.01, 0.03, Y(y0), Y(y1));
      for (let r = e - w / 2; r <= e + w / 2; r += 0.15) box(bars, r, r + 0.03, 0.03, 0.06, Y(y0), Y(y1));
      for (let y = y0; y <= y1; y += 0.3) box(bars, e - w / 2, e + w / 2, 0.03, 0.06, Y(y), Y(y + 0.03));
    }
    box(paintMat('#b87a4a', 0.9, 0), 0.6, 2.2, 0.02, 0.025, Y(0.9), Y(2.2));   // the rusted shutter behind the first grille
    sign(cb, F, S(4.8), 0.05, Y(1.45), 3.2, 1.0, (x, W, Hh) => {
      x.clearRect(0, 0, W, Hh); x.lineJoin = 'round'; x.font = `bold italic ${Hh * 0.8}px Impact, Arial`; x.textBaseline = 'middle';
      x.strokeStyle = '#2a3a7a'; x.lineWidth = 10; x.strokeText('KA', W * 0.08, Hh * 0.55); x.fillStyle = '#c8ccd8'; x.fillText('KA', W * 0.08, Hh * 0.55);
    });
    sign(cb, F, S(L - 3.5), 0.05, Y(3.55), 6.4, 0.55, (x, W, Hh) => {
      x.fillStyle = '#ece9e2'; x.fillRect(0, Hh * 0.1, W, Hh * 0.8); x.fillStyle = '#d03a3a'; x.font = `bold ${Hh * 0.6}px Arial Narrow, Arial`; x.textBaseline = 'middle'; x.scale(0.55, 1);
      x.fillText('COMERCIALIZAÇÃO DE LOTES', W * 0.01 / 0.55, Hh * 0.52); x.textAlign = 'right'; x.fillText('TM.969 825 892', W * 0.99 / 0.55, Hh * 0.52);
    });
  }
  // ---- 542 ----
  {
    const { L, box } = face(cb, [-720.9, -137.1], [-717.7, -138.0], R542), g = cb.base(R542), Y = (v: number) => g + v, H = 2.7;
    const pink = paintMat('#e9cdb8', 0.9, 0), dark = paintMat('#2c2a28', 0.8, 0);
    cb.mass(pink, R542, Y(-0.5), Y(H));
    cb.mass(paintMat('#c99a72', 0.9, 0), R542, Y(H), Y(H + 0.15));
    box(dark, L / 2 - 0.4, L / 2 + 0.4, 0, 0.03, Y(1.3), Y(2.0));
    const side = face(cb, [-720.9, -137.1], [-716.3, -121.5], R542);
    const w = side.L;
    for (let e = 2; e < w - 1; e += 2.6) side.box(paintMat('#8a8478', 0.8, 0.1), e, e + 0.8, 0, 0.04, Y(0), Y(2.1));
  }
}

const mod: RefModule = { name: 'camarata-tossan', ids: [291949774, 1300728547, 1300728542], build };
export default mod;

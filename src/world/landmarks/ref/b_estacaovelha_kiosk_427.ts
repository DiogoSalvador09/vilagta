// Rua da Estação Velha, from Ricardo's photo folder (Street View 2026-05).
// 304656416: the little forecourt kiosk by the filling station: a glazed booth on a grey panelled base under a flat
// yellow canopy, and the white "GELO" ice chest in front of it.
// 1348058427: the old warehouse's east wall, only the part the photo shows is detailed: weathered ochre render peeling
// to grey, a dirty lower band with a patch of bare brick, one big steel-gridded window and the edge of a small one.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

type Lot = { id: number; a: P; b: P; ring: P[] };
const KIOSK: Lot = { id: 304656416, a: [-381.5, -556.4], b: [-386.7, -557.5], ring: [[-386.0, -561.3], [-380.7, -560.3], [-381.5, -556.4], [-386.7, -557.5]] };
const WARE: Lot = { id: 1348058427, a: [-304.8, -392.9], b: [-294.3, -355.1], ring: [[-304.8, -392.9], [-294.3, -355.1], [-313.2, -350.6], [-319.2, -373.6], [-323.0, -388.4]] };

function frame(cb: CB, lot: Lot) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
  const g = cb.base(lot.ring), Y = (v: number) => g + v;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const sign = (m: THREE.Material, e0: number, e1: number, o: number, y0: number, y1: number) => {
    const [x, z] = F.W(S((e0 + e1) / 2), o);
    cb.b.add(m, new THREE.BoxGeometry(e1 - e0, y1 - y0, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(toLeft ? -1 : 1, 1, 1)).setPosition(x, Y((y0 + y1) / 2), z));
  };
  return { F, L, Y, box, sign };
}

function build(cb: CB) {
  const gl = glassMat();
  // the kiosk
  {
    const { F, L, Y, box, sign } = frame(cb, KIOSK), D = 3.9;
    const grey = paintMat('#9a9fa3', 0.6, 0.3), white = paintMat('#f2f2ef', 0.6, 0), yellow = paintMat('#f2c21b', 0.5, 0);
    box(grey, 0.2, L - 0.2, -D + 0.2, -0.2, -0.3, 1.0);
    cb.solid(F, 0.2, L - 0.2, -D + 0.2, -0.2, Y(0), Y(2.7));
    box(gl, 0.2, L - 0.2, -D + 0.25, -0.25, 1.0, 2.5);
    for (let e = 0.2; e <= L - 0.19; e += (L - 0.4) / 5) box(white, e - 0.04, e + 0.04, -0.26, -0.18, 1.0, 2.5);
    box(white, 0.15, L - 0.15, -D + 0.15, -0.15, 2.5, 2.7);
    box(yellow, -0.4, L + 0.4, -D - 0.4, 0.4, 2.7, 2.78);
    box(yellow, -0.4, L + 0.4, 0.35, 0.4, 2.78, 3.15);
    box(yellow, -0.4, -0.35, -D - 0.4, 0.4, 2.78, 3.15); box(yellow, L + 0.35, L + 0.4, -D - 0.4, 0.4, 2.78, 3.15);
    box(yellow, -0.4, L + 0.4, -D - 0.4, -D - 0.35, 2.78, 3.15);
    box(white, -0.35, L + 0.35, -D - 0.35, 0.35, 3.1, 3.15);
    // the GELO chest
    box(white, 1.0, 2.8, 0.8, 1.6, 0, 0.95);
    sign(new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(256, 128, (x) => { x.fillStyle = '#f6f6f4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1d5fb6'; x.font = 'bold italic 64px Arial'; x.textAlign = 'center'; x.fillText('GELO', 128, 78); x.fillRect(20, 96, 216, 6); }) }), 1.1, 2.7, 1.62, 0.25, 0.85);
  }
  // the warehouse's east wall
  {
    const { L, Y, box, F } = frame(cb, WARE), H = 7.0;
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const t = textTex(1024, 192, (x) => {
      x.fillStyle = '#d8b878'; x.fillRect(0, 0, 1024, 192);
      for (let i = 0; i < 70; i++) { const v = 150 + rnd() * 40; x.fillStyle = `rgba(${v},${v - 4},${v - 14},${0.25 + rnd() * 0.3})`; const w = 10 + rnd() * 90, hh = 6 + rnd() * 40; x.fillRect(rnd() * 1024, rnd() * 150, w, hh); }
      const gr = x.createLinearGradient(0, 120, 0, 192); gr.addColorStop(0, 'rgba(150,145,130,0.0)'); gr.addColorStop(0.25, 'rgba(150,145,130,0.85)'); gr.addColorStop(1, 'rgba(120,115,102,0.95)'); x.fillStyle = gr; x.fillRect(0, 120, 1024, 72);
      for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(60,55,45,${0.15 + rnd() * 0.2})`; x.fillRect(rnd() * 1024, rnd() * 192, 2 + rnd() * 5, 10 + rnd() * 60); }
    });
    const wall = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); cb.b.setUV(wall, 1, true);
    cb.mass(paintMat('#cfb27a', 0.95, 0), WARE.ring, Y(-0.5), Y(H));
    const [cx, cz] = F.W(L / 2, 0.0);
    cb.b.add(wall, new THREE.BoxGeometry(L, H + 0.3, 0.04), new THREE.Matrix4().makeRotationY(F.rot).setPosition(cx, Y((H - 0.3) / 2), cz));
    const steel = paintMat('#3c4a3c', 0.6, 0.4), dk = paintMat('#2a2e2c', 0.4, 0.2);
    const grid = (e0: number, e1: number, y0: number, y1: number, nx: number, ny: number) => {
      box(dk, e0, e1, 0.025, 0.05, y0, y1);
      box(steel, e0 - 0.08, e1 + 0.08, 0.04, 0.1, y0 - 0.08, y0); box(steel, e0 - 0.08, e1 + 0.08, 0.04, 0.1, y1, y1 + 0.08);
      for (let i = 0; i <= nx; i++) { const e = e0 + (e1 - e0) * i / nx; box(steel, e - 0.03, e + 0.03, 0.04, 0.1, y0, y1); }
      for (let j = 1; j < ny; j++) { const y = y0 + (y1 - y0) * j / ny; box(steel, e0, e1, 0.04, 0.1, y - 0.025, y + 0.025); }
      box(paintMat('#9aa3a0', 0.2, 0.1), e0, e1, 0.03, 0.04, y0, y1);
    };
    box(paintMat('#a7a190', 0.95, 0), 0, L, 0.03, 0.05, -0.3, 1.55);   // the dirty lower band
    grid(19.9, 24.9, 1.6, 4.3, 10, 4);
    grid(15.0, 16.0, 1.7, 4.2, 3, 4);
    for (const [e0, e1] of [[17.7, 18.2], [25.8, 26.6]]) box(paintMat('#c9c3b2', 0.95, 0), e0, e1, 0.03, 0.12, -0.3, 4.6);
    box(paintMat('#b0583c', 0.95, 0), 23.0, 24.4, 0.04, 0.07, 0.6, 1.3);   // the patch of bare brick
    box(paintMat('#8f8a7c', 0.95, 0), 0, L, 0.0, 0.08, -0.3, 0.15);
  }
}

const mod: RefModule = { name: 'estacaovelha-kiosk-427', ids: [KIOSK.id, WARE.id], build };
export default mod;

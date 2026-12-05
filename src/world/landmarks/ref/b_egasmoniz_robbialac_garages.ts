// Rua Professor Egas Moniz: two ground-floor lots from Ricardo's photo folder (Street View 2026-05), heights kept from
// the data (single storey; the flats above are other buildings). 1030997382: beige stone cladding, the blue fascia of
// the Robbialac shop ("POSITIVE WORLD · Revendedor Oficial") with the edge of a real estate agency's blue sign to its
// west, the glazed shop front, then a glazed stair door and mailboxes. 376049124: the white garage block with three doors (two old blue-grey steel, one white sectional) under a
// concrete coping.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Lot = { id: number; a: P; b: P; ring: P[] };
const R382: Lot = { id: 1030997382, a: [-525.1, -18.0], b: [-547.8, -12.3], ring: [[-525.1, -18.0], [-547.8, -12.3], [-550.6, -26.5], [-529.6, -32.2], [-528.5, -28.7]] };
const R124: Lot = { id: 376049124, a: [-466.2, -97.2], b: [-477.0, -94.4], ring: [[-475.6, -104.9], [-474.5, -101.1], [-471.4, -101.8], [-472.0, -104.5], [-468.5, -105.4], [-466.2, -97.2], [-477.0, -94.4], [-479.5, -103.8]] };
const H = 3.8;

function frame(cb: CB, lot: Lot) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
  const g = cb.base(lot.ring), Y = (v: number) => g + v;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const sign = (m: THREE.Material, e0: number, e1: number, o: number, y0: number, y1: number, turn = 0) => {
    const [x, z] = F.W(S((e0 + e1) / 2), o);
    cb.b.add(m, new THREE.BoxGeometry(e1 - e0, y1 - y0, 0.03), new THREE.Matrix4().makeRotationY(F.rot + turn).multiply(new THREE.Matrix4().makeScale(toLeft ? -1 : 1, 1, 1)).setPosition(x, Y((y0 + y1) / 2), z));
  };
  cb.mass(paintMat('#efece6', 0.9, 0), lot.ring, Y(-0.5), Y(H));
  return { L, box, sign };
}
function tex(cb: CB, w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = Math.round(w * 128), Hh = Math.round(h * 128);
  const m = new THREE.MeshStandardMaterial({ map: textTex(W, Hh, (x) => draw(x, W, Hh)), roughness: 0.6 }); cb.b.setUV(m, 1, true); return m;
}

function build(cb: CB) {
  const stone = mats.plaster('#e8d2bf'), gl = glassMat(), alu = paintMat('#c9cbcc', 0.4, 0.5);
  const white = paintMat('#f3f2ee', 0.75, 0);
  // Robbialac
  {
    const { L, box, sign } = frame(cb, R382);
    box(stone, 0, L, -0.02, 0.03, -0.3, H);
    box(paintMat('#1f4a9c', 0.5, 0), 0, 3.8, 0.03, 0.08, 2.75, 3.3);
    sign(tex(cb, 3.6, 0.5, (x, W, Hh) => { x.fillStyle = '#1f4a9c'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#fff'; x.font = `bold ${Hh * 0.45}px Arial`; x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillText('ME · REAL ESTATE', W * 0.96, Hh * 0.52); }), 0.1, 3.7, 0.09, 2.78, 3.27);
    sign(tex(cb, 6.0, 0.62, (x, W, Hh) => {
      x.fillStyle = '#1b56b4'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#fff'; x.fillRect(0, 0, W * 0.17, Hh);
      x.fillStyle = '#1b56b4'; x.font = `bold ${Hh * 0.2}px Arial`; x.textBaseline = 'middle'; x.fillText('POSITIVE WORLD', W * 0.19, Hh * 0.35);
      x.fillStyle = '#fff'; x.fillText('POSITIVE WORLD', W * 0.19, Hh * 0.35); x.font = `${Hh * 0.16}px Arial`; x.fillText('Revendedor Oficial', W * 0.19, Hh * 0.65);
      x.font = `bold ${Hh * 0.5}px Arial`; x.textAlign = 'right'; x.fillText('Robbialac', W * 0.86, Hh * 0.52);
      x.fillStyle = '#f2a21c'; x.beginPath(); x.moveTo(W * 0.88, Hh * 0.75); x.lineTo(W * 0.97, Hh * 0.25); x.lineTo(W * 0.92, Hh * 0.75); x.fill();
      x.fillStyle = '#1b56b4'; x.font = `bold ${Hh * 0.22}px Arial`; x.textAlign = 'center'; x.fillText('W', W * 0.085, Hh * 0.45);
    }), 4.0, 10.0, 0.1, 2.7, 3.32);
    box(gl, 4.1, 9.9, 0.02, 0.05, 0.15, 2.65);
    for (const e of [4.1, 6.0, 7.9, 9.9]) box(alu, e - 0.04, e + 0.04, 0.02, 0.08, 0.15, 2.65);
    for (const [e, c] of [[4.4, '#d23a3a'], [5.2, '#3a8ad2'], [6.3, '#f1f1f1']] as [number, string][]) box(paintMat(c, 0.6, 0), e, e + 0.6, 0.05, 0.06, 1.2, 1.9);
    // stair door and mailboxes
    box(paintMat('#b9a48f', 0.6, 0.2), 11.2, 12.6, 0.02, 0.08, 0, 2.7);
    box(gl, 11.35, 12.45, 0.06, 0.1, 0.2, 2.5);
    box(paintMat('#8a7a6a', 0.5, 0.4), 12.8, 13.6, 0.03, 0.09, 0.9, 2.3);
    box(white, 0, L, 0, 0.12, H - 0.25, H);
  }
  // the garages
  {
    const { L, box } = frame(cb, R124);
    box(mats.plaster('#f1f0ec'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#bdbbb4', 0.95, 0), -0.03, L + 0.03, 0, 0.18, H - 0.35, H);
    const steel = paintMat('#b4c9d2', 0.7, 0.2), chip = paintMat('#e6e9e6', 0.9, 0);
    for (const [e0, e1] of [[0.05, 1.3], [3.0, 5.8]]) {
      box(steel, e0, e1, 0.02, 0.06, 0, 2.7);
      box(paintMat('#8fa6b0', 0.7, 0.2), (e0 + e1) / 2 - 0.02, (e0 + e1) / 2 + 0.02, 0.06, 0.07, 0, 2.7);
      for (const [a, y] of [[0.3, 1.2], [0.6, 0.6], [0.8, 1.8], [0.45, 2.2]]) box(chip, e0 + (e1 - e0) * a, e0 + (e1 - e0) * a + 0.15, 0.06, 0.065, y, y + 0.2);
    }
    box(paintMat('#f4f4f2', 0.5, 0.2), 7.2, 10.0, 0.02, 0.06, 0, 2.7);
    for (let y = 0.45; y < 2.7; y += 0.45) box(paintMat('#dcdcd8', 0.5, 0.2), 7.2, 10.0, 0.06, 0.07, y, y + 0.02);
    box(paintMat('#d9d6cf', 0.8, 0), 1.9, 2.4, 0.02, 0.08, 2.2, 2.6);
  }
}

const mod: RefModule = { name: 'egasmoniz-robbialac-garages', ids: [R382.id, R124.id], build };
export default mod;

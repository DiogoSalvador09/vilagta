// Rua Mestre Manuel Cabanas: the shop row 375949005 / 375949006 and the pink corner 375949007, from Ricardo's photo
// folder (Street View 2026-05). Heights kept from the data (005 single storey, 006/007 two). 005: the RE/MAX Today
// agency on the west (white fascia, red-and-blue logo band, glazed front with listings) and glazed shops east of it, one with the "aqua lab" sign.
// 006: "Sereia" on a dark fascia over its west shop, then glazed fronts. 007 (east face): pink render with vertical
// grooves, the "Second Hand" hand sign by the south end, two blue-framed windows of the Balcão Único do Solicitador
// with their red logo and lettering; above, white-framed windows and a balcony with a green screen on its railing.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Lot = { id: number; a: P; b: P; ring: P[]; h: number };
const L5: Lot = { id: 375949005, a: [-603.9, 120.3], b: [-588.5, 116.3], h: 3.8, ring: [[-594.8, 101.2], [-594.0, 104.3], [-591.8, 103.8], [-588.5, 116.3], [-603.9, 120.3], [-608.2, 104.8]] };
const L6: Lot = { id: 375949006, a: [-588.5, 116.3], b: [-574.1, 112.8], h: 7, ring: [[-591.8, 103.8], [-590.0, 103.3], [-589.3, 106.1], [-586.9, 105.4], [-587.5, 102.7], [-582.0, 101.3], [-581.3, 104.1], [-578.8, 103.4], [-579.4, 100.7], [-577.4, 100.2], [-574.1, 112.8], [-588.5, 116.3]] };
const L7: Lot = { id: 375949007, a: [-562.8, 110.1], b: [-567.2, 93.0], h: 7, ring: [[-577.4, 100.2], [-578.5, 95.8], [-577.7, 95.6], [-577.2, 97.6], [-574.5, 97.0], [-575.0, 94.9], [-573.5, 94.6], [-573.0, 96.6], [-570.9, 96.0], [-571.4, 94.0], [-569.9, 93.7], [-569.5, 95.6], [-567.5, 95.0], [-567.9, 93.2], [-567.2, 93.0], [-562.8, 110.1], [-574.1, 112.8]] };

function frame(cb: CB, lot: Lot) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
  const g = cb.base(lot.ring), Y = (v: number) => g + v;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  // box measured from the viewer's left
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const sign = (m: THREE.Material, e0: number, e1: number, o: number, y0: number, y1: number) => {
    const [x, z] = F.W(S((e0 + e1) / 2), o);
    cb.b.add(m, new THREE.BoxGeometry(e1 - e0, y1 - y0, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(toLeft ? -1 : 1, 1, 1)).setPosition(x, Y((y0 + y1) / 2), z));
  };
  return { F, L, Y, box, sign };
}
function tex(cb: CB, w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = Math.round(w * 128), H = Math.round(h * 128);
  const m = new THREE.MeshStandardMaterial({ map: textTex(W, H, (x) => draw(x, W, H)), roughness: 0.6 }); cb.b.setUV(m, 1, true); return m;
}

function build(cb: CB) {
  const white = paintMat('#f4f3ef', 0.7, 0), gl = glassMat(), alu = paintMat('#d9dbdc', 0.4, 0.5), dark = paintMat('#2a2c30', 0.6, 0.2);
  // 375949005
  {
    const { L, box, sign } = frame(cb, L5);
    cb.mass(paintMat('#f2f1ec', 0.9, 0), L5.ring, cb.base(L5.ring) - 0.5, cb.base(L5.ring) + L5.h);
    box(mats.plaster('#f4f3ef'), 0, L, -0.02, 0.02, -0.3, L5.h);
    box(white, 0, L, 0, 0.4, 2.9, 3.05);
    for (const [e0, e1] of [[0.6, 6.4], [6.8, 9.6], [10.0, 13.0], [13.4, L - 0.4]]) {
      box(gl, e0, e1, 0.02, 0.05, 0.1, 2.75);
      for (let e = e0; e <= e1 + 0.01; e += (e1 - e0) / Math.max(1, Math.round((e1 - e0) / 1.5))) box(alu, e - 0.03, e + 0.03, 0.02, 0.08, 0.1, 2.75);
    }
    sign(tex(cb, 5.8, 0.55, (x, W, H) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#d4262e'; x.fillRect(0, H * 0.78, W / 2, H * 0.22); x.fillStyle = '#1d3f8f'; x.fillRect(W / 2, H * 0.78, W / 2, H * 0.22);
      x.font = `bold ${H * 0.5}px Arial, sans-serif`; x.textBaseline = 'middle'; x.fillStyle = '#d4262e'; x.fillText('RE/MAX', W * 0.05, H * 0.4); const w0 = x.measureText('RE/MAX ').width; x.fillStyle = '#1d3f8f'; x.fillText('TODAY', W * 0.05 + w0, H * 0.4);
    }), 0.6, 6.4, 0.07, 3.1, 3.65);
    sign(tex(cb, 3.0, 0.5, (x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#1f8fc4'; x.fillRect(W * 0.35, 0, W * 0.65, H); x.fillStyle = '#ffffff'; x.font = `bold ${H * 0.42}px Arial`; x.textBaseline = 'middle'; x.fillText('aqua lab', W * 0.42, H * 0.52); x.fillStyle = '#1f8fc4'; x.beginPath(); x.arc(W * 0.2, H * 0.5, H * 0.32, 0, 7); x.fill(); }), 10.0, 13.0, 0.07, 3.1, 3.6);
    for (const e of [1.3, 2.4, 3.5]) box(paintMat('#eef0f2', 0.6, 0), e, e + 0.7, 0.06, 0.07, 1.2, 2.2);   // the listings in the window
  }
  // 375949006
  {
    const { L, box, sign } = frame(cb, L6);
    cb.mass(paintMat('#f2f1ec', 0.9, 0), L6.ring, cb.base(L6.ring) - 0.5, cb.base(L6.ring) + L6.h);
    box(mats.plaster('#f4f3ef'), 0, L, -0.02, 0.02, -0.3, L6.h);
    box(white, 0, L, 0, 0.4, 2.9, 3.05);
    box(white, -0.02, L + 0.02, 0, 0.15, L6.h - 0.2, L6.h);
    sign(tex(cb, 3.6, 0.5, (x, W, H) => { x.fillStyle = '#3a3330'; x.fillRect(0, 0, W, H); x.fillStyle = '#f1ece4'; x.font = `italic ${H * 0.7}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Sereia', W / 2, H * 0.55); }), 0.4, 4.0, 0.07, 3.1, 3.6);
    for (const [e0, e1] of [[0.4, 4.0], [4.4, 9.8], [10.2, L - 0.4]]) {
      box(gl, e0, e1, 0.02, 0.05, 0.1, 2.75);
      for (let e = e0; e <= e1 + 0.01; e += (e1 - e0) / Math.max(1, Math.round((e1 - e0) / 1.5))) box(alu, e - 0.03, e + 0.03, 0.02, 0.08, 0.1, 2.75);
    }
    for (let e = 1.5; e < L - 1; e += 3.0) { box(white, e - 0.65, e + 0.65, 0, 0.07, 3.85, 5.95); box(gl, e - 0.55, e + 0.55, 0.05, 0.08, 3.95, 5.85); box(paintMat('#ecebe6', 0.5, 0), e - 0.55, e + 0.55, 0.07, 0.09, 5.2, 5.85); }
  }
  // 375949007, the pink corner
  {
    const { L, box, sign } = frame(cb, L7);
    const pink = mats.plaster('#efc9c3'), blue = paintMat('#2a4f9a', 0.5, 0.2);
    cb.mass(paintMat('#efc9c3', 0.9, 0), L7.ring, cb.base(L7.ring) - 0.5, cb.base(L7.ring) + L7.h);
    box(pink, 0, L, -0.02, 0.02, -0.3, L7.h);
    for (let e = 0.2; e < L; e += 0.25) box(paintMat('#e4b8b1', 0.9, 0), e, e + 0.03, 0.02, 0.035, 0.3, 3.0);
    box(paintMat('#f1ecea', 0.7, 0), 0, L, 0, 0.12, -0.3, 0.3);
    box(white, -0.02, L + 0.02, 0, 0.25, 3.1, 3.3);
    box(white, -0.02, L + 0.02, 0, 0.15, L7.h - 0.2, L7.h);
    sign(tex(cb, 1.6, 0.45, (x, W, H) => { x.fillStyle = '#d8d6d0'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2b2b'; x.font = `bold ${H * 0.3}px Arial`; x.fillText('SECOND', W * 0.32, H * 0.42); x.fillText('HAND', W * 0.32, H * 0.8); x.fillRect(W * 0.06, H * 0.2, W * 0.18, H * 0.6); x.fillRect(W * 0.78, H * 0.48, W * 0.14, H * 0.06); }), 0.5, 2.1, 0.05, 2.3, 2.75);
    const balcao = (big: boolean) => tex(cb, big ? 4.0 : 2.6, 2.0, (x, W, H) => {
      x.fillStyle = 'rgba(214,220,224,1)'; x.fillRect(0, 0, W, H); x.fillStyle = '#d0263a';
      if (big) {
        x.beginPath(); x.arc(W * 0.17, H * 0.42, H * 0.2, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.lineWidth = H * 0.025; x.strokeStyle = '#fff';
        for (const r of [0.06, 0.11, 0.16]) { x.beginPath(); x.arc(W * 0.17, H * 0.42, H * r, 0.6, 5.4); x.stroke(); }
        x.fillStyle = '#d0263a'; x.font = `bold ${H * 0.1}px Arial`; x.fillText('BALCÃO ÚNICO', W * 0.36, H * 0.3); x.fillText('DO SOLICITADOR', W * 0.36, H * 0.42);
        x.fillStyle = '#4a4a52'; for (let i = 0; i < 6; i++) { x.fillRect(W * 0.36, H * (0.5 + i * 0.05), W * 0.26, H * 0.02); x.fillRect(W * 0.66, H * (0.5 + i * 0.05), W * 0.28, H * 0.02); }
        x.fillStyle = '#d0263a'; x.font = `${H * 0.065}px Arial`; x.fillText('UM BALCÃO, TODAS AS SOLUÇÕES', W * 0.36, H * 0.88);
      } else { x.beginPath(); x.arc(W * 0.1, H * 0.13, H * 0.06, 0, 7); x.fill(); x.font = `bold ${H * 0.065}px Arial`; x.fillText('BALCÃO ÚNICO DO SOLICITADOR', W * 0.2, H * 0.15); x.fillStyle = '#8a9096'; for (let i = 0; i < 8; i++) x.fillRect(W * 0.1, H * (0.3 + i * 0.07), W * 0.8, H * 0.025); }
    });
    for (const [e0, e1, big] of [[3.6, 7.8, true], [9.6, 12.4, false]] as [number, number, boolean][]) {
      box(blue, e0 - 0.08, e1 + 0.08, 0, 0.07, 0.55, 2.75);
      box(gl, e0, e1, 0.05, 0.08, 0.6, 2.7);
      box(blue, e0, e1, 0.05, 0.09, 2.15, 2.2);
      sign(balcao(big), e0 + 0.05, e1 - 0.05, 0.085, 0.7, 2.1);
    }
    box(paintMat('#f0f0ee', 0.7, 0), 1.0, 1.4, 0.02, 0.1, 1.2, 1.7);     // the meter box
    for (const e of [3.0, 7.5]) { box(white, e - 0.7, e + 0.7, 0, 0.07, 3.9, 5.9); box(gl, e - 0.55, e + 0.55, 0.05, 0.08, 4.0, 5.8); box(paintMat('#ecebe6', 0.5, 0), e - 0.55, e + 0.55, 0.07, 0.09, 5.0, 5.8); }
    // the balcony at the north end with its green screen
    box(white, 12.0, 15.6, 0, 1.0, 3.55, 3.7);
    box(paintMat('#2f5a45', 0.8, 0), 12.0, 15.6, 0.95, 1.0, 3.7, 4.7);
    box(dark, 12.0, 15.6, 0.94, 1.0, 4.7, 4.75);
    box(white, 12.9, 14.7, 0, 0.07, 3.7, 5.9); box(gl, 13.0, 14.6, 0.05, 0.08, 3.75, 5.8);
  }
}

const mod: RefModule = { name: 'cabanas-shops-005', ids: [375949005, 375949006, 375949007], build };
export default mod;

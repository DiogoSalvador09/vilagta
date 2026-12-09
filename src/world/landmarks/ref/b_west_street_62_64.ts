// The west side of the street west of 25 de Abril 40 - 44: nº 64 - 62 (east fronts, s from the south), from Diogo's
// photos (Street View 2026-05), on the align.json fronts. Shop fronts in the order the photos show them; the upper
// floors have no photo and carry plain windows.
//  - 64 (OSM 377482064): "Manuel Domingos Cavaco, Electrodomésticos": red-framed arched shop windows and door under a
//    band of blue tiles with the shop's sign, round white pillars; a red grid shopfront; the arched entrance passage
//    with its red door and mailboxes, glass blocks above.
//  - 63 (377482063): an arched red-framed shop, then grey marble: the "Sofás da Vila" sign, the red-framed glass
//    shopfront under its red louvred transoms, a grey slab over the pavement.
//  - 62 (377482062): grey marble: the gold-framed glass entrance doors under a little canopy, the red-framed frosted
//    shopfront with its hearts and its poster, red louvred transoms, the grey slab.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f4f3ef'), red = '#c0262c', marble = mats.stone('#b9bec0');
  const redF = { c: red, w: 0.08 };
  const ups = (L: number, eave: number): Opening[] => {
    const out: Opening[] = [];
    for (let y0 = 3.8; y0 + 1.3 < eave - 0.4; y0 += 2.85) for (let s = 1.4; s < L - 0.8; s += 2.6) out.push({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.5 });
    return out;
  };
  const louvreStrip = (F: Fr, g: number, s0: number, s1: number) => {
    cb.box(paintMat(red, 0.5, 0.1), F, s0, s1, -0.02, 0.02, g + 2.55, g + 2.9);
    for (let y = 2.58; y < 2.88; y += 0.06) cb.box(paintMat('#8f1c20', 0.5, 0.1), F, s0, s1, 0.02, 0.03, g + y, g + y + 0.02);
  };
  // ---- 64: Manuel Domingos Cavaco ----
  const h64 = house(cb, {
    a: [-216.7, 272.4], b: [-220.1, 258.2], ring: [[-216.7, 272.4], [-220.1, 258.2], [-227.1, 259.8], [-223.5, 274.1]],
    eave: 10.6, wall: W, plinth: { y: 0.3, c: '#cfd1cf', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 2.0, y0: 0.35, h: 2.6, col: red, fill: 'glass', cols: 3, rows: 2, frame: redF, arch: 0.6 },
      { kind: 'door', s: 3.5, w: 1.0, y0: 0.05, h: 2.5, col: red, fill: 'glass', cols: 1, rows: 3, frame: redF },
      { kind: 'win', s: 6.4, w: 2.6, y0: 0.3, h: 2.5, col: red, fill: 'glass', cols: 4, rows: 4, frame: redF },
      { kind: 'door', s: 9.6, w: 2.0, y0: 0.05, h: 2.8, col: '#f4f3ef', fill: 'glass', cols: 1, rows: 1, frame: 'none', arch: 1.0 },
      ...ups(14.6, 10.6),
    ],
  });
  // the blue tile band and the shop's sign, the white pillars, the glass blocks over the entrance
  cb.box(tilesAt('#22409a', 0.12), h64.F, 0, 8.2, -0.01, 0.05, h64.g + 3.0, h64.g + 3.5);
  const sign = textTex(512, 96, (x) => {
    x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#1d3a7a'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
    x.fillStyle = '#1d3a7a'; x.font = 'bold 40px serif'; x.fillText('Manuel Domingos Cavaco', 18, 50); x.font = 'bold 20px sans-serif'; x.fillText('ELECTRODOMÉSTICOS', 30, 80);
  });
  cb.plane(sign, h64.F, 2.6, 0.06, h64.g + 3.25, 4.6, 0.6);
  for (const s of [4.3, 8.0, 11.0]) { cb.geo(paintMat('#efeee9', 0.6, 0), new THREE.CylinderGeometry(0.17, 0.17, 2.95, 16), h64.F, s, 0.15, h64.g + 1.47); cb.solid(h64.F, s - 0.17, s + 0.17, 0, 0.32, h64.g, h64.g + 2.95); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) cb.box(paintMat('#c9d6dc', 0.2, 0.1), h64.F, 8.7 + i * 0.32, 8.98 + i * 0.32, 0.0, 0.03, h64.g + 3.1 + j * 0.3, h64.g + 3.36 + j * 0.3);
  // the open passage: its pale lobby, the red door at the back, the red mailboxes on its side
  cb.plane(paintMat('#dedbd4', 0.9, 0), h64.F, 9.6, -0.2, h64.g + 1.2, 1.9, 2.3);
  cb.plane(paintMat(red, 0.5, 0.1), h64.F, 9.4, -0.195, h64.g + 1.1, 0.8, 2.1);
  cb.plane(paintMat('#efeee9', 0.5, 0), h64.F, 9.4, -0.193, h64.g + 1.4, 0.6, 1.4);
  for (let k = 0; k < 4; k++) cb.plane(paintMat('#b3242a', 0.5, 0.2), h64.F, 10.25, -0.192, h64.g + 1.25 + k * 0.2, 0.25, 0.16);
  // ---- 63: Sofás da Vila ----
  const ring63: [number, number][] = [[-220.1, 258.2], [-222.0, 250.3], [-233.2, 253.0], [-231.9, 257.8], [-231.2, 260.8], [-227.1, 259.8]];
  const h63 = house(cb, {
    a: ring63[0], b: ring63[1], ring: ring63, eave: 12.1, wall: W, base: { y: 3.0, m: marble },
    openings: [
      { kind: 'win', s: 1.3, w: 2.0, y0: 0.3, h: 2.55, col: red, fill: 'glass', cols: 3, rows: 2, frame: redF, arch: 0.6 },
      { kind: 'door', s: 4.5, w: 0.9, y0: 0.05, h: 2.5, col: red, fill: 'glass', cols: 1, rows: 1, frame: redF },
      { kind: 'win', s: 6.6, w: 2.6, y0: 0.05, h: 2.5, col: red, fill: 'glass', cols: 2, rows: 1, frame: redF },
      ...ups(8.1, 12.1),
    ],
  });
  louvreStrip(h63.F, h63.g, 4.0, 8.0);
  const sofas = textTex(128, 256, (x) => {
    x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, 128, 256); x.strokeStyle = '#3a3a3a'; x.lineWidth = 3; x.strokeRect(30, 30, 68, 40);
    x.fillStyle = '#2a2a2a'; x.font = 'bold 30px serif'; x.fillText('Sofás', 22, 110); x.font = '12px sans-serif'; x.fillText('DA VILA', 40, 126);
    x.font = '10px sans-serif'; x.fillText('Fábrica Própria', 28, 160); x.fillText('Todo o tipo de estofo', 14, 176); x.fillText('por medida', 34, 190);
  });
  cb.plane(sofas, h63.F, 3.1, 0.02, h63.g + 1.5, 0.75, 1.6);
  cb.box(paintMat('#c5c9cb', 0.6, 0), h63.F, 0, 8.1, 0, 1.1, h63.g + 3.0, h63.g + 3.3);
  // ---- 62 ----
  const h62 = house(cb, {
    a: [-222.0, 250.3], b: [-223.9, 242.7], ring: [[-222.0, 250.3], [-223.9, 242.7], [-235.1, 245.4], [-233.2, 253.0]],
    eave: 12.6, wall: W, base: { y: 3.0, m: marble },
    openings: [
      { kind: 'door2', s: 1.6, w: 1.2, y0: 0.05, h: 2.4, col: '#c9a75a', fill: 'glass', cols: 2, rows: 1, frame: { c: '#c9a75a', w: 0.07 } },
      { kind: 'win', s: 5.4, w: 3.9, y0: 0.05, h: 2.5, col: red, fill: 'glass', cols: 4, rows: 1, frame: redF },
      ...ups(7.8, 12.6),
    ],
  });
  louvreStrip(h62.F, h62.g, 3.4, 7.4);
  cb.box(paintMat('#efeee9', 0.6, 0), h62.F, 0.8, 2.4, 0, 0.6, h62.g + 2.5, h62.g + 2.62);               // the door's little canopy
  cb.box(paintMat('#c5c9cb', 0.6, 0), h62.F, 0, 7.8, 0, 1.1, h62.g + 3.0, h62.g + 3.3);
  // the frosted film with its hearts, the poster in the north pane
  const frost = textTex(256, 128, (x) => {
    x.fillStyle = '#dfe1e0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#b9bcbb';
    for (const cx of [40, 128, 216]) { x.beginPath(); x.arc(cx - 9, 60, 11, 0, 7); x.arc(cx + 9, 60, 11, 0, 7); x.moveTo(cx - 20, 64); x.lineTo(cx, 86); x.lineTo(cx + 20, 64); x.fill(); }
  });
  cb.plane(frost, h62.F, 4.9, -0.155, h62.g + 1.3, 2.8, 2.3);
  cb.plane(textTex(128, 256, (x) => { x.fillStyle = '#f7f7f7'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#c8202f'; x.font = 'bold 16px sans-serif'; x.fillText('NÚCLEO', 20, 40); x.fillText('UNIVERSAL', 10, 60); x.fillStyle = '#333'; x.font = '12px sans-serif'; x.fillText('TERÇA-FEIRA', 14, 110); x.fillText('QUINTA-FEIRA', 12, 170); }), h62.F, 6.9, -0.15, h62.g + 1.3, 0.9, 2.2);
}

const mod: RefModule = {
  name: 'west-street-62-64',
  ids: [377482064, 377482063, 377482062],
  build,
};
export default mod;

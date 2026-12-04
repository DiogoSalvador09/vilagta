// Casa Paquita (OSM 282035234), the big corner of Rua Conselheiro Frederico Ramirez and Rua José Barão, with the
// slivers OSM cuts into its José Barão front (374248837 / 838 / 839), and José Barão 28 (286401641) across the street,
// from Diogo's photos (Street View 2026-05), on the align.json outline. OSM's notched front is built as one flat wall
// on its outer line; the rounded corner as a short chamfer.
//  - Frederico Ramirez side (s from the west): the brown glazed double door, the shop window under its "Casa Paquita"
//    awning, a wine barrel; French windows on iron balconettes upstairs.
//  - the corner: two arched brown shop doors with glazed fanlights; an iron balcony wrapping the first floor.
//  - José Barão side (s from the south): the display window under the "Casa Paquita" awning, two more windows under
//    "Têxteis · Lar · Casa" awnings, the brown door, a wall lantern; the condominium office (its blue sign band, the
//    window with its poster, the glass door), a brown glazed door; windows on balconettes upstairs.
//  - José Barão 28: white under a tiled eave, slate-blue surrounds and corner band: the brown glazed double door under
//    its transom, the window.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f5f1'), gr = '#8f9496', stone = { c: '#ddd5c2', w: 0.13, stone: true }, br = '#6a3a22';
  const ring: [number, number][] = [[-4.5, -94.4], [5.0, -96.9], [8.6, -101.0], [4.1, -118.8], [-1.9, -117.2], [-3.5, -116.7], [-0.2, -104.4], [-16.0, -100.2], [-13.7, -91.7], [-12.4, -92.2], [-13.2, -94.9], [-10.5, -95.6], [-9.7, -92.9], [-6.9, -93.7], [-7.6, -96.3], [-5.2, -97.0]];
  const common = { eave: 8.8, wall: W, plinth: { y: 0.5, c: gr }, mass: false, roof: false as const, bands: [{ y0: 3.5, y1: 3.62, c: '#e6e0d0', p: 0.05 }], cornice: '#e6e0d0' };
  const fw = (s: number): Opening => ({ kind: 'french', s, w: 0.9, y0: 4.0, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone });
  const balc = (F: Fr, g: number, s0: number, s1: number, y: number, d = 0.4) => {
    const m = paintMat('#1d1e20', 0.5, 0.45);
    cb.box(mats.stone('#ddd5c2'), F, s0, s1, 0, d + 0.04, g + y - 0.12, g + y);
    cb.box(m, F, s0, s1, d, d + 0.03, g + y + 0.9, g + y + 0.94);
    for (let x = s0; x <= s1 + 0.01; x += 0.1) cb.box(m, F, x - 0.006, x + 0.006, d + 0.005, d + 0.02, g + y, g + y + 0.9);
  };
  const awning = (F: Fr, g: number, s: number, w: number, label: string) => {
    const t = textTex(256, 48, (x) => { x.fillStyle = '#d8c7a3'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#a8372c'; x.font = 'bold 22px serif'; x.fillText(label, 128 - x.measureText(label).width / 2, 38); });
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
    cb.geo(m, new THREE.BoxGeometry(w, 0.03, 1.0).rotateX(0.42).translate(0, 0, 0.46), F, s, 0, g + 2.85);
    for (const e of [-1, 1]) cb.box(paintMat('#2a2a2a', 0.5, 0.4), F, s + e * (w / 2 - 0.03) - 0.015, s + e * (w / 2 - 0.03) + 0.015, 0, 0.95, g + 2.42, g + 2.45);
  };
  // ---- Frederico Ramirez side ----
  const S = house(cb, {
    a: ring[0], b: ring[1], ring, ...common,
    openings: [
      { kind: 'door2', s: 1.2, w: 1.15, y0: 0.05, h: 2.75, col: br, fill: 'glass', cols: 2, rows: 4, frame: stone },
      { kind: 'win', s: 3.7, w: 1.25, y0: 0.55, h: 1.9, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 6.4, w: 1.2, y0: 0.55, h: 1.9, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 8.6, w: 1.1, y0: 0.55, h: 1.9, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      fw(1.2), fw(3.7), fw(6.4), fw(8.6),
    ],
  });
  for (const s of [1.2, 3.7, 6.4, 8.6]) balc(S.F, S.g, s - 0.6, s + 0.6, 4.0);
  awning(S.F, S.g, 3.7, 1.6, 'CASA PAQUITA');
  cb.geo(paintMat('#7a5232', 0.8, 0), new THREE.CylinderGeometry(0.3, 0.3, 0.8, 14), S.F, 2.5, 0.45, S.g + 0.4);
  // ---- the corner ----
  const C = house(cb, {
    a: ring[1], b: ring[2], ring, ...common,
    openings: [
      { kind: 'door2', s: 1.4, w: 1.4, y0: 0.05, h: 3.0, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone, arch: 0.6 },
      { kind: 'door2', s: 4.0, w: 1.4, y0: 0.05, h: 3.0, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone, arch: 0.6 },
      { ...fw(1.4), w: 1.0 }, { ...fw(4.0), w: 1.0 },
    ],
  });
  balc(C.F, C.g, -0.3, C.L + 0.3, 4.0, 0.7);
  // ---- José Barão side ----
  const E = house(cb, {
    a: ring[2], b: ring[3], ring, ...common,
    openings: [
      { kind: 'win', s: 1.5, w: 1.3, y0: 0.4, h: 2.1, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 4.4, w: 1.3, y0: 0.55, h: 1.8, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door', s: 6.3, w: 0.95, y0: 0.05, h: 2.6, col: br, fill: 'panels', frame: stone },
      { kind: 'win', s: 8.0, w: 1.3, y0: 0.55, h: 1.8, col: '#e9e6dd', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 11.4, w: 1.6, y0: 0.4, h: 1.9, col: '#d9dcdc', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door', s: 13.4, w: 1.0, y0: 0.05, h: 2.5, col: '#cfd2d2', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door2', s: 15.7, w: 1.1, y0: 0.05, h: 2.6, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      ...[1.5, 4.4, 8.0, 11.4, 13.4, 15.7, 17.6].map(fw),
    ],
  });
  for (const s of [1.5, 4.4, 8.0, 11.4, 13.4, 15.7, 17.6]) balc(E.F, E.g, s - 0.55, s + 0.55, 4.0);
  awning(E.F, E.g, 1.5, 1.8, 'CASA PAQUITA'); awning(E.F, E.g, 4.4, 1.8, 'TÊXTEIS · LAR · CASA'); awning(E.F, E.g, 8.0, 1.8, 'CASA PAQUITA');
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), E.F, 5.4, 0.35, E.g + 3.1);
  // the lit shop interiors behind the display glass (textiles, a mannequin)
  const shop = textTex(128, 128, (x) => { x.fillStyle = '#e6ded0'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 9; i++) { x.fillStyle = ['#9fb3c9', '#d7b48a', '#c98f8f', '#8fae9a'][i % 4]; x.fillRect(8 + (i % 3) * 40, 14 + Math.floor(i / 3) * 38, 30, 30); } x.fillStyle = '#5c7a9a'; x.fillRect(52, 30, 24, 90); });
  for (const [s0, w, h] of [[1.5, 1.2, 2.0], [4.4, 1.2, 1.7], [8.0, 1.2, 1.7]] as const) cb.plane(shop, E.F, s0, -0.155, E.g + 0.55 + h / 2, w, h);
  for (const s0 of [3.7, 6.4, 8.6]) cb.plane(shop, S.F, s0, -0.155, S.g + 1.5, 1.1, 1.8);
  const condo = textTex(512, 64, (x) => { x.fillStyle = '#4a90c8'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.fillText('Administração de Condomínios', 70, 32); x.font = '14px sans-serif'; x.fillText('www.gruporia.pt   ·   vrsa@gruporia.pt', 120, 54); x.fillStyle = '#f2f6f9'; x.fillRect(8, 8, 48, 48); });
  cb.plane(condo, E.F, 12.4, 0.03, E.g + 2.85, 4.2, 0.5);
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#dfeef7'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3c86c3'; x.fillRect(0, 70, 128, 58); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.fillText('ADMINISTRAÇÃO', 12, 90); x.fillText('DE CONDOMÍNIOS', 10, 108); }), E.F, 11.4, -0.15, E.g + 1.35, 1.5, 1.8);
  // one volume behind the three fronts, set back from them so no front's openings are filled
  cb.mass(paintMat('#e3ded2', 0.9, 0), [S.F.W(0, -0.3), S.F.W(S.L, -0.3), C.F.W(C.L, -0.3), E.F.W(E.L, -0.3), ring[4], ring[5], ring[6], ring[7], ring[8], ring[9], ring[10], ring[11], ring[12], ring[13], ring[14], ring[15]], S.g - 0.5, S.g + 8.8);
  cb.mass(paintMat('#cfcac0', 0.95, 0), ring, S.g + 8.8, S.g + 8.83, false);
  // ---- José Barão 28 (west front, s from the north) ----
  const slate = { c: '#5f7087', w: 0.2 };
  const h28 = house(cb, {
    a: [12.2, -115.2], b: [13.4, -110.5], ring: [[12.2, -115.2], [13.4, -110.5], [18.6, -111.8], [18.3, -113.2], [21.0, -113.9], [20.1, -117.2], [19.7, -117.1]],
    eave: 4.2, wall: W, plinth: { y: 0.5, c: '#5f7087' }, roof: false,
    bands: [{ y0: 0, y1: 4.2, c: '#5f7087', s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'door2', s: 1.4, w: 1.1, y0: 0.05, h: 2.9, col: '#6a4024', fill: 'glass', cols: 2, rows: 4, frame: slate },
      { kind: 'win', s: 3.5, w: 0.85, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: slate },
    ],
  });
  rangeRoof(cb, h28.F, h28.L, 6.0, h28.g + 4.2, 1.4, 0.35, '#b5654a');
}

const mod: RefModule = { name: 'casa-paquita', ids: [282035234, 374248837, 374248838, 374248839, 286401641], build };
export default mod;

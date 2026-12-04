// Round the corner of Rua Dr. Sousa Martins and Rua Conselheiro Frederico Ramirez, from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Frederico Ramirez 38 (OSM 281794232) and 36 (374262493), south fronts (s from the west), the same range as 30 - 34:
//    white ground floor with wide dark-grey surrounds and plinth, an ochre first floor: the glazed grey door "38", a long
//    high window in its brown frame, the black carved double door "36", a small window; white-framed windows upstairs.
//  - Sousa Martins 105 (281794235), east front (s from the south): brown-and-white chequered tiles under a red-brown band,
//    a dark marble plinth: the window behind white louvres, the glazed grey door.
//  - Sousa Martins 107 (281794236): ochre panels ruled with white lines over an orange tile skirting: the window, the
//    white door "107" with its glazed light; white upstairs with ochre marks and a small balcony on brackets.
//  - Sousa Martins 109 (281794237): white over a brown plinth under a scalloped eave: the stained-glass window and the
//    brown door in stone frames, the azulejo name plaque, the brown louvred window.
//  - Frederico Ramirez 107 (281357995), north front (s from the east): white, two storeys, a grey plinth: the magenta
//    door in its stone frame, the dark glazed door in a grey frame, an AC unit; windows upstairs.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f4f3ee'), dk = { c: '#5c6164', w: 0.26 }, stone = { c: '#d8cfba', w: 0.14, stone: true };
  const range = { eave: 7.4, wall: mats.plaster('#ecc56a'), base: { y: 3.2, m: W }, plinth: { y: 0.55, c: '#5c6164' }, bands: [{ y0: 3.05, y1: 3.3, c: '#5c6164', p: 0.04 }] };
  const upW = (s: number) => ({ kind: 'win' as const, s, w: 0.8, y0: 4.2, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f3f2ee', w: 0.12, sill: true } });
  // ---- Frederico Ramirez 38 and 36 ----
  house(cb, {
    a: [-107.1, -66.4], b: [-100.9, -68.0], ring: [[-107.1, -66.4], [-100.9, -68.0], [-102.3, -73.3], [-102.5, -74.0], [-103.2, -73.8], [-108.8, -72.4]], ...range,
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.4, col: '#b9bdbe', fill: 'glass', cols: 2, rows: 4, frame: dk },
      { kind: 'win', s: 4.8, w: 1.7, y0: 1.65, h: 0.45, col: '#6b4a32', fill: 'glass', cols: 3, rows: 1, frame: { c: '#6b4a32', w: 0.06 } },
      upW(2.0), upW(4.8),
    ],
  });
  house(cb, {
    a: [-100.9, -68.0], b: [-96.6, -69.2], ring: [[-100.9, -68.0], [-96.6, -69.2], [-98.0, -74.5], [-102.3, -73.3]], ...range,
    openings: [
      { kind: 'door2', s: 1.6, w: 1.1, y0: 0.05, h: 2.5, col: '#1f1c1a', fill: 'iron', frame: dk },
      { kind: 'win', s: 3.5, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', cols: 1, rows: 2, frame: dk },
      upW(1.6), upW(3.5),
    ],
  });
  // ---- Sousa Martins 105: chequered tiles ----
  const cheq = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#8a5a44' : '#e9e1d6'; x.fillRect(i * 16, j * 16, 16, 16); } })) });
  cb.b.setUV(cheq, 0.4);
  house(cb, {
    a: [-86.5, -77.5], b: [-88.1, -83.2], ring: [[-86.5, -77.5], [-88.1, -83.2], [-92.6, -82.0], [-91.1, -76.3]],
    eave: 3.3, parapet: 3.8, wall: cheq, plinth: { y: 0.6, c: '#6e7275', stone: true }, bands: [{ y0: 3.0, y1: 3.8, c: '#a5553f', p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.15, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#ecebe6', w: 0.08, sill: true } },
      { kind: 'door', s: 4.3, w: 0.7, y0: 0.05, h: 2.3, col: '#b9bdbe', fill: 'glass', cols: 1, rows: 3, frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  // ---- Sousa Martins 107: ochre panels ruled white ----
  const ruled = new THREE.MeshStandardMaterial({ roughness: 0.7, map: rep(textTex(32, 64, (x) => { x.fillStyle = '#eaa63a'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 32, 3); x.fillRect(0, 32, 32, 3); })) });
  cb.b.setUV(ruled, 0.7);
  const h107 = house(cb, {
    a: [-88.1, -83.2], b: [-89.5, -88.4], ring: [[-88.1, -83.2], [-89.5, -88.4], [-93.7, -87.3], [-101.2, -85.2], [-99.8, -80.2], [-95.9, -81.2], [-96.7, -84.2], [-94.7, -84.7], [-93.9, -81.7], [-92.6, -82.0]],
    eave: 6.0, parapet: 6.6, wall: W, base: { y: 2.7, m: ruled, uv: 0.7 }, plinth: { y: 0.6, c: '#e48f2e' },
    openings: [
      { kind: 'win', s: 1.5, w: 1.2, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 1, frame: { c: '#f3f2ec', w: 0.1, sill: true } },
      { kind: 'door', s: 4.0, w: 0.9, y0: 0.05, h: 2.45, col: '#f3f3ef', fill: 'panels', frame: { c: '#f3f2ec', w: 0.12 } },
      { kind: 'french', s: 1.5, w: 0.9, y0: 3.4, h: 2.0, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#e2a03b', w: 0.08 } },
      { kind: 'win', s: 4.0, w: 0.7, y0: 3.9, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { c: '#e2a03b', w: 0.08 } },
    ],
  });
  cb.box(paintMat('#2f3a42', 0.15, 0.4), h107.F, 3.75, 4.25, -0.21, -0.2, h107.g + 1.5, h107.g + 2.1);
  cb.box(paintMat('#f3f2ec', 0.7, 0), h107.F, 0.9, 2.1, 0, 0.5, h107.g + 3.25, h107.g + 3.4);
  for (const s of [1.0, 2.0]) cb.box(paintMat('#f3f2ec', 0.7, 0), h107.F, s - 0.06, s + 0.06, 0, 0.4, h107.g + 2.95, h107.g + 3.25);
  for (const [s, y] of [[0.4, 5.6], [2.8, 5.6], [5.0, 5.6], [2.8, 3.6]] as const) cb.box(paintMat('#e2a03b', 0.7, 0), h107.F, s - 0.05, s + 0.05, -0.01, 0.02, h107.g + y, h107.g + y + 0.3);
  // ---- Sousa Martins 109 ----
  const h109 = house(cb, {
    a: [-89.5, -88.4], b: [-90.8, -93.2], ring: [[-89.5, -88.4], [-90.8, -93.2], [-95.0, -92.1], [-93.7, -87.3]],
    eave: 3.5, parapet: 3.9, wall: W, plinth: { y: 0.55, c: '#8a7364' }, cornice: '#ece8dd',
    openings: [
      { kind: 'win', s: 1.1, w: 0.9, y0: 0.9, h: 1.4, col: '#3f6b4f', cols: 2, rows: 3, frame: { ...stone, w: 0.2, sill: true } },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.35, col: '#4a3122', fill: 'panels', frame: stone },
      { kind: 'win', s: 4.5, w: 0.65, y0: 1.0, h: 1.2, col: '#5a3826', fill: 'louvres', frame: { c: '#ecebe6', w: 0.08 } },
    ],
  });
  cb.plane(textTex(96, 64, (x) => { x.fillStyle = '#f3efe4'; x.fillRect(0, 0, 96, 64); x.strokeStyle = '#2f5a9a'; x.lineWidth = 3; x.strokeRect(3, 3, 90, 58); x.fillStyle = '#2f5a9a'; x.font = 'italic 13px serif'; x.fillText('Casa de', 22, 28); x.fillText('Saudade', 20, 46); }), h109.F, 2.2, 0.02, h109.g + 1.7, 0.45, 0.32);
  // ---- Frederico Ramirez 107 (north front, s from the east) ----
  const h7 = house(cb, {
    a: [-112.8, -56.6], b: [-121.7, -54.1], ring: [[-112.8, -56.6], [-121.7, -54.1], [-119.9, -47.9], [-111.0, -50.4]],
    eave: 7.6, wall: W, plinth: { y: 0.4, c: '#a9adae' }, bands: [{ y0: 3.3, y1: 3.45, c: '#e3e1da', p: 0.05 }],
    openings: [
      { kind: 'door', s: 4.5, w: 0.9, y0: 0.05, h: 2.3, col: '#a3205a', fill: 'panels', frame: { ...stone, w: 0.2 } },
      { kind: 'door', s: 7.0, w: 1.0, y0: 0.05, h: 2.5, col: '#2b3133', fill: 'glass', cols: 2, rows: 3, frame: { c: '#8f9496', w: 0.26 } },
      ...[4.5, 7.0].map((s) => ({ kind: 'win' as const, s, w: 0.8, y0: 4.4, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { c: '#e3e1da', w: 0.14, sill: true } })),
    ],
  });
  cb.box(paintMat('#efefec', 0.5, 0.1), h7.F, 7.7, 8.4, 0, 0.28, h7.g + 2.55, h7.g + 3.05);
}

const mod: RefModule = { name: 'sousamartins-105-fr36', ids: [281794232, 374262493, 281794235, 281794236, 281794237, 281357995], build };
export default mod;

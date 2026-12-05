// Avenida Município de Playa 1-25, the west side from the Rotunda do Encalhe north (s from the south on every front),
// from Ricardo's drive video IMG_8671 (3:30-4:00) and Diogo's photos (Street View 2026-05), on the align.json fronts:
//  - nº 1 (374420905, with its stair cores 1-A/B/C): the corner block on the roundabout: four storeys, white with
//    yellow stair bands and yellow-fronted balconies; the ground floor clad in beige stone: Valores (green, on the
//    roundabout front), the gold-buying / exchange shop (was Móveis), King Kebab, the kebab café with its red awning.
//  - nº 3 / 5: the coral one-storey shop (white trim, a terrace of white parasols).
//  - nº 7 / 9: Real Pão: white, two storeys, the glazed balcony over the black awning, a tiled-roof room on top.
//  - nº 11: the white house with the tiled attic and the cream house with the green door.
//  - nº 13: the blue azulejo house and the brown chequer-tiled house.
//  - nº 15: four storeys, white: the garage door, the entrance with its yellow band, white-railed balconies.
//  - nº 17 / 19 (with 17-A/B, 19-A/B): "Edifício Arcadas": four storeys over an arcade of blue-tiled square piers with
//    segmental arches, the shops set back behind a railed terrace (Flor do Mar, the barber's), blue window surrounds.
//  - nº 21: the old whitewashed wall with the green iron gates, a tin-roofed shed behind.
//  - nº 23: the low white house banded and framed in green, the tiled roof.
//  - nº 25: the ochre house with the arched door and the brown gate; nº 25-A beyond it, white framed in green.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';

const sign = (cb: CB, F: Parameters<CB['plane']>[1], s: number, y: number, w: number, h: number, bg: string, fg: string, text: string, font = 'bold 30px sans-serif', o = 0.08) =>
  cb.plane(textTex(Math.round(64 * w / h), 64, (x) => {
    const W = Math.round(64 * w / h);
    x.fillStyle = bg; x.fillRect(0, 0, W, 64); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, 34);
  }), F, s, o, y, w, h);

/** Windows (roller shutter half down) on each upper floor at the given s, and a balcony with a French door where asked. */
function uppers(floors: number[], cols: { s: number; w?: number; balc?: boolean }[], col = '#f4f4f0', shut = 0.35): Opening[] {
  const out: Opening[] = [];
  for (const y of floors) for (const c of cols) {
    out.push(c.balc
      ? { kind: 'french', s: c.s, w: c.w ?? 1.5, y0: y + 0.02, h: 2.15, col, fill: 'glass', cols: 2, rows: 1, shutter: 0.3, frame: 'none' }
      : { kind: 'win', s: c.s, w: c.w ?? 1.2, y0: y + 0.9, h: 1.2, col, fill: 'glass', cols: 2, rows: 1, shutter: shut, frame: { c: '#e8e6e0', w: 0.06, sill: true } });
  }
  return out;
}

const PIERS = [0.3, 3.9, 7.5, 11.1, 14.7, 18.3, 21.9, 25.5, 29.1, 32.7, 35.6];

function build(cb: CB) {
  const W = mats.plaster('#f5f5f1'), yellow = '#efc85e', stone = mats.stone('#d9ccb4');
  const fl = [3.4, 6.3, 9.2];   // upper floor levels over the shops

  // ---- nº 1: the corner block (east front on the avenue, south front on the roundabout) ----
  const ring1: [number, number][] = [[-822.9, 190.9], [-829.9, 166.2], [-819.9, 163.2], [-815.0, 183.9], [-813.9, 188.4]];
  const e1 = house(cb, {
    a: [-813.9, 188.4], b: [-819.9, 163.2], ring: [[-813.9, 188.4], [-819.9, 163.2], [-829.9, 166.2], [-822.9, 190.9]],
    eave: 12.2, parapet: 12.8, wall: W, base: { y: 3.3, m: stone }, cornice: '#ecebe6',
    bands: [
      { y0: 3.3, y1: 12.8, c: yellow, s0: 5.2, s1: 7.4, p: 0.03 }, { y0: 3.3, y1: 12.8, c: yellow, s0: 15.6, s1: 17.8, p: 0.03 },
      { y0: 3.25, y1: 3.4, c: '#e9e3d6', p: 0.06 },
    ],
    openings: [
      ...[2.6, 9.6, 13.0, 20.6, 23.6].map((s): Opening => ({ kind: 'win', s, w: 2.6, y0: 0.15, h: 2.6, col: '#5d6166', fill: 'glass', cols: 2, rows: 1, frame: 'none' })),
      ...[6.3, 16.7].map((s): Opening => ({ kind: 'door2', s, w: 1.4, y0: 0.05, h: 2.5, col: '#7a7e82', fill: 'glass', cols: 2, rows: 1, frame: 'none' })),
      ...uppers(fl, [{ s: 2.2, balc: true }, { s: 4.3 }, { s: 6.3, w: 0.8 }, { s: 9.2, balc: true }, { s: 11.6 }, { s: 13.8, balc: true }, { s: 16.7, w: 0.8 }, { s: 19.8, balc: true }, { s: 22.4 }, { s: 24.6, w: 1.0 }]),
    ],
    balconies: fl.flatMap((y): Balcony[] => [1.2, 8.2, 12.8, 18.8].map((s0) => ({ s0, s1: s0 + 2.1, y, d: 0.9, front: yellow, solid: 0.55, rail: '#d9d9d4' }))),
  });
  // the gold-buying and exchange shop (Street View 2026-05; the furniture shop of the 2019 video is gone)
  sign(cb, e1.F, 2.6, e1.g + 2.95, 2.6, 0.5, '#e8d81f', '#2b8a2e', 'COMPRAMOS OURO');
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#5fbf2a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.textAlign = 'center'; x.fillText('CÂMBIOS', 64, 40); x.fillText('EXCHANGE', 64, 60); x.fillStyle = '#ffd400'; x.fillRect(14, 78, 100, 26); x.fillStyle = '#111'; x.font = 'bold 14px sans-serif'; x.fillText('Western Union', 64, 96); }), e1.F, 2.0, 0.07, e1.g + 1.4, 1.1, 1.1);
  sign(cb, e1.F, 9.6, e1.g + 2.95, 2.6, 0.5, '#1c1c1c', '#ffcf2e', 'KING KEBAB');
  sign(cb, e1.F, 20.6, e1.g + 2.95, 2.6, 0.5, '#f3efe6', '#a51e1e', 'KEBAB · CAFÉ');
  cb.box(paintMat('#b3261e', 0.7, 0), e1.F, 19.2, 22.0, 0.05, 1.3, e1.g + 2.55, e1.g + 2.65);   // the café's awning
  const s1 = house(cb, {
    a: [-822.9, 190.9], b: [-813.9, 188.4], ring: ring1, mass: false,
    eave: 12.2, parapet: 12.8, wall: W, base: { y: 3.3, m: stone }, cornice: '#ecebe6',
    bands: [{ y0: 3.25, y1: 3.4, c: '#e9e3d6', p: 0.06 }],
    openings: [
      { kind: 'win', s: 4.6, w: 5.4, y0: 0.2, h: 2.4, col: '#4c5257', fill: 'glass', cols: 3, rows: 1, frame: 'none' },
      ...uppers(fl, [{ s: 2.0 }, { s: 4.6, balc: true }, { s: 7.3 }]),
    ],
    balconies: fl.map((y): Balcony => ({ s0: 3.4, s1: 5.9, y, d: 0.9, front: '#f5f5f1', rail: '#d9d9d4', solid: 0.15 })),
  });
  cb.plane(textTex(512, 160, (x) => {
    x.fillStyle = '#9ccc2a'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#ffffff'; x.font = 'bold 54px sans-serif'; x.fillText('Valores', 16, 68);
    x.font = 'bold 30px sans-serif'; x.fillText('COMPRAMOS OURO', 236, 64); x.fillStyle = '#f2c500'; x.fillRect(0, 100, 512, 60);
    x.fillStyle = '#1c1c1c'; x.font = 'bold 30px sans-serif'; x.fillText('Western Union · Money Transfer', 20, 140);
  }), s1.F, 4.6, 0.08, s1.g + 2.0, 5.6, 1.75);

  // ---- nº 3 / 5: the coral shop ----
  const c3 = house(cb, {
    a: [-819.9, 163.2], b: [-822.8, 156.1], ring: [[-819.9, 163.2], [-822.8, 156.1], [-831.4, 159.2], [-830.2, 162.3], [-829.0, 165.9]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#e7745f'), plinth: { y: 0.35, c: '#f2f0ea' }, cornice: '#f2f0ea',
    openings: [
      { kind: 'door2', s: 2.2, w: 1.6, y0: 0.05, h: 2.4, col: '#f2f0ea', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f2f0ea', w: 0.12 } },
      { kind: 'win', s: 5.4, w: 1.6, y0: 0.9, h: 1.5, col: '#f2f0ea', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f2f0ea', w: 0.12, sill: true } },
    ],
  });
  for (const s of [1.6, 4.6]) {   // the parasols of its terrace
    cb.cyl(paintMat('#dcdcd8', 0.4, 0.4), c3.F, s, 2.2, 0.03, 0.03, c3.g, c3.g + 2.3, 6);
    cb.cyl(paintMat('#f4f2ec', 0.9, 0), c3.F, s, 2.2, 1.3, 0.05, c3.g + 2.1, c3.g + 2.55, 10);
  }

  // ---- nº 7 / 9: Real Pão ----
  const r7 = house(cb, {
    a: [-822.8, 156.1], b: [-824.2, 152.8], ring: [[-822.8, 156.1], [-824.2, 152.8], [-833.1, 156.0], [-831.4, 159.2]],
    eave: 6.4, parapet: 6.8, wall: W, plinth: { y: 0.3, c: '#d8d4cb' },
    openings: [
      { kind: 'win', s: 1.0, w: 1.5, y0: 0.15, h: 2.4, col: '#2b2b2b', fill: 'glass', cols: 1, rows: 1, frame: 'none' },
      { kind: 'door', s: 2.7, w: 1.0, y0: 0.05, h: 2.3, col: '#2b2b2b', fill: 'glass', frame: 'none' },
      { kind: 'french', s: 1.8, w: 2.6, y0: 3.3, h: 2.2, col: '#f0f0ec', fill: 'glass', cols: 3, rows: 1, frame: 'none' },
    ],
    balconies: [{ s0: 0.1, s1: 3.5, y: 3.2, d: 1.1, glass: true, rail: '#cfd4d6' }],
  });
  cb.box(paintMat('#1d1d1d', 0.6, 0), r7.F, 0, 3.6, 0.05, 1.4, r7.g + 2.55, r7.g + 2.7);
  sign(cb, r7.F, 1.8, r7.g + 2.95, 2.4, 0.4, '#1d1d1d', '#f3e4c0', 'Real Pão', 'italic bold 34px serif');

  // ---- nº 11: white house with the tiled attic | cream house with the green door ----
  const h11 = house(cb, {
    a: [-825.1, 150.4], b: [-828.0, 143.4], ring: [[-825.1, 150.4], [-828.0, 143.4], [-837.4, 147.0], [-834.7, 153.9]],
    eave: 6.2, wall: W, plinth: { y: 0.4, c: '#dedbd3' },
    bands: [{ y0: 0, y1: 6.2, c: '#efe3c6', s0: 4.5, s1: 7.6, p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.2, y0: 0.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.3, frame: 'none' },
      { kind: 'door', s: 3.1, w: 1.0, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'panels', frame: 'none' },
      { kind: 'french', s: 2.2, w: 1.4, y0: 3.15, h: 2.1, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.3, frame: 'none' },
      { kind: 'win', s: 5.3, w: 1.1, y0: 0.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.5, frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'door', s: 6.8, w: 0.9, y0: 0.05, h: 2.2, col: '#2f6b45', fill: 'panels', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'french', s: 6.0, w: 1.3, y0: 3.15, h: 2.1, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: { c: '#f4f4f0', w: 0.1 } },
    ],
    balconies: [{ s0: 1.2, s1: 3.4, y: 3.1, d: 0.8, glass: true, rail: '#cfd4d6' }, { s0: 5.0, s1: 7.1, y: 3.1, d: 0.6, rail: '#2b2b2b' }],
  });
  // the tiled attic room over the white house, its railed window
  cb.box(W, h11.F, 0.4, 4.2, -3.5, -0.8, h11.g + 6.2, h11.g + 8.4);
  cb.box(paintMat('#b4532f', 0.85, 0), h11.F, 0.2, 4.4, -3.7, -0.5, h11.g + 8.4, h11.g + 8.6);

  // ---- nº 13: blue azulejo house | brown chequer house ----
  const h13 = house(cb, {
    a: [-828.0, 143.4], b: [-833.0, 131.0], ring: [[-828.0, 143.4], [-833.0, 131.0], [-844.8, 135.5], [-840.0, 148.0], [-837.4, 147.0]],
    eave: 6.2, wall: mats.azulejo('#6f86b8', '#dfe6f2'), plinth: { y: 0.45, c: '#e8e6e0' },
    bands: [{ y0: 0, y1: 6.2, c: '#a65b33', s0: 6.4, s1: 13.4, p: 0.015, mat: chequer() }, { y0: 3.0, y1: 3.25, c: '#efe3c6', s0: 6.4, s1: 13.4, p: 0.1 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'door', s: 3.4, w: 0.95, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'panels', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'door', s: 4.9, w: 0.95, y0: 0.05, h: 2.2, col: '#3a3a3a', fill: 'glass', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'win', s: 2.0, w: 1.1, y0: 4.0, h: 1.2, col: '#7a4a2a', fill: 'louvres', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'win', s: 4.4, w: 1.1, y0: 4.0, h: 1.2, col: '#7a4a2a', fill: 'louvres', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'door', s: 7.4, w: 0.95, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'glass', frame: { c: '#f4f4f0', w: 0.08 } },
      { kind: 'win', s: 10.4, w: 1.6, y0: 0.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.6, frame: 'none' },
      { kind: 'win', s: 8.2, w: 1.6, y0: 3.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.6, frame: 'none' },
      { kind: 'win', s: 11.6, w: 1.6, y0: 3.9, h: 1.3, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.6, frame: 'none' },
    ],
  });
  for (let s = 0.2; s < 6.2; s += 0.6) cb.box(paintMat('#2b2b2b', 0.5, 0.3), h13.F, s, s + 0.03, -0.05, 0.02, h13.g + 6.2, h13.g + 6.75);   // the railing round the roof

  // ---- nº 15: white, four storeys, garage door and the entrance with its yellow band ----
  const h15 = house(cb, {
    a: [-833.0, 131.0], b: [-836.8, 121.6], ring: [[-833.0, 131.0], [-836.8, 121.6], [-852.5, 127.2], [-844.8, 135.5]],
    eave: 12.0, parapet: 12.5, wall: W, plinth: { y: 0.3, c: '#d8d4cb' },
    bands: [{ y0: 0, y1: 12.5, c: yellow, s0: 4.0, s1: 5.6, p: 0.03 }, { y0: 0, y1: 3.0, c: '#f5edb9', s0: 5.6, s1: 7.4, p: 0.02 }],
    openings: [
      { kind: 'win', s: 2.0, w: 2.6, y0: 0.05, h: 2.4, col: '#e7e7e2', fill: 'alu', frame: 'none', shutter: 1 },
      { kind: 'door', s: 6.5, w: 1.1, y0: 0.05, h: 2.3, col: '#eeeeea', fill: 'glass', frame: { c: '#e2ddc9', w: 0.1 } },
      { kind: 'win', s: 8.8, w: 1.6, y0: 0.4, h: 1.4, col: '#e7e7e2', fill: 'alu', frame: 'none', shutter: 1 },
      ...uppers([3.0, 5.9, 8.8], [{ s: 1.8, balc: true }, { s: 4.8, w: 0.7 }, { s: 7.6, balc: true }, { s: 9.3, w: 0.9 }]),
    ],
    balconies: [3.0, 5.9, 8.8].flatMap((y): Balcony[] => [{ s0: 0.4, s1: 3.3, y, d: 1.0, rail: '#e9e9e4' }, { s0: 6.2, s1: 9.0, y, d: 1.0, rail: '#e9e9e4' }]),
  });
  void h15;

  // ---- nº 17 / 19: Edifício Arcadas ----
  const ar = house(cb, {
    a: [-836.8, 121.6], b: [-850.3, 88.4], ring: [[-836.8, 121.6], [-850.3, 88.4], [-850.8, 87.2], [-865.3, 92.7], [-866.9, 93.4], [-859.4, 112.3], [-853.0, 127.5], [-852.5, 127.2]],
    eave: 13.0, parapet: 13.6, wall: W, cornice: '#e9e8e3', plinth: { y: 0.9, c: '#e7e6e1' },
    bands: [{ y0: 3.55, y1: 3.75, c: '#8f949a', p: 0.25 }],
    openings: [
      // the arcade: a segmental arch between each pair of piers, the shop fronts 2.4 m back
      ...PIERS.slice(1).map((p, k): Opening => ({ kind: 'win', s: (PIERS[k] + p) / 2, w: p - PIERS[k] - 0.6, y0: 0.9, h: 2.45, arch: 0.4, col: '#3b4046', fill: 'glass', cols: 3, rows: 1, frame: 'none', depth: 2.4 })),
      ...uppers([3.9, 6.8, 9.7], [1.4, 4.2, 7.0, 10.6, 13.4, 16.2, 19.0, 21.8, 25.4, 28.2, 31.0, 33.8].map((s, i) => ({ s, balc: i % 3 === 1, w: i % 3 === 1 ? 1.6 : 1.1 })), '#f4f4f0', 0.45),
    ],
    balconies: [3.9, 6.8, 9.7].flatMap((y): Balcony[] => [3.2, 12.4, 18.0, 27.2].map((s0) => ({ s0, s1: s0 + 2.0, y, d: 0.85, rail: '#9aa0a6' }))),
  });
  const pier = mats.tiles('#39404f', 0.05), grey = paintMat('#d4d6d8', 0.7, 0);
  // the piers (dark tiles) running back to the shop fronts, the arcade ceiling, its floor
  for (const s of PIERS) cb.box(pier, ar.F, s - 0.3, s + 0.3, -2.4, 0.04, ar.g + 0.9, ar.g + 3.4);
  cb.box(W, ar.F, PIERS[0], PIERS[PIERS.length - 1], -2.4, -0.05, ar.g + 3.35, ar.g + 3.6);
  cb.box(paintMat('#c9c3b8', 0.8, 0), ar.F, PIERS[0], PIERS[PIERS.length - 1], -2.4, 0, ar.g + 0.82, ar.g + 0.9);
  for (let s = 0.6; s < 35.4; s += 0.9) cb.box(paintMat('#5a5e63', 0.5, 0.4), ar.F, s, s + 0.03, -0.12, -0.09, ar.g + 0.9, ar.g + 1.85);
  cb.box(paintMat('#5a5e63', 0.5, 0.4), ar.F, 0.3, 35.6, -0.14, -0.07, ar.g + 1.82, ar.g + 1.88);
  for (const s of [6.0, 22.0]) for (let k = 0; k < 4; k++) cb.box(grey, ar.F, s, s + 1.8, 0.45 + k * 0.28, 0.73 + k * 0.28, ar.g + 0.9 - k * 0.22 - 0.22, ar.g + 0.9 - k * 0.22);   // steps
  sign(cb, ar.F, 13.0, ar.g + 3.12, 2.6, 0.32, '#f3f3f0', '#1a1a1a', 'ATELIER HAIR FUSION', 'bold 26px sans-serif', -2.3);
  sign(cb, ar.F, 19.6, ar.g + 3.12, 2.4, 0.32, '#f3f3f0', '#c62020', 'FLOR DO MAR', 'bold 30px sans-serif', -2.3);
  sign(cb, ar.F, 26.0, ar.g + 3.12, 2.6, 0.32, '#2b2b2b', '#eeeeea', 'EDIFÍCIO ARCADAS', 'bold 26px sans-serif', -2.3);

  // ---- nº 21: the whitewashed wall, green iron gates, a shed behind ----
  const h21 = house(cb, {
    a: [-850.8, 87.2], b: [-857.6, 71.9], ring: [[-850.8, 87.2], [-857.6, 71.9], [-872.0, 78.2], [-877.5, 85.6], [-869.1, 83.7], [-865.3, 92.7]],
    eave: 2.3, wall: mats.weathered('#ecebe4'), roof: false,
    openings: [
      { kind: 'door2', s: 3.0, w: 3.4, y0: 0.0, h: 2.1, col: '#2f6a46', fill: 'iron', frame: 'none' },
      { kind: 'door', s: 13.6, w: 2.8, y0: 0.0, h: 2.1, col: '#2f6a46', fill: 'iron', frame: 'none' },
    ],
  });
  for (const s of [1.1, 4.9, 12.0, 15.2]) cb.box(mats.weathered('#e6e4dc'), h21.F, s - 0.25, s + 0.25, -0.05, 0.25, h21.g, h21.g + 2.55);
  cb.box(paintMat('#a7714a', 0.9, 0.1), h21.F, 5.5, 12.5, -6.0, -0.3, h21.g + 2.6, h21.g + 2.75);   // the corrugated shed roof

  // ---- nº 23: white, banded and framed in green ----
  const green = '#2f6b45';
  const h23 = house(cb, {
    a: [-857.6, 71.9], b: [-861.0, 64.0], ring: [[-857.6, 71.9], [-861.0, 64.0], [-875.8, 70.4], [-872.0, 78.2]],
    eave: 3.3, wall: W, roof: false, plinth: { y: 0.55, c: green },
    bands: [{ y0: 3.1, y1: 3.3, c: green, p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.1, y0: 0.95, h: 1.25, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, frame: { c: green, w: 0.18 } },
      { kind: 'door', s: 4.3, w: 0.95, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'panels', frame: { c: green, w: 0.18 } },
      { kind: 'win', s: 6.9, w: 1.1, y0: 0.95, h: 1.25, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, frame: { c: green, w: 0.18 } },
    ],
  });
  cb.box(paintMat('#b4532f', 0.85, 0), h23.F, -0.1, h23.L + 0.1, -2.6, 0.35, h23.g + 3.3, h23.g + 3.55);   // the tiled eave

  // ---- nº 25: the ochre house with the arched door and the gate; 25-A white framed in green ----
  const h25 = house(cb, {
    a: [-861.0, 64.0], b: [-866.5, 54.3], ring: [[-861.0, 64.0], [-866.5, 54.3], [-880.4, 60.2], [-875.8, 70.4]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#e9c98a'), roof: false, base: { y: 0.6, m: mats.stone('#d8d8d6') },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.6, y0: 0.0, h: 1.9, col: '#6b4a37', fill: 'iron', frame: 'none' },
      { kind: 'door', s: 4.3, w: 1.0, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'iron', frame: { c: '#e9c98a', w: 0.1 }, arch: 0.45 },
      { kind: 'win', s: 7.6, w: 1.7, y0: 1.0, h: 1.1, col: '#f4f4f0', fill: 'alu', shutter: 1, frame: { c: '#f4f4f0', w: 0.06 } },
    ],
  });
  for (const s of [0.4, 3.2]) cb.box(mats.plaster('#e9c98a'), h25.F, s - 0.3, s + 0.3, 0, 0.1, h25.g, h25.g + 2.1);
}

/** The brown chequer of nº 13's tiles. */
let chq: THREE.Material | null = null;
function chequer(): THREE.Material {
  if (!chq) {
    const t = textTex(64, 64, (x) => {
      x.fillStyle = '#c8774a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#8c4a2c';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
    chq = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  }
  return chq;
}

const mod: RefModule = {
  name: 'rota-playa-1-25',
  ids: [374420905, 374420906, 374420907, 374420908, 374420909, 374420910, 374420911, 374420913, 374420914, 374420915, 374420916, 374420921, 374420922, 374420917, 374420923, 374420924, 374420918, 374420919, 374420920],
  build,
};
export default mod;

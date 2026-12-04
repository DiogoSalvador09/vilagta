// Around the corner of Rua Dr. Sousa Martins, Rua Almirante Cândido dos Reis and Rua Conselheiro Frederico Ramirez,
// from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Sousa Martins 103 (OSM 279812468), north front: cream, three storeys over a marble plinth: four columns of
//    windows with roller shutters, green panels between the floors.
//  - Frederico Ramirez 33 (374262491) and Cândido dos Reis 124 (279812467), north fronts: white over a dark grey
//    rusticated plinth, stone-framed windows: the red-brown grille door, the white door under a solid balcony box with
//    slots in its parapet, two sliding windows; windows upstairs.
//  - Frederico Ramirez 30 - 34 (281794234), south front: white ground floor with wide dark-grey surrounds, a grey band,
//    an ochre first floor: a dark door, a small window, the carved double door "34" with its grilles, the brown door
//    "32", the white door "30"; white-framed windows upstairs.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f5f2e8'), stone = { c: '#d8cfba', w: 0.14, stone: true };
  // ---- Sousa Martins 103 (s from the east) ----
  const cols = [1.2, 4.3, 7.5, 10.7];
  const h103 = house(cb, {
    a: [-82.9, -65.1], b: [-94.3, -62.0], ring: [[-82.9, -65.1], [-94.3, -62.0], [-93.1, -57.5], [-91.4, -57.9], [-90.8, -55.3], [-81.0, -57.9]],
    eave: 8.0, wall: W, plinth: { y: 0.8, c: '#e3dccc', stone: true },
    openings: cols.flatMap((s) => [1.0, 3.7, 6.3].map((y0): Opening => ({ kind: 'win', s, w: 0.85, y0, h: 1.15, col: '#efefea', frame: { c: '#f2f1ec', w: 0.1, sill: true }, shutter: 0.8 }))),
  });
  for (const s of cols) for (const [y0, y1] of [[2.35, 3.55], [4.95, 6.15], [7.55, 8.0]] as const) cb.box(mats.plaster('#6f9a57'), h103.F, s - 0.55, s + 0.55, -0.01, 0.02, h103.g + y0, h103.g + y1);
  // ---- Frederico Ramirez 33 and Cândido dos Reis 124 (s from the east) ----
  const rust = { y: 0.75, c: '#5d6062', stone: true };
  const h33 = house(cb, {
    a: [-94.3, -62.0], b: [-97.0, -61.3], ring: [[-94.3, -62.0], [-97.0, -61.3], [-95.0, -53.8], [-91.2, -54.8], [-91.3, -55.2], [-90.8, -55.3], [-91.4, -57.9], [-93.1, -57.5]],
    eave: 6.3, wall: mats.plaster('#f4f3ee'), plinth: rust,
    openings: [{ kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: '#7a2f24', fill: 'iron', frame: stone }],
  });
  const h124 = house(cb, {
    a: [-97.0, -61.3], b: [-105.2, -58.1], ring: [[-97.0, -61.3], [-105.2, -58.1], [-102.5, -48.3], [-91.7, -51.1], [-90.3, -51.5], [-91.0, -54.3], [-91.2, -54.8], [-95.0, -53.8]],
    eave: 6.3, wall: mats.plaster('#f4f3ee'), plinth: rust,
    openings: [
      { kind: 'door', s: 0.9, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.3, w: 1.0, y0: 0.95, h: 1.25, col: '#efefea', cols: 2, rows: 1, frame: { ...stone, sill: true } },
      { kind: 'win', s: 6.5, w: 1.0, y0: 0.95, h: 1.25, col: '#efefea', cols: 2, rows: 1, frame: { ...stone, sill: true } },
      { kind: 'win', s: 3.3, w: 0.9, y0: 3.9, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { ...stone, sill: true } },
      { kind: 'win', s: 6.5, w: 0.9, y0: 3.9, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { ...stone, sill: true } },
    ],
  });
  // the solid balcony box spanning the two doors, the slots in its parapet
  for (const [F, g, s0, s1] of [[h33.F, h33.g, 0.0, h33.L], [h124.F, h124.g, 0, 1.8]] as const) {
    cb.box(mats.plaster('#f4f3ee'), F, s0, s1, 0, 0.9, g + 2.9, g + 3.15);
    cb.box(mats.plaster('#f4f3ee'), F, s0, s1, 0.75, 0.9, g + 3.15, g + 4.05);
    for (let s = s0 + 0.3; s < s1 - 0.1; s += 0.6) cb.box(paintMat('#3a3a38', 0.9, 0), F, s, s + 0.25, 0.9, 0.905, g + 3.5, g + 3.7);
  }
  // ---- Frederico Ramirez 30 - 34 (south front, s from the west) ----
  const dk = { c: '#5c6164', w: 0.26 };
  const ups: Opening[] = [2.0, 4.5, 6.6, 9.5].map((s) => ({ kind: 'win', s, w: 0.8, y0: 4.2, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f3f2ee', w: 0.12, sill: true } }));
  house(cb, {
    a: [-96.6, -69.2], b: [-85.7, -72.1], ring: [[-96.6, -69.2], [-85.7, -72.1], [-85.1, -72.2], [-86.5, -77.5], [-91.1, -76.3], [-98.0, -74.5]],
    eave: 7.4, wall: mats.plaster('#ecc56a'), base: { y: 3.2, m: mats.plaster('#f4f3ee') }, plinth: { y: 0.55, c: '#5c6164' },
    bands: [{ y0: 3.05, y1: 3.3, c: '#5c6164', p: 0.04 }],
    openings: [
      { kind: 'door', s: 2.0, w: 0.7, y0: 0.05, h: 2.2, col: '#3a2c24', fill: 'panels', frame: dk },
      { kind: 'win', s: 3.0, w: 0.45, y0: 1.2, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: dk },
      { kind: 'door2', s: 4.5, w: 1.1, y0: 0.05, h: 2.5, col: '#2b221e', fill: 'iron', frame: dk },
      { kind: 'door', s: 6.6, w: 0.85, y0: 0.05, h: 2.35, col: '#5a3a28', fill: 'glass', cols: 1, rows: 2, frame: dk },
      { kind: 'door', s: 9.5, w: 0.85, y0: 0.05, h: 2.35, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 4, frame: dk },
      ...ups,
    ],
  });
}

const mod: RefModule = { name: 'sousamartins-103-fr30', ids: [279812468, 374262491, 279812467, 281794234], build };
export default mod;

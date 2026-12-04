// The west side of Rua Doutor Manuel d'Arriaga between Egas Moniz and Teófilo Braga, and two blocks further south, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. The row of single-storey cottages under tile roofs
// (their roofs come from the aerial photo), each with mustard corner strips and frames:
//  - w377956930, east front (s from the south): the white two-storey: roller windows below, wide two-light windows in a
//    raised panel above, a porch at the north end with its glazed door and dark door under a slab.
//  - w377956932: white over beige tiles and a terracotta band: a roller window and the white door with dark panes.
//  - w377956934: white over a grey band: the pale grey glazed door.
//  - w377956936 (nº 17): orange over dark marble: a roller window and the dark brown double door with iron panes.
//  - w377956937: the cream two-storey behind an iron railing on a marble kerb: a louvred window and the brown door;
//    louvred doors onto a black-railed balcony above.
//  - w377956939: yellow: a roller window and a grille door under arched heads with white surrounds.
//  - w377956941: white with mustard frames: the dark door (nº 16) and a roller window.
//  - w377956928, south front (s from the west): the derelict ochre house with two pale blue pilaster strips and the old
//    door with a grille over a green lower panel, under a stepped parapet (the estate agent's banner is left off).
//  - w376977587, north front (s from the east): white with dark brown bands over the ground floor: louvred windows, the
//    dark door; roller windows and a solid balcony above.
//  - w376064938, west front (s from the north): a white ground floor of roller windows under cream floors: white-railed
//    balconies on the south half, roller windows and an awning on the north half.
//  - w376064939, west front (s from the north): white with thick yellow window frames, green X-railed balconies on
//    yellow slabs.
import * as THREE from 'three';
import { paintMat, tileMat, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import type { Fr } from './kit';

const MU = '#d9a640';   // the mustard strips and frames
const mf = { c: MU, w: 0.12 }, wf = { c: '#f2f2ee', w: 0.07 };

/** Mustard corner strips at both ends of a cottage front, a mustard line under the eave, and the row of roof tiles that
 *  hangs over the front (the rest of the roof is the aerial photo's). */
function strips(cb: CB, F: Fr, L: number, g: number, eave: number, tiles = true) {
  const m = paintMat(MU, 0.85, 0);
  for (const [s0, s1] of [[0, 0.28], [L - 0.28, L]]) cb.box(m, F, s0, s1, -0.01, 0.03, g, g + eave);
  cb.box(m, F, 0, L, -0.01, 0.05, g + eave - 0.22, g + eave);
  if (tiles) cb.geo(tileMat('#c0704a'), new THREE.BoxGeometry(L + 0.1, 0.06, 0.8).rotateX(0.4), F, L / 2, 0.05, g + eave + 0.07);
}

function build(cb: CB) {
  const white = mats.plaster('#f6f5f0');
  const roller = (s: number, y0: number, w = 1.1, h = 1.25, frame: Opening['frame'] = mf): Opening => ({ kind: 'win', s, w, y0, h, col: '#efefea', frame, shutter: 0.75 });

  // ---- w377956930, the white two-storey (east front, s from the south) ----
  const r930: P[] = [[-426.1, 4.4], [-425.8, 5.5], [-429.1, 6.4], [-434.1, 7.6], [-434.4, 6.7], [-435.0, 4.3], [-430.3, 3.2], [-431.1, 0.0], [-435.7, 1.1], [-436.8, -3.1], [-429.0, -4.9], [-423.8, -6.1], [-421.4, 3.3]];
  const h930 = house(cb, {
    a: [-421.4, 3.3], b: [-423.8, -6.1], ring: r930, eave: 6.4, wall: mats.plaster('#eef0f0'), plinth: { y: 0.15, c: '#cfd2d2' },
    openings: [
      roller(1.8, 0.9, 1.3, 1.05, wf), roller(4.0, 0.9, 1.3, 1.05, wf),
      { kind: 'win', s: 1.8, w: 1.6, y0: 3.9, h: 0.95, col: '#f2f2ee', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 4.0, w: 1.6, y0: 3.9, h: 0.95, col: '#f2f2ee', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 7.0, w: 0.85, y0: 0.1, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'door', s: 8.6, w: 0.9, y0: 0.1, h: 2.2, col: '#3a2a22', fill: 'panels', frame: wf },
    ],
  });
  // the raised panel round the upper floor of the main part, the floor line, the porch slab
  const pn = paintMat('#f2f3f3', 0.85, 0);
  cb.box(pn, h930.F, 0.4, 5.6, -0.01, 0.06, h930.g + 3.25, h930.g + 3.4);
  for (const [s0, s1] of [[0.4, 0.55], [5.45, 5.6]]) cb.box(pn, h930.F, s0, s1, -0.01, 0.06, h930.g + 3.4, h930.g + 5.9);
  cb.box(pn, h930.F, 0.4, 5.6, -0.01, 0.06, h930.g + 5.75, h930.g + 5.9);
  cb.box(pn, h930.F, 6.2, 9.7, 0, 1.1, h930.g + 2.5, h930.g + 2.7);

  // ---- the cottages (east fronts, s from the south) ----
  const cot = (a: P, b: P, ring: P[], eave: number, wall: string, base: { y: number; c: string } | null, openings: Opening[], under?: { y: number; c: string }) => {
    const h = house(cb, { a, b, ring, eave, wall: mats.plaster(wall), plinth: base ?? undefined, bands: under ? [{ y0: 0, y1: under.y, c: under.c, p: 0.015 }] : undefined, openings });
    strips(cb, h.F, h.L, h.g, eave);
    return h;
  };
  cot([-424.6, -9.6], [-425.4, -12.8], [[-429.8, -8.3], [-431.0, -8.0], [-431.8, -11.2], [-425.4, -12.8], [-424.6, -9.6]], 3.3, '#f6f5f0', { y: 0.3, c: '#b05a3a' }, [
    roller(1.0, 0.95, 1.0, 1.25),
    { kind: 'door', s: 2.45, w: 0.8, y0: 0.05, h: 2.1, col: '#f2f2ee', fill: 'panels', frame: mf },
  ], { y: 0.9, c: '#e2cfa8' });
  cot([-425.4, -12.8], [-426.1, -16.0], [[-431.8, -11.2], [-433.8, -10.7], [-434.6, -13.8], [-426.1, -16.0], [-425.4, -12.8]], 3.3, '#f6f5f0', { y: 0.45, c: '#7a7e80' }, [
    { kind: 'door', s: 1.9, w: 0.85, y0: 0.05, h: 2.1, col: '#c9ccc9', fill: 'glass', cols: 1, rows: 3, frame: mf },
  ]);
  cot([-426.1, -16.0], [-427.4, -20.7], [[-434.6, -13.8], [-436.0, -13.5], [-437.2, -18.3], [-427.4, -20.7], [-426.1, -16.0]], 3.0, '#e87a3e', { y: 0.45, c: '#2e3236' }, [
    roller(1.3, 0.95, 1.1, 1.25, wf),
    { kind: 'door2', s: 3.4, w: 1.25, y0: 0.05, h: 2.25, col: '#4a2a1e', fill: 'iron', frame: { c: '#5a3a2a', w: 0.06 } },
  ]);
  // the cream two-storey behind its railing
  const h937 = house(cb, {
    a: [-427.4, -20.7], b: [-428.6, -25.5], ring: [[-437.2, -18.3], [-438.4, -23.0], [-436.2, -23.6], [-428.6, -25.5], [-427.4, -20.7]],
    eave: 6.2, wall: mats.plaster('#f0e2b8'), plinth: { y: 0.4, c: '#2e3236' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 0.9, h: 1.3, col: '#5a3a28', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.5, w: 0.9, y0: 0.05, h: 2.2, col: '#4a2c20', fill: 'panels', frame: wf },
      { kind: 'french', s: 2.4, w: 1.3, y0: 3.3, h: 2.1, col: '#5a3a28', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.2, s1: 4.75, y: 3.2, d: 0.8, rail: '#1e2022', edge: '#efe8d4' }],
  });
  strips(cb, h937.F, h937.L, h937.g, 6.2, false);
  // the low marble kerb and iron railing in front
  const ir = paintMat('#1e2022', 0.5, 0.3);
  cb.box(paintMat('#2e3236', 0.4, 0.1), h937.F, 0.3, 4.6, 0.9, 1.1, h937.g, h937.g + 0.35);
  cb.box(ir, h937.F, 0.3, 4.6, 0.97, 1.03, h937.g + 1.2, h937.g + 1.25);
  for (let s = 0.35; s < 4.6; s += 0.12) cb.box(ir, h937.F, s, s + 0.02, 0.99, 1.01, h937.g + 0.35, h937.g + 1.3);
  cot([-428.6, -25.5], [-429.8, -30.2], [[-436.2, -23.6], [-437.3, -28.4], [-429.8, -30.2], [-428.6, -25.5]], 3.7, '#ecd08a', { y: 0.3, c: '#c9b27a' }, [
    { ...roller(1.4, 0.95, 1.0, 1.35, { c: '#f4f2ea', w: 0.14 }), arch: 0.18 },
    { kind: 'door', s: 3.2, w: 0.95, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'iron', frame: { c: '#f4f2ea', w: 0.14 }, arch: 0.18 },
  ]);
  cot([-429.8, -30.2], [-430.9, -34.2], [[-437.3, -28.4], [-438.3, -32.4], [-431.4, -34.1], [-430.9, -34.2], [-429.8, -30.2]], 3.8, '#f6f5f0', { y: 0.3, c: '#d8d4ca' }, [
    { kind: 'door', s: 1.2, w: 0.95, y0: 0.05, h: 2.25, col: '#3a3c3e', fill: 'panels', frame: mf },
    roller(3.0, 0.95, 1.0, 1.2),
  ]);

  // ---- w377956928, the derelict ochre house (south front, s from the west) ----
  const h928 = house(cb, {
    a: [-434.0, 21.2], b: [-425.8, 19.0], ring: [[-425.8, 19.0], [-434.0, 21.2], [-437.3, 8.2], [-437.4, 7.5], [-434.4, 6.7], [-434.1, 7.6], [-429.1, 6.4]],
    eave: 4.5, wall: mats.weathered('#d8b45e'), plinth: { y: 0.2, c: '#a89058' },
    openings: [{ kind: 'door2', s: 4.8, w: 1.0, y0: 0.05, h: 2.5, col: '#4a5a3a', fill: 'iron', frame: { c: '#c8a858', w: 0.1 } }],
  });
  const pb = mats.weathered('#9fb0c0');
  for (const s of [4.0, 5.5]) cb.box(pb, h928.F, s - 0.18, s + 0.18, -0.01, 0.06, h928.g, h928.g + 4.5);
  cb.box(mats.weathered('#d8b45e'), h928.F, 3.0, 6.8, -0.18, 0, h928.g + 4.5, h928.g + 5.0);   // the stepped parapet's middle

  // ---- w376977587 (north front, s from the east) ----
  const br = '#5a3a2c';
  const h587 = house(cb, {
    a: [-428.3, 28.9], b: [-441.6, 32.4], ring: [[-425.8, 38.7], [-425.5, 40.1], [-438.8, 43.6], [-441.6, 32.4], [-428.3, 28.9]],
    eave: 8.9, wall: white, plinth: { y: 0.15, c: '#cfcac0' },
    bands: [{ y0: 2.55, y1: 3.0, c: br, p: 0.02 }, { y0: 5.55, y1: 5.85, c: br, p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.8, h: 1.35, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.4, w: 1.1, y0: 0.8, h: 1.35, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.2, w: 0.95, y0: 0.05, h: 2.35, col: '#3a3c3e', fill: 'panels', frame: { c: br, w: 0.12 } },
      ...[1.6, 7.5, 10.4, 12.6].flatMap((s) => [3.4, 6.3].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.25, col: '#efefea', frame: wf, shutter: 0.5 }))),
      { kind: 'french', s: 4.5, w: 1.1, y0: 3.3, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 },
      { kind: 'win', s: 9.0, w: 1.1, y0: 0.8, h: 1.35, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 3.5, s1: 5.6, y: 3.2, d: 0.9, solid: 1.0, front: '#e4e2dc', edge: '#d8d6d0' }],
  });
  void h587;

  // ---- w376064938 (west front, s from the north) ----
  const cream = mats.plaster('#f0dfa8');
  house(cb, {
    a: [-430.5, -104.6], b: [-428.5, -96.6], ring: [[-415.2, -108.8], [-413.6, -102.4], [-419.9, -100.6], [-428.5, -96.6], [-430.5, -104.6]],
    eave: 14.4, wall: cream, base: { y: 3.0, m: white }, plinth: { y: 0.15, c: '#cfcac0' },
    openings: [
      ...[1.3, 3.7, 6.6].map((s) => roller(s, 0.9, 1.2, 1.2, wf)),
      ...[1.3, 3.7].flatMap((s) => [3.7, 6.6, 9.5, 12.2].map((y0) => roller(s, y0, 1.2, 1.25, wf))),
      ...[6.1].flatMap((s) => [3.4, 6.3, 9.2].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 }))),
    ],
    balconies: [3.2, 6.1, 9.0].map((y) => ({ s0: 4.6, s1: 8.1, y, d: 0.9, rail: '#f2f2ee', edge: '#e6cf88' })),
  });

  // ---- w376064939 (west front, s from the north) ----
  const yf = { c: '#e8c060', w: 0.16 };
  house(cb, {
    a: [-429.3, -96.4], b: [-425.9, -83.0], ring: [[-421.3, -98.5], [-417.9, -85.0], [-425.9, -83.0], [-429.3, -96.4], [-428.5, -96.6]],
    eave: 16.0, wall: white, plinth: { y: 0.25, c: '#cfcac0' },
    openings: [
      ...[1.8, 5.4, 8.6, 12.0].map((s) => roller(s, 0.9, 1.3, 1.25, yf)),
      ...[1.8, 8.6].flatMap((s) => [3.8, 6.8, 9.8, 12.8].map((y0) => roller(s, y0, 1.3, 1.25, yf))),
      ...[5.4, 12.0].flatMap((s) => [3.5, 6.5, 9.5, 12.5].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: yf, shutter: 0.4 }))),
    ],
    balconies: [3.4, 6.4, 9.4, 12.4].flatMap((y) => [{ s0: 4.2, s1: 6.6, y, d: 0.8, rail: '#2f6a46', edge: '#e8c060' }, { s0: 10.8, s1: 13.2, y, d: 0.8, rail: '#2f6a46', edge: '#e8c060' }]),
  });
}

const mod: RefModule = {
  name: 'arriaga-west-cottages',
  ids: [377956930, 377956932, 377956934, 377956936, 377956937, 377956939, 377956941, 377956928, 376977587, 376064938, 376064939],
  build,
};
export default mod;

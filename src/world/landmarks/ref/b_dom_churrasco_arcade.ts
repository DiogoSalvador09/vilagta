// Dom Churrasco's arcaded pink block on João de Deus (w377271867) and Rua João de Deus 46, Rua São Gonçalo de Lagos 16,
// the Exército houses 33 and prédios w376254825 / w376254824 / w376064948, the Arriaga houses 60 and prédios w376064964 /
// w376064967, the 25 de Abril prédio w263129382, Avenida da República 39 and the Rua de Angola prédio w701286156, from
// Diogo's photos (Street View 2023-08 to 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Dom Churrasco (377271867), west front (its south side is w377271875's wall): pink, an arcade of round pink columns over cream-tiled shop fronts
//    (the restaurant's black-and-gold sign over its door, a menu board); white-railed balconies and white-framed windows above.
//  - João de Deus 46 (377271864), west front (s from the north): white over dark grey: small windows, a roller window, the
//    dark-clad entrance; a black-railed balcony above.
//  - São Gonçalo de Lagos 16 (377271865), east front (s from the south): white over a weathered stone dado: roller
//    windows in stone frames; a black-railed balcony above.
//  - Exército 33 (376998969), north front (s from the east): a low white wing under a tile eave with a roller window, the
//    cream tower with a curved glazed bay, then peach with white-railed balconies.
//  - w376254825, west front (s from the north): white with green bands: a roller window, glazed doors; a slab and green
//    panels above. w376254824, west front: a white single storey: brown casements either side of the brown door.
//  - w376064948, east front (s from the south): cream with red lines at each floor over grey: roller windows, the grille
//    door; solid cream balconies above.
//  - Arriaga 60 (376064959), south front (s from the west): dark granite: the frosted shop window, the glazed entrance.
//  - w376064964, east front (s from the south): granite pilasters: a brown louvred window, the black door "31", a shop
//    window, a black grille shutter.
//  - w376064967, west front (s from the north): cream tiles over dark mosaic: a roller window, the glazed double door "22"
//    under a red-brown lintel; a black-railed balcony above.
//  - w263129382, west front (s from the north): white over a weathered dado: roller windows, low grilled vents.
//  - República 39 (285870796), south front (s from the west): cream stone tiles: dark-framed windows in a recessed loggia
//    under a grey slab.
//  - w701286156, west front (s from the north): white over a burgundy dado: white aluminium windows with red-brown sills.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true };
  // ---- Dom Churrasco (west + south fronts, an arcade) ----
  const rd: P[] = [[-166.2, 360.7], [-163.0, 373.3], [-164.5, 373.6], [-163.9, 376.0], [-179.0, 379.8], [-182.8, 364.7]];
  const pk = '#f7d8ca', col = paintMat('#f3cdbd', 0.6, 0);
  const arc = (a: P, b: P) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o: Opening[] = [];
    for (let s = 1.8, i = 0; s < L - 0.8; s += 3.4, i++) {
      o.push(i % 3 === 1 ? { kind: 'door2', s, w: 1.6, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#2f5a3a', w: 0.08 } }
        : { kind: 'win', s, w: 2.0, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#2f5a3a', w: 0.08 } });
      for (const y0 of [4.2, 7.1, 10.0]) o.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.5, arch: 0.25 });
    }
    const h = house(cb, { a, b, ring: rd, mass: false, eave: 13.6, wall: mats.plaster(pk), base: { y: 3.2, m: mats.tiles('#e8dcc4', 0.6) }, plinth: { y: 0.05, c: '#b8ac98' }, openings: o, balconies: [3.9, 6.8, 9.7].flatMap((y) => [3.5, 10.3].map((s) => ({ s0: s - 1.6, s1: s + 1.6, y, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' }))) });
    for (let s = 0.3; s <= h.L - 0.2; s += 3.4) { cb.geo(col, new THREE.CylinderGeometry(0.24, 0.24, 3.0, 14), h.F, s, 0.32, h.g + 1.5); cb.box(paintMat('#d8cbb8', 0.8, 0), h.F, s - 0.3, s + 0.3, 0.02, 0.62, h.g, h.g + 0.3); }
    cb.box(paintMat('#f1e4cf', 0.8, 0), h.F, 0, h.L, 0, 0.7, h.g + 3.0, h.g + 3.4);
    return h;
  };
  const hd = arc([-182.8, 364.7], [-179.0, 379.8]);
  // the restaurant's black sign over its door and the black menu board on the pavement
  cb.plane(textTex(256, 64, (x) => { x.fillStyle = '#141414'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#d9b45a'; x.font = 'bold 24px Georgia, serif'; x.textAlign = 'center'; x.fillText('DOM CHURRASCO', 118, 32); x.font = '11px Arial'; x.fillText('Restaurante · Grelhados', 118, 50); x.beginPath(); x.arc(228, 32, 18, 0, 7); x.stroke(); }), hd.F, 5.2, 0.06, hd.g + 2.85, 1.9, 0.48);
  cb.box(paintMat('#1a1a1a', 0.6, 0), hd.F, 7.4, 8.0, 0.9, 0.95, hd.g + 0.05, hd.g + 1.6);
  cb.mass(paintMat(pk, 0.9, 0), insetRing(rd, 0.3), hd.g - 0.5, hd.g + 13.6);
  // ---- João de Deus 46 (west front, s from the north) ----
  const h46 = house(cb, {
    a: [-119.3, 388.5], b: [-116.5, 398.9], ring: [[-119.3, 388.5], [-116.5, 398.9], [-107.8, 396.7], [-109.2, 391.6], [-106.0, 390.9], [-107.4, 385.6]],
    eave: 6.0, wall: W, plinth: { y: 0.4, c: '#3a3c3e' },
    bands: [{ y0: 0, y1: 6.0, c: '#3a3230', s0: 7.4, s1: 9.0, mat: mats.tiles('#3a3230', 0.6) }],
    openings: [
      ...[1.6, 3.0].map((s): Opening => ({ kind: 'win', s, w: 0.6, y0: 1.3, h: 0.7, col: '#efefea', frame: wf })),
      { kind: 'win', s: 5.4, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 8.2, w: 1.2, y0: 0.05, h: 2.6, col: '#4a3020', fill: 'panels', frame: dk },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h46.F, 0, 7.4, 0, 0.9, h46.g + 3.0, h46.g + 3.2);
  for (let s = 0.1; s < 7.4; s += 0.14) cb.box(paintMat('#1d1e20', 0.5, 0.3), h46.F, s, s + 0.04, 0.84, 0.88, h46.g + 3.2, h46.g + 4.2);
  // ---- São Gonçalo de Lagos 16 (east front, s from the south) ----
  house(cb, {
    a: [-88.3, 403.8], b: [-91.4, 392.4], ring: [[-88.3, 403.8], [-91.4, 392.4], [-97.8, 394.0], [-97.0, 397.1], [-101.6, 398.3], [-99.5, 406.8]],
    eave: 10.4, wall: W, base: { y: 0.9, m: mats.weathered('#d8ccb8') }, plinth: { y: 0.05, c: '#a89a86' },
    openings: [
      ...[1.6, 4.6, 8.0, 10.6].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.3, col: '#efefea', frame: sf, shutter: 0.85 })),
      ...[2.0, 5.6, 9.0].flatMap((s) => [4.0, 6.9].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5].map((y) => ({ s0: 0.4, s1: 11.4, y, d: 1.0, rail: '#1d1e20', edge: '#f0e8d4' })),
  });
  // ---- Exército 33 (north front, s from the east) ----
  const h33 = house(cb, {
    a: [-358.6, -186.3], b: [-372.9, -182.3], ring: [[-358.6, -186.3], [-372.9, -182.3], [-371.7, -178.0], [-369.9, -178.5], [-369.3, -176.5], [-356.8, -179.8]],
    eave: 9.8, wall: mats.plaster('#f0d4b8'), plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 9.8, c: '#f0e4c8', s0: 5.0, s1: 7.0 }],
    openings: [
      { kind: 'win', s: 2.5, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f4f4f0', w: 0.3 }, shutter: 0.9 },
      { kind: 'door', s: 6.0, w: 0.9, y0: 0.05, h: 2.4, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 6.0, w: 1.4, y0: 4.0, h: 4.4, col: '#c9d4da', cols: 2, rows: 3, frame: { c: '#f4f4f0', w: 0.1 } },
      ...[8.8, 12.0].flatMap((s): Opening[] => [{ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 }, ...[4.0, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))]),
    ],
    balconies: [3.8, 6.6].map((y) => ({ s0: 7.8, s1: 13.0, y, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  cb.box(mats.plaster('#f6f6f2'), h33.F, 0, 5.0, -0.02, 0.02, h33.g, h33.g + 3.6);
  rangeRoof(cb, h33.F, 5.0, 4.0, h33.g + 3.6, 1.2, 0.35, '#b5654a');
  // ---- w376254825 (west front) and w376254824 (west front), s from the north ----
  const gr = '#2f6a4a';
  house(cb, {
    a: [-383.5, -166.8], b: [-381.7, -160.3], ring: [[-383.5, -166.8], [-381.7, -160.3], [-369.3, -163.7], [-371.1, -170.3]],
    eave: 10.6, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    bands: [{ y0: 0, y1: 10.6, c: gr, s0: 0, s1: 0.4 }, { y0: 2.6, y1: 3.0, c: gr, s0: 0.4, s1: 4.4 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'door', s: 5.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
      ...[1.6, 4.4].flatMap((s) => [4.0, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.4, s1: 6.6, y: 3.2, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee', front: '#f4f4f0', solid: 1.0 }],
  });
  house(cb, {
    a: [-384.9, -171.8], b: [-383.5, -166.8], ring: [[-384.9, -171.8], [-383.5, -166.8], [-371.1, -170.3], [-369.9, -170.6], [-370.7, -173.4], [-371.7, -173.1], [-372.0, -174.2], [-374.3, -173.6], [-374.3, -173.3], [-377.4, -172.4], [-377.8, -173.8]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 0.8, w: 0.9, y0: 1.0, h: 1.3, col: '#5a3a22', cols: 2, rows: 3, frame: wf },
      { kind: 'door', s: 2.6, w: 0.9, y0: 0.05, h: 2.4, col: '#6a4228', fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'win', s: 4.4, w: 0.9, y0: 1.0, h: 1.3, col: '#5a3a22', cols: 2, rows: 3, frame: wf },
    ],
  });
  // ---- w376064948 (east front, s from the south) ----
  const o948: Opening[] = [{ kind: 'door', s: 11.0, w: 1.0, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'iron', frame: wf }];
  for (let s = 1.6; s < 21; s += 3.0) { if (Math.abs(s - 11.0) > 1.2) o948.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 }); for (const y0 of [3.9, 6.8, 9.7, 12.5]) o948.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.75 }); }
  house(cb, {
    a: [-383.3, -121.2], b: [-388.7, -142.2], ring: [[-383.3, -121.2], [-388.7, -142.2], [-399.3, -139.5], [-393.9, -118.5]],
    eave: 14.6, wall: mats.plaster('#f2ead8'), plinth: { y: 0.6, c: '#8a8e92', stone: true }, openings: o948,
    bands: [3.0, 5.9, 8.8, 11.7].map((y) => ({ y0: y, y1: y + 0.12, c: '#c8484a', p: 0.03 })),
    balconies: [3.5, 6.4, 9.3, 12.1].flatMap((y) => [[0.4, 6.0], [13.0, 19.0]].map(([s0, s1]) => ({ s0, s1, y, d: 1.0, rail: '#f0e4cc', edge: '#f0e4cc', front: '#f0e4cc', solid: 1.0 }))),
  });
  // ---- Arriaga 60 (south front, s from the west) ----
  house(cb, {
    a: [-412.7, -48.7], b: [-402.9, -51.4], ring: [[-412.7, -48.7], [-402.9, -51.4], [-405.6, -61.3], [-411.3, -59.9], [-415.4, -58.7]],
    eave: 14.0, wall: mats.plaster('#f2e4c8'), base: { y: 3.0, m: mats.tiles('#4a4c50', 0.5) }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [
      { kind: 'win', s: 3.4, w: 2.8, y0: 0.4, h: 2.1, col: '#e8eaea', cols: 1, rows: 1, frame: { c: '#c9ccce', w: 0.06 } },
      { kind: 'win', s: 3.4, w: 2.8, y0: 2.55, h: 0.35, col: '#c9d0d4', cols: 3, rows: 1, frame: wf },
      { kind: 'win', s: 6.2, w: 1.2, y0: 0.6, h: 1.6, col: '#e8eaea', cols: 1, rows: 4, frame: wf },
      { kind: 'door', s: 8.0, w: 1.0, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      ...[2.0, 5.2, 8.4].flatMap((s) => [4.0, 7.0, 9.9, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.6, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376064964 (east front, s from the south) ----
  house(cb, {
    a: [-393.2, -26.4], b: [-395.7, -35.7],
    ring: [[-393.2, -26.4], [-395.7, -35.7], [-408.5, -32.3], [-420.5, -29.1], [-418.1, -19.9], [-409.1, -22.3], [-407.8, -22.6], [-408.4, -25.3], [-404.6, -26.3], [-403.9, -23.7]],
    eave: 13.0, wall: W, plinth: { y: 0.05, c: '#5c6164' },
    bands: [0.0, 2.4, 9.2].map((s) => ({ y0: 0, y1: 3.0, c: '#8a8e92', s0: s, s1: s + 0.4, mat: mats.tiles('#8a8e92', 0.5) })),
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 0.6, h: 1.6, col: '#5a3a22', fill: 'louvres', frame: dk },
      { kind: 'door', s: 3.6, w: 1.0, y0: 0.05, h: 2.6, col: '#1d1e20', fill: 'glass', cols: 1, rows: 2, frame: dk },
      { kind: 'win', s: 5.6, w: 1.8, y0: 0.3, h: 2.3, col: '#c9ccce', cols: 1, rows: 1, frame: dk },
      { kind: 'door2', s: 7.9, w: 2.0, y0: 0.05, h: 2.6, col: '#1d1e20', fill: 'iron', frame: dk },
      ...[2.0, 5.0, 8.0].flatMap((s) => [4.2, 7.1, 10.0].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376064967 (west front, s from the north) ----
  const h967 = house(cb, {
    a: [-418.1, -19.9], b: [-415.8, -11.2], ring: [[-418.1, -19.9], [-415.8, -11.2], [-406.8, -13.6], [-409.1, -22.3]],
    eave: 11.6, wall: W, base: { y: 3.0, m: mats.tiles('#e8dcc4', 0.5) }, plinth: { y: 0.05, c: '#c8bca4' },
    bands: [{ y0: 0, y1: 1.4, c: '#3a3c3e', s0: 0, s1: 2.0, mat: mats.tiles('#4a4c50', 0.08) }],
    openings: [
      { kind: 'win', s: 3.0, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'door2', s: 5.6, w: 1.6, y0: 0.05, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.1 } },
      ...[2.4, 5.8].flatMap((s) => [4.0, 6.9, 9.7].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.3].map((y) => ({ s0: 0.4, s1: 8.6, y, d: 0.9, rail: '#1d1e20', edge: '#8a4a32' })),
  });
  cb.box(paintMat('#8a4a32', 0.8, 0), h967.F, 4.6, 6.6, 0, 0.3, h967.g + 2.6, h967.g + 2.85);
  // ---- w263129382 (west front, s from the north) ----
  const o382: Opening[] = [];
  for (let s = 2.0; s < 16; s += 3.0) { o382.push({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }, { kind: 'win', s, w: 0.8, y0: 0.15, h: 0.4, col: '#3a3c3e', fill: 'iron', frame: wf }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o382.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); }
  house(cb, {
    a: [-346.4, 231.9], b: [-342.0, 248.1], ring: [[-346.4, 231.9], [-342.0, 248.1], [-331.3, 245.2], [-334.1, 233.7], [-335.4, 229.0]],
    eave: 15.4, wall: W, base: { y: 1.0, m: mats.weathered('#e0dcd0') }, plinth: { y: 0.05, c: '#c9c4b8' }, openings: o382,
  });
  // ---- República 39 (south front, s from the west) ----
  const ct = mats.tiles('#e8dcc4', 0.6);
  const o796: Opening[] = [];
  for (const s of [4.0, 7.2, 12.0, 15.2, 18.4]) { o796.push({ kind: 'win', s, w: 2.4, y0: 0.6, h: 1.8, col: '#3a4046', cols: 2, rows: 1, frame: dk }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o796.push({ kind: 'win', s, w: 2.0, y0, h: 1.5, col: '#3a4046', cols: 2, rows: 1, frame: dk }); }
  const h796 = house(cb, {
    a: [177.2, 374.5], b: [197.7, 369.2], ring: [[177.2, 374.5], [197.7, 369.2], [196.2, 363.5], [177.2, 368.3], [175.7, 368.7]],
    eave: 15.8, wall: ct, wallUV: 0.6, plinth: { y: 0.05, c: '#b8ac98' }, openings: o796,
  });
  for (const y of [3.0, 5.9, 8.8, 11.7]) cb.box(paintMat('#8a8e92', 0.7, 0), h796.F, 2.4, 20.4, 0, 1.0, h796.g + y, h796.g + y + 0.3);
  // ---- w701286156 (west front, s from the north) ----
  const o156: Opening[] = [];
  for (let s = 2.0; s < 29; s += 3.0) for (const y0 of [1.4, 4.4]) o156.push({ kind: 'win', s, w: 1.4, y0, h: 1.6, col: '#e8eaea', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.06 } });
  const h156 = house(cb, {
    a: [-278.1, -326.7], b: [-269.9, -297.9], ring: [[-278.1, -326.7], [-269.9, -297.9], [-258.6, -300.8], [-266.4, -329.9]],
    eave: 7.4, wall: W, plinth: { y: 0.9, c: '#7a2a32' }, openings: o156,
  });
  for (let s = 2.0; s < 29; s += 3.0) for (const y of [1.3, 4.3]) cb.box(paintMat('#8a3a32', 0.7, 0), h156.F, s - 0.8, s + 0.8, 0, 0.15, h156.g + y, h156.g + y + 0.1);
}

const mod: RefModule = {
  name: 'dom-churrasco-arcade',
  ids: [377271867, 377271864, 377271865, 376998969, 376254825, 376254824, 376064948, 376064959, 376064964, 376064967, 263129382, 285870796, 701286156],
  build,
};
export default mod;

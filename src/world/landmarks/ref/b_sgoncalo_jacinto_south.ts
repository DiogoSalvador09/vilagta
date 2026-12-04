// The south edge of the grid round São Gonçalo de Lagos, Jacinto José de Andrade and João de Deus, from Diogo's photos
// (Street View 2026-05), on the align.json fronts:
//  - w377168836 (São Gonçalo de Lagos 9), north front (s from the east): white over salmon tiles: the dark red door,
//    the window with a town poster, door nº 9 and the window of property listings under Gala Colorida's blue
//    imobiliária board; small black-railed balconies with peach frames above.
//  - w377168837, north front (s from the east): the white garden wall over salmon tiles with its dark iron door.
//  - João de Deus 42 (377168835), west front (s from the north): white with peach frames: windows with dark red
//    roller blinds either side of the glazed grille door, two more above.
//  - w377168834, west front (s from the north): cream: the deep entrance, a wide roller window, a glass balcony over
//    the whole front, windows above.
//  - Jacinto 39 (377168840), east front (s from the south): big cream stone tiles below: the concrete lattice panel,
//    a roller window, the honey-wood door with arched panes; a cream floor with a long white-railed balcony above.
//  - Jacinto 41 (377168839), east front (s from the south): mint green over brown stone, a white band with two small
//    corbels, the old white window, a grille door.
//  - Jacinto 32 / 30 (377174342 / 377271842), west fronts (s from the north): a long white single storey under tiles
//    behind a low white wall with a pierced band: small windows, the doors, roller windows.
//  - w377271847 / w377271848, east fronts (s from the south): the São Gonçalo cottage row: green louvred shutters and a
//    green door in mustard frames; roller windows and a glazed white door in grey frames.
//  - w717516793, south front (s from the west): white over crazy-paved stone: louvred windows, the grille door in a
//    stone frame under the stairwell's breeze-block screen, balconies with wooden handrails.
//  - w717516794, south front (s from the west): a dark-framed shop window in pink marble, the passage through to the
//    yard with its lantern; roller windows above.
import * as THREE from 'three';
import { paintMat, textTex, tileMat, type Fr } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const wf = { c: '#f2f2ee', w: 0.07 }, pf = { c: '#e8b890', w: 0.12 }, mf = { c: '#d9a640', w: 0.12 }, gf = { c: '#8a8e90', w: 0.1 };

/** The row of tiles hanging over a single-storey front (the rest of the roof is the aerial photo's). */
const eave = (cb: CB, F: Fr, L: number, g: number, y: number) => cb.geo(tileMat('#c0704a'), new THREE.BoxGeometry(L + 0.1, 0.06, 0.8).rotateX(0.4), F, L / 2, 0.05, g + y + 0.07);

function build(cb: CB) {
  const white = mats.plaster('#f6f5f0'), salmon = mats.tiles('#e0a888', 0.3);
  const roller = (s: number, y0: number, w: number, h: number, frame: Opening['frame'], col = '#efefea', shutter = 0.6): Opening => ({ kind: 'win', s, w, y0, h, col, frame, shutter });

  // ---- São Gonçalo de Lagos 9, Gala Colorida (north front, s from the east) ----
  const h836 = house(cb, {
    a: [-103.6, 417.1], b: [-110.6, 419.0], ring: [[-108.9, 424.9], [-110.6, 419.0], [-103.6, 417.1], [-103.1, 418.9], [-101.3, 418.4], [-101.7, 416.6], [-101.1, 416.4], [-99.5, 422.3]],
    eave: 6.7, wall: white, base: { y: 0.9, m: salmon, uv: 0.6 }, plinth: { y: 0.05, c: '#b88a70' },
    openings: [
      { kind: 'door', s: 0.6, w: 0.85, y0: 0.05, h: 2.2, col: '#6a1e22', fill: 'panels', frame: { c: '#e2d2b8', w: 0.1 } },
      { kind: 'win', s: 2.0, w: 1.2, y0: 1.0, h: 1.2, col: '#2a4a6a', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 3.8, w: 0.9, y0: 0.05, h: 2.25, col: '#e8e6e0', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.8, w: 1.8, y0: 0.55, h: 1.95, col: '#3a4a5a', cols: 2, rows: 2, frame: wf },
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: pf, shutter: 0.3 })),
    ],
    balconies: [2.0, 5.6].map((s) => ({ s0: s - 0.75, s1: s + 0.75, y: 3.55, d: 0.45, rail: '#1e2022', edge: '#e8e4dc' })),
  });
  cb.plane(textTex(512, 72, (x) => {
    x.fillStyle = '#f2f2f6'; x.fillRect(0, 0, 512, 72); x.fillStyle = '#2a3a8a'; x.fillRect(0, 46, 512, 26);
    x.font = 'bold 36px sans-serif'; x.fillStyle = '#2a3a8a'; x.fillText('Gala Colorida', 120, 38);
    x.fillStyle = '#ffffff'; x.font = '15px sans-serif'; x.fillText('Imobiliária - Real Estate - Immobilier - Inmobiliaria', 60, 64);
  }), h836.F, 3.8, 0.05, h836.g + 2.85, 5.4, 0.76);

  // ---- w377168837, the garden wall (north front, s from the east) ----
  house(cb, {
    a: [-95.8, 415.0], b: [-101.1, 416.4], ring: [[-101.1, 416.4], [-95.8, 415.0], [-93.9, 422.3], [-92.6, 427.3], [-97.3, 428.5], [-99.0, 422.2], [-99.5, 422.3]],
    eave: 2.4, parapet: 2.55, wall: white, base: { y: 0.55, m: salmon, uv: 0.6 },
    openings: [{ kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.1, col: '#2a2e2c', fill: 'iron', frame: 'none' }],
  });

  // ---- João de Deus 42 (west front, s from the north) ----
  house(cb, {
    a: [-108.9, 424.9], b: [-107.2, 431.2], ring: [[-107.2, 431.2], [-108.9, 424.9], [-99.5, 422.3], [-99.0, 422.2], [-97.3, 428.5]],
    eave: 5.8, wall: white, plinth: { y: 0.35, c: '#8a8e90' },
    openings: [
      roller(1.3, 0.95, 1.0, 1.2, pf, '#efefea', 0.85),
      { kind: 'door', s: 2.9, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'iron', frame: pf },
      roller(4.6, 0.95, 1.1, 1.2, pf, '#efefea', 0.85),
      roller(1.3, 3.6, 1.0, 1.2, pf, '#efefea', 0.85), roller(4.6, 3.6, 1.1, 1.2, pf, '#efefea', 0.85),
    ],
  });
  // (the dark red roller blinds)
  // ---- w377168834, the cream block (west front, s from the north) ----
  house(cb, {
    a: [-107.2, 431.2], b: [-105.2, 438.9], ring: [[-105.2, 438.9], [-107.2, 431.2], [-97.3, 428.5], [-92.6, 427.3], [-90.0, 426.6], [-88.7, 431.6], [-94.7, 433.2], [-93.9, 435.9]],
    eave: 11.8, wall: mats.plaster('#efe2b8'), base: { y: 2.9, m: mats.plaster('#f2ead0') }, plinth: { y: 0.2, c: '#c9bc98' },
    openings: [
      { kind: 'door', s: 1.4, w: 1.4, y0: 0.05, h: 2.6, col: '#d8cfb8', fill: 'glass', cols: 1, rows: 2, frame: 'none', depth: 1.4 },
      roller(4.4, 0.8, 1.9, 1.4, wf, '#efefea', 0.8),
      ...[1.6, 4.4, 6.8].map((s): Opening => ({ kind: 'french', s, w: 1.2, y0: 3.2, h: 2.1, col: '#efefea', fill: 'glass', cols: 2, rows: 1, frame: wf })),
      ...[1.6, 4.4, 6.8].flatMap((s) => [6.5, 9.3].map((y0) => roller(s, y0, 1.2, 1.25, pf, '#efefea', 0.6))),
    ],
    balconies: [{ s0: 0.1, s1: 7.9, y: 3.0, d: 1.2, rail: '#e8ecee', glass: true, edge: '#ece4cc' }],
  });

  // ---- Jacinto 39 (east front, s from the south) ----
  const stoneT = mats.tiles('#e6dcc6', 0.6);
  const h840 = house(cb, {
    a: [-81.1, 432.1], b: [-83.0, 424.7], ring: [[-81.1, 432.1], [-88.1, 434.0], [-88.7, 431.6], [-90.0, 426.6], [-83.0, 424.7]],
    eave: 8.9, wall: mats.plaster('#f2e6c0'), base: { y: 3.0, m: stoneT, uv: 0.6 }, plinth: { y: 0.05, c: '#b8ae98' },
    openings: [
      { kind: 'win', s: 3.6, w: 1.3, y0: 0.95, h: 1.15, col: '#efefea', cols: 2, rows: 1, frame: wf, shutter: 0.25 },
      { kind: 'door', s: 6.6, w: 0.95, y0: 0.05, h: 2.2, col: '#c98a3c', fill: 'panels', frame: 'none' },
      ...[1.8, 4.2, 6.4].map((s): Opening => ({ kind: 'french', s, w: 1.2, y0: 3.3, h: 2.1, col: '#efefea', frame: wf, shutter: 0.4 })),
      ...[1.8, 4.2, 6.4].map((s) => roller(s, 6.4, 1.2, 1.2, wf)),
    ],
    balconies: [{ s0: 0.2, s1: 7.5, y: 3.1, d: 1.1, rail: '#f2f2ee', edge: '#efe3c0' }],
  });
  // the breeze-block panel at the south end
  const bb = textTex(64, 64, (x) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#6a6660'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.ellipse(16 + i * 32, 16 + j * 32, 11, 6, 0.8, 0, 7); x.fill(); x.beginPath(); x.ellipse(16 + i * 32, 16 + j * 32, 11, 6, -0.8, 0, 7); x.fill(); } });
  bb.wrapS = bb.wrapT = THREE.RepeatWrapping; bb.repeat.set(3, 7);
  cb.plane(bb, h840.F, 0.65, 0.03, h840.g + 1.35, 1.1, 2.5);

  // ---- Jacinto 41 (east front, s from the south) ----
  const h839 = house(cb, {
    a: [-83.0, 424.7], b: [-84.4, 419.7], ring: [[-84.4, 419.7], [-83.0, 424.7], [-90.0, 426.6], [-92.6, 427.3], [-93.9, 422.3]],
    eave: 4.2, wall: mats.weathered('#b8d0a8'), base: { y: 0.6, m: mats.tiles('#7a5e4a', 0.4) },
    bands: [{ y0: 3.3, y1: 3.55, c: '#f2f0e8', p: 0.05 }, { y0: 3.55, y1: 4.2, c: '#f2f0e8', p: 0.01 }],
    openings: [
      { kind: 'win', s: 1.7, w: 1.1, y0: 0.95, h: 1.25, col: '#e8e6e0', cols: 2, rows: 2, frame: { c: '#f2f0e8', w: 0.12 } },
      { kind: 'door', s: 4.3, w: 0.8, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'iron', frame: { c: '#f2f0e8', w: 0.1 } },
    ],
  });
  for (const s of [1.2, 2.2]) cb.box(paintMat('#f2f0e8', 0.8, 0), h839.F, s - 0.1, s + 0.1, -0.01, 0.12, h839.g + 3.05, h839.g + 3.3);

  // ---- Jacinto 32 / 30 behind their garden wall (west fronts, s from the north) ----
  const wallTex = textTex(256, 64, (x) => { x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#a8a49a'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32 + 6, 12); x.lineTo(i * 32 + 26, 12); x.lineTo(i * 32 + 16, 28); x.fill(); } });
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const yard = (F: Fr, L: number, g: number) => {
    cb.box(white, F, -0.1, L + 0.1, 1.9, 2.1, g, g + 0.75);
    cb.plane(wallM, F, L / 2, 2.105, g + 0.92, L + 0.2, 0.34);
    cb.box(white, F, -0.1, L + 0.1, 1.9, 2.1, g + 0.75, g + 1.09);
    cb.box(paintMat('#ece9e0', 0.8, 0), F, -0.15, L + 0.15, 1.85, 2.15, g + 1.09, g + 1.17);
  };
  const h342 = house(cb, {
    a: [-72.3, 425.3], b: [-70.5, 432.1], ring: [[-64.7, 423.3], [-62.7, 430.0], [-70.5, 432.1], [-72.3, 425.3]],
    eave: 3.6, wall: white, plinth: { y: 0.25, c: '#d8d4ca' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.6, y0: 1.3, h: 0.8, col: '#efefea', cols: 1, rows: 2, frame: wf },
      { kind: 'door', s: 2.2, w: 0.8, y0: 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 2, frame: wf },
      roller(4.3, 1.0, 1.2, 1.2, wf, '#efefea', 0.85), roller(6.0, 1.0, 1.2, 1.2, wf, '#efefea', 0.85),
    ],
  });
  eave(cb, h342.F, h342.L, h342.g, 3.6); yard(h342.F, h342.L, h342.g);
  const h842 = house(cb, {
    a: [-70.5, 432.1], b: [-68.4, 439.9], ring: [[-62.7, 430.0], [-60.7, 437.9], [-68.4, 439.9], [-70.5, 432.1]],
    eave: 3.6, wall: white, plinth: { y: 0.25, c: '#d8d4ca' },
    openings: [
      roller(1.3, 1.0, 1.2, 1.2, wf, '#efefea', 0.85), roller(3.0, 1.0, 1.2, 1.2, wf, '#efefea', 0.85),
      { kind: 'door', s: 4.7, w: 0.8, y0: 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 6.1, w: 0.6, y0: 1.2, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 7.3, w: 0.6, y0: 1.2, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: wf },
    ],
  });
  eave(cb, h842.F, h842.L, h842.g, 3.6); yard(h842.F, h842.L, h842.g);

  // ---- the São Gonçalo cottage row (east fronts, s from the south) ----
  const strip = (F: Fr, L: number, g: number, y: number, c: string) => { for (const [s0, s1] of [[0, 0.25], [L - 0.25, L]]) cb.box(paintMat(c, 0.85, 0), F, s0, s1, -0.01, 0.03, g, g + y); };
  const h848 = house(cb, {
    a: [-32.2, 438.1], b: [-33.9, 431.2], ring: [[-33.9, 431.2], [-32.2, 438.1], [-38.7, 439.9], [-40.6, 433.0]],
    eave: 3.1, wall: white, plinth: { y: 0.3, c: '#9a9e9e' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 0.95, h: 1.2, col: '#2f5a3c', fill: 'louvres', frame: mf },
      { kind: 'door', s: 2.9, w: 0.9, y0: 0.05, h: 2.2, col: '#2f5a3c', fill: 'panels', frame: mf },
      { kind: 'win', s: 4.4, w: 1.0, y0: 0.95, h: 1.2, col: '#f2f2ee', fill: 'iron', frame: mf },
      roller(6.2, 1.0, 0.9, 1.15, gf, '#efefea', 0.7),
    ],
  });
  strip(h848.F, h848.L, h848.g, 3.1, '#d9a640'); eave(cb, h848.F, h848.L, h848.g, 3.1);
  const h847 = house(cb, {
    a: [-33.9, 431.2], b: [-35.9, 423.7], ring: [[-35.9, 423.7], [-33.9, 431.2], [-40.6, 433.0], [-42.6, 425.5]],
    eave: 3.1, wall: white, plinth: { y: 0.3, c: '#9a9e9e' },
    openings: [
      roller(1.0, 1.0, 0.95, 1.15, gf, '#efefea', 0.75),
      { kind: 'door', s: 2.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: gf },
      roller(4.1, 1.0, 0.95, 1.15, gf, '#efefea', 0.75),
      { kind: 'win', s: 6.4, w: 1.0, y0: 0.95, h: 1.2, col: '#6a4a32', fill: 'louvres', frame: mf },
    ],
  });
  strip(h847.F, h847.L, h847.g, 3.1, '#8a8e90'); eave(cb, h847.F, h847.L, h847.g, 3.1);

  // ---- w717516793 (south front, s from the west) ----
  const crazy = mats.stone('#d8ccb4');
  const lat = textTex(64, 64, (x) => { x.fillStyle = '#5a5e62'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#f2f2ee'; x.lineWidth = 5; for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } });
  lat.wrapS = lat.wrapT = THREE.RepeatWrapping; lat.repeat.set(3, 8);
  const h793 = house(cb, {
    a: [-10.2, 446.0], b: [9.6, 440.4], ring: [[9.6, 440.4], [-10.2, 446.0], [-14.1, 432.2], [0.6, 428.1], [5.7, 426.7]],
    eave: 14.5, wall: white, base: { y: 0.7, m: crazy, uv: 0.8 },
    openings: [
      ...[1.6, 4.2, 7.2].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 0.9, h: 1.35, col: '#f2f2ee', fill: 'louvres', frame: wf })),
      { kind: 'door', s: 9.7, w: 1.0, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'iron', frame: { c: '#d8c8a8', w: 0.16, stone: true } },
      ...[12.1, 14.6, 17.2, 19.4].map((s) => roller(s, 0.9, 1.3, 1.3, wf)),
      ...[1.6, 4.2, 7.2, 12.1, 14.6, 17.2, 19.4].flatMap((s) => [3.4, 6.3, 9.2, 12.0].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.35 }))),
    ],
    balconies: [3.25, 6.15, 9.05, 11.85].flatMap((y) => [{ s0: 0.6, s1: 8.4, y, d: 1.0, solid: 0.9, front: '#f4f3ee', rail: '#8a5a32', edge: '#e8e6e0' }, { s0: 11.0, s1: 20.2, y, d: 1.0, rail: '#2a2c2e', edge: '#e8e6e0' }]),
  });
  cb.plane(new THREE.MeshStandardMaterial({ map: lat, roughness: 0.8 }), h793.F, 9.7, 0.03, h793.g + 8.0, 1.3, 9.5);

  // ---- w717516794 (south front, s from the west) ----
  const pink = mats.stone('#d8a898');
  const h794 = house(cb, {
    a: [9.6, 440.4], b: [28.2, 435.3], ring: [[28.2, 435.3], [9.6, 440.4], [5.7, 426.7], [24.4, 421.5]],
    eave: 14.9, wall: white, base: { y: 3.0, m: pink, uv: 0.8 },
    openings: [
      ...[1.8, 3.9].map((s) => roller(s, 0.9, 1.2, 1.3, wf)),
      { kind: 'win', s: 6.6, w: 2.6, y0: 0.35, h: 2.4, col: '#2a2c2e', cols: 2, rows: 1, frame: { c: '#2a2c2e', w: 0.1 } },
      { kind: 'door2', s: 10.2, w: 2.8, y0: 0.0, h: 3.0, col: '#151515', fill: 'glass', cols: 1, rows: 1, frame: 'none', depth: 4.0 },   // the open passage
      ...[13.2, 15.8, 18.0].map((s) => roller(s, 0.9, 1.2, 1.3, wf)),
      ...[1.8, 4.6, 7.4, 10.2, 13.2, 15.8, 18.0].flatMap((s) => [3.6, 6.5, 9.4, 12.2].map((y0) => roller(s, y0, 1.3, 1.3, wf, '#efefea', 0.5))),
    ],
  });
  // the lantern by the passage
  cb.box(paintMat('#2a2c2e', 0.5, 0.3), h794.F, 11.95, 12.15, 0, 0.25, h794.g + 2.4, h794.g + 2.75);
}

const mod: RefModule = {
  name: 'sgoncalo-jacinto-south',
  ids: [377168836, 377168837, 377168835, 377168834, 377168840, 377168839, 377174342, 377271842, 377271847, 377271848, 717516793, 717516794],
  build,
};
export default mod;

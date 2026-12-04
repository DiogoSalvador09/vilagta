// Rua Barão do Rio Zêzere 17 / 18, Rua António Capa 39 / 44 and the António Capa side of Sousa Martins 108, Rua da
// Princesa 109 / 111, Rua José Barão 60 and Rua de Ayamonte 17, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Rio Zêzere 17 (OSM 282035213), east front (s from the south): white with bold blue pilasters and a blue base: the
//    grille door and the window in blue frames, a blue capital on the parapet between them.
//  - Rio Zêzere 18 (287037310), west front (s from the north): a window and the hairdresser's door "18", ochre frames.
//  - António Capa 44 (282035214), west front (s from the north): single storey under a tiled roof: a window, the brown
//    door, a window.
//  - Sousa Martins 108 seen from António Capa (282020997's east side, built here as a front only): salmon pink, white
//    eared stone surrounds with keystones, a white cornice and a balustrade: the tall window with a fanlight, the carved
//    wooden door under an arch, a window. António Capa 39 (294799095), the white notch at its corner: a door.
//  - Princesa 109 (287033948), east front (s from the south): pinkish beige under a curved gable: the white double door
//    with scrolled grilles in a stone frame, the window with its roller shutter.
//  - Princesa 111 (287033949): white under tiles, a light-blue base and light-blue frames: the grille door, the window;
//    an ochre strip at the north end.
//  - José Barão 60 (287033928), west front (s from the north): white, two storeys, a scalloped tile row between them,
//    slate plinth: the wooden window and the wooden door "60" in grey frames; wooden windows upstairs.
//  - Ayamonte 17 (282035218), north front (s from the east): peeling white render: the window on a stone sill, the
//    grille door.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#e9e6dc', w: 0.2, stone: true };
  const scal = (F: Fr, g: number, L: number, y: number) => { for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.06, g + y); };
  // ---- Rio Zêzere 17 (east front, s from the south) ----
  const blue = '#2a4fc0', bf = { c: blue, w: 0.2 };
  const h17 = house(cb, {
    a: [-49.2, -186.5], b: [-51.3, -193.8], ring: [[-49.2, -186.5], [-51.3, -193.8], [-62.7, -190.8], [-64.9, -190.2], [-64.7, -189.3], [-64.0, -187.1], [-60.8, -188.0], [-59.5, -183.7]],
    eave: 3.1, parapet: 3.7, wall: W, plinth: { y: 0.3, c: blue },
    bands: [{ y0: 0, y1: 3.7, c: blue, s0: 0, s1: 0.3 }, { y0: 0, y1: 3.7, c: blue, s0: 4.85, s1: 5.15 }, { y0: 3.1, y1: 3.7, c: blue, s0: 2.35, s1: 2.65 }],
    openings: [
      { kind: 'door', s: 0.9, w: 0.75, y0: 0.05, h: 2.25, col: '#3a2a22', fill: 'iron', frame: bf },
      { kind: 'win', s: 3.7, w: 1.0, y0: 0.95, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: bf },
    ],
  });
  for (const s of [0.15, 2.5, 5.0]) cb.box(paintMat(blue, 0.6, 0), h17.F, s - 0.22, s + 0.22, -0.02, 0.12, h17.g + 3.0, h17.g + 3.25);
  // ---- Rio Zêzere 18 (west front, s from the north) ----
  const och = { c: '#e0b04a', w: 0.18 };
  house(cb, {
    a: [-43.8, -195.8], b: [-43.0, -193.2], ring: [[-43.8, -195.8], [-43.0, -193.2], [-34.2, -195.8], [-35.0, -198.4], [-38.3, -197.5]],
    eave: 3.0, parapet: 3.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 0.55, w: 0.65, y0: 1.0, h: 1.3, col: '#efefea', cols: 1, rows: 2, frame: och },
      { kind: 'door', s: 1.8, w: 0.8, y0: 0.05, h: 2.3, col: '#d9dcda', fill: 'glass', cols: 2, rows: 4, frame: och },
    ],
  });
  // ---- António Capa 44 (west front, s from the north) ----
  const h44 = house(cb, {
    a: [-75.1, -186.3], b: [-73.4, -179.8], ring: [[-75.1, -186.3], [-73.4, -179.8], [-64.1, -182.4], [-65.8, -189.0], [-69.2, -188.0]],
    eave: 3.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 0.75, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.2, col: '#7a5a3a', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.0, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  rangeRoof(cb, h44.F, h44.L, 6.0, h44.g + 3.0, 1.6, 0.3, '#a8644a');
  // ---- Sousa Martins 108's António Capa side (east front, s from the south; the mass is built with 108) ----
  const ring108: [number, number][] = [[-101.9, -167.7], [-100.2, -162.7], [-91.6, -165.2], [-92.9, -170.1], [-87.9, -171.4], [-86.5, -166.4], [-79.5, -168.3], [-82.2, -178.4], [-84.6, -177.7], [-85.3, -180.0], [-82.8, -180.7], [-83.4, -183.0], [-94.5, -180.0], [-104.5, -177.3]];
  const e108 = house(cb, {
    a: [-79.5, -168.3], b: [-82.2, -178.4], ring: ring108, mass: false, roof: false,
    eave: 3.6, parapet: 4.5, wall: mats.plaster('#e8937c'), plinth: { y: 0.5, c: '#e9e6dc', stone: true }, cornice: '#f3f0ea',
    bands: [{ y0: 0, y1: 4.5, c: '#f3f0ea', s0: 10.15, s1: 10.45 }],
    openings: [
      { kind: 'win', s: 5.8, w: 1.0, y0: 0.9, h: 1.6, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#6a4a32', w: 0.08 } },
      { kind: 'win', s: 5.8, w: 1.0, y0: 2.6, h: 0.5, col: '#efefea', cols: 3, rows: 1, frame: { c: '#6a4a32', w: 0.08 } },
      { kind: 'door', s: 8.2, w: 0.95, y0: 0.05, h: 2.7, col: '#6a3a22', fill: 'iron', frame: stone, arch: 0.3 },
      { kind: 'win', s: 9.5, w: 0.6, y0: 1.0, h: 1.3, col: '#efefea', cols: 1, rows: 3, frame: stone },
    ],
  });
  cb.box(paintMat('#e9e6dc', 0.7, 0), e108.F, 5.0, 6.6, -0.01, 0.1, e108.g + 0.75, e108.g + 3.25);
  cb.box(mats.plaster('#e8937c'), e108.F, 5.2, 6.4, 0, 0.11, e108.g + 0.85, e108.g + 3.15);
  for (let s = 0.3; s < 10.1; s += 0.28) cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.55, 8), e108.F, s, -0.05, e108.g + 3.95);
  const h39 = house(cb, {
    a: [-82.2, -178.4], b: [-82.8, -180.7], ring: [[-82.2, -178.4], [-82.8, -180.7], [-85.3, -180.0], [-84.6, -177.7]],
    eave: 3.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [{ kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.2, col: '#7a5a3a', fill: 'panels', frame: wf }],
  });
  void h39;
  // ---- Princesa 109 and 111 (east fronts, s from the south) ----
  const h109 = house(cb, {
    a: [14.2, -196.8], b: [12.8, -201.8], ring: [[14.2, -196.8], [12.8, -201.8], [4.1, -199.5], [2.9, -199.2], [4.2, -194.2]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#ead9cf'), plinth: { y: 0.4, c: '#ddd2c6' }, cornice: '#f1ebe4',
    openings: [
      { kind: 'door2', s: 1.4, w: 1.0, y0: 0.05, h: 2.45, col: '#f3f3ef', fill: 'iron', frame: stone },
      { kind: 'win', s: 3.9, w: 0.85, y0: 1.0, h: 1.3, col: '#efefea', frame: stone, shutter: 0.9 },
    ],
  });
  const gable = new THREE.Shape(); gable.moveTo(0, 0); gable.lineTo(3.6, 0); gable.quadraticCurveTo(3.2, 0.3, 2.6, 0.6); gable.quadraticCurveTo(1.8, 1.0, 1.0, 0.6); gable.quadraticCurveTo(0.4, 0.3, 0, 0);
  cb.geo(mats.plaster('#ead9cf'), new THREE.ExtrudeGeometry(gable, { depth: 0.25, bevelEnabled: false }), h109.F, 0.8, -0.25, h109.g + 4.0);
  const lb = '#8fb8e0', lbf = { c: lb, w: 0.2 };
  const h111 = house(cb, {
    a: [12.8, -201.8], b: [11.5, -206.7], ring: [[12.8, -201.8], [11.5, -206.7], [2.9, -204.6], [4.1, -199.5]],
    eave: 3.2, wall: W, plinth: { y: 0.6, c: lb }, roof: false, bands: [{ y0: 0, y1: 3.2, c: '#e0b04a', s0: 4.75, s1: 5.07 }],
    openings: [
      { kind: 'door', s: 1.3, w: 0.75, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'iron', frame: lbf },
      { kind: 'win', s: 3.4, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: lbf },
    ],
  });
  rangeRoof(cb, h111.F, h111.L, 8.0, h111.g + 3.2, 1.7, 0.3, '#9a6a52');
  // ---- José Barão 60 (west front, s from the north) ----
  const h60 = house(cb, {
    a: [-10.7, -201.2], b: [-9.4, -196.4], ring: [[-10.7, -201.2], [-9.4, -196.4], [-1.7, -200.5], [1.1, -201.3], [0.4, -204.2], [-0.4, -204.0], [-4.1, -202.9]],
    eave: 6.2, wall: W, plinth: { y: 0.9, c: '#76808c' },
    openings: [
      { kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.25, col: '#6a3a22', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 4.0, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a28', fill: 'panels', frame: grey },
      { kind: 'win', s: 1.6, w: 0.7, y0: 4.2, h: 1.1, col: '#6a3a22', cols: 2, rows: 2, frame: grey },
      { kind: 'win', s: 4.0, w: 0.7, y0: 4.2, h: 1.1, col: '#6a3a22', cols: 2, rows: 2, frame: grey },
    ],
  });
  scal(h60.F, h60.g, h60.L, 3.15);
  // ---- Ayamonte 17 (north front, s from the east) ----
  house(cb, {
    a: [-64.4, -197.1], b: [-71.1, -195.3], ring: [[-64.4, -197.1], [-71.1, -195.3], [-69.2, -188.0], [-65.8, -189.0], [-64.7, -189.3], [-64.9, -190.2], [-62.7, -190.8]],
    eave: 3.4, wall: mats.weathered('#f0eee8'), wallUV: 2.5, plinth: { y: 0.3, c: '#e2dfd8' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 3.6, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#e9e6dc', w: 0.1, stone: true, sill: true } },
      { kind: 'door', s: 5.8, w: 0.8, y0: 0.05, h: 2.35, col: '#c9ccce', fill: 'iron', frame: { c: '#d8d8d4', w: 0.08 } },
    ],
  });
}

const mod: RefModule = { name: 'riozezere-17-princesa-109', ids: [282035213, 287037310, 282035214, 294799095, 287033948, 287033949, 287033928, 282035218], build };
export default mod;

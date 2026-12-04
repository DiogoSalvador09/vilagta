// Rua António Capa 41 / 46, Rua Barão do Rio Zêzere 19, Rua de Ayamonte 11 / 13, Rua José Barão 49 / 51 and Rua Dr.
// Sousa Martins 110 / 133, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the
// photos show them.
//  - António Capa 46 (OSM 282035217), north front (s from the east): peeling white render under a crenellated
//    parapet: a door and a window with its roller shutter in stone frames, a lantern on the corner.
//  - António Capa 41 (294799094), east front (s from the south): white under a tiled roof with a dormer, wide dark grey
//    frames: the wooden window, the wooden glazed door.
//  - Rio Zêzere 19 (282035220), north front (s from the east): a long peeling white wall, a grey glazed door at the end.
//  - Ayamonte 13 (287037309), west front (s from the north): white: two small windows with red casements, a lantern.
//  - Ayamonte 11 (374259861), north front (s from the east): peeling white render under a tiled eave: the brown louvred
//    door and a window, both in stone frames.
//  - José Barão 49 / 51 (287037322), north and east fronts: three storeys; the ground floor pale ochre over pale marble
//    under a terracotta canopy: the yellow glazed door between strips of blue-and-white tiles under a white hood, the
//    red glazed double doors (north); a roller window, the wide glass shopfront, a door (east); white floors above with
//    roller windows and a white-railed balcony.
//  - Sousa Martins 110 (282020998), north front (s from the east): white under a tiled roof with a dormer, wooden
//    windows in wide grey frames.
//  - Sousa Martins 133 (281803675), east front (s from the south): white with a cobalt base, cobalt corners and frames,
//    under tiles: the white door with an arched head, the window.
import * as THREE from 'three';
import { type Fr, type P, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), old = mats.weathered('#f0eee8'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const dgf = { c: '#5c6164', w: 0.26 };
  const tiles = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  const crenels = (F: Fr, g: number, L: number, y: number) => { for (let s = 0.2; s < L - 0.3; s += 0.9) cb.box(W, F, s, s + 0.45, -0.1, 0.02, g + y, g + y + 0.3); };
  const dormer = (F: Fr, g: number, s: number, y: number) => {
    cb.box(mats.plaster('#f2f1ec'), F, s - 0.7, s + 0.7, -1.6, -0.5, g + y, g + y + 1.5);
    cb.box(paintMat('#6a3a22', 0.6, 0), F, s - 0.35, s + 0.35, -0.52, -0.48, g + y + 0.25, g + y + 1.2);
    const sh = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0.85, 0), new THREE.Vector2(0, 0.6)]);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b8664a', roughness: 0.85, side: THREE.DoubleSide }), new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false }), F, s, -1.75, g + y + 1.5);
  };
  // ---- António Capa 46 (north front, s from the east) ----
  const h46 = house(cb, {
    a: [-71.1, -195.3], b: [-77.3, -193.7], ring: [[-71.1, -195.3], [-77.3, -193.7], [-75.1, -186.3], [-69.2, -188.0]],
    eave: 3.6, parapet: 4.0, wall: old, wallUV: 2.5, plinth: { y: 0.5, c: '#d6d0c2' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.75, y0: 0.05, h: 2.2, col: '#d9dcda', fill: 'panels', frame: stone },
      { kind: 'win', s: 2.6, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: stone, shutter: 0.95 },
    ],
  });
  crenels(h46.F, h46.g, h46.L, 4.0);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.38, 0.22), h46.F, h46.L - 0.3, 0.45, h46.g + 3.0);
  // ---- António Capa 41 (east front, s from the south) ----
  const h41 = house(cb, {
    a: [-83.4, -183.0], b: [-85.7, -191.3], ring: [[-83.4, -183.0], [-85.7, -191.3], [-96.9, -188.4], [-94.5, -180.0]],
    eave: 3.3, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.25, col: '#7a3a22', cols: 2, rows: 2, frame: dgf },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.35, col: '#7a3a22', fill: 'glass', cols: 2, rows: 4, frame: dgf },
    ],
  });
  rangeRoof(cb, h41.F, h41.L, 8.0, h41.g + 3.3, 1.7, 0.3, '#b8664a');
  cb.box(paintMat('#5c6164', 0.7, 0), h41.F, 0, h41.L, 0, 0.12, h41.g + 3.1, h41.g + 3.3);
  dormer(h41.F, h41.g, 2.6, 3.4);
  // ---- Rio Zêzere 19 (north front, s from the east) ----
  const h19 = house(cb, {
    a: [-53.1, -200.3], b: [-61.3, -198.0], ring: [[-53.1, -200.3], [-61.3, -198.0], [-60.8, -196.2], [-62.6, -195.6], [-63.1, -197.5], [-64.4, -197.1], [-62.7, -190.8], [-51.3, -193.8]],
    eave: 3.6, parapet: 4.0, wall: old, wallUV: 2.5, plinth: { y: 0.6, c: '#dcd8cc' },
    openings: [{ kind: 'door', s: 7.8, w: 0.8, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: wf }],
  });
  crenels(h19.F, h19.g, h19.L, 4.0);
  // ---- Ayamonte 13 (west front, s from the north) and 11 (north front, s from the east) ----
  const h13 = house(cb, {
    a: [-44.5, -202.7], b: [-42.7, -196.1], ring: [[-44.5, -202.7], [-42.7, -196.1], [-38.3, -197.5], [-39.7, -202.1], [-40.4, -201.9], [-41.0, -203.7]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [4.6, 5.8].map((s): Opening => ({ kind: 'win', s, w: 0.55, y0: 1.1, h: 0.9, col: '#a8202a', cols: 2, rows: 1, frame: { c: '#ecebe6', w: 0.12 } })),
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.38, 0.22), h13.F, 3.8, 0.45, h13.g + 2.9);
  const h11 = house(cb, {
    a: [-35.5, -205.2], b: [-41.0, -203.7], ring: [[-35.5, -205.2], [-41.0, -203.7], [-40.4, -201.9], [-39.7, -202.1], [-38.3, -197.5], [-35.0, -198.4], [-33.7, -198.8]],
    eave: 3.3, wall: old, wallUV: 2.5, plinth: { y: 0.6, c: '#c9bfb6' }, roof: false,
    openings: [
      { kind: 'door', s: 2.4, w: 0.7, y0: 0.05, h: 2.3, col: '#6a4a2a', fill: 'louvres', frame: { c: '#e2d3a8', w: 0.2, stone: true } },
      { kind: 'win', s: 4.4, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#e2d3a8', w: 0.2, stone: true } },
    ],
  });
  tiles(h11.F, h11.g, h11.L, 3.3);
  // ---- José Barão 49 / 51 ----
  const ring49: P[] = [[-35.5, -205.2], [-32.3, -206.1], [-31.7, -204.1], [-30.1, -204.6], [-30.7, -206.6], [-20.9, -209.3], [-20.6, -208.3], [-23.1, -207.7], [-22.6, -206.1], [-20.2, -206.7], [-17.4, -197.0], [-25.0, -194.9], [-25.9, -197.9], [-28.2, -197.3], [-28.8, -199.1], [-33.4, -197.8], [-33.7, -198.8]];
  const och = mats.plaster('#e9d29a'), base = { y: 3.0, m: och }, mar = { y: 0.9, c: '#e6e2d8', stone: true };
  const upN: Opening[] = [], upE: Opening[] = [];
  for (const y0 of [3.9, 6.7]) { for (const s of [2.0, 5.0, 8.0]) upN.push({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); for (const s of [4.3, 6.4, 8.4]) upE.push({ kind: s === 8.4 ? 'french' : 'win', s, w: 1.0, y0: s === 8.4 ? y0 - 0.5 : y0, h: s === 8.4 ? 2.0 : 1.3, col: '#efefea', frame: wf, shutter: 0.6 }); }
  const n49 = house(cb, {
    a: [-20.9, -209.3], b: [-30.7, -206.6], ring: ring49, mass: false, roof: false, eave: 9.6, wall: W, base, plinth: mar,
    openings: [
      { kind: 'door', s: 6.2, w: 0.9, y0: 0.05, h: 2.4, col: '#d9b84a', fill: 'glass', cols: 2, rows: 4, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door2', s: 8.9, w: 2.0, y0: 0.05, h: 2.4, col: '#b84a3a', fill: 'glass', cols: 2, rows: 2, frame: { c: '#b84a3a', w: 0.08 } },
      ...upN,
    ],
  });
  for (const s of [5.6, 6.8]) cb.box(mats.tiles('#4a6fa8', 0.1), n49.F, s - 0.12, s + 0.12, -0.01, 0.03, n49.g + 0.05, n49.g + 2.45);
  cb.box(paintMat('#f3f2ee', 0.7, 0), n49.F, 5.4, 7.0, 0, 0.35, n49.g + 2.5, n49.g + 2.85);
  const e49 = house(cb, {
    a: [-17.4, -197.0], b: [-20.2, -206.7], ring: ring49, mass: false, roof: false, eave: 9.6, wall: W, base, plinth: mar,
    openings: [
      { kind: 'win', s: 4.3, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 7.0, w: 2.9, y0: 0.5, h: 2.1, col: '#dfe6ea', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'door', s: 9.1, w: 0.75, y0: 0.05, h: 2.4, col: '#c9a86a', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...upE,
    ],
    balconies: [3.4, 6.2].map((y) => ({ s0: 7.4, s1: 9.6, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  for (const F of [n49.F, e49.F]) { const L = F === n49.F ? n49.L : e49.L; cb.box(paintMat('#c0603e', 0.7, 0), F, 0, L, 0, 1.0, n49.g + 3.0, n49.g + 3.25); }
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring49, 0.3), n49.g - 0.5, n49.g + 9.6);
  // ---- Sousa Martins 110 (north front, s from the east) ----
  const h110 = house(cb, {
    a: [-96.9, -188.4], b: [-106.4, -185.9], ring: [[-96.9, -188.4], [-106.4, -185.9], [-104.2, -177.3], [-94.5, -180.0]],
    eave: 3.1, wall: W, plinth: { y: 0.2, c: '#d6d3cb' }, roof: false,
    openings: [1.5, 8.3].map((s): Opening => ({ kind: 'win', s, w: 0.85, y0: 0.9, h: 1.3, col: '#7a3a22', cols: 2, rows: 1, frame: dgf })),
  });
  rangeRoof(cb, h110.F, h110.L, 8.4, h110.g + 3.1, 1.9, 0.3, '#b8664a');
  dormer(h110.F, h110.g, 4.4, 3.3);
  // ---- Sousa Martins 133 (east front, s from the south) ----
  const cob = '#2a5fae', cf = { c: cob, w: 0.2 };
  const h133 = house(cb, {
    a: [-111.1, -169.5], b: [-112.2, -173.5], ring: [[-111.1, -169.5], [-112.2, -173.5], [-116.5, -172.3], [-120.4, -171.3], [-119.3, -167.3]],
    eave: 3.1, wall: W, plinth: { y: 0.7, c: cob }, roof: false,
    bands: [{ y0: 0, y1: 3.1, c: cob, s0: 0, s1: 0.2 }, { y0: 0, y1: 3.1, c: cob, s0: 3.95, s1: 4.15 }, { y0: 2.9, y1: 3.1, c: cob, p: 0.04 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'panels', frame: cf, arch: 0.25 },
      { kind: 'win', s: 3.0, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 1, frame: cf },
    ],
  });
  rangeRoof(cb, h133.F, h133.L, 8.0, h133.g + 3.1, 1.7, 0.3, '#b8664a');
}

const mod: RefModule = { name: 'capa-41-46-josebarao-49', ids: [282035217, 294799094, 282035220, 287037309, 374259861, 287037322, 282020998, 281803675], build };
export default mod;

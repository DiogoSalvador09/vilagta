// Rua da Princesa 99 / 101, Rua José Barão 43 / 50 / 52 and Rua Barão do Rio Zêzere 6 / 9, from Diogo's photos (Street
// View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Princesa 99 (OSM 287033943), east front (s from the south): white, a tiled roof with a dormer: the wooden glazed
//    double door in a wide grey frame.
//  - The shed at the corner of the demolished lot (374256599) is gone: the photo shows only the fence there.
//  - Princesa 101 (287033944): white under a tiled eave, grey plinth: the wooden double door "101" with scrolled grilles
//    in a stone frame, the window.
//  - José Barão 50 (287033938), west front (s from the north): white, two storeys, grey marble plinth: the white door
//    "50", the window; windows upstairs.
//  - José Barão 52 (287033936): white, a dark-grey plinth and dark-grey frames: the white door, the window with lace;
//    dark-framed windows upstairs.
//  - José Barão 43 (287037324), east front (s from the south): salmon pink, two storeys, a stone-grey strip at the south
//    end with the white door: white-framed windows, a wide one at the north end; a lantern between.
//  - Rio Zêzere 6 (287037318), west front (s from the north): white under a scalloped tiled eave, grey marble plinth:
//    the window with its roller shutter, the grey glazed door in a marble frame.
//  - Rio Zêzere 9 (282035211), east front (s from the south): white, two storeys, two blue-grey strips and a band: brown
//    louvred shutters, the brown glazed door.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', dk = '#4f5560', marble = '#6f777c', wf = { c: '#ecebe6', w: 0.08 };
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- Princesa 99 and 101 (east fronts, s from the south) ----
  const h99 = house(cb, {
    a: [21.1, -171.8], b: [19.7, -176.7], ring: [[21.1, -171.8], [19.7, -176.7], [13.0, -174.9], [11.6, -174.5], [12.9, -169.6]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: gr }, roof: false,
    openings: [{ kind: 'door2', s: 2.6, w: 1.0, y0: 0.05, h: 2.35, col: '#8a4a22', fill: 'glass', cols: 2, rows: 4, frame: { c: '#7d8386', w: 0.3 } }],
  });
  rangeRoof(cb, h99.F, h99.L, 8.2, h99.g + 3.4, 1.6, 0.3, '#b5654a');
  cb.box(mats.plaster('#f2f1ec'), h99.F, 1.8, 3.4, -2.4, -1.3, h99.g + 3.6, h99.g + 5.2);
  const h101 = house(cb, {
    a: [19.7, -176.7], b: [18.2, -182.0], ring: [[19.7, -176.7], [18.2, -182.0], [11.6, -180.2], [13.0, -174.9]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: '#c3c6c4' }, roof: false,
    openings: [
      { kind: 'door2', s: 2.1, w: 1.0, y0: 0.05, h: 2.4, col: '#9a5428', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12, stone: true } },
      { kind: 'win', s: 4.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#d8d6cf', w: 0.12 } },
    ],
  });
  eave(h101.F, h101.g, h101.L, 3.3);
  // ---- José Barão 50 and 52 (west fronts, s from the north) ----
  house(cb, {
    a: [-3.8, -175.9], b: [-2.5, -171.2], ring: [[-3.8, -175.9], [-2.5, -171.2], [6.6, -173.6], [5.3, -178.3]],
    eave: 6.2, wall: W, plinth: { y: 0.65, c: marble, stone: true },
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.9, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 1.4, w: 0.9, y0: 3.9, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 3.6, w: 0.8, y0: 3.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
  });
  const dkf = { c: dk, w: 0.24 };
  house(cb, {
    a: [-5.1, -180.8], b: [-3.8, -175.9], ring: [[-5.1, -180.8], [-3.8, -175.9], [5.3, -178.3], [6.2, -178.6], [4.9, -183.4], [3.2, -183.0]],
    eave: 6.0, wall: W, plinth: { y: 0.9, c: dk }, bands: [{ y0: 3.2, y1: 3.35, c: dk, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: dkf },
      { kind: 'win', s: 3.2, w: 0.85, y0: 1.0, h: 1.1, col: '#f2f2ee', cols: 2, rows: 1, frame: dkf },
      { kind: 'win', s: 1.0, w: 0.8, y0: 4.0, h: 1.0, col: '#efefea', frame: dkf },
      { kind: 'win', s: 3.2, w: 0.85, y0: 4.0, h: 1.0, col: '#efefea', frame: dkf },
    ],
  });
  // ---- José Barão 43: salmon pink (east front, s from the south) ----
  const h43 = house(cb, {
    a: [-12.0, -175.7], b: [-14.5, -185.9], ring: [[-12.0, -175.7], [-14.5, -185.9], [-23.8, -183.5], [-21.2, -173.4], [-19.6, -173.8]],
    eave: 7.4, wall: mats.plaster('#ebb7a0'), plinth: { y: 0.5, c: '#cfc6b6', stone: true }, cornice: '#e3ad95',
    bands: [{ y0: 0, y1: 7.4, c: '#a8a397', s0: 0, s1: 1.3 }, { y0: 3.4, y1: 3.55, c: '#e3ad95', p: 0.03 }],
    openings: [
      { kind: 'door', s: 0.65, w: 0.75, y0: 0.05, h: 2.25, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 0.65, w: 0.6, y0: 4.2, h: 1.0, col: '#efefea', cols: 1, rows: 2, frame: wf },
      ...[2.7, 5.0].flatMap((s) => [0.9, 4.2].map((y0) => ({ kind: 'win' as const, s, w: 0.95, y0, h: 1.2, col: '#4a3a30', cols: 2, rows: 2, frame: { c: '#f3f2ee', w: 0.1 } }))),
      ...[0.9, 4.2].map((y0) => ({ kind: 'win' as const, s: 8.0, w: 1.6, y0, h: 1.3, col: '#4a3a30', cols: 3, rows: 2, frame: { c: '#f3f2ee', w: 0.1 } })),
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.4, 0.24), h43.F, 6.5, 0.45, h43.g + 3.0);
  // ---- Rio Zêzere 6 (west front, s from the north) ----
  const h6 = house(cb, {
    a: [-38.1, -176.7], b: [-36.1, -169.4], ring: [[-38.1, -176.7], [-36.1, -169.4], [-26.0, -172.4], [-25.3, -172.5], [-26.6, -177.0], [-29.8, -176.1], [-30.6, -178.9]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: marble, stone: true }, roof: false,
    openings: [
      { kind: 'win', s: 2.4, w: 1.1, y0: 1.0, h: 1.25, col: '#efefea', frame: { c: '#d8d6cf', w: 0.12, stone: true }, shutter: 0.95 },
      { kind: 'door', s: 5.5, w: 0.8, y0: 0.05, h: 2.3, col: '#b9bcbc', fill: 'glass', cols: 1, rows: 2, frame: { c: '#9aa1a5', w: 0.12, stone: true } },
    ],
  });
  eave(h6.F, h6.g, h6.L, 3.3);
  // ---- Rio Zêzere 9 (east front, s from the south) ----
  const bg = '#5f6f86', brown = '#5a3a2a';
  house(cb, {
    a: [-44.7, -170.0], b: [-46.6, -177.0], ring: [[-44.7, -170.0], [-46.6, -177.0], [-55.7, -174.6], [-53.8, -167.7], [-52.4, -168.0]],
    eave: 6.2, wall: W, plinth: { y: 0.35, c: '#d6d3cb' },
    bands: [
      // the strips run round the openings, never over them
      ...[[2.0, 2.1], [2.9, 3.0], [4.1, 4.2], [4.98, 5.1]].map(([s0, s1]) => ({ y0: 0, y1: 6.2, c: bg, s0, s1 })),
      { y0: 2.4, y1: 6.2, c: bg, s0: 2.1, s1: 2.9 },
      ...[[0, 0.85], [2.25, 3.75], [5.15, 6.2]].map(([y0, y1]) => ({ y0, y1, c: bg, s0: 4.2, s1: 4.98 })),
      { y0: 3.0, y1: 3.15, c: bg, s0: 0, s1: 2.0 }, { y0: 3.0, y1: 3.15, c: bg, s0: 3.0, s1: 4.1 }, { y0: 3.0, y1: 3.15, c: bg, s0: 5.1, s1: 7.3 },
    ],
    openings: [
      { kind: 'door', s: 2.5, w: 0.75, y0: 0.05, h: 2.3, col: brown, fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 4.6, w: 0.75, y0: 0.9, h: 1.3, col: brown, fill: 'louvres', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 4.6, w: 0.75, y0: 3.8, h: 1.3, col: brown, fill: 'louvres', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 1.2, w: 0.6, y0: 3.8, h: 1.2, col: '#efefea', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
}

const mod: RefModule = { name: 'princesa-99-josebarao-43-52', ids: [287033943, 374256599, 287033944, 287033938, 287033936, 287037324, 287037318, 282035211], build };
export default mod;

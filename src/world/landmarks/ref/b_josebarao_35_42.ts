// Rua José Barão 35 - 42, Rua Doutor Manuel d'Arriaga 9 / 11, Largo António Aleixo 9 and Rua António Capa 34, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - José Barão 35 (OSM 374248831): white under a tiled eave: the white glazed door, the white louvred window.
//  - José Barão 37 (374248830) and Manuel d'Arriaga 9 (374248829), the corner house: grey pilasters, ochre panels in
//    grey frames along the parapet, windows and a door under grey surrounds with arched heads, a lantern.
//  - José Barão 42 (286402183): the wide window with its curtains and the brown door in stone frames.
//  - Manuel d'Arriaga 11 (374248828): a parapet of white slats; the white door.
//  - Largo António Aleixo 9 (282035247): white under a hipped tiled roof: the green window in its grey frame.
//  - António Capa 34 (282035222): two storeys, weathered grey render on the north half upstairs, a marble plinth:
//    windows with blue sills, a roller shutter, the aluminium glazed door, the brown door.
import { type Fr, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d5cdba', w: 0.16, stone: true }, grey = { c: '#8f9496', w: 0.2 };
  const plinth = { y: 0.5, c: '#9a9e9f' };
  const ochrePanels = (F: Fr, g: number, L: number, y: number) => {
    for (const [s0, s1] of [[0.5, L / 2 - 0.2], [L / 2 + 0.2, L - 0.5]] as const) {
      cb.box(paintMat('#8f9496', 0.7, 0), F, s0, s1, -0.01, 0.04, g + y, g + y + 0.7);
      cb.box(paintMat('#e8b45a', 0.7, 0), F, s0 + 0.1, s1 - 0.1, 0.04, 0.05, g + y + 0.1, g + y + 0.6);
    }
  };
  // ---- 35 ----
  const h35 = house(cb, {
    a: [-0.8, -135.3], b: [-2.5, -141.3], ring: [[-0.8, -135.3], [-2.5, -141.3], [-12.6, -138.6], [-12.3, -137.6], [-14.1, -137.1], [-12.7, -132.1], [-7.0, -133.6]],
    eave: 3.0, wall: W, plinth, roof: false,
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.2, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 3.5, w: 0.75, y0: 0.95, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: stone },
    ],
  });
  rangeRoof(cb, h35.F, h35.L, 6.0, h35.g + 3.0, 1.3, 0.35, '#8f5a44');
  // ---- 37 / 9: the corner house (José Barão east front s from the south; Manuel d'Arriaga north front s from the east) ----
  const ring37: [number, number][] = [[-2.5, -141.3], [-4.6, -149.1], [-11.4, -147.3], [-15.7, -146.1], [-13.6, -138.4], [-12.6, -138.6], [-9.3, -139.5]];
  const arched = { c: '#8f9496', w: 0.18 };
  const e37 = house(cb, {
    a: ring37[0], b: ring37[1], ring: ring37, mass: false, eave: 3.7, parapet: 4.4, wall: W, plinth: { y: 0.5, c: '#8f9496' },
    bands: [{ y0: 0, y1: 4.4, c: '#8f9496', s0: 0, s1: 0.3 }, { y0: 0, y1: 4.4, c: '#8f9496', s0: 7.8, s1: 8.1 }, { y0: 3.4, y1: 3.55, c: '#8f9496', p: 0.05 }],
    openings: [
      { kind: 'win', s: 2.4, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: arched, arch: 0.15 },
      { kind: 'door', s: 4.0, w: 0.85, y0: 0.05, h: 2.35, col: '#f1f1ed', fill: 'panels', frame: arched, arch: 0.15 },
      { kind: 'win', s: 5.6, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: arched, arch: 0.15 },
    ],
  });
  ochrePanels(e37.F, e37.g, e37.L, 3.6);
  cb.box(paintMat('#26282a', 0.5, 0.4), e37.F, 4.85, 5.05, 0, 0.35, e37.g + 2.95, e37.g + 3.3);
  const n9 = house(cb, {
    a: ring37[2], b: ring37[3], ring: ring37, mass: false, roof: false, eave: 3.7, parapet: 4.4, wall: W, plinth: { y: 0.5, c: '#8f9496' },
    bands: [{ y0: 3.4, y1: 3.55, c: '#8f9496', p: 0.05 }],
    openings: [{ kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: arched, arch: 0.15 }],
  });
  ochrePanels(n9.F, n9.g, n9.L, 3.6);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [e37.F.W(0, -0.3), e37.F.W(e37.L - 0.3, -0.3), n9.F.W(0.3, -0.3), n9.F.W(n9.L, -0.3), ring37[4], ring37[5], ring37[6]], e37.g - 0.5, e37.g + 3.7);
  cb.mass(paintMat('#cfcac0', 0.95, 0), ring37, e37.g + 3.7, e37.g + 3.73, false);
  // ---- Manuel d'Arriaga 11 (north front, s from the east): a parapet of white slats ----
  const h11 = house(cb, {
    a: [-15.7, -146.1], b: [-19.4, -145.2], ring: [[-15.7, -146.1], [-19.4, -145.2], [-17.3, -137.5], [-16.8, -137.9], [-16.2, -138.2], [-15.4, -138.0], [-14.1, -137.1], [-12.3, -137.6], [-12.6, -138.6], [-13.6, -138.4]],
    eave: 3.4, wall: W, plinth: { y: 0.45, c: '#cfcdc6' },
    openings: [{ kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.25, col: '#f1f1ed', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } }],
  });
  for (let s = 0.2; s < h11.L - 0.1; s += 0.45) cb.box(paintMat('#f4f3ef', 0.7, 0), h11.F, s, s + 0.2, -0.2, 0, h11.g + 3.4, h11.g + 4.3);
  cb.box(paintMat('#f4f3ef', 0.7, 0), h11.F, 0, h11.L, -0.22, 0, h11.g + 4.3, h11.g + 4.4);
  // ---- José Barão 42 (west front, s from the north) ----
  const h42 = house(cb, {
    a: [4.4, -145.8], b: [5.6, -141.1], ring: [[4.4, -145.8], [5.6, -141.1], [12.1, -142.7], [18.4, -144.3], [17.3, -149.0], [12.8, -147.9]],
    eave: 3.2, wall: W, plinth: { y: 0.5, c: '#a9adae' }, roof: false,
    openings: [
      { kind: 'win', s: 1.3, w: 1.4, y0: 0.9, h: 1.3, col: '#efefea', cols: 1, rows: 1, frame: { ...stone, w: 0.2, sill: true } },
      { kind: 'door', s: 3.6, w: 0.75, y0: 0.05, h: 2.2, col: '#5a3a26', fill: 'panels', frame: stone },
    ],
  });
  cb.plane(paintMat('#f5f3ee', 0.9, 0), h42.F, 1.3, -0.155, h42.g + 1.55, 1.3, 1.2);
  rangeRoof(cb, h42.F, h42.L, 7.0, h42.g + 3.2, 1.4, 0.35, '#c06a4a');
  // ---- Largo António Aleixo 9 (north front, s from the east) ----
  const h9 = house(cb, {
    a: [-43.4, -138.7], b: [-48.9, -137.3], ring: [[-43.4, -138.7], [-48.9, -137.3], [-47.6, -132.5], [-50.2, -131.8], [-49.2, -128.2], [-46.2, -129.1], [-41.2, -130.4]],
    eave: 3.1, wall: W, plinth: { y: 0.5, c: '#a9adae' }, roof: false,
    openings: [{ kind: 'win', s: 3.2, w: 0.9, y0: 0.9, h: 1.3, col: '#1f5a3e', cols: 2, rows: 2, frame: grey }],
  });
  rangeRoof(cb, h9.F, h9.L, 8.0, h9.g + 3.1, 2.0, 0.35, '#a8694e');
  // ---- António Capa 34 (west front, s from the north) ----
  const blueSill = { c: '#f2f1ec', w: 0.14, sill: true };
  const h34 = house(cb, {
    a: [-61.3, -134.0], b: [-58.9, -125.0], ring: [[-61.3, -134.0], [-58.9, -125.0], [-51.5, -127.0], [-52.6, -131.2], [-50.2, -131.8], [-47.6, -132.5], [-48.9, -137.3]],
    eave: 6.8, wall: W, plinth: { y: 0.8, c: '#e3ddcf', stone: true },
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: blueSill, cols: 2, rows: 1 },
      { kind: 'win', s: 3.7, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: blueSill, shutter: 0.85 },
      { kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.45, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: stone },
      { kind: 'door', s: 7.4, w: 0.85, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: stone },
      { kind: 'win', s: 1.6, w: 0.85, y0: 4.1, h: 1.2, col: '#efefea', frame: blueSill },
      { kind: 'win', s: 3.7, w: 0.85, y0: 4.1, h: 1.2, col: '#efefea', frame: blueSill },
      { kind: 'win', s: 7.4, w: 0.75, y0: 4.1, h: 1.2, col: '#6b4a32', cols: 2, rows: 2, frame: blueSill },
    ],
  });
  cb.box(mats.weathered('#b9b7ae'), h34.F, 0, 4.7, -0.005, 0.005, h34.g + 3.2, h34.g + 6.8);
  for (const s of [1.5, 3.7, 1.6]) cb.box(paintMat('#2f6db3', 0.6, 0), h34.F, s - 0.5, s + 0.5, 0.02, 0.06, h34.g + (s === 1.6 ? 4.03 : 0.93), h34.g + (s === 1.6 ? 4.08 : 0.98));
}

const mod: RefModule = { name: 'josebarao-35-42', ids: [374248831, 374248830, 374248829, 374248828, 286402183, 282035247, 282035222], build };
export default mod;

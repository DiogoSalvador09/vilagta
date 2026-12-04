// The block south of Rua 25 de Abril between Rua João de Deus and Rua Jacinto José de Andrade, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them; faces with no photo
// left plain.
//  - the peach house "65" (OSM 377307043 + 377303019's front on 25 de Abril): peach over an orange tile plinth, an
//    orange cornice: the three-light casement, the brown door with its iron grille "65", two more windows; windows upstairs.
//  - 57 (377307042) and 77 (377303020, the Jacinto corner): pale grey over a dark grey plinth, a white band at the
//    first floor: windows with roller shutters in stone frames, the brown-grey doors.
//  - João de Deus 76 (377303021): white, two storeys, grey plinth: the brown door, the brown 2x2 casement, the wide
//    wooden sliding window; a balcony with a grey mesh rail.
//  - João de Deus 74 (377303024): the old single storey, its render peeling to ochre: stone-framed windows, a brown door.
//  - Jacinto 75 (377303022): white, four storeys: the green louvred window, white marble below the rest, windows with
//    roller shutters, a balcony with dark green slatted panels.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const peach = mats.plaster('#efc48e'), orangeT = mats.tiles('#e3954c', 0.3), og = '#e0a258';
  const lime = { c: '#ece6d8', w: 0.1, sill: true };
  // ---- the peach house: 3019's front on 25 de Abril (s from the east) + 7043 ----
  const ring19: [number, number][] = [[-140.9, 274.6], [-150.1, 277.0], [-148.2, 284.1], [-139.7, 281.8], [-134.8, 280.5], [-136.7, 273.5], [-138.3, 273.9], [-137.7, 276.3], [-140.3, 277.0]];
  const p19 = house(cb, {
    a: [-140.9, 274.6], b: [-150.1, 277.0], ring: [[-140.9, 274.6], [-150.1, 277.0], [-148.2, 284.1], [-139.7, 281.8]], eave: 6.2, wall: peach,
    base: { y: 0.9, m: orangeT, uv: 0.3 }, bands: [{ y0: 3.1, y1: 3.3, c: og, p: 0.06 }],
    openings: [
      { kind: 'win', s: 1.4, w: 0.8, y0: 1.05, h: 1.15, col: '#f2f2ee', cols: 2, rows: 1, frame: lime },
      { kind: 'win', s: 3.4, w: 0.8, y0: 1.05, h: 1.15, col: '#f2f2ee', cols: 2, rows: 1, frame: lime },
      ...[1.4, 3.4, 6.5].map((s) => ({ kind: 'win' as const, s, w: 0.8, y0: 3.9, h: 1.15, col: '#f2f2ee', cols: 2, rows: 1, frame: lime })),
    ],
    cornice: og,
  });
  void p19; void ring19;
  const p43 = house(cb, {
    a: [-138.3, 273.9], b: [-140.9, 274.6], ring: [[-138.3, 273.9], [-140.9, 274.6], [-140.3, 277.0], [-137.7, 276.3]], eave: 6.2, wall: peach,
    base: { y: 0.9, m: orangeT, uv: 0.3 }, bands: [{ y0: 3.1, y1: 3.3, c: og, p: 0.06 }],
    openings: [
      { kind: 'win', s: 0.7, w: 1.0, y0: 1.0, h: 1.3, col: '#f2f2ee', cols: 3, rows: 1, frame: lime },
      { kind: 'door', s: 2.05, w: 0.8, y0: 0.05, h: 2.35, col: '#5a3c2a', fill: 'iron', frame: { c: '#ece6d8', w: 0.1 } },
      { kind: 'win', s: 1.3, w: 0.8, y0: 3.9, h: 1.15, col: '#f2f2ee', cols: 2, rows: 1, frame: lime },
    ],
    cornice: og,
  });
  cb.plane(textTex(64, 48, (x) => { x.clearRect(0, 0, 64, 48); x.fillStyle = '#2c2a28'; x.font = 'bold 36px sans-serif'; x.fillText('65', 6, 40); }), p43.F, 1.4, 0.01, p43.g + 2.25, 0.3, 0.22, { transparent: true });
  // the sliver of 3019 between it and the grey house
  house(cb, { a: [-136.7, 273.5], b: [-138.3, 273.9], ring: [[-136.7, 273.5], [-138.3, 273.9], [-137.7, 276.3], [-134.8, 280.5]], eave: 6.2, wall: peach, base: { y: 0.9, m: orangeT, uv: 0.3 }, bands: [{ y0: 3.1, y1: 3.3, c: og, p: 0.06 }], openings: [], cornice: og });
  // ---- 57 + 77: pale grey over dark grey ----
  const grey = mats.plaster('#d9dcde'), plinth = mats.stone('#7d8286');
  const gStyle = { eave: 6.3, wall: grey, base: { y: 0.95, m: plinth }, bands: [{ y0: 2.95, y1: 3.15, c: '#f1f0ec', p: 0.05 }] };
  const sf = { c: '#e6dfcc', w: 0.12, sill: true, stone: true };
  house(cb, {
    a: [-132.6, 272.4], b: [-135.4, 273.1], ring: [[-132.6, 272.4], [-135.4, 273.1], [-134.7, 275.7], [-132.0, 274.9]], ...gStyle,
    openings: [
      { kind: 'door', s: 0.8, w: 0.8, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e6dfcc', w: 0.1, stone: true } },
      { kind: 'win', s: 2.1, w: 0.85, y0: 1.05, h: 1.2, col: '#efefea', frame: sf, shutter: 0.85 },
      { kind: 'win', s: 0.8, w: 0.8, y0: 3.9, h: 1.2, col: '#efefea', frame: sf, shutter: 0.4 },
      { kind: 'win', s: 2.1, w: 0.8, y0: 3.9, h: 1.2, col: '#efefea', frame: sf, shutter: 0.4 },
    ],
  });
  house(cb, { a: [-135.4, 273.1], b: [-136.7, 273.5], ring: [[-135.4, 273.1], [-136.7, 273.5], [-134.8, 280.5], [-134.7, 275.7]], ...gStyle, openings: [] });
  const ring20: [number, number][] = [[-124.8, 270.4], [-132.6, 272.4], [-132.0, 274.9], [-134.7, 275.7], [-134.8, 280.5], [-133.5, 280.2], [-122.9, 277.5]];
  house(cb, {
    a: ring20[0], b: ring20[1], ring: ring20, ...gStyle,
    openings: [
      { kind: 'win', s: 5.2, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
      { kind: 'door', s: 7.1, w: 0.85, y0: 0.05, h: 2.35, col: '#6d6865', fill: 'panels', frame: { c: '#e6dfcc', w: 0.12, stone: true } },
      { kind: 'win', s: 5.2, w: 1.0, y0: 3.9, h: 1.2, col: '#efefea', frame: sf, shutter: 0.5 },
      { kind: 'win', s: 7.1, w: 0.8, y0: 3.9, h: 1.2, col: '#efefea', frame: sf, shutter: 0.5 },
    ],
  });
  // ---- João de Deus 76 (west front, s from the north) ----
  const W = mats.plaster('#f6f6f2');
  const h76 = house(cb, {
    a: [-148.2, 284.1], b: [-145.9, 292.7], ring: [[-148.2, 284.1], [-145.9, 292.7], [-138.1, 290.6], [-137.4, 290.4], [-139.7, 281.8]],
    eave: 6.3, wall: W, plinth: { y: 0.75, c: '#cdcfcc', stone: true },
    openings: [
      { kind: 'door', s: 1.5, w: 0.85, y0: 0.05, h: 2.3, col: '#5f3a26', fill: 'glass', cols: 1, rows: 3, frame: { c: '#e6dfcc', w: 0.1, stone: true } },
      { kind: 'win', s: 3.4, w: 0.85, y0: 1.0, h: 1.2, col: '#6b4128', cols: 2, rows: 2, frame: sf },
      { kind: 'win', s: 6.9, w: 1.7, y0: 0.95, h: 1.35, col: '#8a5a35', cols: 2, rows: 1, frame: { c: '#e6dfcc', w: 0.1, sill: true } },
      { kind: 'win', s: 1.5, w: 0.8, y0: 3.8, h: 1.2, col: '#6b4128', cols: 2, rows: 2, frame: sf },
      { kind: 'win', s: 3.4, w: 0.8, y0: 3.8, h: 1.2, col: '#6b4128', cols: 2, rows: 2, frame: sf },
      { kind: 'french', s: 7.0, w: 1.4, y0: 3.3, h: 2.1, col: '#8a5a35', frame: 'none' },
    ],
  });
  const mesh = new THREE.MeshStandardMaterial({ color: '#7c8286', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 });
  cb.box(paintMat('#ecebe6', 0.7, 0), h76.F, 5.7, 8.7, 0, 1.0, h76.g + 3.1, h76.g + 3.28);
  cb.box(mesh, h76.F, 5.7, 8.7, 0.96, 0.98, h76.g + 3.28, h76.g + 4.3);
  cb.box(paintMat('#5c6164', 0.5, 0.4), h76.F, 5.7, 8.7, 0.94, 1.0, h76.g + 4.28, h76.g + 4.33);
  // ---- João de Deus 74: the old peeling single storey ----
  const peel = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = '#e8e3d6'; x.fillRect(0, 0, 256, 256);
    let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) { x.fillStyle = ['rgba(214,180,120,0.28)', 'rgba(196,160,104,0.22)', 'rgba(150,140,125,0.18)'][i % 3]; x.beginPath(); x.ellipse(r() * 256, r() * 256, 3 + r() * 10, 2 + r() * 7, r() * 3, 0, 7); x.fill(); }
  })) });
  cb.b.setUV(peel, 2.5);
  house(cb, {
    a: [-145.9, 292.7], b: [-143.7, 300.5], ring: [[-145.9, 292.7], [-143.7, 300.5], [-136.1, 298.4], [-138.1, 290.6]],
    eave: 3.6, parapet: 4.0, wall: peel, plinth: { y: 0.4, c: '#bdb6a8' },
    openings: [
      { kind: 'win', s: 1.2, w: 0.95, y0: 0.9, h: 1.35, col: '#f1f0ec', cols: 2, rows: 3, frame: { c: '#d3cdbf', w: 0.16, sill: true, stone: true } },
      { kind: 'door', s: 3.8, w: 0.8, y0: 0.05, h: 2.25, col: '#4f3424', fill: 'iron', frame: { c: '#d3cdbf', w: 0.14, stone: true } },
      { kind: 'win', s: 6.0, w: 0.95, y0: 0.9, h: 1.35, col: '#f1f0ec', cols: 2, rows: 3, frame: { c: '#d3cdbf', w: 0.16, sill: true, stone: true } },
    ],
  });
  // ---- Jacinto 75 (east front, s from the south) ----
  const grn = '#24503a';
  const h75 = house(cb, {
    a: [-120.4, 286.9], b: [-122.9, 277.5], ring: [[-120.4, 286.9], [-122.9, 277.5], [-133.5, 280.2], [-131.1, 289.7], [-129.9, 289.4]],
    eave: 12.0, wall: W, plinth: { y: 0.3, c: '#d6d6d0' }, bands: [{ y0: 2.9, y1: 3.05, c: '#b9bcbc', s0: 0, s1: 2.4 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.2, y0: 0.95, h: 1.3, col: grn, fill: 'louvres', frame: { c: '#f1f0ea', w: 0.08, sill: true } },
      { kind: 'win', s: 3.9, w: 0.9, y0: 1.0, h: 1.05, col: '#efefea', frame: 'none', shutter: 0.9 },
      { kind: 'win', s: 5.4, w: 0.75, y0: 1.0, h: 1.05, col: '#efefea', frame: 'none', shutter: 0.9 },
      ...[3.2, 6.1, 9.0].flatMap((y0) => [1.2, 4.4, 7.6].map((s) => ({ kind: 'french' as const, s, w: 1.0, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 }))),
    ],
  });
  cb.box(mats.stone('#ecebe7'), h75.F, 2.4, h75.L, -0.01, 0.04, h75.g - 0.1, h75.g + 0.85);
  for (const y of [3.0, 5.9]) {
    cb.box(paintMat('#ecebe6', 0.7, 0), h75.F, 3.3, 5.6, 0, 0.75, h75.g + y - 0.15, h75.g + y);
    for (let s = 3.35; s < 5.6; s += 0.09) cb.box(paintMat(grn, 0.5, 0.3), h75.F, s, s + 0.06, 0.7, 0.74, h75.g + y, h75.g + y + 1.0);
  }
}

const mod: RefModule = {
  name: '25abril-south-57-78',
  ids: [377303019, 377307043, 377307042, 377303020, 377303021, 377303024, 377303022],
  build,
};
export default mod;

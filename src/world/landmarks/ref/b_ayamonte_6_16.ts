// Rua de Ayamonte 6 - 16 (the north side of the street), from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them. The street fronts face south (s from the west).
//  - Ayamonte 6 (OSM 287049137): pale peach, three storeys, grey stone frames and rusticated grey quoins, grey plinth:
//    windows in a steady rhythm on every floor.
//    Its east front on the side street is the guest house "Villa Marquez" (green door under the lettering, iron balconies).
//  - Ayamonte 8 (287049136): orange-peach with a white panel round the ground floor: the window behind brown louvres,
//    the brown door under a pointed white surround; a balcony with an iron rail and brown shutters above.
//  - Ayamonte 10 (287049135): clad in speckled dark-brown tiles over a marble base under a hipped tiled roof: the white
//    glazed door on Ayamonte; the big window with its roller shutter on the side street (west front, s from the north).
//  - Ayamonte 12 (294804084): white with salmon-pink trims, a pink band and a pink pilaster: the grey glazed door, two
//    windows with roller shutters, all in pink frames.
//  - Ayamonte 14 (294799103, with the notch 377007229 at its west end): a long white single storey under a parapet,
//    grey plinth: two small windows and the white door "14".
//  - Ayamonte 16 (282030001), east front (s from the south): white under a tiled roof with an ochre cornice and base:
//    a window in an ochre frame, then two small windows further on.
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import * as THREE from 'three';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#a9adb0', w: 0.16, stone: true };
  // ---- Ayamonte 6 ----
  const ups: Opening[] = [];
  for (const y0 of [1.0, 4.0, 7.0]) for (const s of [2.5, 5.7, 8.8, 10.5, 12.4]) ups.push({ kind: 'win', s, w: 0.8, y0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } });
  const h6 = house(cb, {
    a: [-36.1, -213.5], b: [-22.8, -217.0], ring: [[-36.1, -213.5], [-22.8, -217.0], [-25.2, -225.5], [-36.0, -222.5], [-35.5, -220.4], [-37.8, -219.7]],
    mass: false, eave: 9.9, wall: mats.plaster('#f2dcc0'), plinth: { y: 0.6, c: gr },
    bands: [{ y0: 3.3, y1: 3.45, c: '#a9adb0', p: 0.04 }],
    openings: ups,
  });
  const quoin = (F: Fr, g: number, s0: number) => { for (let y = 0.6; y < 9.6; y += 0.6) cb.box(paintMat('#a9adb0', 0.8, 0), F, s0 + ((y * 10) % 12 < 6 ? 0 : 0.1), s0 + 0.5, -0.01, 0.06, g + y, g + y + 0.5); };
  quoin(h6.F, h6.g, 0); quoin(h6.F, h6.g, h6.L - 0.5);
  // its east front on the side street (s from the south): the guest house "Villa Marquez": the green door under the
  // lettering, a window; ornate iron balconies upstairs
  const ring6: [number, number][] = [[-36.1, -213.5], [-22.8, -217.0], [-25.2, -225.5], [-36.0, -222.5], [-35.5, -220.4], [-37.8, -219.7]];
  const e6 = house(cb, {
    a: [-22.8, -217.0], b: [-25.2, -225.5], ring: ring6, mass: false, roof: false, eave: 9.9, wall: mats.plaster('#f2dcc0'), plinth: { y: 0.6, c: gr },
    bands: [{ y0: 3.3, y1: 3.45, c: '#a9adb0', p: 0.04 }],
    openings: [
      { kind: 'win', s: 2.5, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } },
      { kind: 'win', s: 4.8, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } },
      { kind: 'door', s: 7.0, w: 0.9, y0: 0.05, h: 2.4, col: '#1f5a3e', fill: 'iron', frame: stone },
      { kind: 'win', s: 8.2, w: 0.7, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } },
      ...[4.0, 7.0].flatMap((y0) => [2.5, 4.8, 7.0, 8.2].map((s): Opening => ({ kind: 'french', s, w: 0.8, y0, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: stone }))),
    ],
    balconies: [3.95, 6.95].flatMap((y) => [{ s0: 6.2, s1: 7.8, y, d: 0.45, rail: '#1d2a26', edge: '#d8d6cf' }, { s0: 7.8, s1: 8.6, y, d: 0.35, rail: '#1d2a26', edge: '#d8d6cf' }]),
  });
  cb.plane(textTex(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.fillStyle = '#1d1e20'; x.font = 'bold 50px sans-serif'; x.textAlign = 'center'; x.fillText('ALOJAMENTO LOCAL', 256, 54); x.fillText('VILLA MARQUEZ', 256, 112); }), e6.F, 7.0, 0.04, e6.g + 2.95, 2.4, 0.6, { transparent: true });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ring6, 0.3), h6.g - 0.5, h6.g + 9.9);
  // ---- Ayamonte 8 ----
  const h8 = house(cb, {
    a: [-42.3, -211.8], b: [-36.1, -213.5], ring: [[-42.3, -211.8], [-36.1, -213.5], [-37.8, -219.7], [-38.6, -219.5], [-39.0, -221.3], [-39.8, -221.1], [-39.9, -221.4], [-40.6, -221.2], [-43.6, -220.4], [-43.1, -218.3], [-43.9, -218.1]],
    eave: 8.8, wall: mats.plaster('#f0c890'), plinth: { y: 0.3, c: '#e6dccb' },
    openings: [
      { kind: 'win', s: 3.5, w: 1.0, y0: 1.0, h: 1.1, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'door', s: 5.2, w: 0.8, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'panels', frame: { c: '#f3f2ee', w: 0.14 } },
      { kind: 'french', s: 3.5, w: 1.0, y0: 3.4, h: 2.0, col: '#5a3a2a', fill: 'louvres', frame: 'none' },
      { kind: 'win', s: 5.2, w: 0.5, y0: 4.2, h: 0.6, col: '#efefea', frame: wf },
      { kind: 'win', s: 3.5, w: 0.9, y0: 6.6, h: 1.2, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 2.8, s1: 4.2, y: 3.35, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  cb.box(W, h8.F, 1.2, 4.3, -0.005, 0.01, h8.g + 0.3, h8.g + 2.7);
  cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.55, 0), new THREE.Vector2(0.55, 0), new THREE.Vector2(0, 0.4)])), h8.F, 5.2, 0.02, h8.g + 2.42);
  // ---- Ayamonte 10 ----
  const speck = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(64, 32, (x) => { x.fillStyle = '#4a3426'; x.fillRect(0, 0, 64, 32); for (let i = 0; i < 160; i++) { x.fillStyle = ['#8a6a4a', '#c9b08a', '#2c1e16'][i % 3]; x.fillRect((i * 37) % 64, (i * 23) % 32, 1.5, 1.5); } x.strokeStyle = '#3a281e'; x.strokeRect(0.5, 0.5, 63, 15); x.strokeRect(0.5, 16.5, 63, 15); })) });
  const ring10: [number, number][] = [[-47.9, -210.2], [-42.3, -211.8], [-43.9, -218.1], [-44.4, -219.6], [-50.1, -218.0]];
  const s10 = house(cb, {
    a: ring10[0], b: ring10[1], ring: ring10, eave: 3.6, wall: speck, wallUV: 0.6, plinth: { y: 0.4, c: '#e6e2d8', stone: true }, roof: false,
    openings: [{ kind: 'door', s: 4.9, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf }],
  });
  house(cb, {
    a: [-50.1, -218.0], b: [-47.9, -210.2], ring: ring10, mass: false, roof: false, eave: 3.6, wall: speck, wallUV: 0.6, plinth: { y: 0.4, c: '#e6e2d8', stone: true },
    openings: [{ kind: 'win', s: 5.4, w: 1.3, y0: 0.9, h: 1.4, col: '#efefea', frame: { c: '#f3f2ee', w: 0.1 }, shutter: 0.95 }],
  });
  rangeRoof(cb, s10.F, s10.L, 7.8, s10.g + 3.6, 1.6, 0.3, '#b5654a');
  // ---- Ayamonte 12 ----
  const pink = '#e8a598', pf = { c: pink, w: 0.16 };
  house(cb, {
    a: [-66.6, -205.6], b: [-55.3, -208.8], ring: [[-66.6, -205.6], [-55.3, -208.8], [-56.6, -213.9], [-67.4, -211.1], [-68.0, -211.0]],
    eave: 3.4, parapet: 4.0, wall: W, plinth: { y: 0.6, c: pink },
    bands: [{ y0: 2.9, y1: 3.05, c: pink, p: 0.03 }, { y0: 0, y1: 3.05, c: pink, s0: 7.3, s1: 7.55 }],
    openings: [
      { kind: 'door', s: 5.6, w: 0.75, y0: 0.05, h: 2.3, col: '#b9bcbc', fill: 'glass', cols: 1, rows: 3, frame: pf },
      { kind: 'win', s: 8.8, w: 0.9, y0: 1.0, h: 1.15, col: '#efefea', frame: pf, shutter: 0.95 },
      { kind: 'win', s: 11.0, w: 0.9, y0: 1.0, h: 1.15, col: '#efefea', frame: pf, shutter: 0.95 },
    ],
  });
  // ---- Ayamonte 14 ----
  house(cb, {
    a: [-79.8, -201.9], b: [-66.6, -205.6], ring: [[-79.8, -201.9], [-66.6, -205.6], [-68.0, -211.0], [-69.5, -210.6], [-81.4, -207.3], [-81.2, -206.7], [-79.2, -207.3], [-78.7, -205.6], [-80.7, -205.0]],
    eave: 3.4, parapet: 4.1, wall: W, plinth: { y: 0.4, c: gr }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 8.8, w: 0.55, y0: 1.2, h: 0.8, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 10.6, w: 0.65, y0: 1.2, h: 0.8, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 12.9, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  // ---- Ayamonte 16 (east front, s from the south) ----
  const ochre = '#e8b45a';
  const h16 = house(cb, {
    a: [-94.7, -197.8], b: [-96.6, -205.1], ring: [[-94.7, -197.8], [-96.6, -205.1], [-99.9, -204.2], [-98.0, -196.9]],
    eave: 3.2, wall: W, plinth: { y: 0.4, c: ochre }, cornice: ochre, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: { c: ochre, w: 0.16 } },
      { kind: 'win', s: 4.2, w: 0.5, y0: 1.1, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: { c: ochre, w: 0.12 } },
      { kind: 'win', s: 5.7, w: 0.4, y0: 1.1, h: 0.9, col: '#efefea', cols: 1, rows: 2, frame: { c: ochre, w: 0.12 } },
    ],
  });
  rangeRoof(cb, h16.F, h16.L, 3.3, h16.g + 3.2, 1.3, 0.3, '#b5654a');
}

const mod: RefModule = { name: 'ayamonte-6-16', ids: [287049137, 287049136, 287049135, 294804084, 294799103, 377007229, 282030001], build };
export default mod;

// Rua António Capa 49 / 58 and the houses behind Ayamonte and on Rua do Exército (OSM prédios w287049130, w287049129,
// w294804079, w287038460, w282030008, w287073102, w287049142), from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - w287049130 / w287049129, east fronts (s from the south): bright yellow with orange pilasters, frames and a stepped
//    orange parapet: the brown door "115", dark wooden windows, brown doors.
//  - António Capa 58 (294799098), west front (s from the north): white, three storeys, ochre frames over a marble
//    plinth: a window behind a grille, a roller window; windows with curly iron balconettes upstairs.
//  - w294804079, east front (s from the south): white with grey frames: the louvred window, the white door.
//  - António Capa 49 (282030016), east front: white over a grey plinth: the window behind brown louvres in a grey frame.
//  - w287038460, west front (s from the north): a modern block: a panel of beige brick tiles, the aluminium glass double
//    door, a grey strip, a roller window; windows with wooden slat shutters upstairs.
//  - w282030008, west front (s from the north): white with grey pilasters: the carved wooden double door and a window,
//    both under arched stone heads; an ornate iron balcony on corbels upstairs.
//  - w287073102 (Rua do Exército), east front (s from the south): cream, two storeys: the door, roller windows; balcony
//    slabs upstairs.
//  - w287049142, west front (s from the north): white over dark marble, a panel of brick tiles: the aluminium door,
//    roller windows; a long railed balcony upstairs.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.2 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  // ---- w287049130 and w287049129 (east fronts, s from the south) ----
  const yel = mats.plaster('#f2b81c'), org = '#e8902a', of = { c: org, w: 0.22 };
  house(cb, {
    a: [1.4, -243.9], b: [-0.2, -249.6], ring: [[1.4, -243.9], [-0.2, -249.6], [-5.0, -248.3], [-4.4, -245.9], [-5.5, -245.6], [-5.4, -245.0], [-7.0, -244.6], [-6.2, -241.8], [-5.4, -242.0]],
    eave: 4.6, parapet: 5.0, wall: yel, plinth: { y: 0.4, c: org }, cornice: org,
    bands: [{ y0: 0, y1: 5.0, c: org, s0: 0.1, s1: 0.35 }],
    openings: [
      { kind: 'door', s: 3.2, w: 0.85, y0: 0.05, h: 2.4, col: '#3a2a22', fill: 'panels', frame: of, arch: 0.2 },
      { kind: 'win', s: 5.2, w: 0.8, y0: 1.0, h: 1.4, col: '#4a2e20', cols: 2, rows: 2, frame: of },
    ],
  });
  const h129 = house(cb, {
    a: [-0.2, -249.6], b: [-1.5, -254.6], ring: [[-0.2, -249.6], [-1.5, -254.6], [-7.9, -252.9], [-6.6, -247.9], [-5.0, -248.3]],
    eave: 4.4, parapet: 4.8, wall: yel, plinth: { y: 0.4, c: org }, cornice: org,
    openings: [
      { kind: 'win', s: 1.0, w: 0.8, y0: 1.0, h: 1.4, col: '#4a2e20', cols: 2, rows: 2, frame: of },
      { kind: 'door', s: 2.4, w: 0.8, y0: 0.05, h: 2.4, col: '#3a2a22', fill: 'panels', frame: of },
      { kind: 'win', s: 3.6, w: 0.7, y0: 1.0, h: 1.4, col: '#4a2e20', cols: 2, rows: 2, frame: of },
    ],
  });
  for (const [s0, s1, y] of [[0.4, 1.4, 5.0], [1.4, 2.4, 5.3], [2.4, 3.4, 5.0]] as const) cb.box(paintMat(org, 0.7, 0), h129.F, s0, s1, -0.15, 0.02, h129.g + 4.8, h129.g + y);
  // ---- António Capa 58 (west front, s from the north) ----
  const ochre = { c: '#e8c04a', w: 0.16 };
  house(cb, {
    a: [-89.0, -233.6], b: [-87.4, -227.9], ring: [[-89.0, -233.6], [-87.4, -227.9], [-78.9, -230.3], [-74.9, -231.4], [-76.0, -234.9], [-80.0, -233.7], [-80.5, -235.9]],
    eave: 9.0, wall: W, plinth: { y: 0.6, c: '#d6d0c2', stone: true },
    openings: [
      { kind: 'win', s: 1.5, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', fill: 'iron', frame: ochre },
      { kind: 'win', s: 3.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: ochre, shutter: 0.9 },
      ...[1.5, 3.5].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 0.9, y0, h: 2.0, col: '#efefea', frame: ochre, shutter: 0.6 }))),
    ],
    balconies: [3.35, 6.15].flatMap((y) => [1.5, 3.5].map((s) => ({ s0: s - 0.65, s1: s + 0.65, y, d: 0.45, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- w294804079 (east front, s from the south) ----
  house(cb, {
    a: [-62.1, -235.2], b: [-63.4, -240.0], ring: [[-62.1, -235.2], [-63.4, -240.0], [-70.7, -238.1], [-69.3, -233.4]],
    eave: 3.3, parapet: 3.6, wall: W, plinth: { y: 0.4, c: gr },
    openings: [
      { kind: 'win', s: 1.6, w: 0.8, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: grey },
      { kind: 'door', s: 3.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: grey },
    ],
  });
  // ---- António Capa 49 (east front, s from the south) ----
  house(cb, {
    a: [-95.1, -224.7], b: [-96.7, -230.8], ring: [[-95.1, -224.7], [-96.7, -230.8], [-99.4, -230.1], [-98.5, -226.7], [-104.3, -225.1], [-103.6, -222.4], [-102.3, -222.7]],
    eave: 3.4, wall: W, plinth: { y: 0.6, c: gr },
    openings: [{ kind: 'win', s: 4.5, w: 0.8, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: grey }],
  });
  // ---- w287038460 (west front, s from the north) ----
  const brickT = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#b8a888'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#a09070'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brickT, 0.4);
  const h460 = house(cb, {
    a: [-23.7, -249.1], b: [-22.0, -243.0], ring: [[-23.7, -249.1], [-22.0, -243.0], [-12.2, -245.7], [-13.8, -251.9]],
    eave: 12.4, wall: W, plinth: { y: 0.5, c: '#5f6467' }, bands: [{ y0: 0, y1: 12.4, c: '#a9adb0', s0: 3.8, s1: 4.1 }],
    openings: [
      { kind: 'door2', s: 3.1, w: 1.0, y0: 0.05, h: 2.5, col: '#dfe6ea', fill: 'glass', cols: 2, rows: 1, frame: { c: '#a8a08a', w: 0.06 } },
      { kind: 'win', s: 5.2, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      ...[1.4, 5.2].flatMap((s) => [3.6, 6.4, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.6, y0, h: 1.4, col: '#6a4a2a', fill: 'louvres', frame: wf }))),
    ],
  });
  cb.box(brickT, h460.F, 0, 2.4, -0.01, 0.02, h460.g + 0.5, h460.g + 2.8);
  // ---- w282030008 (west front, s from the north) ----
  const h008 = house(cb, {
    a: [-117.5, -225.1], b: [-115.9, -219.1], ring: [[-117.5, -225.1], [-115.9, -219.1], [-107.9, -221.2], [-105.3, -221.9], [-106.7, -227.8], [-111.0, -226.7]],
    eave: 8.6, wall: W, plinth: { y: 0.6, c: '#c4c8ca', stone: true },
    bands: [{ y0: 0, y1: 8.6, c: '#c4c8ca', s0: 1.2, s1: 1.45 }],
    openings: [
      { kind: 'door2', s: 3.0, w: 1.1, y0: 0.05, h: 2.6, col: '#6a3a22', fill: 'iron', frame: stone, arch: 0.3 },
      { kind: 'win', s: 4.6, w: 0.8, y0: 0.9, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: stone, arch: 0.2 },
      { kind: 'french', s: 3.0, w: 1.0, y0: 3.5, h: 2.1, col: '#efefea', frame: stone, shutter: 0.5 },
      { kind: 'win', s: 4.8, w: 0.8, y0: 4.0, h: 1.3, col: '#efefea', frame: stone, shutter: 0.6 },
    ],
    balconies: [{ s0: 2.0, s1: 4.0, y: 3.4, d: 0.6, rail: '#1d1e20', edge: '#d8d6cf' }],
  });
  for (const s of [2.2, 3.8]) cb.box(paintMat('#d8d6cf', 0.7, 0), h008.F, s - 0.1, s + 0.1, 0, 0.5, h008.g + 3.0, h008.g + 3.4);
  // ---- w287073102 (east front, s from the south) ----
  house(cb, {
    a: [-30.1, -243.0], b: [-32.7, -253.4], ring: [[-30.1, -243.0], [-32.7, -253.4], [-42.5, -250.9], [-39.7, -240.2], [-35.4, -241.3], [-35.5, -241.6], [-34.8, -241.8]],
    eave: 9.6, wall: mats.plaster('#efe6d0'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'door', s: 5.8, w: 0.85, y0: 0.05, h: 2.35, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[3.6, 7.5, 9.5].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 })),
      ...[3.6, 6.6, 9.3].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }))),
    ],
    balconies: [3.4, 6.2].flatMap((y) => [{ s0: 2.6, s1: 4.6, y, d: 0.7, rail: '#f2f2ee', edge: '#efe6d0', front: '#efe6d0', solid: 0.9 }, { s0: 5.6, s1: 7.6, y, d: 0.7, rail: '#f2f2ee', edge: '#efe6d0', front: '#efe6d0', solid: 0.9 }]),
  });
  // ---- w287049142 (west front, s from the north) ----
  const redBrick = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#c0603a'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#f0e8dc'; x.lineWidth = 2; x.strokeRect(1, 1, 30, 6); x.strokeRect(-15, 9, 30, 6); x.strokeRect(17, 9, 30, 6); })) });
  cb.b.setUV(redBrick, 0.4);
  const h142 = house(cb, {
    a: [-57.8, -246.7], b: [-54.9, -236.2], ring: [[-57.8, -246.7], [-54.9, -236.2], [-43.2, -239.3], [-45.9, -249.7], [-47.8, -249.2]],
    eave: 9.6, wall: W, plinth: { y: 0.7, c: '#4f5457', stone: true },
    openings: [
      { kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#9aa0a3', w: 0.06 } },
      ...[3.5, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 })),
      ...[2.8, 5.0, 7.2].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.3, 6.1].map((y) => ({ s0: 2.0, s1: 8.0, y, d: 0.9, rail: '#2c2f31', edge: '#ecebe6' })),
  });
  cb.box(redBrick, h142.F, 0, 0.8, -0.01, 0.02, h142.g + 0.7, h142.g + 3.0);
}

const mod: RefModule = { name: 'capa-58-exercito', ids: [287049130, 287049129, 294799098, 294804079, 282030016, 287038460, 282030008, 287073102, 287049142], build };
export default mod;

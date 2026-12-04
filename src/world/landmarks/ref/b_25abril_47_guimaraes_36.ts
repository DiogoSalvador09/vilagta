// Rua 25 de Abril 47, Rua General Humberto Delgado 61, Rua Almirante Cândido dos Reis 143 / 20, Avenida da República 221,
// Rua Dr. José Guimarães 36, Rua António Capa 64 / 55 and prédios on Manuel d'Arriaga, Exército and José Guimarães (OSM),
// from Diogo's photos (Street View 2026-05 / 2024-09), on the align.json fronts. Openings in the order the photos show.
//  - 25 de Abril 47 (289703554), a derelict single storey under a moulded cornice, peeling to the brick. North front
//    (s from the east): a plank door and a grille door in stone frames. East front (s from the south): a pinkish bay with
//    a lattice window, then the plum plank door (an anarchy sign sprayed beside it) and a boarded window.
//  - w376236584, west front (s from the north): white: the brown plank door, a brown louvred window; a solid balcony
//    with plants above.
//  - Humberto Delgado 61 (377482069), north front: a narrow entrance faced in beige tiles: the glazed door "61".
//  - Cândido 143 (281803695), east front (s from the south): white brick tiles: the grey garage double door, a door, a
//    roller window; a balcony slab above.
//  - w287038464, east front (s from the south): an ochre single storey, peeling: a bricked-up door and window in stone
//    frames.
//  - António Capa 64 (287073111), west front (s from the north): white over a black plinth: a black louvred window, two
//    black doors; a glass-railed balcony across the first floor.
//  - w294804076, east front (s from the south): cream with yellow trims under a tiled roof: the door "41", a window
//    behind green louvres.
//  - República 221 (374262496), east front: the palacete's pink bay: the second brown double door, an arched window.
//  - w376080707, south front (s from the west): white with a yellow band: the dark grille door "24-A", roller windows;
//    black iron balconies upstairs.
//  - José Guimarães 36 (281803688), west front (s from the north): white with yellow pilasters and dado under a tiled
//    roof: a grey door, the window behind green louvres, the green door.
//  - w287073105, east front (s from the south): cream with orange panels: roller windows, the white door; a railed
//    balcony on an orange slab, french windows.
//  - Cândido 20 (291739056), west front (s from the north): yellow, four storeys: big roller windows; glass balconies.
//  - António Capa 55 (376092914), east front (s from the south): white with a yellow strip, grey plinth: a roller
//    window, the door; a white-railed balcony.
import * as THREE from 'three';
import { rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#c9c6bc', w: 0.18, stone: true };
  const brown = '#5a3a22';
  // ---- 25 de Abril 47 ----
  const ring47: [number, number][] = [[-66.0, 261.9], [-66.7, 262.1], [-68.6, 255.1], [-67.8, 254.9], [-67.2, 257.0], [-64.5, 256.3], [-65.1, 254.2], [-60.9, 253.1], [-58.9, 260.1]];
  const peel = mats.weathered('#ece6dc');
  house(cb, {
    a: [-60.9, 253.1], b: [-65.1, 254.2], ring: ring47, eave: 3.2, parapet: 3.6, wall: peel, wallUV: 2.5, plinth: { y: 0.4, c: '#c9c6bc' }, cornice: '#e8e2d6',
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#6a5a58', fill: 'panels', frame: stone },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.3, col: '#4a3a34', fill: 'iron', frame: stone },
    ],
  });
  const e47 = house(cb, {
    a: [-58.9, 260.1], b: [-60.9, 253.1], ring: ring47, eave: 3.2, parapet: 3.6, wall: peel, wallUV: 2.5, plinth: { y: 0.4, c: '#c9c6bc' }, cornice: '#e8e2d6', mass: false,
    bands: [{ y0: 0.4, y1: 3.2, c: '#e8c8c0', s0: 0, s1: 2.4 }],
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 0.9, h: 1.2, col: '#efefea', cols: 3, rows: 3, frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'door', s: 4.2, w: 0.9, y0: 0.05, h: 2.3, col: '#8a4a52', fill: 'panels', frame: stone },
      { kind: 'win', s: 6.2, w: 0.85, y0: 1.0, h: 1.0, col: '#6a4a30', fill: 'panels', frame: stone },
    ],
  });
  cb.plane(textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#1d1e20'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.stroke(); x.beginPath(); x.moveTo(14, 58); x.lineTo(32, 4); x.lineTo(50, 58); x.moveTo(20, 38); x.lineTo(44, 38); x.stroke(); }), e47.F, 2.95, 0.02, e47.g + 1.5, 0.8, 0.8, { transparent: true });
  // ---- w376236584 (west front, s from the north) ----
  house(cb, {
    a: [-264.8, -67.5], b: [-263.5, -62.4], ring: [[-264.8, -67.5], [-263.5, -62.4], [-252.8, -65.1], [-250.8, -65.6], [-252.1, -70.8]],
    eave: 9.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: brown, fill: 'panels', frame: wf },
      { kind: 'win', s: 3.6, w: 1.1, y0: 1.0, h: 1.1, col: brown, fill: 'louvres', frame: wf },
      ...[1.6, 3.8].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 0.4, s1: 5.0, y: 3.2, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  // ---- Humberto Delgado 61 (north front, s from the east) ----
  const beigeT = mats.tiles('#e2d2b8', 0.5);
  house(cb, {
    a: [-205.1, 165.5], b: [-207.3, 166.0], ring: [[-205.1, 165.5], [-207.3, 166.0], [-206.5, 169.2], [-204.3, 168.7]],
    eave: 9.4, wall: W, base: { y: 3.0, m: beigeT, uv: 0.5 }, plinth: { y: 0.05, c: '#b8a488' },
    openings: [
      { kind: 'door', s: 1.15, w: 0.9, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.06 } },
      ...[3.6, 6.4].map((y0): Opening => ({ kind: 'french', s: 1.15, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [3.5, 6.3].map((y) => ({ s0: 0.1, s1: 2.2, y, d: 0.8, rail: '#2c2f31', edge: '#ecebe6' })),
  });
  cb.b.setUV(beigeT, 0.5);
  // ---- Cândido 143 (east front, s from the south) ----
  const brickW = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#f0eee8'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#cfccc4'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(brickW, 0.4);
  house(cb, {
    a: [-154.3, -209.9], b: [-155.7, -215.4], ring: [[-154.3, -209.9], [-155.7, -215.4], [-163.0, -213.4], [-164.8, -212.9], [-163.4, -207.4]],
    eave: 7.2, wall: W, base: { y: 3.0, m: brickW, uv: 0.4 }, plinth: { y: 0.1, c: '#b9b6ae' },
    openings: [
      { kind: 'door2', s: 1.5, w: 1.9, y0: 0.05, h: 2.4, col: '#c4c8ca', fill: 'panels', frame: { c: '#9a9ea0', w: 0.08 } },
      { kind: 'door', s: 3.5, w: 0.75, y0: 0.05, h: 2.3, col: '#7a4a2a', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.8, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[1.6, 4.0].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 5.6, y: 3.1, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  // ---- w287038464 (east front, s from the south) ----
  house(cb, {
    a: [-4.2, -264.3], b: [-6.5, -272.6], ring: [[-4.2, -264.3], [-6.5, -272.6], [-15.3, -270.2], [-13.1, -261.8], [-10.4, -262.6]],
    eave: 3.4, parapet: 3.8, wall: mats.weathered('#d8b058'), wallUV: 2.5, plinth: { y: 0.3, c: '#b89848' }, cornice: '#e8dcb8',
    openings: [
      { kind: 'door', s: 3.0, w: 0.95, y0: 0.05, h: 2.3, col: '#8a8478', fill: 'panels', frame: { c: '#ecebe6', w: 0.22, stone: true } },
      { kind: 'win', s: 5.6, w: 1.1, y0: 0.9, h: 1.2, col: '#8a8478', fill: 'panels', frame: { c: '#ecebe6', w: 0.22, stone: true } },
    ],
  });
  // ---- António Capa 64 (west front, s from the north) ----
  const blk = '#1d1e20';
  house(cb, {
    a: [-94.0, -251.4], b: [-92.3, -245.1], ring: [[-94.0, -251.4], [-92.3, -245.1], [-80.0, -248.5], [-81.0, -252.1], [-82.3, -251.8], [-83.0, -254.3], [-88.7, -252.9]],
    eave: 7.0, wall: W, plinth: { y: 0.6, c: '#2c2e30', stone: true },
    openings: [
      { kind: 'win', s: 1.2, w: 0.8, y0: 1.0, h: 1.2, col: blk, fill: 'louvres', frame: { c: blk, w: 0.04 } },
      ...[3.0, 4.8].map((s): Opening => ({ kind: 'door', s, w: 0.85, y0: 0.05, h: 2.4, col: blk, fill: 'panels', frame: { c: blk, w: 0.04 } })),
      { kind: 'win', s: 1.4, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
      { kind: 'french', s: 3.2, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', frame: wf },
      { kind: 'win', s: 5.0, w: 0.9, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
    balconies: [{ s0: 0.2, s1: 6.3, y: 3.2, d: 1.1, rail: '#c9d8e0', edge: '#f2f2ee', glass: true }],
  });
  // ---- w294804076 (east front, s from the south) ----
  const yt = '#e8cc6a';
  const h076 = house(cb, {
    a: [-66.8, -252.5], b: [-68.5, -259.0], ring: [[-66.8, -252.5], [-68.5, -259.0], [-75.3, -257.2], [-81.1, -255.7], [-80.6, -253.9], [-78.4, -254.5], [-77.0, -249.7]],
    eave: 3.2, wall: mats.plaster('#f2ead0'), plinth: { y: 0.4, c: yt }, roof: false,
    bands: [{ y0: 0, y1: 3.2, c: yt, s0: 0, s1: 0.25 }, { y0: 0, y1: 3.2, c: yt, s0: 6.45, s1: 6.7 }],
    openings: [
      { kind: 'door', s: 2.4, w: 0.85, y0: 0.05, h: 2.3, col: '#2c2a28', fill: 'panels', frame: { c: yt, w: 0.2 } },
      { kind: 'win', s: 5.0, w: 0.9, y0: 1.0, h: 1.1, col: '#2f6a4a', fill: 'louvres', frame: { c: yt, w: 0.2 } },
    ],
  });
  rangeRoof(cb, h076.F, h076.L, 6.0, h076.g + 3.2, 1.6, 0.3, '#b5654a');
  // ---- República 221 (east front) ----
  const sf = { c: '#e8dcc4', w: 0.24, stone: true };
  house(cb, {
    a: [28.3, -264.1], b: [27.6, -266.5], ring: [[28.3, -264.1], [27.6, -266.5], [24.8, -265.8], [25.5, -263.4]],
    eave: 10.0, parapet: 10.8, wall: mats.plaster('#e07a76'), plinth: { y: 0.5, c: '#d8cdb4', stone: true }, cornice: '#e8dcc4',
    bands: [{ y0: 4.6, y1: 4.85, c: '#e8dcc4', p: 0.05 }],
    openings: [
      { kind: 'door2', s: 1.25, w: 1.3, y0: 0.05, h: 3.2, col: brown, fill: 'panels', frame: sf },
      { kind: 'win', s: 1.25, w: 1.1, y0: 5.6, h: 2.6, col: '#efefea', cols: 2, rows: 3, frame: sf, arch: 0.55 },
    ],
  });
  // ---- w376080707 (south front, s from the west) ----
  const o707: Opening[] = [{ kind: 'door', s: 14.2, w: 1.0, y0: 0.05, h: 2.4, col: '#2c2a28', fill: 'iron', frame: { c: '#d8d6cf', w: 0.18 } }];
  for (let s = 1.8; s < 24; s += 3.6) {
    if (Math.abs(s - 14.2) > 1.0) o707.push({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
    for (const y0 of [3.6, 6.4, 9.2]) o707.push({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.4 });
  }
  const b707: { s0: number; s1: number; y: number; d: number; rail: string; edge: string }[] = [];
  for (let s = 1.8; s < 24; s += 3.6) for (const y of [3.5, 6.3, 9.1]) b707.push({ s0: s - 0.8, s1: s + 0.8, y, d: 0.6, rail: blk, edge: '#ecebe6' });
  house(cb, {
    a: [-200.8, -168.9], b: [-177.3, -175.0], ring: [[-200.8, -168.9], [-177.3, -175.0], [-182.5, -194.5], [-192.6, -191.8], [-206.3, -188.1]],
    eave: 12.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb', stone: true },
    bands: [{ y0: 3.0, y1: 3.2, c: '#e8c040', p: 0.03 }],
    openings: o707, balconies: b707,
  });
  // ---- José Guimarães 36 (west front, s from the north) ----
  const h36 = house(cb, {
    a: [-177.8, -210.1], b: [-174.7, -198.4], ring: [[-177.8, -210.1], [-174.7, -198.4], [-168.3, -200.1], [-169.8, -205.5], [-167.1, -206.3], [-168.8, -212.5]],
    eave: 3.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, roof: false,
    bands: [{ y0: 0, y1: 3.4, c: yt, s0: 5.0, s1: 5.3 }, { y0: 0, y1: 3.4, c: yt, s0: 11.8, s1: 12.1 }, { y0: 0, y1: 0.45, c: yt, s0: 5.0, s1: 12.1 }],
    openings: [
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.3, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: { c: '#9a9ea0', w: 0.1 } },
      { kind: 'win', s: 7.6, w: 1.0, y0: 0.9, h: 1.3, col: '#2f6a4a', fill: 'louvres', frame: { c: yt, w: 0.22 } },
      { kind: 'door', s: 10.6, w: 0.9, y0: 0.05, h: 2.4, col: '#1f4a3a', fill: 'panels', frame: { c: yt, w: 0.2 } },
    ],
  });
  rangeRoof(cb, h36.F, h36.L, 6.0, h36.g + 3.4, 1.5, 0.3, '#b5654a');
  // ---- w287073105 (east front, s from the south) ----
  const org = '#e8986a';
  house(cb, {
    a: [-34.5, -260.4], b: [-36.4, -267.5], ring: [[-34.5, -260.4], [-36.4, -267.5], [-43.7, -265.7], [-44.9, -265.3], [-43.2, -258.2]],
    eave: 10.6, wall: mats.plaster('#f2e6d0'), plinth: { y: 0.5, c: '#7d858a', stone: true },
    bands: [{ y0: 0.5, y1: 2.8, c: org, s0: 1.6, s1: 3.2 }, { y0: 0.5, y1: 2.8, c: org, s0: 4.0, s1: 5.6 }, { y0: 6.4, y1: 9.8, c: org, s0: 0, s1: 1.0 }],
    openings: [
      ...[2.4, 4.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 })),
      { kind: 'door', s: 6.6, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.0, 4.6].flatMap((s) => [3.6, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 0.3, s1: 7.2, y: 3.4, d: 1.0, rail: '#2c2f31', edge: org }],
  });
  // ---- Cândido 20 (west front, s from the north) ----
  house(cb, {
    a: [-18.4, 259.8], b: [-16.2, 268.1], ring: [[-18.4, 259.8], [-16.2, 268.1], [-13.5, 267.4], [-12.9, 269.8], [-15.6, 270.5], [-15.3, 271.6], [-9.5, 270.1], [-12.6, 258.3]],
    eave: 12.5, wall: mats.plaster('#e8c060'), plinth: { y: 0.3, c: '#c9a040' },
    bands: [{ y0: 0, y1: 12.5, c: '#d8a840', s0: 4.1, s1: 4.4 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.9, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 5.2, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 7.2, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      ...[3.6, 6.6, 9.6].flatMap((y0): Opening[] => [
        { kind: 'win', s: 2.0, w: 1.6, y0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.8 },
        { kind: 'french', s: 6.4, w: 1.4, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 },
      ]),
    ],
    balconies: [3.5, 6.5, 9.5].map((y) => ({ s0: 4.8, s1: 8.2, y, d: 0.8, rail: '#a8c8c4', edge: '#e8c060', glass: true })),
  });
  // ---- António Capa 55 (east front, s from the south) ----
  house(cb, {
    a: [-100.5, -244.7], b: [-101.7, -249.3], ring: [[-100.5, -244.7], [-101.7, -249.3], [-110.5, -247.0], [-109.9, -244.8], [-108.9, -245.1], [-108.2, -242.7], [-107.3, -243.0]],
    eave: 6.4, wall: W, plinth: { y: 0.6, c: '#8f9496' },
    bands: [{ y0: 0.6, y1: 6.4, c: '#e8c040', s0: 0, s1: 0.4 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.9, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'french', s: 2.4, w: 1.1, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.8, s1: 4.4, y: 3.3, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: '25abril-47-guimaraes-36', ids: [289703554, 376236584, 377482069, 281803695, 287038464, 287073111, 294804076, 374262496, 376080707, 281803688, 287073105, 291739056, 376092914], build };
export default mod;

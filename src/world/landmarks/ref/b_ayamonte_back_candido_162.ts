// Rua de Ayamonte 18, Rua Almirante Cândido dos Reis 162 and the houses behind Ayamonte (OSM prédios w281810267,
// w281810274, w287049133, w287049140, w287038462, w287049139), from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - w281810267: an old single storey under a crenellated parapet, its white render peeling to green-grey stains: two
//    windows in stone frames on the south front (s from the west); a window and the brown door on the east front.
//  - w281810274, east front (s from the south): white, two storeys: the grille door, the brown double door, a window;
//    a railed balcony upstairs.
//  - Ayamonte 18 (374293776), south front (s from the west): the same peeling render and crenels: the grille door.
//  - Cândido 162 (281810264), south front (s from the west): cream, three storeys: a roller window, a panel of grey-blue
//    mosaic with a small window; a balcony with an iron rail upstairs.
//  - w287049133, east front (s from the south): salmon pink over marble, stone frames: the roller window, the grey door.
//  - w287049140, east front (s from the south): cream: the brown door, the window behind brown louvres; louvred French
//    windows with iron balconettes upstairs.
//  - w287038462, west front (s from the north): white with ochre trims, base and corner strip: the door, a roller window.
//  - w287049139, west front (s from the north): white over a slate plinth: the window with its roller shutter.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const stained = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(128, 128, (x) => { x.fillStyle = '#eeece4'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 70; i++) { x.globalAlpha = 0.18; x.fillStyle = ['#8fa58a', '#9aa094', '#c9b8a0'][i % 3]; x.beginPath(); x.ellipse((i * 41) % 128, (i * 67) % 128, 6 + (i % 5) * 4, 3 + (i % 3) * 3, 0, 0, 7); x.fill(); } x.globalAlpha = 1; })) });
  cb.b.setUV(stained, 2.0);
  const crenels = (F: Fr, g: number, L: number, y: number) => { for (let s = 0.2; s < L - 0.3; s += 0.7) cb.box(mats.plaster('#ecebe6'), F, s, s + 0.35, -0.1, 0.02, g + y, g + y + 0.3); };
  // ---- w281810267 (south front, s from the west; east front, s from the south) ----
  const r267: [number, number][] = [[-128.3, -188.8], [-116.5, -192.0], [-117.4, -195.2], [-120.3, -194.4], [-119.8, -192.7], [-125.9, -191.0], [-126.4, -192.6], [-129.1, -191.9], [-129.0, -191.4]];
  const s267 = house(cb, {
    a: [-128.3, -188.8], b: [-116.5, -192.0], ring: r267, mass: false, roof: false, eave: 3.4, parapet: 3.8, wall: stained, plinth: { y: 0.6, c: '#9aa094' },
    openings: [6.6, 8.6].map((s): Opening => ({ kind: 'win', s, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: stone })),
  });
  crenels(s267.F, s267.g, s267.L, 3.8);
  const e267 = house(cb, {
    a: [-116.5, -192.0], b: [-117.4, -195.2], ring: r267, mass: false, roof: false, eave: 3.4, parapet: 3.8, wall: stained, plinth: { y: 0.6, c: '#9aa094' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: stone },
      { kind: 'door', s: 2.5, w: 0.75, y0: 0.05, h: 2.3, col: '#6a3a22', fill: 'panels', frame: stone },
    ],
  });
  crenels(e267.F, e267.g, e267.L, 3.8);
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(r267, 0.3), s267.g - 0.5, s267.g + 3.4);
  // ---- w281810274 (east front, s from the south) ----
  house(cb, {
    a: [-117.4, -195.2], b: [-118.7, -200.3], ring: [[-117.4, -195.2], [-118.7, -200.3], [-126.9, -198.1], [-125.4, -193.0], [-120.3, -194.4]],
    eave: 8.7, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: wf },
      { kind: 'door2', s: 2.4, w: 1.1, y0: 0.05, h: 2.35, col: '#6a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'french', s: 1.4, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
      { kind: 'win', s: 4.0, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
      ...[1.4, 4.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 6.8, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0.3, s1: 3.5, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#e6dccb', front: '#e6dccb', solid: 0.4 }],
  });
  // ---- Ayamonte 18 (south front, s from the west) ----
  const h18 = house(cb, {
    a: [-132.5, -185.8], b: [-127.8, -187.2], ring: [[-132.5, -185.8], [-127.8, -187.2], [-129.0, -191.4], [-130.0, -191.1], [-130.8, -194.1], [-133.5, -193.3], [-132.8, -190.5], [-133.7, -190.3]],
    eave: 3.4, parapet: 3.8, wall: stained, plinth: { y: 0.6, c: '#9aa094' },
    openings: [{ kind: 'door', s: 2.8, w: 0.75, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'iron', frame: wf }],
  });
  crenels(h18.F, h18.g, h18.L, 3.8);
  // ---- Cândido 162 (south front, s from the west) ----
  const mos = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#8e9aa3', '#a7b2ba', '#7d8a93', '#b9c2c8'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  cb.b.setUV(mos, 0.3);
  const h162 = house(cb, {
    a: [-138.7, -185.1], b: [-132.7, -186.7], ring: [[-138.7, -185.1], [-132.7, -186.7], [-133.7, -190.3], [-139.7, -188.6]],
    eave: 9.9, wall: mats.plaster('#efe0b4'), plinth: { y: 0.6, c: '#e6e2d8', stone: true },
    openings: [
      { kind: 'win', s: 1.5, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 3.4, w: 0.7, y0: 1.2, h: 0.9, col: '#efefea', frame: wf },
      { kind: 'win', s: 5.0, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 1.5, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'french', s: 3.8, w: 1.1, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
      ...[1.5, 3.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 6.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 2.5, s1: 5.5, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#e6dccb' }],
  });
  for (const [s0, s1] of [[2.5, 3.0], [3.8, 4.3]] as const) cb.box(mos, h162.F, s0, s1, -0.01, 0.02, h162.g + 0.6, h162.g + 3.0);
  // ---- w287049133 (east front, s from the south) ----
  house(cb, {
    a: [6.5, -225.4], b: [4.3, -233.2], ring: [[6.5, -225.4], [4.3, -233.2], [-2.4, -231.4], [-3.8, -231.0], [-1.6, -223.2]],
    eave: 6.4, wall: mats.plaster('#e8a090'), plinth: { y: 0.6, c: '#e6e2d8', stone: true },
    openings: [
      { kind: 'win', s: 2.8, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.95 },
      { kind: 'door', s: 4.7, w: 0.8, y0: 0.05, h: 2.35, col: '#9aa0a3', fill: 'glass', cols: 1, rows: 3, frame: stone },
      { kind: 'win', s: 2.8, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: stone, shutter: 0.6 },
    ],
  });
  // ---- w287049140 (east front, s from the south) ----
  house(cb, {
    a: [-25.2, -225.5], b: [-26.6, -230.4], ring: [[-25.2, -225.5], [-26.6, -230.4], [-37.3, -227.4], [-36.0, -222.5]],
    eave: 7.8, wall: mats.plaster('#f0e2c0'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.4, w: 0.8, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      ...[1.6, 3.4].flatMap((s) => [3.4, 6.0].map((y0): Opening => ({ kind: 'french', s, w: 0.8, y0, h: 1.8, col: '#5a3a2a', fill: 'louvres', frame: wf }))),
    ],
    balconies: [3.35, 5.95].flatMap((y) => [1.6, 3.4].map((s) => ({ s0: s - 0.55, s1: s + 0.55, y, d: 0.35, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- w287038462 (west front, s from the north) ----
  const och = '#e8c04a';
  house(cb, {
    a: [-19.4, -232.7], b: [-17.9, -227.1], ring: [[-19.4, -232.7], [-17.9, -227.1], [-10.5, -229.1], [-12.0, -234.7]],
    eave: 3.6, wall: W, plinth: { y: 0.4, c: och }, cornice: och, bands: [{ y0: 0, y1: 3.6, c: och, s0: 5.5, s1: 5.8 }],
    openings: [
      { kind: 'door', s: 2.0, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.6, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: och, w: 0.14 }, shutter: 0.95 },
    ],
  });
  // ---- w287049139 (west front, s from the north) ----
  house(cb, {
    a: [-53.0, -229.1], b: [-51.5, -223.4], ring: [[-53.0, -229.1], [-51.5, -223.4], [-43.7, -225.6], [-45.2, -231.2]],
    eave: 3.6, wall: W, plinth: { y: 0.5, c: '#3f4448' },
    openings: [{ kind: 'win', s: 4.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 }],
  });
}

const mod: RefModule = { name: 'ayamonte-back-candido-162', ids: [281810267, 281810274, 374293776, 281810264, 287049133, 287049140, 287038462, 287049139], build };
export default mod;

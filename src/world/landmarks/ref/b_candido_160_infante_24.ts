// Rua Almirante Cândido dos Reis 135 / 160, Rua Dr. José Guimarães 26, Rua Infante Dom Henrique 24, the António Passos
// row (OSM prédio w289693840), Rua Doutor Teófilo Braga 66-B and Rua Conselheiro Frederico Ramirez 51, from Diogo's
// photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Cândido 160 (281794262), west front (s from the north): white over a grey plinth, two storeys: the big window in a
//    stone frame, the wooden grille door "160" in a grey frame, a screen of concrete lattice blocks; a slab above.
//  - José Guimarães 26 (281331103), west front (s from the north): grey render over marble: the dark garage doors, a
//    small square window, the grey door "26" under a transom in a white strip; windows upstairs.
//  - Cândido 135 (281331108), north front (s from the east): a long white wall over a tall grey plinth: one window
//    with arched muntins in a grey frame.
//  - Infante 24 (281278061), west front (s from the north): four storeys, cream over a dado of grey-and-cream checker
//    tiles, a slab over the ground floor: windows with roller shutters, floor on floor.
//  - The António Passos row (289693840), north front (s from the east): white three-storey town houses (the photo shows
//    one; the others repeat it) and, at the west end, an ochre bay with a green garage door: a green door in
//    a recessed porch between two small green-framed windows, a balcony with horizontal rails above, windows beside.
//  - Teófilo Braga 66-B (373901304), west front (s from the north): the shop "LAR": yellow ground floor under a white
//    awning, display windows boarded with graffitied panels, the glass door; white floors above.
//  - Ramirez 51 (373901319), north front (s from the east): white with a beige panel: the blue door, a roller window.
import * as THREE from 'three';
import { Fr, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.22 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  // ---- Cândido 160 (west front, s from the north) ----
  const h160 = house(cb, {
    a: [-137.7, -177.2], b: [-135.0, -167.7], ring: [[-137.7, -177.2], [-135.0, -167.7], [-129.1, -169.3], [-130.9, -175.6], [-127.7, -176.4], [-128.7, -179.8]],
    eave: 6.4, wall: W, plinth: { y: 0.6, c: gr },
    openings: [
      { kind: 'win', s: 5.0, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: stone },
      { kind: 'door', s: 7.6, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'bars', frame: grey },
      { kind: 'win', s: 5.0, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'french', s: 8.2, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#3a3c3e'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#f3f2ee'; x.lineWidth = 5; x.beginPath(); x.ellipse(16, 16, 10, 14, 0, 0, 7); x.stroke(); })) });
  cb.b.setUV(lattice, 0.3);
  cb.box(lattice, h160.F, 8.3, 9.3, -0.05, 0.05, h160.g + 0.3, h160.g + 2.5);
  cb.box(mats.plaster('#f2f1ec'), h160.F, 6.6, h160.L, 0, 0.9, h160.g + 3.0, h160.g + 3.2);
  // ---- José Guimarães 26 (west front, s from the north) ----
  const h26 = house(cb, {
    a: [-163.5, -159.4], b: [-160.9, -150.4], ring: [[-163.5, -159.4], [-160.9, -150.4], [-157.5, -151.4], [-148.6, -153.9], [-150.3, -160.0], [-153.3, -159.1], [-154.1, -161.9], [-155.2, -161.6]],
    eave: 6.6, wall: mats.plaster('#a9adb0'), plinth: { y: 0.6, c: '#c4c8ca', stone: true },
    bands: [{ y0: 0, y1: 6.6, c: '#f3f2ee', s0: 7.3, s1: 8.3 }],
    openings: [
      { kind: 'door2', s: 4.6, w: 2.2, y0: 0.05, h: 2.3, col: '#1d1e20', fill: 'panels', frame: { c: '#1d1e20', w: 0.05 } },
      { kind: 'win', s: 6.6, w: 0.5, y0: 1.2, h: 0.5, col: '#efefea', frame: { c: '#e6e2d8', w: 0.1, stone: true } },
      { kind: 'door', s: 7.8, w: 0.75, y0: 0.05, h: 2.3, col: '#b9bcbc', fill: 'glass', cols: 2, rows: 3, frame: { c: '#c4c8ca', w: 0.06 } },
      { kind: 'win', s: 7.8, w: 0.75, y0: 2.45, h: 0.35, col: '#efefea', cols: 1, rows: 1, frame: { c: '#c4c8ca', w: 0.06 } },
      ...[4.6, 7.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
    ],
  });
  void h26;
  // ---- Cândido 135 (north front, s from the east) ----
  house(cb, {
    a: [-144.4, -174.2], b: [-154.6, -171.4], ring: [[-144.4, -174.2], [-154.6, -171.4], [-152.3, -163.5], [-149.7, -164.2], [-149.4, -163.2], [-145.2, -164.4], [-141.9, -165.3]],
    eave: 4.3, parapet: 4.7, wall: W, plinth: { y: 1.0, c: gr, stone: true }, cornice: '#ecebe6',
    openings: [{ kind: 'win', s: 6.0, w: 0.8, y0: 1.3, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: grey, arch: 0.2 }],
  });
  // ---- Infante 24 (west front, s from the north) ----
  const checker = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#e6dcc0'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#4f5457'; x.fillRect(0, 0, 16, 16); x.fillRect(16, 16, 16, 16); })) });
  const w24: Opening[] = [];
  for (const s of [2.2, 4.8, 7.5, 10.0]) for (const y0 of [1.0, 3.9, 6.7, 9.5]) w24.push({ kind: 'win', s, w: 1.1, y0, h: 1.2, col: '#efefea', frame: { c: '#e6e2d8', w: 0.1, stone: true }, shutter: 0.9 });
  const h24 = house(cb, {
    a: [-191.7, -130.5], b: [-188.3, -118.3], ring: [[-191.7, -130.5], [-188.3, -118.3], [-179.6, -120.6], [-181.0, -125.7], [-177.9, -126.5], [-179.2, -131.4], [-182.0, -130.6], [-182.6, -132.9]],
    eave: 11.4, wall: mats.plaster('#ecdfc2'), base: { y: 0.8, m: checker, uv: 0.3 }, plinth: { y: 0.05, c: '#4f5457' }, openings: w24,
  });
  cb.b.setUV(checker, 0.3);
  cb.box(mats.plaster('#e6d8b8'), h24.F, 0, h24.L, 0, 0.8, h24.g + 2.9, h24.g + 3.3);
  // ---- the António Passos row (north front, s from the east) ----
  const gfr = { c: '#2f5a3e', w: 0.06 };
  const row: Opening[] = [];
  for (const c of [2.9, 8.8, 14.8]) {
    row.push({ kind: 'door', s: c, w: 0.85, y0: 0.05, h: 2.3, col: '#1f5a3e', fill: 'panels', frame: { c: '#e6e2d8', w: 0.2 } });
    for (const d of [-1.3, 1.3]) row.push({ kind: 'win', s: c + d, w: 0.5, y0: 1.0, h: 1.0, col: '#efefea', frame: gfr });
    row.push({ kind: 'french', s: c, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: gfr });
    row.push({ kind: 'win', s: c + 2.0, w: 1.0, y0: 3.9, h: 1.2, col: '#efefea', frame: gfr, shutter: 0.4 });
    row.push({ kind: 'win', s: c, w: 1.0, y0: 6.6, h: 1.2, col: '#efefea', frame: gfr, shutter: 0.4 });
  }
  house(cb, {
    a: [-76.7, 194.5], b: [-99.5, 200.6], ring: [[-76.7, 194.5], [-99.5, 200.6], [-97.7, 206.8], [-88.2, 204.2], [-84.1, 203.1], [-82.9, 207.9], [-80.4, 207.2], [-73.8, 205.6], [-74.8, 201.5], [-76.6, 202.0], [-77.5, 198.8], [-75.7, 198.4]],
    eave: 9.0, wall: W, plinth: { y: 0.4, c: '#d6d0c2', stone: true }, openings: [
      ...row,
      { kind: 'door2', s: 21.0, w: 2.6, y0: 0.05, h: 2.6, col: '#1f5a3e', fill: 'louvres', frame: { c: '#f3f2ee', w: 0.1 } },
    ],
    balconies: [2.9, 8.8, 14.8].map((c) => ({ s0: c - 0.8, s1: c + 0.8, y: 3.3, d: 0.5, rail: '#3a3c3e', edge: '#ecebe6' })),
  });
  // the west end is an ochre bay with a green sectional garage door and a white corner pilaster (photo from A Lojinha)
  const Frow = Fr.on([-76.7, 194.5], [-99.5, 200.6]), grow = cb.ground([-96.0, 199.6]);
  for (const [s0, s1, y0, y1] of [[17.9, 19.7, 0.4, 6.0], [22.3, 23.25, 0.4, 6.0], [19.7, 22.3, 2.75, 6.0]]) cb.box(mats.plaster('#e8c46a'), Frow, s0, s1, -0.005, 0.01, grow + y0, grow + y1);
  cb.box(mats.plaster('#f3f2ee'), Frow, 23.25, 23.6, -0.005, 0.02, grow, grow + 6.0);
  // ---- Teófilo Braga 66-B (west front, s from the north) ----
  const board = textTex(128, 128, (x) => { x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#3a2a5a'; x.lineWidth = 4; x.beginPath(); x.moveTo(20, 50); x.bezierCurveTo(40, 20, 60, 80, 90, 40); x.moveTo(30, 90); x.bezierCurveTo(50, 70, 80, 110, 100, 80); x.stroke(); });
  const ups: Opening[] = [];
  for (let s = 1.6; s < 15.0; s += 3.0) for (const y0 of [4.0, 6.9, 9.8]) ups.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
  const h66 = house(cb, {
    a: [-226.4, 14.9], b: [-222.3, 29.5], ring: [[-226.4, 14.9], [-222.3, 29.5], [-221.5, 29.3], [-222.5, 25.7], [-220.2, 25.1], [-219.2, 28.7], [-216.3, 27.8], [-217.3, 24.4], [-215.3, 23.8], [-214.3, 27.3], [-213.7, 27.1], [-217.5, 13.4], [-217.8, 12.5], [-220.2, 13.2]],
    eave: 12.8, wall: W, base: { y: 3.2, m: mats.plaster('#ecc043') }, plinth: { y: 0.1, c: '#c9a63a' },
    openings: [
      { kind: 'win', s: 10.6, w: 1.7, y0: 0.4, h: 2.3, col: '#f3f2ee', cols: 1, rows: 1, frame: wf },
      { kind: 'door', s: 12.4, w: 1.0, y0: 0.05, h: 2.6, col: '#dfe6ea', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 13.8, w: 1.3, y0: 0.4, h: 2.3, col: '#f3f2ee', cols: 1, rows: 1, frame: wf },
      ...ups,
    ],
  });
  for (const [s, w] of [[10.6, 1.6], [13.8, 1.2]] as const) cb.plane(board, h66.F, s, -0.12, h66.g + 1.55, w, 2.1);
  // ---- Ramirez 51 (north front, s from the east) ----
  house(cb, {
    a: [-220.2, -27.0], b: [-223.8, -26.0], ring: [[-220.2, -27.0], [-223.8, -26.0], [-221.0, -15.5], [-217.5, -16.5]],
    eave: 5.6, wall: W, plinth: { y: 0.4, c: '#d6d0c2', stone: true }, bands: [{ y0: 0.4, y1: 2.7, c: '#e6d2a8', s0: 0.4, s1: 1.7 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.7, y0: 0.05, h: 2.3, col: '#2a5fae', fill: 'panels', frame: { c: '#a8c8e0', w: 0.12 } },
      { kind: 'win', s: 2.6, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
}

const mod: RefModule = { name: 'candido-160-infante-24', ids: [281794262, 281331103, 281331108, 281278061, 289693840, 373901304, 373901319], build };
export default mod;

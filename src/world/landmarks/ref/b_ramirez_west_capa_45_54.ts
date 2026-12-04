// The west end of Rua Conselheiro Frederico Ramirez (OSM prédios w376236574 / 575 / 576 and Nº 56), Rua Dr. José
// Guimarães 25 / 30 and Rua António Capa 45 / 54, from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - w376236574, east front (s from the south): brown tiles on the ground floor: the grille door, two roller windows,
//    the white door; a white balcony slab with a railing above.
//  - w376236575: a white single storey under a tiled eave, grey plinth and frames, little V marks over the openings:
//    the window behind white louvres, the white door.
//  - w376236576: white, two storeys, an ochre corner strip: the wooden door, the window behind brown louvres; a balcony
//    with an iron rail and brown louvred French windows upstairs.
//  - Ramirez 56 (376978703), south front (s from the west): navy mosaic over a marble plinth: a roller window, the nail
//    studio's window with its sign; white floors above.
//  - José Guimarães 30 (281331106), west front (s from the north): white: a window, the wooden door.
//  - José Guimarães 25 (281278055), west front (s from the north): stained white over a tall dark grey plinth: the
//    metal roller garage door under a strip of transom windows.
//  - António Capa 45 (282030014), east front (s from the south): an old pale-yellow single storey with white pilasters
//    and cornice, peeling: two wooden doors and a window in stone frames.
//  - António Capa 54 (294799100), west front (s from the north): cream with green trims and green V crests on the
//    parapet: the green door, a roller window.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.22 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#e9e6dc', w: 0.2, stone: true };
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  const vee = (F: Fr, g: number, s: number, y: number, c: string) => cb.geo(paintMat(c, 0.7, 0), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.18, 0.2), new THREE.Vector2(-0.12, 0.2), new THREE.Vector2(0, 0.03), new THREE.Vector2(0.12, 0.2), new THREE.Vector2(0.18, 0.2), new THREE.Vector2(0, -0.05)])), F, s, 0.02, g + y);
  // ---- w376236574 (east front, s from the south) ----
  const brownTiles = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#a0522d'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#7a3a1e'; x.strokeRect(0.5, 0.5, 15, 15); x.strokeRect(16.5, 16.5, 15, 15); x.strokeRect(16.5, 0.5, 15, 15); x.strokeRect(0.5, 16.5, 15, 15); })) });
  house(cb, {
    a: [-214.0, -57.5], b: [-215.4, -63.1], ring: [[-214.0, -57.5], [-215.4, -63.1], [-227.3, -60.0], [-231.7, -58.8], [-230.2, -53.3]],
    eave: 6.8, wall: W, base: { y: 3.0, m: brownTiles, uv: 0.3 }, plinth: { y: 0.4, c: '#8e9599', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.7, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.3, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 3.6, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 4.9, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[1.6, 4.2].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 5.6, y: 3.1, d: 0.9, rail: '#2c2f31', edge: '#f2f2ee', front: '#f2f2ee', solid: 0.6 }],
  });
  cb.b.setUV(brownTiles, 0.3);
  // ---- w376236575 ----
  const h575 = house(cb, {
    a: [-215.4, -63.1], b: [-216.7, -68.0], ring: [[-215.4, -63.1], [-216.7, -68.0], [-220.1, -67.1], [-227.3, -65.2], [-226.5, -62.4], [-227.9, -62.1], [-227.3, -60.0]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: gr }, roof: false, bands: [{ y0: 2.75, y1: 2.85, c: gr, p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.5, w: 0.75, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: grey },
      { kind: 'door', s: 3.6, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: grey },
    ],
  });
  eave(h575.F, h575.g, h575.L, 3.3);
  for (const s of [1.5, 3.6]) vee(h575.F, h575.g, s, 3.0, '#6a6f73');
  // ---- w376236576 ----
  house(cb, {
    a: [-216.7, -68.0], b: [-218.3, -74.1], ring: [[-216.7, -68.0], [-218.3, -74.1], [-228.3, -71.4], [-228.8, -71.2], [-227.9, -68.2], [-221.0, -70.1], [-220.1, -67.1]],
    eave: 6.4, wall: W, plinth: { y: 0.4, c: '#e2dfd8' }, bands: [{ y0: 0, y1: 6.4, c: '#e8c04a', s0: 0, s1: 0.2 }],
    openings: [
      { kind: 'door', s: 1.3, w: 0.8, y0: 0.05, h: 2.35, col: '#5a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.2, w: 0.9, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'french', s: 1.3, w: 0.9, y0: 3.4, h: 2.0, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.2, w: 0.9, y0: 4.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.3, s1: 3.9, y: 3.3, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- Ramirez 56 (south front, s from the west) ----
  const navy = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#2a2f4a', '#3a4060', '#1f2438', '#4a5070'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  const ups56: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) for (const s of [1.4, 4.6]) ups56.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h56 = house(cb, {
    a: [-230.2, -33.1], b: [-224.1, -34.7], ring: [[-230.2, -33.1], [-224.1, -34.7], [-227.3, -47.5], [-229.9, -46.8], [-238.9, -44.5], [-237.8, -40.2], [-237.2, -40.4], [-236.8, -38.7], [-231.9, -40.0]],
    eave: 12.0, wall: W, base: { y: 3.0, m: navy, uv: 0.3 }, plinth: { y: 0.6, c: '#c4c8ca', stone: true },
    openings: [
      { kind: 'win', s: 1.0, w: 1.3, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 4.8, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', frame: wf },
      ...ups56,
    ],
  });
  cb.b.setUV(navy, 0.3);
  cb.plane(textTex(128, 96, (x) => { x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#8aa05a'; x.font = 'italic 24px serif'; x.fillText('Studio Nails', 8, 40); x.fillStyle = '#6a6c6e'; x.font = '12px sans-serif'; x.fillText('unhas · estética', 14, 68); }), h56.F, 4.0, 0.03, h56.g + 1.9, 0.9, 0.65);
  // ---- José Guimarães 30 (west front, s from the north) ----
  house(cb, {
    a: [-165.9, -168.4], b: [-164.7, -163.9], ring: [[-165.9, -168.4], [-164.7, -163.9], [-156.5, -166.2], [-157.8, -170.6]],
    eave: 3.4, parapet: 3.8, wall: W, plinth: { y: 0.3, c: '#e2dfd8' }, cornice: '#2a5fae',
    openings: [
      { kind: 'win', s: 1.3, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', cols: 1, rows: 2, frame: wf },
      { kind: 'door', s: 3.2, w: 0.75, y0: 0.05, h: 2.3, col: '#6a4a2a', fill: 'panels', frame: wf },
    ],
  });
  // ---- José Guimarães 25 (west front, s from the north) ----
  house(cb, {
    a: [-199.0, -160.8], b: [-196.2, -150.9], ring: [[-199.0, -160.8], [-196.2, -150.9], [-195.2, -147.3], [-192.5, -137.0], [-168.2, -143.2], [-169.1, -146.4], [-171.7, -145.7], [-172.7, -149.1], [-170.0, -149.9], [-174.8, -167.1]],
    eave: 9.6, wall: mats.weathered('#e8e6e0'), wallUV: 3, plinth: { y: 1.2, c: '#5c6164' },
    openings: [
      { kind: 'door2', s: 8.6, w: 2.4, y0: 0.05, h: 2.5, col: '#a9adb0', fill: 'louvres', frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'win', s: 8.6, w: 2.4, y0: 2.75, h: 0.5, col: '#efefea', cols: 3, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
    ],
  });
  // ---- António Capa 45 (east front, s from the south) ----
  const h45 = house(cb, {
    a: [-90.8, -208.9], b: [-92.3, -214.6], ring: [[-90.8, -208.9], [-92.3, -214.6], [-95.7, -213.7], [-96.2, -215.9], [-93.0, -216.8], [-93.2, -217.6], [-100.4, -215.5], [-103.5, -214.6], [-103.1, -213.0], [-104.2, -212.7], [-102.3, -205.9], [-100.5, -206.4], [-97.3, -207.2]],
    eave: 3.4, parapet: 4.2, wall: mats.weathered('#ead9a0'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9b88a' }, cornice: '#f3f0e8',
    bands: [{ y0: 0, y1: 4.2, c: '#f3f0e8', s0: 0, s1: 0.3 }, { y0: 0, y1: 4.2, c: '#f3f0e8', s0: 5.6, s1: 5.9 }, { y0: 3.4, y1: 4.2, c: '#f3f0e8', s0: 2.9, s1: 3.2 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#a8582e', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.2, w: 0.9, y0: 0.9, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: stone },
      { kind: 'door', s: 5.0, w: 0.75, y0: 0.05, h: 2.3, col: '#a8582e', fill: 'panels', frame: stone },
    ],
  });
  void h45;
  // ---- António Capa 54 (west front, s from the north) ----
  const green = '#2f6a4a';
  const h54 = house(cb, {
    a: [-85.9, -222.8], b: [-84.5, -218.0], ring: [[-85.9, -222.8], [-84.5, -218.0], [-75.5, -220.4], [-73.0, -221.1], [-73.4, -222.5], [-76.4, -221.6], [-77.4, -225.3]],
    eave: 3.4, parapet: 4.1, wall: mats.plaster('#efe6c8'), plinth: { y: 0.5, c: '#3f4448', stone: true }, cornice: green,
    bands: [{ y0: 0, y1: 4.1, c: green, s0: 0.1, s1: 0.3 }],
    openings: [
      { kind: 'door', s: 2.0, w: 0.75, y0: 0.05, h: 2.3, col: '#1f5a3e', fill: 'panels', frame: { c: '#f3f2ee', w: 0.1 } },
      { kind: 'win', s: 3.6, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  for (const s of [1.6, 2.4]) vee(h54.F, h54.g, s, 3.65, green);
}

const mod: RefModule = { name: 'ramirez-west-capa-45-54', ids: [376236574, 376236575, 376236576, 376978703, 281331106, 281278055, 282030014, 294799100, 281278056], build };
export default mod;

// The street west of 25 de Abril 40 - 44 (west fronts, s from the north), from nº 19 up to Combatentes, and the two
// houses on Combatentes' south side by its corner, from Diogo's photos (Street View 2026-05), on the align.json fronts.
//  - 377478621: blue-and-white azulejos over a black marble plinth: the window with its roller shutter, the door with
//    its green-and-yellow glass.
//  - 377478622: ochre honeycomb tiles over grey marble: the window with its roller shutter, the white grille door.
//  - 377478624: white, two panels of pierced vents in the parapet: a window, a door.
//  - 377478625: old pale-yellow single storey under a tiled roof, both openings bricked up: one painted over with a
//    face, the other pink with "DON'T BE A SLAVE" sprayed across it.
//  - 377478626 (the Combatentes corner): white render peeling to ochre: the window with its roller shutter in a stone
//    frame, the street plate; at its east end a brown door under a raised parapet of pierced blocks; on the side
//    street a brown door.
//  - 377478627 (Combatentes): two storeys: the brown garage door, two arched windows behind white grilles in the
//    recessed porch, the brown door; a big brown-louvred window on an iron balcony upstairs.
import * as THREE from 'three';
import { Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), white = { c: '#f1f0ea', w: 0.08 };
  const vents = (F: Fr, g: number, s: number, y: number) => {
    cb.box(paintMat('#efeee8', 0.7, 0), F, s - 0.42, s + 0.42, -0.01, 0.03, g + y, g + y + 0.34);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cb.box(paintMat('#3a3835', 0.9, 0), F, s - 0.36 + i * 0.19, s - 0.24 + i * 0.19, 0.03, 0.035, g + y + 0.05 + j * 0.15, g + y + 0.15 + j * 0.15);
  };
  // ---- 377478621: azulejos ----
  house(cb, {
    a: [-211.3, 252.2], b: [-210.0, 257.3], ring: [[-211.3, 252.2], [-210.0, 257.3], [-199.9, 254.8], [-201.3, 249.7], [-204.4, 250.4]],
    eave: 3.5, parapet: 3.9, wall: mats.azulejo('#2f4f8f', '#6f8fc0'), wallUV: 0.3, plinth: { y: 0.65, c: '#3a3d40', stone: true },
    bands: [{ y0: 3.5, y1: 3.9, c: '#f2f1ec', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: white, shutter: 0.75 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#ecebe6', fill: 'glass', cols: 3, rows: 1, frame: white },
    ],
  });
  // ---- 377478622: honeycomb tiles ----
  const honey = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(64, 56, (x) => {
    x.fillStyle = '#b8741f'; x.fillRect(0, 0, 64, 56);
    const hex = (cx: number, cy: number) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15); } x.closePath(); x.fillStyle = '#d99a3e'; x.fill(); };
    for (const [cx, cy] of [[16, 14], [48, 14], [0, 42], [32, 42], [64, 42]] as const) hex(cx, cy);
  })) });
  house(cb, {
    a: [-212.4, 247.8], b: [-211.3, 252.2], ring: [[-212.4, 247.8], [-211.3, 252.2], [-204.4, 250.4], [-204.9, 248.6], [-201.5, 247.8], [-202.2, 245.2]],
    eave: 3.5, parapet: 3.9, wall: honey, wallUV: 0.25, plinth: { y: 0.55, c: '#7d8285', stone: true },
    bands: [{ y0: 3.5, y1: 3.9, c: '#f2f1ec', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: white, shutter: 0.85 },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 4, frame: white },
    ],
  });
  // ---- 377478624: white with vents ----
  const h24 = house(cb, {
    a: [-213.9, 242.3], b: [-212.4, 247.8], ring: [[-213.9, 242.3], [-212.4, 247.8], [-202.2, 245.2], [-203.6, 239.8], [-204.3, 239.9]],
    eave: 3.3, parapet: 3.8, wall: W, plinth: { y: 0.4, c: '#d6d5cf' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: white, shutter: 0.6 },
      { kind: 'door', s: 4.0, w: 0.85, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'panels', frame: white },
    ],
  });
  vents(h24.F, h24.g, 1.6, 3.32); vents(h24.F, h24.g, 4.0, 3.32);
  // ---- 377478625: the old yellow house with its bricked-up openings ----
  const h25 = house(cb, {
    a: [-215.1, 237.7], b: [-213.9, 242.3], ring: [[-215.1, 237.7], [-213.9, 242.3], [-204.3, 239.9], [-205.5, 235.3]],
    eave: 2.9, wall: mats.weathered('#ecdba4'), wallUV: 2.5, plinth: { y: 0.3, c: '#cdbf98' }, roof: false,
    openings: [],
  });
  rangeRoof(cb, h25.F, h25.L, 9.6, h25.g + 2.9, 1.3, 0.3, '#a9674d');
  const face = textTex(128, 256, (x) => {
    x.fillStyle = '#a7a49d'; x.fillRect(0, 0, 128, 256); x.strokeStyle = '#3a3836'; x.lineWidth = 4;
    x.beginPath(); x.ellipse(64, 110, 40, 60, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(48, 95, 8, 0, 7); x.arc(80, 95, 8, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(44, 145); x.quadraticCurveTo(64, 160, 84, 145); x.stroke(); x.font = 'bold 18px sans-serif'; x.fillStyle = '#3a3836'; x.fillText('ART', 40, 220);
  });
  cb.plane(face, h25.F, 1.2, 0.012, h25.g + 1.2, 0.9, 1.85);
  const slave = textTex(128, 256, (x) => {
    x.fillStyle = '#e7a3a0'; x.fillRect(0, 0, 128, 256); x.fillStyle = 'rgba(250,250,248,0.85)';
    for (let i = 0; i < 9; i++) x.fillRect(10 + ((i * 37) % 80), 10 + i * 14, 30 + ((i * 13) % 40), 20);
    x.fillStyle = '#2e2c2a'; x.font = 'bold 20px sans-serif'; x.fillText("DON'T BE", 18, 200); x.font = 'bold 26px sans-serif'; x.fillText('A SLAVE', 14, 232);
  });
  cb.plane(slave, h25.F, 3.4, 0.012, h25.g + 1.15, 0.95, 1.9);
  // ---- 377478626: the Combatentes corner, peeling (north face, s from the east) ----
  const peel = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = '#f1efe9'; x.fillRect(0, 0, 256, 256); let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) { x.fillStyle = ['rgba(214,180,120,0.3)', 'rgba(196,160,104,0.24)', 'rgba(150,140,125,0.16)'][i % 3]; x.beginPath(); x.ellipse(r() * 256, r() * 256, 3 + r() * 12, 2 + r() * 8, r() * 3, 0, 7); x.fill(); }
  })) });
  cb.b.setUV(peel, 2.5);
  const ring26: [number, number][] = [[-215.1, 237.7], [-216.7, 231.9], [-203.7, 228.5], [-202.2, 234.5], [-205.5, 235.3]];
  const n26 = house(cb, {
    a: ring26[2], b: ring26[1], ring: ring26, mass: false, eave: 3.5, parapet: 3.9, wall: peel, plinth: { y: 0.4, c: '#d8d4c8' },
    openings: [
      { kind: 'door', s: 1.3, w: 0.9, y0: 0.05, h: 2.3, col: '#6a3f28', fill: 'panels', frame: { c: '#e4ddcb', w: 0.1, stone: true } },
      { kind: 'win', s: 6.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#e4ddcb', w: 0.16, sill: true, stone: true }, shutter: 0.75 },
    ],
  });
  // the raised parapet of pierced blocks at its east end, the street plate
  cb.box(paintMat('#f1f0ea', 0.8, 0), n26.F, 0, 2.5, -0.22, 0, n26.g + 3.9, n26.g + 4.0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    cb.box(paintMat('#efeee8', 0.8, 0), n26.F, 0.1 + i * 0.4, 0.5 + i * 0.4, -0.2, -0.17, n26.g + 4.0 + j * 0.3, n26.g + 4.04 + j * 0.3);
    cb.box(paintMat('#efeee8', 0.8, 0), n26.F, 0.1 + i * 0.4, 0.14 + i * 0.4, -0.2, -0.17, n26.g + 4.0 + j * 0.3, n26.g + 4.3 + j * 0.3);
  }
  cb.plane(textTex(128, 48, (x) => { x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, 128, 48); x.strokeStyle = '#2c2c2c'; x.strokeRect(2, 2, 124, 44); x.fillStyle = '#1e1e1e'; x.font = '9px sans-serif'; x.fillText('RUA', 56, 13); x.font = 'bold 10px sans-serif'; x.fillText('COMBATENTES DA', 14, 27); x.fillText('GRANDE GUERRA', 18, 40); }), n26.F, 9.2, 0.02, n26.g + 2.7, 0.6, 0.24);
  const w26 = house(cb, {
    a: ring26[1], b: ring26[0], ring: ring26, mass: false, roof: false, eave: 3.5, parapet: 3.9, wall: peel, plinth: { y: 0.4, c: '#d8d4c8' },
    openings: [{ kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.25, col: '#6a3f28', fill: 'panels', frame: { c: '#e4ddcb', w: 0.1, stone: true } }],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), [n26.F.W(0, -0.3), n26.F.W(n26.L - 0.3, -0.3), w26.F.W(0.3, -0.3), w26.F.W(w26.L, -0.3), ring26[4], ring26[3]], n26.g - 0.5, n26.g + 3.5);
  // ---- 377478627: the two-storey on Combatentes (s from the east) ----
  const br = '#5b3a27', iron = paintMat('#1d1e20', 0.5, 0.45);
  const h27 = house(cb, {
    a: [-194.7, 226.0], b: [-203.7, 228.5], ring: [[-194.7, 226.0], [-203.7, 228.5], [-202.2, 234.5], [-199.8, 244.0], [-193.2, 242.3], [-195.2, 234.3], [-192.7, 233.7]],
    eave: 7.6, wall: W, plinth: { y: 0.3, c: '#d6d4cd' },
    openings: [
      { kind: 'door2', s: 1.1, w: 1.6, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 3.4, w: 0.65, y0: 0.9, h: 1.3, col: '#f2f2ee', fill: 'bars', frame: 'none', arch: 0.32 },
      { kind: 'win', s: 4.5, w: 0.65, y0: 0.9, h: 1.3, col: '#f2f2ee', fill: 'bars', frame: 'none', arch: 0.32 },
      { kind: 'door', s: 5.9, w: 0.9, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'french', s: 1.1, w: 0.9, y0: 3.5, h: 2.1, col: br, fill: 'louvres', frame: 'none' },
      { kind: 'french', s: 4.0, w: 1.3, y0: 3.5, h: 2.1, col: br, fill: 'louvres', frame: 'none' },
      { kind: 'win', s: 7.6, w: 0.9, y0: 4.0, h: 1.3, col: '#efefea', frame: white, shutter: 0.5 },
    ],
  });
  for (const [s0, s1] of [[0.4, 1.8], [3.0, 5.0]] as const) {
    cb.box(paintMat('#efeee9', 0.7, 0), h27.F, s0, s1, 0, 0.6, h27.g + 3.35, h27.g + 3.5);
    for (let s = s0 + 0.05; s < s1; s += 0.11) cb.box(iron, h27.F, s - 0.007, s + 0.007, 0.56, 0.58, h27.g + 3.5, h27.g + 4.45);
    cb.box(iron, h27.F, s0, s1, 0.55, 0.59, h27.g + 4.42, h27.g + 4.47);
  }
  cb.geo(paintMat('#1d1e20', 0.5, 0.3), new THREE.BoxGeometry(0.16, 0.26, 0.16), h27.F, 2.4, 0.12, h27.g + 5.9);
}

const mod: RefModule = {
  name: 'west-street-21-27',
  ids: [377478621, 377478622, 377478624, 377478625, 377478626, 377478627],
  build,
};
export default mod;

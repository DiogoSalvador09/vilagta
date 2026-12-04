// Rua 25 de Abril, north side, nº 40 - 44 (with the tall block behind 44), and nº 18 - 19 on the street west of
// them, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - 40 (OSM 377478613): white single storey: the arched porch under a little tiled roof with its lamp and the brown
//    grille door, two windows behind dark brown louvred shutters, a white balustrade along the roof terrace.
//  - 42 (377478614): sage green ground floor over white marble: the white grille door; white upstairs.
//  - 44 (377478615): sage green ground floor over white marble: the "Real Accounting" office window, two white grille
//    doors; solid green balcony fronts upstairs. The block behind it (377478617) rises a floor higher.
//  - 19 (377478619): white, a lattice parapet over a band of green tiles: arched windows and an arched door in wide
//    green frames, a green door, a yellow pilaster at its south end.
//  - 18 (377478618): white over a yellow plinth, the same green-tiled parapet band: the white door, the window with
//    its roller shutter.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), sage = mats.plaster('#9aaa63');
  const dkBr = '#3b2a20', tile = new THREE.MeshStandardMaterial({ color: '#b5684a', roughness: 0.85, side: THREE.DoubleSide });
  const balustrade = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    for (let s = s0 + 0.1; s < s1 - 0.05; s += 0.2) cb.geo(paintMat('#f2f1ec', 0.6, 0), new THREE.CylinderGeometry(0.05, 0.06, 0.6, 8), F, s, -0.12, g + y + 0.3);
    cb.box(paintMat('#f2f1ec', 0.6, 0), F, s0, s1, -0.22, -0.02, g + y + 0.6, g + y + 0.72);
  };
  // ---- 40 ----
  const h40 = house(cb, {
    a: [-189.2, 279.4], b: [-181.7, 277.5], ring: [[-189.2, 279.4], [-181.7, 277.5], [-184.9, 265.1], [-192.5, 266.9], [-191.6, 270.2], [-190.6, 274.0]],
    eave: 3.2, parapet: 3.5, wall: W, plinth: { y: 0.35, c: '#c9cbc8' },
    openings: [
      { kind: 'door', s: 1.3, w: 1.15, y0: 0.05, h: 2.45, col: dkBr, fill: 'glass', cols: 2, rows: 4, frame: 'none', arch: 0.575 },
      { kind: 'win', s: 3.4, w: 1.2, y0: 0.95, h: 1.25, col: dkBr, fill: 'louvres', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 5.4, w: 1.0, y0: 0.95, h: 1.25, col: dkBr, fill: 'louvres', frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
  cb.geo(tile, new THREE.BoxGeometry(1.9, 0.05, 0.75).rotateX(0.35), h40.F, 1.3, 0.3, h40.g + 2.95);
  cb.geo(tile, new THREE.BoxGeometry(4.6, 0.05, 0.55).rotateX(0.35), h40.F, 4.5, 0.2, h40.g + 2.85);
  cb.geo(paintMat('#1d1e20', 0.5, 0.4), new THREE.BoxGeometry(0.14, 0.24, 0.14), h40.F, 1.3, 0.12, h40.g + 2.45);
  balustrade(h40.F, h40.g, 2.3, 6.4, 3.5);
  // ---- 42 ----
  house(cb, {
    a: [-192.0, 280.2], b: [-189.2, 279.4], ring: [[-192.0, 280.2], [-189.2, 279.4], [-190.6, 274.0], [-193.4, 274.7]],
    eave: 7.2, wall: W, base: { y: 2.9, m: sage }, plinth: { y: 0.45, c: '#e4e5e2', stone: true },
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 5, frame: { c: '#f1f0ea', w: 0.07 } },
      { kind: 'win', s: 1.4, w: 0.8, y0: 3.8, h: 1.4, col: '#efefea', cols: 1, rows: 3, frame: { c: '#f1f0ea', w: 0.08 } },
    ],
  });
  { const F42 = Fr.on([-192.0, 280.2], [-189.2, 279.4]); const g42 = cb.ground([-192.0, 280.2]); cb.box(sage, F42, -0.05, 2.95, 0, 0.55, g42 + 2.9, g42 + 3.35); }
  // ---- 44 ----
  const h44 = house(cb, {
    a: [-203.3, 283.0], b: [-192.0, 280.2], ring: [[-203.3, 283.0], [-192.0, 280.2], [-193.4, 274.7], [-204.7, 277.5]],
    eave: 9.2, wall: W, base: { y: 2.9, m: sage }, plinth: { y: 0.7, c: '#e4e5e2', stone: true },
    openings: [
      { kind: 'win', s: 4.2, w: 2.7, y0: 0.75, h: 1.6, col: '#3a3d40', fill: 'glass', cols: 1, rows: 1, frame: { c: '#f1f0ea', w: 0.06 } },
      { kind: 'door', s: 6.6, w: 0.8, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 5, frame: { c: '#f1f0ea', w: 0.07 } },
      { kind: 'door', s: 8.3, w: 0.8, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 5, frame: { c: '#f1f0ea', w: 0.07 } },
      ...[3.2, 6.1].flatMap((y0) => [2.8, 8.4].map((s) => ({ kind: 'french' as const, s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.4 }))),
    ],
    balconies: [3.0, 5.9].flatMap((y) => [{ s0: 0.2, s1: 5.4, y, d: 1.0, solid: 1.0, front: '#9aaa63' }, { s0: 6.2, s1: 11.4, y, d: 1.0, solid: 1.0, front: '#9aaa63' }]),
  });
  const sign = textTex(512, 256, (x) => {
    x.fillStyle = '#2f3336'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#f2f2f2';
    x.beginPath(); x.moveTo(40, 120); x.lineTo(90, 70); x.lineTo(90, 100); x.lineTo(60, 130); x.fill();
    x.font = 'bold 40px sans-serif'; x.fillText('REAL', 110, 100); x.fillText('ACCOUNTING', 110, 145);
    x.font = '18px sans-serif'; x.fillText('CONTABILIDADE E CONSULTORIA', 110, 172);
    x.font = '14px sans-serif'; x.fillText('CONTABILIDADE  ·  CONSULTORIA FISCAL  ·  PROCESSAMENTO DE SALÁRIOS', 30, 230);
  });
  cb.plane(sign, h44.F, 4.2, -0.15, h44.g + 1.55, 2.6, 1.5);
  // the block behind 44, a floor higher
  house(cb, {
    a: [-204.7, 277.5], b: [-193.4, 274.7], ring: [[-204.7, 277.5], [-193.4, 274.7], [-190.6, 274.0], [-191.6, 270.2], [-197.6, 271.8], [-197.9, 270.4], [-199.5, 270.9], [-206.0, 272.5]],
    eave: 12.5, wall: W,
    openings: [2.5, 5.7, 8.9].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: 9.9, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.5 })),
  });
  // ---- 19 and 18: the street west (west fronts, s from the north) ----
  const grn = '#3f8a4f', gFrame = { c: '#6fae79', w: 0.16 };
  const frieze = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(64, 32, (x) => {
    x.fillStyle = '#f3f2ec'; x.fillRect(0, 0, 64, 32);
    for (let i = 0; i < 4; i++) { x.fillStyle = '#3f8a4f'; x.beginPath(); x.moveTo(i * 16 + 8, 4); x.lineTo(i * 16 + 14, 16); x.lineTo(i * 16 + 8, 28); x.lineTo(i * 16 + 2, 16); x.fill(); }
  })) });
  cb.b.setUV(frieze, 0.5);
  const lattice = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: rep(textTex(64, 64, (x) => {
    x.clearRect(0, 0, 64, 64); x.strokeStyle = '#f4f3ee'; x.lineWidth = 6;
    for (let k = -2; k < 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32 + 64, 64); x.stroke(); x.beginPath(); x.moveTo(k * 32, 64); x.lineTo(k * 32 + 64, 0); x.stroke(); }
  })) });
  const parapet = (F: Fr, g: number, L: number, eave: number) => {
    cb.box(frieze, F, -0.02, L + 0.02, -0.01, 0.05, g + eave - 0.45, g + eave - 0.15);
    cb.box(paintMat('#f1f0ea', 0.7, 0), F, -0.04, L + 0.04, -0.01, 0.1, g + eave - 0.15, g + eave);
    for (let s = 0.4; s < L - 1.2; s += 3.0) {
      const t = (lattice.map as THREE.Texture).clone(); t.repeat.set(2.4 / 0.35, 0.7 / 0.35); t.needsUpdate = true;
      const m = lattice.clone(); m.map = t;
      cb.box(paintMat('#f1f0ea', 0.7, 0), F, s, s + 0.12, -0.2, -0.08, g + eave, g + eave + 0.8);
      cb.plane(m, F, s + 1.35, -0.15, g + eave + 0.4, 2.4, 0.7, { transparent: true });
    }
    cb.box(paintMat('#f1f0ea', 0.7, 0), F, -0.02, L + 0.02, -0.22, -0.05, g + eave + 0.8, g + eave + 0.9);
  };
  const h19 = house(cb, {
    a: [-210.0, 257.3], b: [-207.5, 266.9], ring: [[-210.0, 257.3], [-207.5, 266.9], [-197.2, 264.3], [-195.7, 263.9], [-198.3, 254.4], [-199.9, 254.8]],
    eave: 4.6, parapet: 4.6, wall: W, plinth: { y: 0.45, c: '#e3e1d9' },
    bands: [{ y0: 0, y1: 4.2, c: '#e8b84a', s0: 9.65, s1: 9.92 }],
    openings: [
      { kind: 'win', s: 1.5, w: 0.95, y0: 1.0, h: 1.9, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...gFrame, sill: true }, arch: 0.45 },
      { kind: 'door', s: 4.4, w: 0.95, y0: 0.05, h: 2.85, col: grn, fill: 'panels', frame: gFrame, arch: 0.45 },
      { kind: 'win', s: 6.8, w: 0.95, y0: 1.0, h: 1.9, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...gFrame, sill: true }, arch: 0.45 },
      { kind: 'door', s: 9.0, w: 0.9, y0: 0.05, h: 2.5, col: grn, fill: 'panels', frame: gFrame },
    ],
  });
  parapet(h19.F, h19.g, h19.L, 4.6);
  for (const s of [4.4, 9.0]) cb.box(paintMat('#f3f2ec', 0.5, 0), h19.F, s - 0.15, s + 0.15, -0.2, -0.19, h19.g + 1.75, h19.g + 2.05);
  const h18 = house(cb, {
    a: [-207.5, 266.9], b: [-206.0, 272.5], ring: [[-207.5, 266.9], [-206.0, 272.5], [-199.5, 270.9], [-200.1, 268.6], [-196.3, 267.6], [-197.2, 264.3]],
    eave: 3.9, parapet: 3.9, wall: W, plinth: { y: 0.9, c: '#e8b84a' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 3.3, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08, sill: true }, shutter: 0.9 },
    ],
  });
  parapet(h18.F, h18.g, h18.L, 3.9);
}

const mod: RefModule = {
  name: '25abril-40-44',
  ids: [377478613, 377478614, 377478615, 377478617, 377478618, 377478619],
  build,
};
export default mod;

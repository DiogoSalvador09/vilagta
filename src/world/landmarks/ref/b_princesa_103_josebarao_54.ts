// Rua da Princesa 100 / 103 / 105 and Rua José Barão 45 / 54 / 56, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Princesa 103 (OSM 287033945) and 105 (287033946), east fronts (s from the south): white under a tiled roof with a
//    dormer each, a grey plinth, wide grey frames: a window and the wooden glazed door (103); the wooden casement window
//    and the wooden door (105).
//  - Princesa 100 (286087796), west front (s from the north): single storey under tiles, wrapped in scaffolding hung
//    with white netting; the green door at the south end.
//  - José Barão 54 (287033935), west front (s from the north): white, two storeys, a tall slate-blue plinth and band:
//    the brown double door "54" and the window, both in wide slate-blue frames; windows upstairs.
//  - José Barão 56 (287033934): white over a pale stone plinth: the window behind a roller shutter, the grey grille door.
//  - José Barão 45 (287037323), east front (s from the south): a modern block: the baby shop's glass front under a white
//    awning, a panel of red-and-brown lattice tiles with a red banner, more shop glass; a long white-railed balcony full
//    of plants upstairs.
import * as THREE from 'three';
import { Fr, type P, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#7d8386', grey = { c: gr, w: 0.28 }, wf = { c: '#ecebe6', w: 0.08 };
  const tile = new THREE.MeshStandardMaterial({ color: '#b8664a', roughness: 0.85, side: THREE.DoubleSide });
  // a dormer: a white box set back from the eave with its window and a little tiled gable roof
  const dormer = (F: Fr, g: number, s: number, y: number) => {
    cb.box(mats.plaster('#f2f1ec'), F, s - 0.7, s + 0.7, -1.6, -0.5, g + y, g + y + 1.5);
    cb.box(paintMat('#8a4a22', 0.6, 0), F, s - 0.35, s + 0.35, -0.52, -0.48, g + y + 0.25, g + y + 1.2);
    const sh = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0.85, 0), new THREE.Vector2(0, 0.6)]);
    cb.geo(tile, new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false }), F, s, -1.75, g + y + 1.5);
  };
  // ---- Princesa 103 and 105 (east fronts, s from the south) ----
  const h103 = house(cb, {
    a: [18.2, -182.0], b: [16.9, -186.9], ring: [[18.2, -182.0], [16.9, -186.9], [9.3, -185.0], [10.6, -180.0], [11.6, -180.2]],
    eave: 3.3, wall: W, plinth: { y: 0.55, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 0.75, y0: 1.0, h: 1.2, col: '#8a4a22', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.35, col: '#8a4a22', fill: 'glass', cols: 2, rows: 4, frame: grey },
    ],
  });
  rangeRoof(cb, h103.F, h103.L, 7.6, h103.g + 3.3, 1.7, 0.3, '#b8664a');
  dormer(h103.F, h103.g, 2.6, 3.4);
  const h105 = house(cb, {
    a: [16.9, -186.9], b: [15.5, -192.0], ring: [[16.9, -186.9], [15.5, -192.0], [8.0, -190.0], [5.6, -189.4], [6.9, -184.3], [9.3, -185.0]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 0.95, h: 1.25, col: '#8a4a22', cols: 2, rows: 2, frame: grey },
      { kind: 'door', s: 3.9, w: 0.8, y0: 0.05, h: 2.35, col: '#8a4a22', fill: 'panels', frame: grey },
    ],
  });
  rangeRoof(cb, h105.F, h105.L, 8.0, h105.g + 3.3, 1.7, 0.3, '#c98f6a');
  dormer(h105.F, h105.g, 2.6, 3.4);
  // ---- Princesa 100: under scaffolding (west front, s from the north) ----
  const h100 = house(cb, {
    a: [25.5, -184.8], b: [27.7, -176.4], ring: [[25.5, -184.8], [27.7, -176.4], [39.0, -179.2], [38.2, -182.3], [33.2, -181.1], [32.5, -183.7], [34.0, -184.1], [33.2, -186.9]],
    eave: 3.6, wall: mats.weathered('#efede6'), wallUV: 3, plinth: { y: 0.4, c: '#d6d3cb' }, roof: false,
    openings: [{ kind: 'door', s: 7.9, w: 0.8, y0: 0.05, h: 2.3, col: '#2f5a3e', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12, stone: true } }],
  });
  rangeRoof(cb, h100.F, h100.L, 6.0, h100.g + 3.6, 1.4, 0.35, '#b8664a');
  const netting = new THREE.MeshStandardMaterial({ color: '#f7f6f1', emissive: '#3a3a38', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
  for (const s of [0.3, 2.6, 4.9, 7.3]) cb.box(paintMat('#7a7d80', 0.5, 0.6), h100.F, s - 0.03, s + 0.03, 0.9, 0.96, h100.g, h100.g + 4.0);
  for (const y of [1.2, 2.6]) cb.box(paintMat('#7a7d80', 0.5, 0.6), h100.F, 0.3, 7.3, 0.92, 0.96, h100.g + y, h100.g + y + 0.05);
  cb.panel(netting, Fr.on(h100.F.W(0.3, 0.95) as P, h100.F.W(7.3, 0.95) as P), 0, 7.0, h100.g + 0.6, h100.g + 3.9);
  // ---- José Barão 54 and 56 (west fronts, s from the north) ----
  const sb = '#3f4a56', sbf = { c: sb, w: 0.3 };
  house(cb, {
    a: [-6.5, -186.0], b: [-5.1, -180.8], ring: [[-6.5, -186.0], [-5.1, -180.8], [3.2, -183.0], [2.7, -184.5], [4.5, -185.0], [3.9, -187.1], [1.9, -186.5], [1.4, -188.1]],
    eave: 6.0, wall: W, plinth: { y: 1.0, c: sb }, bands: [{ y0: 3.1, y1: 3.25, c: sb, p: 0.03 }],
    openings: [
      { kind: 'door2', s: 1.8, w: 1.1, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'panels', frame: sbf },
      { kind: 'win', s: 4.1, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: sbf },
      { kind: 'win', s: 1.8, w: 0.8, y0: 4.0, h: 1.1, col: '#4a2e20', cols: 2, rows: 2, frame: sbf },
      { kind: 'win', s: 4.1, w: 0.8, y0: 4.0, h: 1.1, col: '#efefea', frame: sbf },
    ],
  });
  house(cb, {
    a: [-7.9, -190.9], b: [-6.5, -186.0], ring: [[-7.9, -190.9], [-6.5, -186.0], [1.4, -188.1], [3.0, -188.5], [1.7, -193.5]],
    eave: 6.0, wall: W, plinth: { y: 0.35, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 0.9, w: 0.95, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 2.9, w: 0.8, y0: 0.05, h: 2.3, col: '#b9bcbc', fill: 'iron', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 1.6, w: 0.8, y0: 4.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: wf },
    ],
  });
  // ---- José Barão 45: the modern block with the baby shop (east front, s from the south) ----
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#f3efe8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#8a3a2a'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.moveTo(16 + i * 32, 2 + j * 32); x.lineTo(30 + i * 32, 16 + j * 32); x.lineTo(16 + i * 32, 30 + j * 32); x.lineTo(2 + i * 32, 16 + j * 32); x.fill(); } x.fillStyle = '#f3efe8'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.fillRect(12 + i * 32, 12 + j * 32, 8, 8); })) });
  cb.b.setUV(lattice, 0.5);
  const ups: Opening[] = [1.4, 4.2, 7.0].map((s) => ({ kind: 'french', s, w: 1.4, y0: 3.4, h: 2.1, col: '#efefea', frame: 'none' }));
  const h45 = house(cb, {
    a: [-15.3, -188.7], b: [-17.4, -197.0], ring: [[-15.3, -188.7], [-17.4, -197.0], [-25.0, -194.9], [-26.7, -194.5], [-23.8, -183.5], [-14.5, -185.9], [-14.8, -187.0], [-17.8, -186.2], [-18.3, -187.9]],
    eave: 7.3, parapet: 7.8, wall: W, plinth: { y: 0.2, c: '#9aa0a3' },
    openings: [
      { kind: 'win', s: 1.3, w: 2.4, y0: 0.2, h: 2.4, col: '#dfe6ea', cols: 3, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'win', s: 7.1, w: 2.6, y0: 0.2, h: 2.4, col: '#dfe6ea', cols: 3, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      ...ups,
    ],
    balconies: [{ s0: 0, s1: 8.56, y: 3.2, d: 1.1, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  cb.box(lattice, h45.F, 2.6, 5.7, -0.01, 0.04, h45.g + 0.2, h45.g + 2.6);
  cb.box(paintMat('#d8262c', 0.7, 0), h45.F, 3.5, 3.85, 0.04, 0.08, h45.g + 0.4, h45.g + 2.5);
  cb.geo(paintMat('#f3f3ef', 0.8, 0), new THREE.BoxGeometry(2.6, 0.05, 1.0).rotateX(0.25), h45.F, 1.3, 0.5, h45.g + 2.75);
  cb.box(mats.plaster('#ecebe6'), h45.F, 0, 8.56, 0, 0.12, h45.g + 2.6, h45.g + 3.2);
  for (let s = 0.5; s < 8.3; s += 1.1) cb.geo(paintMat('#5d8a3e', 0.9, 0), new THREE.IcosahedronGeometry(0.28, 0), h45.F, s, 0.85, h45.g + 3.5);
}

const mod: RefModule = { name: 'princesa-103-josebarao-54', ids: [287033945, 287033946, 286087796, 287033935, 287033934, 287037323], build };
export default mod;

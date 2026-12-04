// Rua Doutor Manuel d'Arriaga 8 - 18 and Rua Barão do Rio Zêzere 1 (south fronts, s from the west), from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - 8 (OSM 287037326 with the sliver 374252318): a modern white single storey ribbed with grey pilaster strips that
//    rise through the parapet, a grey plinth: the white door in a grey frame, the wide window in a dark-grey frame with
//    its roller shutter.
//  - 14 (282035200): white over a marble plinth under a scalloped tiled eave, a salmon upper floor set back: the window
//    with its roller shutter and the dark glazed door "14", both in stone frames.
//  - 16 (282035198): white, two storeys, a grey band and grey plinth, wide grey surrounds: the window with its roller
//    shutter, the dark wooden glazed door; windows upstairs.
//  - 18 (282021000): a long low wall under a scalloped tiled eave over a dark stone plinth: the small and the wide windows
//    with red plank shutters in grey frames.
//  - Barão do Rio Zêzere 1 (282035203): white, two storeys: the green-framed window in its stone surround, iron
//    balconies upstairs.
import * as THREE from 'three';
import { type Fr, paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', stone = { c: '#d7cfbc', w: 0.16, stone: true };
  const eave = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(s1 - s0, 0.05, 0.45).rotateX(-0.3), F, (s0 + s1) / 2, 0.1, g + y + 0.1);
    for (let s = s0 + 0.1; s < s1; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- 8 ----
  const h8 = house(cb, {
    a: [-23.6, -153.5], b: [-12.0, -156.7], ring: [[-23.6, -153.5], [-12.0, -156.7], [-14.3, -165.7], [-19.6, -164.4], [-26.0, -162.6]],
    eave: 3.8, parapet: 4.3, wall: W, plinth: { y: 0.45, c: gr },
    openings: [
      { kind: 'door', s: 4.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: { c: gr, w: 0.14 } },
      { kind: 'win', s: 8.8, w: 3.0, y0: 0.9, h: 1.65, col: '#efefea', fill: 'glass', cols: 3, rows: 1, frame: { c: '#5c6164', w: 0.2 } },
    ],
  });
  cb.box(paintMat('#4a4f52', 0.5, 0.2), h8.F, 9.6, 10.25, -0.12, -0.1, h8.g + 0.95, h8.g + 2.5);
  for (const s of [0.9, 3.2, 5.7, 7.0, 10.6, 11.8]) cb.box(paintMat(gr, 0.7, 0), h8.F, s - 0.15, s + 0.15, -0.01, 0.1, h8.g, h8.g + 4.65);
  // ---- 14 ----
  const h14 = house(cb, {
    a: [-57.4, -143.7], b: [-51.5, -145.3], ring: [[-57.4, -143.7], [-51.5, -145.3], [-52.4, -148.6], [-52.9, -150.3], [-58.8, -148.6]],
    eave: 3.0, wall: W, plinth: { y: 0.8, c: '#e3ddcf', stone: true }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 0.85, y0: 1.0, h: 1.25, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.75 },
      { kind: 'door2', s: 4.0, w: 1.0, y0: 0.05, h: 2.6, col: '#1f2420', fill: 'glass', cols: 2, rows: 4, frame: stone },
    ],
  });
  eave(h14.F, h14.g, 0, h14.L, 3.0);
  cb.box(mats.plaster('#ebb59a'), h14.F, 0.2, h14.L - 0.2, -3.8, -1.4, h14.g + 3.0, h14.g + 6.4);
  for (const s of [1.8, 4.2]) cb.box(paintMat('#efefea', 0.6, 0), h14.F, s - 0.4, s + 0.4, -1.4, -1.38, h14.g + 4.0, h14.g + 5.0);
  // ---- 16 ----
  house(cb, {
    a: [-63.0, -142.3], b: [-57.4, -143.7], ring: [[-63.0, -142.3], [-57.4, -143.7], [-58.8, -148.6], [-60.5, -155.0], [-66.1, -153.5]],
    eave: 6.2, wall: W, plinth: { y: 0.6, c: gr }, bands: [{ y0: 2.85, y1: 3.05, c: gr, p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.1, y0: 0.95, h: 1.3, col: '#efefea', frame: { c: gr, w: 0.24 }, shutter: 0.85 },
      { kind: 'door', s: 3.8, w: 0.75, y0: 0.05, h: 2.35, col: '#3a2a20', fill: 'glass', cols: 2, rows: 3, frame: { c: gr, w: 0.24 } },
      { kind: 'win', s: 1.8, w: 0.9, y0: 3.8, h: 1.3, col: '#efefea', frame: { c: gr, w: 0.2 }, shutter: 0.7 },
      { kind: 'win', s: 3.8, w: 0.8, y0: 3.8, h: 1.3, col: '#efefea', frame: { c: gr, w: 0.2 }, shutter: 0.7 },
    ],
  });
  // ---- 18: the long low wall ----
  const dkStone = new THREE.MeshStandardMaterial({ roughness: 0.6, map: (() => { const t = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#5c6062'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#7d8284'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(i * 13, 0); x.lineTo(i * 13 + 20, 64); x.stroke(); } return c; })()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  cb.b.setUV(dkStone, 0.6);
  const h18 = house(cb, {
    a: [-80.4, -137.7], b: [-71.6, -140.2], ring: [[-80.4, -137.7], [-71.6, -140.2], [-73.0, -145.1], [-81.8, -142.6]],
    eave: 2.7, wall: W, base: { y: 0.55, m: dkStone, uv: 0.6 }, roof: false,
    openings: [
      { kind: 'win', s: 4.3, w: 0.45, y0: 0.9, h: 0.75, col: '#b8392c', fill: 'panels', frame: { c: '#7d8284', w: 0.16 } },
      { kind: 'win', s: 7.3, w: 1.3, y0: 0.7, h: 1.25, col: '#b8392c', fill: 'panels', frame: { c: '#7d8284', w: 0.24, sill: true } },
    ],
  });
  eave(h18.F, h18.g, 0, h18.L, 2.7);
  // ---- Barão do Rio Zêzere 1 ----
  const h1 = house(cb, {
    a: [-51.5, -145.3], b: [-38.7, -148.8], ring: [[-51.5, -145.3], [-38.7, -148.8], [-40.6, -155.4], [-44.2, -154.2], [-43.3, -151.1], [-52.4, -148.6]],
    eave: 7.2, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 9.3, w: 0.9, y0: 0.95, h: 1.3, col: '#1f5a3e', cols: 2, rows: 2, frame: { c: '#d7cfbc', w: 0.3, stone: true, sill: true } },
      { kind: 'french', s: 5.0, w: 0.9, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: 'none' },
      { kind: 'french', s: 9.2, w: 0.9, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: 'none' },
    ],
    balconies: [{ s0: 4.4, s1: 5.6, y: 3.6, d: 0.4, rail: '#1f4d38', edge: '#d7cfbc' }, { s0: 8.6, s1: 9.8, y: 3.6, d: 0.4, rail: '#1f4d38', edge: '#d7cfbc' }],
  });
}

const mod: RefModule = { name: 'arriaga-8-18', ids: [287037326, 374252318, 282035200, 282035198, 282021000, 282035203], build };
export default mod;

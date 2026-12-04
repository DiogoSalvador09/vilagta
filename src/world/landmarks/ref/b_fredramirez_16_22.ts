// Rua Conselheiro Frederico Ramirez, north side, nº 16 - 22 (south fronts, s from the west), from Diogo's photos
// (Street View 2026-05), on the align.json fronts. All white over grey plinths, grey surrounds.
//  - 16 (OSM 374248841): the closed bar's aluminium-and-glass shopfront with the logo on its door, a vent panel.
//  - 18 (374248840): the brown panelled double door with glazed upper panels in a grey frame, the wall lantern; two storeys.
//  - 20 (282035233): a long single storey under a tiled eave: wooden casements and a wooden door, all in wide grey frames.
//  - 22 (282035232): the arched green-framed window, the green double door under its arched transom, two windows in
//    grey arched surrounds, a moulded panel and an ornament on the parapet.
import { paintMat, textTex } from './kit';
import * as THREE from 'three';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.22 };
  const plinth = { y: 0.55, c: gr };
  // ---- 16 ----
  const h16 = house(cb, {
    a: [-6.9, -93.7], b: [-4.5, -94.4], ring: [[-6.9, -93.7], [-4.5, -94.4], [-5.2, -97.0], [-7.6, -96.3]],
    eave: 8.8, wall: W, plinth,
    openings: [{ kind: 'door2', s: 1.25, w: 2.2, y0: 0.05, h: 2.9, col: '#c9cccd', fill: 'glass', cols: 3, rows: 2, frame: { c: '#d3d6d7', w: 0.08 } }],
  });
  cb.plane(textTex(128, 96, (x) => { x.clearRect(0, 0, 128, 96); x.strokeStyle = '#3a3a3a'; x.lineWidth = 3; x.beginPath(); x.ellipse(64, 48, 44, 26, 0, 0, 7); x.stroke(); x.fillStyle = '#3a3a3a'; x.font = 'italic bold 22px serif'; x.fillText('Hum', 42, 56); }), h16.F, 1.25, -0.2, h16.g + 1.9, 0.6, 0.45, { transparent: true });
  cb.box(paintMat('#efefea', 0.6, 0), h16.F, 0.9, 1.6, -0.21, -0.2, h16.g + 0.25, h16.g + 0.8);
  cb.plane(paintMat('#d9dcdb', 0.4, 0), h16.F, 1.25, -0.205, h16.g + 1.5, 2.1, 2.8);
  // ---- 18 ----
  const h18 = house(cb, {
    a: [-12.4, -92.2], b: [-9.7, -92.9], ring: [[-12.4, -92.2], [-9.7, -92.9], [-10.5, -95.6], [-13.2, -94.9]],
    eave: 8.7, wall: W, plinth, bands: [{ y0: 0, y1: 8.7, c: gr, s0: 0, s1: 0.35 }],
    openings: [
      { kind: 'door2', s: 1.25, w: 1.15, y0: 0.05, h: 2.7, col: '#4f3626', fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 1.3, w: 0.9, y0: 4.1, h: 1.4, col: '#efefea', cols: 2, rows: 2, frame: { ...grey, sill: true } },
    ],
  });
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.2, 0.32, 0.2), h18.F, 2.25, 0.35, h18.g + 2.8);
  // ---- 20 ----
  const h20 = house(cb, {
    a: [-25.6, -88.5], b: [-13.7, -91.7], ring: [[-25.6, -88.5], [-13.7, -91.7], [-16.0, -100.2], [-16.4, -101.8], [-23.1, -100.0], [-28.4, -98.6]],
    eave: 3.6, parapet: 3.9, wall: W, plinth,
    bands: [{ y0: 0, y1: 3.6, c: gr, s0: 12.0, s1: 12.35 }],
    openings: [
      ...[1.3, 2.8, 4.3, 5.7].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 1.0, h: 1.2, col: '#8b5a34', cols: 2, rows: 2, frame: grey })),
      { kind: 'door', s: 7.3, w: 0.85, y0: 0.05, h: 2.3, col: '#8b5a34', fill: 'glass', cols: 2, rows: 3, frame: grey },
      { kind: 'win', s: 8.8, w: 0.9, y0: 1.0, h: 1.2, col: '#8b5a34', cols: 2, rows: 2, frame: grey },
      { kind: 'win', s: 10.9, w: 1.3, y0: 0.9, h: 1.4, col: '#8b5a34', cols: 2, rows: 1, frame: grey },
    ],
  });
  cb.geo(new THREE.MeshStandardMaterial({ color: '#b87556', roughness: 0.85 }), new THREE.BoxGeometry(h20.L, 0.05, 0.38).rotateX(-0.3), h20.F, h20.L / 2, 0.08, h20.g + 3.85);
  // ---- 22 ----
  const grn = '#1f5a3e';
  const h22 = house(cb, {
    a: [-39.7, -84.7], b: [-25.6, -88.5], ring: [[-39.7, -84.7], [-25.6, -88.5], [-28.4, -98.6], [-23.1, -100.0], [-24.4, -104.8], [-39.7, -100.7], [-37.1, -91.1], [-41.2, -90.0], [-40.4, -87.4]],
    eave: 4.6, parapet: 5.2, wall: W, plinth, cornice: '#e9e8e2',
    bands: [{ y0: 0, y1: 5.2, c: gr, s0: 9.7, s1: 10.0 }],
    openings: [
      { kind: 'win', s: 4.0, w: 1.8, y0: 0.9, h: 1.9, col: '#f2f2ee', fill: 'glass', cols: 3, rows: 1, frame: { c: grn, w: 0.1 }, arch: 0.25 },
      { kind: 'door2', s: 6.8, w: 1.05, y0: 0.05, h: 2.9, col: grn, fill: 'panels', frame: grey, arch: 0.3 },
      { kind: 'win', s: 8.2, w: 0.65, y0: 1.0, h: 1.5, col: '#f2f2ee', cols: 1, rows: 2, frame: grey, arch: 0.15 },
      { kind: 'win', s: 9.3, w: 0.55, y0: 1.0, h: 1.5, col: '#f2f2ee', cols: 1, rows: 2, frame: grey, arch: 0.15 },
      { kind: 'win', s: 11.6, w: 0.65, y0: 1.0, h: 1.5, col: '#f2f2ee', cols: 1, rows: 2, frame: grey, arch: 0.15 },
      { kind: 'win', s: 13.2, w: 0.65, y0: 1.0, h: 1.5, col: '#f2f2ee', cols: 1, rows: 2, frame: grey, arch: 0.15 },
    ],
  });
  cb.box(paintMat(gr, 0.7, 0), h22.F, 4.6, 8.8, -0.22, -0.18, h22.g + 4.75, h22.g + 4.82);
  cb.box(paintMat(gr, 0.7, 0), h22.F, 4.6, 8.8, -0.22, -0.18, h22.g + 5.1, h22.g + 5.17);
  cb.geo(paintMat(gr, 0.7, 0), new THREE.TorusGeometry(0.14, 0.035, 5, 14), h22.F, 6.7, -0.17, h22.g + 4.95);
  cb.box(mats.plaster('#f6f6f2'), h22.F, 2.2, 5.8, -0.0, 0.02, h22.g + 2.95, h22.g + 3.0);
}

const mod: RefModule = { name: 'fredramirez-16-22', ids: [374248841, 374248840, 282035233, 282035232], build };
export default mod;

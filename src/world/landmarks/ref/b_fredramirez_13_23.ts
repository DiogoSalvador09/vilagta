// Rua Conselheiro Frederico Ramirez, south side, nº 13 - 23 (north fronts, s from the east), from Diogo's photos
// (Street View 2026-05), on the align.json fronts. OSM draws nº 13's front with 2 m notches; the photos show one flat
// wall, built here on the outer line.
//  - 13 (OSM 286246306): white, two storeys, the render peeling to ochre upstairs, a grey plinth and a grey line between
//    the floors: two shop windows full of ceramics, the brown grille door, the window behind white louvres over a white
//    panel, the green door with its fan light in a stone frame; stone-framed windows upstairs.
//  - 17 (286246307), 19 (286246308), 21 (286246309): white single storeys under one scalloped tile eave, a grey plinth:
//    stone-framed doors and windows, the brown roller garage door in its stone frame.
//  - 23 (286249007): grey marble ground floor: a small brown door, two shop windows in white aluminium with net
//    curtains, the glass door; two balconies with frosted green-glass fronts, an AC unit.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#9a9e9f', stone = { c: '#d8d2c2', w: 0.13, stone: true };
  const peel = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 256, 256); let sd = 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9; i++) { x.fillStyle = ['rgba(212,170,95,0.4)', 'rgba(196,152,82,0.32)'][i % 2]; x.beginPath(); const cx = r() * 256, cy = r() * 256; x.ellipse(cx, cy, 6 + r() * 20, 10 + r() * 30, r() * 0.6, 0, 7); x.fill(); }
  })) });
  cb.b.setUV(peel, 3.0);
  // a scalloped tile eave along a front
  const eave = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b87556', roughness: 0.85 }), new THREE.BoxGeometry(s1 - s0, 0.06, 0.5).rotateX(-0.3), F, (s0 + s1) / 2, 0.12, g + y + 0.1);
    for (let s = s0 + 0.1; s < s1; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.33, g + y - 0.02);
  };
  // ---- 13 ----
  const ring13: [number, number][] = [[10.8, -89.8], [-4.8, -85.7], [-2.4, -77.3], [5.0, -79.2], [5.6, -76.5], [13.9, -78.6]];
  const h13 = house(cb, {
    a: ring13[0], b: ring13[1], ring: ring13, eave: 6.4, parapet: 6.9, wall: peel, base: { y: 3.1, m: W }, plinth: { y: 0.55, c: gr },
    bands: [{ y0: 3.1, y1: 3.22, c: gr, p: 0.04 }],
    openings: [
      { kind: 'win', s: 2.8, w: 1.2, y0: 0.6, h: 1.8, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 6.4, w: 1.0, y0: 0.6, h: 1.8, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door', s: 9.4, w: 0.8, y0: 0.05, h: 2.2, col: '#4a3324', fill: 'glass', cols: 2, rows: 5, frame: stone },
      { kind: 'win', s: 10.6, w: 0.85, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: stone },
      { kind: 'door', s: 12.8, w: 0.95, y0: 0.05, h: 2.35, col: '#1f5e3a', fill: 'panels', frame: stone, arch: 0.25 },
      ...[2.6, 6.3, 9.3, 12.2].map((s) => ({ kind: 'win' as const, s, w: 0.85, y0: 4.0, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, sill: true } })),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.7, 0), h13.F, 10.2, 11.0, -0.16, -0.15, h13.g + 0.15, h13.g + 0.95);   // the white panel under the louvred window
  // the ceramics on show in the two shop windows
  for (const [s, w] of [[2.8, 1.1], [6.4, 0.9]] as const) {
    cb.plane(textTex(128, 192, (x) => {
      x.fillStyle = '#e9e2d4'; x.fillRect(0, 0, 128, 192); x.fillStyle = '#b48a55'; for (const y of [60, 120, 180]) x.fillRect(0, y, 128, 5);
      for (let i = 0; i < 12; i++) { x.fillStyle = ['#3f7f5a', '#f3f1ea', '#c5733b', '#3a6aa0'][i % 4]; x.beginPath(); x.ellipse(14 + (i % 4) * 32, 40 + Math.floor(i / 4) * 60, 11, 16, 0, 0, 7); x.fill(); }
    }), h13.F, s, -0.155, h13.g + 1.5, w, 1.7);
  }
  // ---- 17, 19, 21 ----
  const lowStyle = { eave: 3.3, parapet: 3.7, wall: W, plinth: { y: 0.5, c: gr } };
  const h17 = house(cb, {
    a: [-4.8, -85.7], b: [-11.5, -83.8], ring: [[-4.8, -85.7], [-11.5, -83.8], [-9.6, -77.2], [-8.5, -77.5], [-7.5, -74.2], [-6.5, -74.5], [-5.2, -69.8], [-2.5, -70.6], [-4.3, -76.7], [-2.4, -77.3]], ...lowStyle,
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.3, col: '#5b3b27', fill: 'panels', frame: stone },
      { kind: 'win', s: 4.6, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, sill: true } },
    ],
  });
  eave(h17.F, h17.g, 0, h17.L, 2.95);
  const h19 = house(cb, {
    a: [-11.5, -83.8], b: [-16.3, -82.6], ring: [[-11.5, -83.8], [-16.3, -82.6], [-13.7, -72.5], [-9.9, -73.5], [-10.8, -76.9], [-9.6, -77.2]], ...lowStyle,
    openings: [{ kind: 'win', s: 2.6, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, sill: true } }],
  });
  eave(h19.F, h19.g, 0, h19.L, 2.95);
  const h21 = house(cb, {
    a: [-16.3, -82.6], b: [-26.3, -79.9], ring: [[-16.3, -82.6], [-26.3, -79.9], [-23.9, -71.2], [-23.4, -69.0], [-14.3, -71.4], [-12.6, -64.8], [-6.4, -66.5], [-4.7, -67.0], [-6.5, -74.5], [-7.5, -74.2], [-9.9, -73.5], [-13.7, -72.5]], ...lowStyle,
    openings: [
      { kind: 'win', s: 1.6, w: 2.2, y0: 0.05, h: 2.3, col: '#5d4434', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: stone },
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, sill: true } },
      { kind: 'door', s: 8.2, w: 0.85, y0: 0.05, h: 2.3, col: '#5b3b27', fill: 'panels', frame: stone },
    ],
  });
  eave(h21.F, h21.g, 0, h21.L, 2.95);
  // ---- 23 ----
  const h23 = house(cb, {
    a: [-26.3, -79.9], b: [-33.2, -78.1], ring: [[-26.3, -79.9], [-33.2, -78.1], [-32.7, -76.4], [-35.1, -75.7], [-35.6, -77.5], [-37.6, -76.9], [-36.3, -72.1], [-31.1, -73.5], [-30.0, -69.6], [-23.9, -71.2]],
    eave: 6.5, wall: W, base: { y: 3.0, m: mats.stone('#b3babd') },
    openings: [
      { kind: 'door', s: 0.55, w: 0.6, y0: 0.05, h: 2.1, col: '#7a4a2e', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 2.2, w: 2.0, y0: 0.4, h: 1.95, col: '#f1f1ed', fill: 'glass', cols: 3, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 4.6, w: 1.9, y0: 0.4, h: 1.95, col: '#f1f1ed', fill: 'glass', cols: 3, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'door', s: 6.3, w: 0.8, y0: 0.05, h: 2.4, col: '#f1f1ed', fill: 'glass', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'french', s: 2.0, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.6 },
      { kind: 'french', s: 5.2, w: 1.0, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.6 },
    ],
    balconies: [{ s0: 0.8, s1: 3.2, y: 3.2, d: 0.9, solid: 1.0, front: '#a9bab2' }, { s0: 3.8, s1: 6.6, y: 3.2, d: 0.9, solid: 1.0, front: '#a9bab2' }],
  });
  // the net curtains behind the shop glass, the AC unit
  for (const [s, w] of [[2.2, 1.9], [4.6, 1.8]] as const) cb.plane(textTex(64, 64, (x) => { x.fillStyle = '#e9ebea'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d3d6d5'; for (let i = 0; i < 16; i++) x.fillRect(i * 4, 0, 1, 64); }), h23.F, s, -0.155, h23.g + 1.35, w, 1.85);
  cb.box(paintMat('#efefec', 0.5, 0.1), h23.F, 4.0, 4.8, 0.0, 0.3, h23.g + 2.4, h23.g + 2.95);
}

const mod: RefModule = {
  name: 'fredramirez-13-23',
  ids: [286246306, 286246307, 286246308, 286246309, 286249007, 293307839],
  build,
};
export default mod;

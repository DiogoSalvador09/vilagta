// Rua João de Deus, the block of Café Snack Bar O Galeão (OSM 377158115, 377158118, 377158119), from Ricardo's
// photo folder (Street View 2026-05 / 2024-09). Fronts on the west, s from the north end of each.
//  - 377158118 / 377158119: one white four-storey block of flats; a grey stone ground floor; above it, on every floor,
//    a balcony running the whole front with a white rail, French windows with roller shutters behind. On the ground
//    floor of 118 the café's enclosed terrace: a dark brown box with glazed sides and front, the fascia "Café Snack
//    Bar O Galeão" with the SICAL logo; the stair door; shop windows with blue panels.
//  - 377158115 (north): the white tower block on the corner, its balconies boxed in and edged in blue.
import * as THREE from 'three';
import { paintMat, textTex, glassMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const FLOORS = [3.3, 6.3, 9.3], EAVE = 12.3;

function signTex() {
  return textTex(1024, 128, (x) => {
    x.fillStyle = '#3b2a22'; x.fillRect(0, 0, 1024, 128);
    x.fillStyle = '#f3eee6'; x.font = '600 58px "Segoe UI", Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('Café Snack Bar O Galeão', 40, 66);
    // the SICAL mark: a coffee-pot figure and the word
    x.beginPath(); x.ellipse(812, 66, 18, 28, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#3b2a22'; x.fillRect(806, 46, 12, 30);
    x.fillStyle = '#f3eee6'; x.font = 'bold 54px Arial, sans-serif'; x.fillText('SICAL', 846, 68);
  });
}

function build(cb: CB) {
  const white = mats.plaster('#f4f4f1'), stone = mats.stone('#a3a6a6');
  const rail = { front: '#f2f2ef', rail: '#f2f2ef', edge: '#e8e8e4' };
  const upper = (s: number[]) => FLOORS.flatMap((y) => s.map((ss) => ({ kind: 'french' as const, s: ss, w: 1.3, y0: y + 0.1, h: 2.2, col: '#f4f4f1', fill: 'alu' as const, shutter: 0.45, frame: 'none' as const })));
  // the café building
  const r118: [number, number][] = [[-108.4, 580.2], [-105.2, 593.2], [-115.5, 595.7], [-118.6, 582.8]];
  const h118 = house(cb, {
    a: [-118.6, 582.8], b: [-115.5, 595.7], ring: r118, eave: EAVE, parapet: EAVE + 0.5, wall: white, cornice: '#ebebe7',
    base: { y: 3.1, m: stone, uv: 1.2 },
    openings: [
      { kind: 'door', s: 2.6, w: 4.0, y0: 0, h: 2.7, col: '#3b2a22', fill: 'glass', frame: 'none', depth: 0.2 },
      { kind: 'door', s: 5.6, w: 1.1, y0: 0, h: 2.5, col: '#cfd3d4', fill: 'glass', frame: { c: '#d9dbdb', w: 0.1 } },
      { kind: 'win', s: 7.6, w: 1.6, y0: 0.4, h: 2.2, col: '#d0d4d5', fill: 'glass', frame: { c: '#d9dbdb', w: 0.1 } },
      { kind: 'win', s: 10.6, w: 2.6, y0: 0.4, h: 2.2, col: '#d0d4d5', fill: 'bars', frame: { c: '#d9dbdb', w: 0.1 } },
      ...upper([1.6, 4.4, 7.4, 10.6]),
    ],
    balconies: FLOORS.map((y) => ({ s0: 0.1, s1: 12.9, y, d: 1.1, ...rail, solid: 0.12 })),
    bands: FLOORS.map((y) => ({ y0: y - 0.12, y1: y, c: '#e8e8e4', p: 0.05 })),
  });
  // the café's enclosed terrace: brown frame, glass, the fascia sign
  { const F = h118.F, g = h118.g, brown = paintMat('#3b2a22', 0.6, 0.2), gl = glassMat(), s0 = 0.4, s1 = 4.9, D = 1.6;
    cb.box(brown, F, s0, s1, 0, D, g + 2.55, g + 3.05);
    cb.box(brown, F, s0, s1, 0, D, g - 0.2, g + 0.45);
    for (const s of [s0, s0 + 1.5, s0 + 3.0, s1 - 0.08]) cb.box(brown, F, s, s + 0.08, D - 0.08, D, g + 0.45, g + 2.55);
    for (const o of [0.4, 1.0]) for (const s of [s0, s1 - 0.08]) cb.box(brown, F, s, s + 0.08, o, o + 0.08, g + 0.45, g + 2.55);
    cb.box(gl, F, s0, s1, D - 0.05, D - 0.03, g + 0.45, g + 2.55);
    for (const s of [s0, s1]) cb.box(gl, F, s - 0.01, s + 0.01, 0, D, g + 0.45, g + 2.55);
    cb.solid(F, s0, s1, 0, D, g, g + 3.05);
    cb.plane(new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.6 }), F, (s0 + s1) / 2, D + 0.01, g + 2.8, s1 - s0, 0.5);
    // tables and chairs seen through the glass
    const wood = paintMat('#7a5a40', 0.6, 0), seat = paintMat('#2e2b29', 0.6, 0);
    for (const s of [1.2, 2.7, 4.1]) {
      cb.box(wood, F, s - 0.35, s + 0.35, 0.5, 1.2, g + 0.72, g + 0.76); cb.box(seat, F, s - 0.04, s + 0.04, 0.8, 0.9, g, g + 0.72);
      for (const ds of [-0.5, 0.5]) { cb.box(seat, F, s + ds - 0.2, s + ds + 0.2, 0.65, 1.05, g + 0.44, g + 0.48); cb.box(seat, F, s + ds - 0.2, s + ds + 0.2, ds < 0 ? 0.63 : 1.03, ds < 0 ? 0.67 : 1.07, g + 0.48, g + 0.9); }
    }
    // blue panels in the shop windows
    cb.plane(paintMat('#2056b8', 0.5, 0), F, 10.6, -0.12, g + 0.9, 2.5, 1.0);
    cb.plane(paintMat('#2056b8', 0.5, 0), F, 7.6, -0.12, g + 1.0, 1.5, 0.6);
  }
  // the southern half of the block
  house(cb, {
    a: [-115.5, 595.7], b: [-112.4, 608.1], ring: [[-105.2, 593.2], [-102.1, 605.5], [-112.4, 608.1], [-115.5, 595.7]], eave: EAVE, parapet: EAVE + 0.5, wall: white, cornice: '#ebebe7',
    base: { y: 3.1, m: stone, uv: 1.2 },
    openings: [
      { kind: 'win', s: 2.2, w: 2.6, y0: 0.4, h: 2.2, col: '#d0d4d5', fill: 'glass', frame: { c: '#d9dbdb', w: 0.1 } },
      { kind: 'door', s: 5.0, w: 1.1, y0: 0, h: 2.5, col: '#cfd3d4', fill: 'glass', frame: { c: '#d9dbdb', w: 0.1 } },
      { kind: 'win', s: 8.0, w: 2.6, y0: 0.4, h: 2.2, col: '#d0d4d5', fill: 'alu', shutter: 0.7, frame: { c: '#d9dbdb', w: 0.1 } },
      { kind: 'win', s: 11.0, w: 1.6, y0: 0.4, h: 2.2, col: '#d0d4d5', fill: 'glass', frame: { c: '#d9dbdb', w: 0.1 } },
      ...upper([1.6, 4.6, 7.8, 11.0]),
    ],
    balconies: FLOORS.map((y) => ({ s0: 0.1, s1: 12.7, y, d: 1.1, ...rail, solid: 0.12 })),
    bands: FLOORS.map((y) => ({ y0: y - 0.12, y1: y, c: '#e8e8e4', p: 0.05 })),
  });
  // the corner tower block: boxed-in balconies edged in blue
  house(cb, {
    a: [-121.4, 572.0], b: [-118.6, 582.8], ring: [[-121.4, 572.0], [-105.3, 568.0], [-102.6, 578.7], [-108.4, 580.2], [-118.6, 582.8]], eave: EAVE, parapet: EAVE + 0.4, wall: white, cornice: '#ebebe7',
    plinth: { y: 0.6, c: '#c9cbcb' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.2, y0: 0.9, h: 1.4, col: '#f4f4f1', fill: 'alu', shutter: 0.3, frame: { c: '#2f5fae', w: 0.08 } },
      { kind: 'door', s: 5.0, w: 1.2, y0: 0, h: 2.4, col: '#d9dbdb', fill: 'glass', frame: { c: '#e8e8e4', w: 0.1 } },
      { kind: 'win', s: 8.6, w: 1.2, y0: 0.9, h: 1.4, col: '#f4f4f1', fill: 'alu', shutter: 0.3, frame: { c: '#2f5fae', w: 0.08 } },
      ...FLOORS.flatMap((y) => [2.0, 5.0, 8.6].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: y + 0.9, h: 1.2, col: '#f4f4f1', fill: 'alu' as const, shutter: 0.35, frame: { c: '#2f5fae', w: 0.08 } }))),
    ],
    balconies: FLOORS.map((y) => ({ s0: 3.8, s1: 6.2, y, d: 1.0, front: '#f4f4f1', rail: '#f4f4f1', edge: '#2f5fae', solid: 1.0 })),
  });
}

const mod: RefModule = { name: 'joaodeus-galeao', ids: [377158115, 377158118, 377158119], build };
export default mod;

// "Paparocas" (OSM 279740893 with the sliver 376978697, Frederico Ramirez 44-A), the four-storey block on Rua Conselheiro
// Frederico Ramirez by Rua Dr. José Guimarães, from Diogo's photos (Street View 2026-05), on one flat south front along
// OSM's outer line (s from the west) and its short east front on the corner.
//  - ground floor in cream marble slabs under cream awnings: the white louvred meter doors, the mailboxes, the white
//    glazed door with its lower grille, a shop window, a door, a window, the aluminium double door with its grille and
//    the yellow notice, the café's big window full of tables at the corner, wrapping round onto the side street.
//  - upstairs peach render with cream bands: windows in white frames, a glass-block panel, balconies with white rails.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const ring: [number, number][] = [[-168.9, -49.6], [-144.2, -56.6], [-145.4, -61.2], [-155.3, -58.5], [-160.2, -57.1], [-170.1, -54.5]];
  const marble = mats.stone('#e6dac2'), peach = mats.plaster('#f0b886'), wf = { c: '#f3f2ee', w: 0.12, sill: true };
  const awning = (F: Fr, g: number, s0: number, s1: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.85, side: THREE.DoubleSide }), new THREE.BoxGeometry(s1 - s0, 0.03, 1.4).rotateX(0.3).translate(0, 0, 0.66), F, (s0 + s1) / 2, 0, g + 3.0);
    cb.box(paintMat('#efe6cf', 0.8, 0), F, s0, s1, 1.25, 1.35, g + 2.5, g + 2.62);
  };
  const ups = (from: number, to: number): Opening[] => {
    const out: Opening[] = [];
    for (const y0 of [3.7, 6.5, 9.3]) for (let s = from; s < to; s += 3.0) out.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.4 });
    return out;
  };
  const S = house(cb, {
    a: ring[0], b: ring[1], ring, mass: false, eave: 12.1, wall: peach, base: { y: 3.2, m: marble },
    openings: [
      { kind: 'door2', s: 8.2, w: 1.2, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'louvres', frame: 'none' },
      { kind: 'door', s: 10.4, w: 1.0, y0: 0.05, h: 2.45, col: '#f1f1ed', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e3e3df', w: 0.06 } },
      { kind: 'win', s: 12.8, w: 1.6, y0: 0.4, h: 2.0, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: { c: '#e3e3df', w: 0.06 } },
      { kind: 'door', s: 14.5, w: 0.9, y0: 0.05, h: 2.45, col: '#f1f1ed', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e3e3df', w: 0.06 } },
      { kind: 'win', s: 16.3, w: 1.2, y0: 0.5, h: 1.8, col: '#ecebe6', fill: 'glass', cols: 1, rows: 1, frame: { c: '#e3e3df', w: 0.06 } },
      { kind: 'door2', s: 19.2, w: 1.3, y0: 0.05, h: 2.6, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 2, frame: { c: '#e3e3df', w: 0.06 } },
      { kind: 'win', s: 23.0, w: 3.0, y0: 0.5, h: 2.1, col: '#ecebe6', fill: 'glass', cols: 2, rows: 1, frame: { c: '#e3e3df', w: 0.06 } },
      ...ups(2.0, 25.0),
    ],
  });
  const g = S.g;
  // cream bands up the peach upper floors, the glass-block panel, the mailboxes, the yellow notice, the café interior
  for (const s of [6.5, 15.5, 21.0]) cb.box(mats.plaster('#f2e6cf'), S.F, s, s + 1.0, -0.005, 0.01, g + 3.2, g + 12.1);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) cb.box(paintMat('#c9d6dc', 0.15, 0.1), S.F, 10.2 + i * 0.32, 10.48 + i * 0.32, 0.0, 0.03, g + 3.6 + j * 0.32, g + 3.88 + j * 0.32);
  for (let k = 0; k < 4; k++) cb.box(paintMat('#dadbd8', 0.4, 0.3), S.F, 9.0, 9.4, 0, 0.06, g + 0.9 + k * 0.25, g + 1.1 + k * 0.25);
  cb.plane(textTex(64, 96, (x) => { x.fillStyle = '#ffd200'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#222'; for (let i = 0; i < 7; i++) x.fillRect(6, 10 + i * 11, 52 - (i % 3) * 10, 3); }), S.F, 20.2, 0.02, g + 1.6, 0.4, 0.55);
  const cafe = textTex(256, 128, (x) => { x.fillStyle = '#e8ddcf'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 4; i++) { x.fillStyle = '#c8b9a2'; x.fillRect(20 + i * 60, 70, 40, 6); x.fillStyle = '#e9d9b0'; x.beginPath(); x.ellipse(28 + i * 60, 95, 10, 14, 0, 0, 7); x.ellipse(52 + i * 60, 95, 10, 14, 0, 0, 7); x.fill(); } });
  cb.plane(cafe, S.F, 23.0, -0.155, g + 1.55, 2.9, 2.0);
  awning(S.F, g, 11.5, 20.5); awning(S.F, g, 21.3, S.L);
  for (const s of [3.5, 12.5, 18.5]) for (const y of [6.3, 9.1]) {
    cb.box(paintMat('#f3f2ee', 0.7, 0), S.F, s - 0.8, s + 0.8, 0, 0.7, g + y - 0.15, g + y);
    cb.box(paintMat('#f3f2ee', 0.6, 0.2), S.F, s - 0.8, s + 0.8, 0.66, 0.7, g + y + 0.9, g + y + 0.95);
  }
  // ---- the short east front on the corner (s from the south) ----
  const E = house(cb, {
    a: ring[1], b: ring[2], ring, mass: false, roof: false, eave: 12.1, wall: peach, base: { y: 3.2, m: marble },
    openings: [{ kind: 'win', s: 2.4, w: 3.4, y0: 0.5, h: 2.1, col: '#ecebe6', fill: 'glass', cols: 2, rows: 1, frame: { c: '#e3e3df', w: 0.06 } }, ...ups(1.0, 4.5)],
  });
  cb.plane(cafe, E.F, 2.4, -0.155, g + 1.55, 3.3, 2.0);
  awning(E.F, g, 0.2, 4.6);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [S.F.W(0, -0.3), S.F.W(S.L - 0.3, -0.3), E.F.W(0.3, -0.3), E.F.W(E.L, -0.3), ring[3], ring[4], ring[5]], g - 0.5, g + 12.1);
  cb.mass(paintMat('#cfcac0', 0.95, 0), ring, g + 12.1, g + 12.13, false);
}

const mod: RefModule = { name: 'paparocas', ids: [279740893, 376978697, 376978698], build };
export default mod;

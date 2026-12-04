// The Pombaline pair on the riverside avenue around the carriage portal (OSM 285870774, the north half, and 285932698,
// the south half), from Diogo's photos (Street View 2026-05; 2023/2024 views where 2026 is hidden by vans), on the
// align.json fronts (east fronts, s from the south).
//  - south half: white, two storeys under a brown tile roof with small dormers: the green double door, the wine shop
//    under its white awning (door between two windows, a barrel and a chalk board outside); green-framed French
//    windows on iron balconettes upstairs.
//  - north half: the small red door, the great red carriage portal in its carved stone frame with the oval window
//    over it, the red door by the corner; red-framed French windows on iron balconettes upstairs, stone quoins, a
//    steep red-tile mansard with a big dormer.
import * as THREE from 'three';
import { Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f7f6f2'), lime = '#ddd3bc', stone = { c: lime, w: 0.14, stone: true };
  const grn = '#2f5a3e';
  const balconette = (F: Fr, g: number, s: number, w: number, y: number) => {
    const m = paintMat('#1d1e20', 0.5, 0.45);
    cb.box(mats.stone(lime), F, s - w / 2 - 0.1, s + w / 2 + 0.1, 0, 0.45, g + y - 0.12, g + y);
    cb.box(m, F, s - w / 2 - 0.05, s + w / 2 + 0.05, 0.4, 0.43, g + y + 0.9, g + y + 0.94);
    for (let x = s - w / 2; x <= s + w / 2 + 0.01; x += 0.1) cb.box(m, F, x - 0.006, x + 0.006, 0.41, 0.42, g + y, g + y + 0.9);
    cb.geo(m, new THREE.TorusGeometry(0.16, 0.012, 4, 14), F, s, 0.42, g + y + 0.45);
  };
  const dormer = (F: Fr, g: number, s: number, w: number, y: number, d: number, frame: string) => {
    cb.box(W, F, s - w / 2, s + w / 2, -d - 0.8, -d, g + y, g + y + 1.4);
    cb.box(paintMat(frame, 0.6, 0), F, s - w / 2 + 0.15, s + w / 2 - 0.15, -d + 0.005, -d + 0.02, g + y + 0.2, g + y + 1.2);
    cb.box(paintMat('#2f3a42', 0.15, 0.4), F, s - w / 2 + 0.22, s + w / 2 - 0.22, -d + 0.01, -d + 0.025, g + y + 0.27, g + y + 1.13);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.ConeGeometry(w / 2 + 0.2, 0.55, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.9), F, s, -d - 0.4, g + y + 1.65);
  };
  // ---- the south half (285932698) ----
  const ringS: [number, number][] = [[98.7, -2.2], [96.0, -12.9], [89.0, -11.2], [91.9, -0.4]];
  const upS: Opening[] = [1.4, 3.8, 6.2, 8.6].map((s) => ({ kind: 'french', s, w: 0.95, y0: 3.9, h: 1.9, col: grn, cols: 2, rows: 3, frame: stone }));
  const hS = house(cb, {
    a: ringS[0], b: ringS[1], ring: ringS, eave: 7.4, wall: W, plinth: { y: 0.35, c: lime, stone: true }, roof: false,
    bands: [{ y0: 3.35, y1: 3.5, c: lime, p: 0.06 }],
    openings: [
      { kind: 'door2', s: 1.3, w: 1.2, y0: 0.05, h: 2.7, col: grn, fill: 'panels', frame: stone, arch: 0.2 },
      { kind: 'win', s: 3.6, w: 1.0, y0: 0.6, h: 1.9, col: '#ecebe6', cols: 2, rows: 3, frame: stone },
      { kind: 'door', s: 5.6, w: 1.0, y0: 0.05, h: 2.5, col: '#3a2a20', fill: 'glass', cols: 1, rows: 3, frame: stone },
      { kind: 'win', s: 7.6, w: 1.0, y0: 0.6, h: 1.9, col: '#ecebe6', cols: 2, rows: 3, frame: stone },
      ...upS,
    ],
    cornice: lime,
  });
  for (const o of upS) balconette(hS.F, hS.g, o.s, 1.0, 3.9);
  cb.box(paintMat('#f4f3ef', 0.8, 0), hS.F, 2.9, 8.3, 0, 1.2, hS.g + 2.7, hS.g + 2.78);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#f2f1ec', roughness: 0.9, side: THREE.DoubleSide }), new THREE.PlaneGeometry(5.4, 0.35), hS.F, 5.6, 1.2, hS.g + 2.6);
  cb.geo(paintMat('#7a5232', 0.8, 0), new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), hS.F, 4.6, 0.6, hS.g + 0.42);
  const board = textTex(64, 96, (x) => { x.fillStyle = '#1e1f1e'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#efefe9'; x.font = '9px sans-serif'; for (let i = 0; i < 7; i++) x.fillRect(8, 14 + i * 11, 30 + ((i * 17) % 20), 2); });
  cb.plane(board, hS.F, 6.6, 0.75, hS.g + 0.55, 0.5, 0.95);
  rangeRoof(cb, hS.F, hS.L, 11.0, hS.g + 7.4, 2.0, 0.35, '#a8694e');
  for (const s of [2.6, 5.4, 8.2]) dormer(hS.F, hS.g, s, 0.9, 7.6, 1.1, '#e9e5da');
}

const mod: RefModule = {
  name: 'garrafeira-guadiana',
  ids: [285932698],
  build,
};
export default mod;

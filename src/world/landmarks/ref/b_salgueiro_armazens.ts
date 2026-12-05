// Avenida Fernando Salgueiro Maia: two warehouses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1293419446: a long white block-built shed; along its north side, high up between the block piers, a band of
//    terracotta breeze blocks (open hollow bricks) for ventilation under a low fibre-cement roof; the base stained.
//  - OSM 1293419458: a white warehouse with a cream base; on its west front a big grey corrugated-steel sliding door
//    with a wicket door, and high strip windows either side.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R446: P[] = [[-1549.0, 241.7], [-1545.8, 262.4], [-1575.3, 266.2], [-1583.4, 249.4]];
const R458: P[] = [[-1575.5, 102.6], [-1575.9, 112.1], [-1590.1, 111.5], [-1589.7, 102.1]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const white = mats.plaster('#f1f0ea'), roofM = paintMat('#a9aaa6', 0.85, 0.1);
  // ---- 446 ----
  {
    const { F, L } = fr([-1583.4, 249.4], [-1549.0, 241.7], R446), g = cb.base(R446), Y = (v: number) => g + v, H = 4.4;
    const brickT = textTex(64, 32, (x) => { x.fillStyle = '#5a2a18'; x.fillRect(0, 0, 64, 32); for (let i = 0; i < 64; i += 8) for (let j = 0; j < 32; j += 8) { x.fillStyle = '#b8582e'; x.fillRect(i, j, 8, 8); x.fillStyle = '#3a1a10'; x.beginPath(); x.arc(i + 4, j + 4, 2.4, 0, 7); x.fill(); } });
    brickT.wrapS = brickT.wrapT = THREE.RepeatWrapping;
    const brick = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 }); cb.b.setUV(brick, 0.5);
    cb.mass(paintMat('#efeee8', 0.95, 0), R446, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#cfccc0', 0.95, 0), F, 0, L, 0.02, 0.03, Y(-0.3), Y(0.5));
    const n = Math.round(L / 4.2);
    for (let i = 0; i < n; i++) { const s0 = i * (L / n) + 0.3, s1 = (i + 1) * (L / n) - 0.3; cb.box(brick, F, s0, s1, 0.0, 0.04, Y(3.0), Y(4.0)); }
    for (let i = 0; i <= n; i++) cb.box(white, F, i * (L / n) - 0.2, i * (L / n) + 0.2, 0, 0.12, Y(-0.3), Y(H));
    cb.box(roofM, F, -0.2, L + 0.2, -19, 0.35, Y(H), Y(H + 0.08));
  }
  // ---- 458 ----
  {
    const { F, L } = fr([-1589.7, 102.1], [-1590.1, 111.5], R458), g = cb.base(R458), Y = (v: number) => g + v, H = 5.4;
    const corrT = textTex(64, 16, (x) => { for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 8 ? '#6d7377' : '#565b5f'; x.fillRect(i, 0, 4, 16); } });
    corrT.wrapS = corrT.wrapT = THREE.RepeatWrapping;
    const corr = new THREE.MeshStandardMaterial({ map: corrT, roughness: 0.5, metalness: 0.5 }); cb.b.setUV(corr, 0.3);
    cb.mass(paintMat('#f1f0ea', 0.95, 0), R458, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#eadcb0', 0.9, 0), F, 0, L, 0.02, 0.04, Y(-0.3), Y(0.6));
    const m = L / 2;
    cb.box(paintMat('#f6f6f2', 0.8, 0), F, m - 2.4, m + 2.4, 0, 0.1, Y(0), Y(4.3));
    cb.box(corr, F, m - 2.2, m + 2.2, 0.1, 0.14, Y(0), Y(4.15));
    cb.box(paintMat('#4a4e52', 0.5, 0.4), F, m + 1.3, m + 1.35, 0.14, 0.16, Y(0), Y(2.1)); cb.box(paintMat('#4a4e52', 0.5, 0.4), F, m + 1.3, m + 2.2, 0.14, 0.16, Y(2.05), Y(2.1));
    for (const [a, b] of [[0.4, m - 2.9], [m + 2.9, L - 0.4]]) if (b - a > 0.5) cb.box(glassMat(), F, a, b, 0, 0.04, Y(3.6), Y(4.4));
    cb.box(roofM, F, -0.2, L + 0.2, -15, 0.3, Y(H), Y(H + 0.08));
  }
}

const mod: RefModule = { name: 'salgueiro-armazens', ids: [1293419446, 1293419458], build };
export default mod;

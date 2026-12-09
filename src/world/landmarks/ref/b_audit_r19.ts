// Objects the random Street View audit found missing in round 19 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r19_5, r19_10, r19_12). No OSM ways:
//  - Av. Ministro Duarte Pacheco at the tennis club (pano (-90.7, 810.6) looking 297): a clipped hedge ~1 m tall along
//    the back of the pavement ~5.5 m out, across the view.
//  - Rua Jornal do Algarve, the "Guadiana Sol" courtyard (pano (158.8, 435) looking 255): ~13 m in, a ~3 m wall clad in
//    brick-orange tiles across the courtyard mouth, the name in blue letters with a sun over its middle, rows of white
//    letterboxes, a white garage gate and a white pedestrian gate at its left end.
//  - Av. das Comunidades Portuguesas (pano (-793.2, 219.9) looking 114): a green "obra" board (~3 x 2 m) on two posts
//    ~6 m out on the left (drawn as a generic notice, not a copy).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';
import { lineFrame, tilesAt } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };
/** a plane picture at c facing back toward the pano of heading hd */
function pic(cb: CB, c: P, y: number, w: number, h: number, hd: number, tex: THREE.Texture) {
  const a = hd * Math.PI / 180, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true }));
  m.position.set(c[0], cb.ground(c) + y, c[1]); m.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); cb.extras.push(m);
}

function build(cb: CB) {
  // the hedge
  const d = rel([-90.7, 810.6], 297);
  { const { F, L } = lineFrame(d(5.5, -10), d(5.5, 12)), g = Math.min(cb.ground(d(5.5, -10)), cb.ground(d(5.5, 12)));
    cb.box(paintMat('#3d5f2c', 0.95, 0), F, 0, L, -0.45, 0.45, g, g + 1.0);
    for (let s = 0.6; s < L; s += 1.5) cb.box(paintMat('#33522a', 0.95, 0), F, s, s + 0.6, -0.47, 0.47, g + 0.2, g + 0.95);
    cb.solid(F, 0, L, -0.45, 0.45, g, g + 1.0); }
  // Guadiana Sol
  const r = rel([158.8, 435], 255), A = r(13, -7.4), B = r(13, 12);
  { const { F, L } = lineFrame(A, B), g = Math.min(cb.ground(A), cb.ground(B)), brick = tilesAt('#d98a5c', 0.25), white = paintMat('#f2f2ee', 0.6, 0.1);
    cb.box(brick, F, 4.4, L, -0.15, 0.15, g, g + 2.9); cb.solid(F, 4.4, L, -0.15, 0.15, g, g + 2.9);
    cb.box(paintMat('#e8a070', 0.8, 0), F, 4.3, L, -0.2, 0.2, g + 2.9, g + 3.0);
    cb.box(brick, F, 2.0, 2.3, -0.2, 0.2, g, g + 2.9); cb.box(brick, F, 4.2, 4.4, -0.2, 0.2, g, g + 2.9);
    cb.box(white, F, 0, 2.0, -0.05, 0.05, g + 0.05, g + 2.4); cb.solid(F, 0, 2.0, -0.1, 0.1, g, g + 2.4);
    cb.box(white, F, 2.3, 4.2, -0.05, 0.05, g + 0.05, g + 2.5); cb.solid(F, 2.3, 4.2, -0.1, 0.1, g, g + 2.5);
    for (const s of [5.3, 8.1, 11.7, 13.2, 14.8, 16.3, 17.8]) cb.box(paintMat('#ecebe6', 0.5, 0.2), F, s - 0.55, s + 0.55, -0.2, -0.15, g + 0.9, g + 1.45); }
  pic(cb, r(12.8, 1.9), 2.35, 4.6, 0.9, 255, textTex(512, 100, (x) => { x.clearRect(0, 0, 512, 100); x.fillStyle = '#f0b42a'; x.beginPath(); x.arc(50, 50, 22, 0, 7); x.fill();
    x.fillStyle = '#2f6ab0'; x.font = 'bold 54px Arial'; x.fillText('GUADIANA SOL', 92, 62); x.font = '22px Arial'; x.fillText('QUARTEIRÃO A', 230, 92); }));
  // the green board
  const c = rel([-793.2, 219.9], 114), steel = paintMat('#5a5e62', 0.5, 0.5);
  for (const lr of [-4.6, -2.4]) { const p = c(6, lr), m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), steel); m.position.set(p[0], cb.ground(p) + 1.3, p[1]); cb.extras.push(m); }
  pic(cb, c(5.95, -3.5), 1.8, 3.0, 1.9, 114, textTex(384, 244, (x) => { x.fillStyle = '#3d8a3a'; x.fillRect(0, 0, 384, 244); x.fillStyle = '#ffffff'; x.font = 'bold 34px Arial'; x.fillText('Obra de', 20, 60); x.fillText('requalificação', 20, 100); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(20, 150, 344, 70); }));
}

const mod: RefModule = { name: 'audit-r19', ids: [], build };
export default mod;

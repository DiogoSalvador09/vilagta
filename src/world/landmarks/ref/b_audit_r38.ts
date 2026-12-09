// Objects the random Street View audit found missing in round 38 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r38_3, r38_7). No OSM nodes:
//  - Av. Ministro Duarte Pacheco at the Sebastião Ramirez corner (pano (-54.7, 805.3) looking 36): the white stone
//    street-name block (~0.8 x 0.4 x 1.6 m) on the pavement ~4 m out, a bright yellow "obra" board (~4 x 2.5 m) on two
//    grey posts ~20 m out, right of centre (drawn as a generic notice).
//  - Rua do Comércio's dirt car park (pano (-395.8, -409.7) looking 320; also r32_12): a ~6 x 3 m roadside billboard on
//    a steel frame ~25 m out, centre (a political poster at the time: drawn as a generic red-and-green poster).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };
function slab(cb: CB, c: P, hd: number, w: number, d: number, y0: number, h: number, m: THREE.Material) {
  const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(c[0], cb.ground(c) + y0 + h / 2, c[1]); k.rotation.y = -hd * Math.PI / 180; k.castShadow = true; cb.extras.push(k);
}
function board(cb: CB, c: P, hd: number, w: number, h: number, y0: number, tex: THREE.Texture) {
  const steel = paintMat('#8a8e90', 0.5, 0.5), a = hd * Math.PI / 180, rx = Math.cos(a), rz = Math.sin(a);   // (rx, rz) = the pano's right
  for (const e of [-w * 0.35, w * 0.35]) { const p: P = [c[0] + rx * e, c[1] + rz * e]; slab(cb, p, hd, 0.12, 0.12, 0, y0 + h * 0.5, steel); }
  slab(cb, c, hd, w + 0.15, 0.12, y0, h + 0.15, paintMat('#3a3c3e', 0.6, 0.3));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  const fx = Math.sin(a), fz = -Math.cos(a);   // the pano's look direction; the picture faces back toward it
  pic.position.set(c[0] - fx * 0.08, cb.ground(c) + y0 + h / 2 + 0.07, c[1] - fz * 0.08); pic.rotation.y = Math.atan2(-fx, -fz); cb.extras.push(pic);
}

function build(cb: CB) {
  const d = rel([-54.7, 805.3], 36);
  slab(cb, d(4, -1.2), 36, 0.8, 0.4, 0, 1.6, paintMat('#efede6', 0.8, 0));
  board(cb, d(20, 5.5), 36, 4.0, 2.5, 1.3, textTex(400, 250, (x) => { x.fillStyle = '#f2d21e'; x.fillRect(0, 0, 400, 250); x.fillStyle = '#1f2a20'; x.font = 'bold 40px Arial'; x.fillText('Obra de', 24, 70); x.fillText('requalificação', 24, 118); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(24, 150, 352, 76); }));
  const c = rel([-395.8, -409.7], 320);
  board(cb, c(25, 0), 320, 6.0, 3.0, 1.6, textTex(600, 300, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 600, 300); x.fillStyle = '#c8302a'; x.fillRect(0, 0, 360, 300); x.fillStyle = '#2f8a4a'; x.fillRect(360, 0, 240, 300); x.fillStyle = '#ffffff'; x.font = 'bold 54px Arial'; x.fillText('VOTE', 30, 120); }));
}

const mod: RefModule = { name: 'audit-r38', ids: [], build };
export default mod;

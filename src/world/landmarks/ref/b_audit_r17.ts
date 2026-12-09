// Objects the random Street View audit found missing in round 17 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r17_0, r17_3). No OSM ways:
//  - Av. das Comunidades Portuguesas by the car park (pano (-791.3, 237.9) looking 253), ~22 m out across the grass
//    strip: a cream electrical cabin (~6.6 m wide, ~3 m high, three louvred doors) left of centre, a tall thin blue sign
//    pylon (~11 m) just right of centre, a green glass-recycling bank, and a portrait billboard on one post on the right.
//  - the riverside walk at the end of Rua de Arenilha (pano (292.3, 731.7) looking 109): the empty rectangular steel
//    frame (rusty dark steel, two posts ~7 m, the rectangle from ~2.8 m to ~7 m, ~5 m wide) standing on the calçada
//    ~13 m out, left of centre, and the tall concrete lamp pole by the kerb ~10 m ahead.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';
import { lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  // a block across the view (along the pano's right axis) between right-offsets r0..r1, fwd f0..f1
  const blkOf = (r: (f: number, s: number) => P) => (r0: number, r1: number, f0: number, f1: number, y0: number, y1: number, m: THREE.Material, solid = true) => {
    const fm = (f0 + f1) / 2, d = (f1 - f0) / 2, { F, L } = lineFrame(r(fm, r0), r(fm, r1)), g = cb.ground(r(fm, (r0 + r1) / 2));
    cb.box(m, F, 0, L, -d, d, g + y0, g + y1); if (solid) cb.solid(F, 0, L, -d, d, g + y0, g + y1);
  };
  // ---- Comunidades Portuguesas ----
  const a = rel([-791.3, 237.9], 253), A = blkOf(a);
  const cream = paintMat('#ece4cc', 0.85, 0), door = paintMat('#e2d6b0', 0.6, 0.1), slot = paintMat('#b8ac88', 0.7, 0.1);
  A(-6.2, 0.4, 22, 25, -0.2, 3.0, cream); A(-6.35, 0.55, 21.85, 25.15, 3.0, 3.15, cream);
  for (const c of [-4.8, -2.9, -1.0]) { A(c - 0.6, c + 0.6, 21.95, 22, 0.1, 2.3, door, false); for (let y = 1.6; y < 2.2; y += 0.12) A(c - 0.45, c + 0.45, 21.93, 21.95, y, y + 0.04, slot, false); }
  { const p = a(22, 2.2), g = cb.ground(p), m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11, 0.25), paintMat('#2f5fb0', 0.5, 0.2)); m.position.set(p[0], g + 5.5, p[1]); m.rotation.y = Math.atan2(-Math.sin(253 * Math.PI / 180), -(-Math.cos(253 * Math.PI / 180))); cb.extras.push(m); }
  A(6.7, 8.4, 22, 23.4, 0, 1.6, paintMat('#3aa84a', 0.5, 0.1));
  A(11.1, 11.5, 24, 24.4, 0, 3.3, paintMat('#3a3c3e', 0.5, 0.5));
  A(9.8, 12.8, 23.9, 24.1, 3.3, 7.1, paintMat('#d9dadc', 0.4, 0.4));
  { const tex = textTex(256, 320, (x) => { const g = x.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#9ab8c8'); g.addColorStop(1, '#5a6e7a'); x.fillStyle = g; x.fillRect(0, 0, 256, 320); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(24, 220, 208, 60); });
    const c = a(23.88, 11.3), g = cb.ground(c), pic = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
    const h = 253 * Math.PI / 180; pic.position.set(c[0], g + 5.2, c[1]); pic.rotation.y = Math.atan2(-Math.sin(h), Math.cos(h)); cb.extras.push(pic); }
  // ---- the riverside frame and lamp pole ----
  const r = rel([292.3, 731.7], 109), R = blkOf(r), rust = paintMat('#4a3a30', 0.6, 0.5);
  R(-5.9, -5.75, 13.4, 13.55, 0, 7.0, rust); R(-2.35, -2.2, 13.4, 13.55, 0, 7.0, rust);
  R(-6.6, -1.4, 13.42, 13.53, 6.9, 7.05, rust, false); R(-6.6, -1.4, 13.42, 13.53, 2.75, 2.9, rust, false);
  R(-6.6, -6.45, 13.42, 13.53, 2.75, 7.05, rust, false); R(-1.55, -1.4, 13.42, 13.53, 2.75, 7.05, rust, false);
  { const p = r(10, 0.6), g = cb.ground(p), conc = paintMat('#cfc8b4', 0.85, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 11, 12), conc); pole.position.set(p[0], g + 5.5, p[1]); pole.castShadow = true; cb.extras.push(pole);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.6, 12), conc); foot.position.set(p[0], g + 0.3, p[1]); cb.extras.push(foot); }
}

const mod: RefModule = { name: 'audit-r17', ids: [], build };
export default mod;

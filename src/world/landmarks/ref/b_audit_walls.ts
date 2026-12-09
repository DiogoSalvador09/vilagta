// Boundary walls the random Street View audit found missing (round 4, 9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r4_3, r4_9). No OSM ways:
//  - Rua Barão do Rio Zêzere (pano (-100.8, -392.2) looking 75): a ~3 m weathered white masonry wall ~7 m out, across
//    the view (the dark panel before it in the photo is a parked trailer).
//  - Rua do Limoeiro (pano (-1442.9, 430.2) looking 266): a ~1.3 m rubble-stone garden wall ~6 m out, stone pillars,
//    a black wrought-iron sliding gate left of centre (nº 13); villas behind.
//  - round 6: the green weld-mesh fences (~1.8 m, green posts) along Av. das Comunidades Portuguesas through the pines
//    (pano (-587.1, 805.4) looking 67, ~5.5 m out) and along Estrada da Mata (pano (-433.2, 945.1) looking 339, ~5 m out).
//  - round 8: the flaking whitewashed wall (~1.8 m) along the pavement in front of the vacant lot on the EN125 at the
//    side street (pano (-1075.4, 267.4) looking 165, ~4 m out, centre to right).
//  - round 10: a beige rendered wall (~1 m) with a dark-green steel bar fence (~1.2 m) on top along the overgrown lot on
//    Rua 25 de Abril (pano (-267.8, 270.2) looking 254, ~4 m out, across the view).
//  - round 13: a timber-post wire fence (~1.2 m) across the dry field on Rua da Garça Real (pano (-1193.3, -121.9) looking
//    218, ~3 m out); a ~0.9 m hedge with a black iron railing and the recycling bins on the EN125 (pano (-960.3, 239.1)
//    looking 165, ~6 m out); the glass bus shelter by the Pingo Doce car park (pano (-1312.7, 333.8) looking 165, ~8 m out,
//    right); the tall steel frame (two 4 m goal-like frames joined at the top) on the sandy lot on Rua de Arenilha
//    (pano (281.7, 736) looking 228, ~10 m out, right).
//  - round 14: the ~1 m white wall with a red railing on top along the pine wood on Av. Eng. Sebastião Ramirez, ~9 m
//    south of the road's line behind the cycle lane and a gravel verge (pano (-66.2, 809.7) looking 97); the ~1.8 m
//    hedge behind white posts and a low dark timber fence on Av. Fernando Salgueiro Maia, a grey block gate pillar, a
//    white wall stub and an electrical box left of it, a wire fence on timber posts further left (pano (-1519.1, 389.2)
//    looking 165, ~12.5 m out); the steel railing along the raised pavement in front of the shops at Rua Dr. José
//    Sequeira Colaço Fernandes (pano (-335.2, 160.8) looking 307, ~2.2 m off the front); the white single-storey
//    flat-roofed building with a cornice right beside the street on Rua das Marinhas (pano (-899.2, -181.5) looking
//    345, 3.8 m left, to ~8.6 m ahead, ~4.4 m high to its parapet).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import * as THREE from 'three';
import { paintMat } from './kit';
import { mats } from './facade';
import { gardenWall, lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

/** a green weld-mesh fence on posts, a -> b */
function meshFence(cb: CB, a: P, b: P, h = 1.8) {
  const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), post = paintMat('#2f5a3a', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f5a3a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + h);
  cb.box(post, F, 0, L, -0.02, 0.02, g + h - 0.04, g + h);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + h);
  cb.solid(F, 0, L, -0.05, 0.05, g, g + h);
}


/** posts every `step` m and wire strands, a -> b */
function postFence(cb: CB, a: P, b: P, h: number, postC: string, step = 3.5) {
  const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), post = paintMat(postC, 0.9, 0), wire = paintMat('#8a8e90', 0.4, 0.6);
  for (let s = 0; s <= L; s += step) cb.box(post, F, s - 0.05, s + 0.05, -0.05, 0.05, g, g + h);
  for (const y of [0.4, 0.8, h - 0.05]) cb.box(wire, F, 0, L, -0.005, 0.005, g + y, g + y + 0.01);
}
const bx = (cb: CB, c: P, face: number, w: number, d: number, y0: number, h: number, col: string, rough = 0.6, metal = 0.2) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paintMat(col, rough, metal)); m.position.set(c[0], cb.ground(c) + y0 + h / 2, c[1]); m.rotation.y = face; cb.extras.push(m); };

function build(cb: CB) {
  const z = rel([-100.8, -392.2], 75);
  gardenWall(cb, z(7, -16), z(7, 9), { h: 3.0, c: '#e8e4da', cap: '#dcd7cc', t: 0.3 });
  const l = rel([-1442.9, 430.2], 266);
  gardenWall(cb, l(6, -7), l(6, 9), { h: 1.3, c: '#c8a878', cap: '#b89a70', t: 0.35, rail: 0, gaps: [[5.2, 8.6, '#1f2022']] });
  const c = rel([-587.1, 805.4], 67); meshFence(cb, c(5.5, -25), c(5.5, 25));
  const m = rel([-433.2, 945.1], 339); meshFence(cb, m(5, -25), m(5, 25));
  const w = rel([-267.8, 270.2], 254); gardenWall(cb, w(4, -14), w(4, 14), { h: 1.0, c: '#e6d8bc', cap: '#ddd0b4', rail: 2.2, railC: '#2f4a3a' });

  const gr = rel([-1193.3, -121.9], 218); postFence(cb, gr(6, -12), gr(6, 30), 1.2, '#6a5a44');
  const ip = rel([-960.3, 239.1], 165); { const { F, L } = lineFrame(ip(6, -9), ip(6, 4)), g = cb.ground(ip(6, -2));
    cb.box(paintMat('#3d5f2c', 0.95, 0), F, 0, L, -0.35, 0.35, g, g + 0.9); cb.solid(F, 0, L, -0.35, 0.35, g, g + 1.2);
    for (let s = 0; s <= L; s += 0.13) cb.box(paintMat('#1f2022', 0.5, 0.5), F, s, s + 0.02, -0.55, -0.53, g, g + 1.2);
    cb.box(paintMat('#1f2022', 0.5, 0.5), F, 0, L, -0.56, -0.52, g + 1.15, g + 1.2); }
  { const face = Math.atan2(-Math.sin(165 * Math.PI / 180), Math.cos(165 * Math.PI / 180));
    for (const r of [5.2, 6.6, 8.0]) bx(cb, ip(5.5, r), face, 1.2, 1.2, 0, 1.6, '#5a4232', 0.8, 0.1);
    bx(cb, ip(5.5, 10.2), face, 1.6, 1.3, 0, 1.3, '#e8e8e4', 0.6, 0.1); }
  const bs = rel([-1312.7, 333.8], 165); { const { F } = lineFrame(bs(8, 2.5), bs(8, 6.5)), g = cb.ground(bs(8, 4.5)), steel = paintMat('#c9ccce', 0.4, 0.6);
    for (const s of [0, 4]) cb.box(steel, F, s - 0.05, s + 0.05, -1.5, -1.4, g, g + 2.5);
    cb.box(paintMat('#f2f2ee', 0.5, 0.2), F, -0.1, 4.1, -1.6, 0.2, g + 2.5, g + 2.62);
    cb.box(new THREE.MeshStandardMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.35, roughness: 0.1 }), F, 0, 4, -1.52, -1.48, g + 0.1, g + 2.4);
    cb.box(steel, F, 0.5, 3.5, -1.3, -0.9, g + 0.45, g + 0.5); }
  const ar = rel([281.7, 736], 228); { const steel = paintMat('#3a3c3e', 0.5, 0.6), c = [ar(10, 3), ar(10, 7), ar(17, 3), ar(17, 7)];
    for (const p of c) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), steel); m.position.set(p[0], cb.ground(p) + 2, p[1]); cb.extras.push(m); }
    for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3]]) { const { F, L } = lineFrame(c[a], c[b]), g = cb.ground(c[a]); cb.box(steel, F, 0, L, -0.04, 0.04, g + 3.92, g + 4.0); } }
  const v = rel([-1075.4, 267.4], 165); gardenWall(cb, v(4, -1.5), v(4, 13), { h: 1.8, c: '#ebe7dd', cap: '#e2ddd2', t: 0.25 });

  // round 14
  const pts: P[] = [[-55.6, 819.2], [27.4, 797.5], [55.4, 790.3]];
  for (let i = 0; i + 1 < pts.length; i++) gardenWall(cb, pts[i], pts[i + 1], { h: 1.0, c: '#f0efea', cap: '#e8e6e0', t: 0.25, rail: 1.85, railC: '#c8302a' });
  const fs = rel([-1519.1, 389.2], 165), green = paintMat('#2c4a26', 0.95, 0), white = paintMat('#f2f1ec', 0.8, 0), dark = paintMat('#3a3430', 0.9, 0);
  { const { F, L } = lineFrame(fs(12.6, -1.4), fs(12.6, 16)), g = cb.ground(fs(12.6, 6));
    cb.box(green, F, 0, L, -0.5, 0.5, g, g + 1.8); cb.solid(F, 0, L, -0.5, 0.5, g, g + 1.8); }
  { const { F, L } = lineFrame(fs(11.8, -1.4), fs(11.8, 16)), g = cb.ground(fs(11.8, 6));
    cb.box(white, F, 0, L, -0.3, 0.3, g - 0.1, g + 0.1);
    for (let q = 0.2; q <= L; q += 4.5) cb.box(white, F, q - 0.15, q + 0.15, -0.15, 0.15, g, g + 0.65);
    for (const y of [0.25, 0.5]) cb.box(dark, F, 0, L, -0.03, 0.03, g + y, g + y + 0.08); }
  { const { F } = lineFrame(fs(12.4, -3.8), fs(12.4, -2.7)), g = cb.ground(fs(12.4, -3.2));
    cb.box(paintMat('#8e8f8a', 0.95, 0), F, 0, 1.1, -0.35, 0.35, g, g + 2.3); cb.solid(F, 0, 1.1, -0.35, 0.35, g, g + 2.3);
    cb.box(white, F, 1.1, 2.4, 0.3, 0.6, g, g + 2.7); cb.solid(F, 1.1, 2.4, 0.3, 0.6, g, g + 2.7); }
  { const { F } = lineFrame(fs(11.6, -2.0), fs(11.6, -1.2)), g = cb.ground(fs(11.6, -1.6)); cb.box(paintMat('#c9cbc8', 0.6, 0.2), F, 0, 0.8, -0.2, 0.2, g, g + 0.95); }
  postFence(cb, fs(12.6, -13), fs(12.6, -4), 1.2, '#6a5a44', 2.5);
  // the shops' raised pavement railing (front a (-344, 150.3) -> b (-352.6, 163.8), out (0.843, 0.537))
  { const o = 2.2, a: P = [-344 + 0.843 * o - 0.537 * -1, 150.3 + 0.537 * o + 0.843 * -1], b: P = [-352.6 + 0.843 * o, 163.8 + 0.537 * o];
    const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), steel = paintMat('#b9bcbe', 0.4, 0.6);
    for (let q = 0; q <= L; q += 2.0) cb.box(steel, F, q - 0.03, q + 0.03, -0.03, 0.03, g, g + 1.1);
    for (const y of [0.1, 1.05]) cb.box(steel, F, 0, L, -0.025, 0.025, g + y, g + y + 0.05);
    for (let q = 0.12; q < L; q += 0.12) cb.box(steel, F, q, q + 0.015, -0.01, 0.01, g + 0.1, g + 1.05);
    cb.solid(F, 0, L, -0.05, 0.05, g, g + 1.1); }
  // the white single-storey building on Rua das Marinhas, its blank side to the street
  { const m = rel([-899.2, -181.5], 345), { F, L } = lineFrame(m(-6, -6.9), m(8.6, -6.9)), g = cb.ground(m(1, -6.9)), w = mats.weathered('#f1f0eb');
    cb.box(w, F, 0, L, -3.1, 3.1, g - 0.3, g + 4.0); cb.solid(F, 0, L, -3.1, 3.1, g, g + 4.0);
    cb.box(paintMat('#f4f4f1', 0.7, 0), F, -0.3, L + 0.3, -3.4, 3.4, g + 4.0, g + 4.4); }
}

const mod: RefModule = { name: 'audit-walls', ids: [], build };
export default mod;

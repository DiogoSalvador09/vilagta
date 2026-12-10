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
import { lineFrame, gardenWall } from './en125Kit';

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
  // the billboard on the sand lot at the end of Av. Eng. Sebastião Ramirez (round 48, pano (256.3, 723.3) looking 162;
  // round 13 had seen its back from the east as a bare steel frame): ~6 x 3 m on two legs, a supermarket advert (drawn
  // generic)
  board(cb, rel([256.3, 723.3], 162)(18, 4.5), 162, 6.0, 3.0, 3.4, textTex(600, 300, (x) => { x.fillStyle = '#1f5fb8'; x.fillRect(0, 0, 600, 300); x.fillStyle = '#e8a03a'; x.fillRect(0, 0, 600, 12); x.fillRect(0, 288, 600, 12); x.fillStyle = '#d83a2a'; x.fillRect(24, 40, 260, 54); x.fillRect(24, 104, 260, 54); x.fillStyle = '#ffffff'; x.font = 'bold 38px Arial'; x.fillText('QUALIDADE', 34, 80); x.fillText('EM GRANDE', 34, 144); x.font = 'bold 32px Arial'; x.fillText('A PREÇOS', 30, 206); x.fillText('PEQUENOS', 30, 246); }));
  // round 55 (pano (-408.9, -399.2) looking 257, data/sv-look r55_1): the ~6 x 3 m billboard on the plaza corner of Rua
  // Dr. José de Campos Coroa, white with a blue "advertise here" line and a green arrow (phone and agency left off),
  // turned toward the junction on two grey legs
  board(cb, rel([-408.9, -399.2], 257)(11, -6.5), 262, 6.0, 2.6, 2.2, textTex(600, 260, (x) => { x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, 600, 260); x.fillStyle = '#2a8ac8'; x.font = 'bold 62px Arial'; x.fillText('ANUNCIE AQUI', 110, 100); x.fillStyle = '#6ab83a'; x.fillRect(40, 130, 50, 14); x.beginPath(); x.moveTo(84, 112); x.lineTo(110, 137); x.lineTo(84, 162); x.fill(); x.fillStyle = '#2a8ac8'; x.fillRect(150, 150, 300, 60); }));
  const c = rel([-395.8, -409.7], 320);
  board(cb, c(25, 0), 320, 6.0, 3.0, 1.6, textTex(600, 300, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 600, 300); x.fillStyle = '#c8302a'; x.fillRect(0, 0, 360, 300); x.fillStyle = '#2f8a4a'; x.fillRect(360, 0, 240, 300); x.fillStyle = '#ffffff'; x.font = 'bold 54px Arial'; x.fillText('VOTE', 30, 120); }));
}

// The condominium courtyard off Rua Jornal do Algarve (audit round 39, pano (177.5, 502.7) looking 255): not a sand lot
// but a podium deck ~2.7 m high over the underground garage, filling the space between the blocks; along the street its
// wall of grey speckled render: letterboxes, the transformer room's steel doors with a louvred door, a white bay, the
// ramp down to a white sectional garage door between white walls, grey stone panels with meter boxes; a white railing
// round the deck's edge.
function podium(cb: CB) {
  const a = rel([177.5, 502.7], 255), H = 2.7;
  const g = cb.ground(a(9, 0)), grey = paintMat('#9c9890', 0.95, 0), white = paintMat('#f2f1ec', 0.85, 0), steel = paintMat('#a9acae', 0.5, 0.5);
  // the deck: two slabs either side of the ramp, paved on top
  for (const [r0, r1] of [[-18, 0.4], [6.2, 16]] as [number, number][]) {
    const c = a(26, (r0 + r1) / 2), m = new THREE.Mesh(new THREE.BoxGeometry(r1 - r0, H, 36), grey); m.position.set(c[0], g + H / 2, c[1]); m.rotation.y = -255 * Math.PI / 180; cb.extras.push(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(r1 - r0, 0.06, 36), paintMat('#d9d4c8', 0.9, 0)); top.position.set(c[0], g + H + 0.03, c[1]); top.rotation.y = m.rotation.y; cb.extras.push(top);
  }
  // the deck carries on over the garage behind the ramp's door
  { const c = a(32, 3.3), m = new THREE.Mesh(new THREE.BoxGeometry(5.8, H, 24), grey); m.position.set(c[0], g + H / 2, c[1]); m.rotation.y = -255 * Math.PI / 180; cb.extras.push(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 24), paintMat('#d9d4c8', 0.9, 0)); top.position.set(c[0], g + H + 0.03, c[1]); top.rotation.y = m.rotation.y; cb.extras.push(top);
    const { F, L } = lineFrame(a(20, 0.4), a(20, 6.2)); cb.solid(F, 0, L, -24, 0, g, g + H); }
  // the street wall's details (a thin skin on the deck's front at fwd 8)
  const skin = (r0: number, r1: number, y0: number, y1: number, m: THREE.Material, d = 0.04) => { const c = a(8 - d / 2 - 0.03, (r0 + r1) / 2), k = new THREE.Mesh(new THREE.BoxGeometry(r1 - r0, y1 - y0, d), m); k.position.set(c[0], g + y0 + (y1 - y0) / 2, c[1]); k.rotation.y = -255 * Math.PI / 180; cb.extras.push(k); };
  skin(-18, -14.5, 0.6, 1.7, paintMat('#d9dbdc', 0.5, 0.2));
  skin(-12.5, -10.5, 0.1, 2.3, steel); skin(-9.5, -7.5, 0.1, 2.3, steel); for (let y = 0.2; y < 1.4; y += 0.12) skin(-9.4, -7.6, y, y + 0.05, paintMat('#6f7274', 0.5, 0.4), 0.06);
  skin(-7, 0.4, 0, H, white, 0.05);
  skin(6.2, 9.5, 0, H, white, 0.05); skin(9.5, 16, 0, H, paintMat('#8a8a86', 0.9, 0), 0.05); skin(11.5, 12.1, 0.8, 1.9, white, 0.07);
  // the ramp's side walls and the garage door at its foot, set back
  for (const r of [0.6, 6.0]) { const c = a(8.8, r), k = new THREE.Mesh(new THREE.BoxGeometry(0.25, H, 1.6), white); k.position.set(c[0], g + H / 2, c[1]); k.rotation.y = -255 * Math.PI / 180; cb.extras.push(k); }
  // (the 2024 LiDAR ground already rises to the deck's level, so the ramp can't go down: its sectional door closes it
  // ~1.5 m in from the street)
  { const c = a(9.6, 3.3), k = new THREE.Mesh(new THREE.BoxGeometry(5.6, H, 0.1), paintMat('#ecebe6', 0.6, 0.1)); k.position.set(c[0], g + H / 2, c[1]); k.rotation.y = -255 * Math.PI / 180; cb.extras.push(k); }
  // colliders: the two deck blocks
  for (const [r0, r1] of [[-18, 0.4], [6.2, 16]] as [number, number][]) { const { F, L } = lineFrame(a(8, r0), a(8, r1)); cb.solid(F, 0, L, -36, 0, g, g + H); }   // n points back to the street: the deck is on -o
  // the railing round the deck's front
  for (const [r0, r1] of [[-18, 0.4], [6.2, 16]] as [number, number][]) { const c = a(8.3, (r0 + r1) / 2), k = new THREE.Mesh(new THREE.BoxGeometry(r1 - r0, 0.05, 0.05), white); k.position.set(c[0], g + H + 1.0, c[1]); k.rotation.y = -255 * Math.PI / 180; cb.extras.push(k);
    for (let q = r0; q <= r1; q += 1.2) { const p = a(8.3, q), b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.04), white); b.position.set(p[0], g + H + 0.5, p[1]); cb.extras.push(b); } }
}

// The António Aleixo school yard on Rua Padre Jorge Leiria (audit round 39, pano (69.5, 750.7) looking 74; also r17_17):
// a ~2 m green weld-mesh fence with a double gate ~6 m out along the pavement, and on its left the low orange wall
// painted with flowers in front of the school's mural (the yard behind is sand under eucalyptus: roadFixes.ts).
function aleixoYard(cb: CB) {
  const a = rel([69.5, 750.7], 74), green = paintMat('#2f6a3a', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  const { F, L } = lineFrame(a(6, -4), a(6, 24)), g = cb.ground(a(6, 8));
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 2.0);
  for (const y of [0.05, 0.9, 1.95]) cb.box(green, F, 0, L, -0.015, 0.015, g + y, g + y + 0.04);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 2.0); cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.0);
  const w = lineFrame(a(6.6, -10), a(6.6, -4.3)), gw = cb.ground(a(6.6, -7));
  cb.box(paintMat('#e8823e', 0.85, 0), w.F, 0, w.L, -0.15, 0.15, gw, gw + 1.9); cb.solid(w.F, 0, w.L, -0.15, 0.15, gw, gw + 1.9);
  for (const q of [1.2, 3.6]) cb.box(paintMat('#c8302a', 0.8, 0), w.F, q - 0.4, q + 0.4, 0.15, 0.17, gw + 0.9, gw + 1.5);
}

// The fenced lot on Av. das Comunidades Portuguesas by the pines (audit round 41, pano (-644.9, 678.1) looking 69): a
// ~1.8 m green weld-mesh fence on posts along the back of the far pavement ~13 m out, across the whole view, a gate at
// its right end; dry ground and a stand of tall pines behind.
function comunidadesFence(cb: CB) {
  const a = rel([-644.9, 678.1], 69), green = paintMat('#2f6a3a', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  const { F, L } = lineFrame(a(13, -22), a(13, 16)), g = Math.min(cb.ground(a(13, -22)), cb.ground(a(13, 16)));
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 1.8);
  for (const y of [0.05, 1.76]) cb.box(green, F, 0, L, -0.015, 0.015, g + y, g + y + 0.04);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 1.8); cb.solid(F, 0, L, -0.05, 0.05, g, g + 1.8);
  for (const q of [L - 5, L - 1]) cb.box(green, F, q - 0.06, q + 0.06, -0.06, 0.06, g, g + 2.0);
}

// The Associação Cultural's lot on Av. Fernando Salgueiro Maia (audit round 46, pano (-1341.3, 342.4) looking 343): a
// low cream kerb wall along the pavement ~10 m out, a ~2.4 m chain-link fence on posts behind it, a yellow-and-green
// sponsor banner (~4.8 x 2.4 m) tied to the fence on the left (drawn generic), hedges inside.
function culturaLot(cb: CB) {
  const a = rel([-1341.3, 342.4], 343), { F, L } = lineFrame(a(10.5, -4), a(10.5, 26)), g = cb.ground(a(10.5, 10));
  cb.box(paintMat('#ece6d6', 0.85, 0), F, 0, L, -0.2, 0.2, g, g + 0.4); cb.solid(F, 0, L, -0.2, 0.2, g, g + 0.4);
  const post = paintMat('#8a8e90', 0.5, 0.5), mesh = new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.22, roughness: 0.6, side: THREE.DoubleSide });
  for (let q = 0; q <= L; q += 3) cb.box(post, F, q - 0.03, q + 0.03, 0.4, 0.46, g, g + 2.8);
  cb.box(mesh, F, 0, L, 0.42, 0.44, g + 0.4, g + 2.8); cb.solid(F, 0, L, 0.35, 0.5, g, g + 2.8);
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshStandardMaterial({ map: textTex(480, 240, (x) => { x.fillStyle = '#e8d84a'; x.fillRect(0, 0, 480, 240); x.fillStyle = '#c8302a'; x.font = 'bold 44px Arial'; x.fillText('Apoia', 30, 70); x.fillStyle = '#2f6a3a'; x.fillRect(0, 170, 480, 70); x.fillStyle = '#f4f4f1'; x.font = 'bold 34px Arial'; x.fillText('A CULTURA', 140, 218); }), roughness: 0.7, side: THREE.DoubleSide }));
  const c = a(10.35, 1.0), hd = 343 * Math.PI / 180; ban.position.set(c[0], g + 1.85, c[1]); ban.rotation.y = Math.atan2(-Math.sin(hd), Math.cos(hd)); cb.extras.push(ban);
  // (its hedges are the clumps in b_audit_r12; a box here stood on the pavement side of the fence, 10 Dec)
}

// Oleander shrubs on the planted traffic island of Av. das Comunidades Portuguesas (audit round 47, pano (-776.6, 330)
// looking 81): a row of waist-high bushes, white and pink flowers, along the island 2-6 m out (the game had bare earth).
function oleanders(cb: CB) {
  const a = rel([-776.6, 330], 81), leaf = paintMat('#3f6a3a', 0.9, 0), pink = paintMat('#f0a0b8', 0.8, 0), white = paintMat('#f4f4f1', 0.8, 0);
  const geo = new THREE.SphereGeometry(0.6, 10, 8);
  for (let k = 0; k < 9; k++) { const p = a(3.4 + (k % 3) * 0.9, -7.5 + k * 1.9), g = cb.ground(p), sc = 0.8 + ((k * 7) % 5) * 0.1;
    const m = new THREE.Mesh(geo, leaf); m.position.set(p[0], g + 0.55 * sc, p[1]); m.scale.set(sc * 1.1, sc, sc * 1.1); m.castShadow = true; cb.extras.push(m);
    for (let j = 0; j < 4; j++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), (k + j) % 2 ? pink : white); f.position.set(p[0] + Math.cos(j * 1.7) * 0.5 * sc, g + 0.8 * sc + (j % 2) * 0.15, p[1] + Math.sin(j * 1.7) * 0.5 * sc); cb.extras.push(f); } }
}

// the dark-green weld-mesh fence on a low stone kerb along the back of the parking strip on Rua Combatentes da Grande
// Guerra, the pines and the water tank's slope behind (round 48, pano (-594, 326.2) looking 166)
function combatentesFence(cb: CB) {
  const a = rel([-594, 326.2], 166), green = paintMat('#2f5a3a', 0.5, 0.4), { F, L } = lineFrame(a(11.6, -14), a(11.6, 14)), g = Math.min(cb.ground(a(11.6, -14)), cb.ground(a(11.6, 14)));
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f5a3a', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  cb.box(paintMat('#b8ad98', 0.9, 0), F, 0, L, -0.15, 0.15, g, g + 0.3);
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 2.0);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.3, g + 2.0); cb.box(green, F, 0, L, -0.015, 0.015, g + 1.96, g + 2.0); cb.solid(F, 0, L, -0.1, 0.1, g, g + 2.0);
}

// The bus shelter on Rua Francisco Sá Carneiro's west pavement (round 50, pano (-427.1, 247.9) looking 256; no OSM
// stop): glass back and ends on grey steel posts, a dark flat roof, a perch bench, the open side to the road.
function saCarneiroShelter(cb: CB) {
  const t: P = [0.235, 0.972], c: P = [-434.4, 247.4], a: P = [c[0] - t[0] * 1.9, c[1] - t[1] * 1.9], b: P = [c[0] + t[0] * 1.9, c[1] + t[1] * 1.9];
  const { F, L } = lineFrame(a, b), g = cb.ground(c), steel = paintMat('#5a5e62', 0.5, 0.5), glass = new THREE.MeshStandardMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide });
  for (const q of [0, L]) for (const o of [-0.7, 0.7]) cb.box(steel, F, q - 0.04, q + 0.04, o - 0.04, o + 0.04, g, g + 2.4);
  cb.box(paintMat('#3a3c3e', 0.6, 0.3), F, -0.15, L + 0.15, -0.9, 0.9, g + 2.4, g + 2.5);
  cb.box(glass, F, 0, L, -0.72, -0.68, g + 0.1, g + 2.35); for (const q of [0, L]) cb.box(glass, F, q - 0.02, q + 0.02, -0.7, 0.4, g + 0.1, g + 2.35);
  cb.box(steel, F, 1.0, 2.8, -0.55, -0.35, g + 0.6, g + 0.66); cb.solid(F, 0, L, -0.75, -0.65, g, g + 2.4);
}

// round 51: the municipal billboard on the sand verge of Estrada da Mata in front of the pines (pano (-537.4, 988.8)
// looking 191; ~4.2 x 3.1 m on two posts, a sea-safety campaign: drawn generic), and the ~1.3 m green weld-mesh fence
// along the back of the pavement in front of the scrub lot on Av. Fernando Salgueiro Maia (pano (-1164.5, 292.4) looking
// 345, ~7 m out)
function round51(cb: CB) {
  board(cb, rel([-537.4, 988.8], 191)(13, -0.6), 191, 4.2, 3.1, 1.6, textTex(420, 310, (x) => { x.fillStyle = '#1f2c4a'; x.fillRect(0, 0, 420, 310); x.fillStyle = '#9ab8c8'; x.fillRect(200, 0, 220, 310); x.fillStyle = '#ffffff'; x.font = 'bold 30px Arial'; x.fillText('SE O MAR', 16, 50); x.fillText('METE RESPEITO', 16, 86); x.fillStyle = '#5a4a3a'; x.fillRect(290, 120, 30, 140); x.fillRect(325, 130, 24, 130); }));
  const a = rel([-1164.5, 292.4], 345), green = paintMat('#2f6a3a', 0.5, 0.4), { F, L } = lineFrame(a(7, -16), a(7, 14)), g = Math.min(cb.ground(a(7, -16)), cb.ground(a(7, 14)));
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 1.3);
  cb.box(green, F, 0, L, -0.015, 0.015, g + 1.26, g + 1.3); cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 1.3); cb.solid(F, 0, L, -0.05, 0.05, g, g + 1.3);
}

// the Rotunda da Mata's island (rounds 49 / 52): oleanders and lentisk along its rim, gravel inside
function mataIsland(cb: CB) {
  // round 54: fewer, lower, irregular shrubs on the far half only (round 49's ring read as a lawn of green domes)
  const leaf = paintMat('#5a7a4a', 0.95, 0), geo = new THREE.IcosahedronGeometry(0.6, 0);
  for (let k = 0; k < 9; k++) { const a = Math.PI * 0.15 + k / 9 * Math.PI * 1.1, rr = 11.5 + (k % 3) * 0.7, p: P = [-524.3 + Math.cos(a) * rr, 982.2 + Math.sin(a) * rr], g = cb.ground(p), sc = 0.7 + ((k * 5) % 4) * 0.12;
    for (const [dx, dz, s2] of [[0, 0, 1], [0.5, 0.3, 0.7], [-0.4, 0.4, 0.6]] as [number, number, number][]) { const m = new THREE.Mesh(geo, leaf); m.position.set(p[0] + dx, g + 0.45 * sc * s2, p[1] + dz); m.scale.set(sc * s2 * 1.1, sc * s2 * 0.8, sc * s2); m.rotation.y = k + dx; m.castShadow = true; cb.extras.push(m); } }
}

// the hoarding across the vacant lot on Rua do Movimento das Forças Armadas (round 53, pano (179.1, 681.8) looking 166):
// white corrugated sheets ~2.6 m on posts along the pavement ~7 m out, sprayed with graffiti, from the left of the view to
// the derelict warehouse's wall
function mfaHoarding(cb: CB) {
  const a = rel([179.1, 681.8], 166), { F, L } = lineFrame(a(7.2, -12), a(7.2, 1.0)), g = cb.ground(a(7.2, -5));
  const sheet = textTex(256, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#dcdedc' : '#eceeec'; x.fillRect(0, i * 8, 256, 8); }
    x.strokeStyle = '#3a6ab8'; x.lineWidth = 3; x.font = 'bold 22px Arial'; x.strokeText('VADO', 30, 40); x.strokeStyle = '#7a4aa8'; x.strokeText('ONDS', 150, 50); });
  sheet.wrapS = THREE.RepeatWrapping; sheet.repeat.set(Math.max(1, Math.round(L / 6)), 1);
  cb.box(new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), F, 0, L, -0.01, 0.01, g + 0.02, g + 2.6);
  for (let q = 0; q <= L; q += 3) cb.box(paintMat('#9a9e9c', 0.5, 0.5), F, q - 0.04, q + 0.04, 0.02, 0.1, g, g + 2.6);
  cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.6);
}

// the walled yard at the Playa roundabout (round 54, pano (-935.6, -112.9) looking 61): a ~2.2 m white wall with a tile
// coping and a red steel gate on the left, then a ~1.6 m wire fence on timber posts along the pavement, young trees behind
function playaYard(cb: CB) {
  const a = rel([-935.6, -112.9], 61);
  gardenWall(cb, a(9, -13), a(9, -4.2), { h: 2.2, c: '#f2f1ec', cap: '#c87050', t: 0.3, gaps: [[0.2, 3.0, '#c8402a']] });
  const post = paintMat('#7a6248', 0.9, 0), wire = paintMat('#8a8e90', 0.4, 0.6), { F, L } = lineFrame(a(9, -4.2), a(34, -5.2)), g = cb.ground(a(20, -4.7));
  for (let q = 0; q <= L; q += 3) cb.box(post, F, q - 0.05, q + 0.05, -0.05, 0.05, g, g + 1.6);
  for (const y of [0.4, 0.9, 1.5]) cb.box(wire, F, 0, L, -0.005, 0.005, g + y, g + y + 0.01);
  cb.box(new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.18, side: THREE.DoubleSide }), F, 0, L, -0.003, 0.003, g + 0.05, g + 1.5);
}

const mod: RefModule = { name: 'audit-r38', ids: [], build: (cb) => { build(cb); podium(cb); aleixoYard(cb); comunidadesFence(cb); culturaLot(cb); oleanders(cb); combatentesFence(cb); saCarneiroShelter(cb); round51(cb); mataIsland(cb); mfaHoarding(cb); playaYard(cb); } };
export default mod;

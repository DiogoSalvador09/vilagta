// The "DIANA, LDA." industrial unit on Rua Dâmaso Nascimento (700297471), from Google Street View at the real pano
// (-260.6, -503.2) looking 75 (2026-05, reference only; data/sv-look r27_8; random audit round 27, 9 Dec 2026). The
// game drew a grey wall with two tall arched windows. Street View: cream split-face block below, the top ~2.3 m clad
// in blue corrugated sheet carrying the name in dark blue capitals at its north end; blue pilaster strips; two rows of
// small dark windows; an open loading bay in the middle; in front, low white walls with blue vertical-bar railings
// and a white single-storey annex with a grey double steel door at the south end.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat, textTex } from './kit';
import { gardenWall, tilesAt, lineFrame } from './en125Kit';

const RING: P[] = [[-229.7, -535.5], [-221.8, -508.1], [-233.7, -504.7], [-247.6, -500.7], [-255.7, -528.6]];

function build(cb: CB) {
  const stripes = textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#4a7cba'; x.fillRect(0, i * 8, 64, 8); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  const dk = { c: '#5a5e62', w: 0.06 }, win = (s0: number, s1: number, y0: number, h: number): Opening => ({ kind: 'win', s: (s0 + s1) / 2, w: s1 - s0, y0, h, col: '#2c3136', fill: 'glass', cols: Math.max(1, Math.round((s1 - s0) / 0.9)), rows: 1, frame: dk });
  const h = house(cb, { a: [-255.7, -528.6], b: [-247.6, -500.7], ring: RING, eave: 7.8, wall: tilesAt('#e8e0cc', 0.3),
    bands: [{ y0: 5.5, y1: 7.8, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
    openings: [win(13.1, 14.3, 4.2, 0.7), win(16.6, 18.4, 4.2, 0.7), win(20.5, 22.3, 4.2, 0.7), win(22.9, 23.3, 4.2, 0.7), win(24.0, 25.8, 4.2, 0.7),
      win(13.1, 14.3, 1.3, 1.0), win(16.6, 18.4, 1.3, 1.0), win(24.0, 25.7, 1.3, 1.0),
      { kind: 'door2', s: 21.45, w: 3.9, y0: 0.05, h: 3.6, col: '#2a2c2e', fill: 'plain', frame: { c: '#3f6fae', w: 0.12 }, depth: 4 }] });
  for (const s of [15.5, 19.5, 23.4, 27.5, 31.7]) cb.box(paintMat('#3f6fae', 0.6, 0.2), h.F, s - 0.08, s + 0.08, 0, 0.03, h.g, h.g + 5.5);
  cb.plane(textTex(512, 72, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 72); x.fillStyle = '#1f3f8a'; x.font = 'bold 56px Arial'; x.fillText('DIANA, LDA.', 16, 56); }), h.F, 15.8, 0.06, h.g + 7.1, 5.0, 0.7);
  // the yard's low walls with blue bar railings, and the annex
  const F = h.F, out = (s: number, o: number): P => { const [x, z] = F.W(s, o); return [x, z]; };
  gardenWall(cb, out(12, 4.5), out(19.3, 4.5), { h: 1.0, c: '#f2f1ec', rail: 1.9, railC: '#3a5aa8' });
  gardenWall(cb, out(23.7, 4.5), out(26.2, 4.5), { h: 1.0, c: '#f2f1ec', rail: 1.9, railC: '#3a5aa8' });
  cb.box(mats.plaster('#f2f1ec'), F, 26.3, 31.0, 0.2, 3.7, h.g, h.g + 3.0); cb.solid(F, 26.3, 31.0, 0.2, 3.7, h.g, h.g + 3.0);
  cb.box(paintMat('#8a8e90', 0.6, 0.2), F, 26.25, 31.05, 0.15, 3.75, h.g + 3.0, h.g + 3.15);
  cb.box(paintMat('#a9acae', 0.5, 0.4), F, 28.3, 30.0, 3.7, 3.73, h.g + 0.05, h.g + 2.3);
}

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function salgueiro(cb: CB) {
  const ring: P[] = [[-1525.5, 364.6], [-1536, 339.8], [-1527.9, 336.5], [-1526.4, 336], [-1516.1, 360.5]];
  const h = house(cb, { a: [-1525.5, 364.6], b: [-1516.1, 360.5], ring, eave: 8.4, wall: mats.plaster('#f2f1ec'), plinth: { y: 0.3, c: '#d9d7d0' },
    openings: [{ kind: 'french', s: 6.4, w: 7.4, y0: 0.1, h: 6.2, col: '#5a6068', fill: 'glass', cols: 6, rows: 4, frame: { c: '#9a9ea2', w: 0.08 } }] });
  void h;
  const r = rel([-1519.1, 389.2], 345), steel = paintMat('#8a8e90', 0.5, 0.5), timber = paintMat('#a88a5a', 0.9, 0);
  const pole = (p: P, rad: number, ht: number, m: THREE.Material) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, ht, 10), m); k.position.set(p[0], cb.ground(p) + ht / 2, p[1]); k.castShadow = true; cb.extras.push(k); };
  const face = (p: P, y: number, w: number, hh: number, tex: THREE.Texture) => { const a = 345 * Math.PI / 180, m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    m.position.set(p[0], cb.ground(p) + y, p[1]); m.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); cb.extras.push(m); };
  // the billboard
  pole(r(20, 4.8), 0.12, 11.5, steel);
  face(r(19.85, 4.8), 9.0, 3.0, 5.0, textTex(192, 320, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 192, 320); x.fillStyle = '#2a2c30'; x.font = 'bold 22px Arial'; x.fillText('VENDE-SE', 30, 120); x.font = '16px Arial'; x.fillText('281 000 000', 40, 160); }));
  // the lot: tall timber poles, a wire fence, the low white wall in front
  for (const lr of [7, 9.2, 11.5, 13.8]) pole(r(24, lr), 0.09, 8.0, timber);
  { const [a, b] = [r(18, 0.6), r(18, 9.5)], { F, L } = lineFrame(a, b), g = cb.ground(a); for (let s = 0; s <= L; s += 2.2) cb.box(timber, F, s - 0.05, s + 0.05, -0.05, 0.05, g, g + 1.9);
    cb.box(new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.2, side: THREE.DoubleSide }), F, 0, L, -0.004, 0.004, g + 0.05, g + 1.9); }
  gardenWall(cb, r(13.6, 0.6), r(13.6, 6.0), { h: 1.0, c: '#f2f1ec', t: 0.25 });
  // the drive-thru pylon at the car park
  pole(r(19.8, -7.0), 0.22, 11.0, paintMat('#c9ccce', 0.5, 0.4));
  face(r(19.6, -7.0), 10.2, 2.2, 1.4, textTex(256, 160, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#d62a20'; x.beginPath(); x.ellipse(128, 80, 118, 70, 0, 0, 7); x.fill(); }));
  face(r(19.6, -7.0), 8.9, 2.4, 0.8, textTex(256, 80, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#d62a20'; x.font = 'bold 34px Arial'; x.fillText('DRIVE THRU', 20, 54); }));
}

// 700152250, the next unit north on Rua Dâmaso Nascimento (audit round 36, pano (-260.6, -503.2) looking 255; s from
// the north): the same split-face block under blue cladding (a solar-energy firm's name at its south end), blue
// pilasters, the tall brown roller door of "Néné" towing with its white sign above, a small barred window; in front a
// white rendered wall and the blue gate (solid lower half, bars above) between white piers.
function nene(cb: CB) {
  const ring: P[] = [[-270.7, -494.4], [-283.7, -490.7], [-291.4, -518.3], [-278.6, -522]];
  const stripes = textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#4a7cba'; x.fillRect(0, i * 8, 64, 8); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  const dk = { c: '#5a5e62', w: 0.06 };
  const h = house(cb, { a: [-270.7, -494.4], b: [-278.6, -522], ring, eave: 8.0, wall: tilesAt('#e8e0cc', 0.3),
    bands: [{ y0: 6.3, y1: 8.0, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
    openings: [{ kind: 'door2', s: 4.8, w: 3.6, y0: 0.05, h: 4.3, col: '#5a4434', fill: 'panels', frame: { c: '#3a2c24', w: 0.08 } },
      { kind: 'win', s: 4.8, w: 2.2, y0: 4.9, h: 0.5, col: '#2c3136', fill: 'glass', cols: 3, rows: 1, frame: dk },
      { kind: 'win', s: 0.8, w: 0.7, y0: 1.1, h: 0.6, col: '#2c3136', fill: 'bars', frame: dk },
      { kind: 'door2', s: 16.2, w: 2.2, y0: 0.05, h: 4.0, col: '#5a4434', fill: 'panels', frame: { c: '#3a2c24', w: 0.08 } }] });
  for (const q of [2.7, 6.9, 15.0, 19.5, 24.0]) cb.box(paintMat('#3f6fae', 0.6, 0.2), h.F, q - 0.08, q + 0.08, 0, 0.03, h.g, h.g + 6.3);
  cb.plane(textTex(512, 96, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1f3f8a'; x.font = 'bold italic 54px Arial'; x.fillText('NÉNÉ', 20, 64); x.fillStyle = '#c82a2a'; x.font = 'bold 30px Arial'; x.fillText('281 511 470', 260, 58); }), h.F, 4.8, 0.05, h.g + 4.5, 4.0, 0.75);
  cb.plane(textTex(512, 64, (x) => { x.clearRect(0, 0, 512, 64); x.fillStyle = '#f4f4f1'; x.font = 'bold 44px Arial'; x.fillText('ENERGIA SOLAR', 10, 48); }), h.F, 22.0, 0.08, h.g + 7.4, 5.0, 0.6, { transparent: true });
  const F = h.F, out = (q: number, o: number): P => { const [x, z] = F.W(q, o); return [x, z]; }, O = 5.0;
  gardenWall(cb, out(-6, O), out(-1.6, O), { h: 1.3, c: '#f2f1ec', t: 0.3 });
  gardenWall(cb, out(9.6, O), out(16, O), { h: 1.3, c: '#f2f1ec', t: 0.3 });
  { const { F: G, L } = lineFrame(out(-1.4, O), out(9.4, O)), g = cb.ground(out(4, O)), blue = paintMat('#2f5ab0', 0.5, 0.3);
    cb.box(blue, G, 0, L, -0.05, 0.05, g, g + 0.6); for (let q = 0.05; q < L; q += 0.16) cb.box(blue, G, q, q + 0.03, -0.02, 0.02, g + 0.6, g + 1.6);
    cb.box(blue, G, 0, L, -0.03, 0.03, g + 1.55, g + 1.6); cb.solid(G, 0, L, -0.06, 0.06, g, g + 1.6);
    for (const q of [-0.2, L + 0.2]) cb.box(mats.plaster('#f2f1ec'), G, q - 0.2, q + 0.2, -0.2, 0.2, g, g + 1.7); }
}

const mod: RefModule = { name: 'audit-r27', ids: [700297471, 375090641, 700152250], build: (cb) => { build(cb); salgueiro(cb); nene(cb); } };
export default mod;

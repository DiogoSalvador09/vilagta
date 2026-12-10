// Continente Modelo on the EN125 (x -1192 .. -1266, z 325 .. 395), from Google Street View looked up from the road
// (2026-05, reference only; data/sv-look cm-1, cm-2, f-243): a long glass curtain wall under a white flat canopy and a
// grey fascia, CONTINENTE in red letters on top, "modelo" in blue on the glass; at the south-west end a white panel
// carrying the big red C roundel, then the BAGGA (dark) and wells (cyan) panels. Two street fronts: the north-west one
// (the roundel's) and the north one (the letters'), both facing the EN125's red lane and pavement.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { panel, sign } from './en125Kit';

const RING: P[] = [[-1232.1, 331.6], [-1206.8, 325], [-1192, 378.8], [-1250.7, 394.8], [-1265.5, 341]];
const EAVE = 6.2;

/** The red C roundel on its white panel (drawn, not a photo). */
function roundelTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!;
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#d7262e'; x.beginPath(); x.arc(256, 256, 236, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#f4f4f2'; x.lineWidth = 34; x.beginPath(); x.arc(256, 256, 176, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#f4f4f2'; x.beginPath(); x.arc(256, 256, 108, 0.35 * Math.PI, 1.65 * Math.PI, false); x.lineTo(256, 256); x.fill();
  x.fillStyle = '#d7262e'; x.beginPath(); x.arc(256, 256, 58, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** The curtain wall from s0 to s1: glazing 1.6 m bays in aluminium, two tiers. */
const curtain = (s0: number, s1: number): Opening => ({ kind: 'french', s: (s0 + s1) / 2, w: s1 - s0, y0: 0.1, h: 4.3, col: '#c9ccce', fill: 'glass', cols: Math.max(1, Math.round((s1 - s0) / 1.6)), rows: 2, frame: { c: '#c9ccce', w: 0.08 }, depth: 2.3 });

function build(cb: CB) {
  const white = paintMat('#f2f2f0', 0.85, 0), fascia = paintMat('#d9dadb', 0.7, 0.1);
  // the north-west front (the volume), glass to s 20, then the roundel panel, BAGGA and wells
  const A = house(cb, { a: [-1232.1, 331.6], b: [-1265.5, 341], ring: RING, eave: EAVE, wall: mats.plaster('#f2f2f0'), openings: [curtain(0.3, 20)] });
  // the north front (glass the whole way)
  const B = house(cb, { a: [-1206.8, 325], b: [-1232.1, 331.6], ring: RING, eave: EAVE, wall: mats.plaster('#f2f2f0'), openings: [curtain(0.3, 25.8)], mass: false, roof: false });
  // the curtain wall reads light in Street View (sky and the shop inside), not near-black: a pale glass skin with its
  // aluminium mullions and transoms over the openings
  const alu = paintMat('#c9ccce', 0.45, 0.6), skin = new THREE.MeshStandardMaterial({ color: '#d8e6ee', roughness: 0.04, metalness: 0.75, transparent: true, opacity: 0.55 });   // round 52: reflective, see-through
  for (const [H, s0, s1] of [[A, 0.3, 20], [B, 0.3, 25.8]] as const) {
    cb.box(skin, H.F, s0, s1, -0.05, -0.01, H.g + 0.1, H.g + 4.4);
    // the shop seen through the glass: a dark interior with lit shelf rows and ceiling lights, ~2 m in
    cb.box(paintMat('#3a3f44', 0.9, 0), H.F, s0, s1, -2.2, -2.1, H.g, H.g + 4.4);
    for (let q = s0 + 1; q < s1 - 0.5; q += 2.4) cb.box(paintMat('#e8e2d0', 0.6, 0), H.F, q, q + 1.6, -2.09, -2.05, H.g + 0.3, H.g + 1.8);
    cb.box(paintMat('#f4f2e8', 0.4, 0), H.F, s0, s1, -2.1, -0.3, H.g + 4.2, H.g + 4.25);
    for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / Math.round((s1 - s0) / 1.6)) cb.box(alu, H.F, s - 0.04, s + 0.04, -0.02, 0.04, H.g + 0.1, H.g + 4.4);
    for (const y of [0.1, 2.3, 4.32]) cb.box(alu, H.F, s0, s1, -0.02, 0.04, H.g + y, H.g + y + 0.08);
  }
  for (const H of [A, B]) {
    cb.box(white, H.F, 0, H.L, 0, 2.6, H.g + 4.55, H.g + 4.8);          // the flat canopy
    cb.box(fascia, H.F, 0, H.L, 0, 0.12, H.g + 4.8, H.g + EAVE + 0.3);   // the grey fascia over it
  }
  // CONTINENTE on top (north front). The older photos' blue "modelo" plaques on the glass are gone in the 2026 Street View
  // (audit round 21), so none here.
  // free-standing red letters on the canopy's top (transparent between them), a thin grey rail behind
  cb.plane(panel('rgba(0,0,0,0)', [{ t: 'CONTINENTE', c: '#d7262e', s: 0.86, font: '900 {px}px Bahnschrift, Arial, sans-serif' }], 1024, 128), B.F, B.L * 0.5, 0.6, B.g + EAVE + 1.2, 13.0, 1.6, { transparent: true });
  cb.box(fascia, B.F, B.L * 0.5 - 6, B.L * 0.5 + 6, 0.5, 0.56, B.g + EAVE + 0.3, B.g + EAVE + 0.45);
  // the roundel panel (white, s 20 .. 27.5), the C on it
  cb.box(white, A.F, 20, 27.5, -0.02, 0.25, A.g, A.g + 4.55);
  cb.plane(roundelTex(), A.F, 23.75, 0.27, A.g + 2.4, 4.2, 4.2);
  // BAGGA and wells
  cb.box(paintMat('#2f2a28', 0.6, 0.1), A.F, 27.6, 31.0, -0.02, 0.2, A.g, A.g + 4.55);
  sign(cb, A.F, A.g, 29.3, 2.8, 2.6, 0.7, panel('#2f2a28', [{ t: 'B · A · G · G · A', c: '#e8e2d6', s: 0.5 }], 512, 128), 0.22);
  cb.box(paintMat('#46b6d2', 0.6, 0.1), A.F, 31.1, A.L, -0.02, 0.2, A.g, A.g + 4.55);
  sign(cb, A.F, A.g, (31.1 + A.L) / 2, 2.8, 2.6, 0.8, panel('#46b6d2', [{ t: 'wells', c: '#ffffff', s: 0.8, font: '700 {px}px Arial, sans-serif' }], 512, 160), 0.22);
  // the forecourt at the north-west corner (audit round 21, pano (-1213.6, 306) looking 164): a ~6 m red totem with the
  // roundel and a P sign, a bike rack, a raised planted island with a hedge edge, and the ~1.4 m grey concrete wall
  // running back along the car park ramp on the left
  const r = (f: number, l: number): P => { const h = 164 * Math.PI / 180; return [-1213.6 + Math.sin(h) * f + Math.cos(h) * l, 306 - Math.cos(h) * f + Math.sin(h) * l]; };
  const at = (p: P, y: number, w: number, d: number, hh: number, m: THREE.Material) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); k.position.set(p[0], cb.ground(p) + y + hh / 2, p[1]); k.rotation.y = -164 * Math.PI / 180; k.castShadow = true; cb.extras.push(k); };
  at(r(15, 4.2), 0, 0.9, 0.35, 6.0, paintMat('#d7262e', 0.6, 0.1));
  { const c = r(14.8, 4.2), m = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshStandardMaterial({ map: roundelTex(), roughness: 0.6 })); m.position.set(c[0], cb.ground(c) + 5.4, c[1]); m.rotation.y = -164 * Math.PI / 180; cb.extras.push(m); }
  at(r(14.82, 4.2), 3.6, 0.6, 0.02, 0.6, paintMat('#1f4fa8', 0.6, 0.1));
  for (let k = 0; k < 6; k++) at(r(14, 0.4 + k * 0.55), 0, 0.05, 0.7, 0.8, paintMat('#8a8e90', 0.4, 0.6));
  { const c = r(16.5, 10), m = new THREE.Mesh(new THREE.BoxGeometry(11, 0.45, 4), paintMat('#cfcbc2', 0.9, 0)); m.position.set(c[0], cb.ground(c) + 0.22, c[1]); m.rotation.y = -164 * Math.PI / 180; cb.extras.push(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.25, 3.6), paintMat('#7a9a3a', 0.95, 0)); top.position.set(c[0], cb.ground(c) + 0.5, c[1]); top.rotation.y = -164 * Math.PI / 180; cb.extras.push(top); }
  { const a = r(18.6, -15.6), b = r(19.8, -5.5), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), c: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 1.4, 0.3), paintMat('#cfcbc2', 0.9, 0)); m.position.set(c[0], cb.ground(c) + 0.7, c[1]); m.rotation.y = Math.atan2(-dz, dx); cb.extras.push(m); }
}

const mod: RefModule = { name: 'en125-continente', ids: [1293419514], build };
export default mod;

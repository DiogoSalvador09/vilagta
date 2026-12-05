// Rua Doutor Manuel d'Arriaga, west side (OSM 377956945, 377956946, 377956948), from Ricardo's photo folder (Street
// View 2026-05). Fronts on the east; s from the south end of each.
//  - 945 / 946: single-storey houses clad to the eaves in azulejos: green-and-olive patterned tiles (945 and the south
//    part of 946), then brown checker tiles; a pinkish-brown frieze under a clay-tile eave; a grey stone plinth; windows
//    with white roller shutters, white aluminium doors, one window boarded up with planks.
//  - 948: two storeys, cream; the ground floor faced in pale marble slabs, a balcony with a black rail along the whole
//    first floor under a projecting roof slab; roller-shuttered windows.
import * as THREE from 'three';
import { paintMat, textTex, tileMat } from './kit';
import type { CB, Fr } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function tex(draw: (x: CanvasRenderingContext2D) => void) {
  const t = textTex(128, 128, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** the green patterned tile: a cream ground, a dark green four-petal motif with olive corners (2 x 2 tiles) */
const greenAz = () => new THREE.MeshStandardMaterial({ roughness: 0.3, map: tex((x) => {
  x.fillStyle = '#ece6cf'; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const cx = c * 64 + 32, cy = r * 64 + 32;
    x.fillStyle = '#2f4a26';
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 13, 7, a, 0, 7); x.fill(); }
    x.fillStyle = '#7d7a35'; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill();
    for (const [dx, dy] of [[-32, -32], [32, -32], [-32, 32], [32, 32]]) {
      x.fillStyle = '#4c5a26'; x.beginPath(); x.arc(cx + dx, cy + dy, 14, 0, 7); x.fill();
      x.fillStyle = '#ece6cf'; x.beginPath(); x.arc(cx + dx, cy + dy, 4, 0, 7); x.fill();
    }
    x.strokeStyle = '#2f4a26'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 24, cy); x.lineTo(cx - 18, cy); x.moveTo(cx + 18, cy); x.lineTo(cx + 24, cy); x.moveTo(cx, cy - 24); x.lineTo(cx, cy - 18); x.moveTo(cx, cy + 18); x.lineTo(cx, cy + 24); x.stroke();
    x.strokeStyle = 'rgba(110,105,90,0.45)'; x.lineWidth = 1.5; x.strokeRect(c * 64, r * 64, 64, 64);
  }
}) });
/** the brown checker tile: small squares in two browns on cream */
const brownAz = () => new THREE.MeshStandardMaterial({ roughness: 0.3, map: tex((x) => {
  x.fillStyle = '#c9b88e'; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#5a4420' : '#8a7038'; x.fillRect(c * 16 + 2, r * 16 + 2, 12, 12); }
  x.strokeStyle = 'rgba(90,80,60,0.4)'; x.lineWidth = 1.5; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 128); x.moveTo(0, k * 32); x.lineTo(128, k * 32); x.stroke(); }
}) });

const EAVE = 3.5, FRIEZE = 2.95;

/** a clay-tile roof, ridge parallel to the street, D deep, rising `rise` */
function roof(cb: CB, F: Fr, L: number, g: number, D: number, rise: number) {
  const m = (tileMat('#b86a48') as THREE.MeshStandardMaterial).clone(); m.side = THREE.DoubleSide; cb.b.setUV(m, 1, true);
  const pos: number[] = [], uv: number[] = [];
  const P3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, g + y, z]; };
  const ov = 0.3, sl = Math.hypot(D / 2 + ov, rise);
  for (const [o0, o1] of [[ov, -D / 2], [-D - ov, -D / 2]]) {
    const q = [P3(0, o0, EAVE - 0.15), P3(L, o0, EAVE - 0.15), P3(L, o1, EAVE + rise), P3(0, o1, EAVE + rise)];
    const u = [[0, 0], [L / 1.6, 0], [L / 1.6, sl / 1.6], [0, sl / 1.6]];
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); uv.push(...u[i]); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  cb.b.add(m, geo);
  // the gable ends, white
  const wp = paintMat('#efede6', 0.9, 0);
  for (const s of [0, L]) {
    const pts = [P3(s, 0, EAVE), P3(s, -D, EAVE), P3(s, -D / 2, EAVE + rise)];
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); gg.computeVertexNormals();
    cb.b.add(new THREE.MeshStandardMaterial({ color: '#efede6', roughness: 0.9, side: THREE.DoubleSide }), gg); void wp;
  }
}

function build(cb: CB) {
  const green = greenAz(), brown = brownAz(), frieze = '#b58a74';
  const shut = (s: number, w: number) => ({ kind: 'win' as const, s, w, y0: 0.85, h: 1.35, col: '#f1f0ec', fill: 'alu' as const, shutter: 0.95, frame: { c: '#7d7f80', w: 0.07 } });
  const door = (s: number) => ({ kind: 'door' as const, s, w: 0.95, y0: 0, h: 2.2, col: '#e9e9e6', fill: 'glass' as const, frame: { c: '#7d7f80', w: 0.07 } });
  // 945: the green-tiled house
  const h5 = house(cb, {
    a: [-435.5, -53.1], b: [-437.5, -61.3], ring: [[-443.5, -51.2], [-445.4, -59.3], [-444.8, -59.5], [-437.5, -61.3], [-435.5, -53.1]],
    eave: EAVE, wall: green, wallUV: 0.3, plinth: { y: 0.45, c: '#7b7f82' }, roof: false,
    bands: [{ y0: FRIEZE, y1: EAVE, c: frieze, p: 0.02 }],
    openings: [shut(1.2, 1.1), door(2.9), shut(5.0, 1.8),
      { kind: 'win', s: 7.4, w: 1.2, y0: 0.7, h: 1.6, col: '#8a5a32', fill: 'panels', frame: { c: '#7d7f80', w: 0.07 } }],
  });
  roof(cb, h5.F, h5.L, h5.g, 8.0, 1.5);
  // 946: green tiles for the first 2.2 m, then the brown checker house
  const h6 = house(cb, {
    a: [-437.5, -61.3], b: [-440.3, -72.7], ring: [[-444.8, -59.5], [-447.7, -70.9], [-440.3, -72.7], [-437.5, -61.3]],
    eave: EAVE, wall: brown, wallUV: 0.3, plinth: { y: 0.45, c: '#7b7f82' }, roof: false,
    bands: [{ y0: FRIEZE, y1: EAVE, c: frieze, p: 0.02 }, { y0: 0.45, y1: FRIEZE, s0: 0, s1: 2.3, c: '#ece6cf', mat: green }],
    openings: [door(3.4), shut(5.6, 1.0), door(8.2), shut(10.2, 0.9)],
  });
  cb.b.setUV(green, 0.3);
  roof(cb, h6.F, h6.L, h6.g, 7.4, 1.4);
  // the breeze-block vent in the brown frieze
  cb.box(paintMat('#e9e6df', 0.9, 0), h6.F, 2.8, 3.6, 0.0, 0.04, h6.g + FRIEZE + 0.05, h6.g + EAVE - 0.05);
  // 948: cream, marble ground floor, the long balcony
  const marble = mats.stone('#cfc8b8');
  const h8 = house(cb, {
    a: [-440.3, -72.7], b: [-442.7, -82.4], ring: [[-447.7, -70.9], [-448.1, -72.6], [-451.2, -71.8], [-452.3, -76.2], [-446.9, -77.5], [-447.8, -81.2], [-446.5, -81.5], [-442.7, -82.4], [-440.3, -72.7]],
    eave: 6.2, parapet: 6.5, wall: mats.plaster('#ece2cc'), plinth: { y: 0.5, c: '#8b8e90' }, cornice: '#ece2cc',
    base: { y: 2.9, m: marble, uv: 1.0 },
    openings: [shut(1.4, 1.1), door(3.2), shut(5.6, 1.3), { ...door(8.6), w: 1.2 },
      ...[1.6, 4.6, 7.9].map((s) => ({ kind: 'win' as const, s, w: 1.3, y0: 3.7, h: 1.5, col: '#f1f0ec', fill: 'alu' as const, shutter: 0.7, frame: { c: '#ece2cc', w: 0.06 } }))],
    balconies: [{ s0: 0.3, s1: 9.6, y: 3.0, d: 0.8, front: '#2c2c2b', rail: '#2c2c2b', edge: '#e4dccb', solid: 0.25 }],
  });
  cb.box(paintMat('#e9e1cf', 0.9, 0), h8.F, -0.1, h8.L + 0.1, 0, 0.7, h8.g + 6.2, h8.g + 6.45);
}

const mod: RefModule = { name: 'arriaga-azulejos', ids: [377956945, 377956946, 377956948], build };
export default mod;

// The fenced lot at the corner of Rua 25 de Abril and Rua da Princesa (OSM 287860078 Nº 3, 287860079 Nº 1, 285879834
// Princesa 14, 287860077 Princesa 16, 285870788 República 59), Rua Jornal do Algarve 23 (287860104, with the pieces in
// its recesses 293322034 / 293322035 / 293322036),
// Rua Dr. José Guimarães 32 (281803682), the Infante D. Henrique prédios w376083411 / w376083412 and Rua Almirante
// Cândido dos Reis 26 (291739060), from Diogo's photos (Street View 2026-05 / 2024-09), on the align.json fronts.
//  - The lot: the houses are gone; white corrugated metal hoarding on posts runs along both streets, trees inside.
//  - Jornal do Algarve 23, east front (s from the south): a tall white block: on the ground floor an arcade of round
//    arches and a big round opening; blue-railed balconies and arched windows above.
//  - José Guimarães 32: white over dark marble under a blue cornice and a scalloped crest: the glazed white door "32"
//    and a roller window on the side street; roller windows and a white door along the main front.
//  - w376083411, east front (s from the south): a cream three-storey block with yellow lines: the glazed entrance under
//    a grey mosaic column, roller windows, railed balconies.
//  - w376083412, west front (s from the north): a white single storey under a stepped panelled parapet: the wide plank
//    double door.
//  - Cândido 26, west front (s from the north): white over marble, two storeys: the door, a window; a railed balcony.
import * as THREE from 'three';
import { Fr, type P, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the fenced lot ----
  const corr = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide, map: rep(textTex(16, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 8); g.addColorStop(0, '#f4f4f2'); g.addColorStop(0.5, '#c9cbcc'); g.addColorStop(1, '#f4f4f2'); x.fillStyle = g; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 16, 8); })) });
  cb.b.setUV(corr, 1.0);
  const post = paintMat('#a9adb0', 0.5, 0.5);
  const hoarding = (pts: P[]) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const F = Fr.on(pts[i], pts[i + 1]), L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), g = cb.ground(pts[i]);
      cb.box(corr, F, 0, L, -0.03, 0.03, g, g + 2.2);
      for (let s = 0; s <= L + 0.01; s += 2.4) cb.box(post, F, s - 0.05, s + 0.05, -0.08, 0.08, g, g + 2.3);
      cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.2);
    }
  };
  hoarding([[159.2, 216.6], [154.1, 197.4], [150.4, 198.4], [136.2, 202.0], [131.8, 203.2], [133.5, 209.6], [134.6, 213.5], [137.0, 222.4]]);
  // ---- Jornal do Algarve 23 (east front, s from the south) ----
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4, 12.2]) for (let s = 1.6; s < 16; s += 3.0) ups.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, arch: y0 === 12.2 ? 0.5 : undefined, shutter: y0 === 12.2 ? undefined : 0.5 });
  const h23 = house(cb, {
    a: [98.8, 236.9], b: [94.6, 221.3], ring: [[98.8, 236.9], [94.6, 221.3], [87.0, 223.3], [82.9, 224.4], [77.5, 225.9], [74.2, 226.7], [78.5, 242.4]],
    eave: 15.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      ...[3.0, 6.5, 9.5, 12.5].map((s): Opening => ({ kind: 'door2', s, w: 2.4, y0: 0.05, h: 2.7, col: '#4a4c4e', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.25 }, arch: 1.0 })),
      ...ups,
    ],
    balconies: [3.7, 6.5, 9.3].map((y) => ({ s0: 0.4, s1: 15.8, y, d: 1.0, rail: '#2a4a8a', edge: '#f2f2ee' })),
  });
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(1.1, 0.18, 8, 32), h23.F, 4.8 + 10.0, 0.05, h23.g + 1.7);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#3a3c3e', roughness: 0.3, metalness: 0.2 }), new THREE.CircleGeometry(1.05, 32), h23.F, 14.8, -0.15, h23.g + 1.7);
  cb.box(paintMat('#2a4a8a', 0.6, 0), h23.F, 0, h23.L, 0, 0.06, h23.g + 3.0, h23.g + 3.12);
  // ---- José Guimarães 32 ----
  const ring32: P[] = [[-157.7, -180.6], [-168.7, -177.6], [-169.7, -181.2], [-167.6, -181.8], [-168.2, -183.9], [-170.3, -183.2], [-170.5, -183.9], [-159.5, -187.1], [-159.4, -186.7]];
  const blueF = { c: '#5c6a8a', w: 0.12 };
  const s32 = house(cb, {
    a: [-168.7, -177.6], b: [-157.7, -180.6], ring: ring32, eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.6, c: '#3f4448', stone: true }, cornice: '#5a7ac0',
    openings: [
      ...[2.5, 4.0, 6.0].map((s): Opening => ({ kind: 'win', s, w: 0.75, y0: 1.0, h: 1.0, col: '#efefea', frame: blueF, shutter: 0.95 })),
      { kind: 'door', s: 8.5, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  for (let s = 0.6; s < 3.2; s += 0.5) cb.geo(paintMat('#ecebe6', 0.7, 0), new THREE.CircleGeometry(0.18, 3).rotateZ(-Math.PI / 2), s32.F, s, 0.02, s32.g + 3.65);
  house(cb, {
    a: [-169.7, -181.2], b: [-168.7, -177.6], ring: ring32, mass: false, roof: false, eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.6, c: '#3f4448', stone: true }, cornice: '#5a7ac0',
    openings: [
      { kind: 'door', s: 1.0, w: 0.75, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 3, rows: 1, frame: { c: '#d8d6cf', w: 0.12, stone: true } },
      { kind: 'win', s: 2.8, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: blueF, shutter: 0.95 },
    ],
  });
  // ---- w376083411 (east front, s from the south) ----
  const ups411: Opening[] = [];
  for (const y0 of [3.4, 6.2]) for (const s of [2.0, 4.6, 9.0, 11.6, 17.0, 19.6]) ups411.push({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  const h411 = house(cb, {
    a: [-199.0, -127.9], b: [-204.4, -148.6], ring: [[-199.0, -127.9], [-204.4, -148.6], [-215.4, -145.7], [-209.8, -124.9], [-208.5, -125.3]],
    eave: 9.4, wall: mats.plaster('#f0e6c8'), plinth: { y: 0.6, c: '#6f777c', stone: true },
    bands: [3.1, 5.9].map((y0) => ({ y0, y1: y0 + 0.12, c: '#e8c04a', p: 0.02 })),
    openings: [
      ...[2.0, 4.6, 9.0, 11.6, 17.0, 19.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 })),
      { kind: 'door2', s: 14.6, w: 1.4, y0: 0.05, h: 2.5, col: '#c9ccce', fill: 'glass', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.08 } },
      ...ups411,
    ],
    balconies: [3.3, 6.1].flatMap((y) => [{ s0: 1.0, s1: 5.6, y, d: 0.9, rail: '#2c2f31', edge: '#f0e6c8' }, { s0: 8.0, s1: 12.6, y, d: 0.9, rail: '#2c2f31', edge: '#f0e6c8' }, { s0: 16.0, s1: 20.6, y, d: 0.9, rail: '#2c2f31', edge: '#f0e6c8' }]),
  });
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#8e9aa3', '#a7b2ba', '#7d8a93', '#b9c2c8'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  cb.b.setUV(mosaic, 0.3);
  cb.box(mosaic, h411.F, 13.9, 15.3, -0.01, 0.05, h411.g + 2.6, h411.g + 9.4);
  // ---- w376083412 (west front, s from the north) ----
  const h412 = house(cb, {
    a: [-223.0, -121.7], b: [-219.8, -110.3], ring: [[-223.0, -121.7], [-219.8, -110.3], [-211.5, -112.5], [-214.6, -124.0]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.5, c: '#a9adb0' }, cornice: '#ecebe6',
    openings: [{ kind: 'door2', s: 4.5, w: 1.6, y0: 0.05, h: 2.6, col: '#c9bfa8', fill: 'panels', frame: { c: '#ecebe6', w: 0.1 } }],
  });
  for (const [s0, s1, y] of [[1.0, 3.6, 3.75], [5.5, 8.0, 3.75], [8.8, 11.0, 3.75], [3.6, 5.5, 4.05]] as const) { cb.box(paintMat('#e6e4de', 0.7, 0), h412.F, s0, s1, -0.01, 0.04, h412.g + y, h412.g + y + 0.06); }
  // ---- Cândido 26 (west front, s from the north) ----
  house(cb, {
    a: [-21.8, 247.4], b: [-21.0, 250.4], ring: [[-21.8, 247.4], [-21.0, 250.4], [-11.6, 248.0], [-10.7, 247.7], [-11.5, 244.7]],
    eave: 6.6, wall: W, plinth: { y: 0.6, c: '#9aa0a3', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.3, w: 0.7, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: wf },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.3, s1: 3.0, y: 3.3, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: 'lot-princesa-jornal-23', ids: [287860078, 287860079, 285879834, 287860077, 285870788, 287860104, 293322034, 293322035, 293322036, 281803682, 376083411, 376083412, 291739060], build };
export default mod;

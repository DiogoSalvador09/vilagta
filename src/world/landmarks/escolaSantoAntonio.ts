// Escola Básica Santo António (OSM 705781925): its entrance on the south front, from Street View 2026-05 / 2019-08 in
// Ricardo's photo folder. The block itself is drawn by civic3 (now in the school's real greys); this adds what made it
// unrecognisable: the tall tower clad in red-brown panels in the middle of the entrance, a dark grey block either side
// rising over the roof, the glazed entrance under a long flat canopy, and the steel railings on the forecourt.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, textTex, type P } from './civicKit';

const A: P = [-964.2, 53.3], B: P = [-1067.3, 95.5], IN: P = [-1030, 60], S0 = 61.1;

export function buildEscolaSantoAntonio(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'escola-santo-antonio';
  const cb = new CB(terrain, phys);
  const F0 = Fr.on(A, B), F = Fr.out(A, B, IN), flip = F.ox !== F0.ox;
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), s = flip ? L - S0 : S0;
  const g = Math.min(cb.ground(F.W(s - 12, 2)), cb.ground(F.W(s + 12, 2)), cb.ground(F.W(s, 2)));
  const Y = (y: number) => g + y;
  const red = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15, map: textTex(256, 512, (x) => {
    x.fillStyle = '#b4472c'; x.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 2; c++) { x.fillStyle = `rgba(${r % 2 ? 90 : 210},${40 + c * 10},20,0.10)`; x.fillRect(c * 128, r * 64, 128, 64); }
    x.fillStyle = '#7e2f1d'; for (let r = 0; r <= 16; r++) x.fillRect(0, r * 32 - 1, 256, 3); for (let c = 0; c <= 2; c++) x.fillRect(c * 128 - 1, 0, 3, 512);
  }) });
  const dgrey = new THREE.MeshStandardMaterial({ color: '#3c3f41', roughness: 0.85 });
  const mgrey = new THREE.MeshStandardMaterial({ color: '#8d9192', roughness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: '#a7abad', roughness: 0.35, metalness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: '#25313a', roughness: 0.1, metalness: 0.5 });
  const frame = new THREE.MeshStandardMaterial({ color: '#2d3133', roughness: 0.5, metalness: 0.4 });
  red.map!.wrapS = red.map!.wrapT = THREE.RepeatWrapping;
  cb.b.setUV(red, 1, true);

  // the red tower: 6.4 m wide, proud by 1.6 m, 12 m tall; the panels as one texture per face
  const TW = 8.2, TD = 1.6, TH = 12;
  { const add = (w: number, h: number, sx: number, o: number, rot: number) => {
      const pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2.7, (uv.getY(i) * h) / 12);
      const [x, z] = F.W(sx, o); cb.b.add(red, pg, trs(x, Y(h / 2), z, F.rot + rot));
    };
    cb.box(red, F, s - TW / 2, s + TW / 2, -0.5, TD, Y(-0.4), Y(TH));
    add(TW, TH, s, TD + 0.005, 0); add(TD + 0.5, TH, s - TW / 2 - 0.005, TD / 2 - 0.25, -Math.PI / 2); add(TD + 0.5, TH, s + TW / 2 + 0.005, TD / 2 - 0.25, Math.PI / 2);
    cb.solid(F, s - TW / 2, s + TW / 2, -0.5, TD, Y(0), Y(TH));
    // the notice board on it
    cb.box(new THREE.MeshStandardMaterial({ color: '#d8c86a', roughness: 0.6 }), F, s - 1.2, s + 1.2, TD, TD + 0.04, Y(1.4), Y(2.0));
  }
  // dark grey blocks either side, rising over the roof, and the mid-grey wall between them
  for (const sx of [-1, 1]) {
    const a = s + sx * TW / 2, b = s + sx * (TW / 2 + 5);
    cb.box(dgrey, F, Math.min(a, b), Math.max(a, b), -0.6, 0.3, Y(3.4), Y(9.0));
    const c = s + sx * (TW / 2 + 5), e = s + sx * (TW / 2 + 15);
    cb.box(mgrey, F, Math.min(c, e), Math.max(c, e), -0.6, 0.2, Y(3.4), Y(5.6));
  }
  // the entrance glazing and the long flat canopy
  for (const sx of [-1, 1]) {
    const a = s + sx * TW / 2, b = s + sx * (TW / 2 + 14);
    cb.box(glass, F, Math.min(a, b), Math.max(a, b), 0.02, 0.06, Y(0), Y(3.2));
    for (let k = 0; k <= 10; k++) { const m = a + ((b - a) * k) / 10; cb.box(frame, F, m - 0.04, m + 0.04, 0.02, 0.1, Y(0), Y(3.2)); }
    cb.box(frame, F, Math.min(a, b), Math.max(a, b), 0.02, 0.1, Y(2.3), Y(2.36));
    cb.box(mgrey, F, Math.min(a, b), Math.max(a, b), 0, 2.4, Y(3.2), Y(3.45));
  }
  // forecourt railings: three runs of steel tube in front
  for (const [s0, s1, o] of [[s - 13, s - 4, 4.5], [s - 2, s + 6, 5.6], [s + 7, s + 14, 4.5]] as const) {
    for (const h of [0.5, 1.0]) cb.box(steel, F, s0, s1, o, o + 0.05, Y(h), Y(h + 0.05));
    for (let m = s0; m <= s1 + 0.01; m += (s1 - s0) / 4) cb.box(steel, F, m - 0.03, m + 0.03, o, o + 0.05, Y(0), Y(1.05));
  }

  grp.add(cb.build('escola-santo-antonio'));
  return grp;
}

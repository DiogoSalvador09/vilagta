// The modern block on the north side of Rua General Humberto Delgado between Rua Jacinto José de Andrade and Rua Dr.
// António Passos (OSM 606357623 with the slivers 606395753, and 606357618, the GARVETUR corner), from Diogo's photos
// (Street View 2026-05). Four storeys, white; grey veined marble on the ground floor: GARVETUR's glazed shopfront on the
// Jacinto corner under its white fascia, then (west -> east) the white grille door, the grocery's lettuce vinyl, a
// roller shutter, its apples vinyl, the yellow-framed glass entrance door; upstairs windows in light-blue surrounds,
// frameless glass balconies; the GARVETUR end with orange window frames and orange bands at the floor slabs.
// Laid out from the three photos (order read off each); the stretch east of the entrance is in no photo: plain marble.
import * as THREE from 'three';
import { type P, ccw, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';

const W0: P = [-151.2, 141.8], E0: P = [-128.1, 135.6], NW: P = [-153.0, 135.4];
const RING: P[] = [NW, W0, E0, [-131.7, 122.6], [-141.5, 125.3], [-140.3, 129.1], [-145.9, 130.5], [-148.0, 134.0]];

const vinyl = (kind: 'lettuce' | 'apples') => new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(256, 160, (x) => {
  x.fillStyle = kind === 'lettuce' ? '#4f7f33' : '#8d1c1a'; x.fillRect(0, 0, 256, 160);
  let sd = kind === 'lettuce' ? 3 : 8; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const cx = r() * 256, cy = r() * 130, rr = 10 + r() * 16;
    x.fillStyle = kind === 'lettuce' ? `rgb(${80 + r() * 60},${150 + r() * 60},${50 + r() * 40})` : `rgb(${170 + r() * 60},${20 + r() * 40},${20 + r() * 30})`;
    x.beginPath(); x.ellipse(cx, cy, rr, rr * (kind === 'lettuce' ? 0.7 : 0.95), r() * 3, 0, 7); x.fill();
    if (kind === 'apples') { x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(cx - rr * 0.3, cy - rr * 0.3, rr * 0.25, 0, 7); x.fill(); }
  }
  x.fillStyle = '#3a2a22'; x.fillRect(0, 130, 256, 30); x.fillStyle = '#f4efe6'; x.font = 'bold 16px Arial'; x.fillText('o nosso bairro', 70, 150);
}) });

function build(cb: CB) {
  const blueF = { c: '#86b7dd', w: 0.16, p: 0.03 }, orangeF = { c: '#ef8b2a', w: 0.16, p: 0.03 };
  const FL = [3.35, 6.25, 9.15];
  // upstairs: windows (s along the front from the Jacinto corner east), glass balconies on some
  const ups: Opening[] = [];
  const bals: Balcony[] = [];
  const winS = [1.6, 4.0, 6.6, 9.4, 12.2, 15.0, 17.8, 20.6, 22.8];
  for (const fy of FL) winS.forEach((s, i) => {
    const glassBal = i === 2 || i === 5 || i === 7;
    ups.push({ kind: glassBal ? 'french' : 'win', s, w: glassBal ? 1.3 : 1.0, y0: fy + (glassBal ? 0.05 : 0.9), h: glassBal ? 2.15 : 1.25, col: '#e9e9e4', fill: 'alu', frame: s < 7.9 ? orangeF : blueF, shutter: (i + Math.round(fy)) % 3 === 0 ? 0.35 : 0 });
    if (glassBal) bals.push({ s0: s - 1.0, s1: s + 1.0, y: fy, d: 0.95, glass: true, edge: s < 7.9 ? '#ef8b2a' : '#f2f1ec' });
  });
  const h = house(cb, {
    a: W0, b: E0, ring: RING, mass: false, eave: 12.2, parapet: 12.6,
    wall: mats.plaster('#f6f6f2'), base: { y: 3.2, m: mats.stone('#8e959b') },
    bands: [{ y0: 3.2, y1: 3.35, c: '#f2f1ec', p: 0.06 }, ...FL.slice(1).map((fy) => ({ y0: fy - 0.12, y1: fy + 0.02, c: '#ef8b2a', s0: 0, s1: 7.9 }))],
    openings: [
      // GARVETUR's shopfront (glazed, two bays)
      { kind: 'door', s: 1.55, w: 2.4, y0: 0.05, h: 2.55, col: '#3d4144', fill: 'alu', cols: 3, rows: 1, frame: 'none' },
      { kind: 'win', s: 4.6, w: 2.6, y0: 0.4, h: 2.2, col: '#3d4144', fill: 'alu', cols: 3, rows: 1, frame: 'none' },
      { kind: 'door', s: 8.0, w: 0.95, y0: 0.05, h: 2.3, col: '#f1f0ea', fill: 'glass', cols: 2, rows: 5, frame: { c: '#e9e8e3', w: 0.08 } },
      { kind: 'win', s: 9.9, w: 2.0, y0: 0.55, h: 1.9, col: '#2f3134', fill: 'alu', cols: 1, rows: 1, frame: 'none' },
      { kind: 'win', s: 12.0, w: 1.4, y0: 0.15, h: 2.3, col: '#e2e1dc', frame: 'none', shutter: 1.0, fill: 'alu', cols: 1, rows: 1 },
      { kind: 'win', s: 14.1, w: 2.0, y0: 0.55, h: 1.9, col: '#2f3134', fill: 'alu', cols: 1, rows: 1, frame: 'none' },
      { kind: 'door', s: 16.3, w: 1.5, y0: 0.05, h: 2.6, col: '#d8b23e', fill: 'glass', cols: 2, rows: 3, frame: 'none' },   // yellow frames
      ...ups,
    ],
    balconies: bals,
    cornice: '#f2f1ec', roof: false,
  });
  const y = (v: number) => h.g + v;
  // the vinyls in the grocery's windows, GARVETUR's fascia
  cb.plane(vinyl('lettuce'), h.F, 9.9, -0.12, y(1.5), 1.95, 1.85);
  cb.plane(vinyl('apples'), h.F, 14.1, -0.12, y(1.5), 1.95, 1.85);
  cb.box(paintMat('#f4f4f1', 0.6, 0), h.F, 0.1, 6.3, -0.01, 0.12, y(2.68), y(3.18));
  cb.plane(textTex(512, 96, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1f3f7a'; x.font = 'bold 54px Arial'; x.textAlign = 'center'; x.fillText('GARVETUR', 256, 58); x.font = '16px Arial'; x.fillText('PROPERTIES & HOLIDAYS', 256, 84); }), h.F, 3.2, 0.125, y(2.93), 3.0, 0.48);
  // the Jacinto face of the GARVETUR corner: marble ground floor, white upstairs with orange-framed windows
  const j = house(cb, {
    a: NW, b: W0, ring: RING, mass: false, eave: 12.2, parapet: 12.6,
    wall: mats.plaster('#f6f6f2'), base: { y: 3.2, m: mats.stone('#8e959b') },
    bands: FL.slice(1).map((fy) => ({ y0: fy - 0.12, y1: fy + 0.02, c: '#ef8b2a' })),
    openings: [
      { kind: 'win', s: 3.4, w: 2.4, y0: 0.4, h: 2.2, col: '#3d4144', fill: 'alu', cols: 2, rows: 1, frame: 'none' },
      ...FL.flatMap((fy) => [2.0, 4.6].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: fy + 0.9, h: 1.25, col: '#e9e9e4', fill: 'alu' as const, frame: orangeF }))),
    ],
    cornice: '#f2f1ec', roof: false,
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), ccw([j.F.W(0, -0.3), j.F.W(j.L - 0.3, -0.3), h.F.W(h.L, -0.3), ...RING.slice(3)]), h.g - 0.5, h.g + 12.2);
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ccw(RING), h.g + 12.18, h.g + 12.21, false);
}

const mod: RefModule = { name: 'hd-garvetur-block', ids: [606357623, 606395753, 606357618], build };
export default mod;

// Avenida Fernando Salgueiro Maia: the terrace of Algarve-style paired houses (OSM 1031036648 to 653, each block a
// mirrored pair facing the service street), from Ricardo's photo folder (Street View 2026-05). Each block, two houses:
// a ground floor in cream, yellow or peach with a round-arched porch at each outer end and white louvred french
// windows; a low wall with white lattice gates and meter pillars in front; above it the upper floor set back behind the
// terrace parapet, its flat top framed by coloured pilaster strips (green, red on 652) and lit by a round-topped window
// with white louvred shutters per house; small tiled hip roofs over the outer wings.
import * as THREE from 'three';
import { paintMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Lot = { id: number; a: P; b: P; ring: P[]; c: [string, string]; acc: string };
const R = (s: string): P[] => s.split(';').map((p) => p.split(',').map(Number) as unknown as P);
const LOTS: Lot[] = [
  { id: 1031036648, a: [-1451.2, 326.5], b: [-1455.6, 313.1], c: ['#f3ead2', '#f1dfaa'], acc: '#2f6b4a', ring: R('-1436.0,320.7;-1435.7,322.3;-1437.4,324.5;-1439.4,325.1;-1447.9,327.3;-1449.7,327.7;-1451.2,326.5;-1455.6,313.1;-1454.6,310.9;-1442.1,307.5;-1439.3,308.5') },
  { id: 1031036649, a: [-1470.2, 316.9], b: [-1467.0, 329.2], c: ['#f2e3b8', '#f2e3b8'], acc: '#2f6b4a', ring: R('-1467.0,329.2;-1466.7,330.7;-1468.4,332.9;-1470.4,333.5;-1478.8,335.8;-1480.7,336.2;-1482.2,335.0;-1486.6,321.5;-1485.5,319.4;-1473.0,316.0;-1470.2,316.9') },
  { id: 1031036650, a: [-1476.3, 293.7], b: [-1473.1, 306.0], c: ['#f2dca6', '#f3e3b6'], acc: '#2f6b4a', ring: R('-1473.1,306.0;-1472.8,307.5;-1474.5,309.7;-1476.4,310.3;-1484.9,312.6;-1486.8,313.0;-1488.3,311.7;-1492.7,298.3;-1491.6,296.1;-1479.1,292.7;-1476.3,293.7') },
  { id: 1031036651, a: [-1457.9, 303.2], b: [-1462.3, 289.8], c: ['#f3e6c4', '#f1dfb0'], acc: '#2f6b4a', ring: R('-1442.7,297.4;-1442.3,299.0;-1444.1,301.2;-1446.0,301.8;-1454.5,304.0;-1456.4,304.4;-1457.9,303.2;-1462.3,289.8;-1461.2,287.6;-1448.7,284.2;-1445.9,285.2') },
  { id: 1031036652, a: [-1464.5, 339.9], b: [-1461.3, 352.1], c: ['#f4dcc0', '#f2d2b4'], acc: '#b8443a', ring: R('-1461.3,352.1;-1460.9,353.7;-1462.6,355.9;-1464.6,356.5;-1473.1,358.7;-1475.0,359.1;-1476.5,357.9;-1480.8,344.5;-1479.8,342.3;-1467.3,338.9;-1464.5,339.9') },
  { id: 1031036653, a: [-1446.0, 349.8], b: [-1450.3, 336.4], c: ['#f3e6c4', '#f2dca6'], acc: '#2f6b4a', ring: R('-1430.8,344.1;-1430.4,345.6;-1432.1,347.8;-1434.1,348.4;-1442.6,350.7;-1444.5,351.1;-1446.0,349.8;-1450.3,336.4;-1449.3,334.2;-1436.8,330.8;-1434.0,331.8') },
];
const G = 3.0, H = 6.3, DEPTH = 12.0, BACK = 1.4, WING = 2.2;

let tex: Record<string, THREE.Material> | null = null;
function mats2(cb: CB) {
  if (tex) return tex;
  const louvre = (arch: boolean) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, alphaTest: 0.5, map: textTex(128, 192, (x) => {
      x.clearRect(0, 0, 128, 192); x.fillStyle = '#f7f7f4';
      x.beginPath(); if (arch) { x.moveTo(0, 192); x.lineTo(0, 64); x.arc(64, 64, 64, Math.PI, 0); x.lineTo(128, 192); } else x.rect(0, 0, 128, 192); x.closePath(); x.fill();
      x.strokeStyle = '#c9cbcc'; x.lineWidth = 2; for (let y = 8; y < 192; y += 7) { x.beginPath(); x.moveTo(4, y); x.lineTo(124, y); x.stroke(); }
      x.fillStyle = '#e2e3e3'; x.fillRect(62, arch ? 4 : 0, 4, 188);
    }) });
    cb.b.setUV(m, 1, true); return m;
  };
  const porch = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, alphaTest: 0.5, map: textTex(128, 192, (x) => {
    x.clearRect(0, 0, 128, 192); x.fillStyle = '#5b5148'; x.beginPath(); x.moveTo(0, 192); x.lineTo(0, 64); x.arc(64, 64, 64, Math.PI, 0); x.lineTo(128, 192); x.closePath(); x.fill();
    x.fillStyle = '#7a6e62'; x.fillRect(40, 80, 48, 112);
  }) });
  cb.b.setUV(porch, 1, true);
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, map: textTex(128, 64, (x) => {
    x.clearRect(0, 0, 128, 64); x.strokeStyle = '#f4f4f1'; x.lineWidth = 3; x.strokeRect(2, 2, 124, 60);
    for (let i = -64; i < 128; i += 12) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 64, 0); x.stroke(); x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); }
  }) });
  cb.b.setUV(lattice, 1, true);
  tex = { arch: louvre(true), flat: louvre(false), porch, lattice };
  return tex;
}

function build(cb: CB) {
  const T = mats2(cb), white = paintMat('#f6f6f3', 0.6, 0);
  const plane = (m: THREE.Material, F: ReturnType<typeof front>['F'], s: number, o: number, y: number, w: number, h: number) => cb.plane(m as THREE.MeshStandardMaterial, F, s, o, y, w, h, { transparent: true });
  for (const lot of LOTS) {
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v, M = L / 2, acc = paintMat(lot.acc, 0.6, 0);
    cb.mass(paintMat(lot.c[0], 0.9, 0), lot.ring, Y(-0.5), Y(G + 0.5));
    for (const [k, s0, s1] of [[0, 0, M], [1, M, L]] as [number, number, number][]) {
      const wall = mats.plaster(lot.c[k]), mid = (s0 + s1) / 2, outer = k === 0 ? s0 + 1.4 : s1 - 1.4, inner = k === 0 ? s1 : s0;
      cb.box(wall, F, s0, s1, -0.02, 0.02, Y(-0.3), Y(G + 0.5));                                 // ground floor and terrace parapet
      const c0 = k ? s0 : s0 + WING, c1 = k ? s1 - WING : s1, w0 = k ? s1 - WING : s0, w1 = k ? s1 : s0 + WING;
      cb.box(mats.plaster(lot.c[k]), F, c0, c1, -DEPTH + 2, -BACK, Y(G + 0.5), Y(H));            // the upper floor
      cb.box(wall, F, c0, c1, -BACK - 0.02, -BACK + 0.02, Y(G + 0.5), Y(H));
      cb.box(mats.plaster(lot.c[k]), F, w0, w1, -DEPTH + 2, -BACK, Y(G + 0.5), Y(G + 2.4));      // the lower wing under its tiled roof
      rangeRoof(cb, F.sub(w0, -BACK + 0.3, 0), WING, DEPTH - 2.6, Y(G + 2.4), 1.1, 0.3);
      plane(T.porch, F, outer, 0.03, Y(1.25), 1.7, 2.5);                                               // the arched porch
      plane(T.flat, F, mid + (k ? -0.4 : 0.4), 0.04, Y(1.2), 1.8, 2.2);                               // louvred french windows
      cb.box(white, F, mid + (k ? -0.4 : 0.4) - 0.95, mid + (k ? -0.4 : 0.4) + 0.95, 0, 0.1, Y(2.3), Y(2.4));
      plane(T.arch, F, mid, -BACK + 0.04, Y(G + 1.9), 1.6, 2.3);                                       // the round-topped window
      cb.box(white, F, mid - 1.1, mid + 1.1, -BACK, -BACK + 0.45, Y(G + 0.75), Y(G + 0.8));
      for (const s of [mid - 1.2, mid + 1.2]) cb.box(acc, F, s - 0.12, s + 0.12, -BACK, -BACK + 0.06, Y(G + 0.5), Y(H + 0.3));
      cb.box(white, F, c0, c1, -BACK - 0.1, -BACK + 0.12, Y(H - 0.05), Y(H + 0.1));
      // the front garden wall, a meter pillar and the lattice gate
      cb.box(wall, F, s0 + 0.1, s1 - 0.1, 1.75, 1.95, Y(-0.3), Y(0.9));
      cb.box(wall, F, inner - 0.5, inner + 0.5, 1.6, 2.0, Y(-0.3), Y(1.5));
      for (const s of [mid - 0.8]) plane(T.lattice, F, s + (k ? 0 : 1.6), 1.98, Y(1.3), 1.8, 0.9);
      cb.solid(F, s0, s1, 1.75, 1.95, Y(0), Y(0.9));
      void inner;
    }
    cb.box(white, F, -0.05, L + 0.05, -0.05, 0.12, Y(G + 0.45), Y(G + 0.55));
  }
}

const mod: RefModule = { name: 'salgueiro-algarve-pairs', ids: LOTS.map((l) => l.id), build };
export default mod;

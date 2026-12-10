// Rua Dom Pedro V (x -56 .. -94, z 120 .. 240), from Google Street View looked up from the street (2026-05, reference\nonly; data/sv-look s-rua-dom-pedro-v-*), each front written left to right as Street View shows it (en125Kit\nspecFront): the grid houses with grey surrounds and marble plinths, the green Estofador with tile dado, the red-framed\nshop, the arched casements, the cream cottages under tile eaves.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import * as THREE from 'three';
import { specFront, lineFrame, type FrontSpec } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  283131037: { a: [-75.8, 163.2], b: [-74.5, 168.1], L: 5.1, h: [6, 6.1], ring: [[-75.8, 163.2], [-68.9, 161.4], [-67.5, 166.3], [-74.5, 168.1]] },
  283131050: { a: [-77.1, 157.9], b: [-75.8, 163.2], L: 5.5, h: [3.2, 3.3], ring: [[-77.1, 157.9], [-70.3, 156.2], [-68.9, 161.4], [-75.8, 163.2]] },
  283131048: { a: [-81.1, 142.8], b: [-79.9, 147.8], L: 5.1, h: [3.3, 5.5], ring: [[-81.1, 142.8], [-77.1, 141.8], [-73.1, 140.9], [-72.7, 142.3], [-77.3, 143.5], [-76.4, 146.9], [-79.9, 147.8]] },
  283131049: { a: [-79.9, 147.8], b: [-78.6, 152.9], L: 5.3, h: [4.3, 5], ring: [[-79.9, 147.8], [-76.4, 146.9], [-74.7, 146.5], [-73.4, 151.5], [-78.6, 152.9]] },
  283131051: { a: [-78.6, 152.9], b: [-77.3, 158], L: 5.3, h: [3.6, 6.6], ring: [[-78.6, 152.9], [-73.4, 151.5], [-70.7, 150.8], [-69.6, 154.8], [-68.2, 154.4], [-67.9, 155.6], [-70.3, 156.2], [-77.3, 158]] },
  289693834: { a: [-85.6, 160.4], b: [-87.8, 152.4], L: 8.3, h: [12.6, 15.1], ring: [[-87.8, 152.4], [-85.6, 160.4], [-87.7, 160.9], [-87.2, 162.7], [-85.1, 162.1], [-84.7, 163.4], [-93.4, 165.8], [-96, 154.7]] },
  289693836: { a: [-82.3, 172.7], b: [-84, 166.3], L: 6.6, h: [3.4, 4.3], ring: [[-84, 166.3], [-82.3, 172.7], [-91.3, 175.1], [-92.4, 175.4], [-93.8, 170.5], [-92, 170], [-92.4, 168.6]] },
  289693838: { a: [-78.8, 185.8], b: [-80.8, 178.2], L: 7.9, h: [3.4, 5.5], ring: [[-80.8, 178.2], [-78.8, 185.8], [-88.9, 188.4], [-90.8, 180.8], [-89.6, 180.5]] },
  289693841: { a: [-71.3, 215.1], b: [-72.8, 209.3], L: 6.0, h: [5, 6], ring: [[-73.8, 205.6], [-73.5, 206.7], [-75.4, 207.2], [-74.8, 209.8], [-72.8, 209.3], [-71.3, 215.1], [-77.9, 216.8], [-80.4, 207.2]] },
  289693842: { a: [-69.1, 223.2], b: [-70.4, 218.4], L: 5.0, h: [3.5, 5.1], ring: [[-71.3, 215.1], [-70.9, 216.2], [-73.3, 216.8], [-72.7, 219], [-70.4, 218.4], [-69.1, 223.2], [-75.8, 224.8], [-76.7, 225.1], [-78.9, 217], [-77.9, 216.8]] },
  289693856: { a: [-69, 192.7], b: [-67.5, 198.3], L: 5.8, h: [9.8, 12], ring: [[-57.5, 189.6], [-54.7, 200.2], [-58.8, 201.3], [-66.2, 203.2], [-66.8, 201.2], [-63.3, 200.4], [-64.1, 197.5], [-67.5, 198.3], [-69, 192.7]] },
  289693858: { a: [-64.6, 205.7], b: [-61.9, 215.8], L: 10.5, h: [3.6, 4.3], ring: [[-54.4, 203.1], [-54, 205], [-57.5, 205.9], [-56, 211.3], [-52.5, 210.4], [-51.8, 213.1], [-56.1, 214.3], [-61.9, 215.8], [-64.6, 205.7]] },
  289693860: { a: [-60.4, 221.7], b: [-58.6, 227.8], L: 6.4, h: [3, 5], ring: [[-54.6, 220.1], [-50.8, 219.1], [-49.9, 222.3], [-54.2, 223.4], [-53.3, 226.5], [-58.6, 227.8], [-60.4, 221.7]] },
  289693861: { a: [-59.5, 228.1], b: [-57.8, 234.3], L: 6.4, h: [3.3, 5.4], ring: [[-53.3, 226.5], [-50.7, 225.8], [-50.2, 227.6], [-52.9, 228.4], [-52.5, 230.1], [-49.6, 229.4], [-49, 231.8], [-57.8, 234.3], [-59.5, 228.1]] },
  292040874: { a: [-66.2, 234.6], b: [-67.7, 228.6], L: 6.2, h: [3.9, 5.8], ring: [[-67.7, 228.6], [-66.2, 234.6], [-72.8, 236.2], [-74.3, 230.2]] },
  292040875: { a: [-64.7, 240.1], b: [-66.2, 234.6], L: 5.7, h: [3.8, 5.8], ring: [[-66.2, 234.6], [-64.7, 240.1], [-69.1, 241.3], [-70.9, 241.7], [-71.4, 241.8], [-72.8, 236.2]] },
};
const S: Record<number, FrontSpec> = {
  283131037: { wall: '#f6f6f3', dado: [0.8, '#a9acae'], band: '#e6c25a', row: 'w d:#c9a6a0', cornice: true },
  283131050: { wall: '#f6f6f3', band: '#e2c060', row: '- G:#4a2e26 -', parapet: 1.0 },   // audit round 59: no. 42, white to the ground, portholes in build()
  283131048: { wall: '#f6f6f3', dado: [1.0, '#e2e2de'], trim: '#d6d1c6', row: 'p:#3a2a20 c:#4a3326', cornice: true },
  283131049: { wall: '#f6f6f3', dado: [1.0, '#e2e2de'], trim: '#d6d1c6', row: 'g:#3a2a24 l:#f4f4f1', cornice: true },
  283131051: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], trim: '#d6d1c6', row: 'd:#f4f4f1 G:#4a2a2a', cornice: true },
  289693834: { wall: '#f6f6f3', dado: [0.5, '#8a8f94'], trim: '#9ea2a4', trimW: 0.25, row: 'l:#4a3326 g:#3a2a24', cornice: true, floors: 0 },
  289693836: { wall: '#f6f6f3', dado: [0.6, '#8a8f94'], trim: '#9ea2a4', trimW: 0.25, row: 'l:#3a3d40 d:#5a5f63', cornice: true },
  289693838: { wall: '#f6f6f3', dado: [0.5, '#c9c6c0'], trim: '#9ea2a4', trimW: 0.25, row: 'g:#4a3326 w:#7a5a42', cornice: true },
  289693841: { wall: '#f6f6f3', dado: [0.6, '#8a8f94'], trim: '#8a8f94', row: 'p:#f4f4f1 c', cornice: true },
  289693842: { wall: '#f6f6f3', dado: [0.6, '#d9d4c8'], row: 'g:#5a5a52 c:#3a3d40', cornice: true },
  289693856: { wall: '#a8c8b0', tiles: ['#b4553a', '#e8d6c4'], row: 's s:#efefeb p:#2f6a46', cornice: true },
  // audit round 41 (pano (-67.3, 214.6) looking 75; s from the south): arched windows and the green panelled door in grey
  // surrounds, a white balustrade parapet along the top
  289693858: { wall: '#f6f6f3', dado: [0.5, '#c9c6c0'], trim: '#a9acae', trimW: 0.2, row: 'C:#2f6a46 p:#2f5a46 C:#2f6a46', cornice: true },
  289693860: { wall: '#d9c9a6', dado: [0.5, '#c9b896'], trim: '#e6dccb', row: 'l:#5a3a28 p:#5a3a28 l:#5a3a28', cornice: true },
  289693861: { wall: '#f6f6f3', dado: [0.5, '#c9c6c0'], trim: '#d6d1c6', row: 'p:#2f6a46', cornice: true },
  292040874: { wall: '#efe4c8', trim: '#f4f4f1', row: 'l:#5a5f63 p:#8a4a2e', eave: true },
  292040875: { wall: '#efe4c8', trim: '#f4f4f1', row: 'p:#8a4a2e c:#3a3d40', eave: true },
};

// 283131050 (no. 42; audit round 59, pano (-81.5, 161.1) looking 75, data/sv-look r59_5): two round barred portholes
// either side of the garage door, ~2.25 m up
function portholes(cb: CB) {
  const d = D[283131050], { F } = lineFrame(d.a, d.b), g = cb.ground(d.a), white = paintMat('#f2f1ec', 0.7, 0), dk = paintMat('#2a2c2e', 0.5, 0.2), bar = paintMat('#e8e8e4', 0.5, 0.3);
  for (const s of [1.0, 4.5]) {
    cb.geo(white, new THREE.TorusGeometry(0.28, 0.05, 6, 20), F, s, 0.02, g + 2.25);
    cb.geo(dk, new THREE.CircleGeometry(0.27, 20), F, s, 0.006, g + 2.25);
    for (const k of [-0.12, 0, 0.12]) cb.box(bar, F, s + k - 0.012, s + k + 0.012, 0.008, 0.02, g + 2.0, g + 2.5);
  }
}

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); portholes(cb); }

const mod: RefModule = { name: 'dompedro-dp1', ids: [283131037, 283131050, 283131048, 283131049, 283131051, 289693834, 289693836, 289693838, 289693841, 289693842, 289693856, 289693858, 289693860, 289693861, 292040874, 292040875], build };
export default mod;

// Avenida Doutor Álvaro Cunhal: the modern two-storey townhouses 1300728546 / 1300728555 (north fronts), from Ricardo's
// photo folder (Street View 2026-05). Each house, from the west: the recessed entrance (grey stone-tile walls, a white
// door, a few steps behind a grey gate, a low white wall with the meter boxes, a glass-brick slit) under a projecting
// box clad in beige stone with a window; then the big grey roller garage door in a deep white frame, with a balcony
// over it behind a rail of grey horizontal slats. White render, flat roofs.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const LOTS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 1300728546, a: [-481.8, -429.4], b: [-475.3, -431.7], ring: [[-481.8, -429.4], [-475.3, -431.7], [-470.1, -417.6], [-476.6, -415.2]] },
  { id: 1300728555, a: [-489.0, -427.0], b: [-481.8, -429.4], ring: [[-489.0, -427.0], [-481.8, -429.4], [-476.6, -415.2], [-483.2, -412.5]] },
];
const H = 6.6;

function build(cb: CB) {
  const white = mats.plaster('#f5f5f2'), beige = mats.stone('#d6c8ae'), grey = paintMat('#8d9296', 0.5, 0.4), dark = paintMat('#55595d', 0.6, 0.2);
  const tileT = textTex(64, 64, (x) => { x.fillStyle = '#9a9b9b'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { x.fillStyle = (i / 8) % 2 ? '#8c8d8d' : '#a9aaaa'; x.fillRect(0, i, 64, 7); } });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
  const tiles = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.6 }); cb.b.setUV(tiles, 0.6);
  const rollT = textTex(64, 64, (x) => { x.fillStyle = '#9fa4a8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#7c8185'; for (let i = 0; i < 64; i += 4) x.fillRect(0, i, 64, 1); });
  rollT.wrapS = rollT.wrapT = THREE.RepeatWrapping;
  const roller = new THREE.MeshStandardMaterial({ map: rollT, roughness: 0.45, metalness: 0.4 }); cb.b.setUV(roller, 1.0);
  const gl = glassMat(), frame = paintMat('#f7f7f4', 0.6, 0);
  for (const lot of LOTS) {
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    const eastFirst = F.W(1, 0)[0] < F.W(0, 0)[0];                  // s grows to the west
    const S = (e: number) => (eastFirst ? L - e : e);                 // e: metres from the east end
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const E = L * 0.47;                                               // the entrance / garage split
    // the mass stands 1.6 m back from the front line; the garage block and the stone box fill the front strip
    const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
    const back = lot.ring.map((p): P => near(p, F.W(0, 0)) ? F.W(0, -1.6) : near(p, F.W(L, 0)) ? F.W(L, -1.6) : p);
    cb.mass(paintMat('#f5f5f2', 0.9, 0), back, Y(-0.5), Y(H));
    box(paintMat('#f5f5f2', 0.9, 0), E, L, -1.6, 0, -0.5, H);
    // the walls around the recess: the house's own front is set back 1.6 m behind the entrance
    box(white, 0, E, -1.6, -1.58, -0.3, 3.0);
    box(tiles, 0.3, E - 0.3, -1.58, -1.55, 0, 3.0);
    box(white, 0, 0.3, -1.6, 0, -0.3, 3.0); box(white, E - 0.3, E, -1.6, 0, -0.3, 3.0);
    box(paintMat('#e9e9e6', 0.7, 0), E * 0.45, E * 0.75, -1.55, -1.5, 0.6, 2.4);            // the white door
    box(paintMat('#d7d9da', 0.3, 0), 0.45, 0.75, -1.55, -1.5, 0.4, 2.6);                     // the glass-brick slit
    box(white, 0.3, E * 0.55, -0.25, 0, -0.3, 1.1);                                           // the low wall
    for (const e of [0.6, 1.0, 1.4]) box(paintMat('#efefea', 0.5, 0), e - 0.15, e + 0.15, 0, 0.03, 0.4, 0.8);
    box(grey, E * 0.55, E - 0.3, -0.06, -0.02, 0, 1.0);                                       // the gate
    for (let k = 0; k < 4; k++) box(paintMat('#cfcfcb', 0.8, 0), E * 0.55, E - 0.3, -0.9 - k * 0.25, -0.65 - k * 0.25, 0, 0.18 * (k + 1));
    // the beige stone box above
    box(beige, -0.02, E + 0.02, -1.6, 0.25, 3.0, H);
    box(gl, E * 0.3, E * 0.75, 0.25, 0.28, 3.8, 5.2); box(frame, E * 0.28, E * 0.77, 0.25, 0.3, 3.7, 3.8);
    box(paintMat('#ecece8', 0.5, 0), E * 0.3, E * 0.75, 0.27, 0.29, 4.7, 5.2);
    // the garage and the balcony over it
    box(white, E, L, -0.02, 0.02, -0.3, H);
    box(frame, E, E + 0.35, 0, 0.35, -0.3, 3.1); box(frame, L - 0.35, L, 0, 0.35, -0.3, 3.1); box(frame, E, L, 0, 0.35, 2.75, 3.1);
    box(roller, E + 0.35, L - 0.35, 0.02, 0.06, 0, 2.75);
    box(white, E, L, -0.02, 0.9, 3.1, 3.3);
    for (let k = 0; k < 5; k++) box(grey, E + 0.1, L - 0.1, 0.84, 0.9, 3.45 + k * 0.17, 3.53 + k * 0.17);
    box(dark, E + 0.4, L - 0.4, -0.02, 0.01, 3.3, 5.6); box(gl, E + 0.6, L - 0.6, 0.01, 0.03, 3.4, 5.4);
    box(paintMat('#e4e4e0', 0.8, 0), -0.05, L + 0.05, -0.05, 0.3, H - 0.1, H + 0.12);
    cb.solid(F, 0, L, -1.6, 0.35, Y(0), Y(H));
  }
}

const mod: RefModule = { name: 'cunhal-townhouses', ids: LOTS.map((l) => l.id), build };
export default mod;

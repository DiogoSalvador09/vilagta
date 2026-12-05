// Rua do Lusitano: four two-storey houses on the west side, from Ricardo's photo folder (Street View 2026-05). East
// fronts; e is measured from the south end (the viewer's left). The data's 3.8 m is the default for an untagged
// building; the photos show two storeys, so they stand 6.4 m. Each has a deep balcony slab over the ground floor.
// 1210075869: grey render, blue line under the slab and along its edge, a blue-tiled planter on the white parapet.
// 1210075870 and 1300296310: olive-green render, solid olive parapets streaked with damp; 870 has two shuttered windows
// and a glazed door, 310 a green plank garage door and a white grilled door. 1210075871: clad all over in green-and-
// white patterned azulejos with a green tiled band at the slab, two doors, a window and a white double door.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Op = { k: 'win' | 'door' | 'garage' | 'dbl'; e0: number; e1: number; up?: boolean };
type Lot = { id: number; a: P; b: P; ring: P[]; wall: 'grey' | 'olive' | 'azu'; ops: Op[]; band?: string; planter?: boolean };
const LOTS: Lot[] = [
  { id: 1210075869, a: [-1082.0, 154.4], b: [-1082.4, 146.2], ring: [[-1091.2, 155.0], [-1092.4, 146.8], [-1082.4, 146.2], [-1082.0, 154.4]], wall: 'grey', band: '#1f5fb8', planter: true,
    ops: [{ k: 'win', e0: 1.2, e1: 2.7 }, { k: 'win', e0: 3.9, e1: 5.0 }, { k: 'win', e0: 6.2, e1: 7.5 }, { k: 'win', e0: 6.0, e1: 7.2, up: true }, { k: 'win', e0: 0.8, e1: 1.8, up: true }] },
  { id: 1210075870, a: [-1082.4, 146.2], b: [-1082.8, 139.1], ring: [[-1092.4, 146.8], [-1095.9, 147.0], [-1096.3, 140.0], [-1092.5, 139.8], [-1092.6, 137.7], [-1088.5, 137.4], [-1087.0, 137.3], [-1086.9, 139.4], [-1082.8, 139.1], [-1082.4, 146.2]], wall: 'olive',
    ops: [{ k: 'win', e0: 0.9, e1: 2.3 }, { k: 'win', e0: 3.4, e1: 4.8 }, { k: 'door', e0: 5.6, e1: 6.6 }, { k: 'win', e0: 3.4, e1: 4.8, up: true }] },
  { id: 1300296310, a: [-1083.5, 136.9], b: [-1084.1, 129.3], ring: [[-1093.2, 130.1], [-1084.1, 129.3], [-1083.5, 136.9], [-1088.5, 137.4], [-1092.6, 137.7], [-1096.4, 138.0], [-1097.1, 130.4]], wall: 'olive',
    ops: [{ k: 'garage', e0: 1.0, e1: 3.9 }, { k: 'door', e0: 4.5, e1: 5.4 }, { k: 'win', e0: 1.8, e1: 3.2, up: true }] },
  { id: 1210075871, a: [-1084.1, 129.3], b: [-1084.7, 121.4], ring: [[-1084.1, 129.3], [-1093.2, 130.1], [-1094.2, 121.8], [-1084.7, 121.4]], wall: 'azu', band: '#1f8a52',
    ops: [{ k: 'door', e0: 0.3, e1: 1.1 }, { k: 'door', e0: 1.4, e1: 2.2 }, { k: 'win', e0: 3.1, e1: 4.1 }, { k: 'dbl', e0: 5.3, e1: 6.9 }, { k: 'win', e0: 1.5, e1: 2.6, up: true }, { k: 'win', e0: 4.8, e1: 6.0, up: true }] },
];
const H = 6.4, G = 3.0;

function build(cb: CB) {
  const gl = glassMat(), white = paintMat('#f2f1ec', 0.6, 0), shut = paintMat('#ece8dc', 0.55, 0), marble = paintMat('#b9b8b3', 0.4, 0.1);
  const azT = textTex(128, 128, (x) => {
    x.fillStyle = '#f3f2ea'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = i * 32 + 16, cy = j * 32 + 16; x.fillStyle = '#356b3c';
      x.beginPath(); x.moveTo(cx, cy - 13); x.lineTo(cx + 13, cy); x.lineTo(cx, cy + 13); x.lineTo(cx - 13, cy); x.closePath(); x.fill();
      x.fillStyle = '#f3f2ea'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill();
      x.fillStyle = '#4f8a55'; for (const [dx, dy] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) { x.beginPath(); x.arc(cx + dx, cy + dy, 5, 0, 7); x.fill(); }
    }
    x.strokeStyle = 'rgba(160,160,150,0.5)'; x.lineWidth = 1; for (let i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
  });
  azT.wrapS = azT.wrapT = THREE.RepeatWrapping;
  const azu = new THREE.MeshStandardMaterial({ map: azT, roughness: 0.3 }); cb.b.setUV(azu, 1.0);
  for (const lot of LOTS) {
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
    const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const col = lot.wall === 'grey' ? '#cfccc4' : lot.wall === 'olive' ? '#8c8838' : '#f3f2ea';
    const wm = lot.wall === 'azu' ? azu : mats.plaster(col);
    cb.mass(paintMat(col, 0.9, 0), lot.ring, Y(-0.5), Y(H));
    box(wm, 0, L, -0.02, 0.02, -0.3, H);
    box(marble, 0, L, 0.02, 0.06, -0.3, 0.45);
    // the balcony slab and its parapet
    const slab = lot.wall === 'olive' ? paintMat('#e8e2cc', 0.8, 0) : white;
    box(slab, 0, L, 0, 1.0, G, G + 0.25);
    const par = lot.wall === 'olive' ? mats.plaster('#868334') : lot.wall === 'azu' ? azu : mats.plaster('#ecebe6');
    box(par, 0, L, 0.9, 1.0, G + 0.25, G + 1.15);
    for (const s of [0, L - 0.1]) box(par, s, s + 0.1, 0, 1.0, G + 0.25, G + 1.15);
    box(slab, 0, L, 0.88, 1.03, G + 1.15, G + 1.22);
    if (lot.band) { box(paintMat(lot.band, 0.4, 0), 0, L, 0.02, 0.05, G - 0.15, G - 0.03); box(paintMat(lot.band, 0.4, 0), 0, L, 1.0, 1.03, G + 0.02, G + 0.14); }
    if (lot.wall === 'olive') box(paintMat('#7f7d34', 0.95, 0), 0, L, 1.0, 1.01, G + 0.6, G + 1.1);   // damp streaks on the parapet
    if (lot.planter) box(paintMat('#2f6fc4', 0.4, 0), L * 0.42, L * 0.62, 1.0, 1.06, G + 0.5, G + 0.9);
    box(white, -0.03, L + 0.03, 0, 0.12, H - 0.12, H + 0.05);
    for (const op of lot.ops) {
      const y0 = op.up ? G + 1.25 : 0;
      if (op.k === 'win') {
        const a = y0 + (op.up ? 0.1 : 0.95), b = y0 + (op.up ? 1.6 : 2.25);
        box(white, op.e0 - 0.08, op.e1 + 0.08, 0.02, 0.07, a - 0.08, b + 0.08);
        box(gl, op.e0, op.e1, 0.05, 0.08, a, b); box(shut, op.e0, op.e1, 0.07, 0.09, a + (b - a) * 0.45, b);
      } else if (op.k === 'door') {
        box(white, op.e0 - 0.06, op.e1 + 0.06, 0.02, 0.07, 0, 2.35);
        box(paintMat('#efeee8', 0.5, 0.1), op.e0, op.e1, 0.05, 0.08, 0, 2.25);
        box(gl, op.e0 + 0.12, op.e1 - 0.12, 0.08, 0.09, 0.9, 2.1);
        for (let e = op.e0 + 0.15; e < op.e1 - 0.1; e += 0.14) box(paintMat('#5a5a58', 0.4, 0.5), e, e + 0.025, 0.09, 0.1, 0.9, 2.1);
      } else if (op.k === 'dbl') {
        box(white, op.e0 - 0.06, op.e1 + 0.06, 0.02, 0.07, 0, 2.4);
        box(paintMat('#e9e8e2', 0.5, 0.1), op.e0, op.e1, 0.05, 0.08, 0, 2.3);
        box(paintMat('#c9c8c2', 0.5, 0.1), (op.e0 + op.e1) / 2 - 0.02, (op.e0 + op.e1) / 2 + 0.02, 0.08, 0.09, 0, 2.3);
        for (const e of [op.e0 + 0.15, (op.e0 + op.e1) / 2 + 0.15]) box(gl, e, e + (op.e1 - op.e0) / 2 - 0.3, 0.08, 0.09, 1.2, 2.1);
      } else {
        const gm = paintMat('#8fbf9a', 0.75, 0);
        box(gm, op.e0, op.e1, 0.02, 0.06, 0, 2.5);
        for (let e = op.e0 + 0.18; e < op.e1; e += 0.18) box(paintMat('#7aa886', 0.75, 0), e, e + 0.02, 0.06, 0.07, 0, 2.5);
      }
    }
  }
}

const mod: RefModule = { name: 'lusitano-row', ids: LOTS.map((l) => l.id), build };
export default mod;

// Rua do Exército, the white block of flats round the corner (OSM 376049141, 376049144, 376049146, 376049147), from
// Ricardo's photo folder (Street View 2026-05). Along every street front a ground-floor arcade: round arches on square
// piers faced in cream stone, shopfronts set back under it. Above, three floors of white wall: windows with pink
// surrounds and roller shutters, recessed loggias under round arches, bow windows glazed in a blue-framed grid,
// balconies with white rails capped in blue.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const G = 3.4, FL = 2.9, NF = 3, EAVE = G + NF * FL + 0.2, BACK = 2.6, BAY = 4.3;

const LOTS: { id: number; fronts: [P, P][]; ring: P[] }[] = [
  { id: 376049141, fronts: [[[-456.4, -206.0], [-461.6, -225.9]]], ring: [[-456.4, -206.0], [-461.6, -225.9], [-443.5, -230.8], [-439.9, -217.0], [-448.1, -214.7], [-446.6, -208.7]] },
  { id: 376049144, fronts: [[[-443.5, -230.8], [-430.5, -234.0]]], ring: [[-443.5, -230.8], [-430.5, -234.0], [-427.0, -220.4], [-439.9, -217.0]] },
  { id: 376049146, fronts: [[[-430.5, -234.0], [-413.5, -238.2]], [[-413.5, -238.2], [-408.7, -218.9]]], ring: [[-430.5, -234.0], [-413.5, -238.2], [-408.7, -218.9], [-421.2, -215.5], [-422.9, -221.5], [-427.0, -220.4]] },
  { id: 376049147, fronts: [[[-408.7, -218.9], [-405.2, -205.3]]], ring: [[-408.7, -218.9], [-405.2, -205.3], [-417.6, -202.0], [-421.2, -215.5]] },
];

/** the frame of a front, whichever way its ends were listed */
const fr = (a: P, b: P, ring: P[]) => { try { return front(a, b, ring); } catch { return front(b, a, ring); } };

function build(cb: CB) {
  const white = mats.plaster('#f3f2ee'), whiteP = paintMat('#f3f2ee', 0.85, 0), stone = mats.stone('#e2d6bf');
  const pink = paintMat('#e6b9ae', 0.8, 0), blue = paintMat('#2f63b4', 0.5, 0.1), shut = paintMat('#ecebe6', 0.6, 0);
  const gl = glassMat(), shop = paintMat('#34393d', 0.25, 0.3);
  let k = 0;
  for (const lot of LOTS) {
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    // the volume: upper floors over the whole plot, the ground floor behind the arcades
    cb.mass(white, lot.ring, Y(G), Y(EAVE));
    const same = (p: P, q: P) => p[0] === q[0] && p[1] === q[1];
    const groundRing = lot.ring.map((p) => {
      let x = p[0], z = p[1];
      for (const [a, b] of lot.fronts) if (same(p, a) || same(p, b)) { const { F } = fr(a, b, lot.ring); const [x0, z0] = F.W(0, 0), [x1, z1] = F.W(0, -BACK); x += x1 - x0; z += z1 - z0; }
      return [x, z] as P;
    });
    cb.mass(white, groundRing, Y(-0.5), Y(G));
    for (const [fa, fb] of lot.fronts) {
    const { F, L } = fr(fa, fb, lot.ring);
    cb.box(whiteP, F, -0.05, L + 0.05, -0.1, 0.12, Y(EAVE - 0.05), Y(EAVE + 0.45));   // parapet
    cb.box(whiteP, F, 0, L, -0.02, 0.03, Y(G + 0.3), Y(EAVE));   // the painted face of the upper floors
    // the arcade
    const n = Math.max(1, Math.round(L / BAY)), W = L / n, PW = 0.75, R = (W - PW) / 2;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(Math.max(i * W, PW / 2), L - PW / 2);
      cb.box(stone, F, s - PW / 2, s + PW / 2, -PW, 0, Y(0), Y(G - R - 0.05));
      cb.box(stone, F, s - PW / 2 - 0.05, s + PW / 2 + 0.05, -PW - 0.05, 0.05, Y(G - R - 0.25), Y(G - R - 0.05));
    }
    for (let i = 0; i < n; i++) {
      const c = i * W + W / 2, sh = new THREE.Shape();
      sh.moveTo(-W / 2, G - R - 0.25); sh.lineTo(W / 2, G - R - 0.25); sh.lineTo(W / 2, G + 0.35); sh.lineTo(-W / 2, G + 0.35); sh.closePath();
      const hole = new THREE.Path(); hole.moveTo(R, G - R - 0.25); hole.absarc(0, G - R - 0.25, R, 0, Math.PI, false); hole.closePath(); sh.holes.push(hole);
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 16 }); eg.translate(0, 0, -0.4);
      cb.geo(whiteP, eg, F, c, 0, g);
      // the shopfront behind: glass in a white frame, a door
      cb.box(shop, F, i * W + 0.1, (i + 1) * W - 0.1, -BACK - 0.02, -BACK + 0.02, Y(0.3), Y(2.7));
      cb.box(whiteP, F, i * W, (i + 1) * W, -BACK, -BACK + 0.06, Y(2.7), Y(3.0));
      cb.box(whiteP, F, c - 0.04, c + 0.04, -BACK, -BACK + 0.06, Y(0.3), Y(2.7));
      cb.box(stone, F, i * W, (i + 1) * W, -BACK, -BACK + 0.06, Y(0), Y(0.3));
    }
    cb.box(paintMat('#ebe9e3', 0.9, 0), F, 0, L, -BACK, 0, Y(G - 0.02), Y(G));    // arcade ceiling
    cb.box(paintMat('#d9d5cc', 0.85, 0), F, 0, L, -BACK, 0, Y(-0.3), Y(0.06));    // arcade floor
    cb.solid(F, 0, L, -BACK, 0, Y(0), Y(G));
    // the upper floors, bay by bay
    for (let f = 0; f < NF; f++) {
      const y0 = G + f * FL;
      cb.box(whiteP, F, 0, L, 0, 0.12, Y(y0 + 0.05), Y(y0 + 0.2));
      for (let i = 0; i < n; i++, k++) {
        const c = i * W + W / 2, kind = (k + f) % 4;
        if (kind === 0) {
          // a recessed loggia under a round arch
          cb.box(paintMat('#e4e1da', 0.9, 0), F, c - 1.2, c + 1.2, -0.02, 0.01, Y(y0 + 0.3), Y(y0 + 2.5));
          cb.box(shut, F, c - 0.5, c + 0.5, 0.0, 0.03, Y(y0 + 1.0), Y(y0 + 2.2));
          const sh = new THREE.Shape(); sh.moveTo(-1.3, y0 + 1.4); sh.lineTo(1.3, y0 + 1.4); sh.lineTo(1.3, y0 + 2.7); sh.lineTo(-1.3, y0 + 2.7); sh.closePath();
          const h = new THREE.Path(); h.moveTo(1.05, y0 + 1.6); h.absarc(0, y0 + 1.6, 1.05, 0, Math.PI, false); h.closePath(); sh.holes.push(h);
          const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 12 });
          cb.geo(whiteP, eg, F, c, 0.01, g);
          cb.box(whiteP, F, c - 1.2, c + 1.2, 0.0, 0.12, Y(y0 + 0.2), Y(y0 + 1.0));
          cb.box(blue, F, c - 1.2, c + 1.2, 0.0, 0.14, Y(y0 + 1.0), Y(y0 + 1.06));
        } else if (kind === 2) {
          // a bow window glazed in a blue-framed grid
          cb.box(gl, F, c - 1.3, c + 1.3, 0.0, 0.45, Y(y0 + 0.8), Y(y0 + 2.3));
          cb.box(whiteP, F, c - 1.4, c + 1.4, 0.0, 0.55, Y(y0 + 0.5), Y(y0 + 0.8));
          cb.box(whiteP, F, c - 1.4, c + 1.4, 0.0, 0.55, Y(y0 + 2.3), Y(y0 + 2.45));
          for (let m = 0; m <= 4; m++) cb.box(blue, F, c - 1.3 + m * 0.65 - 0.03, c - 1.3 + m * 0.65 + 0.03, 0.44, 0.48, Y(y0 + 0.8), Y(y0 + 2.3));
          cb.box(blue, F, c - 1.3, c + 1.3, 0.44, 0.48, Y(y0 + 1.95), Y(y0 + 2.0));
        } else {
          // a window with a pink surround and a roller shutter; a white-railed balcony on odd bays
          cb.box(pink, F, c - 0.7, c + 0.7, 0.0, 0.05, Y(y0 + 0.75), Y(y0 + 2.25));
          cb.box(gl, F, c - 0.55, c + 0.55, 0.0, 0.06, Y(y0 + 0.9), Y(y0 + 2.1));
          cb.box(shut, F, c - 0.55, c + 0.55, 0.0, 0.07, Y(y0 + 1.6), Y(y0 + 2.1));
          if (kind === 3) {
            cb.box(whiteP, F, c - 1.0, c + 1.0, 0, 0.8, Y(y0 + 0.05), Y(y0 + 0.2));
            for (let m = 0; m <= 10; m++) cb.box(whiteP, F, c - 1.0 + m * 0.2 - 0.015, c - 1.0 + m * 0.2 + 0.015, 0.76, 0.79, Y(y0 + 0.2), Y(y0 + 1.05));
            cb.box(blue, F, c - 1.0, c + 1.0, 0.74, 0.81, Y(y0 + 1.05), Y(y0 + 1.1));
          }
        }
      }
    }
    }
  }
}

const mod: RefModule = { name: 'exercito-arcadas', ids: LOTS.map((l) => l.id), build };
export default mod;

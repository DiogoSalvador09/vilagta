// Facing batch 10: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';
import { paintMat, textTex } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  701286157: { a: [-280.7, -336.8], b: [-278.1, -326.7], L: 10.4, h: [5.6, 7.8], ring: [[-245.1, -335.5], [-266.4, -329.9], [-278.1, -326.7], [-280.7, -336.8], [-247.8, -345.4]] },
  701286158: { a: [-283.3, -346.8], b: [-280.7, -336.8], L: 10.3, h: [3, 8], ring: [[-247.8, -345.4], [-280.7, -336.8], [-283.3, -346.8], [-250.3, -355]] },
  701286159: { a: [-288.3, -363.9], b: [-285.5, -353.7], L: 10.6, h: [6.6, 7.7], ring: [[-285.5, -353.7], [-288.3, -363.9], [-255.1, -372.8], [-252.3, -362.5]] },
  701286160: { a: [-291.1, -374.4], b: [-288.3, -363.9], L: 10.9, h: [6.5, 7.9], ring: [[-288.3, -363.9], [-291.1, -374.4], [-257.8, -383.2], [-255.1, -372.8]] },
  701541706: { a: [-587.7, -389.4], b: [-580.2, -392.8], L: 8.2, h: [6.5, 7.6], ring: [[-580.2, -392.8], [-587.7, -389.4], [-594.6, -404.1], [-587.2, -407.6]] },
  701541708: { a: [-602, -382.9], b: [-594.7, -386.3], L: 8.1, h: [6.5, 7.8], ring: [[-594.7, -386.3], [-602, -382.9], [-608.9, -397.7], [-601.5, -401]] },
  701599302: { a: [-396.1, -368.7], b: [-390.8, -348.3], L: 21.1, h: [8.1, 9.4], ring: [[-396.1, -368.7], [-392, -369.8], [-391, -366.2], [-387.9, -367], [-388.8, -370.7], [-387.6, -371], [-384, -356.8], [-382.4, -350.6], [-390.8, -348.3]] },
  701599305: { a: [-354.2, -380.4], b: [-360.1, -378.8], L: 6.1, h: [4.4, 4.7], ring: [[-365.7, -377.2], [-364.8, -377.4], [-363.7, -373.5], [-359, -374.9], [-360.1, -378.8], [-354.2, -380.4], [-351, -367.7], [-350, -363.9], [-360.8, -359.1]] },
  705776577: { a: [-1061.5, -193.4], b: [-1043.7, -200.8], L: 19.3, h: [2.8, 8.2], ring: [[-1043.7, -200.8], [-1061.5, -193.4], [-1073.6, -220.9], [-1056.3, -225.9]] },
  705776580: { a: [-1090.5, -180.9], b: [-1080.9, -185.3], L: 10.6, h: [2.8, 7.2], ring: [[-1080.9, -185.3], [-1090.5, -180.9], [-1103.1, -212.1], [-1093.3, -215.4]] },
  705776581: { a: [-1099.8, -176.9], b: [-1090.5, -180.9], L: 10.1, h: [2.7, 8.2], ring: [[-1090.5, -180.9], [-1099.8, -176.9], [-1112.5, -207.9], [-1103.1, -212.1]] },
};
const S: Record<number, FrontSpec> = {
  701286157: { wall: '#f6f6f3', dado: [1.1, '#b0405a'], band: '#a8303a', row: 'G:#7a2e48 p:#8a3048 c:#3a3d40', parapet: 0.4, floors: 0, eaveH: 4.6 },
  701286158: { wall: '#f2efe6', dado: [1.0, '#565c66'], row: 'G:#8ea566 G:#8ea566 c:#6a3a28 -', parapet: 0.4, floors: 0 },
  701286159: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'p:#f2f2ee s:#c8a070 s:#c8a070 c:#e6e4dc', parapet: 0.4, floors: 0, eaveH: 4.6 },
  701286160: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'o o c:#e6e4dc', parapet: 0.4, floors: 0, eaveH: 4.6 },
  701541706: { wall: '#f7f7f5', dado: [0.3, '#d9d7d0'], row: 'g:#7d8285 P G:#80868a', up: 'w - -', parapet: 0.4 },
  701541708: { wall: '#f7f7f5', dado: [0.3, '#d9d7d0'], row: 'g:#7d8285 P G:#80868a', up: 'w - -', parapet: 0.4 },
  701599302: { wall: '#f6f6f3', dado: [0.9, '#5a8fd6'], row: '- - d:#8a8f94 g:#e4e5e3 - -', parapet: 0.4 },
  701599305: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'o c:#e6e6e4', parapet: 0.3, floors: 0 },
  705776577: { wall: '#f4f1e6', dado: [0.3, '#d9d7d0'], row: '- - l:#6a3a22 - p:#6a3a22 G:#6a3a22 - - - -', up: '- - B:#6a3a22 - c:#3a3d40 l:#6a3a22 - - - -', bal: '#2a2a2a', eave: true, eaveH: 6.0 },
  705776580: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'l:#4a2e22 P P', up: 'l:#4a2e22 c:#2a2a2a -', eave: true, eaveH: 6.0 },
  705776581: { wall: '#efe4bf', dado: [0.3, '#d9d7d0'], row: 'G:#5a3a28 d:#5a3a28 l:#4a2e22', up: 'l:#4a2e22 - l:#4a2e22', bal: '#f4f4f1', balSolid: '#f4f4f1', balFull: true, eave: true, eaveH: 6.0 },
};

// 701599302's north side at the Rua da Estação Velha corner (audit round 57, pano (-399.6, -376) looking 165, data/sv-look
// r57_4): white on the blue base like its front; by the corner a framed azulejo tile panel (a bird in a blue roundel,
// drawn generic) over a small plaque; on the recessed part a barred window under a small cream awning, a louvred window
// above it
function northSide(cb: CB) {
  const ring = D[701599302].ring, wall = mats.plaster('#f6f6f3'), base = { y: 0.9, m: paintMat('#3f78c8', 0.6, 0) };
  const c = house(cb, { a: [-392, -369.8], b: [-396.1, -368.7], ring, mass: false, roof: false, eave: 8.1, wall, base, openings: [] });
  cb.plane(textTex(280, 380, (x) => {
    x.fillStyle = '#d8902a'; x.fillRect(0, 0, 280, 380); x.fillStyle = '#2a4a9a'; x.fillRect(10, 10, 260, 360); x.fillStyle = '#f2efe6'; x.fillRect(24, 24, 232, 332);
    x.strokeStyle = '#2a4a9a'; x.lineWidth = 6; x.beginPath(); x.arc(140, 150, 70, 0, 7); x.stroke(); x.fillStyle = '#5a6a8a'; x.beginPath(); x.ellipse(140, 155, 38, 22, -0.3, 0, 7); x.fill(); x.beginPath(); x.arc(170, 128, 14, 0, 7); x.fill();
    x.fillStyle = '#2a4a9a'; x.font = '18px Georgia'; for (let i = 0; i < 4; i++) x.fillRect(60, 250 + i * 22, 160, 4);
  }), c.F, 2.4, 0.04, c.g + 3.0, 1.4, 1.9);
  cb.plane(textTex(160, 110, (x) => { x.fillStyle = '#6a6a66'; x.fillRect(0, 0, 160, 110); x.fillStyle = '#d8d6cc'; x.fillRect(6, 6, 148, 98); x.fillStyle = '#4a4a46'; for (let i = 0; i < 5; i++) x.fillRect(18, 20 + i * 16, 124, 4); }), c.F, 2.4, 0.04, c.g + 1.8, 0.8, 0.55);
  const r = house(cb, { a: [-387.9, -367], b: [-391, -366.2], ring, mass: false, roof: false, eave: 8.1, wall, base, openings: [
    { kind: 'win', s: 1.6, w: 1.4, y0: 1.0, h: 1.0, col: '#2a2c2e', fill: 'bars', frame: { c: '#f6f6f3', w: 0.06 } },
    { kind: 'win', s: 1.6, w: 1.2, y0: 3.7, h: 1.0, col: '#f6f6f3', fill: 'louvres', frame: { c: '#e8e6e0', w: 0.08 } }] });
  const cream = paintMat('#efe6d6', 0.8, 0);
  cb.box(cream, r.F, 0.75, 2.45, 0.05, 0.75, r.g + 2.25, r.g + 2.35); cb.box(cream, r.F, 0.75, 2.45, 0.7, 0.75, r.g + 2.0, r.g + 2.3);
}

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); northSide(cb); }

const mod: RefModule = { name: 'facing-fb10', ids: [701286157, 701286158, 701286159, 701286160, 701541706, 701541708, 701599302, 701599305, 705776577, 705776580, 705776581], build };
export default mod;

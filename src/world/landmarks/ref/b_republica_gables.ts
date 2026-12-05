// Avenida da República, north end: the row of gabled single-storey houses (OSM 1585834952..1585834956), from
// Ricardo's photo folder (Street View 2026-05). Each plot is 9 m wide on the street (west); the house stands ~3 m
// back behind a low wall of white pierced breeze blocks with a gate. A white house with its tile roof's gable to the
// street (a small round vent high in it); in front, a gabled porch with a pointed opening (its trim white, red-brown
// or cream, house by house); a window either side with coloured frames.
import * as THREE from 'three';
import { paintMat, textTex, tileMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const LOTS: { id: number; ring: P[]; trim: string; frame: string }[] = [
  { id: 1585834952, ring: [[922.8, -527.4], [925.0, -536.4], [946.4, -531.2], [944.2, -522.2]], trim: '#f4f4f1', frame: '#2f6a46' },
  { id: 1585834953, ring: [[925.0, -536.4], [927.2, -545.4], [948.6, -540.2], [946.4, -531.2]], trim: '#f4f4f1', frame: '#6b3a26' },
  { id: 1585834954, ring: [[927.2, -545.4], [929.4, -554.4], [950.8, -549.2], [948.6, -540.2]], trim: '#9c3a2c', frame: '#2f6a46' },
  { id: 1585834955, ring: [[929.4, -554.4], [931.6, -563.4], [953.0, -558.2], [950.8, -549.2]], trim: '#e8d9b4', frame: '#6b3a26' },
  { id: 1585834956, ring: [[931.6, -563.4], [933.8, -572.4], [955.2, -567.2], [953.0, -558.2]], trim: '#f4f4f1', frame: '#6b3a26' },
];
const SET = 3.0, EAVE = 3.0, RIDGE = 5.3, DEPTH = 14;

function blockTex() {
  const t = textTex(128, 128, (x) => {
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'destination-out';
    for (const [cx, cy] of [[32, 32], [96, 32], [32, 96], [96, 96]]) {
      x.beginPath(); x.arc(cx, cy, 20, 0, Math.PI * 2); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#f3f2ee'; for (const [cx, cy] of [[32, 32], [96, 32], [32, 96], [96, 96]]) { x.beginPath(); x.arc(cx, cy, 8, 0, Math.PI * 2); x.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function build(cb: CB) {
  const white = mats.plaster('#f5f5f2'), whiteP = paintMat('#f5f5f2', 0.85, 0);
  const roof = (tileMat('#b9694a') as THREE.MeshStandardMaterial).clone(); roof.side = THREE.DoubleSide; cb.b.setUV(roof, 1, true);
  const blocks = new THREE.MeshStandardMaterial({ map: blockTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }); cb.b.setUV(blocks, 1, true);
  for (const lot of LOTS) {
    const [A, B, C, D] = lot.ring;   // A-B the street front (north -> south), C-D the back
    const dir = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const depth = Math.hypot(D[0] - A[0], D[1] - A[1]), k0 = SET / depth, k1 = Math.min(1, (SET + DEPTH) / depth);
    const a = dir(A, D, k0), b = dir(B, C, k0), c = dir(B, C, k1), d = dir(A, D, k1);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), M = L / 2;
    const fr = { c: lot.trim, w: 0.12 };
    const h = house(cb, {
      a: b, b: a, ring: [a, b, c, d], eave: EAVE, wall: white, plinth: { y: 0.35, c: '#dad7cf' }, roof: false,
      openings: [
        { kind: 'win', s: 1.7, w: 1.2, y0: 0.95, h: 1.3, col: lot.frame, fill: 'iron', frame: fr },
        { kind: 'win', s: L - 1.7, w: 1.2, y0: 0.95, h: 1.3, col: lot.frame, fill: 'iron', frame: fr },
        { kind: 'door', s: M, w: 1.0, y0: 0, h: 2.2, col: '#5b3826', fill: 'panels', frame: 'none' },
      ],
    });
    const F = h.F, g = h.g, Y = (y: number) => g + y;
    // the gabled roof, its ridge running back from the street; the front and back gable walls
    { const pos: number[] = [], uv: number[] = [];
      const P3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
      const quad = (q: number[][], u: number[][]) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); uv.push(...u[i]); } };
      const ov = 0.35, dd = DEPTH + 0.3, sl = Math.hypot(M + ov, RIDGE - EAVE + ov * 0.47);
      quad([P3(-ov, ov, EAVE - ov * 0.47), P3(M, ov, RIDGE), P3(M, -dd, RIDGE), P3(-ov, -dd, EAVE - ov * 0.47)], [[0, 0], [sl / 1.6, 0], [sl / 1.6, dd / 1.6], [0, dd / 1.6]]);
      quad([P3(L + ov, ov, EAVE - ov * 0.47), P3(M, ov, RIDGE), P3(M, -dd, RIDGE), P3(L + ov, -dd, EAVE - ov * 0.47)], [[0, 0], [sl / 1.6, 0], [sl / 1.6, dd / 1.6], [0, dd / 1.6]]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
      cb.b.add(roof, geo); }
    for (const o of [0.0, -DEPTH]) {
      const sh = new THREE.Shape(); sh.moveTo(-M, EAVE - 0.02); sh.lineTo(M, EAVE - 0.02); sh.lineTo(0, RIDGE - 0.05); sh.closePath();
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); eg.translate(0, 0, -0.3);
      cb.geo(whiteP, eg, F, M, o, g);
    }
    // the white fascia boards along the front gable
    for (const sx of [-1, 1]) {
      const len = Math.hypot(M + 0.35, RIDGE - EAVE), ang = Math.atan2(RIDGE - EAVE, M + 0.35);
      const bx = new THREE.BoxGeometry(len, 0.18, 0.06); bx.rotateZ(sx < 0 ? ang : -ang);
      cb.geo(whiteP, bx, F, M + sx * (M + 0.35) / 2, 0.36, Y((EAVE + RIDGE) / 2 - 0.15));
    }
    cb.cyl(paintMat('#3a3a38', 0.6, 0), F, M, 0.02, 0.17, 0.17, Y(RIDGE - 1.15), Y(RIDGE - 1.13), 16);
    // the porch: two piers, a pointed gable front with a pointed opening, a small gabled roof
    { const PW = 1.45, PD = 1.6, PH = 2.55, PK = 3.75, trim = paintMat(lot.trim, 0.7, 0);
      for (const sx of [-1, 1]) cb.box(whiteP, F, M + sx * PW - 0.2, M + sx * PW + 0.2, 0, PD, Y(0), Y(PH));
      const sh = new THREE.Shape(); sh.moveTo(-PW - 0.2, PH - 0.4); sh.lineTo(PW + 0.2, PH - 0.4); sh.lineTo(PW + 0.2, PH); sh.lineTo(0, PK); sh.lineTo(-PW - 0.2, PH); sh.closePath();
      const hole = new THREE.Path(); hole.moveTo(-PW + 0.2, PH - 0.4); hole.lineTo(PW - 0.2, PH - 0.4); hole.lineTo(0, PK - 0.45); hole.closePath(); void hole;
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); cb.geo(whiteP, eg, F, M, PD - 0.3, g);
      // the pointed opening: piers rise into a triangle (the wall above the lintel is cut back as a pointed arch)
      const tri = new THREE.Shape(); tri.moveTo(-PW + 0.2, 0); tri.lineTo(PW - 0.2, 0); tri.lineTo(0, 1.15); tri.closePath();
      cb.geo(paintMat('#cfcbc2', 0.9, 0), new THREE.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: false }), F, M, PD + 0.005, Y(PH - 0.4));
      // its coloured trim: a band round the gable edge
      for (const sx of [-1, 1]) {
        const len = Math.hypot(PW + 0.3, PK - PH), ang = Math.atan2(PK - PH, PW + 0.3);
        const bx = new THREE.BoxGeometry(len, 0.2, 0.06); bx.rotateZ(sx < 0 ? ang : -ang);
        cb.geo(trim, bx, F, M + sx * (PW + 0.3) / 2, PD + 0.03, Y((PH + PK) / 2 + 0.05));
        cb.box(trim, F, M + sx * PW - 0.22, M + sx * PW + 0.22, PD, PD + 0.05, Y(0), Y(PH - 0.4));
      }
      const pos: number[] = [];
      const P3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
      for (const sx of [-1, 1]) { const q = [P3(M + sx * (PW + 0.3), PD, PH - 0.1), P3(M, PD, PK), P3(M, 0, PK), P3(M + sx * (PW + 0.3), 0, PH - 0.1)]; for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      cb.b.add(paintMat('#b9694a', 0.8, 0), geo);
      cb.box(paintMat('#d9d5cc', 0.8, 0), F, M - PW, M + PW, 0, PD, Y(-0.3), Y(0.15));
    }
    // the yard wall on the street line: pierced breeze blocks over a solid course, the gate
    { const Fy = h.F, yo = SET, gate0 = M - 0.6, gate1 = M + 0.6;
      for (const [s0, s1] of [[0, gate0], [gate1, L]] as const) {
        cb.box(whiteP, Fy, s0, s1, yo - 0.1, yo + 0.1, Y(0), Y(0.35));
        const w = s1 - s0, pg = new THREE.PlaneGeometry(w, 0.6), uvA = pg.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uvA.count; i++) uvA.setXY(i, (uvA.getX(i) * w) / 0.4, (uvA.getY(i) * 0.6) / 0.4);
        for (const o of [yo - 0.08, yo + 0.08]) { const [x, z] = Fy.W((s0 + s1) / 2, o); const m = new THREE.Matrix4().makeRotationY(Fy.rot).setPosition(x, Y(0.65), z); cb.b.add(blocks, pg.clone(), m); }
        cb.box(whiteP, Fy, s0, s1, yo - 0.12, yo + 0.12, Y(0.95), Y(1.03));
        cb.solid(Fy, s0, s1, yo - 0.1, yo + 0.1, Y(0), Y(1.03));
      }
      for (const s of [gate0 - 0.15, gate1]) cb.box(whiteP, Fy, s, s + 0.15, yo - 0.15, yo + 0.15, Y(0), Y(1.25));
      for (let k = 0; k <= 8; k++) cb.box(paintMat('#2c2a28', 0.5, 0.4), Fy, gate0 + k * 0.15 - 0.012, gate0 + k * 0.15 + 0.012, yo - 0.01, yo + 0.01, Y(0.05), Y(1.1));
      cb.box(paintMat('#d9d5cc', 0.8, 0), Fy, 0, L, 0, yo, Y(-0.3), Y(0.05));
    }
  }
}

const mod: RefModule = { name: 'republica-gables', ids: LOTS.map((l) => l.id), build };
export default mod;

// Rua do Exército, east side: the long modernist slab of flats (OSM 376049126..376049130), from Ricardo's photo folder
// (Street View 2026-05). One white frame of floor slabs and cross walls; in each bay a flat's wall painted its own
// pastel colour (pink, orange, blue, teal, lavender, yellow...), two roller-shuttered windows, a balcony whose parapet
// is a pierced panel in a colour of its own; tall stair towers screened in white breeze blocks between every second
// bay. The ground floor is raised behind a low white wall with planters, steps up to the doors.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const LOTS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 376049126, a: [-454.7, -112.9], b: [-458.4, -126.8], ring: [[-466.2, -110.0], [-469.9, -123.9], [-458.4, -126.8], [-454.7, -112.9]] },
  { id: 376049127, a: [-458.4, -126.8], b: [-462.6, -143.4], ring: [[-469.9, -123.9], [-474.1, -140.3], [-462.6, -143.4], [-458.4, -126.8]] },
  { id: 376049128, a: [-462.6, -143.4], b: [-465.9, -156.6], ring: [[-474.1, -140.3], [-477.6, -153.5], [-465.9, -156.6], [-462.6, -143.4]] },
  { id: 376049129, a: [-465.9, -156.6], b: [-468.8, -167.9], ring: [[-477.6, -153.5], [-480.5, -164.8], [-468.8, -167.9], [-465.9, -156.6]] },
  { id: 376049130, a: [-468.8, -167.9], b: [-473.0, -184.6], ring: [[-480.5, -164.8], [-484.6, -181.7], [-473.0, -184.6], [-468.8, -167.9]] },
];
const G0 = 0.9, FL = 2.85, NF = 4, EAVE = G0 + NF * FL + 0.3;
const FADE = (c: string) => '#' + new THREE.Color(c).lerp(new THREE.Color('#f4f1e8'), 0.3).getHexString();
const COLS = ['#c65a92', '#e9a13a', '#2f5fc2', '#e09aa4', '#9fc4e2', '#7ccfbd', '#b5b2d6', '#e7d66e', '#c7d79e', '#a2a6ae', '#f0dfae', '#e98e5c'];

function pierced(c: string) {
  const t = textTex(128, 32, (x) => {
    x.fillStyle = c; x.fillRect(0, 0, 128, 32); x.fillStyle = 'rgba(40,40,40,0.75)';
    for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(8 + k * 16 + (r ? 8 : 0), 9 + r * 14, 4, 0, 7); x.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function breeze() {
  const t = textTex(64, 64, (x) => {
    x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5b5f63';
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) x.fillRect(4 + k * 32 + (r % 2 ? 8 : 0), 3 + r * 16, 16, 10);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function build(cb: CB) {
  const white = mats.plaster('#f1f0eb'), whiteP = paintMat('#f1f0eb', 0.85, 0), shutter = paintMat('#e9e7e0', 0.6, 0);
  const glass = paintMat('#3d464c', 0.2, 0.3);
  const bz = new THREE.MeshStandardMaterial({ map: breeze(), roughness: 0.9 }); cb.b.setUV(bz, 0.35);
  let bay = 0;
  for (const lot of LOTS) {
    const h = house(cb, { a: lot.a, b: lot.b, ring: lot.ring, eave: EAVE, parapet: EAVE + 0.4, wall: white, plinth: { y: G0, c: '#e6e4dd' }, openings: [] });
    const F = h.F, L = h.L, g = h.g, Y = (v: number) => g + v;
    const n = Math.max(2, Math.round(L / 6.2)), W = L / n;
    for (let i = 0; i < n; i++, bay++) {
      const s0 = i * W, s1 = s0 + W, tower = bay % 3 === 2;
      if (tower) {
        // the stair tower: a breeze-block screen standing proud, the entrance below
        cb.box(bz, F, s0 + W / 2 - 1.0, s0 + W / 2 + 1.0, 0.0, 0.35, Y(G0 + FL), Y(EAVE + 0.4));
        cb.box(paintMat('#dcdad3', 0.8, 0), F, s0 + W / 2 - 1.1, s0 + W / 2 + 1.1, 0, 0.3, Y(G0 + FL - 0.4), Y(G0 + FL));
        cb.box(paintMat('#f3f2ee', 0.4, 0), F, s0 + W / 2 - 0.55, s0 + W / 2 + 0.55, -0.15, -0.05, Y(G0), Y(G0 + 2.2));
        for (let k = 0; k < 4; k++) cb.box(whiteP, F, s0 + W / 2 - 0.9, s0 + W / 2 + 0.9, 0.3 + k * 0.3, 0.6 + k * 0.3, Y(0), Y(G0 - k * 0.22));
      }
      for (let f = 0; f < NF; f++) {
        const y0 = G0 + f * FL, c = COLS[(bay * 5 + f * 7) % COLS.length], c2 = COLS[(bay * 3 + f * 5 + 4) % COLS.length];
        const a0 = s0 + 0.25, a1 = s1 - 0.25, mid = (a0 + a1) / 2;
        if (!(tower && f > 0)) cb.box(paintMat(FADE(c), 0.85, 0), F, a0 + 1.1, a1 - 1.1, 0.0, 0.03, Y(y0 + 0.1), Y(y0 + FL - 0.25));
        for (const ws of tower && f > 0 ? [a0 + 0.7, a1 - 0.7] : [a0 + 0.6, a1 - 0.6]) {
          cb.box(glass, F, ws - 0.5, ws + 0.5, -0.02, 0.01, Y(y0 + 0.8), Y(y0 + 2.2));
          cb.box(shutter, F, ws - 0.5, ws + 0.5, 0.0, 0.03, Y(y0 + 1.5), Y(y0 + 2.2));
        }
        // the floor slab edge
        cb.box(whiteP, F, s0, s1, 0, f === 0 ? 0.2 : 1.15, Y(y0 - 0.2), Y(y0 + 0.05));
        if (f > 0) {
          // balcony with a pierced coloured parapet (the tower bays have none: the screen fills them)
          const pm = new THREE.MeshStandardMaterial({ map: pierced(FADE(c2)), roughness: 0.8 }); cb.b.setUV(pm, 1, true);
          const segs: [number, number][] = tower ? [[a0, mid - 1.05], [mid + 1.05, a1]] : [[a0, a1]];
          for (const [p0, p1] of segs) {
            if (p1 - p0 < 0.5) continue;
            const pg = new THREE.PlaneGeometry(p1 - p0, 0.75), uv = pg.attributes.uv as THREE.BufferAttribute;
            for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) * (p1 - p0)) / 1.6);
            const [x, z] = F.W((p0 + p1) / 2, 1.16), m4 = new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(y0 + 0.45), z);
            cb.b.add(pm, pg, m4);
            cb.box(whiteP, F, p0, p1, 1.08, 1.15, Y(y0 + 0.05), Y(y0 + 0.08));
            cb.box(whiteP, F, p0, p1, 1.05, 1.2, Y(y0 + 0.82), Y(y0 + 0.9));
          }
        }
        // the cross walls between bays
        cb.box(whiteP, F, s0, s0 + 0.18, 0, 1.15, Y(y0), Y(y0 + FL));
      }
      cb.box(whiteP, F, s1 - 0.18, s1, 0, 1.15, Y(G0), Y(G0 + NF * FL));
    }
    // the roof slab edge, the raised ground floor's low wall and planter
    cb.box(whiteP, F, -0.05, L + 0.05, 0, 1.2, Y(EAVE - 0.3), Y(EAVE + 0.4));
    cb.box(whiteP, F, 0, L, 2.4, 2.65, Y(-0.2), Y(G0 + 0.1));
    cb.box(paintMat('#6f6a5e', 0.95, 0), F, 0, L, 1.6, 2.4, Y(-0.2), Y(G0 - 0.05));
    cb.box(paintMat('#e4e2da', 0.9, 0), F, 0, L, 0.2, 1.6, Y(-0.2), Y(G0));
    cb.solid(F, 0, L, 0, 2.65, Y(0), Y(G0 + 0.1));
  }
}

const mod: RefModule = { name: 'exercito-bloco', ids: LOTS.map((l) => l.id), build };
export default mod;

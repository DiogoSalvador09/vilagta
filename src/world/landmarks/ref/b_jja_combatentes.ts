// The south end of the block between Rua Jacinto José de Andrade and Rua Dr. António Passos, down to Rua dos
// Combatentes da Grande Guerra, from Diogo's photos (Street View 2026-05), on the align.json fronts.
//  - Jacinto 82 (OSM 606411049): white single storey, a blue plinth and a blue frame line round the front, the wooden
//    door, a window with white louvres in a blue surround, a slatted vent in the parapet.
//  - Jacinto 80 (606411048): white; the wooden door "74" with its glazed arched light, the mailboxes, a window with
//    brown louvres.
//  - Jacinto 78 (606411047): a cleared lot: green netting on a fence, a ruined gable wall left standing.
//  - Jacinto 76 (606411045 + 606411046, the corner with Combatentes): white over a grey stone-tile plinth, a grey band
//    under the parapet; on Combatentes a window with dark brown louvres and the door behind its iron grille.
//  - António Passos 55 (606411059): a cleared lot behind a white mesh fence, broken brick walls to the sides.
//  - António Passos 49 / 51 (606411044 + 606411058): the light blue art-deco corner house, its front on Combatentes:
//    white base with three thin blue lines, the blue wall, a window with open white louvred shutters, white bands
//    with two blue lines under the parapet.
import * as THREE from 'three';
import { Fr, type P, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** A cleared lot along a front: a fence (posts + netting) and ragged brick walls along the two sides. */
function lot(cb: CB, a: P, b: P, side0: P, side1: P, net: string, opacity: number) {
  const F = Fr.on(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = cb.ground(a);
  const post = paintMat('#56605a', 0.5, 0.4);
  const m = new THREE.MeshStandardMaterial({ color: net, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  for (let s = 0; s <= L + 0.01; s += L / 4) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + 2.0);
  cb.panel(m, F, 0, L, g + 0.05, g + 1.95);
  cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.0);
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(128, 128, (x) => {
    x.fillStyle = '#b8a493'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 3; c++) { x.fillStyle = (r + c) % 3 ? '#a4553c' : '#b56a4c'; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 16 + 2, 60, 12); }
  })) });
  cb.b.setUV(brick, 0.9);
  for (const [p, q] of [[a, side0], [b, side1]] as const) {
    const Fw = Fr.on(p, q), Lw = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let s = 0.3; s < Lw - 0.5; s += 1.0) { const h = 1.4 + 1.5 * Math.abs(Math.sin(s * 1.3 + p[0])); cb.box(brick, Fw, s, Math.min(Lw, s + 1.0), -0.12, 0.12, g - 0.2, g + h); cb.solid(Fw, s, Math.min(Lw, s + 1.0), -0.12, 0.12, g - 0.2, g + h); }
  }
}

function build(cb: CB) {
  const white = mats.plaster('#f6f5f1'), blue = '#2f6fc6';
  // ---- Jacinto 82 ----
  const h82 = house(cb, {
    a: [-140.6, 179.1], b: [-139.3, 183.6], ring: [[-140.6, 179.1], [-139.3, 183.6], [-127.5, 180.2], [-128.4, 177.0], [-128.7, 176.1]],
    eave: 3.6, parapet: 4.2, wall: white, plinth: { y: 0.95, c: blue },
    bands: [{ y0: 3.0, y1: 3.12, c: blue }, { y0: 0.95, y1: 3.12, c: blue, s0: 0.25, s1: 0.37 }, { y0: 0.95, y1: 3.12, c: blue, s0: 4.33, s1: 4.45 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.2, col: '#5b3a26', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 2.9, w: 1.15, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: blue, w: 0.12, sill: true } },
    ],
  });
  cb.box(paintMat('#9a6a3e', 0.7, 0), h82.F, 1.6, 3.2, -0.22, -0.2, h82.g + 3.65, h82.g + 4.0);
  // ---- Jacinto 80 ----
  house(cb, {
    a: [-139.3, 183.6], b: [-137.9, 188.8], ring: [[-139.3, 183.6], [-137.9, 188.8], [-126.1, 185.5], [-127.5, 180.2]],
    eave: 3.6, parapet: 4.2, wall: white, plinth: { y: 0.4, c: '#e1ded5' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.3, col: '#6b4428', fill: 'panels', frame: { c: '#ecebe5', w: 0.08 }, arch: 0.25 },
      { kind: 'win', s: 3.9, w: 1.15, y0: 0.95, h: 1.25, col: '#5f3a26', fill: 'louvres', frame: { c: '#ecebe5', w: 0.08, sill: true } },
    ],
  });
  // ---- Jacinto 78: the cleared lot ----
  lot(cb, [-137.9, 188.8], [-136.6, 193.6], [-126.1, 185.5], [-124.8, 190.3], '#2f5a3b', 0.7);
  // ---- Jacinto 76: the Combatentes corner (its Jacinto face plain, the front on Combatentes) ----
  const ring76: P[] = [[-136.6, 193.6], [-135.1, 198.8], [-122.5, 195.3], [-122.6, 189.7], [-124.8, 190.3]];
  house(cb, {
    a: [-135.1, 198.8], b: [-122.5, 195.3], ring: ring76, eave: 4.3, parapet: 4.9,
    wall: mats.weathered('#f4f2ec'), wallUV: 3, base: { y: 0.95, m: mats.tiles('#8e8a82', 0.3), uv: 0.3 },
    bands: [{ y0: 4.05, y1: 4.3, c: '#9a9a94', p: 0.06 }],
    openings: [
      { kind: 'win', s: 4.6, w: 1.0, y0: 1.2, h: 1.55, col: '#3d2a1f', fill: 'louvres', frame: { c: '#9a9a94', w: 0.1, sill: true } },
      { kind: 'door', s: 11.3, w: 0.95, y0: 0.05, h: 2.4, col: '#2a2522', fill: 'iron', frame: { c: '#ecebe5', w: 0.08 } },
    ],
  });
  house(cb, { a: [-136.6, 193.6], b: [-135.1, 198.8], ring: ring76, mass: false, roof: false, eave: 4.3, parapet: 4.9, wall: mats.weathered('#f4f2ec'), base: { y: 0.95, m: mats.tiles('#8e8a82', 0.3) }, openings: [] });
  // ---- António Passos 55: the cleared lot ----
  lot(cb, [-114.1, 182.3], [-116.4, 173.9], [-126.1, 185.5], [-128.4, 177.0], '#dfe2df', 0.55);
  // ---- António Passos 49 / 51: the light blue art-deco corner house (front on Combatentes) ----
  const ring49: P[] = [[-120.9, 194.9], [-111.2, 192.4], [-112.8, 187.0], [-114.1, 182.3], [-126.1, 185.5], [-124.8, 190.3], [-122.6, 189.7]];
  const lb = mats.plaster('#8cc3e3');
  const h49 = house(cb, {
    a: [-120.9, 194.9], b: [-111.2, 192.4], ring: ring49, eave: 3.9, parapet: 4.7, wall: lb,
    base: { y: 0.95, m: mats.plaster('#f5f5f1') },
    bands: [0.25, 0.45, 0.65].map((yy) => ({ y0: yy, y1: yy + 0.05, c: '#5a9ccc' })).concat([{ y0: 2.95, y1: 3.15, c: '#f5f5f1' }, { y0: 3.3, y1: 3.35, c: '#f5f5f1' }, { y0: 3.5, y1: 3.55, c: '#f5f5f1' }]),
    openings: [
      { kind: 'door', s: 0.8, w: 0.9, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 6.4, w: 0.95, y0: 1.05, h: 1.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 2, frame: 'none' },
    ],
  });
  // the white louvred shutters folded open either side of the window
  for (const e of [-1, 1]) {
    const s0 = 6.4 + e * 0.475 + (e < 0 ? -0.5 : 0);
    for (let yy = 1.1; yy < 2.4; yy += 0.065) cb.box(paintMat('#f3f3ef', 0.6, 0.05), h49.F, s0, s0 + 0.5, 0.02, 0.05, h49.g + yy, h49.g + yy + 0.04);
    cb.box(paintMat('#f3f3ef', 0.6, 0.05), h49.F, s0, s0 + 0.5, 0.0, 0.06, h49.g + 1.05, h49.g + 1.1);
  }
}

const mod: RefModule = {
  name: 'jja-combatentes',
  ids: [606411049, 606411048, 606411047, 606411045, 606411046, 606411059, 606411058, 606411044],
  build,
};
export default mod;

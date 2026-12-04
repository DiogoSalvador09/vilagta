// Rua 25 de Abril, south side west of Rua João de Deus (nº 61 - 67), and João de Deus 35 - 39 on its west side,
// from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - João de Deus 39 (OSM 377307045), the corner: on 25 de Abril white with a grey rusticated panel, a grey plinth and
//    cornice, grey diamond outlines on the parapet, the window with its open burgundy louvred shutters; on João de
//    Deus the door and window in yellow surrounds.
//  - 61 (377307047): the same style: the burgundy door with its little glazed light between two rusticated panels.
//  - 63 (377303003): white, grey frames: the white door, the window with its roller shutter; clay vents in the parapet.
//  - 65 (377303002): white over a terracotta brick-tile plinth: the dark grille door, the dark louvred window, an AC unit.
//  - 67 (377303001): the window with open brown louvred shutters, the panelled door "73", the red glass door under its
//    pink pointed surround; a curved iron balcony upstairs.
//  - João de Deus 37 (377303005): a white single storey with dark green outlines (grille door, window), then the
//    two-storey with the pine door, the roller-shutter window, the black iron balcony and a tiled eave.
//  - João de Deus 35 (377303006): speckled granite ground floor: the white multi-pane garage doors, the white door, the
//    octagonal window; a white balustraded balcony, a French window and a little arched window upstairs.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grn = '#1f4d38';
  const rustic = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#f1f1ed'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#c9cac6'; x.fillRect(0, 30, 64, 3); x.fillRect(0, 62, 64, 2); })) });
  cb.b.setUV(rustic, 0.5);
  const diamonds = (F: Fr, g: number, s0: number, s1: number) => {
    const m = paintMat(gr, 0.7, 0);
    for (let s = s0 + 1.0; s < s1 - 0.6; s += 2.6) {
      const d = new THREE.TorusGeometry(0.42, 0.04, 2, 4).scale(1.9, 0.55, 1);
      cb.geo(m, d, F, s, 0.02, g + 3.6);
    }
  };
  const greyStyle = { eave: 3.1, parapet: 4.1, wall: W, plinth: { y: 0.5, c: gr }, bands: [{ y0: 2.85, y1: 3.1, c: gr, p: 0.06 }] };
  // ---- João de Deus 39: north face (s from the corner west) ----
  const ring39: [number, number][] = [[-166.4, 287.8], [-167.9, 281.6], [-157.9, 279.0], [-156.2, 285.2]];
  const n39 = house(cb, {
    a: ring39[2], b: ring39[1], ring: ring39, mass: false, ...greyStyle,
    bands: [...greyStyle.bands, { y0: 0.5, y1: 2.85, c: gr, s0: 0, s1: 0.5 }],
    openings: [{ kind: 'win', s: 5.0, w: 0.85, y0: 1.05, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.06 } }],
  });
  cb.box(rustic, n39.F, 0.9, n39.L, -0.01, 0.03, n39.g + 0.5, n39.g + 2.4);
  for (const e of [-1, 1]) {
    const s0 = 5.0 + e * 0.425 + (e < 0 ? -0.45 : 0);
    cb.box(paintMat('#6b2232', 0.6, 0), n39.F, s0, s0 + 0.45, 0.02, 0.06, n39.g + 1.0, n39.g + 2.3);
    for (let y = 1.05; y < 2.25; y += 0.07) cb.box(paintMat('#5a1c29', 0.6, 0), n39.F, s0 + 0.04, s0 + 0.41, 0.06, 0.07, n39.g + y, n39.g + y + 0.03);
  }
  diamonds(n39.F, n39.g, 0.5, n39.L);
  const yel = '#e6b84b';
  const e39 = house(cb, {
    a: ring39[3], b: ring39[2], ring: ring39, mass: false, roof: false, eave: 3.1, parapet: 4.1, wall: W, plinth: { y: 0.4, c: '#d7d5cf' },
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: { c: yel, w: 0.12 } },
      { kind: 'win', s: 3.5, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', frame: { c: yel, w: 0.12, sill: true }, shutter: 0.7 },
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), [n39.F.W(0.3, -0.3), n39.F.W(n39.L, -0.3), ring39[0], e39.F.W(0, -0.3)], n39.g - 0.5, n39.g + 3.1);
  // ---- 61 ----
  const h61 = house(cb, {
    a: [-167.9, 281.6], b: [-171.1, 282.5], ring: [[-167.9, 281.6], [-171.1, 282.5], [-169.0, 290.2], [-168.1, 293.7], [-165.1, 292.9], [-166.4, 287.8]], ...greyStyle,
    openings: [{ kind: 'door', s: 1.7, w: 0.8, y0: 0.05, h: 2.3, col: '#7a1d2b', fill: 'panels', frame: { c: gr, w: 0.14 } }],
  });
  cb.box(rustic, h61.F, 0, 1.15, -0.01, 0.03, h61.g + 0.5, h61.g + 2.4); cb.box(rustic, h61.F, 2.25, h61.L, -0.01, 0.03, h61.g + 0.5, h61.g + 2.4);
  cb.box(paintMat('#f4f2ee', 0.4, 0), h61.F, 1.55, 1.85, -0.2, -0.19, h61.g + 1.6, h61.g + 1.9);
  diamonds(h61.F, h61.g, 0, h61.L);
  // ---- 63 ----
  const vents = (F: Fr, g: number, s0: number) => { for (let k = 0; k < 3; k++) cb.geo(paintMat('#b4603e', 0.8, 0), new THREE.ConeGeometry(0.1, 0.16, 3), F, s0 + k * 0.22, 0.0, g + 3.6); };
  const h63 = house(cb, {
    a: [-171.1, 282.5], b: [-177.1, 284.1], ring: [[-171.1, 282.5], [-177.1, 284.1], [-175.1, 291.9], [-169.0, 290.2], [-169.4, 288.6]],
    eave: 3.2, parapet: 3.95, wall: W, plinth: { y: 0.45, c: '#a8aba9' },
    openings: [
      { kind: 'door', s: 1.3, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: { c: '#9a9e9f', w: 0.15 } },
      { kind: 'win', s: 3.2, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#9a9e9f', w: 0.15, sill: true }, shutter: 0.95 },
    ],
  });
  vents(h63.F, h63.g, 2.0);
  // ---- 65 ----
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(64, 32, (x) => {
    x.fillStyle = '#8a5a43'; x.fillRect(0, 0, 64, 32);
    for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { x.fillStyle = ['#c98a63', '#b8714e', '#d9a27a'][(r + c + 3) % 3]; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 8 + 1, 30, 6); }
  })) });
  cb.b.setUV(brick, 0.6);
  const h65 = house(cb, {
    a: [-177.1, 284.1], b: [-182.1, 285.4], ring: [[-177.1, 284.1], [-182.1, 285.4], [-179.2, 296.6], [-174.2, 295.3], [-175.1, 291.9]],
    eave: 3.2, parapet: 3.7, wall: W, base: { y: 0.55, m: brick, uv: 0.6 }, cornice: '#eeede8',
    openings: [
      { kind: 'door', s: 1.6, w: 0.95, y0: 0.05, h: 2.3, col: '#2c2320', fill: 'glass', cols: 3, rows: 6, frame: { c: '#e9e8e2', w: 0.08 } },
      { kind: 'win', s: 3.9, w: 1.0, y0: 1.0, h: 1.1, col: '#2f2b2a', fill: 'louvres', frame: 'none' },
    ],
  });
  cb.box(paintMat('#efefec', 0.5, 0.1), h65.F, 0.25, 1.0, 0, 0.28, h65.g + 2.45, h65.g + 2.95);
  // ---- 67 ----
  const h67 = house(cb, {
    a: [-182.1, 285.4], b: [-187.5, 286.8], ring: [[-182.1, 285.4], [-187.5, 286.8], [-186.2, 291.3], [-188.0, 291.8], [-187.5, 293.9], [-186.2, 298.6], [-185.2, 302.8], [-178.1, 301.0], [-179.2, 296.6]],
    eave: 6.2, wall: W, plinth: { y: 0.4, c: '#e2dccc' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: 'none' },
      { kind: 'door', s: 2.9, w: 0.95, y0: 0.05, h: 2.3, col: '#5b3824', fill: 'panels', frame: { c: '#efe7d2', w: 0.12 } },
      { kind: 'door', s: 4.75, w: 0.8, y0: 0.05, h: 2.35, col: '#b3262b', fill: 'glass', cols: 1, rows: 3, frame: { c: '#e8b5b0', w: 0.14 } },
      { kind: 'french', s: 1.6, w: 1.1, y0: 3.3, h: 2.1, col: '#5b3824', fill: 'louvres', frame: 'none' },
    ],
  });
  for (const e of [-1, 1]) { const s0 = 1.0 + e * 0.375 + (e < 0 ? -0.38 : 0); for (let y = 1.0; y < 2.1; y += 0.07) cb.box(paintMat('#5b3824', 0.6, 0), h67.F, s0, s0 + 0.38, 0.03, 0.05, h67.g + y, h67.g + y + 0.04); }
  cb.geo(paintMat('#e8b5b0', 0.7, 0), new THREE.ConeGeometry(0.62, 0.45, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.12), h67.F, 4.75, 0.05, h67.g + 2.65);
  const iron = paintMat('#1d1e20', 0.5, 0.45);
  cb.box(paintMat('#efefea', 0.7, 0), h67.F, 0.3, 3.2, 0, 0.6, h67.g + 3.15, h67.g + 3.3);
  for (let s = 0.36; s < 3.2; s += 0.11) cb.geo(iron, new THREE.TorusGeometry(0.5, 0.01, 3, 10, Math.PI / 2).rotateY(Math.PI / 2), h67.F, s, 0.1, h67.g + 3.8);
  cb.box(iron, h67.F, 0.3, 3.2, 0.58, 0.61, h67.g + 4.28, h67.g + 4.32);
  // ---- João de Deus 37 (east front, s from the south) ----
  const h37 = house(cb, {
    a: [-153.5, 295.7], b: [-156.2, 285.2], ring: [[-153.5, 295.7], [-156.2, 285.2], [-166.4, 287.8], [-165.1, 292.9], [-163.8, 298.2]],
    eave: 3.3, parapet: 3.9, wall: W, plinth: { y: 0.4, c: '#d9d7d0' },
    bands: [{ y0: 2.55, y1: 2.65, c: grn }, { y0: 3.12, y1: 3.2, c: grn }],
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 5, frame: { c: grn, w: 0.06 } },
      { kind: 'win', s: 4.0, w: 1.2, y0: 0.95, h: 1.25, col: '#efefea', frame: { c: grn, w: 0.06 }, shutter: 0.95 },
      { kind: 'door', s: 7.6, w: 0.9, y0: 0.05, h: 2.3, col: '#c99654', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 9.4, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08, sill: true }, shutter: 0.9 },
    ],
  });
  vents(h37.F, h37.g, 1.0);
  // the two-storey part rising over the north half, its iron balcony and tiled eave
  cb.box(W, h37.F, 6.3, h37.L, -3.0, 0, h37.g + 3.3, h37.g + 6.3);
  cb.box(paintMat('#efefea', 0.7, 0), h37.F, 6.8, 10.2, 0, 0.7, h37.g + 3.6, h37.g + 3.75);
  for (let s = 6.85; s < 10.2; s += 0.12) cb.box(iron, h37.F, s - 0.007, s + 0.007, 0.66, 0.68, h37.g + 3.75, h37.g + 4.75);
  cb.box(iron, h37.F, 6.8, 10.2, 0.65, 0.69, h37.g + 4.72, h37.g + 4.78);
  cb.box(paintMat('#b26b4c', 0.85, 0), h37.F, 6.2, h37.L + 0.1, -0.2, 0.35, h37.g + 6.3, h37.g + 6.45);
  // its two upstairs windows, roller shutters most of the way down
  for (const ws of [7.6, 9.4]) {
    cb.box(paintMat('#ecebe6', 0.7, 0), h37.F, ws - 0.53, ws + 0.53, 0, 0.04, h37.g + 3.85, h37.g + 5.25);
    cb.box(paintMat('#efefea', 0.6, 0.05), h37.F, ws - 0.45, ws + 0.45, 0.04, 0.05, h37.g + 4.15, h37.g + 5.17);
    cb.box(paintMat('#2f3a42', 0.15, 0.4), h37.F, ws - 0.45, ws + 0.45, 0.04, 0.045, h37.g + 3.93, h37.g + 4.15);
  }
  // ---- João de Deus 35: granite ground floor ----
  const granite = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = '#9a9c9c'; x.fillRect(0, 0, 64, 64); let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 500; i++) { x.fillStyle = r() > 0.5 ? '#c8c9c8' : '#5c5f60'; x.fillRect(r() * 64, r() * 64, 1.5, 1.5); }
  })) });
  const h35 = house(cb, {
    a: [-151.9, 301.6], b: [-153.5, 295.7], ring: [[-151.9, 301.6], [-153.5, 295.7], [-163.8, 298.2], [-164.6, 298.3], [-163.4, 303.0], [-162.7, 304.4]],
    eave: 6.2, wall: W, base: { y: 3.0, m: granite, uv: 0.6 },
    openings: [
      { kind: 'door2', s: 1.6, w: 2.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 6, rows: 3, frame: 'none' },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 4.85, w: 0.45, y0: 1.3, h: 0.6, col: '#efefea', frame: { c: '#f3f3ef', w: 0.06 } },
      { kind: 'french', s: 1.8, w: 1.1, y0: 3.3, h: 2.1, col: '#f3f3ef', fill: 'louvres', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 4.4, w: 0.55, y0: 3.9, h: 1.1, col: '#efefea', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.08 }, arch: 0.27 },
    ],
  });
  cb.box(paintMat('#efeee9', 0.7, 0), h35.F, 0, h35.L, 0, 0.8, h35.g + 3.0, h35.g + 3.2);
  for (let s = 0.12; s < h35.L - 0.05; s += 0.2) cb.geo(paintMat('#f2f1ec', 0.6, 0), new THREE.CylinderGeometry(0.05, 0.06, 0.75, 8), h35.F, s, 0.72, h35.g + 3.58);
  cb.box(paintMat('#f2f1ec', 0.6, 0), h35.F, 0, h35.L, 0.62, 0.82, h35.g + 3.95, h35.g + 4.05);
}

const mod: RefModule = {
  name: '25abril-west-61-67',
  ids: [377307045, 377307047, 377303003, 377303002, 377303001, 377303005, 377303006],
  build,
};
export default mod;

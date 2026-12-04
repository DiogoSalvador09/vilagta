// Rua Barão do Rio Zêzere 8 / 10 / 12, Rua Dr. Sousa Martins 106 / 123 / 125, Rua Almirante Cândido dos Reis 148 and
// Rua António Capa 37 / 42, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order
// the photos show them.
//  - Rio Zêzere 8 (OSM 287037317), west front (s from the north): the dark door in a slate-blue frame, marble plinth,
//    scalloped tiled eave.
//  - Rio Zêzere 10 (287037316): white, a parapet pierced with small squares over a cornice: the white door with its
//    transom in a grey frame, the window with cream louvres in a slate-blue frame; pink marble plinth.
//  - Rio Zêzere 12 (287037314): the same parapet: the window with white louvres in a wide grey frame, pink marble plinth.
//  - Sousa Martins 123 (281794254), east front (s from the south): pink with ochre mouldings: ochre corner pilasters and
//    plinth, a parapet frieze of ochre scrolls: two windows and the dark double door in eared ochre surrounds.
//  - Sousa Martins 125 (281803679): white, grey pilasters with medallions, a parapet of diamond lattice: a window, the
//    wooden door with its transom, a window, all in eared grey surrounds; grey plinth.
//  - Sousa Martins 106 (282020995), west front (s from the north): white, a tall panelled parapet: the window behind
//    brown louvres, the brown grille double door.
//  - Cândido dos Reis 148 (281794255), west front (s from the north): white under a scalloped eave, grey plinth: a blind
//    window outlined in grey, the dark double door and a window in wide grey frames.
//  - António Capa 37 (282021003), east front (s from the south): white, a grey strip, dark plinth: the window with its
//    roller shutter in a grey frame, the brown door "37".
//  - António Capa 42 (294796875), west front (s from the north): white, three storeys: the blue double door under a
//    fanlight in a stone frame; balconettes upstairs.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.26 }, sb = '#56677c', wf = { c: '#ecebe6', w: 0.08 };
  const pinkMarble = '#dcc0b2', marble = '#6f777c';
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  const holes = (F: Fr, g: number, L: number, y: number) => { for (let s = 0.5; s < L - 0.3; s += 0.8) cb.box(paintMat('#4a4c4e', 0.9, 0), F, s, s + 0.15, -0.2, -0.19, g + y, g + y + 0.15); };
  // ---- Rio Zêzere 8, 10 and 12 (west fronts, s from the north) ----
  const h8 = house(cb, {
    a: [-38.8, -178.9], b: [-38.1, -176.7], ring: [[-38.8, -178.9], [-38.1, -176.7], [-30.6, -178.9], [-24.0, -180.8], [-25.0, -184.6], [-26.5, -184.1], [-27.5, -187.2], [-28.3, -186.9], [-32.2, -185.8], [-30.9, -181.2]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: marble, stone: true }, roof: false,
    openings: [{ kind: 'door', s: 1.15, w: 0.8, y0: 0.05, h: 2.3, col: '#2c2a28', fill: 'panels', frame: { c: sb, w: 0.18 } }],
  });
  eave(h8.F, h8.g, h8.L, 3.3);
  const h10 = house(cb, {
    a: [-39.2, -183.8], b: [-37.9, -179.2], ring: [[-39.2, -183.8], [-37.9, -179.2], [-30.9, -181.2], [-32.2, -185.8]],
    eave: 3.3, parapet: 4.1, wall: W, plinth: { y: 0.5, c: pinkMarble, stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.1, w: 0.8, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'panels', frame: { c: gr, w: 0.18 } },
      { kind: 'win', s: 3.2, w: 0.9, y0: 1.1, h: 1.1, col: '#ece2c4', fill: 'louvres', frame: { c: sb, w: 0.14 } },
    ],
  });
  holes(h10.F, h10.g, h10.L, 3.6);
  const h12 = house(cb, {
    a: [-40.4, -187.9], b: [-39.2, -183.8], ring: [[-40.4, -187.9], [-39.2, -183.8], [-32.2, -185.8], [-28.3, -186.9], [-29.6, -191.1], [-30.6, -190.8]],
    eave: 3.3, parapet: 4.1, wall: W, plinth: { y: 0.6, c: pinkMarble, stone: true }, cornice: '#ecebe6',
    openings: [{ kind: 'win', s: 3.0, w: 0.95, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: grey }],
  });
  holes(h12.F, h12.g, h12.L, 3.6);
  // ---- Sousa Martins 123: pink with ochre mouldings (east front, s from the south) ----
  const ochre = '#d9a94a', oc = { c: ochre, w: 0.24 };
  const h123 = house(cb, {
    a: [-103.8, -141.8], b: [-105.5, -148.8], ring: [[-103.8, -141.8], [-105.5, -148.8], [-114.4, -146.4], [-113.5, -142.8], [-112.6, -139.5], [-111.1, -139.9]],
    eave: 3.5, parapet: 4.7, wall: mats.plaster('#efc6b4'), plinth: { y: 0.45, c: ochre }, cornice: ochre,
    bands: [{ y0: 0, y1: 4.7, c: ochre, s0: 0, s1: 0.35 }, { y0: 0, y1: 4.7, c: ochre, s0: 6.85, s1: 7.2 }],
    openings: [
      { kind: 'win', s: 1.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: oc },
      { kind: 'win', s: 3.3, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: oc },
      { kind: 'door2', s: 5.5, w: 1.0, y0: 0.05, h: 2.4, col: '#2c221e', fill: 'iron', frame: oc },
    ],
  });
  const frieze = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(128, 32, (x) => { x.fillStyle = '#f2ead8'; x.fillRect(0, 0, 128, 32); x.strokeStyle = '#d9a94a'; x.lineWidth = 3; x.strokeRect(4, 6, 120, 20); x.beginPath(); x.ellipse(64, 16, 14, 6, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(20, 16); x.quadraticCurveTo(34, 4, 48, 16); x.moveTo(80, 16); x.quadraticCurveTo(94, 28, 108, 16); x.stroke(); })) });
  cb.b.setUV(frieze, 1.0);
  cb.box(frieze, h123.F, 0.4, 6.8, -0.01, 0.03, h123.g + 3.75, h123.g + 4.45);
  for (const s of [1.4, 3.3]) cb.box(paintMat(ochre, 0.7, 0), h123.F, s - 0.6, s + 0.6, -0.01, 0.08, h123.g + 2.45, h123.g + 2.62);
  // ---- Sousa Martins 125: grey pilasters and a lattice parapet ----
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9c4b6'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#efece4'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 32); x.moveTo(32, 0); x.lineTo(0, 32); x.stroke(); })) });
  cb.b.setUV(lattice, 0.25);
  const h125 = house(cb, {
    a: [-105.5, -148.8], b: [-107.6, -156.3], ring: [[-105.5, -148.8], [-107.6, -156.3], [-117.6, -153.6], [-120.9, -152.7], [-118.9, -145.2], [-114.4, -146.4]],
    eave: 3.6, parapet: 4.8, wall: W, plinth: { y: 0.45, c: gr }, cornice: gr,
    bands: [0.0, 2.75, 5.3, 7.45].map((s0) => ({ y0: 0, y1: 4.9, c: gr, s0, s1: s0 + 0.32 })),
    openings: [
      { kind: 'win', s: 1.45, w: 0.8, y0: 0.95, h: 1.35, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...grey, sill: true } },
      { kind: 'door', s: 4.0, w: 0.95, y0: 0.05, h: 2.6, col: '#8a4a22', fill: 'panels', frame: grey },
      { kind: 'win', s: 6.4, w: 0.8, y0: 0.95, h: 1.35, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...grey, sill: true } },
    ],
  });
  for (const [s0, s1] of [[0.4, 2.7], [3.1, 5.25], [5.65, 7.4]]) cb.box(lattice, h125.F, s0, s1, -0.02, 0.02, h125.g + 3.95, h125.g + 4.6);
  for (const s of [0.16, 2.91, 5.46, 7.61]) cb.geo(paintMat('#d8d6cf', 0.7, 0), new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14).rotateX(Math.PI / 2), h125.F, s, 0.05, h125.g + 4.25);
  // ---- Sousa Martins 106 (west front, s from the north) ----
  const h106 = house(cb, {
    a: [-100.5, -162.7], b: [-99.1, -157.8], ring: [[-100.5, -162.7], [-99.1, -157.8], [-89.5, -160.4], [-88.7, -160.6], [-89.4, -163.0], [-90.9, -162.6], [-91.6, -165.2]],
    eave: 3.2, parapet: 4.4, wall: W, plinth: { y: 0.3, c: '#e2dfd8' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.2, w: 0.85, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: wf },
      { kind: 'door2', s: 3.4, w: 1.0, y0: 0.05, h: 2.35, col: '#3a2a22', fill: 'iron', frame: wf },
    ],
  });
  for (let s = 0.3; s < h106.L - 0.3; s += 0.6) cb.box(paintMat('#e6e4de', 0.8, 0), h106.F, s, s + 0.06, -0.01, 0.03, h106.g + 3.4, h106.g + 4.3);
  // ---- Cândido dos Reis 148 (west front, s from the north) ----
  const h148 = house(cb, {
    a: [-128.1, -142.7], b: [-126.4, -135.8], ring: [[-128.1, -142.7], [-126.4, -135.8], [-117.4, -138.3], [-118.2, -141.4], [-113.5, -142.8], [-114.4, -146.4], [-118.9, -145.2], [-121.6, -144.5]],
    eave: 3.3, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [
      { kind: 'door2', s: 3.6, w: 1.0, y0: 0.05, h: 2.35, col: '#3a2e28', fill: 'panels', frame: grey },
      { kind: 'win', s: 5.6, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: grey },
    ],
  });
  eave(h148.F, h148.g, h148.L, 3.3);
  for (const [s0, s1, y0, y1] of [[0.4, 0.62, 0.9, 2.5], [1.68, 1.9, 0.9, 2.5], [0.4, 1.9, 0.9, 1.12], [0.4, 1.9, 2.28, 2.5]]) cb.box(paintMat(gr, 0.7, 0), h148.F, s0, s1, -0.01, 0.03, h148.g + y0, h148.g + y1);
  // ---- António Capa 37 (east front, s from the south) ----
  house(cb, {
    a: [-77.9, -163.2], b: [-79.5, -168.3], ring: [[-77.9, -163.2], [-79.5, -168.3], [-86.5, -166.4], [-89.2, -165.6], [-88.0, -161.3], [-86.2, -161.9], [-85.8, -160.8], [-83.9, -161.4]],
    eave: 5.4, wall: W, plinth: { y: 0.55, c: '#4f5457' }, bands: [{ y0: 0, y1: 5.4, c: gr, s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: grey, shutter: 0.95 },
      { kind: 'door', s: 4.4, w: 0.85, y0: 0.05, h: 2.35, col: '#7a3020', fill: 'panels', frame: wf },
    ],
  });
  // ---- António Capa 42 (west front, s from the north) ----
  house(cb, {
    a: [-73.1, -178.7], b: [-72.3, -175.6], ring: [[-73.1, -178.7], [-72.3, -175.6], [-68.2, -176.8], [-69.1, -179.8]],
    eave: 9.4, wall: W, plinth: { y: 0.9, c: '#d6d0c2', stone: true },
    openings: [
      { kind: 'door2', s: 1.6, w: 1.05, y0: 0.05, h: 2.4, col: '#2f5fb0', fill: 'glass', cols: 2, rows: 4, frame: { c: '#d8d6cf', w: 0.16, stone: true } },
      { kind: 'win', s: 1.6, w: 1.05, y0: 2.55, h: 0.5, col: '#efefea', cols: 3, rows: 1, frame: { c: '#d8d6cf', w: 0.12, stone: true }, arch: 0.45 },
      { kind: 'french', s: 1.6, w: 0.9, y0: 3.7, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: wf },
      { kind: 'french', s: 1.6, w: 0.9, y0: 6.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: wf },
    ],
    balconies: [{ s0: 1.0, s1: 2.2, y: 3.7, d: 0.35, rail: '#1d1e20', edge: '#ecebe6' }, { s0: 1.0, s1: 2.2, y: 6.6, d: 0.35, rail: '#1d1e20', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: 'riozezere-8-sousamartins-123', ids: [287037317, 287037316, 287037314, 281794254, 281803679, 282020995, 281794255, 282021003, 294796875], build };
export default mod;

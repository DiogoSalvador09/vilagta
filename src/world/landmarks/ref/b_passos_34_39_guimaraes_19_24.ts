// Rua Doutor António Passos 34 / 39, Rua Almirante Cândido dos Reis 133 and Rua Dr. José Guimarães 19 / 24, from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - António Passos 34 (OSM 289693833) and 39 (289693839), south fronts (s from the west): white with a yellow base,
//    yellow frames crowned with little crests, a yellow cornice and triangular cut-outs in the parapet: windows behind
//    brown louvred shutters, the dark brown door under a vented transom (39); past it, a plain white bay with a brown
//    door under a vented transom in a grey frame.
//  - Cândido 133 (281331109), east front (s from the south): white, grey plinth and corner pilasters, grey frames:
//    two windows with roller shutters either side of the grille door under its azulejo.
//  - José Guimarães 19 (281278058), east front (s from the south): peeling ochre render under a white cornice: a
//    window, the grille door, a window.
//  - José Guimarães 24 (281331098), west front (s from the north): red-and-white patterned tiles over a grey plinth
//    under a red band: the grey door, the window with its roller shutter.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.22 }, wf = { c: '#ecebe6', w: 0.08 };
  // ---- António Passos 34 and 39 (south fronts, s from the west) ----
  const yel = '#e8c04a', yf = { c: yel, w: 0.2 };
  const crest = (F: Fr, g: number, s: number, y: number) => cb.box(paintMat(yel, 0.7, 0), F, s - 0.12, s + 0.12, -0.01, 0.06, g + y, g + y + 0.18);
  const cutouts = (F: Fr, g: number, s0: number, s1: number, y: number) => { for (let s = s0; s < s1; s += 0.25) cb.geo(paintMat('#3a3c3e', 0.9, 0), new THREE.CircleGeometry(0.1, 3).rotateZ(-Math.PI / 2), F, s, 0.01, g + y); };
  const h34 = house(cb, {
    a: [-102.0, 191.9], b: [-94.8, 190.0], ring: [[-102.0, 191.9], [-94.8, 190.0], [-96.1, 185.0], [-103.3, 187.0]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.5, c: yel }, cornice: yel,
    openings: [{ kind: 'win', s: 5.0, w: 0.85, y0: 1.0, h: 1.2, col: '#4a2e20', fill: 'louvres', frame: yf }],
  });
  crest(h34.F, h34.g, 5.0, 2.4);
  cutouts(h34.F, h34.g, 4.0, 4.6, 3.9);
  const h39 = house(cb, {
    a: [-94.8, 190.0], b: [-88.9, 188.4], ring: [[-94.8, 190.0], [-88.9, 188.4], [-90.8, 180.8], [-89.6, 180.5], [-90.1, 179.3], [-93.4, 180.2], [-92.8, 182.2], [-92.0, 182.0], [-91.6, 183.7], [-96.1, 185.0]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.5, c: yel }, cornice: yel,
    openings: [
      { kind: 'win', s: 1.4, w: 0.85, y0: 1.0, h: 1.2, col: '#4a2e20', fill: 'louvres', frame: yf },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.2, col: '#3a2a22', fill: 'panels', frame: yf },
      { kind: 'win', s: 3.8, w: 0.85, y0: 2.3, h: 0.25, col: '#ecebe6', fill: 'louvres', frame: yf },
      { kind: 'door', s: 5.6, w: 0.6, y0: 0.05, h: 2.2, col: '#8a4a2a', fill: 'panels', frame: { c: '#b9bcbc', w: 0.12 } },
    ],
  });
  crest(h39.F, h39.g, 1.4, 2.4); crest(h39.F, h39.g, 3.8, 2.7);
  cb.box(W, h39.F, 5.0, h39.L, -0.01, 0.02, h39.g + 0.5, h39.g + 3.6);
  // ---- Cândido 133 (east front, s from the south) ----
  const h133 = house(cb, {
    a: [-139.7, -157.2], b: [-141.9, -165.3], ring: [[-139.7, -157.2], [-141.9, -165.3], [-145.2, -164.4], [-143.1, -156.2], [-142.4, -156.4]],
    eave: 4.2, parapet: 4.8, wall: W, plinth: { y: 0.5, c: gr }, cornice: gr,
    bands: [{ y0: 0, y1: 4.8, c: gr, s0: 0, s1: 0.3 }, { y0: 0, y1: 4.8, c: gr, s0: 8.1, s1: 8.4 }],
    openings: [
      { kind: 'win', s: 4.2, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: grey, shutter: 0.95 },
      { kind: 'door', s: 5.9, w: 0.8, y0: 0.05, h: 2.35, col: '#3a3c3e', fill: 'iron', frame: grey },
      { kind: 'win', s: 7.3, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: grey, shutter: 0.95 },
    ],
  });
  cb.plane(textTex(32, 48, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 32, 48); x.strokeStyle = '#2f5a9a'; x.lineWidth = 2; x.strokeRect(2, 2, 28, 44); x.fillStyle = '#6a8ac0'; x.beginPath(); x.ellipse(16, 24, 7, 12, 0, 0, 7); x.fill(); }), h133.F, 5.9, 0.02, h133.g + 2.75, 0.3, 0.42);
  // ---- José Guimarães 19 (east front, s from the south) ----
  house(cb, {
    a: [-164.7, -129.4], b: [-166.6, -137.2], ring: [[-164.7, -129.4], [-166.6, -137.2], [-175.3, -134.8], [-173.2, -127.2], [-171.9, -127.5]],
    eave: 3.3, parapet: 3.8, wall: mats.weathered('#e6cf9a'), wallUV: 2.5, plinth: { y: 0.5, c: '#c9c2b2' }, cornice: '#f3f0e8',
    openings: [
      { kind: 'win', s: 1.8, w: 0.85, y0: 1.0, h: 1.2, col: '#2c2e30', cols: 2, rows: 2, frame: { c: '#3a3c3e', w: 0.06 } },
      { kind: 'door', s: 3.9, w: 0.75, y0: 0.05, h: 2.35, col: '#2c2e30', fill: 'iron', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 6.0, w: 0.85, y0: 1.0, h: 1.2, col: '#2c2e30', cols: 2, rows: 2, frame: { c: '#3a3c3e', w: 0.06 } },
    ],
  });
  // ---- José Guimarães 24 (west front, s from the north) ----
  const azul = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#f2ece4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#b0463a'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.arc(32, 0, 9, 0, 7); x.fill(); x.beginPath(); x.arc(0, 32, 9, 0, 7); x.arc(32, 32, 9, 0, 7); x.fill(); x.beginPath(); x.arc(16, 16, 6, 0, 7); x.fill(); })) });
  house(cb, {
    a: [-160.9, -150.4], b: [-159.4, -144.9], ring: [[-160.9, -150.4], [-159.4, -144.9], [-155.9, -145.9], [-157.5, -151.4]],
    eave: 3.6, parapet: 3.9, wall: azul, wallUV: 0.25, plinth: { y: 0.6, c: '#5c6164' }, cornice: '#a8332a',
    openings: [
      { kind: 'door', s: 3.3, w: 0.75, y0: 0.05, h: 2.3, col: '#b9bcbc', fill: 'panels', frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 4.6, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
    ] as Opening[],
  });
}

const mod: RefModule = { name: 'passos-34-39-guimaraes-19-24', ids: [289693833, 289693839, 281331109, 281278058, 281331098], build };
export default mod;

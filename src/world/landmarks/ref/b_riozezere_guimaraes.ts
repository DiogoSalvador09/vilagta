// Rua Barão do Rio Zêzere 2 - 7 and Rua Dr. José Guimarães 3 - 5, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Rio Zêzere 3 (OSM 282035205) and 5 (282035207), east fronts (s from the south): a low white art-deco front with
//    three blue fins and blue lines on the parapet: the window, the white glazed door.
//  - Rio Zêzere 7 (282035209): white, two storeys, wide ochre surrounds, base and corner band: the carved brown double
//    door, the window between open navy louvred shutters, the brown door, a window; navy-shuttered windows upstairs.
//  - Rio Zêzere 2 / 4 (287037319), west front (s from the north): white under a scalloped tiled eave, wide grey
//    surrounds: the pale green double door with its scrolled grilles, a mailbox, the window, the dark grille door "2".
//  - José Guimarães 3 (279740894), east front (s from the south): white, grey-trimmed: the brown grille door, the window
//    with its roller shutter.
//  - José Guimarães s/n (279734693): white with yellow balcony fronts full of plants: the brown glazed door, the window
//    with its roller shutter.
//  - José Guimarães 5 (279734691): brown-and-orange diamond tiles on the ground floor: the roller-shutter window, the grey
//    door, the white door; white upstairs with a railed balcony.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, ochre = '#e2b14a', navy = '#1f2f56';
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- Rio Zêzere 3 and 5: the low art-deco front ----
  const deco = (F: Fr, g: number, L: number) => {
    cb.box(paintMat('#3f7fbf', 0.6, 0), F, 0, L, -0.01, 0.03, g + 3.05, g + 3.12);
    for (const s of [L / 2 - 0.35, L / 2, L / 2 + 0.35]) cb.box(paintMat('#3f7fbf', 0.6, 0), F, s - 0.06, s + 0.06, -0.15, 0.04, g + 3.15, g + 4.3);
  };
  const h3 = house(cb, {
    a: [-40.6, -155.4], b: [-41.9, -160.2], ring: [[-40.6, -155.4], [-41.9, -160.2], [-49.0, -158.3], [-51.7, -157.6], [-50.9, -154.8], [-52.4, -154.4], [-51.8, -152.2]],
    eave: 3.1, parapet: 3.8, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [{ kind: 'win', s: 3.8, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.1 } }],
  });
  deco(h3.F, h3.g, h3.L);
  house(cb, {
    a: [-41.9, -160.2], b: [-42.5, -162.4], ring: [[-41.9, -160.2], [-42.5, -162.4], [-47.6, -161.1], [-48.4, -163.9], [-50.3, -163.5], [-49.0, -158.3]],
    eave: 3.1, parapet: 3.8, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [{ kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.25, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: { c: '#ecebe6', w: 0.08 } }],
  });
  // ---- Rio Zêzere 7: ochre surrounds, navy shutters ----
  const oc = { c: ochre, w: 0.28 };
  const h7 = house(cb, {
    a: [-42.5, -162.4], b: [-44.7, -170.0], ring: [[-42.5, -162.4], [-44.7, -170.0], [-52.4, -168.0], [-51.0, -163.2], [-50.3, -163.5], [-48.4, -163.9], [-47.6, -161.1]],
    eave: 6.2, wall: W, plinth: { y: 0.45, c: ochre }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 6.2, c: ochre, s0: 7.6, s1: 7.9 }],
    openings: [
      { kind: 'door2', s: 1.0, w: 1.1, y0: 0.05, h: 2.45, col: '#2a1c16', fill: 'panels', frame: oc },
      { kind: 'win', s: 3.1, w: 1.0, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.3, col: '#4a2a20', fill: 'panels', frame: oc },
      { kind: 'win', s: 6.6, w: 0.7, y0: 0.95, h: 1.2, col: navy, fill: 'louvres', frame: oc },
      ...[1.0, 3.1, 5.0, 6.6].map((s) => ({ kind: 'win' as const, s, w: 0.8, y0: 3.8, h: 1.25, col: navy, fill: 'louvres' as const, frame: oc })),
    ],
  });
  for (const e of [-1, 1]) { const s0 = 3.1 + e * 0.5 + (e < 0 ? -0.5 : 0); for (let y = 0.95; y < 2.25; y += 0.07) cb.box(paintMat(navy, 0.6, 0), h7.F, s0 + 0.02, s0 + 0.48, 0.03, 0.05, h7.g + y, h7.g + y + 0.035); }
  // ---- Rio Zêzere 2 / 4 (west front, s from the north) ----
  const h24 = house(cb, {
    a: [-36.1, -169.4], b: [-33.9, -161.9], ring: [[-36.1, -169.4], [-33.9, -161.9], [-26.4, -164.0], [-25.1, -164.4], [-25.8, -167.0], [-24.5, -167.4], [-26.0, -172.4]],
    eave: 3.3, wall: W, plinth: { y: 0.45, c: '#c6c9c6' }, roof: false,
    openings: [
      { kind: 'door2', s: 2.0, w: 1.0, y0: 0.05, h: 2.4, col: '#d8d6a0', fill: 'iron', frame: grey },
      { kind: 'win', s: 4.1, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: grey },
      { kind: 'door', s: 6.4, w: 0.8, y0: 0.05, h: 2.3, col: '#2a2826', fill: 'glass', cols: 2, rows: 5, frame: grey },
    ],
  });
  cb.box(paintMat('#efefec', 0.6, 0), h24.F, 2.9, 3.25, 0, 0.12, h24.g + 1.45, h24.g + 1.75);
  eave(h24.F, h24.g, h24.L, 3.3);
  // ---- José Guimarães 3, s/n and 5 (east fronts, s from the south) ----
  house(cb, {
    a: [-146.7, -65.5], b: [-148.2, -71.1], ring: [[-146.7, -65.5], [-148.2, -71.1], [-159.5, -67.9], [-157.9, -62.4], [-156.4, -62.8]],
    eave: 7.0, wall: W, plinth: { y: 0.45, c: gr }, bands: [{ y0: 3.1, y1: 3.25, c: gr, p: 0.04 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'iron', frame: { c: '#d8d8d4', w: 0.12 } },
      { kind: 'win', s: 3.3, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#d8d8d4', w: 0.12 }, shutter: 0.8 },
      { kind: 'win', s: 2.3, w: 1.0, y0: 4.2, h: 1.2, col: '#efefea', frame: { c: '#d8d8d4', w: 0.12 }, shutter: 0.5 },
    ],
  });
  const hsn = house(cb, {
    a: [-148.2, -71.1], b: [-149.4, -75.6], ring: [[-148.2, -71.1], [-149.4, -75.6], [-156.8, -73.5], [-162.6, -71.9], [-162.3, -70.9], [-161.3, -67.3], [-159.5, -67.9]],
    eave: 5.8, wall: W, plinth: { y: 0.45, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 2.9, w: 0.95, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.85 },
      { kind: 'french', s: 2.3, w: 1.1, y0: 3.3, h: 2.0, col: '#efefea', frame: 'none', shutter: 0.4 },
    ],
  });
  cb.box(mats.plaster('#f0cf74'), hsn.F, 0, hsn.L, 0, 0.9, hsn.g + 3.0, hsn.g + 3.9);
  for (let s = 0.4; s < hsn.L - 0.2; s += 0.7) cb.geo(paintMat('#5d8a3e', 0.9, 0), new THREE.IcosahedronGeometry(0.22, 0), hsn.F, s, 0.75, hsn.g + 4.05);
  const diamond = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#c2723c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#9a5228'; x.beginPath(); x.moveTo(32, 2); x.lineTo(62, 32); x.lineTo(32, 62); x.lineTo(2, 32); x.fill(); x.fillStyle = '#d99a5c'; x.beginPath(); x.moveTo(32, 18); x.lineTo(46, 32); x.lineTo(32, 46); x.lineTo(18, 32); x.fill(); })) });
  cb.b.setUV(diamond, 0.3);
  house(cb, {
    a: [-149.4, -75.6], b: [-150.8, -80.8], ring: [[-149.4, -75.6], [-150.8, -80.8], [-158.3, -78.6], [-156.8, -73.5]],
    eave: 6.0, wall: W, base: { y: 3.0, m: diamond, uv: 0.3 }, plinth: { y: 0.5, c: '#5f6467', stone: true },
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.85 },
      { kind: 'door', s: 2.8, w: 0.7, y0: 0.05, h: 2.3, col: '#9aa0a3', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door', s: 3.7, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 2.6, w: 1.4, y0: 3.8, h: 1.3, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.6 },
    ],
    balconies: [{ s0: 0.3, s1: 5.1, y: 3.2, d: 0.8, rail: '#2c2f31', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: 'riozezere-guimaraes', ids: [282035205, 282035207, 282035209, 287037319, 279740894, 279734693, 279734691], build };
export default mod;

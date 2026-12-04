// Rua Doutor Manuel d'Arriaga 24 / Rua Dr. José Guimarães 16, Rua Eça de Queiroz 13, Rua Infante D. Henrique 14 / 18
// and Rua Almirante Cândido dos Reis 125, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings
// in the order the photos show them.
//  - Manuel d'Arriaga 24 (OSM 281331090), south front (s from the west), with the corner piece on José Guimarães
//    (281331091): white over a grey plinth, a slab over the ground floor carrying an iron scroll railing: windows with
//    roller shutters in stone frames, the narrow glazed door "24"; a balcony with the same scroll railing upstairs.
//  - Eça de Queiroz 13 (278250146), north front (s from the east): stone-block cladding with a strip of green mosaic:
//    roller windows; a white balcony with a yellow edge on the first floor, white wall above to the west.
//  - Infante D. Henrique 14 (279734695), west front (s from the north): lilac grey over a plum plinth, a brick-red
//    cornice: white louvred windows and white doors in turn.
//  - Infante D. Henrique 18 (279738776): two storeys, cream below and white above: roller windows; louvred windows up.
//  - Cândido dos Reis 125 (281331114), east front (s from the south): white, two storeys under a tiled eave, stone
//    frames: a window behind a roller shutter, the green double door "125", a window; upstairs balconettes either side
//    of a roller window. The sliver at its north end (281357998) is built flat into it.
import * as THREE from 'three';
import { type Fr, type P, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.18, stone: true };
  const scroll = (F: Fr, s0: number, s1: number, d: number, y: number) => {
    cb.box(paintMat('#1d1e20', 0.5, 0.4), F, s0, s1, d - 0.03, d, y + 0.85, y + 0.9);
    for (let s = s0; s < s1; s += 0.35) {
      cb.box(paintMat('#1d1e20', 0.5, 0.4), F, s, s + 0.025, d - 0.03, d, y, y + 0.9);
      cb.geo(paintMat('#1d1e20', 0.5, 0.4), new THREE.TorusGeometry(0.1, 0.012, 4, 12), F, s + 0.17, d - 0.015, y + 0.55);
    }
  };
  // ---- Manuel d'Arriaga 24 (south front, s from the west) ----
  const ring24: P[] = [[-152.2, -117.6], [-130.6, -123.3], [-133.3, -133.6], [-143.2, -131.1], [-148.0, -129.8], [-154.8, -128.0], [-153.7, -123.7], [-150.8, -124.5], [-150.0, -121.4], [-152.9, -120.6]];
  const ground24: Opening[] = [2.0, 4.6, 7.2, 10.6, 12.2, 14.6, 17.1, 19.6].map((s) => ({ kind: 'win', s, w: s > 10 ? 0.9 : 1.25, y0: 0.95, h: 1.3, col: '#efefea', frame: stone, shutter: 0.95 }));
  const h24 = house(cb, {
    a: ring24[0], b: ring24[1], ring: ring24, eave: 6.4, wall: W, plinth: { y: 0.6, c: gr },
    openings: [
      ...ground24,
      { kind: 'door', s: 9.0, w: 0.75, y0: 0.05, h: 2.4, col: '#2c3034', fill: 'glass', cols: 1, rows: 2, frame: stone },
      ...[4.6, 9.6, 12.6, 17.1].map((s): Opening => ({ kind: s === 12.6 ? 'french' : 'win', s, w: 1.0, y0: s === 12.6 ? 3.5 : 4.0, h: s === 12.6 ? 2.0 : 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(mats.plaster('#f2f1ec'), h24.F, 0, h24.L, 0, 1.0, h24.g + 3.0, h24.g + 3.25);
  scroll(h24.F, 0.05, h24.L - 0.05, 1.0, h24.g + 3.25);
  cb.box(mats.plaster('#f2f1ec'), h24.F, 11.2, 14.0, 1.0, 1.7, h24.g + 3.0, h24.g + 3.25);
  scroll(h24.F, 11.2, 14.0, 1.7, h24.g + 3.25);
  // the corner piece on José Guimarães (west front, s from the north): the big roller window under the slab
  const h16 = house(cb, {
    a: [-153.7, -123.7], b: [-152.9, -120.6], ring: ring24, mass: false, roof: false, eave: 6.4, wall: W, plinth: { y: 0.6, c: gr },
    openings: [{ kind: 'win', s: 1.6, w: 1.6, y0: 0.9, h: 1.35, col: '#efefea', frame: stone, shutter: 0.95 }],
  });
  cb.box(mats.plaster('#f2f1ec'), h16.F, 0, h16.L + 1.0, 0, 1.0, h16.g + 3.0, h16.g + 3.25);
  scroll(h16.F, 0.05, h16.L + 1.0, 1.0, h16.g + 3.25);
  // ---- Eça de Queiroz 13 (north front, s from the east) ----
  const blocks = new THREE.MeshStandardMaterial({ roughness: 0.85, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#cbbfa6'; x.fillRect(0, 0, 64, 64); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { x.fillStyle = ['#c4b79c', '#d3c8b0', '#bfb297'][(i + j * 2) % 3]; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } })) });
  cb.b.setUV(blocks, 0.8);
  const mos = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#5f8a6a', '#7fa384', '#4f7a5a', '#93b39a'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  cb.b.setUV(mos, 0.3);
  const h13 = house(cb, {
    a: [-158.3, -108.4], b: [-170.3, -105.0], ring: [[-158.3, -108.4], [-170.3, -105.0], [-168.7, -98.7], [-156.5, -102.2]],
    eave: 6.4, wall: W, base: { y: 3.0, m: blocks, uv: 0.8 }, plinth: { y: 0.3, c: '#b8ab90' },
    openings: [
      ...[3.0, 5.5, 7.0, 8.6, 10.5].map((s): Opening => ({ kind: 'win', s, w: s === 3.0 || s === 8.6 ? 1.2 : 0.9, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'win', s: 1.6, w: 0.9, y0: 3.9, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#3a3c3e', w: 0.06 } },
      ...[5.8, 8.6, 11.4].map((s): Opening => ({ kind: s === 11.4 ? 'win' : 'french', s, w: 1.0, y0: s === 11.4 ? 3.9 : 3.3, h: s === 11.4 ? 1.1 : 2.0, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(blocks, h13.F, 0, 4.4, -0.01, 0.02, h13.g + 3.0, h13.g + 6.4);
  cb.box(mos, h13.F, 0, 0.8, 0, 0.03, h13.g + 0.3, h13.g + 6.4);
  cb.box(mos, h13.F, 10.0, h13.L, -0.01, 0.02, h13.g + 3.0, h13.g + 6.4);
  cb.box(mats.plaster('#f3f2ee'), h13.F, 4.6, 10.0, 0, 0.9, h13.g + 3.0, h13.g + 3.9);
  cb.box(paintMat('#e8b23a', 0.7, 0), h13.F, 4.6, 10.0, 0.9, 0.93, h13.g + 3.0, h13.g + 3.12);
  // ---- Infante 14 and 18 (west fronts, s from the north) ----
  house(cb, {
    a: [-179.7, -89.4], b: [-178.3, -84.3], ring: [[-179.7, -89.4], [-178.3, -84.3], [-168.5, -87.2], [-169.8, -92.2]],
    eave: 3.5, wall: mats.plaster('#cdc3c8'), plinth: { y: 1.1, c: '#6b4655' }, cornice: '#8a4a3a',
    openings: [
      { kind: 'win', s: 0.9, w: 1.0, y0: 1.2, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 2.35, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.7, w: 0.8, y0: 1.2, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.85, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  const h18 = house(cb, {
    a: [-181.2, -95.0], b: [-179.7, -89.4], ring: [[-181.2, -95.0], [-179.7, -89.4], [-167.2, -92.9], [-168.7, -98.7]],
    eave: 8.8, wall: W, base: { y: 3.0, m: mats.plaster('#e8d6a8') }, plinth: { y: 0.3, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 3.3, w: 1.6, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[3.7, 6.5].flatMap((y0) => [1.2, 3.3].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.4, col: '#f2f2ee', fill: 'louvres', frame: wf }))),
    ],
  });
  cb.box(mats.plaster('#e8d6a8'), h18.F, 0, h18.L, 0, 0.5, h18.g + 3.0, h18.g + 3.2);
  // ---- Cândido dos Reis 125 (east front, s from the south) ----
  const h125 = house(cb, {
    a: [-133.3, -133.6], b: [-135.3, -141.5], ring: [[-133.3, -133.6], [-135.3, -141.5], [-139.5, -140.3], [-139.6, -140.5], [-145.2, -139.1], [-143.2, -131.1]],
    eave: 6.8, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 6.8, c: gr, s0: 7.85, s1: 8.15 }],
    openings: [
      { kind: 'win', s: 3.2, w: 0.85, y0: 0.9, h: 1.3, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.8 },
      { kind: 'door2', s: 4.9, w: 1.0, y0: 0.05, h: 2.4, col: '#1f5a3e', fill: 'panels', frame: stone },
      { kind: 'win', s: 6.6, w: 1.0, y0: 0.9, h: 1.3, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.95 },
      { kind: 'french', s: 3.2, w: 0.9, y0: 3.6, h: 2.0, col: '#efefea', frame: stone, shutter: 0.5 },
      { kind: 'win', s: 4.9, w: 0.85, y0: 4.0, h: 1.3, col: '#efefea', frame: stone, shutter: 0.9 },
      { kind: 'french', s: 6.6, w: 0.9, y0: 3.6, h: 2.0, col: '#efefea', frame: stone, shutter: 0.5 },
    ],
    balconies: [{ s0: 2.6, s1: 3.8, y: 3.55, d: 0.4, rail: '#1d2a26', edge: '#d8d6cf' }, { s0: 6.0, s1: 7.2, y: 3.55, d: 0.4, rail: '#1d2a26', edge: '#d8d6cf' }],
  });
  void h125;
}

const mod: RefModule = { name: 'arriaga-24-infante-14-18', ids: [281331090, 281331091, 278250146, 279734695, 279738776, 281331114, 281357998], build };
export default mod;

// Rua Infante D. Henrique 2 / 4 / s/n and Rua Dr. José Guimarães 7, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Infante D. Henrique 2 (OSM 279740892): a demolished lot behind a wire-mesh fence, rubble on the ground, the bare
//    party walls of the neighbours left in grey render with strips of brick.
//  - Infante D. Henrique 4 (279740891), west front (s from the north): a modern white house: a window with its roller
//    shutter and the wooden door; upstairs the roller window and the glass corner.
//  - Infante D. Henrique s/n (279740890): cream over a pink marble plinth: the grey four-leaf garage door under a
//    transom, the white grille door "10"; a railed balcony upstairs.
//  - José Guimarães 7 (279734689), east front (s from the south): white over dark marble: two roller windows with the
//    azulejo plaque between, the glazed door; a long balcony with a dark rail, roller windows above.
import * as THREE from 'three';
import { Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Infante 2: the demolished lot ----
  const party = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(128, 128, (x) => { x.fillStyle = '#9a9488'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#a4553c'; x.fillRect(40, 0, 10, 128); x.fillRect(0, 30, 128, 6); for (let i = 0; i < 40; i++) { x.fillStyle = i % 2 ? '#8a8478' : '#aaa496'; x.fillRect((i * 29) % 120, (i * 47) % 120, 12, 8); } })) });
  cb.b.setUV(party, 2.5);
  const g2 = cb.ground([-165.7, -57.8]);
  cb.box(party, Fr.on([-171.3, -58.9], [-161.4, -61.7]), 0, 10.3, 0, 0.25, g2, g2 + 7.0);
  cb.box(party, Fr.on([-160.2, -57.1], [-170.1, -54.5]), 0, 10.2, 0, 0.25, g2, g2 + 6.0);
  cb.box(paintMat('#9b8a6c', 0.95, 0), Fr.on([-160.2, -57.1], [-170.1, -54.5]), 0, 10.2, -4.6, 0, g2, g2 + 0.06);
  for (let i = 0; i < 9; i++) cb.geo(paintMat(['#8f8470', '#a59a82', '#b7ad96'][i % 3], 0.95, 0), new THREE.DodecahedronGeometry(0.25 + (i % 3) * 0.12, 0), Fr.on([-170.1, -54.5], [-171.3, -58.9]), 0.5 + (i * 0.47) % 4, -1.5 - ((i * 1.3) % 6), g2 + 0.15);
  const Fl = Fr.on([-170.1, -54.5], [-171.3, -58.9]), Ll = Math.hypot(1.2, 4.4), gl = cb.ground([-170.7, -56.7]);
  const mesh = new THREE.MeshStandardMaterial({ color: '#8f9396', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, metalness: 0.4, roughness: 0.6 });
  cb.panel(mesh, Fl, 0, Ll, gl, gl + 1.9);
  for (let s = 0; s <= Ll + 0.01; s += Ll / 2) cb.box(paintMat('#6d7174', 0.5, 0.5), Fl, s - 0.03, s + 0.03, -0.03, 0.03, gl, gl + 2.0);
  cb.solid(Fl, 0, Ll, -0.05, 0.05, gl, gl + 2.0);
  // ---- Infante 4: the modern white house (west front, s from the north) ----
  const h4 = house(cb, {
    a: [-172.7, -64.1], b: [-171.3, -58.9], ring: [[-172.7, -64.1], [-171.3, -58.9], [-163.7, -61.2], [-165.3, -66.2]],
    eave: 6.6, parapet: 7.1, wall: W, plinth: { y: 0.15, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 4.5, w: 0.8, y0: 0.05, h: 2.3, col: '#7a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 1.6, w: 1.0, y0: 3.9, h: 1.5, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  cb.box(new THREE.MeshStandardMaterial({ color: '#9fb6c2', metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.75 }), h4.F, 3.4, h4.L, -0.2, 0.02, h4.g + 3.6, h4.g + 5.8);
  // ---- Infante s/n (west front, s from the north) ----
  house(cb, {
    a: [-173.6, -67.6], b: [-172.7, -64.1], ring: [[-173.6, -67.6], [-172.7, -64.1], [-165.3, -66.2], [-161.3, -67.3], [-162.3, -70.9], [-163.7, -70.5]],
    eave: 6.2, wall: mats.plaster('#efe2c0'), plinth: { y: 0.55, c: '#d9c2b4', stone: true },
    openings: [
      { kind: 'door2', s: 1.35, w: 2.2, y0: 0.05, h: 2.2, col: '#a9adb0', fill: 'panels', frame: { c: '#e6d9b8', w: 0.1 } },
      { kind: 'win', s: 1.35, w: 2.2, y0: 2.35, h: 0.4, col: '#efefea', cols: 4, rows: 1, frame: { c: '#e6d9b8', w: 0.1 } },
      { kind: 'door', s: 3.0, w: 0.6, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: { c: '#d9c2b4', w: 0.1, stone: true } },
      { kind: 'french', s: 1.6, w: 1.1, y0: 3.3, h: 2.0, col: '#efefea', frame: 'none', shutter: 0.5 },
    ],
    balconies: [{ s0: 0.1, s1: 3.5, y: 3.2, d: 0.9, rail: '#3a3c3e', edge: '#e6d9b8' }],
  });
  // the balcony's cream parapet under its grille
  const Fs = Fr.on([-173.6, -67.6], [-172.7, -64.1]), gs = cb.ground([-173.2, -65.9]);
  cb.box(mats.plaster('#efe2c0'), Fs, 0.1, 3.5, 0.8, 0.92, gs + 3.15, gs + 3.85);
  // ---- José Guimarães 7 (east front, s from the south) ----
  house(cb, {
    a: [-150.8, -80.8], b: [-153.0, -88.6], ring: [[-150.8, -80.8], [-153.0, -88.6], [-163.4, -85.4], [-161.3, -77.7], [-158.3, -78.6]],
    eave: 9.3, wall: W, plinth: { y: 0.6, c: '#4f5457', stone: true },
    openings: [
      { kind: 'win', s: 1.9, w: 1.0, y0: 0.95, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 4.6, w: 0.9, y0: 0.95, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 6.7, w: 0.9, y0: 0.05, h: 2.35, col: '#c9ccce', fill: 'glass', cols: 1, rows: 1, frame: wf },
      ...[1.9, 4.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 })),
      ...[1.9, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 6.6, h: 1.3, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.3, s1: 7.4, y: 3.3, d: 0.85, rail: '#2c3440', edge: '#ecebe6' }],
  });
}

const mod: RefModule = { name: 'infante-henrique-2-4', ids: [279740892, 279740891, 279740890, 279734689], build };
export default mod;

// Rua Dr. Sousa Martins 117 - 121 and Rua Almirante Cândido dos Reis 136 - 144, from Diogo's photos (Street View 2026-05),
// on the align.json fronts. Openings in the order the photos show them.
//  - Sousa Martins 117 (OSM 281794241, east front, s from the south): the old single storey peeling to ochre under a
//    scalloped eave: the window in its stone frame, the brown plank door.
//  - Sousa Martins 119 (282043429): white under a tiled roof, grey plinth: the brown glazed double door "119", the brown
//    casement in a stone frame.
//  - Sousa Martins 121 (282043430), north front (s from the east): white under a tiled roof: a grey-framed window, the
//    azulejo plaque, the brown door.
//  - Cândido dos Reis 136 (281794246) and 140 (281794245), west fronts (s from the north): white over marble, two
//    storeys, a balcony slab with a glass rail and a yellow gas pipe: the curtained window, the dark lattice door under a
//    louvred vent; the wide shop window under four little transom windows, the aluminium door, the curtained window.
//  - Cândido dos Reis 142 (281794244) and 144 (281794243): white under scalloped eaves, grey plinths: brown casements
//    with lace curtains and brown glazed doors in stone frames; a white door and window.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d7cfbc', w: 0.16, stone: true }, br = '#4a2e20', gr = '#8f9496';
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  const lace = textTex(64, 64, (x) => { x.fillStyle = '#f1f0eb'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e0ded6'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 8 + 3, j * 8 + 3, 2, 2); });
  // lace curtains over the lower part of the glass
  const curtain = (F: Fr, g: number, s: number, w: number, y0: number, h: number) => cb.plane(new THREE.MeshStandardMaterial({ map: lace, roughness: 0.9 }), F, s, -0.155, g + y0 + h * 0.33, w - 0.15, h * 0.58);
  // ---- Sousa Martins 117 ----
  const peel = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = '#efece3'; x.fillRect(0, 0, 256, 256); let sd = 29; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) { x.fillStyle = ['rgba(214,170,110,0.25)', 'rgba(190,150,100,0.2)', 'rgba(160,150,135,0.15)'][i % 3]; x.beginPath(); x.ellipse(r() * 256, r() * 256, 3 + r() * 12, 2 + r() * 8, r() * 3, 0, 7); x.fill(); }
  })) });
  cb.b.setUV(peel, 3);
  const h117 = house(cb, {
    a: [-94.8, -108.3], b: [-96.2, -113.2], ring: [[-94.8, -108.3], [-96.2, -113.2], [-102.4, -111.6], [-104.4, -111.0], [-103.1, -106.0], [-101.7, -106.4]],
    eave: 3.4, wall: peel, plinth: { y: 0.45, c: '#cfc3a8' }, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 0.75, y0: 1.0, h: 1.1, col: '#f2f2ee', cols: 2, rows: 3, frame: { ...stone, w: 0.2, sill: true } },
      { kind: 'door', s: 3.8, w: 0.75, y0: 0.05, h: 2.3, col: '#9a4a2a', fill: 'panels', frame: stone },
    ],
  });
  eave(h117.F, h117.g, h117.L, 3.4);
  // ---- Sousa Martins 119 ----
  const h119 = house(cb, {
    a: [-96.2, -113.2], b: [-97.5, -118.3], ring: [[-96.2, -113.2], [-97.5, -118.3], [-103.8, -116.6], [-102.4, -111.6]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: gr }, roof: false,
    openings: [
      { kind: 'door2', s: 1.4, w: 1.0, y0: 0.05, h: 2.5, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 3.9, w: 1.15, y0: 0.95, h: 1.35, col: br, cols: 2, rows: 2, frame: { ...stone, w: 0.22, sill: true } },
    ],
  });
  curtain(h119.F, h119.g, 3.9, 1.15, 0.95, 1.35);
  cb.box(paintMat('#c9ccc8', 0.5, 0.2), h119.F, 2.3, 3.0, 0.05, 0.4, h119.g, h119.g + 1.3);
  rangeRoof(cb, h119.F, h119.L, 6.0, h119.g + 3.6, 1.4, 0.35, '#8f5a44');
  // ---- Sousa Martins 121 (north front, s from the east) ----
  const h121 = house(cb, {
    a: [-99.1, -124.0], b: [-114.2, -120.0], ring: [[-99.1, -124.0], [-114.2, -120.0], [-113.0, -115.9], [-104.2, -118.3], [-103.8, -116.6], [-97.5, -118.3]],
    eave: 3.5, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, roof: false,
    openings: [
      { kind: 'win', s: 4.5, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: gr, w: 0.2 } },
      { kind: 'door', s: 8.2, w: 0.9, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: stone },
    ],
  });
  cb.plane(textTex(64, 48, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 64, 48); x.strokeStyle = '#2f5a9a'; x.lineWidth = 3; x.strokeRect(2, 2, 60, 44); x.fillStyle = '#2f5a9a'; x.fillRect(12, 18, 40, 4); }), h121.F, 7.3, 0.02, h121.g + 1.7, 0.4, 0.3);
  rangeRoof(cb, h121.F, h121.L, 4.0, h121.g + 3.5, 1.4, 0.35, '#a8694e');
  // ---- Cândido dos Reis 136 and 140 (west fronts, s from the north) ----
  const marble = { y: 0.8, c: '#e3ddcf', stone: true };
  const glassBal = (F: Fr, g: number, L: number) => {
    cb.box(paintMat('#f2f1ec', 0.7, 0), F, 0, L, 0, 1.2, g + 3.0, g + 3.25);
    cb.box(new THREE.MeshStandardMaterial({ color: '#cfe3e6', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), F, 0, L, 1.15, 1.18, g + 3.25, g + 4.2);
    cb.box(paintMat('#e2b62e', 0.5, 0.3), F, 0, L, 0.02, 0.06, g + 2.75, g + 2.8);
  };
  const h136 = house(cb, {
    a: [-116.8, -102.0], b: [-115.5, -97.2], ring: [[-116.8, -102.0], [-115.5, -97.2], [-108.1, -99.2], [-108.7, -99.2], [-110.0, -103.9]],
    eave: 8.4, wall: W, plinth: marble,
    openings: [
      { kind: 'win', s: 1.3, w: 1.25, y0: 0.9, h: 1.3, col: '#5a3826', cols: 2, rows: 1, frame: { c: '#ecebe6', w: 0.08, sill: true } },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.2, col: '#3a3b36', fill: 'iron', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'french', s: 2.2, w: 1.2, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none' },
    ],
  });
  curtain(h136.F, h136.g, 1.3, 1.25, 0.9, 1.3);
  cb.box(paintMat('#f1f0ec', 0.6, 0), h136.F, 2.8, 3.6, -0.01, 0.03, h136.g + 2.35, h136.g + 2.65);
  glassBal(h136.F, h136.g, h136.L);
  const h140 = house(cb, {
    a: [-118.3, -107.6], b: [-116.8, -102.0], ring: [[-118.3, -107.6], [-116.8, -102.0], [-109.1, -104.1], [-108.5, -104.3], [-110.0, -109.8], [-111.9, -109.3]],
    eave: 8.4, wall: W, plinth: marble,
    openings: [
      { kind: 'win', s: 1.0, w: 1.4, y0: 0.4, h: 1.6, col: '#c9ccce', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'door', s: 2.5, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 4.4, w: 1.3, y0: 0.9, h: 1.3, col: '#5a3826', cols: 2, rows: 1, frame: { c: '#ecebe6', w: 0.08, sill: true } },
      ...[0.4, 0.9, 1.4, 1.9].map((s) => ({ kind: 'win' as const, s, w: 0.35, y0: 2.2, h: 0.35, col: '#efefea', cols: 1, rows: 1, frame: { c: '#d7cfbc', w: 0.05 } })),
      { kind: 'french', s: 3.0, w: 1.2, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none' },
    ],
  });
  curtain(h140.F, h140.g, 4.4, 1.3, 0.9, 1.3);
  glassBal(h140.F, h140.g, h140.L);
  // ---- Cândido dos Reis 142 and 144 ----
  const h142 = house(cb, {
    a: [-119.6, -112.4], b: [-118.3, -107.6], ring: [[-119.6, -112.4], [-118.3, -107.6], [-111.9, -109.3], [-113.2, -114.1]],
    eave: 3.4, wall: W, plinth: { y: 0.55, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 1.2, y0: 0.9, h: 1.4, col: br, cols: 2, rows: 1, frame: { ...stone, w: 0.22, sill: true } },
      { kind: 'door2', s: 3.6, w: 0.9, y0: 0.05, h: 2.45, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
    ],
  });
  curtain(h142.F, h142.g, 1.4, 1.2, 0.9, 1.4);
  eave(h142.F, h142.g, h142.L, 3.4);
  const h144 = house(cb, {
    a: [-121.1, -118.1], b: [-119.6, -112.4], ring: [[-121.1, -118.1], [-119.6, -112.4], [-113.2, -114.1], [-112.6, -114.2], [-113.0, -115.9], [-114.2, -120.0]],
    eave: 3.4, wall: W, plinth: { y: 0.55, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.0, w: 0.6, y0: 1.0, h: 1.2, col: '#f3f3ef', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'door2', s: 2.6, w: 0.95, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 4.6, w: 1.2, y0: 0.9, h: 1.4, col: br, cols: 2, rows: 1, frame: { ...stone, w: 0.22, sill: true } },
    ],
  });
  curtain(h144.F, h144.g, 4.6, 1.2, 0.9, 1.4);
  eave(h144.F, h144.g, h144.L, 3.4);
}

const mod: RefModule = { name: 'sousamartins-117-candido-136', ids: [281794241, 282043429, 282043430, 281794246, 281794245, 281794244, 281794243], build };
export default mod;

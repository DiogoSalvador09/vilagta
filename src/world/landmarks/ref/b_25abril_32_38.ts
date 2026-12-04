// Rua 25 de Abril, north side, nº 38 to nº 32 (with the corners onto Rua João de Deus and Rua Jacinto José de
// Andrade), and nº 28 on Combatentes, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in
// the order the photos show them; faces with no photo left plain.
//  - 34 (OSM 377478587), the João de Deus corner: yellow, three storeys over grey marble: the "Multicostura" shop
//    windows and door in dark brown aluminium, white scrolled balconies upstairs; on João de Deus the beige garage door
//    under a balcony full of plant pots.
//  - 32 (377478588), the Jacinto corner: white single storey, green plinth, a double green line under the parapet,
//    windows in wide green frames with white roller shutters.
//  - 36 (377478610), the other João de Deus corner: white, two storeys over a grey stone-block plinth: the sliding
//    window, a small window, AC units; on João de Deus the barred window and the brown door.
//  - 38 (377478611): three storeys: blue-grey mosaic on the ground floor, the glass entrance "35", two windows with
//    beige roller shutters, a white door; the balcony with its white rail and mosaic sides.
//  - 28 (377478628, on Combatentes): white, orange pilasters and band, crazy-paving stone plinth, the aluminium door,
//    two windows with roller shutters, a timber-framed balcony full of plants.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), brownAl = '#4a3426';
  const scroll = (F: Parameters<typeof cb.box>[1], g: number, s0: number, s1: number, y: number) => {
    const m = paintMat('#f2f2ee', 0.5, 0.2);
    cb.box(paintMat('#efeeea', 0.7, 0), F, s0, s1, 0, 0.75, g + y - 0.15, g + y);
    cb.box(m, F, s0, s1, 0.7, 0.73, g + y + 0.95, g + y + 1.0);
    for (let s = s0 + 0.08; s < s1; s += 0.1) cb.box(m, F, s - 0.007, s + 0.007, 0.71, 0.72, g + y, g + y + 0.95);
    for (let s = s0 + 0.2; s < s1 - 0.15; s += 0.35) cb.geo(m, new THREE.TorusGeometry(0.1, 0.01, 4, 12), F, s, 0.72, g + y + 0.55);
  };
  // ---- 34: the yellow corner block ----
  const ring34: [number, number][] = [[-152.5, 269.5], [-154.8, 260.9], [-142.2, 257.7], [-140.1, 266.1]];
  const yel = mats.plaster('#f0cf86'), marble = mats.stone('#c2c7c9');
  const s34 = house(cb, {
    a: ring34[0], b: ring34[3], ring: ring34, mass: false, eave: 8.6, wall: yel, base: { y: 2.95, m: marble },
    openings: [
      { kind: 'win', s: 2.5, w: 2.5, y0: 0.6, h: 2.0, col: brownAl, fill: 'glass', cols: 1, rows: 1, frame: { c: brownAl, w: 0.06 } },
      { kind: 'win', s: 4.95, w: 1.6, y0: 0.6, h: 2.0, col: brownAl, fill: 'glass', cols: 1, rows: 1, frame: { c: brownAl, w: 0.06 } },
      { kind: 'door', s: 6.55, w: 0.9, y0: 0.05, h: 2.55, col: brownAl, fill: 'glass', cols: 1, rows: 1, frame: { c: brownAl, w: 0.06 } },
      { kind: 'win', s: 8.1, w: 1.6, y0: 0.6, h: 2.0, col: brownAl, fill: 'glass', cols: 1, rows: 1, frame: { c: brownAl, w: 0.06 } },
      ...[3.3, 6.1].flatMap((y0) => [2.3, 6.6, 10.5].map((s) => ({ kind: 'french' as const, s, w: 1.0, y0, h: 2.1, col: '#efefea', frame: { c: '#f3eee0', w: 0.08 }, shutter: 0.35 }))),
    ],
  });
  for (const y of [3.3, 6.1]) { scroll(s34.F, s34.g, 1.0, 3.6, y); scroll(s34.F, s34.g, 6.0, 7.2, y); scroll(s34.F, s34.g, 9.9, 11.1, y); }
  // the shop's window poster
  cb.plane(textTex(256, 192, (x) => {
    x.fillStyle = '#f4f1f3'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#9b2f6a'; x.font = 'bold 20px sans-serif'; x.fillText('MULTICOSTURA', 60, 40);
    for (let i = 0; i < 6; i++) { x.fillStyle = ['#3d4f7a', '#c48aa6', '#2f2f35', '#d9b38c', '#6c8fb3', '#8a3b55'][i]; x.fillRect(60 + i * 24, 80 + (i % 2) * 8, 20, 100); }
  }), s34.F, 2.5, -0.15, s34.g + 1.6, 1.3, 1.0);
  // the pale shop interior seen through the other windows and the door
  for (const [ss, w, y0, h] of [[4.95, 1.5, 0.65, 1.9], [8.1, 1.5, 0.65, 1.9], [6.55, 0.8, 0.6, 1.9]] as const) cb.plane(paintMat('#e6e2da', 0.9, 0), s34.F, ss, -0.15, s34.g + y0 + h / 2, w, h);
  cb.plane(paintMat('#ece9e3', 0.9, 0), s34.F, 2.5, -0.152, s34.g + 1.6, 2.4, 1.9);
  const w34 = house(cb, {
    a: ring34[1], b: ring34[0], ring: ring34, mass: false, roof: false, eave: 8.6, wall: yel, base: { y: 2.95, m: marble },
    openings: [
      { kind: 'win', s: 2.3, w: 2.6, y0: 0.05, h: 2.45, col: '#e7dccb', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      { kind: 'french', s: 2.3, w: 1.6, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.3 },
      { kind: 'french', s: 2.3, w: 1.0, y0: 6.1, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
    ],
  });
  scroll(w34.F, w34.g, 1.0, 3.8, 3.3);
  for (let k = 0; k < 6; k++) cb.geo(paintMat('#a85a3a', 0.8, 0), new THREE.CylinderGeometry(0.12, 0.09, 0.2, 8), w34.F, 1.3 + k * 0.45, 0.45, w34.g + 3.4);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [s34.F.W(0.3, -0.3), s34.F.W(s34.L, -0.3), ring34[2], w34.F.W(0, -0.3)], s34.g - 0.5, s34.g + 8.6);
  cb.mass(paintMat('#c9c4b9', 0.95, 0), ring34, s34.g + 8.6, s34.g + 8.63, false);
  // ---- 32: white with green trims (the Jacinto corner) ----
  const grn = '#1f5a3c';
  const ring32: [number, number][] = [[-142.2, 257.7], [-138.6, 256.7], [-129.0, 254.2], [-126.7, 262.7], [-140.1, 266.1]];
  const trims = [{ y0: 3.05, y1: 3.17, c: grn }, { y0: 3.32, y1: 3.44, c: grn }, { y0: 3.88, y1: 3.95, c: grn, p: 0.06 }];
  house(cb, {
    a: ring32[4], b: ring32[3], ring: ring32, eave: 3.4, parapet: 3.95, wall: W, plinth: { y: 0.55, c: grn }, bands: trims,
    openings: [5.5, 8.5, 11.6].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: 0.95, h: 1.3, col: '#efefea', frame: { c: grn, w: 0.15 }, shutter: 0.92 })),
  });
  house(cb, { a: ring32[3], b: ring32[2], ring: ring32, mass: false, roof: false, eave: 3.4, parapet: 3.95, wall: W, plinth: { y: 0.55, c: grn }, bands: trims, openings: [] });
  // ---- 36: the other João de Deus corner ----
  const ring36: [number, number][] = [[-162.2, 266.7], [-160.8, 272.0], [-172.2, 275.1], [-173.1, 271.7], [-169.2, 270.6], [-169.7, 268.6]];
  const blocks = mats.stone('#a9aba6');
  const s36 = house(cb, {
    a: ring36[2], b: ring36[1], ring: ring36, mass: false, eave: 6.5, parapet: 7.0, wall: W, base: { y: 0.9, m: blocks },
    openings: [
      { kind: 'win', s: 4.6, w: 1.45, y0: 1.05, h: 1.2, col: '#d8c39a', fill: 'glass', cols: 2, rows: 1, frame: { c: '#e3dfd4', w: 0.12, sill: true } },
      { kind: 'win', s: 7.5, w: 0.6, y0: 1.1, h: 1.1, col: '#efefea', cols: 1, rows: 2, frame: { c: '#e3dfd4', w: 0.1, sill: true } },
      { kind: 'win', s: 2.5, w: 1.1, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.6 },
      { kind: 'win', s: 6.8, w: 0.9, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.5 },
    ],
  });
  for (const s of [6.0, 8.6]) cb.box(paintMat('#efefec', 0.5, 0.1), s36.F, s, s + 0.75, 0, 0.28, s36.g + 2.45, s36.g + 3.0);
  const e36 = house(cb, {
    a: ring36[1], b: ring36[0], ring: ring36, mass: false, roof: false, eave: 6.5, parapet: 7.0, wall: W, plinth: { y: 0.35, c: '#cfcdc6' },
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', fill: 'glass', cols: 3, rows: 3, frame: { c: '#e3dfd4', w: 0.12, sill: true } },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.3, col: '#5e3a26', fill: 'panels', frame: { c: '#e3dfd4', w: 0.1 } },
      { kind: 'win', s: 1.5, w: 1.0, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.6 },
      { kind: 'win', s: 3.4, w: 0.5, y0: 4.4, h: 0.6, col: '#efefea', frame: { c: '#f1f0ea', w: 0.06 } },
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), [s36.F.W(0, -0.3), s36.F.W(s36.L - 0.3, -0.3), e36.F.W(0.3, -0.3), e36.F.W(e36.L, -0.3), ring36[5], ring36[4], ring36[3]], s36.g - 0.5, s36.g + 6.5);
  // ---- 38: mosaic ground floor, the long balcony ----
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => {
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#7f8c96', '#97a3ab', '#6b7882', '#a9b2b8'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.5, 3.5); }
  })) });
  cb.b.setUV(mosaic, 0.3);
  const h38 = house(cb, {
    a: [-181.7, 277.5], b: [-172.2, 275.1], ring: [[-181.7, 277.5], [-172.2, 275.1], [-173.1, 271.7], [-175.8, 261.8], [-185.2, 264.1], [-184.9, 265.1]],
    eave: 9.1, wall: W, plinth: { y: 0.35, c: '#5a6066', stone: true },
    openings: [
      { kind: 'door', s: 1.6, w: 1.1, y0: 0.05, h: 2.55, col: '#d8dad8', fill: 'glass', cols: 2, rows: 2, frame: { c: '#e2e2de', w: 0.08 } },
      { kind: 'win', s: 4.0, w: 1.25, y0: 1.3, h: 1.25, col: '#efefea', frame: 'none', shutter: 0.8 },
      { kind: 'win', s: 5.9, w: 1.25, y0: 1.3, h: 1.25, col: '#efefea', frame: 'none', shutter: 0.8 },
      { kind: 'door', s: 8.6, w: 0.75, y0: 0.05, h: 2.2, col: '#f1f1ed', fill: 'panels', frame: { c: '#e2e2de', w: 0.08 } },
      ...[3.2, 6.1].flatMap((y0) => [2.4, 5.0, 7.4].map((s) => ({ kind: 'french' as const, s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 0.5, s1: 8.4, y: 3.0, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  cb.box(mosaic, h38.F, 2.4, 7.2, -0.01, 0.04, h38.g + 0.35, h38.g + 1.25);
  for (const s of [0.5, 8.4]) cb.box(mosaic, h38.F, s - 0.06, s + 0.06, 0, 1.0, h38.g + 3.0, h38.g + 4.0);
  // ---- 28 on Combatentes: orange pilasters, the timber balcony ----
  const org = '#e9a447';
  const paving = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(128, 64, (x) => {
    x.fillStyle = '#7d6a54'; x.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 26; i++) { x.fillStyle = ['#d9c3a0', '#cdb08a', '#e2cfae'][i % 3]; const cx = (i * 37) % 128, cy = (i * 23) % 64; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 18, cy + 3); x.lineTo(cx + 14, cy + 15); x.lineTo(cx - 2, cy + 12); x.fill(); }
  })) });
  cb.b.setUV(paving, 0.8);
  const h28 = house(cb, {
    a: [-185.9, 223.6], b: [-194.7, 226.0], ring: [[-185.9, 223.6], [-194.7, 226.0], [-192.7, 233.7], [-189.9, 233.0], [-188.6, 238.5], [-182.6, 237.1], [-183.4, 234.1], [-184.5, 229.5]],
    eave: 9.7, wall: W, base: { y: 0.6, m: paving },
    bands: [{ y0: 0, y1: 9.7, c: org, s0: 0, s1: 0.2 }, { y0: 0, y1: 9.7, c: org, s0: 8.9, s1: 9.1 }, { y0: 3.0, y1: 3.15, c: org }],
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.3, col: '#d9dbd9', fill: 'glass', cols: 1, rows: 1, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 4.0, w: 1.0, y0: 1.05, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.1, sill: true }, shutter: 0.4 },
      { kind: 'win', s: 7.4, w: 1.0, y0: 1.05, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.1, sill: true }, shutter: 0.4 },
      ...[3.4, 6.3].flatMap((y0) => [1.6, 4.0, 7.4].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0, h: 1.4, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.5 }))),
    ],
  });
  // the timber-framed balcony: slab, posts and rails, a planter of green
  const wood = paintMat('#d39a52', 0.8, 0);
  cb.box(paintMat('#e8e6df', 0.7, 0), h28.F, 1.0, 6.6, 0, 1.0, h28.g + 3.15, h28.g + 3.3);
  for (const s of [1.05, 3.8, 6.55]) cb.box(wood, h28.F, s - 0.05, s + 0.05, 0.9, 1.0, h28.g + 3.3, h28.g + 4.4);
  for (const y of [3.4, 3.9, 4.35]) cb.box(wood, h28.F, 1.0, 6.6, 0.9, 1.0, h28.g + y, h28.g + y + 0.08);
  cb.box(wood, h28.F, 2.6, 4.0, 0.45, 0.85, h28.g + 3.95, h28.g + 4.25);
  cb.geo(paintMat('#5d8a3e', 0.9, 0), new THREE.IcosahedronGeometry(0.35, 0).scale(1.6, 0.8, 0.6), h28.F, 3.3, 0.65, h28.g + 4.45);
}

const mod: RefModule = {
  name: '25abril-32-38',
  ids: [377478587, 377478588, 377478610, 377478611, 377478628],
  build,
};
export default mod;

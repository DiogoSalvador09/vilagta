// The crossing of Rua dos Combatentes da Grande Guerra with Rua João de Deus, from Diogo's photos (Street View
// 2026-05), on the align.json fronts. Openings in the order the photos show them; faces with no photo left plain.
//  - "Loja da Água" (OSM 377478584), the north-east corner: a modern white block. On Combatentes the recessed glass
//    door under a flat canopy, the cream stone cladding with its little transom window, the street plate, the big
//    shop window in its deep white box frame; on João de Deus the shop window with the Águas de VRSA vinyl. Upstairs
//    tall narrow windows, each in a deep white box.
//  - João de Deus 92 (377484820), the south-east corner: white, two storeys, grey marble plinth, under a hipped tile
//    roof. On João de Deus the window with its white roller shutter, the meter box, the grey door "100" with its glass
//    slit; the first-floor balcony with its yellow edge and white balustrade runs on over nº 90. On Combatentes a
//    window below the balcony and one further east.
//  - João de Deus 90 (377484821): the window with its grey roller shutter, the balcony over it, a window upstairs.
//  - João de Deus 88 (377484822): the little shop: brown-framed glass door and window under a white awning, two AC units.
//  - João de Deus 86 (377484823): the high white yard wall with the brown door and the grey double meter door.
import * as THREE from 'three';
import { Fr, type P, ccw, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const white = '#f4f4f0', yel = '#e7c46a';

/** A deep white box frame round an opening (the Loja da Água's windows): two cheeks and a head, `d` out from the wall. */
function boxFrame(cb: CB, F: Fr, g: number, s: number, w: number, y0: number, h: number, d: number, t = 0.14) {
  const m = paintMat(white, 0.6, 0);
  cb.box(m, F, s - w / 2 - t, s - w / 2, -0.02, d, g + y0 - 0.05, g + y0 + h + t);
  cb.box(m, F, s + w / 2, s + w / 2 + t, -0.02, d, g + y0 - 0.05, g + y0 + h + t);
  cb.box(m, F, s - w / 2 - t, s + w / 2 + t, -0.02, d, g + y0 + h, g + y0 + h + t);
}

/** The pale vertical blinds drawn behind a shop window (in front of the dark glass the opening sets `d` back). */
let blindTex: THREE.Texture | null = null;
function blinds(cb: CB, F: Fr, g: number, s: number, w: number, y0: number, h: number, d: number) {
  blindTex ??= textTex(128, 64, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#e4e5e1' : '#d3d5d1'; x.fillRect(i * 8, 0, 8, 64); } });
  const t = blindTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 0.9, 1); t.needsUpdate = true;
  cb.plane(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), F, s, -d + 0.012, g + y0 + h / 2, w - 0.1, h - 0.1);
}

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2');
  // ---- Loja da Água: two fronts, one volume set back behind both ----
  const ring84: P[] = [[-159.8, 197.8], [-152.8, 196.0], [-152.1, 198.8], [-150.2, 206.2], [-167.7, 211.0], [-170.6, 200.7]];
  const glassDoor = { kind: 'door' as const, col: '#e8e9e6', fill: 'glass' as const, cols: 1, rows: 1, frame: { c: white, w: 0.06 } };
  const upS = [9.6, 12.6].flatMap((s) => [3.9, 6.9].map((y0) => ({ kind: 'win' as const, s, w: 0.75, y0, h: 1.6, col: '#eeeeea', cols: 1, rows: 2, frame: 'none' as const })));
  const S = house(cb, {
    a: ring84[4], b: ring84[3], ring: ring84, mass: false, eave: 11.0, parapet: 11.6, wall: W,
    openings: [
      { ...glassDoor, s: 6.6, w: 1.1, y0: 0.05, h: 2.55 },
      { ...glassDoor, kind: 'win', s: 11.6, w: 2.5, y0: 0.25, h: 2.5 },
      ...upS,
    ],
  });
  const g = S.g;
  cb.box(mats.stone('#e4dac2'), S.F, 7.3, 10.0, -0.01, 0.06, g - 0.1, g + 2.85);              // the cream stone cladding
  cb.box(paintMat(white, 0.6, 0), S.F, 8.8, 9.8, 0.05, 0.08, g + 2.38, g + 2.68);
  cb.box(paintMat('#3d4a51', 0.15, 0.3), S.F, 8.86, 9.74, 0.08, 0.085, g + 2.43, g + 2.63);    // its transom window
  cb.box(paintMat(white, 0.6, 0), S.F, 5.8, 10.2, 0, 0.6, g + 2.95, g + 3.12);               // the flat canopy
  cb.box(paintMat('#24407a', 0.5, 0), S.F, 10.1, 10.4, -0.01, 0.03, g + 2.2, g + 2.42);        // the street plate
  boxFrame(cb, S.F, g, 11.6, 2.5, 0.25, 2.5, 0.5);
  blinds(cb, S.F, g, 11.6, 2.5, 0.25, 2.5, 0.17);
  blinds(cb, S.F, g, 6.6, 1.1, 0.6, 2.0, 0.22);
  for (const u of upS) boxFrame(cb, S.F, g, u.s, u.w, u.y0, u.h, 0.45, 0.1);
  const Wf = house(cb, {
    a: ring84[5], b: ring84[4], ring: ring84, mass: false, roof: false, eave: 11.0, parapet: 11.6, wall: W,
    openings: [
      { ...glassDoor, kind: 'win', s: 3.4, w: 2.4, y0: 0.25, h: 2.5 },
      ...[3.9, 6.9].map((y0) => ({ kind: 'win' as const, s: 3.4, w: 0.75, y0, h: 1.6, col: '#eeeeea', cols: 1, rows: 2, frame: 'none' as const })),
    ],
  });
  boxFrame(cb, Wf.F, g, 3.4, 2.4, 0.25, 2.5, 0.5);
  blinds(cb, Wf.F, g, 3.4, 2.4, 0.25, 2.5, 0.17);
  for (const y0 of [3.9, 6.9]) boxFrame(cb, Wf.F, g, 3.4, 0.75, y0, 1.6, 0.45, 0.1);
  // the Águas de VRSA vinyl on that window
  const vinyl = textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256);
    x.fillStyle = 'rgba(250,250,248,0.92)'; x.fillRect(0, 0, 512, 70);
    x.fillStyle = '#2d4b57'; x.font = 'bold 44px sans-serif'; x.fillText('águas', 14, 44); x.font = '17px sans-serif'; x.fillText('de Vila Real de Santo António', 150, 44);
    x.fillStyle = 'rgba(250,250,248,0.85)'; x.fillRect(0, 190, 512, 66); x.fillStyle = '#2d4b57'; x.font = 'bold 46px sans-serif'; x.fillText('águas', 14, 240);
  });
  cb.plane(new THREE.MeshStandardMaterial({ map: vinyl, transparent: true, roughness: 0.6 }), Wf.F, 3.4, 0.01, g + 1.5, 2.4, 1.2, { transparent: true });
  cb.mass(paintMat('#e3ded2', 0.9, 0), ccw([S.F.W(0.3, -0.3), S.F.W(S.L, -0.3), ring84[2], ring84[1], ring84[0], Wf.F.W(0, -0.3)]), g - 0.5, g + 11.0);
  cb.mass(paintMat('#cfcbc2', 0.95, 0), ring84, g + 11.0, g + 11.03, false);

  // ---- João de Deus 92: the south-east corner ----
  const ring92: P[] = [[-151.1, 219.4], [-164.8, 222.8], [-166.2, 217.6], [-152.5, 214.1]];
  const plinth = { y: 0.6, c: '#7f878c', stone: true };
  const bal = { y: 3.25, d: 0.9, rail: '#f3f3ef', edge: yel };
  const w92 = house(cb, {
    a: ring92[2], b: ring92[1], ring: ring92, mass: false, roof: false, eave: 6.9, wall: W, plinth,
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.85 },
      { kind: 'door', s: 4.2, w: 0.95, y0: 0.05, h: 2.25, col: '#6e767b', fill: 'panels', frame: { c: '#f1f1ec', w: 0.06 } },
      { kind: 'french', s: 1.5, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
      { kind: 'french', s: 4.2, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.4 },
    ],
    balconies: [{ s0: 0.0, s1: 5.39, ...bal }],
  });
  const g2 = w92.g;
  cb.box(paintMat('#2f3a40', 0.2, 0.3), w92.F, 4.17, 4.23, 0.0, 0.03, g2 + 0.9, g2 + 2.0);       // the door's glass slit
  cb.box(paintMat('#f2f2ee', 0.6, 0), w92.F, 2.6, 2.95, -0.01, 0.08, g2 + 1.35, g2 + 1.85);      // meter box
  cb.box(paintMat('#ecebe6', 0.6, 0), w92.F, 4.85, 5.1, -0.01, 0.08, g2 + 1.2, g2 + 1.45);       // mailbox
  const n92 = house(cb, {
    a: ring92[3], b: ring92[2], ring: ring92, mass: false, roof: false, eave: 6.9, wall: W, plinth,
    openings: [
      { kind: 'win', s: 6.8, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.8 },
      { kind: 'win', s: 10.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.6 },
      { kind: 'win', s: 6.8, w: 0.9, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.5 },
      { kind: 'french', s: 10.6, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.3 },
    ],
    balconies: [{ s0: 8.6, s1: 12.4, ...bal }],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), ccw([w92.F.W(0.3, -0.3), w92.F.W(w92.L, -0.3), ring92[0], n92.F.W(0, -0.3)]), g2 - 0.5, g2 + 6.9);
  rangeRoof(cb, w92.F, w92.L, 14.1, g2 + 6.9, 1.7, 0.4, '#b46a52');
  // ---- João de Deus 90 ----
  house(cb, {
    a: [-164.8, 222.8], b: [-163.4, 228.0], ring: [[-164.8, 222.8], [-163.4, 228.0], [-154.6, 225.8], [-150.5, 224.8], [-149.7, 224.6], [-151.1, 219.4]],
    eave: 6.4, parapet: 6.8, wall: W, plinth,
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.2, col: '#7c8186', frame: { c: '#6f757a', w: 0.06, sill: true }, shutter: 1.0, fill: 'alu' },
      { kind: 'french', s: 1.6, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.6 },
      { kind: 'win', s: 4.5, w: 0.6, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true } },
    ],
    balconies: [{ s0: 0.0, s1: 3.4, ...bal }],
  });
  // ---- João de Deus 88: the little shop ----
  const h88 = house(cb, {
    a: [-163.4, 228.0], b: [-162.7, 230.6], ring: [[-163.4, 228.0], [-162.7, 230.6], [-156.6, 229.1], [-153.9, 228.5], [-154.6, 225.8]],
    eave: 6.1, wall: W, plinth: { y: 0.5, c: '#c9c9c4', stone: true },
    openings: [
      { kind: 'door', s: 0.75, w: 0.85, y0: 0.05, h: 2.2, col: '#5a3a26', fill: 'glass', cols: 1, rows: 1, frame: { c: '#5a3a26', w: 0.07 } },
      { kind: 'win', s: 1.95, w: 1.0, y0: 0.5, h: 1.75, col: '#5a3a26', fill: 'glass', cols: 1, rows: 1, frame: { c: '#5a3a26', w: 0.07 } },
      { kind: 'win', s: 1.3, w: 0.8, y0: 4.1, h: 1.2, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.7 },
    ],
  });
  const aw = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, map: textTex(256, 64, (x) => {
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#6b4a35'; x.font = 'bold 26px sans-serif'; x.fillText('ES', 6, 50);
  }) });
  const awn = new THREE.BoxGeometry(2.5, 0.03, 1.0).rotateX(0.38).translate(0, 0, 0.46);
  cb.geo(aw, awn, h88.F, 1.35, 0, h88.g + 2.55);
  for (const y0 of [3.25, 3.95]) cb.box(paintMat('#ecece8', 0.5, 0.1), h88.F, 1.95, 2.65, 0, 0.3, h88.g + y0, h88.g + y0 + 0.55);
  // ---- João de Deus 86: the high white yard wall ----
  const h86 = house(cb, {
    a: [-162.7, 230.6], b: [-161.2, 236.7], ring: [[-162.7, 230.6], [-161.2, 236.7], [-158.6, 236.0], [-158.0, 238.2], [-160.6, 238.9], [-160.3, 239.9], [-154.3, 238.3], [-155.3, 234.2], [-156.6, 229.1]],
    eave: 2.85, wall: mats.weathered('#f5f4f0'), wallUV: 2.5,
    openings: [
      { kind: 'door', s: 2.6, w: 0.85, y0: 0.05, h: 2.1, col: '#8a4a2e', fill: 'panels', frame: 'none' },
      { kind: 'door2', s: 4.55, w: 1.1, y0: 0.3, h: 1.6, col: '#9b9e9c', fill: 'panels', frame: 'none' },
    ],
  });
  cb.box(paintMat('#e9e8e3', 0.8, 0), h86.F, -0.02, h86.L + 0.02, -0.05, 0.05, h86.g + 2.85, h86.g + 2.95);
}

const mod: RefModule = {
  name: 'combatentes-jdeus',
  ids: [377478584, 377484820, 377484821, 377484822, 377484823],
  build,
};
export default mod;

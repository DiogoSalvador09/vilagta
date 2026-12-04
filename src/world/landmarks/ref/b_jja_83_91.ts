// Rua Jacinto José de Andrade south of Combatentes, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. West side, north -> south: the corner block "91 / 89-A" (OSM 377478595) with its slivers 377497681 and 89
// (377497682), then 377478594, 87 (377478593), 85 (377478592); on the east side nº 83 (377497683), under scaffolding.
//  - 91 / 89-A: white, three storeys; the wide window behind two black shutter panels, the grey meter cabinet and the
//    "Fibra em sua casa" telecom box on the pavement; balconies with dark green bar rails upstairs.
//  - 89 ("103-A"): the brown grille door over a grey marble plinth, a little wall box; a black-railed balcony above.
//  - 377478594: two dark glazed doors over the marble plinth, the balcony and AC units above.
//  - 87 ("103-B"): yellow pilasters each side; the frosted window with its roller box, the dark door "103-B", the
//    brown grille door; a white balcony with a black rail, two AC units under it.
//  - 85: cream, one storey under a moulded cornice; the white double door with tall grilles and the casement window,
//    both in grey stone surrounds.
//  - 83: building site: scaffolding hung with green netting behind a mesh fence.
import * as THREE from 'three';
import { type P, ccw, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), marble = { y: 0.65, c: '#7c8288', stone: true };
  const green = '#24463a';
  // ---- 91 / 89-A: the corner block (Jacinto front z 211-216; its Combatentes face left plain, no photo) ----
  const ring95: P[] = [[-149.7, 224.6], [-151.1, 219.4], [-152.5, 214.1], [-140.5, 211.1], [-139.3, 215.8], [-142.3, 216.5], [-141.6, 219.2], [-141.0, 221.8], [-137.9, 221.1], [-137.8, 221.6]];
  const ups = (s: number) => [3.3, 6.2].map((y0) => ({ kind: 'french' as const, s, w: 0.9, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.4 }));
  house(cb, {
    a: ring95[4], b: ring95[3], ring: ring95, eave: 9.0, parapet: 9.5, wall: W, plinth: { y: 0.3, c: '#e3e1da' },
    openings: [{ kind: 'win', s: 2.4, w: 1.0, y0: 1.1, h: 1.2, col: '#efefea', frame: { c: '#f1f1ec', w: 0.08, sill: true }, shutter: 0.9 }, ...ups(2.4)],
    balconies: [3.3, 6.2].map((y) => ({ s0: 1.4, s1: 3.4, y, d: 0.8, rail: green, edge: '#9ea2a3' })),
  });
  // ---- 377497681: the wide black-shuttered window ----
  const h81 = house(cb, {
    a: [-138.6, 218.4], b: [-139.3, 215.8], ring: [[-138.6, 218.4], [-139.3, 215.8], [-142.3, 216.5], [-141.6, 219.2]],
    eave: 6.7, parapet: 7.2, wall: W, plinth: { y: 0.3, c: '#e3e1da' },
    openings: [
      { kind: 'win', s: 1.35, w: 1.65, y0: 1.15, h: 1.0, col: '#1d1e20', fill: 'panels', frame: 'none' },
      ...[3.3].map((y0) => ({ kind: 'french' as const, s: 1.35, w: 0.9, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.4 })),
    ],
    balconies: [{ s0: 0.2, s1: 2.5, y: 3.3, d: 0.8, rail: green, edge: '#9ea2a3' }],
  });
  // the street cabinets in front: the grey meter cabinet, the telecom box with its poster
  const cab = paintMat('#b9bcbc', 0.6, 0.2);
  cb.box(cab, h81.F, 2.55, 3.15, 0.05, 0.45, h81.g, h81.g + 0.95);
  cb.solid(h81.F, 2.55, 3.15, 0.05, 0.45, h81.g, h81.g + 0.95);
  cb.box(paintMat('#dfe1e0', 0.6, 0.2), h81.F, 0.75, 1.35, 0.15, 0.55, h81.g, h81.g + 1.3);
  cb.solid(h81.F, 0.75, 1.35, 0.15, 0.55, h81.g, h81.g + 1.3);
  const poster = textTex(128, 256, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0d2340'); gr.addColorStop(1, '#13365a'); x.fillStyle = gr; x.fillRect(0, 0, 128, 256);
    x.fillStyle = '#ffffff'; x.font = 'bold 18px sans-serif'; x.fillText('Fibra em', 10, 30); x.fillStyle = '#f2b51c'; x.fillText('sua casa?', 10, 52);
    for (let i = 0; i < 40; i++) { x.fillStyle = ['#c23b3b', '#e7d6b0', '#3f7fb0'][i % 3]; x.fillRect(10 + ((i * 37) % 108), 110 + ((i * 53) % 100), 6, 5); }
  });
  cb.plane(new THREE.MeshStandardMaterial({ map: poster, roughness: 0.5 }), h81.F, 1.05, 0.556, h81.g + 0.68, 0.56, 1.15);
  // ---- 89 ("103-A") ----
  const h82 = house(cb, {
    a: [-137.9, 221.1], b: [-138.6, 218.4], ring: [[-137.9, 221.1], [-138.6, 218.4], [-141.6, 219.2], [-141.0, 221.8]],
    eave: 9.1, wall: W, plinth: marble,
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.25, col: '#5e3b27', fill: 'glass', cols: 2, rows: 5, frame: { c: '#f1f1ec', w: 0.08 } },
      { kind: 'french', s: 1.4, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
      { kind: 'french', s: 1.4, w: 0.9, y0: 6.2, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.5 },
    ],
    balconies: [{ s0: 0.1, s1: 2.7, y: 3.3, d: 0.8, rail: '#1d1e20', edge: '#e9e8e3' }],
  });
  cb.box(paintMat('#ecebe6', 0.6, 0), h82.F, 1.65, 1.9, -0.01, 0.06, h82.g + 1.3, h82.g + 1.6);
  // ---- 377478594: two dark glazed doors ----
  house(cb, {
    a: [-136.9, 225.0], b: [-137.8, 221.6], ring: [[-136.9, 225.0], [-137.8, 221.6], [-149.7, 224.6], [-150.5, 224.8], [-149.5, 229.1], [-145.7, 228.3], [-145.9, 227.2]],
    eave: 11.7, wall: W, plinth: marble,
    bands: [{ y0: 0, y1: 11.7, c: '#e9c86e', s0: 0, s1: 0.18 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.9, y0: 0.05, h: 2.3, col: '#24211f', fill: 'glass', cols: 1, rows: 1, frame: 'none' },
      { kind: 'door', s: 2.4, w: 0.9, y0: 0.05, h: 2.3, col: '#24211f', fill: 'glass', cols: 1, rows: 1, frame: 'none' },
      ...[3.3, 6.2, 9.1].map((y0) => ({ kind: 'french' as const, s: 1.7, w: 1.0, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 3.3, y: 3.3, d: 0.85, rail: '#1d1e20', edge: '#e9e8e3' }],
  });
  // ---- 87 ("103-B") ----
  const yp = '#ecc867';
  const h87 = house(cb, {
    a: [-135.9, 228.6], b: [-136.9, 225.0], ring: [[-135.9, 228.6], [-136.9, 225.0], [-145.9, 227.2], [-145.7, 228.3], [-145.0, 230.8]],
    eave: 9.7, wall: W, plinth: marble,
    bands: [{ y0: 0, y1: 9.7, c: yp, s0: 0, s1: 0.22 }, { y0: 0, y1: 9.7, c: yp, s0: 3.52, s1: 3.74 }],
    openings: [
      { kind: 'win', s: 0.95, w: 1.2, y0: 0.75, h: 1.45, col: '#d8dad6', fill: 'glass', cols: 1, rows: 1, frame: { c: '#eeeeea', w: 0.05 } },
      { kind: 'door', s: 2.1, w: 0.75, y0: 0.05, h: 2.2, col: '#1f1d1c', fill: 'glass', cols: 1, rows: 1, frame: { c: '#eeeeea', w: 0.05 } },
      { kind: 'door', s: 3.0, w: 0.7, y0: 0.05, h: 2.15, col: '#5e3b27', fill: 'glass', cols: 2, rows: 5, frame: { c: '#eeeeea', w: 0.05 } },
      ...[3.3, 6.2].map((y0) => ({ kind: 'french' as const, s: 1.8, w: 1.0, y0, h: 2.1, col: '#efefea', frame: 'none' as const, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.25, s1: 3.5, y: 3.0, d: 0.85, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // the frosted glass + roller box of the window, the AC units under the balcony
  cb.plane(paintMat('#cfd3d2', 0.3, 0), h87.F, 0.95, -0.15, h87.g + 1.47, 1.1, 1.35);
  cb.box(paintMat('#ecebe6', 0.6, 0), h87.F, 0.3, 1.6, -0.01, 0.12, h87.g + 2.2, h87.g + 2.38);
  for (const [s0, y0] of [[0.9, 2.35], [1.8, 2.35]] as const) cb.box(paintMat('#efefec', 0.5, 0.1), h87.F, s0, s0 + 0.75, 0, 0.28, h87.g + y0, h87.g + y0 + 0.55);
  // ---- 85: the old cream one-storey ----
  const stone = { c: '#a9aaa2', w: 0.16, stone: true };
  const h85 = house(cb, {
    a: [-134.7, 233.3], b: [-135.9, 228.6], ring: [[-134.7, 233.3], [-135.9, 228.6], [-145.0, 230.8], [-150.8, 232.1], [-150.6, 233.0], [-155.3, 234.2], [-154.3, 238.3], [-145.1, 235.9]],
    eave: 3.8, parapet: 4.4, wall: mats.weathered('#efe6cd'), wallUV: 2.5, plinth: { y: 0.3, c: '#a9aaa2', stone: true },
    openings: [
      { kind: 'door2', s: 1.1, w: 1.0, y0: 0.05, h: 2.35, col: '#f1f0ec', fill: 'glass', cols: 2, rows: 1, frame: stone },
      { kind: 'win', s: 3.2, w: 0.85, y0: 0.95, h: 1.35, col: '#f3f2ee', cols: 2, rows: 3, frame: { ...stone, sill: true } },
    ],
  });
  // the white grille bars in the double door's glass, the moulded cornice
  for (let s = 0.7; s < 1.55; s += 0.1) cb.box(paintMat('#f1f0ec', 0.5, 0.1), h85.F, s - 0.012, s + 0.012, -0.2, -0.18, h85.g + 0.6, h85.g + 2.3);
  cb.box(paintMat('#e9e2cc', 0.7, 0), h85.F, -0.03, h85.L + 0.03, -0.01, 0.1, h85.g + 3.0, h85.g + 3.18);
  cb.box(paintMat('#e9e2cc', 0.7, 0), h85.F, -0.03, h85.L + 0.03, -0.01, 0.16, h85.g + 3.18, h85.g + 3.3);
  // ---- 83 (east side): the building site ----
  const ring83: P[] = [[-120.1, 206.0], [-118.5, 211.9], [-117.2, 216.8], [-130.1, 220.1], [-132.9, 209.4]];
  const s83 = house(cb, {
    a: ring83[4], b: ring83[3], ring: ring83, eave: 6.6, wall: mats.plaster('#d9d6cc'), roof: '#9c988f',
    openings: [
      { kind: 'door', s: 5.6, w: 1.2, y0: 0.05, h: 2.3, col: '#3a2e24', fill: 'panels', frame: 'none' },
      ...[2.0, 5.6, 9.2].map((s) => ({ kind: 'win' as const, s, w: 1.1, y0: 3.8, h: 1.3, col: '#3a3836', fill: 'panels' as const, frame: 'none' as const })),
    ],
  });
  const pole = paintMat('#8d9296', 0.4, 0.6), net = new THREE.MeshStandardMaterial({ color: '#3f6b55', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
  for (let s = 0; s <= s83.L + 0.01; s += s83.L / 5) for (const d of [0.25, 1.15]) cb.box(pole, s83.F, s - 0.025, s + 0.025, d - 0.025, d + 0.025, s83.g, s83.g + 7.4);
  for (const y of [2.1, 4.2, 6.3]) { cb.box(paintMat('#b39a70', 0.9, 0), s83.F, 0, s83.L, 0.2, 1.2, s83.g + y, s83.g + y + 0.05); cb.box(pole, s83.F, 0, s83.L, 1.13, 1.17, s83.g + y + 1.0, s83.g + y + 1.04); }
  cb.panel(net, s83.F.sub(0, 1.2, 0), 0, s83.L, s83.g + 2.15, s83.g + 7.3);
  // the mesh fence round its foot
  const mesh = new THREE.MeshStandardMaterial({ color: '#4c6c5c', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  cb.panel(mesh, s83.F.sub(0, 1.6, 0), 0, s83.L, s83.g + 0.05, s83.g + 2.0);
  cb.solid(s83.F, 0, s83.L, 1.55, 1.65, s83.g, s83.g + 2.0);
  for (let s = 0; s <= s83.L + 0.01; s += s83.L / 4) cb.box(pole, s83.F, s - 0.03, s + 0.03, 1.57, 1.63, s83.g, s83.g + 2.05);
  void ccw;
}

const mod: RefModule = {
  name: 'jja-83-91',
  ids: [377478595, 377497681, 377497682, 377478594, 377478593, 377478592, 377497683],
  build,
};
export default mod;

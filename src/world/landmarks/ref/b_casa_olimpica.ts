// Casa Olímpica (OSM 286066321) on the corner by Rua da Princesa, and Rua da Princesa 86 - 90 (286066323 - 325), from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Casa Olímpica's notched north front is built flat on
// its outer line (s from the east).
//  - Casa Olímpica: weathered white, two storeys, a grey plinth: the Euronet cash machine in a stone frame under the
//    blue "Mobile · phone repair" banner, the round taxi sign on its bracket, the green door, the white roller shutter
//    under its box, a dark glass door, another shutter, the glass door, the green-framed window and the lawyers' glass
//    plaque; long balconies with white iron balustrades on stone slabs upstairs, arched French windows.
//  - Princesa 86: the glass door and the green door with its knocker in stone frames, small-paned windows upstairs.
//  - Princesa 88: weathered blue-grey: the brown casement, a small-paned window upstairs, a stone pilaster.
//  - Princesa 90: the green carriage doors under a balcony with a white iron balustrade, the lantern, the beige roller
//    garage door, small-paned windows upstairs.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const stone = { c: '#d9d0bb', w: 0.15, stone: true }, white = mats.weathered('#f3f1ea'), grn = '#2b5a40';
  const ironBal = (F: Fr, g: number, s0: number, s1: number, y: number, d = 0.9) => {
    cb.box(mats.stone('#d9d0bb'), F, s0, s1, 0, d, g + y - 0.18, g + y);
    for (let s = s0 + 0.4; s < s1; s += 1.2) cb.box(mats.stone('#d9d0bb'), F, s - 0.08, s + 0.08, 0, d * 0.8, g + y - 0.45, g + y - 0.18);
    const m = paintMat('#f1f1ec', 0.5, 0.2);
    cb.box(m, F, s0, s1, d - 0.05, d - 0.01, g + y + 0.95, g + y + 1.0);
    for (let s = s0 + 0.05; s < s1; s += 0.09) cb.box(m, F, s - 0.01, s + 0.01, d - 0.04, d - 0.02, g + y, g + y + 0.95);
    for (const e of [s0, s1]) cb.box(m, F, e - 0.02, e + 0.02, 0, d, g + y + 0.95, g + y + 1.0);
  };
  // ---- Casa Olímpica ----
  const ring: [number, number][] = [[61.9, -112.4], [45.5, -108.2], [44.1, -113.8], [56.8, -117.1], [55.0, -124.1], [58.7, -125.1]];
  const M = (v: number) => 16.93 - v;   // the photos are laid out from the east end; the front runs west -> east
  const ups: Opening[] = [1.5, 3.4, 5.4, 7.4, 10.0, 12.0, 14.0, 15.8].map((s) => ({ kind: 'french', s: M(s), w: 0.9, y0: 3.3, h: 2.2, col: '#efefea', cols: 2, rows: 3, frame: stone, arch: 0.3 }));
  const h = house(cb, {
    a: ring[1], b: ring[0], ring, eave: 7.6, wall: white, wallUV: 3, plinth: { y: 0.5, c: '#a3a7a8' }, cornice: '#e6e1d4',
    openings: [
      { kind: 'win', s: M(1.5), w: 1.0, y0: 0.6, h: 1.6, col: '#3d4144', fill: 'glass', cols: 1, rows: 1, frame: { ...stone, w: 0.22 } },
      { kind: 'door', s: M(4.4), w: 0.85, y0: 0.05, h: 2.4, col: grn, fill: 'panels', frame: stone },
      { kind: 'win', s: M(6.0), w: 1.2, y0: 0.05, h: 2.3, col: '#ecebe6', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: { c: '#8f9496', w: 0.15 } },
      { kind: 'door', s: M(8.3), w: 0.9, y0: 0.05, h: 2.4, col: '#2b2d2f', fill: 'glass', cols: 1, rows: 2, frame: stone },
      { kind: 'win', s: M(10.4), w: 1.0, y0: 0.05, h: 2.3, col: '#ecebe6', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: stone },
      { kind: 'door', s: M(12.4), w: 0.85, y0: 0.05, h: 2.4, col: '#2b2d2f', fill: 'glass', cols: 1, rows: 2, frame: stone },
      { kind: 'win', s: M(14.3), w: 1.0, y0: 0.7, h: 1.5, col: grn, cols: 1, rows: 1, frame: stone },
      ...ups,
    ],
  });
  const g = h.g;
  ironBal(h.F, g, M(8.3), M(0.6), 3.3); ironBal(h.F, g, M(16.4), M(9.3), 3.3);
  cb.box(paintMat('#efefea', 0.6, 0), h.F, M(6.65), M(5.35), -0.02, 0.2, g + 2.35, g + 2.7);                // the shutter box
  // the ATM's screen, the blue banner and the ATM sign, the round taxi sign on its bracket, the lawyers' plaque
  cb.plane(textTex(64, 96, (x) => { x.fillStyle = '#d7dadb'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#1b62b0'; x.fillRect(0, 0, 64, 18); x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif'; x.fillText('ATM', 20, 13); x.fillStyle = '#26313a'; x.fillRect(14, 28, 36, 26); x.fillStyle = '#9aa1a5'; x.fillRect(14, 62, 36, 22); }), h.F, M(1.5), -0.15, g + 1.4, 0.9, 1.4);
  cb.plane(textTex(512, 128, (x) => { x.fillStyle = '#1f3c8f'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.font = 'bold 56px sans-serif'; x.fillText('MOBILE', 170, 62); x.font = 'bold 22px sans-serif'; x.fillText('PHONE REPAIR  |  PHONE ACCESSORIES', 120, 100); for (let i = 0; i < 6; i++) { x.fillStyle = ['#e33', '#3a3', '#fc3', '#39f', '#c3c', '#fff'][i]; x.fillRect(14 + i * 24, 20, 18, 86); } }), h.F, M(1.4), 0.05, g + 2.95, 2.6, 0.65);
  cb.plane(textTex(64, 48, (x) => { x.fillStyle = '#ffd200'; x.fillRect(0, 0, 64, 48); x.fillStyle = '#1b3a8a'; x.font = 'bold 20px sans-serif'; x.fillText('ATM', 10, 32); }), h.F, M(0.25), 0.06, g + 2.95, 0.4, 0.3);
  cb.box(paintMat('#2a2a2a', 0.5, 0.4), h.F, M(4.0), M(3.95), 0, 0.5, g + 2.75, g + 2.8);
  cb.geo(new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(128, 128, (x) => { x.fillStyle = '#f5f5f2'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#2f8a3f'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.fillStyle = '#d52b2b'; x.beginPath(); x.moveTo(64, 26); x.lineTo(84, 64); x.lineTo(44, 64); x.fill(); x.fillStyle = '#1b3a8a'; x.font = 'bold 18px sans-serif'; x.fillText('TAXIS', 36, 96); }) }), new THREE.CylinderGeometry(0.33, 0.33, 0.04, 24).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), h.F, M(3.95), 0.45, g + 2.55);
  cb.plane(textTex(128, 96, (x) => { x.fillStyle = 'rgba(214,226,222,0.95)'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#5a6a6a'; x.font = 'bold 11px serif'; x.fillText('ISABEL FERNANDES', 14, 26); x.font = '8px serif'; x.fillText('MANUEL RAMIRO FERNANDES', 14, 40); x.font = 'bold 12px serif'; x.fillText('ADVOGADOS', 30, 78); }), h.F, M(15.7), 0.03, g + 1.7, 0.9, 0.65);
  // ---- Rua da Princesa 86, 88, 90 (west fronts, s from the north) ----
  const panes = (s: number, y0: number): Opening => ({ kind: 'win', s, w: 0.85, y0, h: 1.2, col: '#f3f3ef', cols: 4, rows: 4, frame: stone });
  house(cb, {
    a: [40.1, -129.6], b: [42.3, -120.9], ring: [[40.1, -129.6], [42.3, -120.9], [55.0, -124.1], [58.7, -125.1], [56.4, -133.8], [54.0, -133.1]],
    eave: 6.0, wall: mats.plaster('#f5f5f1'), plinth: { y: 0.4, c: '#dcd9d1' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.4, col: '#2c2e30', fill: 'glass', cols: 1, rows: 2, frame: stone },
      { kind: 'door', s: 3.4, w: 0.9, y0: 0.05, h: 2.3, col: '#24503d', fill: 'panels', frame: stone },
      panes(1.2, 3.6), panes(3.4, 3.6), panes(6.6, 3.6),
    ],
  });
  // 88: the beige roller garage door over its green lower panel
  const h88 = house(cb, {
    a: [39.1, -133.4], b: [40.1, -129.6], ring: [[39.1, -133.4], [40.1, -129.6], [54.0, -133.1], [53.0, -137.0]],
    eave: 6.2, wall: mats.plaster('#f6f6f2'), plinth: { y: 0.35, c: '#dcd9d1' },
    openings: [
      { kind: 'win', s: 1.9, w: 1.6, y0: 0.05, h: 2.3, col: '#d6c7a8', fill: 'alu', shutter: 0.8, cols: 1, rows: 1, frame: stone },
      panes(1.9, 3.9),
    ],
  });
  cb.box(paintMat(grn, 0.6, 0), h88.F, 1.1, 2.7, -0.19, -0.17, h88.g + 0.05, h88.g + 0.6);
  // 90: the weathered blue-grey house at its north end, a stone pilaster, then the green carriage doors under the balcony
  const h90 = house(cb, {
    a: [37.1, -141.1], b: [39.1, -133.4], ring: [[37.1, -141.1], [39.1, -133.4], [53.0, -137.0], [54.7, -137.4], [54.5, -138.3], [53.9, -140.7], [49.3, -139.5], [48.1, -143.9], [47.4, -143.7]],
    eave: 7.3, wall: mats.plaster('#f6f6f2'), plinth: { y: 0.35, c: '#dcd9d1' },
    openings: [
      { kind: 'win', s: 1.8, w: 0.9, y0: 1.0, h: 1.2, col: '#6b3f28', cols: 2, rows: 3, frame: stone },
      panes(1.8, 3.9),
      { kind: 'door2', s: 5.9, w: 2.0, y0: 0.05, h: 2.6, col: grn, fill: 'panels', frame: stone },
      { ...panes(5.9, 3.5), kind: 'french', h: 2.0 },
    ],
  });
  cb.box(mats.weathered('#bfc8cb'), h90.F, 0, 3.6, -0.005, 0.005, h90.g + 0.35, h90.g + 7.3);
  cb.box(mats.stone('#d9d0bb'), h90.F, 3.6, 4.1, -0.01, 0.08, h90.g, h90.g + 7.3);
  ironBal(h90.F, h90.g, 4.8, 7.0, 3.4, 0.7);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h90.F, 7.5, 0.35, h90.g + 3.0);
}

const mod: RefModule = { name: 'casa-olimpica', ids: [286066321, 286066323, 286066324, 286066325], build };
export default mod;

// Rua Conselheiro Frederico Ramirez 5 (south side) and 8 / 10 (north side) east of José Barão, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Nº 5's notched OSM front is built flat on its outer line.
//  - 5 (OSM 286292909): white, two storeys, stone surrounds: the "Arquitetura · makinark" office window, the grey door,
//    two doors in carved stone frames; ornate scrolled iron balconies upstairs, an arched window.
//  - 8 (286415007): white over a grey plinth, a grey band at the first floor: the gym's glass door in its grey frame.
//  - 10 (286401632): the same style: a tall narrow window in a grey frame (the rest of that front has no photo).
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#ddd5c2', w: 0.14, stone: true }, gr = '#9a9e9f';
  const scroll = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    const m = paintMat('#1d1e20', 0.5, 0.45);
    cb.box(mats.stone('#ddd5c2'), F, s0, s1, 0, 0.55, g + y - 0.14, g + y);
    cb.box(m, F, s0, s1, 0.5, 0.53, g + y + 0.95, g + y + 1.0);
    for (let s = s0 + 0.05; s < s1; s += 0.1) cb.box(m, F, s - 0.006, s + 0.006, 0.51, 0.52, g + y, g + y + 0.95);
    for (let s = s0 + 0.2; s < s1 - 0.15; s += 0.32) cb.geo(m, new THREE.TorusGeometry(0.1, 0.01, 4, 12), F, s, 0.52, g + y + 0.5);
  };
  // ---- 5 (north front, s from the east) ----
  const ring5: [number, number][] = [[40.7, -98.1], [29.8, -95.1], [34.0, -79.6], [35.3, -80.0], [44.8, -82.5], [44.2, -84.8], [41.7, -84.2], [40.7, -87.7], [43.2, -88.4]];
  const h5 = house(cb, {
    a: ring5[0], b: ring5[1], ring: ring5, eave: 8.5, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, cornice: '#e9e5da',
    bands: [{ y0: 3.4, y1: 3.52, c: '#e9e5da', p: 0.05 }],
    openings: [
      { kind: 'win', s: 2.0, w: 2.2, y0: 0.45, h: 2.1, col: '#e9eae8', fill: 'glass', cols: 1, rows: 1, frame: stone },
      { kind: 'door', s: 4.5, w: 0.85, y0: 0.05, h: 2.4, col: '#b9bcbd', fill: 'panels', frame: stone },
      { kind: 'door', s: 7.3, w: 0.9, y0: 0.05, h: 2.45, col: '#2f4f3e', fill: 'panels', frame: stone, arch: 0.2 },
      { kind: 'door', s: 8.5, w: 0.75, y0: 0.05, h: 2.35, col: '#5a3a26', fill: 'panels', frame: stone },
      { kind: 'french', s: 1.6, w: 0.95, y0: 4.0, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone },
      { kind: 'french', s: 3.0, w: 0.95, y0: 4.0, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone },
      { kind: 'french', s: 5.1, w: 0.95, y0: 4.0, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone },
      { kind: 'french', s: 7.6, w: 0.9, y0: 4.0, h: 2.2, col: '#efefea', cols: 2, rows: 3, frame: stone, arch: 0.45 },
    ],
  });
  scroll(h5.F, h5.g, 0.9, 3.7, 4.0); scroll(h5.F, h5.g, 4.4, 5.8, 4.0); scroll(h5.F, h5.g, 7.0, 8.2, 4.0);
  const ad = textTex(256, 192, (x) => {
    x.fillStyle = '#eef0f0'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#5b5f63'; x.font = 'bold 30px sans-serif'; x.fillText('ARQUITETURA', 22, 40);
    x.strokeStyle = '#5b5f63'; x.lineWidth = 3; x.beginPath(); x.moveTo(128, 70); x.lineTo(150, 100); x.lineTo(106, 100); x.closePath(); x.stroke();
    x.font = '28px sans-serif'; x.fillText('makinark', 70, 140);
  });
  cb.plane(ad, h5.F, 2.0, -0.155, h5.g + 1.5, 2.1, 1.95);
  // ---- 8 and 10 (south fronts, s from the west) ----
  const style = { eave: 6.2, wall: W, plinth: { y: 0.6, c: gr }, bands: [{ y0: 3.1, y1: 3.32, c: gr, p: 0.03 }] };
  const h8 = house(cb, {
    a: [33.8, -104.0], b: [37.3, -104.9], ring: [[33.8, -104.0], [37.3, -104.9], [36.6, -107.6], [33.1, -106.7]], ...style,
    openings: [
      { kind: 'door', s: 1.8, w: 1.2, y0: 0.05, h: 2.6, col: '#2a2c2e', fill: 'glass', cols: 2, rows: 1, frame: { c: gr, w: 0.22 } },
      { kind: 'win', s: 1.8, w: 0.9, y0: 4.0, h: 1.3, col: '#efefea', frame: { c: gr, w: 0.2 }, shutter: 0.4 },
    ],
  });
  cb.plane(textTex(128, 192, (x) => { x.fillStyle = '#2b2d30'; x.fillRect(0, 0, 128, 192); x.fillStyle = '#e8e8e8'; x.font = 'bold 22px sans-serif'; x.fillText('φ', 54, 70); x.font = '11px sans-serif'; x.fillText('ultimate', 40, 95); x.fillText('performance', 30, 110); x.fillStyle = '#c3262c'; x.fillRect(10, 150, 108, 20); }), h8.F, 1.8, -0.185, h8.g + 1.35, 1.08, 2.4);
  house(cb, {
    a: [24.1, -101.5], b: [33.8, -104.0], ring: [[24.1, -101.5], [33.8, -104.0], [33.1, -106.7], [36.6, -107.6], [37.3, -104.9], [38.7, -105.2], [34.9, -120.3], [30.2, -119.1], [31.0, -116.1], [28.0, -115.3], [28.9, -111.8], [21.9, -110.0]], ...style,
    openings: [{ kind: 'win', s: 8.6, w: 0.6, y0: 0.4, h: 2.2, col: '#e9eae8', fill: 'glass', cols: 1, rows: 1, frame: { c: gr, w: 0.2 } }],
  });
}

const mod: RefModule = { name: 'fredramirez-5-10', ids: [286292909, 286415007, 286401632, 286292922, 286292920, 286292918], build };
export default mod;

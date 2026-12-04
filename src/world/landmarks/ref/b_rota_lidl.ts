// Lidl, Avenida das Comunidades Portuguesas (OSM 304655545), from Ricardo's drive video IMG_8671 (4:12-4:20) and the
// park4night photos of its car park (37.192001,-7.424960): a long single-storey store clad in light grey metal
// cassette panels, the glazed entrance in dark grey frames, the logo on the facade; the solar canopies and the blue
// motorhome bays of the car park are the parking module's. By the avenue, on the pavement: the tall pylon (one grey
// pole, the square logo panel at the top, the dark blue panel under it) and the small white kiosk beside it.
// Front: the east side on the car park, s from the north.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { logoTex } from './rotaKit';
import { house, mats } from './facade';

const logo = () => logoTex('lidl');

/** Light grey metal cassette cladding: 1.2 x 0.6 m panels with dark joints. */
function cladding(cb: CB): THREE.Material {
  const t = textTex(128, 64, (x) => {
    x.fillStyle = '#c4c8cb'; x.fillRect(0, 0, 128, 64);
    const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.06)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64);
    x.fillStyle = '#7f8589'; x.fillRect(0, 0, 128, 2); x.fillRect(0, 0, 2, 64);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.35 });
  cb.b.setUV(m, 1.2);
  return m;
}

function build(cb: CB) {
  const h = house(cb, {
    a: [-821.6, 352.3], b: [-845.5, 275.3], ring: [[-872.2, 283.5], [-845.5, 275.3], [-821.6, 352.3], [-848.3, 360.5]],
    eave: 6.6, parapet: 7.2, wall: cladding(cb), base: { y: 0.4, m: mats.plaster('#6f7579') }, roof: '#b9bcbe',
    openings: [
      { kind: 'win', s: 68, w: 14, y0: 0.05, h: 3.6, col: '#4a4f54', fill: 'glass', cols: 7, rows: 2, frame: 'none' },
      { kind: 'door2', s: 72, w: 3.2, y0: 0.0, h: 2.6, col: '#4a4f54', fill: 'glass', cols: 2, rows: 1, frame: 'none' },
      { kind: 'door2', s: 10, w: 4, y0: 0.0, h: 4.2, col: '#9aa0a6', fill: 'alu', shutter: 1, frame: 'none' },
    ],
  });
  cb.plane(logo(), h.F, 77.0, 0.2, h.g + 5.3, 2.4, 2.4);
  cb.box(paintMat('#4a4f54', 0.5, 0.3), h.F, 60.5, 75.5, 0, 2.2, h.g + 3.7, h.g + 3.9);   // the flat canopy over the entrance
  // the pylon on the avenue pavement (between the car park's service road, ~42 m out, and the avenue's kerb, ~49 m),
  // its panels facing up and down the road, the white kiosk beside it
  const P = h.F.sub(57.8, 46.5, 1), pole = paintMat('#b9bdc0', 0.4, 0.5);
  cb.box(pole, P, -0.16, 0.16, -0.16, 0.16, h.g, h.g + 10.9);
  cb.box(paintMat('#0050aa', 0.6, 0), P, -1.45, 1.45, -0.14, 0.14, h.g + 8.1, h.g + 11.0);
  cb.box(paintMat('#1c3f78', 0.6, 0), P, -1.25, 1.25, -0.12, 0.12, h.g + 6.7, h.g + 7.9);
  for (const back of [false, true]) {
    cb.plane(logo(), P, 0, back ? -0.15 : 0.15, h.g + 9.55, 2.8, 2.8, { back });
    cb.plane(textTex(256, 128, (x) => {
      x.fillStyle = '#1c3f78'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ffffff'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center';
      x.fillText('Seg - Sáb 8:00 - 21:00', 128, 52); x.fillText('Dom 8:00 - 20:00', 128, 94);
    }), P, 0, back ? -0.13 : 0.13, h.g + 7.3, 2.4, 1.15, { back });
  }
  cb.box(mats.plaster('#f1f0ec'), h.F.sub(54.0, 44.2, 0), -1.6, 1.6, -1.1, 1.1, h.g, h.g + 2.4);
  cb.solid(P, -0.25, 0.25, -0.25, 0.25, h.g, h.g + 11);
}

const mod: RefModule = { name: 'rota-lidl', ids: [304655545], build };
export default mod;

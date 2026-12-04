// Lidl, Avenida das Comunidades Portuguesas (OSM 304655545), as Ricardo's drive video IMG_8671 shows it at 4:12-4:20:
// a long single-storey store behind its car park, white and grey walls, the glazed entrance under the blue fascia with
// the yellow-and-blue logo; by the avenue the tall pylon (logo panel over the opening-hours panel) next to a small white
// kiosk. Front: the east side on the car park, s from the north.
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const logo = () => textTex(256, 256, (x) => {
  x.fillStyle = '#0050aa'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#fff000'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill();
  x.strokeStyle = '#e60a14'; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke();
  x.fillStyle = '#0050aa'; x.font = 'bold 74px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LIDL', 128, 134);
});

function build(cb: CB) {
  const h = house(cb, {
    a: [-821.6, 352.3], b: [-845.5, 275.3], ring: [[-872.2, 283.5], [-845.5, 275.3], [-821.6, 352.3], [-848.3, 360.5]],
    eave: 6.6, parapet: 7.2, wall: mats.plaster('#eeeeea'), base: { y: 1.0, m: mats.plaster('#8f959b') }, roof: '#b9bcbe',
    bands: [{ y0: 5.2, y1: 7.2, c: '#0050aa', s0: 52, s1: 80.6, p: 0.15 }],
    openings: [
      { kind: 'win', s: 66, w: 24, y0: 0.05, h: 4.6, col: '#cfd3d6', fill: 'glass', cols: 10, rows: 2, frame: 'none' },
      { kind: 'door2', s: 74, w: 3.2, y0: 0.0, h: 2.6, col: '#cfd3d6', fill: 'glass', cols: 2, rows: 1, frame: 'none' },
      { kind: 'door2', s: 10, w: 4, y0: 0.0, h: 4.2, col: '#9aa0a6', fill: 'alu', shutter: 1, frame: 'none' },
    ],
  });
  cb.plane(logo(), h.F, 77.5, 0.2, h.g + 6.2, 1.8, 1.8);
  // the canopy over the entrance
  cb.box(paintMat('#0050aa', 0.6, 0), h.F, 68, 80, 0, 3.2, h.g + 3.6, h.g + 3.8);
  for (const s of [68.4, 79.6]) cb.box(paintMat('#c9cdd0', 0.4, 0.5), h.F, s - 0.1, s + 0.1, 2.9, 3.1, h.g, h.g + 3.6);
  // the pylon by the avenue, its panels facing up and down the road, and the white kiosk beside it
  const P = h.F.sub(70, 50, 1), pole = paintMat('#c9cdd0', 0.4, 0.5);
  cb.box(pole, P, -0.2, 0.2, -0.2, 0.2, h.g, h.g + 9.0);
  cb.box(paintMat('#0050aa', 0.6, 0), P, -1.45, 1.45, -0.18, 0.18, h.g + 6.4, h.g + 9.3);
  for (const back of [false, true]) {
    cb.plane(logo(), P, 0, back ? -0.19 : 0.19, h.g + 7.85, 2.7, 2.7, { back });
    cb.plane(textTex(256, 96, (x) => {
      x.fillStyle = '#0050aa'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ffffff'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center';
      x.fillText('Seg - Sáb 8:00 - 21:00', 128, 40); x.fillText('Dom 8:00 - 20:00', 128, 76);
    }), P, 0, back ? -0.19 : 0.19, h.g + 5.6, 2.4, 0.9, { back });
  }
  cb.box(paintMat('#1c3f78', 0.6, 0), P, -1.2, 1.2, -0.15, 0.15, h.g + 5.1, h.g + 6.1);
  cb.box(mats.plaster('#f1f0ec'), h.F.sub(70, 46.5, 0), -2.2, 2.2, -1.4, 1.4, h.g, h.g + 2.6);
  cb.solid(P, -0.3, 0.3, -0.3, 0.3, h.g, h.g + 9);
}

const mod: RefModule = { name: 'rota-lidl', ids: [304655545], build };
export default mod;

// Aldi, Avenida Município de Playa (OSM 1300299772), as Ricardo's drive video IMG_8671 shows it at 2:40: the store
// set back from the avenue, white over a grey base, the glazed corner entrance under the blue fascia; by the avenue
// the tall pylon with the blue ALDI logo panel. Front: the west side on the avenue, s from the south.
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const logo = () => textTex(256, 256, (x) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#00005f'; x.fillRect(14, 14, 228, 228);
  const st = ['#21b6e8', '#1c64b4', '#f7a600', '#e63323'];
  st.forEach((c, i) => { x.fillStyle = c; x.fillRect(40 + i * 18, 44, 12, 120); });
  x.fillStyle = '#ffffff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.fillText('ALDI', 128, 214);
});

function build(cb: CB) {
  const h = house(cb, {
    a: [-960.7, -208.2], b: [-945.7, -152.9], ring: [[-929.6, -216.6], [-919.4, -179.0], [-914.3, -180.4], [-909.5, -162.7], [-945.7, -152.9], [-960.7, -208.2]],
    eave: 6.4, parapet: 7.0, wall: mats.plaster('#f1f1ed'), base: { y: 1.2, m: mats.plaster('#7d8389') }, roof: '#b9bcbe',
    bands: [{ y0: 5.3, y1: 7.0, c: '#00005f', s0: 38, s1: 57.3, p: 0.15 }],
    openings: [
      { kind: 'win', s: 48, w: 17, y0: 0.05, h: 4.5, col: '#c9cdd0', fill: 'glass', cols: 8, rows: 2, frame: 'none' },
      { kind: 'door2', s: 53, w: 3.2, y0: 0.0, h: 2.6, col: '#c9cdd0', fill: 'glass', cols: 2, rows: 1, frame: 'none' },
    ],
  });
  cb.plane(logo(), h.F, 44, 0.2, h.g + 6.15, 1.6, 1.6);
  const P = h.F.sub(52, 11, 1), pole = paintMat('#c9cdd0', 0.4, 0.5);
  cb.box(pole, P, -0.18, 0.18, -0.18, 0.18, h.g, h.g + 8.4);
  cb.box(paintMat('#00005f', 0.6, 0), P, -1.3, 1.3, -0.16, 0.16, h.g + 5.9, h.g + 8.6);
  for (const back of [false, true]) cb.plane(logo(), P, 0, back ? -0.17 : 0.17, h.g + 7.25, 2.5, 2.5, { back });
  cb.solid(P, -0.3, 0.3, -0.3, 0.3, h.g, h.g + 8.4);
}

const mod: RefModule = { name: 'rota-aldi', ids: [1300299772], build };
export default mod;

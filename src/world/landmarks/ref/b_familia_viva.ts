// Família Viva (w263269665, east of the GYM), from Google Street View looked up from the street (2026-05, reference
// only; data/sv-look est-gym2, 9 Dec 2026, after Diogo's screenshot at (-146, -323) showed a blank wall): a grey hall
// under a black timber-clad fascia carrying the church's sign, high white-framed windows over white poster panels, a
// grey sliding door; the east end a white shed trimmed in blue with a blue roller door. s from the west.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat, textTex } from './kit';

const RING: P[] = [[-132.6, -375.5], [-121.6, -336.5], [-147.4, -329.3], [-153.1, -349.6], [-158.4, -368.4]];

function build(cb: CB) {
  const wf = { c: '#efefeb', w: 0.1 }, blue = '#2f5aa0';
  const h = house(cb, {
    a: [-147.4, -329.3], b: [-121.6, -336.5], ring: RING, eave: 5.4, parapet: 5.7, wall: mats.plaster('#a4a8ac'), plinth: { y: 0.3, c: '#8a8e92' },
    openings: [
      { kind: 'win', s: 8.6, w: 2.1, y0: 2.2, h: 0.8, col: '#2c3136', fill: 'glass', cols: 3, rows: 1, frame: wf },
      { kind: 'door2', s: 11.6, w: 2.6, y0: 0.05, h: 3.1, col: '#9a9ea2', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 14.2, w: 1.2, y0: 2.2, h: 0.8, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'door2', s: 23.0, w: 3.0, y0: 0.05, h: 3.6, col: blue, fill: 'panels', frame: { c: blue, w: 0.12 } },
      { kind: 'win', s: 20.0, w: 0.8, y0: 2.6, h: 1.0, col: '#2c3136', fill: 'glass', cols: 1, rows: 1, frame: wf },
    ],
  });
  const F = h.F, g = h.g;
  // the black timber fascia over the hall, its sign
  cb.box(paintMat('#1f2022', 0.85, 0), F, 0, 18.2, 0, 0.18, g + 3.4, g + 5.9);
  for (let y = 3.5; y < 5.9; y += 0.18) cb.box(paintMat('#2a2b2d', 0.85, 0), F, 0, 18.2, 0.18, 0.2, g + y, g + y + 0.02);
  cb.plane(textTex(512, 128, (x) => { x.fillStyle = '#141414'; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#e8822a'; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.font = 'italic 46px Georgia, serif'; x.textAlign = 'left'; x.fillText('Família', 124, 62); x.font = 'bold 46px Arial'; x.fillText('VIVA', 300, 62);
    x.font = '20px Arial'; x.fillText('Um Lugar de Adoração ao Deus Vivo', 124, 102); }), F, 12.8, 0.22, g + 4.5, 4.6, 1.15);
  // the white poster panels under the windows
  for (const [s, w] of [[8.6, 2.0], [14.2, 1.2]] as const) cb.plane(textTex(256, 256, (x) => { x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e8822a'; x.beginPath(); x.arc(128, 100, 52, 0, 7); x.fill(); x.fillStyle = '#3a3a3a'; x.font = 'italic 30px Georgia, serif'; x.textAlign = 'center'; x.fillText('FamíliaVIVA', 128, 200); }), F, s, 0.03, g + 1.1, w, Math.min(2.0, w * 1.0));
  // the east shed: white over the hall's grey, trimmed in blue
  cb.box(paintMat('#f2f2ee', 0.85, 0), F, 18.4, h.L, 0, 0.06, g + 0.3, g + 5.4);
  cb.box(paintMat(blue, 0.6, 0), F, 18.4, h.L, 0.06, 0.1, g + 4.9, g + 5.1);
  cb.box(paintMat(blue, 0.6, 0), F, 18.4, 18.6, 0.06, 0.1, g + 0.3, g + 5.1);
}

const mod: RefModule = { name: 'familia-viva', ids: [263269665], build };
export default mod;

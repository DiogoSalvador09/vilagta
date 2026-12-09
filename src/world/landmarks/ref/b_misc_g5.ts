// Praceta Alves Redol, Rua Alfredo Barreto's end, Rua Barão do Rio Zêzere, Rua da Columbófila and nearby, from Google\nStreet View looked up from the street (2026-05, reference only; data/sv-look), each front written left to right as\nStreet View shows it (en125Kit specFront): the cream housing blocks with yellow stair bays, the modern townhouses, the\nold fort-like wall with its round windows, the tile-faced and blue- or green-banded houses.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  377014003: { a: [-74.4, 699.5], b: [-79.3, 680.8], L: 19.3, h: [8.9, 9.8], ring: [[-79.3, 680.8], [-74.4, 699.5], [-84.7, 701.9], [-89.4, 683.1]] },
  377014007: { a: [-80.3, 676.4], b: [-73.2, 658.9], L: 18.9, h: [8.9, 9.8], ring: [[-90.5, 672.8], [-83, 654.9], [-73.2, 658.9], [-80.3, 676.4]] },
  377014011: { a: [-50.8, 638.8], b: [-35.2, 649.1], L: 18.7, h: [9.2, 10], ring: [[-29.4, 640.5], [-35.2, 649.1], [-50.8, 638.8], [-45.1, 630.1]] },
  701541705: { a: [-580.6, -393.6], b: [-574.1, -396.6], L: 7.2, h: [6.7, 7.6], ring: [[-574.1, -396.6], [-580.6, -393.6], [-587.8, -408.9], [-581.2, -412]] },
  701541707: { a: [-594.7, -386.3], b: [-587.7, -389.4], L: 7.7, h: [6.2, 7], ring: [[-587.7, -389.4], [-594.7, -386.3], [-601.4, -400.8], [-594.6, -404.1]] },
  263269667: { a: [-112.5, -455.8], b: [-101.9, -417.4], L: 39.8, h: [3.7, 6.6], ring: [[-112.5, -455.8], [-92.7, -461.2], [-82.1, -422.8], [-101.9, -417.4]] },
  294804083: { a: [-56.6, -213.9], b: [-58.1, -219.3], L: 5.6, h: [5.5, 5.8], ring: [[-58.1, -219.3], [-56.6, -213.9], [-67.4, -211.1], [-68.9, -216.5], [-67.9, -216.8]] },
  700826769: { a: [-359, -416.2], b: [-370.1, -412.9], L: 11.6, h: [8.1, 8.5], ring: [[-367.1, -402.3], [-367.3, -403], [-370.1, -412.9], [-359, -416.2], [-356, -405.3]] },
  705776539: { a: [-989.6, -54.9], b: [-977.6, -27.8], L: 29.6, h: [12, 13.3], ring: [[-977.3, -60.3], [-971.3, -46.2], [-965.7, -33.3], [-977.6, -27.8], [-989.6, -54.9]] },
  705781914: { a: [-990.3, -40.8], b: [-1009.2, -32.1], L: 20.8, h: [2.6, 4.2], ring: [[-1005.2, -20.3], [-1009.2, -32.1], [-990.3, -40.8], [-987.8, -24]] },
  705781915: { a: [-1027.7, -25.1], b: [-1037.9, -20.1], L: 11.4, h: [3, 9.1], ring: [[-1027.7, -25.1], [-1022.1, -13], [-1018.9, -4.9], [-1029.6, -0.2], [-1037.9, -20.1]] },
  705781916: { a: [-1037.9, -20.1], b: [-1042.9, -17.8], L: 5.5, h: [6.2, 8.9], ring: [[-1030, -1.1], [-1034.4, 1.1], [-1042.9, -17.8], [-1037.9, -20.1]] },
  705781918: { a: [-1050, -14.7], b: [-1057.7, -11.1], L: 8.5, h: [5.7, 9], ring: [[-1041.8, 5.4], [-1048.1, 8.4], [-1057.7, -11.1], [-1050, -14.7]] },
  705781920: { a: [-1064.8, -8.1], b: [-1072.3, -4.9], L: 8.2, h: [6.6, 10], ring: [[-1056.5, 10.8], [-1063.8, 14], [-1066.4, 8.7], [-1072.3, -4.9], [-1064.8, -8.1]] },
};
const S: Record<number, FrontSpec> = {
  377014003: { wall: '#efe4c8', band: '#e8b84a', dado: [0.5, '#d9d7d0'], row: 'w p:#8a3a28 w w p:#8a3a28', up: 'w w w w', eave: true },
  377014007: { wall: '#efe4c8', band: '#e8b84a', dado: [0.5, '#d9d7d0'], row: 'w w p:#8a3a28 w', up: 'w w w', eave: true },
  377014011: { wall: '#efe4c8', band: '#e8b84a', dado: [0.5, '#d9d7d0'], row: 'w p:#8a3a28 w w', up: 'w w w', eave: true },
  701541705: { wall: '#f8f8f6', row: 'G:#9a9ea2 o', up: 'w w', parapet: 0.3 },
  701541707: { wall: '#f8f8f6', row: 'G:#9a9ea2 o', up: 'w w', parapet: 0.3 },
  263269667: { wall: '#e8e2d6', dado: [1.6, '#bcb6aa'], row: '- c - c - c -', cornice: true },
  294804083: { wall: '#f6f6f3', dado: [0.4, '#e8a090'], trim: '#e8a090', row: 'w g', cornice: true },
  700826769: { wall: '#e6e0cc', row: 'G:#ecebe6 G:#5a3428', parapet: 0.5 },
  705776539: { wall: '#f6f6f3', row: 'o o w', up: 'w w w', bal: '#1e1f21' },
  705781914: { wall: '#f6f6f3', dado: [0.7, '#2f5fc8'], trim: '#2f5fc8', row: 'p:#bdb6aa w', cornice: true },
  705781915: { wall: '#f6f6f3', band: '#7a4a2e', dado: [0.6, '#5f646a'], row: 'w w', cornice: true },
  705781916: { wall: '#f6f6f3', tiles: ['#8a7a5a', '#c8b48a'], dado: [0.5, '#5f646a'], row: 'g', cornice: true },
  705781918: { wall: '#efe06a', band: '#2f7a4a', dado: [0.5, '#5f646a'], row: 'w g', cornice: true },
  705781920: { wall: '#efe0b0', dado: [0.8, '#c9a882'], row: 'c:#4a2e20 c:#4a2e20 g:#3a2a24 d', cornice: true },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'misc-g5', ids: [377014003, 377014007, 377014011, 701541705, 701541707, 263269667, 294804083, 700826769, 705776539, 705781914, 705781915, 705781916, 705781918, 705781920], build };
export default mod;

// Facing batch 5 (west estates): road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374416930: { a: [-697.6, 129], b: [-713.1, 133.2], L: 16.1, h: [12.6, 15.2], ring: [[-693.5, 144.2], [-694.8, 144.6], [-696, 140.2], [-699.4, 141.1], [-698.2, 145.5], [-704.4, 147.1], [-705.5, 142.9], [-708.8, 143.8], [-707.8, 147.9], [-708.9, 148.2], [-713.1, 133.2], [-697.6, 129]] },
  374416932: { a: [-713.1, 133.2], b: [-728.8, 137.5], L: 16.3, h: [12.3, 15.1], ring: [[-708.9, 148.2], [-710.5, 148.7], [-711.6, 144.4], [-715.1, 145.4], [-713.9, 149.6], [-719.6, 151], [-720.7, 146.9], [-724.2, 147.8], [-723.1, 152], [-724.5, 152.3], [-728.8, 137.5], [-713.1, 133.2]] },
  374416934: { a: [-728.8, 137.5], b: [-744, 141.7], L: 15.8, h: [12.4, 15.1], ring: [[-724.5, 152.3], [-726, 152.7], [-727.1, 148.6], [-730, 149.4], [-728.9, 153.5], [-735.6, 155.3], [-736.6, 151.3], [-739.8, 152.2], [-738.7, 156.1], [-739.9, 156.4], [-744, 141.7], [-728.8, 137.5]] },
  374416935: { a: [-744, 141.7], b: [-759.5, 146], L: 16.1, h: [12.6, 15.2], ring: [[-739.9, 156.4], [-741.8, 156.9], [-742.9, 153], [-746.1, 153.9], [-745, 157.8], [-750.9, 159.4], [-751.9, 155.6], [-755.1, 156.5], [-754, 160.3], [-755.4, 160.6], [-759.5, 146], [-744, 141.7]] },
  374420903: { a: [-800.6, 144.9], b: [-792.5, 162.1], L: 19.0, h: [15.1, 15.8], ring: [[-786.3, 138.5], [-781.5, 148.2], [-780, 160.1], [-788.1, 164.2], [-792.5, 162.1], [-800.6, 144.9]] },
  374435951: { a: [-953.2, 72.1], b: [-974.8, 80.4], L: 23.1, h: [13.8, 14.4], ring: [[-974.8, 80.4], [-953.2, 72.1], [-942.4, 97.7], [-954.5, 101.5], [-958.8, 89.6], [-969.4, 93.5]] },
  374435952: { a: [-1067.4, 180.5], b: [-1065.6, 200.4], L: 20.0, h: [14.1, 14.5], ring: [[-1056.4, 179.4], [-1055.5, 188.6], [-1046.8, 186.6], [-1044.6, 195.8], [-1065.6, 200.4], [-1067.4, 180.5]] },
  374530446: { a: [-1028.3, 235], b: [-1022.9, 233.5], L: 5.6, h: [7.4, 7.7], ring: [[-1030.1, 228], [-1024.8, 226.6], [-1022.9, 233.5], [-1028.3, 235]] },
  374530447: { a: [-1014.3, 231.1], b: [-1007.5, 229.4], L: 7.0, h: [7.4, 7.7], ring: [[-1016.1, 224.3], [-1009.4, 222.6], [-1007.5, 229.4], [-1014.3, 231.1]] },
  374530448: { a: [-1000.9, 227.6], b: [-993.9, 225.7], L: 7.3, h: [7.4, 7.8], ring: [[-1002.8, 220.7], [-995.7, 218.8], [-993.9, 225.7], [-1000.9, 227.6]] },
  374530449: { a: [-967.8, 217.6], b: [-959.3, 215.4], L: 8.8, h: [7.4, 8.3], ring: [[-969.2, 211.5], [-961, 209.4], [-959.3, 215.4], [-967.8, 217.6]] },
};
const S: Record<number, FrontSpec> = {
  374416930: { wall: '#f6f6f3', band: '#e6e5e0', row: 'g:#56635f - g:#e4e4e0 - g:#e4e4e0 -', up: 'c c c c c c', parapet: 0.6 },
  374416932: { wall: '#f6f6f3', band: '#e6e5e0', row: 'g:#2f5a4a - g:#2f5a4a - g:#2f5a4a -', up: 'c c c c c c', parapet: 0.6 },
  374416934: { wall: '#f6f6f3', band: '#e6e5e0', row: 'g:#2f5a4a - - g:#24453a - g:#24453a', up: 'c c c c c c', parapet: 0.6 },
  374416935: { wall: '#f6f6f3', band: '#e6e5e0', row: 'g:#3c4446 - g:#3c4446 - g:#2f5a4a -', up: 'c c c c c c', parapet: 0.6 },
  374420903: { wall: '#e4d8c4', dado: [0.9, '#9c8070'], row: 'w w d:#c8c8c4 d:#c8c8c4 - w', up: 'w w w w w w', bal: '#4a4c4e', balFull: true, parapet: 0.6 },
  374435951: { wall: '#efc4b4', dado: [0.5, '#9a9a96'], trim: '#b0302a', trimW: 0.1, row: 'w w w w w w w w', up: 'w w w B B w w w', bal: '#b0302a', parapet: 0.6 },
  374435952: { wall: '#efc4b4', dado: [0.35, '#a7a7a4'], trim: '#b0302a', trimW: 0.1, row: 'G d:#b0302a G G G', up: 'B B B B B', bal: '#b0302a', parapet: 0.6 },
  374530446: { wall: '#d4d4d0', row: 's:#b8bcbe s:#b8bcbe', up: 'c:#c0302a c:#c0302a', floors: 1, parapet: 0.6 },
  374530447: { wall: '#d4d4d0', row: 'd:#c0302a s:#c0302a', up: 'c:#c0302a c:#c0302a', floors: 1, parapet: 0.6 },
  374530448: { wall: '#d4d4d0', row: 's:#c0302a s:#c0302a', up: 'c:#c0302a c:#c0302a', floors: 1, parapet: 0.6 },
  374530449: { wall: '#d4d4d0', row: 's:#c0302a s:#c0302a s:#c0302a', up: 'c:#c0302a c:#c0302a c:#c0302a', floors: 1, parapet: 0.6 },
};

// 374435952's south side over its corner forecourt (audit round 56, pano (-1061.8, 208.9) looking 352, data/sv-look
// r56_2): pink to the ground on a grey plinth, a small louvred window, the letterboxes and meter boxes, then two grey
// sectional garage doors; above, the rounded corner balcony, two windows and a long balcony, all with slatted rails
const SOUTH: [F, FrontSpec] = [{ a: [-1065.6, 200.4], b: [-1044.6, 195.8], L: 21.5, h: [14.1, 14.5], ring: D[374435952].ring },
  { wall: '#efc4b4', dado: [0.35, '#a7a7a4'], trim: '#b0302a', trimW: 0.1, row: '- q - - - G G', up: 'B w w B B B', bal: '#c8a888', parapet: 0.6 }];

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); specFront(cb, SOUTH[0], SOUTH[1], house, mats); }

const mod: RefModule = { name: 'facing-fb5', ids: [374416930, 374416932, 374416934, 374416935, 374420903, 374435951, 374435952, 374530446, 374530447, 374530448, 374530449], build };
export default mod;

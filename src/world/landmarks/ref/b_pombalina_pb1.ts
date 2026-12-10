// Rua Domiciliano Cavêm, Rua Manuel Caldeira, Rua Joaquim Robocho: the 1980s salmon apartment blocks (Clínica\nPombalina's), the white Robocho blocks over their shop row, from Diogo's Street View shots (data/refs/sv, 2026-05;\nreference only), each front written left to right as its photo shows it (en125Kit specFront): salmon render, red\nwindow frames, red-barred balconies, shopfronts and red doors below.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374435957: { a: [-1024.5, 118.7], b: [-1026.9, 109.9], L: 9.1, h: [14.3, 15.8], ring: [[-1041.4, 109.8], [-1028.4, 104.3], [-1027.9, 106.1], [-1032.1, 107.9], [-1031.2, 111.4], [-1026.9, 109.9], [-1024.5, 118.7], [-1029.2, 120.1], [-1028.1, 124.2], [-1023.4, 122.7], [-1023, 124.4], [-1033, 127.7], [-1035.8, 116.7], [-1038.2, 117.7]] },
  374435958: { a: [-1017.4, 144.7], b: [-1023, 124.4], L: 21.1, h: [14.1, 14.8], ring: [[-1023, 124.4], [-1017.4, 144.7], [-1027.3, 147.6], [-1033, 127.7]] },
  374435959: { a: [-1011.8, 164.9], b: [-1017.4, 144.7], L: 21.0, h: [13.9, 14.6], ring: [[-1017.4, 144.7], [-1011.8, 164.9], [-1022.2, 167.5], [-1027.3, 147.6]] },
  374435960: { a: [-1006.5, 184.4], b: [-1011.8, 164.9], L: 20.2, h: [14, 14.6], ring: [[-1011.8, 164.9], [-1006.5, 184.4], [-1018.4, 187.8], [-1020.5, 179.4], [-1019.1, 179.1], [-1022.2, 167.5]] },
  374435961: { a: [-1044.9, 194.7], b: [-1018.5, 187.6], L: 27.3, h: [14, 14.6], ring: [[-1018.5, 187.6], [-1044.9, 194.7], [-1046.8, 186.6], [-1020.5, 179.4]] },
  374435962: { a: [-1023.4, 122.7], b: [-1024.5, 118.7], L: 4.1, h: [14.4, 14.7], ring: [[-1029.2, 120.1], [-1024.5, 118.7], [-1023.4, 122.7], [-1028.1, 124.2]] },
  374435963: { a: [-1026.9, 109.9], b: [-1027.9, 106.1], L: 3.9, h: [14.5, 14.8], ring: [[-1027.9, 106.1], [-1026.9, 109.9], [-1031.2, 111.4], [-1032.1, 107.9]] },
  374435965: { a: [-1017.2, 98], b: [-1013.2, 112], L: 14.6, h: [13.9, 14.7], ring: [[-990.8, 102.2], [-1013.2, 112], [-1017.2, 98], [-995.9, 89.3]] },
  374435948: { a: [-901.4, 68.5], b: [-881.9, 60.5], L: 21.1, h: [13.9, 14.6], ring: [[-901.4, 68.5], [-906.6, 56], [-886.8, 48.4], [-881.9, 60.5]] },
  374435949: { a: [-920, 76.1], b: [-901.4, 68.5], L: 20.1, h: [13.3, 14.7], ring: [[-901.4, 68.5], [-920, 76.1], [-924.9, 63.2], [-906.6, 56]] },
  374435950: { a: [-943.8, 70.8], b: [-938.6, 83.2], L: 13.4, h: [13, 14.5], ring: [[-920, 76.1], [-938.6, 83.2], [-943.8, 70.8], [-924.9, 63.2]] },
  374435964: { a: [-974.8, 80.4], b: [-995.9, 89.3], L: 22.9, h: [13.8, 14.4], ring: [[-969.4, 93.5], [-990.8, 102.2], [-995.9, 89.3], [-974.8, 80.4]] },
  374435969: { a: [-935.6, 46.1], b: [-920.4, 40], L: 16.4, h: [10.3, 11.7], ring: [[-925.4, 28.1], [-920.4, 40], [-935.6, 46.1], [-940.6, 34.2]] },
  374435970: { a: [-920.4, 40], b: [-901.8, 32.2], L: 20.2, h: [11, 12], ring: [[-925.4, 28.1], [-906.6, 20.3], [-901.8, 32.2], [-920.4, 40]] },
  374435971: { a: [-901.8, 32.2], b: [-886.9, 26.1], L: 16.1, h: [10.8, 11.8], ring: [[-906.6, 20.3], [-891.9, 14.3], [-886.9, 26.1], [-901.8, 32.2]] },
  375949003: { a: [-626.2, 43.1], b: [-619.5, 68.6], L: 26.4, h: [12.2, 15.4], ring: [[-613.6, 39.7], [-612.8, 42.7], [-616.6, 43.6], [-615.4, 48.3], [-611.6, 47.2], [-608.9, 57.4], [-613.2, 58.5], [-611.9, 63.4], [-607.6, 62.3], [-606.8, 65.3], [-619.5, 68.6], [-626.2, 43.1]] },
  375949004: { a: [-599.5, 88.8], b: [-600.8, 84], L: 5.0, h: [12.3, 15.3], ring: [[-602.1, 78.6], [-601.7, 80.4], [-605.8, 81.5], [-604.9, 85], [-600.8, 84], [-599.5, 88.8], [-603.4, 89.8], [-602.6, 92.6], [-598.7, 91.6], [-597.7, 95.5], [-601.1, 96.4], [-600.3, 99.4], [-596.9, 98.5], [-596.5, 100.3], [-609.9, 103.9], [-615.8, 82.2]] },
  375949013: { a: [-600.8, 84], b: [-601.7, 80.4], L: 3.7, h: [12.4, 12.9], ring: [[-601.7, 80.4], [-600.8, 84], [-604.9, 85], [-605.8, 81.5]] },
  375949016: { a: [-611.6, 47.2], b: [-612.8, 42.7], L: 4.7, h: [12.6, 13.2], ring: [[-612.8, 42.7], [-611.6, 47.2], [-615.4, 48.3], [-616.6, 43.6]] },
  375949017: { a: [-607.6, 62.3], b: [-608.9, 57.4], L: 5.1, h: [12.7, 13.4], ring: [[-608.9, 57.4], [-607.6, 62.3], [-611.9, 63.4], [-613.2, 58.5]] },
  1030997380: { a: [-649.7, -37.6], b: [-635.8, 12.1], L: 51.6, h: [15.1, 21.9], ring: [[-610.5, 5.8], [-635.8, 12.1], [-649.7, -37.6], [-635.4, -41.7], [-625.2, -4.8], [-614.2, -7.6]] },
};
const S: Record<number, FrontSpec> = {
  374435957: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: 's:#c8302a s:#c8302a d:#c8302a', up: 'w w w', bal: '#c8302a', balSolid: '#efc0ac' },
  374435958: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w w d:#c8302a w w w', up: 'B B w w w B B', bal: '#c07a6a' },
  374435959: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w w d:#c8302a w w w', up: 'B B w w w B B', bal: '#c07a6a' },
  374435960: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w d:#c8302a w w w', up: 'B B w w B B', bal: '#c07a6a' },
  374435961: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w w d:#c8302a w w w w', up: 'B B w w w w B B', bal: '#c07a6a' },
  374435962: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: 'd:#c8302a' },
  374435963: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: 's:#c8302a', up: 'w' },
  374435965: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: '- w w -', up: '- w w -' },
  374435948: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w s:#c8302a l:#8a5a4a w w', up: 'w w B B w w', bal: '#c9d0c8', balSolid: '#c9d0c8' },
  374435949: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w s:#c8302a l:#8a5a4a w', up: 'w B B w', bal: '#c9d0c8', balSolid: '#c9d0c8' },
  374435950: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: '- w w -', up: 'w w' },
  // audit round 52 (pano (-987.2, 75.6) looking 158): light apricot, white roller windows, a grey-framed central bay over
  // the entrance with its red door, red-railed balconies on grey curved slabs
  374435964: { wall: '#f4c8a4', dado: [0.5, '#9a9ea2'], trim: '#f4f4f1', trimW: 0.06, row: 'w w w d:#c8302a w w', up: 'B w B B w B', bal: '#c8302a', balSolid: '#c4c8c4' },
  374435969: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: 'w w d:#c8302a w w', up: 'w w w w w', bal: '#c8302a' },
  374435970: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', trimW: 0.06, row: 'w w d:#c8302a w w w', up: 'B B w w B B', bal: '#c07a6a' },
  374435971: { wall: '#f0c8b4', dado: [0.5, '#c9c6c0'], trim: '#c8302a', row: 'w w d:#c8302a w w', up: 'w w w w w', bal: '#c8302a' },
  375949003: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], band: '#e8a0a0', row: 's s s s s s s s', up: 'w w w w w w w w', bal: '#f2f2ee' },
  375949004: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], band: '#e8a0a0', row: 's', up: 'w', bal: '#f2f2ee' },
  375949013: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], band: '#e8a0a0', row: 's', up: 'w', bal: '#f2f2ee' },
  375949016: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], band: '#e8a0a0', row: 's', up: 'w', bal: '#f2f2ee' },
  375949017: { wall: '#f6f6f3', dado: [0.5, '#d9d7d0'], band: '#e8a0a0', row: 's', up: 'w', bal: '#f2f2ee' },
  // audit round 40 (pano (-638.7, 21.5) looking 344): pink, white balcony slabs with solid white fronts on alternate bays,
  // a white round-arched arcade along the ground floor with the cafés behind it
  1030997380: { wall: '#f2c4bc', dado: [3.0, '#f4f2ec'], row: '(a)*12', up: '(B w)*6', bal: '#f4f4f1', balSolid: '#f4f4f1' },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 374435950's north face on Rua Manuel Caldeira (audit round 29, pano (-940.4, 56.1) looking 158; the shells drew a dark
  // brown ground floor): salmon all the way down to a blue-grey stone base, red-framed roller windows, the entrance with
  // its red door in the middle, red-railed balconies across the middle bays above
  specFront(cb, { a: [-924.9, 63.2], b: [-943.8, 70.8], L: 20.4, h: D[374435950].h, ring: D[374435950].ring },
    { wall: '#f0bca4', dado: [0.5, '#6a7488'], trim: '#b8302a', row: 'w w - d:#b8302a - w w', up: 'w w B B B w D', bal: '#b8302a' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
}

const mod: RefModule = { name: 'pombalina-pb1', ids: [374435957, 374435958, 374435959, 374435960, 374435961, 374435962, 374435963, 374435965, 374435948, 374435949, 374435950, 374435964, 374435969, 374435970, 374435971, 375949003, 375949004, 375949013, 375949016, 375949017, 1030997380], build };
export default mod;

// Rua Jornal do Algarve, Rua da Princesa, Rua Estreita (old centre), from Google Street View looked up from the\nstreet (2026-05, reference only; data/sv-look), each front written left to right as Street View shows it (en125Kit\nspecFront): white grid houses with stone surrounds and grey plinths, the pink house with arched windows and a red\ndoor, the derelict flaking pair, the green-banded corner shop.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  283109816: { a: [70.1, 129.9], b: [68.9, 125.4], L: 4.7, h: [4.9, 6.4], ring: [[68.9, 125.4], [70.1, 129.9], [67.7, 130.5], [63.3, 131.7], [62.2, 127.2]] },
  285240702: { a: [90.4, 204.5], b: [86.4, 189.8], L: 15.2, h: [6.8, 9.6], ring: [[76.8, 200.9], [80.5, 199.8], [78.8, 193.6], [81.3, 192.8], [80.9, 191.3], [86.4, 189.8], [90.4, 204.5], [83.8, 206.4], [83.2, 204.3], [80.2, 205.1], [80.7, 207.1], [78.7, 207.6]] },
  285240703: { a: [86.4, 189.8], b: [84.3, 182.5], L: 7.6, h: [6.3, 7.4], ring: [[76.3, 192.6], [73.2, 181.8], [74.4, 181.4], [83.3, 178.9], [83.6, 180.2], [80.5, 181.1], [81.2, 183.4], [84.3, 182.5], [86.4, 189.8]] },
  285240704: { a: [83.3, 178.9], b: [80.7, 169.2], L: 10.0, h: [6.3, 9.2], ring: [[74.4, 181.4], [71.7, 171.8], [80.7, 169.2], [83.3, 178.9]] },
  285240707: { a: [93.3, 185.3], b: [95.3, 192.1], L: 7.1, h: [9.7, 10.1], ring: [[93.3, 185.3], [104.3, 182.3], [106.2, 189.2], [95.3, 192.1]] },
  285240708: { a: [91, 176.8], b: [93.3, 185.3], L: 8.8, h: [6.6, 9.1], ring: [[91, 176.8], [102.4, 173.7], [103.3, 173.4], [105.7, 181.9], [104.3, 182.3], [93.3, 185.3]] },
  285865505: { a: [77.1, 123], b: [79.4, 131.3], L: 8.6, h: [8.8, 10.3], ring: [[79.4, 131.3], [77.1, 123], [84.1, 121.2], [85.7, 120.8], [88, 129.2]] },
  287691059: { a: [87.4, 163.2], b: [89.7, 172.1], L: 9.2, h: [12.6, 12.9], ring: [[91, 176.8], [90.6, 175.3], [93.9, 174.5], [93, 171.3], [89.7, 172.1], [87.4, 163.2], [98.8, 160.2], [102.4, 173.7]] },
  285865519: { a: [98.6, 117.5], b: [97.5, 113], L: 4.6, h: [4.1, 7.3], ring: [[97.5, 113], [98.6, 117.5], [93.7, 118.7], [92.6, 114.2]] },
  285865520: { a: [100.2, 124.8], b: [98.9, 119.9], L: 5.1, h: [3.7, 5.8], ring: [[99.5, 117.3], [99.6, 117.7], [97, 118.3], [97.5, 120.3], [98.9, 119.9], [100.2, 124.8], [96.3, 125.8], [96.6, 126.9], [95.1, 127.3], [92.9, 118.9]] },
  285865524: { a: [103.5, 109], b: [107.1, 122.6], L: 14.1, h: [2.6, 5.2], ring: [[110.2, 107.2], [115, 105.9], [117.1, 105.4], [120.8, 119.1], [107.1, 122.6], [103.5, 109]] },
  285879835: { a: [152.8, 286.8], b: [155.3, 295.8], L: 9.3, h: [2.5, 2.8], ring: [[155.3, 295.8], [152.8, 286.8], [161.8, 284.3], [164.3, 293.4]] },
  285879837: { a: [149.7, 276.1], b: [151.3, 281.6], L: 5.7, h: [2.6, 2.9], ring: [[151.3, 281.6], [149.7, 276.1], [160.5, 273.3], [162.2, 279.8], [160.7, 280.2], [160.4, 279.2]] },
  286066322: { a: [42.3, -120.9], b: [44.1, -113.8], L: 7.3, h: [5.4, 8.4], ring: [[44.1, -113.8], [42.3, -120.9], [55, -124.1], [56.8, -117.1]] },
  286087793: { a: [27.7, -176.4], b: [29.8, -168.2], L: 8.5, h: [6.9, 8.6], ring: [[45.5, -172.1], [44.5, -171.9], [44, -174], [42, -173.5], [42.5, -171.4], [29.8, -168.2], [27.7, -176.4], [39, -179.2], [38.2, -182.3], [36.9, -187.2], [41.3, -188.3]] },
  285211336: { a: [49.1, 182.4], b: [47.9, 177.8], L: 4.8, h: [4, 5.8], ring: [[47.9, 177.8], [49.1, 182.4], [43.3, 184], [42.1, 179.3], [42.3, 179.2]] },
  285211337: { a: [50.8, 188], b: [49.3, 182.3], L: 5.9, h: [3.3, 4.3], ring: [[49.3, 182.3], [50.8, 188], [50, 188.2], [43.9, 189.9], [42.5, 184.2], [43.3, 184]] },
  285211339: { a: [53.2, 197.7], b: [51.9, 192.5], L: 5.4, h: [3.2, 3.2], ring: [[51.9, 192.5], [53.2, 197.7], [46.7, 199.4], [45.4, 194.3], [51.2, 192.7]] },
  285211340: { a: [54.3, 202.7], b: [53, 197.8], L: 5.1, h: [3.3, 5.4], ring: [[53, 197.8], [54.3, 202.7], [48.3, 204.3], [44.7, 205.2], [43.4, 200.3], [46.7, 199.4]] },
  285211341: { a: [56.2, 207.9], b: [54.8, 202.5], L: 5.6, h: [3.7, 6.2], ring: [[54.8, 202.5], [56.2, 207.9], [49.7, 209.7], [48.3, 204.3]] },
};
const S: Record<number, FrontSpec> = {
  283109816: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'p:#8a2a1e c:#8a2a1e', cornice: true },
  285240702: { wall: '#f6f6f3', dado: [0.6, '#8a8f94'], trim: '#e6dccb', row: 'w w', cornice: true },
  285240703: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'w p:#6a2a1e p:#6a2a1e c:#4a3a30', cornice: true },
  285240704: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'c:#4a3a30 c p:#1e1f21', cornice: true },
  285240707: { wall: '#f0d8d4', dado: [0.4, '#e0b44a'], trim: '#f4f4f1', row: 'C:#f4f4f1 p:#8a1e1e C:#f4f4f1', cornice: true },
  285240708: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'o w w', up: 'w w w' },
  285865505: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'p:#2a2a2a C:#c8a070', cornice: true },
  287691059: { wall: '#f6f6f3', band: '#2f6a46', dado: [0.8, '#5f646a'], row: 's s', cornice: true },
  // round 17 audit (pano (104.6, 116.2) looking 255): 519 is nº 35, white with a roller window and a brown door with a
  // grille; 520 is nº 33, derelict, a green grilled door at its south end and a grey metal double garage door
  285865519: { wall: '#f4f4f1', dado: [0.6, '#c9c9c4'], trim: '#d9d7d0', row: 'w g:#7a5a3a', cornice: true },
  285865520: { wall: '#e4dfd2', trim: '#e4dfd2', row: 'g:#3f6a3a - G:#b4b8ba', cornice: true },
  285865524: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: '- -', cornice: true },
  285879835: { wall: '#d9cfb8', dado: [0.6, '#bdb6a8'], row: 'w:#7a5a42 - p:#8a4a32', cornice: true },
  286066322: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'G c:#2f6a5a', cornice: true },
  286087793: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'c c', up: 'c c', cornice: true },
  285211336: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'g:#5a3a28 w', cornice: true },
  285211337: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'w', cornice: true },
  285211339: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'g:#8a3a28 w', cornice: true },
  285211340: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'w', cornice: true },
  285211341: { wall: '#f6f6f3', row: 'w', cornice: true },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 285879837 on Rua da Princesa (audit round 15, pano (148.9, 279.7) looking 75): derelict, cracked white-and-ochre
  // render over a grey rendered dado to ~1.7 m, a small high window boarded with weathered planks, a red-brown plank
  // door, a barred window at the south end, a moulded cornice under a low parapet
  const d = D[285879837], fr = { c: '#d6d0c2', w: 0.1 };
  house(cb, { a: d.a, b: d.b, ring: d.ring, eave: 2.7, parapet: 3.2, cornice: '#e6e0d2', wall: mats.weathered('#e4d8ba'), base: { y: 1.7, m: mats.weathered('#cfcbc2') },
    openings: [{ kind: 'win', s: 1.6, w: 0.85, y0: 1.75, h: 0.55, col: '#8a6e52', fill: 'panels', frame: fr }, { kind: 'door', s: 3.65, w: 0.85, y0: 0.05, h: 2.1, col: '#7a4232', fill: 'panels', frame: fr },
      { kind: 'win', s: 5.35, w: 0.5, y0: 1.75, h: 0.55, col: '#5a3a2a', fill: 'bars', frame: fr }] });
}

const mod: RefModule = { name: 'centre-g1', ids: [283109816, 285240702, 285240703, 285240704, 285240707, 285240708, 285865505, 287691059, 285865519, 285865520, 285865524, 285879835, 285879837, 286066322, 286087793, 285211336, 285211337, 285211339, 285211340, 285211341], build };
export default mod;

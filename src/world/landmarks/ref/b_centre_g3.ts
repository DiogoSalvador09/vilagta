// Rua Mestre Manuel Cabanas, Rua Doutor Manuel de Arriaga, Rua António Capa, from Google Street View looked up from\nthe street (2026-05, reference only; data/sv-look), each front written left to right as Street View shows it (en125Kit\nspecFront): the housing blocks with yellow stair bays and brown slatted balconies, the shop row, the old grid houses,\nthe rose-red house by the GNR.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  375948996: { a: [-584.6, -30.3], b: [-583.1, -24.8], L: 5.7, h: [14, 15.5], ring: [[-581.7, -19.3], [-581.8, -19.9], [-578.5, -20.8], [-579.1, -23], [-582.4, -22.1], [-582.6, -22.7], [-579.2, -23.6], [-579.8, -25.7], [-583.1, -24.8], [-584.6, -30.3], [-581.6, -31.2], [-582.1, -33], [-585.1, -32.2], [-585.2, -32.6], [-582.2, -33.5], [-582.8, -35.7], [-585.8, -34.9], [-586, -35.5], [-572, -39.1], [-567.8, -22.9]] },
  375948997: { a: [-589.3, -47.9], b: [-587.3, -40.4], L: 7.8, h: [14.1, 15.6], ring: [[-586, -35.5], [-586.2, -36.2], [-583.1, -37], [-583.6, -38.9], [-586.7, -38.1], [-586.9, -38.8], [-583.7, -39.6], [-584.2, -41.1], [-587.3, -40.4], [-589.3, -47.9], [-586.7, -48.6], [-587.1, -50.4], [-589.8, -49.6], [-590, -50.2], [-587.2, -50.9], [-587.7, -52.6], [-590.4, -52], [-590.7, -52.9], [-576.6, -56.5], [-572, -39.1]] },
  375953554: { a: [-615.8, -139.2], b: [-611.9, -124.3], L: 15.4, h: [11.6, 11.9], ring: [[-611.9, -124.3], [-615.8, -139.2], [-603.1, -142.6], [-598.9, -127.8]] },
  375953555: { a: [-619.7, -154], b: [-615.8, -139.2], L: 15.3, h: [11.6, 11.9], ring: [[-615.8, -139.2], [-619.7, -154], [-607.1, -157.4], [-603.1, -142.6]] },
  375953556: { a: [-623.6, -168.6], b: [-619.7, -154], L: 15.1, h: [11.5, 11.8], ring: [[-619.7, -154], [-623.6, -168.6], [-611, -172], [-607.1, -157.4]] },
  375953557: { a: [-627.5, -182.5], b: [-623.6, -168.6], L: 14.4, h: [11.5, 11.7], ring: [[-623.6, -168.6], [-627.5, -182.5], [-614.7, -185.9], [-611, -172]] },
  281278062: { a: [-186, -109.7], b: [-178, -111.8], L: 8.3, h: [2.9, 3.8], ring: [[-175, -112.6], [-178, -111.8], [-186, -109.7], [-188.3, -118.3], [-179.6, -120.6], [-177.3, -121.2]] },
  282035240: { a: [-19.4, -145.2], b: [-28.9, -142.6], L: 9.8, h: [4.4, 6.1], ring: [[-28.9, -142.6], [-19.4, -145.2], [-17.3, -137.5], [-26.8, -135]] },
  376236579: { a: [-222.5, -90], b: [-235.3, -86.6], L: 13.2, h: [13.6, 15.2], ring: [[-232, -81.2], [-233.7, -80.8], [-235.3, -86.6], [-222.5, -90], [-220.9, -84]] },
  282043424: { a: [-46.1, -121.2], b: [-42, -105.8], L: 15.9, h: [3.5, 7.1], ring: [[-38.6, -121], [-37.6, -117.2], [-42.5, -115.9], [-39.8, -106.2], [-39.1, -103.4], [-40.3, -103.1], [-41.1, -106], [-42, -105.8], [-46.1, -121.2], [-44.2, -121.7], [-43.7, -119.6]] },
};
const S: Record<number, FrontSpec> = {
  375948996: { wall: '#f6f6f3', dado: [3.0, '#f6f6f3'], row: 's:#d9dbdc o s:#d9dbdc s:#d9b84a s:#d9b84a', up: 'w w w w w', bal: '#f2f2ee' },
  375948997: { wall: '#f6f6f3', dado: [3.0, '#f6f6f3'], row: 's:#d9dbdc s:#d9dbdc o w p', up: 'w w w w w', bal: '#f2f2ee' },
  375953554: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], band: '#7a5236', row: 'w d:#2c3136 w', up: 'w w w' },
  375953555: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'w d:#2c3136 w', up: 'w w w' },
  375953556: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'w w w d:#2c3136', up: 'w w w' },
  375953557: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'w d:#2c3136 w', up: 'w w w' },
  281278062: { wall: '#e8cfac', dado: [0.8, '#d6d1c6'], row: '- p:#2f4a3a' },
  282035240: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'p:#d9dbdc c g', cornice: true },
  376236579: { wall: '#f6f6f3', dado: [0.6, '#d6d1c6'], trim: '#e6dccb', row: 'p:#2f4a3a c s:#3a3d40', cornice: true },
  282043424: { wall: '#c88a8a', dado: [0.6, '#d6d1c6'], trim: '#e6dccb', row: 'w w g', cornice: true },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 375953554's east front on Beco da Praça de Touros (audit round 18, pano (-592.9, -142.1) looking 255): plain cream
  // render, six window columns, plain two-pane windows (roller shutters on the north two), no balconies
  // 375948996's east face on Praceta Zeca Afonso (audit round 35, pano (-562.9, -40.3) looking 254; s from the north):
  // white, a row of small strip windows and two glazed doors on the ground floor, pink-fronted balconies with white
  // railings stacked over the upper floors
  specFront(cb, { a: [-567.8, -22.9], b: [-572, -39.1], L: 16.7, h: D[375948996].h, ring: D[375948996].ring },
    { wall: '#f6f6f3', dado: [0.3, '#e2a8a0'], row: 'c d d c c c', up: 'B - B B - B', bal: '#f4f4f1', balSolid: '#ebbab4' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
  // and 375948997's east face carrying on north (audit round 56, same pano, data/sv-look r56_5): the same white block,
  // a glazed white door, then plain wall and the strip windows; the pink-fronted balconies run on above
  specFront(cb, { a: [-572, -39.1], b: [-576.6, -56.5], L: 18.0, h: D[375948997].h, ring: D[375948997].ring },
    { wall: '#f6f6f3', dado: [0.3, '#e2a8a0'], row: 'd - - c c c', up: 'B - B B - B', bal: '#f4f4f1', balSolid: '#ebbab4' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
  specFront(cb, { a: [-598.9, -127.8], b: [-603.1, -142.6], L: 15.4, h: D[375953554].h, ring: D[375953554].ring },
    { wall: '#efe8d6', dado: [0.4, '#e2d9c4'], row: 'w w w w w w', up: 'c c c c w w' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
  // the rest of the row's east faces on the Beco (audit round 59, same pano looking 255, data/sv-look r59_13): the game
  // drew 375953555 with a dark stone base and a recessed balcony; Street View shows the row carrying on in plain white
  // render with roller and two-pane windows. 556 / 557 (past the photo) follow the same row design
  for (const [id, a, b] of [[375953555, [-603.1, -142.6], [-607.1, -157.4]], [375953556, [-607.1, -157.4], [-611, -172]], [375953557, [-611, -172], [-614.7, -185.9]]] as [number, P, P][])
    specFront(cb, { a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]), h: D[id].h, ring: D[id].ring },
      { wall: '#f6f6f3', dado: [0.4, '#e2d9c4'], row: 'c c w w c c', up: 'c w w c c w' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
}

const mod: RefModule = { name: 'centre-g3', ids: [375948996, 375948997, 375953554, 375953555, 375953556, 375953557, 281278062, 282035240, 376236579, 282043424], build };
export default mod;

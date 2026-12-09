// Rua do Comércio (the warehouse estate), Rua da Estação Velha's east end, Rua do Celeiro, Rua de Ayamonte, from Google\nStreet View looked up from the street (2026-05, reference only; data/sv-look), each front written left to right as\nStreet View shows it (en125Kit specFront): block-walled warehouses with brown and white roller doors, the old railway\ncottages with brick-framed openings, the blue-based workshops, the cream blocks.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  701559601: { a: [-296.6, -408.6], b: [-293.2, -409.5], L: 3.5, h: [4.5, 5.8], ring: [[-297.8, -412.9], [-294.4, -414], [-293.2, -409.5], [-296.6, -408.6]] },
  701559603: { a: [-292.1, -409.8], b: [-287.2, -411.2], L: 5.1, h: [2.7, 5.9], ring: [[-292.1, -409.8], [-295.7, -422.7], [-290.8, -424.2], [-287.2, -411.2]] },
  701559602: { a: [-287.2, -411.2], b: [-283.5, -412.2], L: 3.8, h: [2.7, 5.9], ring: [[-287.2, -411.2], [-290.8, -424.2], [-287.1, -425.4], [-283.5, -412.2]] },
  701599303: { a: [-375.9, -374.3], b: [-387.6, -371], L: 12.2, h: [4.7, 5.9], ring: [[-387.6, -371], [-375.9, -374.3], [-372.3, -360], [-384, -356.8]] },
  701599304: { a: [-365.7, -377.2], b: [-375.9, -374.3], L: 10.6, h: [5.6, 6.3], ring: [[-375.9, -374.3], [-365.7, -377.2], [-360.8, -359.1], [-371, -354.9], [-372.3, -360]] },
  701599307: { a: [-335.3, -385.8], b: [-354.2, -380.4], L: 19.7, h: [6.7, 8.5], ring: [[-354.2, -380.4], [-335.3, -385.8], [-332.1, -372.9], [-351, -367.7]] },
  701599308: { a: [-323.2, -389.2], b: [-335.3, -385.8], L: 12.6, h: [9.1, 10.5], ring: [[-335.3, -385.8], [-323.2, -389.2], [-319.8, -376.1], [-332.1, -372.9]] },
  263269679: { a: [-568.5, -448.8], b: [-552.4, -460.6], L: 20.0, h: [12.5, 15.4], ring: [[-576, -459.7], [-560, -471.4], [-552.4, -460.6], [-568.5, -448.8]] },
  263269680: { a: [-536.9, -471.9], b: [-524.7, -480.3], L: 14.8, h: [13, 16], ring: [[-544.6, -482.7], [-532.5, -491.3], [-524.7, -480.3], [-536.9, -471.9]] },
  263269681: { a: [-510.6, -490.9], b: [-492.3, -503.8], L: 22.4, h: [12.4, 15.3], ring: [[-518.5, -501.6], [-500, -514.5], [-492.3, -503.8], [-510.6, -490.9]] },
};
const S: Record<number, FrontSpec> = {
  701559601: { wall: '#efebe2', trim: '#b45a3e', dado: [0.3, '#d9d2c4'], row: 'p:#efefeb g:#efefeb', eave: true },
  701559603: { wall: '#efebe2', trim: '#b45a3e', dado: [0.3, '#d9d2c4'], row: 'c - c', eave: true },
  701559602: { wall: '#efebe2', trim: '#b45a3e', dado: [0.3, '#d9d2c4'], row: 'g c p:#8a3a28 c', eave: true },
  701599303: { wall: '#f6f6f3', dado: [0.4, '#2f5fc8'], row: 'G:#2f6a46', parapet: 0.4 },
  701599304: { wall: '#f6f6f3', dado: [0.4, '#2f5fc8'], row: '- c:#2f4fa0 G:#2f5fc8', parapet: 0.4 },
  701599307: { wall: '#e8c86a', dado: [0.3, '#c9c0b0'], row: 'G:#4a6a4a -', up: 's:#5a6a6a s:#5a6a6a', parapet: 0.3 },
  701599308: { wall: '#f2efe6', row: '- p:#3a4a4a -', up: 's:#5a6a6a s:#5a6a6a s:#5a6a6a', parapet: 0.3 },
  263269679: { wall: '#ecdcb4', row: 'w w s:#2c3136', up: 'w w w', bal: '#f2f2ee' },
  263269680: { wall: '#ecdcb4', row: 'w p w', up: 'w w w', bal: '#f2f2ee' },
  263269681: { wall: '#ecdcb4', row: 'w w o', up: 'w w w', bal: '#f2f2ee' },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 263269681's south-east end wall (audit round 18, pano (-485.2, -521.2) looking 233): beige stone tiles, blank but
  // for a column of small paired windows in the middle, the "Sabor da Vila" snack bar's glass front at its left end
  // under a brown awning, a timber picket fence round its terrace
  const h = specFront(cb, { a: [-492.3, -503.8], b: [-500, -514.5], L: 13.2, h: D[263269681].h, ring: D[263269681].ring },
    { wall: '#e8dcbc', row: 's s c - -', up: '- - c - -', floors: 3 }, (c: CB, hh: any) => house(c, { ...hh, mass: false, roof: false }), mats);
  const brown = paintMat('#5a4232', 0.8, 0), wood = paintMat('#b88a5a', 0.9, 0);
  cb.box(brown, h.F, -3.0, 5.0, 0, 3.2, h.g + 2.6, h.g + 2.75);
  for (const s of [-3.0, 5.0]) cb.box(brown, h.F, s - 0.05, s + 0.05, 3.1, 3.2, h.g, h.g + 2.6);
  for (let s = -3.0; s < 3.4; s += 0.14) cb.box(wood, h.F, s, s + 0.09, 3.3, 3.33, h.g, h.g + 1.1);
  cb.box(wood, h.F, -3.0, 3.4, 3.28, 3.35, h.g + 0.75, h.g + 0.85); cb.solid(h.F, -3.0, 3.4, 3.25, 3.4, h.g, h.g + 1.1);
}

const mod: RefModule = { name: 'comercio-g6', ids: [701559601, 701559603, 701559602, 701599303, 701599304, 701599307, 701599308, 263269679, 263269680, 263269681], build };
export default mod;
